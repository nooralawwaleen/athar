import Foundation

// MARK: - Models

struct QuranAyah: Identifiable, Hashable {
    let global: Int          // 1...6236
    let surah: Int           // 1...114
    let inSurah: Int         // ayah number within its surah
    let text: String         // uthmani text exactly as embedded (basmala included in ayah 1, except 1 & 9)
    let page: Int            // Madinah mushaf page 1...604
    let juz: Int             // 1...30
    let surahName: String
    let englishName: String
    let normalizedText: String

    var id: Int { global }

    /// Text for display on the page. For ayah 1 of every surah except
    /// Al-Fatiha (where the basmala IS ayah 1) and At-Tawba (no basmala),
    /// the embedded text starts with the four basmala words; those are
    /// shown as their own line under the surah header, so they are
    /// stripped here to avoid printing them twice.
    var displayText: String {
        guard inSurah == 1, surah != 1, surah != 9 else { return text }
        let words = text.split(separator: " ", omittingEmptySubsequences: true)
        guard words.count > 4 else { return text }
        return words.dropFirst(4).joined(separator: " ")
    }

    var reference: String { "\(surahName) · \(QuranStore.arabicIndic(inSurah))" }
}

struct QuranSurah: Identifiable, Hashable {
    let number: Int
    let name: String
    let englishName: String
    let ayahs: [QuranAyah]

    var id: Int { number }
    var firstPage: Int { ayahs.first?.page ?? 1 }
    var ayahCount: Int { ayahs.count }
}

struct QuranJuzStart: Identifiable, Hashable {
    let juz: Int
    let page: Int
    let surah: Int
    let inSurah: Int
    let surahName: String
    var id: Int { juz }
}

// MARK: - Store

/// Loads the embedded uthmani JSON once (shared instance) and owns
/// bookmarks + last-read page persistence.
final class QuranStore: ObservableObject {
    static let shared = QuranStore()

    static let totalPages = 604
    static let totalAyahs = 6236

    @Published private(set) var surahs: [QuranSurah] = []
    @Published private(set) var pages: [Int: [QuranAyah]] = [:]
    @Published private(set) var allAyahs: [QuranAyah] = []
    @Published private(set) var juzStarts: [QuranJuzStart] = []
    @Published private(set) var loadError: String?

    @Published private(set) var bookmarks: Set<Int> = []   // global ayah numbers
    @Published private(set) var savedPage: Int = 1

    /// The basmala exactly as embedded (Al-Fatiha ayah 1).
    var basmala: String {
        surahs.first?.ayahs.first?.text ?? "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"
    }

    private enum Keys {
        static let bookmarks = "athar.quran.bookmarks"
        static let savedPage = "athar.quran.savedPage"
    }

    private init() {
        let defaults = UserDefaults.standard
        bookmarks = Set(defaults.array(forKey: Keys.bookmarks) as? [Int] ?? [])
        let page = defaults.integer(forKey: Keys.savedPage)
        savedPage = (1...Self.totalPages).contains(page) ? page : 1
        load()
    }

    // MARK: Loading

    private struct RawSurah: Decodable {
        let number: Int
        let name: String
        let englishName: String
        let ayahs: [RawAyah]
    }

    private struct RawAyah: Decodable {
        let n: Int   // global
        let s: Int   // in surah
        let t: String
        let p: Int   // page
        let j: Int   // juz
    }

    private func load() {
        guard let url = Bundle.main.url(forResource: "quran-uthmani", withExtension: "json") else {
            loadError = "لم يُعثر على ملف المصحف داخل التطبيق."
            return
        }
        do {
            let data = try Data(contentsOf: url)
            let raw = try JSONDecoder().decode([RawSurah].self, from: data)

            var builtSurahs: [QuranSurah] = []
            var builtPages: [Int: [QuranAyah]] = [:]
            var builtAll: [QuranAyah] = []
            builtAll.reserveCapacity(Self.totalAyahs)

            for rawSurah in raw.sorted(by: { $0.number < $1.number }) {
                let ayahs = rawSurah.ayahs.map { rawAyah in
                    QuranAyah(
                        global: rawAyah.n,
                        surah: rawSurah.number,
                        inSurah: rawAyah.s,
                        text: rawAyah.t,
                        page: rawAyah.p,
                        juz: rawAyah.j,
                        surahName: rawSurah.name,
                        englishName: rawSurah.englishName,
                        normalizedText: Self.normalize(rawAyah.t)
                    )
                }
                builtSurahs.append(QuranSurah(
                    number: rawSurah.number,
                    name: rawSurah.name,
                    englishName: rawSurah.englishName,
                    ayahs: ayahs
                ))
                for ayah in ayahs {
                    builtPages[ayah.page, default: []].append(ayah)
                    builtAll.append(ayah)
                }
            }

            surahs = builtSurahs
            pages = builtPages
            allAyahs = builtAll.sorted(by: { $0.global < $1.global })

            var seenJuz = Set<Int>()
            var starts: [QuranJuzStart] = []
            for ayah in allAyahs where !seenJuz.contains(ayah.juz) {
                seenJuz.insert(ayah.juz)
                starts.append(QuranJuzStart(
                    juz: ayah.juz, page: ayah.page,
                    surah: ayah.surah, inSurah: ayah.inSurah,
                    surahName: ayah.surahName
                ))
            }
            juzStarts = starts.sorted(by: { $0.juz < $1.juz })
        } catch {
            loadError = "تعذّرت قراءة ملف المصحف: \(error.localizedDescription)"
        }
    }

    // MARK: Lookup

    func ayahs(onPage page: Int) -> [QuranAyah] {
        pages[page] ?? []
    }

    func ayah(global: Int) -> QuranAyah? {
        guard (1...allAyahs.count).contains(global) else { return nil }
        let candidate = allAyahs[global - 1]
        return candidate.global == global ? candidate : allAyahs.first(where: { $0.global == global })
    }

    func surah(number: Int) -> QuranSurah? {
        surahs.first(where: { $0.number == number })
    }

    // MARK: Search (diacritic-insensitive)

    func search(_ query: String, limit: Int = 100) -> [QuranAyah] {
        let needle = Self.normalize(query)
        guard needle.count >= 2 else { return [] }
        var results: [QuranAyah] = []
        for ayah in allAyahs where ayah.normalizedText.contains(needle) {
            results.append(ayah)
            if results.count >= limit { break }
        }
        return results
    }

    /// Strips tashkeel/Quranic marks and folds letter variants so a plain
    /// query (e.g. «الحمد لله») matches the uthmani text.
    static func normalize(_ string: String) -> String {
        var scalars: [Unicode.Scalar] = []
        scalars.reserveCapacity(string.unicodeScalars.count)
        for scalar in string.unicodeScalars {
            let value = scalar.value
            switch value {
            case 0x064B...0x065F,   // tanween, harakat, shadda, sukun…
                 0x0670,            // superscript alef
                 0x06D6...0x06ED,   // Quranic annotation marks
                 0x0640,            // tatweel
                 0x08D3...0x08FF:   // extended Arabic marks
                continue
            case 0x0671, 0x0622, 0x0623, 0x0625: // ٱ آ أ إ → ا
                scalars.append("ا")
            case 0x0649:            // ى → ي
                scalars.append("ي")
            case 0x0629:            // ة → ه
                scalars.append("ه")
            case 0x0624:            // ؤ → و
                scalars.append("و")
            case 0x0626:            // ئ → ي
                scalars.append("ي")
            default:
                scalars.append(scalar)
            }
        }
        return String(String.UnicodeScalarView(scalars))
            .components(separatedBy: .whitespacesAndNewlines)
            .filter { !$0.isEmpty }
            .joined(separator: " ")
    }

    // MARK: Bookmarks & saved page

    func isBookmarked(global: Int) -> Bool { bookmarks.contains(global) }

    func toggleBookmark(global: Int) {
        if bookmarks.contains(global) {
            bookmarks.remove(global)
        } else {
            bookmarks.insert(global)
        }
        UserDefaults.standard.set(Array(bookmarks).sorted(), forKey: Keys.bookmarks)
    }

    var bookmarkedAyahs: [QuranAyah] {
        bookmarks.sorted().compactMap { ayah(global: $0) }
    }

    func setSavedPage(_ page: Int) {
        let clamped = min(max(page, 1), Self.totalPages)
        guard clamped != savedPage else { return }
        savedPage = clamped
        UserDefaults.standard.set(clamped, forKey: Keys.savedPage)
    }

    // MARK: Helpers

    /// 123 → ١٢٣ (Arabic-Indic digits, as in the Madinah mushaf).
    static func arabicIndic(_ number: Int) -> String {
        let digits: [Character] = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"]
        return String(String(number).map { char -> Character in
            guard let value = char.wholeNumberValue, (0...9).contains(value) else { return char }
            return digits[value]
        })
    }
}

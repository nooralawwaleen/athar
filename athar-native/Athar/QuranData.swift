import Foundation

struct QuranFull: Decodable {
    struct Surah: Decodable {
        let number: Int
        let name: String
        let ayahs: [Ayah]
    }
    struct Ayah: Decodable, Identifiable {
        let n: Int      // number in surah
        let g: Int      // global number 1...6236
        let t: String
        let p: Int      // Madinah page 1...604
        let j: Int      // juz
        let h: Int      // hizb quarter
        var id: Int { g }
    }
    let surahs: [Surah]
}

struct PageAyah: Identifiable {
    let surahNumber: Int
    let surahName: String
    let ayah: QuranFull.Ayah
    let startsSurah: Bool
    var id: Int { ayah.g }
}

/// One printed Madinah page (real 604-page pagination).
struct MushafPage: Identifiable {
    let number: Int
    let juz: Int
    let hizb: Int
    let items: [PageAyah]
    var id: Int { number }
    var surahName: String { items.first?.surahName ?? "" }
}

enum QuranStore {
    static let surahs: [QuranFull.Surah] = {
        guard let url = Bundle.main.url(forResource: "quran-full", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let full = try? JSONDecoder().decode(QuranFull.self, from: data)
        else { return [] }
        return full.surahs
    }()

    static let pages: [MushafPage] = {
        var byPage: [Int: [PageAyah]] = [:]
        for surah in surahs {
            for ayah in surah.ayahs {
                byPage[ayah.p, default: []].append(PageAyah(
                    surahNumber: surah.number, surahName: surah.name,
                    ayah: ayah, startsSurah: ayah.n == 1))
            }
        }
        return byPage.keys.sorted().map { number in
            let items = byPage[number] ?? []
            let first = items.first?.ayah
            return MushafPage(number: number, juz: first?.j ?? 1,
                              hizb: ((first?.h ?? 1) + 3) / 4, items: items)
        }
    }()

    static func page(_ number: Int) -> MushafPage? {
        pages.first { $0.number == number }
    }
    static func ayah(global: Int) -> PageAyah? {
        for surah in surahs {
            if let a = surah.ayahs.first(where: { $0.g == global }) {
                return PageAyah(surahNumber: surah.number, surahName: surah.name,
                                ayah: a, startsSurah: a.n == 1)
            }
        }
        return nil
    }
    static func search(_ query: String) -> [PageAyah] {
        let q = normalize(query)
        guard q.count >= 2 else { return [] }
        var results: [PageAyah] = []
        for surah in surahs {
            for ayah in surah.ayahs where normalize(ayah.t).contains(q) {
                results.append(PageAyah(surahNumber: surah.number, surahName: surah.name,
                                        ayah: ayah, startsSurah: ayah.n == 1))
                if results.count >= 60 { return results }
            }
        }
        return results
    }
    static func normalize(_ s: String) -> String {
        var out = ""
        for scalar in s.unicodeScalars {
            if (0x064B...0x0652).contains(scalar.value) || scalar.value == 0x0670
                || scalar.value == 0x0640 || (0x06D6...0x06ED).contains(scalar.value) { continue }
            out.unicodeScalars.append(scalar)
        }
        return out.replacingOccurrences(of: "إ", with: "ا")
            .replacingOccurrences(of: "أ", with: "ا")
            .replacingOccurrences(of: "آ", with: "ا")
            .replacingOccurrences(of: "ٱ", with: "ا")
            .replacingOccurrences(of: "ة", with: "ه")
            .replacingOccurrences(of: "ى", with: "ي")
    }
}

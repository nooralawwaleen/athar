import Foundation

struct QuranSample: Decodable {
    struct Surah: Decodable {
        let number: Int
        let name: String
        let ayahs: [Ayah]
    }
    struct Ayah: Decodable, Identifiable {
        let numberInSurah: Int
        let text: String
        let page: Int
        let juz: Int
        let hizbQuarter: Int
        var id: Int { numberInSurah }
    }
    let surahs: [Surah]
}

/// One printed Madinah page, grouped from bundled ayah page numbers.
struct MushafPage: Identifiable {
    let number: Int
    let surahNumber: Int
    let surahName: String
    let juz: Int
    let hizb: Int
    let startsSurah: Bool
    let ayahs: [QuranSample.Ayah]
    var id: Int { number }
}

enum QuranStore {
    static let pages: [MushafPage] = {
        guard let url = Bundle.main.url(forResource: "quran-sample", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let sample = try? JSONDecoder().decode(QuranSample.self, from: data)
        else { return [] }
        var result: [MushafPage] = []
        for surah in sample.surahs {
            for (page, ayahs) in Dictionary(grouping: surah.ayahs, by: \.page).sorted(by: { $0.key < $1.key }) {
                let first = ayahs[0]
                result.append(MushafPage(
                    number: page, surahNumber: surah.number, surahName: surah.name,
                    juz: first.juz, hizb: (first.hizbQuarter + 3) / 4,
                    startsSurah: first.numberInSurah == 1, ayahs: ayahs))
            }
        }
        return result.sorted { $0.number < $1.number }
    }()
}

import XCTest
@testable import Athar

final class AtharTests: XCTestCase {
    func testQiblaBearingAlAin() {
        let calc = PrayerCalculator()
        let bearing = calc.qiblaBearing(from: Coordinate(latitude: 24.2075, longitude: 55.7447))
        XCTAssertEqual(bearing, 262.38, accuracy: 1.0)
    }

    func testGlassAmountTitles() {
        XCTAssertEqual(GlassAmount.allCases.count, 3)
        XCTAssertEqual(GlassAmount.medium.title, "متوسط")
    }

    func testArabicIndicDigits() {
        XCTAssertEqual(QuranStore.arabicIndic(604), "٦٠٤")
    }

    func testNormalizeStripsDiacritics() {
        XCTAssertTrue(QuranStore.normalize("الْحَمْدُ لِلَّهِ").contains("الحمد"))
    }

    func testPrayerDayHasAllTimesOrdered() {
        let calc = PrayerCalculator()
        var components = DateComponents()
        components.year = 2026; components.month = 12; components.day = 20
        components.timeZone = TimeZone(identifier: "Asia/Dubai")
        let date = Calendar(identifier: .gregorian).date(from: components)!
        let day = calc.prayerDay(
            for: date,
            coordinate: Coordinate(latitude: 24.2075, longitude: 55.7447),
            settings: PrayerSettings(method: .gulf, asrMadhhab: .shafi)
        )
        XCTAssertEqual(day.times.count, 6)
        let ordered = Prayer.allCases.compactMap { day.times[$0] }
        XCTAssertEqual(ordered, ordered.sorted())
    }
}

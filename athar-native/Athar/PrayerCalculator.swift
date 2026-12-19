import Foundation

/// Real astronomical prayer-time calculation (PrayTimes solar algorithm).
/// Method: UAE (as in the website prayer.js) — Fajr/Isha angle 18.2°,
/// offsets: sunrise -3, dhuhr +3, asr +3, maghrib +3 minutes. Asr: Shafi'i (factor 1).
struct PrayerDay {
    struct Entry: Identifiable {
        let id: String
        let name: String
        let symbol: String
        let date: Date
    }
    let entries: [Entry] // fajr, sunrise, dhuhr, asr, maghrib, isha

    func next(after now: Date) -> Entry? { entries.first { $0.date > now } }
}

enum PrayerCalculator {
    // Al Ain, UAE (sample default; CoreLocation comes in the full build)
    static let latitude = 24.220
    static let longitude = 55.751
    static let timeZoneHours = 4.0

    static func day(for date: Date) -> PrayerDay {
        let cal = Calendar(identifier: .gregorian)
        let c = cal.dateComponents([.year, .month, .day], from: date)
        let jd = julian(year: c.year!, month: c.month!, day: c.day!)
            - longitude / (15 * 24)
        let times: [(String, String, String, Double)] = [
            ("fajr", "الفجر", "moon.stars", sunAngleTime(jd, angle: 18.2, morning: true)),
            ("sunrise", "الشروق", "sunrise", sunAngleTime(jd, angle: 0.833, morning: true) - 3.0 / 60),
            ("dhuhr", "الظهر", "sun.max", midDay(jd) + 3.0 / 60),
            ("asr", "العصر", "sun.min", asrTime(jd, factor: 1) + 3.0 / 60),
            ("maghrib", "المغرب", "sunset", sunAngleTime(jd, angle: 0.833, morning: false) + 3.0 / 60),
            ("isha", "العشاء", "moon", sunAngleTime(jd, angle: 18.2, morning: false)),
        ]
        let start = cal.startOfDay(for: date)
        return PrayerDay(entries: times.map {
            PrayerDay.Entry(id: $0.0, name: $0.1, symbol: $0.2,
                            date: start.addingTimeInterval($0.3 * 3600))
        })
    }

    // MARK: - Solar math (degrees)
    private static func dtr(_ d: Double) -> Double { d * .pi / 180 }
    private static func rtd(_ r: Double) -> Double { r * 180 / .pi }
    private static func fixAngle(_ a: Double) -> Double { a - 360 * floor(a / 360) }
    private static func fixHour(_ h: Double) -> Double { h - 24 * floor(h / 24) }

    private static func julian(year: Int, month: Int, day: Int) -> Double {
        var y = year, m = month
        if m <= 2 { y -= 1; m += 12 }
        let a = floor(Double(y) / 100)
        let b = 2 - a + floor(a / 4)
        return floor(365.25 * Double(y + 4716)) + floor(30.6001 * Double(m + 1))
            + Double(day) + b - 1524.5
    }

    /// Returns (declination degrees, equation of time hours)
    private static func sunPosition(_ jd: Double) -> (Double, Double) {
        let d = jd - 2451545.0
        let g = fixAngle(357.529 + 0.98560028 * d)
        let q = fixAngle(280.459 + 0.98564736 * d)
        let l = fixAngle(q + 1.915 * sin(dtr(g)) + 0.020 * sin(dtr(2 * g)))
        let e = 23.439 - 0.00000036 * d
        var ra = rtd(atan2(cos(dtr(e)) * sin(dtr(l)), cos(dtr(l)))) / 15
        ra = fixHour(ra)
        let decl = rtd(asin(sin(dtr(e)) * sin(dtr(l))))
        let eqt = q / 15 - ra
        return (decl, eqt)
    }

    private static func midDay(_ jd: Double) -> Double {
        let (_, eqt) = sunPosition(jd)
        return fixHour(12 - eqt) + timeZoneHours - longitude / 15
    }

    private static func sunAngleTime(_ jd: Double, angle: Double, morning: Bool) -> Double {
        let (decl, _) = sunPosition(jd)
        let noon = midDay(jd)
        let cosH = (-sin(dtr(angle)) - sin(dtr(decl)) * sin(dtr(latitude)))
            / (cos(dtr(decl)) * cos(dtr(latitude)))
        let h = rtd(acos(min(1, max(-1, cosH)))) / 15
        return morning ? noon - h : noon + h
    }

    private static func asrTime(_ jd: Double, factor: Double) -> Double {
        let (decl, _) = sunPosition(jd)
        let angle = -rtd(atan(1 / (factor + tan(dtr(abs(latitude - decl))))))
        return sunAngleTime(jd, angle: angle, morning: false) // angle is negative altitude
    }
}

import Foundation

/// Real offline solar prayer-time calculation (PrayTimes-style astronomy).
///
/// No network, no bundled tables: solar declination + equation of time are
/// computed from the date, then each prayer is the moment the sun reaches a
/// method-specific depression angle (or a fixed interval after Maghrib).
/// Times are rounded to the nearest minute, then the user's per-prayer
/// minute adjustments are applied.
///
/// Sanity check (verified against this algorithm): Al Ain
/// (24.2075, 55.7447), 20 Dec, UTC+4 — Umm al-Qura Fajr ≈ 05:32,
/// sunrise ≈ 06:55, Dhuhr ≈ 12:14, Asr (Shafi) ≈ 15:14,
/// Maghrib ≈ 17:33, Isha (Maghrib+90) ≈ 19:03. Qibla ≈ 262.4°.
struct PrayerCalculator: PrayerCalculating {

    /// Kaaba coordinates (degrees).
    static let kaaba = Coordinate(latitude: 21.4225, longitude: 39.8262)

    /// Default location shown until the user explicitly shares theirs.
    static let alAin = Coordinate(latitude: 24.2075, longitude: 55.7447)

    // MARK: - Method parameters

    private struct Parameters {
        var fajrAngle: Double
        /// Depression angle for Isha, or nil when Isha is an interval.
        var ishaAngle: Double?
        /// Minutes after Maghrib for Isha, or nil when Isha is an angle.
        var ishaMinutesAfterMaghrib: Double?
        /// Depression angle for Maghrib (sunset = 0.833° incl. refraction).
        var maghribAngle: Double = 0.833
    }

    private func parameters(for method: CalculationMethod) -> Parameters {
        switch method {
        case .ummAlQura:        return Parameters(fajrAngle: 18.5, ishaAngle: nil,  ishaMinutesAfterMaghrib: 90)
        case .muslimWorldLeague: return Parameters(fajrAngle: 18,   ishaAngle: 17,   ishaMinutesAfterMaghrib: nil)
        case .isna:             return Parameters(fajrAngle: 15,   ishaAngle: 15,   ishaMinutesAfterMaghrib: nil)
        case .egyptian:         return Parameters(fajrAngle: 19.5, ishaAngle: 17.5, ishaMinutesAfterMaghrib: nil)
        case .karachi:          return Parameters(fajrAngle: 18,   ishaAngle: 18,   ishaMinutesAfterMaghrib: nil)
        case .tehran:           return Parameters(fajrAngle: 17.7, ishaAngle: 14,   ishaMinutesAfterMaghrib: nil, maghribAngle: 4.5)
        case .gulf:             return Parameters(fajrAngle: 19.5, ishaAngle: nil,  ishaMinutesAfterMaghrib: 90)
        case .kuwait:           return Parameters(fajrAngle: 18,   ishaAngle: 17.5, ishaMinutesAfterMaghrib: nil)
        case .qatar:            return Parameters(fajrAngle: 18,   ishaAngle: nil,  ishaMinutesAfterMaghrib: 90)
        case .singapore:        return Parameters(fajrAngle: 20,   ishaAngle: 18,   ishaMinutesAfterMaghrib: nil)
        case .turkey:           return Parameters(fajrAngle: 18,   ishaAngle: 17,   ishaMinutesAfterMaghrib: nil)
        }
    }

    // MARK: - PrayerCalculating

    func prayerDay(for date: Date, coordinate: Coordinate, settings: PrayerSettings) -> PrayerDay {
        let calendar = Calendar.current
        let startOfDay = calendar.startOfDay(for: date)
        let components = calendar.dateComponents([.year, .month, .day], from: date)
        let year = components.year ?? 2026
        let month = components.month ?? 1
        let day = components.day ?? 1

        let lat = coordinate.latitude
        let lng = coordinate.longitude
        let params = parameters(for: settings.method)

        // Julian day at local noon-ish, shifted by longitude so the sun
        // position is evaluated for this meridian (PrayTimes convention).
        let julianDay = Self.julianDate(year: year, month: month, day: day) - lng / (15 * 24)
        let (declination, equationOfTime) = Self.sunPosition(julianDay: julianDay)

        // Solar noon in "sun time" hours.
        let midDay = Self.fixHour(12 - equationOfTime)

        func timeForAngle(_ angle: Double, morning: Bool) -> Double {
            // Hour angle at which the sun is `angle` degrees below horizon.
            // A negative angle means above the horizon (used for Asr).
            let cosH = (-Self.dsin(angle) - Self.dsin(declination) * Self.dsin(lat))
                / (Self.dcos(declination) * Self.dcos(lat))
            guard cosH >= -1, cosH <= 1 else { return .nan }
            let hourAngle = Self.dacos(cosH) / 15
            return morning ? midDay - hourAngle : midDay + hourAngle
        }

        var fajr = timeForAngle(params.fajrAngle, morning: true)
        let sunrise = timeForAngle(0.833, morning: true)
        let dhuhr = midDay

        // Asr: sun altitude whose shadow = factor × object + noon shadow.
        let shadowFactor: Double = settings.asrMadhhab == .hanafi ? 2 : 1
        let asrAltitude = Self.datan(1 / (shadowFactor + Self.dtan(abs(lat - declination))))
        var asr = timeForAngle(-asrAltitude, morning: false)

        var maghrib = timeForAngle(params.maghribAngle, morning: false)
        let sunset = timeForAngle(0.833, morning: false)

        var isha: Double
        if let minutes = params.ishaMinutesAfterMaghrib {
            isha = maghrib + minutes / 60
        } else {
            isha = timeForAngle(params.ishaAngle ?? 17, morning: false)
        }

        // High-latitude fallback (angle-based portion of the night):
        // when twilight never reaches the method angle — or would stretch
        // implausibly far into the night — Fajr/Isha take angle/60 of the
        // night (sunset→sunrise) instead.
        if sunrise.isFinite, sunset.isFinite {
            let night = 24 - (sunset - sunrise)
            if night > 0 {
                let fajrPortion = params.fajrAngle / 60 * night
                if !fajr.isFinite || (sunrise - fajr) > fajrPortion {
                    fajr = sunrise - fajrPortion
                }
                if params.ishaMinutesAfterMaghrib == nil, let ishaAngle = params.ishaAngle {
                    let ishaPortion = ishaAngle / 60 * night
                    if !isha.isFinite || (isha - sunset) > ishaPortion {
                        isha = sunset + ishaPortion
                    }
                }
                if params.maghribAngle > 0.833 {
                    let maghribPortion = params.maghribAngle / 60 * night
                    if !maghrib.isFinite || (maghrib - sunset) > maghribPortion {
                        maghrib = sunset + maghribPortion
                        if let minutes = params.ishaMinutesAfterMaghrib {
                            isha = maghrib + minutes / 60
                        }
                    }
                }
            }
        }
        // Polar day/night (sun never rises/sets): keep every time finite by
        // anchoring to solar noon rather than emitting NaN dates.
        if !asr.isFinite { asr = midDay + 3 }
        let raw: [(Prayer, Double)] = [
            (.fajr, fajr.isFinite ? fajr : midDay - 6),
            (.sunrise, sunrise.isFinite ? sunrise : midDay - 5),
            (.dhuhr, dhuhr),
            (.asr, asr),
            (.maghrib, maghrib.isFinite ? maghrib : midDay + 6),
            (.isha, isha.isFinite ? isha : midDay + 7.5),
        ]

        // Sun time → local clock time for the device's time zone on `date`.
        let timeZoneHours = Double(calendar.timeZone.secondsFromGMT(for: date)) / 3600
        let adjustment = timeZoneHours - lng / 15

        var times: [Prayer: Date] = [:]
        for (prayer, hours) in raw {
            let roundedMinutes = ((hours + adjustment) * 60).rounded()
            let userAdjustment = Double(settings.minuteAdjustments[prayer] ?? 0)
            times[prayer] = startOfDay.addingTimeInterval((roundedMinutes + userAdjustment) * 60)
        }
        return PrayerDay(date: startOfDay, times: times)
    }

    /// Initial great-circle bearing from `coordinate` to the Kaaba,
    /// in degrees clockwise from true north (0..<360).
    func qiblaBearing(from coordinate: Coordinate) -> Double {
        let lat = coordinate.latitude
        let deltaLng = Self.kaaba.longitude - coordinate.longitude
        let y = Self.dsin(deltaLng)
        let x = Self.dcos(lat) * Self.dtan(Self.kaaba.latitude)
            - Self.dsin(lat) * Self.dcos(deltaLng)
        return Self.fixAngle(Self.datan2(y, x))
    }

    /// Great-circle distance to the Kaaba in kilometres (haversine).
    func distanceToKaabaKm(from coordinate: Coordinate) -> Double {
        let earthRadiusKm = 6371.0
        let dLat = Self.degreesToRadians(Self.kaaba.latitude - coordinate.latitude)
        let dLng = Self.degreesToRadians(Self.kaaba.longitude - coordinate.longitude)
        let lat1 = Self.degreesToRadians(coordinate.latitude)
        let lat2 = Self.degreesToRadians(Self.kaaba.latitude)
        let a = sin(dLat / 2) * sin(dLat / 2)
            + cos(lat1) * cos(lat2) * sin(dLng / 2) * sin(dLng / 2)
        return earthRadiusKm * 2 * atan2(sqrt(a), sqrt(1 - a))
    }

    // MARK: - Astronomy helpers (all angles in degrees)

    private static func julianDate(year: Int, month: Int, day: Int) -> Double {
        var y = year
        var m = month
        if m <= 2 { y -= 1; m += 12 }
        let a = y / 100
        let b = 2 - a + a / 4
        return (365.25 * Double(y + 4716)).rounded(.down)
            + (30.6001 * Double(m + 1)).rounded(.down)
            + Double(day) + Double(b) - 1524.5
    }

    /// Returns (declination in degrees, equation of time in hours).
    private static func sunPosition(julianDay: Double) -> (declination: Double, equationOfTime: Double) {
        let d = julianDay - 2451545.0
        let g = fixAngle(357.529 + 0.98560028 * d)          // mean anomaly
        let q = fixAngle(280.459 + 0.98564736 * d)          // mean longitude
        let l = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g)) // ecliptic longitude
        let e = 23.439 - 0.00000036 * d                     // obliquity
        let rightAscension = fixHour(datan2(dcos(e) * dsin(l), dcos(l)) / 15)
        let declination = dasin(dsin(e) * dsin(l))
        var equationOfTime = q / 15 - rightAscension
        if equationOfTime > 12 { equationOfTime -= 24 }
        if equationOfTime < -12 { equationOfTime += 24 }
        return (declination, equationOfTime)
    }

    private static func degreesToRadians(_ degrees: Double) -> Double { degrees * .pi / 180 }
    private static func dsin(_ degrees: Double) -> Double { sin(degreesToRadians(degrees)) }
    private static func dcos(_ degrees: Double) -> Double { cos(degreesToRadians(degrees)) }
    private static func dtan(_ degrees: Double) -> Double { tan(degreesToRadians(degrees)) }
    private static func dasin(_ x: Double) -> Double { asin(x) * 180 / .pi }
    private static func dacos(_ x: Double) -> Double { acos(x) * 180 / .pi }
    private static func datan(_ x: Double) -> Double { atan(x) * 180 / .pi }
    private static func datan2(_ y: Double, _ x: Double) -> Double { atan2(y, x) * 180 / .pi }

    private static func fixAngle(_ angle: Double) -> Double {
        angle - 360 * (angle / 360).rounded(.down)
    }

    private static func fixHour(_ hour: Double) -> Double {
        hour - 24 * (hour / 24).rounded(.down)
    }
}

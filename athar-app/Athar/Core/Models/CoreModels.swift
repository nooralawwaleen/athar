import Foundation

struct Coordinate: Equatable, Codable, Sendable {
    var latitude: Double
    var longitude: Double
}

enum Prayer: String, CaseIterable, Codable, Sendable {
    case fajr, sunrise, dhuhr, asr, maghrib, isha

    var arabicName: String {
        switch self {
        case .fajr: return "الفجر"
        case .sunrise: return "الشروق"
        case .dhuhr: return "الظهر"
        case .asr: return "العصر"
        case .maghrib: return "المغرب"
        case .isha: return "العشاء"
        }
    }
}

struct PrayerDay: Equatable, Sendable {
    var date: Date
    var times: [Prayer: Date]
}

enum CalculationMethod: String, CaseIterable, Codable, Sendable {
    case ummAlQura, muslimWorldLeague, isna, egyptian, karachi
    case tehran, gulf, kuwait, qatar, singapore, turkey

    var arabicName: String {
        switch self {
        case .ummAlQura: return "أم القرى"
        case .muslimWorldLeague: return "رابطة العالم الإسلامي"
        case .isna: return "أمريكا الشمالية ISNA"
        case .egyptian: return "المصرية"
        case .karachi: return "كراتشي"
        case .tehran: return "طهران"
        case .gulf: return "الخليج"
        case .kuwait: return "الكويت"
        case .qatar: return "قطر"
        case .singapore: return "سنغافورة"
        case .turkey: return "تركيا"
        }
    }
}

enum AsrMadhhab: String, CaseIterable, Codable, Sendable {
    case shafi, hanafi
    var arabicName: String { self == .shafi ? "شافعي" : "حنفي" }
}

struct PrayerSettings: Equatable, Codable, Sendable {
    var method: CalculationMethod = .gulf
    var asrMadhhab: AsrMadhhab = .shafi
    var minuteAdjustments: [Prayer: Int] = [:]
}

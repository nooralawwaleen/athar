import Foundation

/// Offline prayer-time calculation. Implemented in Phase 1 with unit tests.
protocol PrayerCalculating: Sendable {
    func prayerDay(for date: Date, coordinate: Coordinate, settings: PrayerSettings) -> PrayerDay
    func qiblaBearing(from coordinate: Coordinate) -> Double
}

/// Location is requested only from an explicit user action, never on launch.
protocol LocationProviding: AnyObject {
    var currentCoordinate: Coordinate? { get }
    func requestWhenInUseAuthorization()
    func startUpdating()
    func stopUpdating()
}

/// Local notifications with rolling scheduling under the iOS 64-pending limit.
protocol NotificationScheduling: Sendable {
    func requestAuthorization() async -> Bool
    func schedulePrayerNotifications(days: [PrayerDay]) async
    func cancelAll() async
}

/// Bundled, versioned religious content. Every item carries its source;
/// content is never generated or altered by AI.
protocol ContentRepository: Sendable {
    var contentVersion: Int { get }
    func loadJSON<T: Decodable>(_ type: T.Type, resource: String) throws -> T
}

enum ContentError: Error {
    case resourceMissing(String)
}

import Foundation
import UserNotifications

extension Notification.Name {
    /// Posted when the user taps «صلّيت» on a prayer notification.
    /// userInfo: ["prayer": Prayer.rawValue]
    static let atharPrayerMarkedPrayed = Notification.Name("athar.prayer.markedPrayed")
}

/// Local prayer notifications implementing `NotificationScheduling`.
///
/// Rolling schedule capped at 60 pending requests (iOS allows 64):
/// each call replaces the previous prayer schedule with the soonest
/// future prayers from the supplied days. Sunrise is shown in the app
/// but is not a prayer, so it never gets a notification.
/// Actions: «صلّيت» (marks the tracker via NotificationCenter) and
/// «بعد ١٠ دقائق» (snoozes that one prayer by 10 minutes).
final class NotificationService: NSObject, NotificationScheduling, @unchecked Sendable {

    static let shared = NotificationService()

    static let categoryIdentifier = "ATHAR_PRAYER"
    static let prayedActionIdentifier = "ATHAR_PRAYED"
    static let snoozeActionIdentifier = "ATHAR_SNOOZE_10"

    private static let prayerPrefix = "athar.prayer."
    private static let snoozePrefix = "athar.snooze."
    private static let maxPending = 60

    private let center = UNUserNotificationCenter.current()

    override init() {
        super.init()
        registerCategory()
        center.delegate = self
    }

    private func registerCategory() {
        let prayed = UNNotificationAction(
            identifier: Self.prayedActionIdentifier,
            title: "صلّيت",
            options: []
        )
        let snooze = UNNotificationAction(
            identifier: Self.snoozeActionIdentifier,
            title: "بعد ١٠ دقائق",
            options: []
        )
        let category = UNNotificationCategory(
            identifier: Self.categoryIdentifier,
            actions: [prayed, snooze],
            intentIdentifiers: [],
            options: []
        )
        center.setNotificationCategories([category])
    }

    // MARK: - NotificationScheduling

    func requestAuthorization() async -> Bool {
        do {
            return try await center.requestAuthorization(options: [.alert, .sound, .badge])
        } catch {
            return false
        }
    }

    func schedulePrayerNotifications(days: [PrayerDay]) async {
        // Replace the rolling prayer schedule; keep any live snooze.
        let pending = await center.pendingNotificationRequests()
        let stale = pending
            .map(\.identifier)
            .filter { $0.hasPrefix(Self.prayerPrefix) }
        if !stale.isEmpty {
            center.removePendingNotificationRequests(withIdentifiers: stale)
        }

        let now = Date()
        let upcoming: [(prayer: Prayer, date: Date)] = days
            .flatMap { day in
                day.times.compactMap { prayer, date -> (Prayer, Date)? in
                    guard prayer != .sunrise, date > now else { return nil }
                    return (prayer, date)
                }
            }
            .sorted { $0.date < $1.date }

        for entry in upcoming.prefix(Self.maxPending) {
            let request = makeRequest(
                identifier: Self.prayerPrefix + entry.prayer.rawValue + ".\(Int(entry.date.timeIntervalSince1970))",
                prayer: entry.prayer,
                fireDate: entry.date
            )
            try? await center.add(request)
        }
    }

    func cancelAll() async {
        let pending = await center.pendingNotificationRequests()
        let ours = pending
            .map(\.identifier)
            .filter { $0.hasPrefix(Self.prayerPrefix) || $0.hasPrefix(Self.snoozePrefix) }
        if !ours.isEmpty {
            center.removePendingNotificationRequests(withIdentifiers: ours)
        }
    }

    // MARK: - Helpers

    private func makeRequest(identifier: String, prayer: Prayer, fireDate: Date) -> UNNotificationRequest {
        let content = UNMutableNotificationContent()
        content.title = "حان وقت صلاة \(prayer.arabicName)"
        content.body = "حيّ على الصلاة"
        content.sound = .default
        content.categoryIdentifier = Self.categoryIdentifier
        content.userInfo = ["prayer": prayer.rawValue]

        let components = Calendar.current.dateComponents(
            [.year, .month, .day, .hour, .minute, .second],
            from: fireDate
        )
        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
        return UNNotificationRequest(identifier: identifier, content: content, trigger: trigger)
    }

    private func snooze(prayer: Prayer) async {
        let fireDate = Date().addingTimeInterval(10 * 60)
        let request = makeRequest(
            identifier: Self.snoozePrefix + prayer.rawValue + ".\(Int(fireDate.timeIntervalSince1970))",
            prayer: prayer,
            fireDate: fireDate
        )
        try? await center.add(request)
    }
}

extension NotificationService: UNUserNotificationCenterDelegate {

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .sound]
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse
    ) async {
        let raw = response.notification.request.content.userInfo["prayer"] as? String
        guard let raw, let prayer = Prayer(rawValue: raw) else { return }

        switch response.actionIdentifier {
        case Self.snoozeActionIdentifier:
            await snooze(prayer: prayer)
        case Self.prayedActionIdentifier:
            await MainActor.run {
                NotificationCenter.default.post(
                    name: .atharPrayerMarkedPrayed,
                    object: nil,
                    userInfo: ["prayer": prayer.rawValue]
                )
            }
        default:
            break
        }
    }
}

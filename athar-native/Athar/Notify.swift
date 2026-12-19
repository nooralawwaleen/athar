import Foundation
import UserNotifications

/// Real prayer notifications with «صلّيت» / «بعد ١٠ دقائق» actions.
enum PrayerNotifications {
    static let categoryID = "ATHAR_PRAYER"

    static func registerCategory() {
        let prayed = UNNotificationAction(identifier: "PRAYED", title: "صلّيت ✓",
                                          options: [])
        let snooze = UNNotificationAction(identifier: "SNOOZE10", title: "بعد ١٠ دقائق",
                                          options: [])
        let category = UNNotificationCategory(identifier: categoryID,
                                              actions: [prayed, snooze],
                                              intentIdentifiers: [], options: [])
        UNUserNotificationCenter.current().setNotificationCategories([category])
    }

    static func requestAndSchedule(completion: @escaping (Bool) -> Void) {
        registerCategory()
        UNUserNotificationCenter.current()
            .requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                DispatchQueue.main.async {
                    if granted { scheduleNext7Days() }
                    completion(granted)
                }
            }
    }

    static func scheduleNext7Days() {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers:
            (0..<7).flatMap { d in ["fajr","dhuhr","asr","maghrib","isha"].map { "prayer-\(d)-\($0)" } })
        for offset in 0..<7 {
            guard let day = Calendar.current.date(byAdding: .day, value: offset, to: Date())
            else { continue }
            for entry in PrayerCalculator.day(for: day).entries where entry.id != "sunrise" {
                guard entry.date > Date() else { continue }
                let content = UNMutableNotificationContent()
                content.title = "حان وقت صلاة \(entry.name)"
                content.body = "حي على الصلاة — أَثَر"
                content.sound = .default
                content.categoryIdentifier = categoryID
                let comps = Calendar.current.dateComponents(
                    [.year, .month, .day, .hour, .minute], from: entry.date)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                center.add(UNNotificationRequest(
                    identifier: "prayer-\(offset)-\(entry.id)",
                    content: content, trigger: trigger))
            }
        }
    }

    static func cancelAll() {
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    }
}

/// Handles notification action taps (snooze reschedules +10 minutes).
final class NotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
    static let shared = NotificationDelegate()
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        if response.actionIdentifier == "SNOOZE10" {
            let content = response.notification.request.content.mutableCopy()
                as? UNMutableNotificationContent ?? UNMutableNotificationContent()
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 600, repeats: false)
            center.add(UNNotificationRequest(
                identifier: "snooze-\(Date().timeIntervalSince1970)",
                content: content, trigger: trigger))
        }
        completionHandler()
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification,
                                withCompletionHandler completionHandler:
                                @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound])
    }
}

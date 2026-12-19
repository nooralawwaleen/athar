import SwiftUI
import UserNotifications

@main
struct AtharApp: App {
    @StateObject private var store = AppStore()
    init() {
        UNUserNotificationCenter.current().delegate = NotificationDelegate.shared
        PrayerNotifications.registerCategory()
    }
    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .environment(\.layoutDirection, .rightToLeft)
                .preferredColorScheme(.light) // always light; night mode deleted
        }
    }
}

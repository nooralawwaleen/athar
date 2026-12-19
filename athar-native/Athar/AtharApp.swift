import SwiftUI

@main
struct AtharApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(\.layoutDirection, .rightToLeft)
                .preferredColorScheme(.light) // light only until night mode has a proper solution
        }
    }
}

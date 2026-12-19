import SwiftUI

/// Identity C: light grey / deep navy / one gold detail. Simple, elegant.
enum Theme {
    static let background = Color(red: 0.949, green: 0.957, blue: 0.969) // #F2F4F7
    static let navy = Color(red: 0.043, green: 0.180, blue: 0.290)       // deep navy
    static let gold = Color(red: 0.788, green: 0.612, blue: 0.184)       // one gold detail
    static let card = Color.white
    static let muted = Color(red: 0.42, green: 0.47, blue: 0.55)
    static let radius: CGFloat = 24
}

extension View {
    func atharCard() -> some View {
        self.background(Theme.card)
            .clipShape(RoundedRectangle(cornerRadius: Theme.radius, style: .continuous))
            .shadow(color: Theme.navy.opacity(0.06), radius: 12, x: 0, y: 4)
    }
}

enum Haptics {
    static func tap() { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
    static func select() { UISelectionFeedbackGenerator().selectionChanged() }
}

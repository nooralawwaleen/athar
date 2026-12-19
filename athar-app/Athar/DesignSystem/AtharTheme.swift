import SwiftUI

/// Design system — OLD PROJECT COLOURS ONLY (Saidmuhsin, 2026-12-20).
/// The master prompt's emerald/ivory palette is intentionally NOT used.
/// Always light: night mode was deleted by Saidmuhsin and stays deleted.
enum AtharTheme {
    static let background = Color(hex: 0xF1F2F9) // lavender-grey
    static let navy = Color(hex: 0x0A1F5C)
    static let navyDeep = Color(hex: 0x071641)
    static let periwinkle = Color(hex: 0x7C8CDA)
    static let lavender = Color(hex: 0xDDE1F7)
    static let gold = Color(hex: 0xC99C2F)
    static let card = Color.white
    static let muted = Color(hex: 0x66708C)

    static let radius: CGFloat = 20
    static let cardShadow = navy.opacity(0.07)
    static let pagePadding: CGFloat = 20
    static let sectionSpacing: CGFloat = 24
}

extension Color {
    init(hex: UInt32) {
        self.init(
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}

extension View {
    /// White rounded card, radius 20, navy 7% shadow — old project card.
    func atharCard() -> some View {
        self
            .background(AtharTheme.card)
            .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
            .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
    }
}

enum AtharFont {
    // System UI font everywhere (SF Arabic). Mushaf font arrives with Quran phase.
    static let largeTitle = Font.system(size: 30, weight: .bold)
    static let title = Font.system(size: 22, weight: .bold)
    static let headline = Font.system(size: 17, weight: .semibold)
    static let body = Font.system(size: 16)
    static let caption = Font.system(size: 13)
}

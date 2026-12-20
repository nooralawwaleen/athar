import SwiftUI
import UIKit

/// Glass amount (خفيف / متوسط / قوي) — Saidmuhsin request, medium default.
enum GlassAmount: String, CaseIterable {
    case light, medium, strong
    var title: String {
        switch self { case .light: return "خفيف"; case .medium: return "متوسط"; case .strong: return "قوي" }
    }
    var material: Material {
        switch self { case .light: return .ultraThinMaterial; case .medium: return .thinMaterial; case .strong: return .regularMaterial }
    }
    var fillOpacity: Double {
        switch self { case .light: return 0.35; case .medium: return 0.55; case .strong: return 0.78 }
    }
    var borderOpacity: Double {
        switch self { case .light: return 0.35; case .medium: return 0.55; case .strong: return 0.85 }
    }
}

enum AtharSettingsKeys {
    static let glassAmount = "athar.glass.amount"
    static let fontScale = "athar.font.scale"
    static let grandparent = "athar.accessibility.grandparent"
    static let englishUI = "athar.ui.english"
    static let homeOrder = "athar.home.order"
    static let tafsirOn = "athar.quran.tafsirOn"
    static let translationOn = "athar.quran.translationOn"
    static let tajweedOn = "athar.quran.tajweedOn"
    static let wordByWordOn = "athar.quran.wbwOn"
}

/// Animated glass backdrop: lavender field with soft navy/periwinkle/gold orbs.
struct GlassBackground: View {
    @State private var drift = false
    var body: some View {
        // Orbs live in an overlay so their fixed 340–420pt frames can
        // never widen the layout past a narrow phone screen (that was
        // clipping every title on iPhone SE width).
        AtharTheme.background
            .overlay {
                ZStack {
                    Circle().fill(AtharTheme.periwinkle.opacity(0.35)).frame(width: 420, height: 420)
                        .blur(radius: 70).offset(x: drift ? -140 : -90, y: -260)
                    Circle().fill(AtharTheme.gold.opacity(0.28)).frame(width: 340, height: 340)
                        .blur(radius: 80).offset(x: drift ? 170 : 120, y: 240)
                    Circle().fill(AtharTheme.navy.opacity(0.16)).frame(width: 380, height: 380)
                        .blur(radius: 90).offset(x: 60, y: drift ? 60 : -40)
                }
            }
            .clipped()
            .ignoresSafeArea()
        .onAppear { withAnimation(.easeInOut(duration: 9).repeatForever(autoreverses: true)) { drift = true } }
        .accessibilityHidden(true)
    }
}

extension View {
    /// Liquid-glass card honouring the user's glass-amount setting.
    func glassCard(cornerRadius: CGFloat = AtharTheme.radius) -> some View {
        modifier(GlassCardModifier(cornerRadius: cornerRadius))
    }
    func atharHaptic(_ style: UIImpactFeedbackGenerator.FeedbackStyle = .light) -> some View {
        onTapGesture { UIImpactFeedbackGenerator(style: style).impactOccurred() }
    }
}

struct GlassCardModifier: ViewModifier {
    let cornerRadius: CGFloat
    @AppStorage(AtharSettingsKeys.glassAmount) private var raw: String = GlassAmount.medium.rawValue
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    func body(content: Content) -> some View {
        let amount = GlassAmount(rawValue: raw) ?? .medium
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        return content
            .background {
                if reduceTransparency {
                    shape.fill(Color.white)
                } else {
                    shape.fill(amount.material)
                        .overlay(shape.fill(Color.white.opacity(amount.fillOpacity * 0.45)))
                        .overlay(shape.strokeBorder(
                            LinearGradient(colors: [Color.white.opacity(amount.borderOpacity), AtharTheme.periwinkle.opacity(0.35), Color.white.opacity(0.15)],
                                           startPoint: .topLeading, endPoint: .bottomTrailing),
                            lineWidth: 1.2))
                        .overlay(alignment: .top) {
                            Capsule().fill(Color.white.opacity(0.55)).frame(height: 1.5)
                                .padding(.horizontal, 28).padding(.top, 1)
                        }
                }
            }
            .clipShape(shape)
            .shadow(color: AtharTheme.navy.opacity(0.10), radius: 18, x: 0, y: 8)
    }
}

/// Glass section header used across extras.
struct GlassHeader: View {
    let title: String
    var subtitle: String? = nil
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(AtharFont.largeTitle).foregroundStyle(AtharTheme.navy)
            if let subtitle { Text(subtitle).font(AtharFont.caption).foregroundStyle(AtharTheme.muted) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Skeleton placeholder (speed/loading states).
struct SkeletonCard: View {
    @State private var pulse = false
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            RoundedRectangle(cornerRadius: 8).fill(AtharTheme.lavender).frame(width: 140, height: 18)
            RoundedRectangle(cornerRadius: 8).fill(AtharTheme.lavender.opacity(0.7)).frame(height: 14)
            RoundedRectangle(cornerRadius: 8).fill(AtharTheme.lavender.opacity(0.5)).frame(width: 200, height: 14)
        }
        .padding(20).frame(maxWidth: .infinity, alignment: .leading).glassCard()
        .opacity(pulse ? 0.55 : 1)
        .onAppear { withAnimation(.easeInOut(duration: 0.9).repeatForever(autoreverses: true)) { pulse = true } }
        .accessibilityLabel("جارٍ التحميل")
    }
}

enum AtharHaptics {
    static func tap() { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
    static func success() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
    static func selection() { UISelectionFeedbackGenerator().selectionChanged() }
}

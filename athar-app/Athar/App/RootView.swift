import SwiftUI

enum AtharTab: String, CaseIterable {
    case home, quran, prayer, azkar, more

    var title: String {
        switch self {
        case .home: return "الرئيسية"
        case .quran: return "القرآن"
        case .prayer: return "الصلاة"
        case .azkar: return "الأذكار"
        case .more: return "المزيد"
        }
    }

    var icon: String {
        switch self {
        case .home: return "house.fill"
        case .quran: return "book.fill"
        case .prayer: return "clock.fill"
        case .azkar: return "hands.sparkles.fill"
        case .more: return "ellipsis.circle.fill"
        }
    }
}

/// Navigation shell (Phase 0). iPad uses the same layout language as
/// iPhone — floating pill tab bar, full-width content — just wider.
struct RootView: View {
    @State private var selected: AtharTab = RootView.launchTab
    @AppStorage("athar.onboarding.done") private var onboardingDone = false

    /// Screenshot/QA launch arg:
    /// -atharScreen home|quran|prayer|azkar|more|qibla|tasbih|onboarding
    private static var launchScreen: String {
        let args = ProcessInfo.processInfo.arguments
        if let index = args.firstIndex(of: "-atharScreen"), index + 1 < args.count {
            return args[index + 1]
        }
        return "home"
    }

    private static var launchTab: AtharTab {
        AtharTab(rawValue: launchScreen) ?? .home
    }

    var body: some View {
        if RootView.launchScreen == "onboarding"
            || (!onboardingDone && !ProcessInfo.processInfo.arguments.contains("-atharScreen")) {
            OnboardingView { onboardingDone = true }
                .background(AtharTheme.background.ignoresSafeArea())
        } else if RootView.launchScreen == "qibla" {
            QiblaView()
        } else if RootView.launchScreen == "tasbih" {
            ZStack(alignment: .bottom) {
                AtharTheme.background.ignoresSafeArea()
                TasbihView()
            }
        } else {
            mainShell
        }
    }

    private var mainShell: some View {
        ZStack(alignment: .bottom) {
            AtharTheme.background.ignoresSafeArea()

            Group {
                switch selected {
                case .home: HomeView()
                case .quran: QuranView()
                case .prayer: PrayerView()
                case .azkar: AzkarView()
                case .more: MoreView()
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            PillTabBar(selected: $selected)
                .padding(.bottom, 14)
        }
    }
}

struct PillTabBar: View {
    @Binding var selected: AtharTab

    var body: some View {
        HStack(spacing: 4) {
            ForEach(AtharTab.allCases, id: \.self) { tab in
                Button {
                    withAnimation(.easeInOut(duration: 0.2)) { selected = tab }
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: tab.icon)
                            .font(.system(size: 16, weight: .semibold))
                        if selected == tab {
                            Text(tab.title)
                                .font(.system(size: 14, weight: .bold))
                        }
                    }
                    .foregroundStyle(selected == tab ? Color.white : AtharTheme.muted)
                    .padding(.horizontal, selected == tab ? 16 : 12)
                    .padding(.vertical, 11)
                    .background(selected == tab ? AtharTheme.navy : Color.clear)
                    .clipShape(Capsule())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(tab.title)
            }
        }
        .padding(6)
        .background(Color.white.opacity(0.92))
        .clipShape(Capsule())
        .shadow(color: AtharTheme.navy.opacity(0.12), radius: 18, x: 0, y: 6)
    }
}

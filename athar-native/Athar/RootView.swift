import SwiftUI

enum AtharTab: String, CaseIterable, Identifiable {
    case home = "الرئيسية", learn = "تعلّم", mushaf = "المصحف", worship = "عبادة", profile = "ملفي"
    var id: String { rawValue }
    var symbol: String {
        switch self {
        case .home: return "house"
        case .learn: return "books.vertical"
        case .mushaf: return "book.closed"
        case .worship: return "moon.stars"
        case .profile: return "person.crop.circle"
        }
    }
}

struct RootView: View {
    @Environment(\.horizontalSizeClass) private var sizeClass
    @State private var tab: AtharTab = .home

    var body: some View {
        Group {
            if sizeClass == .regular {
                NavigationSplitView {
                    List(selection: Binding(
                        get: { Optional(tab) },
                        set: { if let value = $0 { tab = value } }
                    )) {
                        ForEach(AtharTab.allCases) { item in
                            Label(item.rawValue, systemImage: item.symbol).tag(item)
                        }
                    }
                    .navigationTitle("أَثَر")
                } detail: {
                    screen(for: tab)
                }
            } else {
                TabView(selection: $tab) {
                    ForEach(AtharTab.allCases) { item in
                        screen(for: item)
                            .tabItem { Label(item.rawValue, systemImage: item.symbol) }
                            .tag(item)
                    }
                }
                .tint(Theme.navy)
            }
        }
        .onChange(of: tab) { _ in Haptics.select() }
    }

    @ViewBuilder
    private func screen(for tab: AtharTab) -> some View {
        switch tab {
        case .home: HomeView()
        case .learn: LearnView()
        case .mushaf: MushafView()
        case .worship: WorshipView()
        case .profile: ProfileView()
        }
    }
}

import SwiftUI

enum AtharTab: String, CaseIterable, Identifiable {
    case home = "الرئيسية", learn = "تعلّم", mushaf = "المصحف", worship = "عبادة", profile = "ملفي"
    var id: String { rawValue }
    var symbol: String {
        switch self {
        case .home: return "house.fill"
        case .learn: return "books.vertical.fill"
        case .mushaf: return "book.closed.fill"
        case .worship: return "moon.stars.fill"
        case .profile: return "person.crop.circle.fill"
        }
    }
}

struct RootView: View {
    @EnvironmentObject var store: AppStore
    @Environment(\.horizontalSizeClass) private var sizeClass
    @State private var tab: AtharTab = .home
    @State private var columnVisibility: NavigationSplitViewVisibility = .all
    @State private var paths: [AtharTab: [String]] = [:]

    init() {
        // Screenshot automation / deep link: -atharScreen <name>
        let args = ProcessInfo.processInfo.arguments
        if let i = args.firstIndex(of: "-atharScreen"), i + 1 < args.count {
            switch args[i + 1] {
            case "learn": _tab = State(initialValue: .learn)
            case "mushaf": _tab = State(initialValue: .mushaf)
            case "worship": _tab = State(initialValue: .worship)
            case "profile": _tab = State(initialValue: .profile)
            case "qibla":
                _tab = State(initialValue: .worship)
                _paths = State(initialValue: [.worship: ["qibla"]])
            case "journal":
                _tab = State(initialValue: .worship)
                _paths = State(initialValue: [.worship: ["journal"]])
            case "adhkar":
                _tab = State(initialValue: .worship)
                _paths = State(initialValue: [.worship: ["adhkar:morning"]])
            default: break
            }
        }
    }

    private var pathBinding: Binding<[String]> {
        Binding(get: { paths[tab] ?? [] }, set: { paths[tab] = $0 })
    }
    private var inDetail: Bool { !(paths[tab] ?? []).isEmpty }

    var body: some View {
        Group {
            if sizeClass == .regular {
                NavigationSplitView(columnVisibility: $columnVisibility) {
                    List(selection: Binding(
                        get: { Optional(tab) },
                        set: { if let v = $0 { tab = v } }
                    )) {
                        ForEach(AtharTab.allCases) { item in
                            Label(item.rawValue, systemImage: item.symbol).tag(item)
                        }
                    }
                    .navigationTitle("أَثَر")
                    .tint(Theme.navy)
                    .navigationSplitViewColumnWidth(min: 220, ideal: 260, max: 320)
                } detail: {
                    navStack.frame(maxWidth: .infinity, maxHeight: .infinity)
                }
                .navigationSplitViewStyle(.balanced)
            } else {
                ZStack(alignment: .bottom) {
                    navStack
                    if !inDetail { pillBar.padding(.bottom, 10) }
                }
            }
        }
        .onChange(of: tab) { _ in Haptics.select() }
    }

    private var navStack: some View {
        NavigationStack(path: pathBinding) {
            screen(for: tab)
                .navigationDestination(for: String.self) { route in
                    destination(route)
                }
        }
        .tint(Theme.navy)
    }

    /// Floating pill tab bar (FlutterFlow design): glass white, centered,
    /// active tab is a filled navy pill with icon + label.
    private var pillBar: some View {
        HStack(spacing: 4) {
            ForEach(AtharTab.allCases) { item in
                Button {
                    tab = item
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: item.symbol)
                        if tab == item {
                            Text(item.rawValue).font(.footnote.weight(.bold))
                        }
                    }
                    .padding(.horizontal, tab == item ? 14 : 10)
                    .frame(minWidth: 48, minHeight: 48)
                    .background(tab == item ? Theme.navy : Color.clear)
                    .foregroundColor(tab == item ? .white : Theme.muted)
                    .clipShape(Capsule())
                }
                .accessibilityLabel(item.rawValue)
            }
        }
        .padding(6)
        .background(.ultraThinMaterial)
        .background(Color.white.opacity(store.glass == "خفيف" ? 0.55 : store.glass == "قوي" ? 0.92 : 0.75))
        .clipShape(Capsule())
        .shadow(color: Theme.navy.opacity(0.16), radius: 18, x: 0, y: 6)
        .animation(.easeInOut(duration: 0.2), value: tab)
    }

    @ViewBuilder
    private func screen(for tab: AtharTab) -> some View {
        switch tab {
        case .home: HomeView(goTab: { self.tab = $0 })
        case .learn: LearnView()
        case .mushaf: MushafView()
        case .worship: WorshipView()
        case .profile: ProfileView()
        }
    }

    @ViewBuilder
    private func destination(_ route: String) -> some View {
        if route == "qibla" {
            QiblaView()
        } else if route == "journal" {
            DuaJournalView()
        } else if route == "tasbih" {
            TasbihView()
        } else if route == "ramadan" {
            RamadanView()
        } else if route == "characters" {
            CharacterPickerView()
        } else if route == "harvest" {
            HarvestView()
        } else if route.hasPrefix("lesson:") {
            LessonReaderView(id: String(route.dropFirst(7)))
        } else if route.hasPrefix("book:") {
            BookReaderView(id: String(route.dropFirst(5)))
        } else if route.hasPrefix("adhkar:") {
            AdhkarReaderView(id: String(route.dropFirst(7)))
        } else {
            Text("أَثَر").foregroundColor(Theme.navy)
        }
    }
}

import SwiftUI

struct ContentView: View {
    @EnvironmentObject var app: AppState

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            switch app.screen {
            case .menu:
                MenuView()
            case .howTo:
                HowToView()
            case .maps:
                MapSelectView()
            case .settings:
                SettingsView()
            case .game(let map):
                GameView(map: map,
                         round: app.round,
                         carryScore: app.carryScore,
                         seed: app.currentSeed,
                         screenshotMode: app.screenshotMode,
                         screenshotAim: app.screenshotAim,
                         language: app.language)
                    .id(app.gameSession)
            }
        }
        .environment(\.layoutDirection, app.language.isRTL ? .rightToLeft : .leftToRight)
    }
}

// MARK: - Shared styling

struct CrowButton: View {
    let title: String
    let icon: String
    var prominent: Bool = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 10) {
                Image(systemName: icon)
                Text(title).font(.headline)
            }
            .frame(maxWidth: 320)
            .padding(.vertical, 15)
            .foregroundColor(prominent ? .black : .white)
            .background(prominent ? Color.orange : Color.white.opacity(0.14))
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(Color.white.opacity(prominent ? 0 : 0.25), lineWidth: 1))
        }
        .buttonStyle(.plain)
        .contentShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

struct BackBar: View {
    let title: String
    @EnvironmentObject var app: AppState
    var body: some View {
        HStack {
            Button {
                app.screen = .menu
            } label: {
                Image(systemName: app.language.isRTL ? "chevron.right" : "chevron.left")
                    .font(.headline)
                    .foregroundColor(.white)
                    .frame(width: 42, height: 42)
                    .background(Color.white.opacity(0.14))
                    .clipShape(Circle())
                    .contentShape(Circle())
            }
            Text(title).font(.title2.bold()).foregroundColor(.white)
            Spacer()
        }
    }
}

struct HeroBackground: View {
    var body: some View {
        // Constrain + clip: scaledToFill otherwise reports a size larger
        // than the screen and pushes sibling content off-screen in the
        // ZStack (r50 iPhone maps/settings started below mid-screen,
        // lower cards unreachable with no ScrollView).
        GeometryReader { geo in
        ZStack {
            LinearGradient(colors: [Color(red: 0.1, green: 0.08, blue: 0.28),
                                    Color(red: 0.55, green: 0.22, blue: 0.16),
                                    Color(red: 0.08, green: 0.05, blue: 0.1)],
                           startPoint: .top, endPoint: .bottom)
            Image("Hero")
                .resizable()
                .scaledToFill()
                .opacity(0.92)
            LinearGradient(colors: [Color.black.opacity(0.25), Color.clear, Color.black.opacity(0.82)],
                           startPoint: .top, endPoint: .bottom)
        }
        .frame(width: geo.size.width, height: geo.size.height)
        .clipped()
        }
        .ignoresSafeArea()
        .allowsHitTesting(false)
    }
}

// MARK: - Main menu
// Native menu over a live animated SceneKit background (MenuScene.swift).
// v1 used baked key art + invisible tap zones: Color.clear zones had no
// hit area and the 16:9 art cropped on iPad 4:3, so no button worked.

struct MenuView: View {
    @EnvironmentObject var app: AppState

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            let h = geo.size.height
            // Compact (iPhone landscape ~393pt tall) vs regular (iPad).
            let compact = h < 500
            let titleSize: CGFloat = compact ? 46 : 64
            let playW: CGFloat = compact ? 210 : 250
            let sideW: CGFloat = max(118, min(168, (w - playW - 120) / 3))

            ZStack {
                // Sunny-sky fallback: if SceneKit is slow to present its
                // first frame (seen black on iPhone simulator, r45), the
                // menu still reads as daytime, never a black void.
                LinearGradient(colors: [Color(red: 0.35, green: 0.62, blue: 0.94),
                                        Color(red: 0.72, green: 0.85, blue: 0.97),
                                        Color(red: 0.93, green: 0.85, blue: 0.70)],
                               startPoint: .top, endPoint: .bottom)
                    .ignoresSafeArea()
                    .allowsHitTesting(false)
                MenuSceneView()
                    .ignoresSafeArea()
                    .allowsHitTesting(false)
                // Readability gradients (never block touches).
                LinearGradient(colors: [Color.black.opacity(0.26), Color.clear],
                               startPoint: .top, endPoint: .center)
                    .ignoresSafeArea()
                    .allowsHitTesting(false)
                LinearGradient(colors: [Color.clear, Color.black.opacity(0.34)],
                               startPoint: .center, endPoint: .bottom)
                    .ignoresSafeArea()
                    .allowsHitTesting(false)

                VStack(spacing: 0) {
                    // Title block (leading side; flips with language).
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(app.strings.title)
                                .font(.system(size: titleSize, weight: .black, design: .rounded))
                                .foregroundColor(.white)
                                .shadow(color: .black.opacity(0.65), radius: 6, y: 3)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)
                            Text(app.strings.subtitle)
                                .font(compact ? .headline : .title3.bold())
                                .foregroundColor(Color(red: 1.0, green: 0.78, blue: 0.45))
                                .shadow(color: .black.opacity(0.7), radius: 4, y: 2)
                                .lineLimit(1)
                                .minimumScaleFactor(0.7)
                        }
                        Spacer()
                        if app.carryScore != 0 || app.round > 1 {
                            Text(app.strings.roundScore(round: app.round, score: app.carryScore))
                                .font(.caption.bold())
                                .foregroundColor(.orange)
                                .padding(.horizontal, 14).padding(.vertical, 7)
                                .background(Color.black.opacity(0.34))
                                .clipShape(Capsule())
                                .overlay(Capsule().stroke(Color.orange.opacity(0.5), lineWidth: 1))
                        }
                    }

                    Spacer()

                    // Real native buttons — always hit-testable, sized to
                    // fit both iPhone 19.5:9 and iPad 4:3 landscape.
                    HStack(spacing: 14) {
                        Button { app.screen = .maps } label: {
                            HStack(spacing: 10) {
                                Image(systemName: "play.fill")
                                Text(app.strings.play).font(.title2.bold())
                            }
                            .foregroundColor(.black)
                            .frame(width: playW, height: compact ? 62 : 72)
                            .background(LinearGradient(colors: [Color(red: 1.0, green: 0.62, blue: 0.12),
                                                                Color(red: 0.96, green: 0.42, blue: 0.08)],
                                                       startPoint: .top, endPoint: .bottom))
                            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
                                .stroke(Color.white.opacity(0.55), lineWidth: 1.5))
                            .shadow(color: .black.opacity(0.5), radius: 8, y: 4)
                            .contentShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                        }
                        .buttonStyle(.plain)

                        menuButton(title: app.strings.maps, icon: "map.fill", width: sideW, compact: compact) {
                            app.screen = .maps
                        }
                        menuButton(title: app.strings.settings, icon: "gearshape.fill", width: sideW, compact: compact) {
                            app.screen = .settings
                        }
                        menuButton(title: app.strings.howToPlay, icon: "questionmark.circle.fill", width: sideW, compact: compact) {
                            app.screen = .howTo
                        }
                        Spacer(minLength: 0)
                    }
                }
                .padding(.horizontal, compact ? 28 : 40)
                .padding(.top, compact ? 18 : 30)
                .padding(.bottom, compact ? 20 : 32)
                .frame(width: w, height: h)
            }
            .frame(width: w, height: h)
        }
        .ignoresSafeArea()
    }

    private func menuButton(title: String, icon: String, width: CGFloat,
                            compact: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 8) {
                Image(systemName: icon)
                Text(title).font(compact ? .headline : .title3.bold()).lineLimit(1).minimumScaleFactor(0.65)
            }
            .foregroundColor(.white)
            .frame(width: width, height: compact ? 62 : 72)
            .background(Color(red: 0.05, green: 0.10, blue: 0.20).opacity(0.82))
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(Color.white.opacity(0.35), lineWidth: 1.2))
            .shadow(color: .black.opacity(0.45), radius: 6, y: 3)
            .contentShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}

// MARK: - How to play

struct HowToRow: Identifiable {
    let id = UUID()
    let icon: String
    let title: String
    let body: String
}

struct HowToView: View {
    @EnvironmentObject var app: AppState

    private var rows: [HowToRow] {
        app.strings.howToRows.map { HowToRow(icon: $0.icon, title: $0.title, body: $0.body) }
    }

    var body: some View {
        ZStack {
            HeroBackground()
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    BackBar(title: app.strings.howToPlay)
                    ForEach(rows) { row in
                        HStack(alignment: .top, spacing: 14) {
                            Image(systemName: row.icon)
                                .font(.title3)
                                .foregroundColor(.orange)
                                .frame(width: 44, height: 44)
                                .background(Color.white.opacity(0.12))
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                            VStack(alignment: .leading, spacing: 4) {
                                Text(row.title).font(.headline).foregroundColor(.white)
                                Text(row.body).font(.subheadline).foregroundColor(.white.opacity(0.82))
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                        .padding(14)
                        .background(Color.black.opacity(0.26))
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                    }
                    CrowButton(title: app.strings.chooseMap, icon: "map.fill", prominent: true) {
                        app.screen = .maps
                    }
                    .frame(maxWidth: .infinity)
                }
                .padding(20)
                .frame(maxWidth: 920)
                .frame(maxWidth: .infinity)
            }
        }
    }
}

// MARK: - Map select
// No ScrollView: in landscape the scroll view started scrolled past the
// back bar + first card (r45 screenshots). Three compact cards fit both
// iPhone (~393pt tall) and iPad landscape without scrolling.

struct MapSelectView: View {
    @EnvironmentObject var app: AppState

    private func gradient(for map: MapKind) -> [Color] {
        switch map {
        case .rooftop: return [Color(red: 0.85, green: 0.42, blue: 0.25), Color(red: 0.25, green: 0.16, blue: 0.45)]
        case .garden: return [Color(red: 0.25, green: 0.62, blue: 0.3), Color(red: 0.12, green: 0.35, blue: 0.55)]
        case .station: return [Color(red: 0.2, green: 0.35, blue: 0.6), Color(red: 0.12, green: 0.12, blue: 0.28)]
        }
    }

    var body: some View {
        GeometryReader { geo in
            let compact = geo.size.height < 500
            ZStack {
                HeroBackground()
                VStack(spacing: compact ? 8 : 16) {
                    BackBar(title: app.strings.chooseMissionArea)
                    ForEach(MapKind.allCases) { map in
                        Button {
                            app.startGame(map: map)
                        } label: {
                            HStack(spacing: 16) {
                                Image(systemName: map.iconName)
                                    .font(.system(size: compact ? 22 : 34))
                                    .foregroundColor(.white)
                                    .frame(width: compact ? 44 : 72, height: compact ? 44 : 72)
                                    .background(Color.black.opacity(0.3))
                                    .clipShape(RoundedRectangle(cornerRadius: 18))
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(app.strings.mapTitle(map))
                                        .font(compact ? .headline : .title3.bold())
                                        .foregroundColor(.white)
                                    Text(app.strings.mapSubtitle(map))
                                        .font(compact ? .caption : .subheadline)
                                        .foregroundColor(.white.opacity(0.85))
                                        .multilineTextAlignment(.leading)
                                        .lineLimit(compact ? 1 : 2)
                                    Text(app.strings.agentsFlock)
                                        .font(.caption.bold())
                                        .foregroundColor(.orange)
                                }
                                Spacer()
                                Image(systemName: app.language.isRTL ? "chevron.left" : "chevron.right")
                                    .foregroundColor(.white.opacity(0.7))
                            }
                            .padding(compact ? 10 : 16)
                            .background(LinearGradient(colors: gradient(for: map),
                                                       startPoint: .topLeading, endPoint: .bottomTrailing)
                                .opacity(0.92))
                            .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous)
                                .stroke(Color.white.opacity(0.22), lineWidth: 1))
                        }
                        .buttonStyle(.plain)
                    }
                    Text(app.strings.roundDifficulty(round: app.round))
                        .font(.caption)
                        .foregroundColor(.white.opacity(0.65))
                    Spacer(minLength: 0)
                }
                .padding(compact ? 14 : 20)
                .frame(maxWidth: 920)
                .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
            }
        }
        .ignoresSafeArea()
    }
}

// MARK: - Settings
// Two columns, no ScrollView: landscape scroll started past the language
// picker (r45 screenshots).

struct SettingsView: View {
    @EnvironmentObject var app: AppState

    var body: some View {
        GeometryReader { geo in
            let compact = geo.size.height < 500
            ZStack {
                HeroBackground()
                VStack(alignment: .leading, spacing: compact ? 10 : 16) {
                    BackBar(title: app.strings.settings)
                    HStack(alignment: .top, spacing: 14) {
                        VStack(spacing: compact ? 10 : 14) {
                            settingCard(compact: compact, icon: "globe", title: app.strings.language) {
                                Picker(app.strings.language, selection: $app.language) {
                                    ForEach(GameLanguage.allCases) { lang in
                                        Text(lang.pickerName).tag(lang)
                                    }
                                }
                                .pickerStyle(.segmented)
                            }
                            settingCard(compact: compact, icon: "camera.rotate.fill", title: app.strings.cameraSensitivity) {
                                HStack {
                                    Text(app.strings.slow).font(.caption).foregroundColor(.white.opacity(0.7))
                                    Slider(value: $app.cameraSensitivity, in: 0.4...2.0)
                                        .tint(.orange)
                                    Text(app.strings.fast).font(.caption).foregroundColor(.white.opacity(0.7))
                                }
                            }
                        }
                        VStack(spacing: compact ? 10 : 14) {
                            settingCard(compact: compact, icon: "speaker.wave.2.fill", title: app.strings.sound) {
                                Toggle(app.strings.enableSounds, isOn: $app.soundEnabled)
                                    .foregroundColor(.white)
                                    .tint(.orange)
                                if app.soundEnabled {
                                    HStack {
                                        Image(systemName: "speaker.fill").foregroundColor(.white.opacity(0.7))
                                        Slider(value: $app.soundVolume, in: 0...1)
                                            .tint(.orange)
                                        Image(systemName: "speaker.wave.3.fill").foregroundColor(.white.opacity(0.7))
                                    }
                                }
                            }
                            settingCard(compact: compact, icon: "iphone.radiowaves.left.and.right", title: app.strings.haptics) {
                                Toggle(app.strings.hapticsToggle, isOn: $app.hapticsEnabled)
                                    .foregroundColor(.white)
                                    .tint(.orange)
                            }
                            Text(app.strings.settingsSaved)
                                .font(.caption)
                                .foregroundColor(.white.opacity(0.6))
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                    Spacer(minLength: 0)
                }
                .padding(compact ? 14 : 20)
                .frame(maxWidth: 980)
                .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
            }
        }
        .ignoresSafeArea()
    }

    @ViewBuilder
    private func settingCard<Content: View>(compact: Bool, icon: String, title: String,
                                            @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: compact ? 8 : 12) {
            HStack(spacing: 10) {
                Image(systemName: icon).foregroundColor(.orange)
                Text(title).font(.headline).foregroundColor(.white)
            }
            content()
        }
        .padding(compact ? 12 : 16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.black.opacity(0.45))
        .clipShape(RoundedRectangle(cornerRadius: 18))
    }
}

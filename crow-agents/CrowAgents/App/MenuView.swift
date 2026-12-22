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
                         screenshotAim: app.screenshotAim)
                    .id(app.gameSession)
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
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
                Image(systemName: "chevron.right")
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
                    // Title block (leading = right in RTL).
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("عملاء الغراب")
                                .font(.system(size: titleSize, weight: .black, design: .rounded))
                                .foregroundColor(.white)
                                .shadow(color: .black.opacity(0.65), radius: 6, y: 3)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)
                            Text("اختبئ بين السرب… واكشف العملاء")
                                .font(compact ? .headline : .title3.bold())
                                .foregroundColor(Color(red: 1.0, green: 0.78, blue: 0.45))
                                .shadow(color: .black.opacity(0.7), radius: 4, y: 2)
                                .lineLimit(1)
                                .minimumScaleFactor(0.7)
                        }
                        Spacer()
                        if app.carryScore != 0 || app.round > 1 {
                            Text("الجولة \(app.round) • النقاط \(app.carryScore)")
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
                                Text("العب").font(.title2.bold())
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

                        menuButton(title: "الخرائط", icon: "map.fill", width: sideW, compact: compact) {
                            app.screen = .maps
                        }
                        menuButton(title: "الإعدادات", icon: "gearshape.fill", width: sideW, compact: compact) {
                            app.screen = .settings
                        }
                        menuButton(title: "كيف تلعب", icon: "questionmark.circle.fill", width: sideW, compact: compact) {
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
                Text(title).font(compact ? .headline : .title3.bold()).lineLimit(1)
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

    private let rows: [HowToRow] = [
        HowToRow(icon: "bird.fill", title: "أنت عميل متخفٍّ", body: "أنت غراب بنظارة وشنب، وسبعة عملاء آخرين مختبئون وسط سرب من الغربان العادية. اقضِ عليهم قبل أن يقضوا عليك."),
        HowToRow(icon: "eye.fill", title: "راقب الأخطاء المريبة", body: "العميل يحدّق بك، يميل رأسه مرارًا، يمشي بخط مستقيم طويل دون نقر، أو يقف جامدًا. الغراب العادي ينقر الفتات ويتمايل."),
        HowToRow(icon: "gauge.with.dots.needle.50percent", title: "عدّاد الشبهة", body: "الركض والرفرفة والتصويب العلني وإطلاق النار يرفع شبهتك. انقر الفتات وامشِ ببطء وسط السرب واختبئ خلف العناصر لتنخفض. عند ١٠٠ تنكشف ويطاردك الجميع."),
        HowToRow(icon: "scope", title: "التصويب والإطلاق", body: "فعّل التصويب للتقريب وعلامة التصويب، ثم أطلق. قتل العميل +٣٠٠ مع مكافأة تخفٍّ، وقتل البريء ‎-٢٠٠ وشبهة مشتعلة."),
        HowToRow(icon: "shield.fill", title: "اكسر خط النظر", body: "إذا صوّب عليك عميل، اهرب أو اختبئ خلف مكيف أو شجرة أو عمود قبل أن يطلق."),
        HowToRow(icon: "gamecontroller.fill", title: "التحكم", body: "العصا اليسرى للحركة، اسحب الشاشة لتدوير الكاميرا، والأزرار اليمنى للإطلاق والتصويب والنقر والنعيق والرفرفة وإعادة التعبئة.")
    ]

    var body: some View {
        ZStack {
            HeroBackground()
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    BackBar(title: "كيف تلعب")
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
                    CrowButton(title: "اختر الخريطة", icon: "map.fill", prominent: true) {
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
        ZStack {
            HeroBackground()
            ScrollView {
                VStack(spacing: 16) {
                    BackBar(title: "اختر ساحة المهمة")
                    ForEach(MapKind.allCases) { map in
                        Button {
                            app.startGame(map: map)
                        } label: {
                            HStack(spacing: 16) {
                                Image(systemName: map.iconName)
                                    .font(.system(size: 34))
                                    .foregroundColor(.white)
                                    .frame(width: 72, height: 72)
                                    .background(Color.black.opacity(0.3))
                                    .clipShape(RoundedRectangle(cornerRadius: 18))
                                VStack(alignment: .leading, spacing: 5) {
                                    Text(map.title)
                                        .font(.title3.bold())
                                        .foregroundColor(.white)
                                    Text(map.subtitle)
                                        .font(.subheadline)
                                        .foregroundColor(.white.opacity(0.85))
                                        .multilineTextAlignment(.leading)
                                        .fixedSize(horizontal: false, vertical: true)
                                    Text("٨ عملاء • سرب من ٣٦ غرابًا")
                                        .font(.caption.bold())
                                        .foregroundColor(.orange)
                                }
                                Spacer()
                                Image(systemName: "chevron.left")
                                    .foregroundColor(.white.opacity(0.7))
                            }
                            .padding(16)
                            .background(LinearGradient(colors: gradient(for: map),
                                                       startPoint: .topLeading, endPoint: .bottomTrailing)
                                .opacity(0.92))
                            .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous)
                                .stroke(Color.white.opacity(0.22), lineWidth: 1))
                        }
                        .buttonStyle(.plain)
                    }
                    Text("الجولة \(app.round) — كل جولة تالية أصعب: العملاء أدقّ وأسرع شبهة")
                        .font(.caption)
                        .foregroundColor(.white.opacity(0.65))
                }
                .padding(20)
                .frame(maxWidth: 920)
                .frame(maxWidth: .infinity)
            }
        }
    }
}

// MARK: - Settings

struct SettingsView: View {
    @EnvironmentObject var app: AppState

    var body: some View {
        ZStack {
            HeroBackground()
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    BackBar(title: "الإعدادات")

                    settingCard(icon: "camera.rotate.fill", title: "حساسية الكاميرا") {
                        HStack {
                            Text("بطيئة").font(.caption).foregroundColor(.white.opacity(0.7))
                            Slider(value: $app.cameraSensitivity, in: 0.4...2.0)
                                .tint(.orange)
                            Text("سريعة").font(.caption).foregroundColor(.white.opacity(0.7))
                        }
                    }

                    settingCard(icon: "speaker.wave.2.fill", title: "الصوت") {
                        Toggle("تشغيل الأصوات", isOn: $app.soundEnabled)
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

                    settingCard(icon: "iphone.radiowaves.left.and.right", title: "الاهتزاز") {
                        Toggle("اهتزاز عند الإطلاق والإصابة", isOn: $app.hapticsEnabled)
                            .foregroundColor(.white)
                            .tint(.orange)
                    }

                    Text("تُحفظ الإعدادات تلقائيًا على جهازك.")
                        .font(.caption)
                        .foregroundColor(.white.opacity(0.6))
                }
                .padding(20)
                .frame(maxWidth: 920)
                .frame(maxWidth: .infinity)
            }
        }
    }

    @ViewBuilder
    private func settingCard<Content: View>(icon: String, title: String,
                                            @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                Image(systemName: icon).foregroundColor(.orange)
                Text(title).font(.headline).foregroundColor(.white)
            }
            content()
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.black.opacity(0.45))
        .clipShape(RoundedRectangle(cornerRadius: 18))
    }
}

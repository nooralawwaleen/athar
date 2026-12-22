import SwiftUI
import SceneKit

struct SceneRepresentable: UIViewRepresentable {
    let engine: GameEngine

    func makeUIView(context: Context) -> SCNView {
        let view = SCNView()
        view.scene = engine.scene
        view.delegate = engine
        view.allowsCameraControl = false
        view.antialiasingMode = .multisampling4X
        view.preferredFramesPerSecond = 60
        view.backgroundColor = .black
        view.isPlaying = true
        view.rendersContinuously = true
        engine.scnView = view
        return view
    }

    func updateUIView(_ uiView: SCNView, context: Context) {}
}

struct GameView: View {
    let map: MapKind
    @EnvironmentObject var app: AppState
    @StateObject private var engine: GameEngine
    @State private var paused = false
    @State private var lastDrag: CGSize = .zero

    init(map: MapKind, round: Int, carryScore: Int, seed: UInt64, screenshotMode: Bool) {
        self.map = map
        _engine = StateObject(wrappedValue: GameEngine(mapKind: map, round: round,
                                                       carryScore: carryScore, seed: seed,
                                                       screenshotMode: screenshotMode))
    }

    var body: some View {
        ZStack {
            SceneRepresentable(engine: engine)
                .ignoresSafeArea()

            // Camera drag layer (below controls).
            Color.clear
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 2)
                        .onChanged { value in
                            let dx = Float(value.translation.width - lastDrag.width)
                            let dy = Float(value.translation.height - lastDrag.height)
                            lastDrag = value.translation
                            engine.rotateCamera(dx: dx, dy: dy)
                        }
                        .onEnded { _ in lastDrag = .zero }
                )
                .ignoresSafeArea()

            if engine.damageFlash {
                Rectangle()
                    .stroke(Color.red.opacity(0.75), lineWidth: 26)
                    .blur(radius: 18)
                    .ignoresSafeArea()
                    .allowsHitTesting(false)
            }

            if engine.isAiming && !engine.gameOver {
                // Centre on the full screen (like the SCNView hitTest point),
                // not the safe area, or the crosshair sits off the aim ray.
                Crosshair()
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .ignoresSafeArea()
                    .allowsHitTesting(false)
            }

            VStack {
                hudTop
                if !engine.message.isEmpty {
                    Text(engine.message)
                        .font(.subheadline.bold())
                        .foregroundColor(.white)
                        .padding(.horizontal, 16).padding(.vertical, 9)
                        .background(Color.black.opacity(0.55))
                        .clipShape(Capsule())
                        .padding(.top, 6)
                        .transition(.opacity)
                }
                Spacer()
            }
            .padding(.horizontal, 14)
            .padding(.top, 8)
            .allowsHitTesting(false)

            // Pause button (top corner, hit-testable).
            VStack {
                HStack {
                    Spacer()
                    Button {
                        paused = true
                        engine.setPaused(true)
                    } label: {
                        Image(systemName: "pause.fill")
                            .foregroundColor(.white)
                            .frame(width: 44, height: 44)
                            .background(Color.black.opacity(0.45))
                            .clipShape(Circle())
                    }
                }
                Spacer()
            }
            .padding(.horizontal, 14)
            // Below the HUD boxes (~102pt tall incl. top padding); at 54 the
            // button overlapped the health/suspicion box in RTL layout.
            .padding(.top, 110)

            controls
                .environment(\.layoutDirection, .leftToRight)

            if paused && !engine.gameOver {
                pauseOverlay
            }
            if engine.gameOver {
                endOverlay
            }
        }
        .onAppear {
            engine.cameraSensitivity = Float(app.cameraSensitivity)
            engine.hapticsEnabled = app.hapticsEnabled
            engine.sound.enabled = app.soundEnabled
            engine.sound.volume = Float(app.soundVolume)
            engine.sound.start()
        }
        .animation(.easeInOut(duration: 0.25), value: engine.message)
    }

    // MARK: - HUD

    private var suspicionColor: Color {
        switch engine.suspicion {
        case ..<35: return .green
        case ..<65: return .yellow
        case ..<88: return .orange
        default: return .red
        }
    }

    private var hudTop: some View {
        HStack(alignment: .top, spacing: 10) {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 6) {
                    Image(systemName: "bird.fill").foregroundColor(.orange)
                    Text("عملاء متبقون: \(engine.agentsLeft)")
                        .font(.subheadline.bold()).foregroundColor(.white)
                }
                HStack(spacing: 6) {
                    Image(systemName: "star.fill").foregroundColor(.yellow)
                    Text("\(engine.score)")
                        .font(.subheadline.bold()).foregroundColor(.white)
                    Image(systemName: "timer").foregroundColor(.white.opacity(0.8))
                    Text(timeString)
                        .font(.subheadline.monospacedDigit()).foregroundColor(.white)
                }
                // Ammo pips.
                HStack(spacing: 4) {
                    ForEach(0..<6, id: \.self) { i in
                        Capsule()
                            .fill(i < engine.ammo ? Color.orange : Color.white.opacity(0.22))
                            .frame(width: 9, height: 20)
                    }
                    if engine.isReloading {
                        Text("إعادة تعبئة…")
                            .font(.caption.bold()).foregroundColor(.orange)
                    }
                }
            }
            .padding(11)
            .background(Color.black.opacity(0.45))
            .clipShape(RoundedRectangle(cornerRadius: 15))

            Spacer()

            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 6) {
                    Image(systemName: "heart.fill").foregroundColor(.red)
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.white.opacity(0.2)).frame(width: 104, height: 11)
                        Capsule().fill(engine.health > 34 ? Color.green : Color.red)
                            .frame(width: CGFloat(max(engine.health, 0)) * 1.04, height: 11)
                    }
                    Text("\(engine.health)").font(.caption.bold()).foregroundColor(.white)
                }
                HStack(spacing: 6) {
                    Image(systemName: engine.exposed ? "eye.trianglebadge.exclamationmark.fill" : "eye.fill")
                        .foregroundColor(suspicionColor)
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.white.opacity(0.2)).frame(width: 104, height: 11)
                        Capsule().fill(suspicionColor)
                            .frame(width: CGFloat(engine.suspicion) * 1.04, height: 11)
                    }
                    Text(engine.exposed ? "منكشف!" : "\(engine.suspicion)")
                        .font(.caption.bold()).foregroundColor(suspicionColor)
                }
                Text(engine.exposed ? "كل العملاء يطاردونك" : "عدّاد الشبهة")
                    .font(.caption2).foregroundColor(.white.opacity(0.75))
            }
            .padding(11)
            .background(Color.black.opacity(0.45))
            .clipShape(RoundedRectangle(cornerRadius: 15))
        }
    }

    private var timeString: String {
        let s = engine.elapsedSeconds
        return String(format: "%d:%02d", s / 60, s % 60)
    }

    // MARK: - Controls (conventional LTR layout)

    private var controls: some View {
        VStack {
            Spacer()
            HStack(alignment: .bottom) {
                JoystickView { x, y in
                    engine.setJoystick(x: x, y: y)
                }
                .padding(.leading, 18)
                .padding(.bottom, 22)

                Spacer()

                VStack(spacing: 10) {
                    HStack(spacing: 10) {
                        controlButton(icon: "arrow.clockwise", label: "تعبئة") { engine.reloadAction() }
                        controlButton(icon: "wind", label: "رفرفة") { engine.flapAction() }
                    }
                    HStack(spacing: 10) {
                        controlButton(icon: "speaker.wave.2.fill", label: "نعيق") { engine.cawAction() }
                        controlButton(icon: "arrow.down.to.line", label: "نقر") { engine.peckAction() }
                    }
                    HStack(alignment: .bottom, spacing: 12) {
                        Button {
                            engine.toggleAim()
                        } label: {
                            VStack(spacing: 2) {
                                Image(systemName: "scope").font(.title3)
                                Text("تصويب").font(.caption2.bold())
                            }
                            .foregroundColor(engine.isAiming ? .black : .white)
                            .frame(width: 66, height: 66)
                            .background(engine.isAiming ? Color.orange : Color.black.opacity(0.5))
                            .clipShape(Circle())
                            .overlay(Circle().stroke(Color.white.opacity(0.35), lineWidth: 1))
                        }
                        Button {
                            engine.shoot()
                        } label: {
                            VStack(spacing: 2) {
                                Image(systemName: "target").font(.title)
                                Text("إطلاق").font(.caption.bold())
                            }
                            .foregroundColor(.white)
                            .frame(width: 92, height: 92)
                            .background(Color.red.opacity(0.88))
                            .clipShape(Circle())
                            .overlay(Circle().stroke(Color.white.opacity(0.5), lineWidth: 2))
                            .shadow(color: .black.opacity(0.45), radius: 8, y: 4)
                        }
                    }
                }
                .padding(.trailing, 18)
                .padding(.bottom, 20)
            }
        }
    }

    private func controlButton(icon: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 2) {
                Image(systemName: icon).font(.body)
                Text(label).font(.caption2.bold())
            }
            .foregroundColor(.white)
            .frame(width: 58, height: 58)
            .background(Color.black.opacity(0.5))
            .clipShape(Circle())
            .overlay(Circle().stroke(Color.white.opacity(0.3), lineWidth: 1))
            .contentShape(Circle())
        }
        .buttonStyle(.plain)
    }

    // MARK: - Overlays

    private var pauseOverlay: some View {
        ZStack {
            Color.black.opacity(0.62).ignoresSafeArea()
            ScrollView {
            VStack(spacing: 14) {
                Image(systemName: "pause.circle.fill")
                    .font(.system(size: 52)).foregroundColor(.orange)
                Text("إيقاف مؤقت").font(.title.bold()).foregroundColor(.white)
                CrowButton(title: "استئناف", icon: "play.fill", prominent: true) {
                    paused = false
                    engine.setPaused(false)
                }
                CrowButton(title: "إعادة الجولة", icon: "arrow.counterclockwise") {
                    app.restartRound(map: map)
                }
                CrowButton(title: "القائمة الرئيسية", icon: "house.fill") {
                    app.backToMenu(score: engine.score)
                }
            }
            .padding(24)
            .frame(maxWidth: .infinity)
            }
        }
    }

    private var endOverlay: some View {
        ZStack {
            Color.black.opacity(0.66).ignoresSafeArea()
            ScrollView {
            VStack(spacing: 12) {
                Image(systemName: engine.won ? "trophy.fill" : "bird.fill")
                    .font(.system(size: 56))
                    .foregroundColor(engine.won ? .yellow : .gray)
                Text(engine.won ? "آخر عميل واقف!" : "سقط العميل…")
                    .font(.largeTitle.bold()).foregroundColor(.white)
                Text(engine.won ? "قضيت على العملاء السبعة وبقيت متخفيًا حتى النهاية"
                                : "انكشف أمرك وسط السرب. حاول التخفي أكثر في الجولة القادمة")
                    .font(.subheadline).foregroundColor(.white.opacity(0.85))
                    .multilineTextAlignment(.center)

                HStack(spacing: 12) {
                    statBox(title: "النقاط", value: "\(engine.score)")
                    statBox(title: "قتلات", value: "\(engine.kills)")
                    statBox(title: "الدقة", value: "\(engine.accuracyPercent)٪")
                    statBox(title: "الوقت", value: timeString)
                }

                if engine.won {
                    CrowButton(title: "الجولة التالية (أصعب)", icon: "forward.fill", prominent: true) {
                        app.nextRound(map: map, score: engine.score)
                    }
                } else {
                    CrowButton(title: "حاول مجددًا", icon: "arrow.counterclockwise", prominent: true) {
                        app.restartRound(map: map)
                    }
                }
                CrowButton(title: "تغيير الخريطة", icon: "map.fill") {
                    app.carryScore = engine.score
                    app.screen = .maps
                }
                CrowButton(title: "القائمة الرئيسية", icon: "house.fill") {
                    app.backToMenu(score: engine.score)
                }
            }
            .padding(24)
            .frame(maxWidth: .infinity)
            }
        }
    }

    private func statBox(title: String, value: String) -> some View {
        VStack(spacing: 4) {
            Text(value).font(.title3.bold()).foregroundColor(.orange)
            Text(title).font(.caption).foregroundColor(.white.opacity(0.75))
        }
        .frame(width: 74)
        .padding(.vertical, 12)
        .background(Color.white.opacity(0.1))
        .clipShape(RoundedRectangle(cornerRadius: 14))
    }
}

// MARK: - Crosshair & joystick

struct Crosshair: View {
    var body: some View {
        ZStack {
            Circle().stroke(Color.white.opacity(0.9), lineWidth: 1.6)
                .frame(width: 42, height: 42)
            Circle().fill(Color.red).frame(width: 5, height: 5)
            ForEach(0..<4, id: \.self) { i in
                Rectangle()
                    .fill(Color.white.opacity(0.9))
                    .frame(width: 2, height: 12)
                    .offset(y: -31)
                    .rotationEffect(.degrees(Double(i) * 90))
            }
        }
        .shadow(color: .black.opacity(0.7), radius: 2)
    }
}

struct JoystickView: View {
    let onChange: (Float, Float) -> Void
    @State private var knob: CGSize = .zero
    private let radius: CGFloat = 52

    var body: some View {
        ZStack {
            Circle()
                .fill(Color.black.opacity(0.38))
                .frame(width: radius * 2, height: radius * 2)
                .overlay(Circle().stroke(Color.white.opacity(0.35), lineWidth: 1.5))
            Image(systemName: "bird.fill")
                .foregroundColor(.white.opacity(0.35))
                .offset(y: -radius + 16)
            Circle()
                .fill(Color.white.opacity(0.85))
                .frame(width: 52, height: 52)
                .overlay(Circle().stroke(Color.black.opacity(0.25), lineWidth: 1))
                .offset(knob)
                .shadow(color: .black.opacity(0.4), radius: 5, y: 3)
        }
        .contentShape(Circle())
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { value in
                    // Absolute position from the stick centre, so touching
                    // near the rim deflects fully instead of by drag delta.
                    var dx = value.location.x - radius
                    var dy = value.location.y - radius
                    let dist = sqrt(dx * dx + dy * dy)
                    if dist > radius {
                        dx *= radius / dist
                        dy *= radius / dist
                    }
                    knob = CGSize(width: dx, height: dy)
                    onChange(Float(dx / radius), Float(-dy / radius))
                }
                .onEnded { _ in
                    knob = .zero
                    onChange(0, 0)
                }
        )
    }
}

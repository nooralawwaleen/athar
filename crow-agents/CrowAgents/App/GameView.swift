import SwiftUI
import SceneKit

struct SceneRepresentable: UIViewRepresentable {
    let engine: GameEngine

    func makeUIView(context: Context) -> SCNView {
        let view = SCNView()
        view.scene = engine.scene
        view.delegate = engine
        view.allowsCameraControl = false
        #if targetEnvironment(simulator)
        view.antialiasingMode = .none
        view.preferredFramesPerSecond = 30
        #else
        view.antialiasingMode = .multisampling4X
        view.preferredFramesPerSecond = 60
        #endif
        view.backgroundColor = .black
        view.isPlaying = true
        view.rendersContinuously = true
        engine.scnView = view
        return view
    }

    func updateUIView(_ uiView: SCNView, context: Context) {}
}

/// Pressed feedback for every control: scale + dim, so a tap always reads.
struct ControlButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.9 : 1)
            .opacity(configuration.isPressed ? 0.75 : 1)
            .animation(.easeOut(duration: 0.08), value: configuration.isPressed)
    }
}

func controlHaptic(_ style: UIImpactFeedbackGenerator.FeedbackStyle = .light) {
    UIImpactFeedbackGenerator(style: style).impactOccurred()
}

struct GameView: View {
    let map: MapKind
    @EnvironmentObject var app: AppState
    @StateObject private var engine: GameEngine
    @State private var paused = false
    @State private var lastDrag: CGSize = .zero

    init(map: MapKind, round: Int, carryScore: Int, seed: UInt64, screenshotMode: Bool, screenshotAim: Bool = false, language: GameLanguage = .en) {
        self.map = map
        _engine = StateObject(wrappedValue: GameEngine(mapKind: map, round: round,
                                                       carryScore: carryScore, seed: seed,
                                                       screenshotMode: screenshotMode, screenshotAim: screenshotAim,
                                                       language: language))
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
            .environment(\.layoutDirection, .leftToRight)

            // Pause button top-right like the reference mockup.
            VStack {
                HStack {
                    Spacer()
                    Button {
                    controlHaptic()
                    paused = true
                    engine.setPaused(true)
                } label: {
                    Image(systemName: "pause.fill")
                        .font(.body.bold())
                        .foregroundColor(.white)
                        .frame(width: 48, height: 48)
                        .background(Color.black.opacity(0.5))
                        .clipShape(Circle())
                        .overlay(Circle().stroke(Color.white.opacity(0.35), lineWidth: 1))
                        .contentShape(Circle())
                }
                    .buttonStyle(ControlButtonStyle())
                }
                Spacer()
            }
            .padding(.top, 10)
            .padding(.trailing, 14)
            .environment(\.layoutDirection, .leftToRight)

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
            // Reference layout: crow badge + green health bar, segmented
            // suspicion meter under it, agents/score/ammo row below.
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 9)
                            .fill(Color.black.opacity(0.55))
                            .frame(width: 44, height: 44)
                        Image(systemName: "bird.fill")
                            .font(.title3).foregroundColor(.white)
                    }
                    VStack(alignment: .leading, spacing: 5) {
                        ZStack(alignment: .leading) {
                            Capsule().fill(Color.black.opacity(0.55)).frame(width: 168, height: 17)
                            Capsule().fill(engine.health > 34
                                           ? Color(red: 0.25, green: 0.9, blue: 0.3)
                                           : Color.red)
                                .frame(width: CGFloat(max(engine.health, 0)) * 1.62, height: 13)
                                .padding(.leading, 3)
                        }
                        HStack(spacing: 5) {
                            Image(systemName: engine.exposed
                                  ? "eye.trianglebadge.exclamationmark.fill" : "eye.fill")
                                .font(.caption.bold()).foregroundColor(suspicionColor)
                            HStack(spacing: 2) {
                                ForEach(0..<10, id: \.self) { i in
                                    RoundedRectangle(cornerRadius: 2)
                                        .fill(i * 10 < engine.suspicion
                                              ? suspicionColor
                                              : Color.white.opacity(0.22))
                                        .frame(width: 13, height: 10)
                                }
                            }
                            Text(engine.exposed ? app.strings.exposed : "\(engine.suspicion)")
                                .font(.caption.bold()).foregroundColor(suspicionColor)
                        }
                    }
                }
                HStack(spacing: 12) {
                    HStack(spacing: 4) {
                        Image(systemName: "bird.fill").foregroundColor(.orange)
                        Text(app.strings.agentsLeft(engine.agentsLeft))
                    }
                    HStack(spacing: 4) {
                        Image(systemName: "star.fill").foregroundColor(.yellow)
                        Text("\(engine.score)")
                    }
                    HStack(spacing: 3) {
                        ForEach(0..<6, id: \.self) { i in
                            Capsule()
                                .fill(i < engine.ammo ? Color.orange : Color.white.opacity(0.25))
                                .frame(width: 7, height: 16)
                        }
                    }
                    if engine.isReloading {
                        Text(app.strings.reloading).foregroundColor(.orange)
                    }
                }
                .font(.subheadline.bold()).foregroundColor(.white)
                .padding(.horizontal, 10).padding(.vertical, 6)
                .background(Color.black.opacity(0.45))
                .clipShape(Capsule())
            }
            .padding(10)
            .background(Color.black.opacity(0.38))
            .clipShape(RoundedRectangle(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16)
                .stroke(Color.white.opacity(0.25), lineWidth: 1))

            Spacer()

            // Timer badge top-centre.
            ZStack {
                Circle().fill(Color.black.opacity(0.55)).frame(width: 74, height: 74)
                Circle().stroke(Color.white.opacity(0.75), lineWidth: 4).frame(width: 66, height: 66)
                VStack(spacing: 1) {
                    Image(systemName: "hourglass").font(.caption.bold())
                    Text(timeString).font(.subheadline.bold().monospacedDigit())
                }
                .foregroundColor(.white)
            }
            .padding(.trailing, 64)
        }
    }

    private var timeString: String {
        let s = engine.elapsedSeconds
        return String(format: "%d:%02d", s / 60, s % 60)
    }

    // MARK: - Controls (conventional LTR layout)

    private var controls: some View {
        GeometryReader { geo in
            let isPad = geo.size.width > 900 || geo.size.height > 600
            let btn: CGFloat = isPad ? 76 : 62
            let aimBtn: CGFloat = isPad ? 88 : 72
            let fireBtn: CGFloat = isPad ? 116 : 96
            ZStack {
                // Floating joystick: origin lands where the left thumb does.
                FloatingJoystick(isPad: isPad) { x, y in
                    engine.setJoystick(x: x, y: y)
                }
                .frame(width: geo.size.width * 0.44, height: geo.size.height * 0.72)
                .position(x: geo.size.width * 0.22, y: geo.size.height * 0.64)

                VStack {
                    Spacer()
                    HStack {
                        Spacer()
                        VStack(spacing: isPad ? 14 : 10) {
                            HStack(spacing: isPad ? 14 : 10) {
                                controlButton(icon: "arrow.clockwise", label: app.strings.reload, size: btn) {
                                    engine.reloadAction()
                                }
                                controlButton(icon: "wind", label: app.strings.flutter, size: btn) {
                                    engine.flapAction()
                                }
                            }
                            HStack(spacing: isPad ? 14 : 10) {
                                controlButton(icon: "speaker.wave.2.fill", label: app.strings.caw, size: btn) {
                                    engine.cawAction()
                                }
                                controlButton(icon: "arrow.down.to.line", label: app.strings.peck, size: btn) {
                                    engine.peckAction()
                                }
                            }
                            HStack(alignment: .bottom, spacing: isPad ? 16 : 12) {
                                Button {
                                    controlHaptic(.medium)
                                    engine.toggleAim()
                                } label: {
                                    VStack(spacing: 2) {
                                        Image(systemName: "scope").font(.title3.bold())
                                        Text(app.strings.aim).font(.caption.bold())
                                    }
                                    .foregroundColor(engine.isAiming ? .black : .white)
                                    .frame(width: aimBtn, height: aimBtn)
                                    .background(engine.isAiming ? Color.orange : Color.black.opacity(0.52))
                                    .clipShape(Circle())
                                    .overlay(Circle().stroke(Color.white.opacity(0.4), lineWidth: 1.5))
                                    .contentShape(Circle())
                                }
                                .buttonStyle(ControlButtonStyle())
                                Button {
                                    engine.shoot()
                                } label: {
                                    VStack(spacing: 2) {
                                        Image(systemName: "target").font(.title.bold())
                                        Text(app.strings.fire).font(.caption.bold())
                                    }
                                    .foregroundColor(.white)
                                    .frame(width: fireBtn, height: fireBtn)
                                    .background(Color.black.opacity(0.45))
                                    .clipShape(Circle())
                                    .overlay(Circle().stroke(Color(red: 0.45, green: 0.8, blue: 1).opacity(0.95), lineWidth: 3))
                                    .shadow(color: .black.opacity(0.45), radius: 8, y: 4)
                                    .contentShape(Circle())
                                }
                                .buttonStyle(ControlButtonStyle())
                            }
                        }
                        .padding(.trailing, isPad ? 30 : 18)
                        .padding(.bottom, isPad ? 30 : 20)
                    }
                }
            }
        }
    }

    private func controlButton(icon: String, label: String, size: CGFloat,
                               action: @escaping () -> Void) -> some View {
        Button {
            controlHaptic()
            action()
        } label: {
            VStack(spacing: 2) {
                Image(systemName: icon).font(.title3)
                Text(label).font(.caption.bold())
            }
            .foregroundColor(.white)
            .frame(width: size, height: size)
            .background(Color.black.opacity(0.42))
            .clipShape(Circle())
            .overlay(Circle().stroke(Color.white.opacity(0.35), lineWidth: 1.2))
            .contentShape(Circle())
        }
        .buttonStyle(ControlButtonStyle())
    }

    // MARK: - Overlays

    private var pauseOverlay: some View {
        ZStack {
            Color.black.opacity(0.62).ignoresSafeArea()
            ScrollView {
            VStack(spacing: 14) {
                Image(systemName: "pause.circle.fill")
                    .font(.system(size: 52)).foregroundColor(.orange)
                Text(app.strings.paused).font(.title.bold()).foregroundColor(.white)
                CrowButton(title: app.strings.resume, icon: "play.fill", prominent: true) {
                    paused = false
                    engine.setPaused(false)
                }
                CrowButton(title: app.strings.restartRound, icon: "arrow.counterclockwise") {
                    app.restartRound(map: map)
                }
                CrowButton(title: app.strings.mainMenu, icon: "house.fill") {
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
                Text(engine.won ? app.strings.lastAgentStanding : app.strings.agentDown)
                    .font(.largeTitle.bold()).foregroundColor(.white)
                Text(engine.won ? app.strings.wonBody : app.strings.lostBody)
                    .font(.subheadline).foregroundColor(.white.opacity(0.85))
                    .multilineTextAlignment(.center)

                HStack(spacing: 12) {
                    statBox(title: app.strings.score, value: "\(engine.score)")
                    statBox(title: app.strings.kills, value: "\(engine.kills)")
                    statBox(title: app.strings.accuracy, value: "\(engine.accuracyPercent)%")
                    statBox(title: app.strings.time, value: timeString)
                }

                if engine.won {
                    CrowButton(title: app.strings.nextRoundHarder, icon: "forward.fill", prominent: true) {
                        app.nextRound(map: map, score: engine.score)
                    }
                } else {
                    CrowButton(title: app.strings.tryAgain, icon: "arrow.counterclockwise", prominent: true) {
                        app.restartRound(map: map)
                    }
                }
                CrowButton(title: app.strings.changeMap, icon: "map.fill") {
                    app.carryScore = engine.score
                    app.screen = .maps
                }
                CrowButton(title: app.strings.mainMenu, icon: "house.fill") {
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

/// Dynamic-origin joystick: touch anywhere in the left zone and the stick
/// base appears under the thumb; drag gives analog input with a deadzone,
/// the knob clamps to the rim and the base follows if the thumb pushes
/// past it, so direction never saturates awkwardly.
struct FloatingJoystick: View {
    let isPad: Bool
    let onChange: (Float, Float) -> Void
    @State private var origin: CGPoint? = nil
    @State private var knob: CGSize = .zero
    @State private var engaged = false

    private var radius: CGFloat { isPad ? 74 : 60 }
    private var knobSize: CGFloat { isPad ? 66 : 56 }

    var body: some View {
        GeometryReader { geo in
            ZStack {
                if let origin = origin {
                    Circle()
                        .fill(Color.black.opacity(0.34))
                        .frame(width: radius * 2, height: radius * 2)
                        .overlay(Circle().stroke(Color.white.opacity(0.45), lineWidth: 1.5))
                        .position(origin)
                    // Direction ticks.
                    ForEach(0..<4, id: \.self) { i in
                        Image(systemName: "chevron.up")
                            .font(.caption.bold())
                            .foregroundColor(.white.opacity(0.5))
                            .rotationEffect(.degrees(Double(i) * 90))
                            .position(x: origin.x + CGFloat(sinf(Float(i) * 1.5708)) * (radius - 13),
                                      y: origin.y - CGFloat(cosf(Float(i) * 1.5708)) * (radius - 13))
                    }
                    Circle()
                        .fill(RadialGradient(colors: [.white, Color(white: 0.78)],
                                             center: .topLeading, startRadius: 4, endRadius: knobSize))
                        .frame(width: knobSize, height: knobSize)
                        .overlay(Circle().stroke(Color.black.opacity(0.3), lineWidth: 1))
                        .overlay(Image(systemName: "bird.fill")
                            .foregroundColor(.black.opacity(0.45)))
                        .position(x: origin.x + knob.width, y: origin.y + knob.height)
                        .shadow(color: .black.opacity(0.45), radius: 6, y: 3)
                } else {
                    // Idle hint where the stick will appear.
                    Circle()
                        .fill(Color.black.opacity(0.22))
                        .frame(width: radius * 2, height: radius * 2)
                        .overlay(Circle().stroke(Color.white.opacity(0.28),
                                                 style: StrokeStyle(lineWidth: 1.5, dash: [6, 5])))
                        .overlay(Image(systemName: "bird.fill")
                            .font(.title2)
                            .foregroundColor(.white.opacity(0.4)))
                        .position(x: radius + 26, y: geo.size.height - radius - 30)
                }
            }
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { value in
                        if origin == nil {
                            origin = value.startLocation
                            knob = .zero
                        }
                        guard var base = origin else { return }
                        var dx = value.location.x - base.x
                        var dy = value.location.y - base.y
                        let dist = sqrt(dx * dx + dy * dy)
                        if dist > radius {
                            // Base chases the thumb past the rim.
                            let excess = dist - radius
                            base.x += dx / dist * excess
                            base.y += dy / dist * excess
                            origin = base
                            dx = value.location.x - base.x
                            dy = value.location.y - base.y
                        }
                        knob = CGSize(width: dx, height: dy)
                        var nx = Float(dx / radius)
                        var ny = Float(-dy / radius)
                        let mag = sqrtf(nx * nx + ny * ny)
                        if mag < 0.14 {
                            nx = 0; ny = 0
                            if engaged { engaged = false }
                        } else {
                            if !engaged { engaged = true; controlHaptic() }
                            // Rescale past the deadzone for fine low-speed control.
                            let scaled = min((mag - 0.14) / 0.86, 1)
                            nx = nx / mag * scaled
                            ny = ny / mag * scaled
                        }
                        onChange(nx, ny)
                    }
                    .onEnded { _ in
                        origin = nil
                        knob = .zero
                        engaged = false
                        onChange(0, 0)
                    }
            )
        }
    }
}

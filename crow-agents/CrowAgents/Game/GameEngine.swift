import Foundation
import SceneKit
import UIKit

enum CrowKind { case player, agent, civilian }
enum CrowState { case wander, idle, flee, stare, tilt, straight, still, hunt, dead }

final class CrowEntity {
    let id: Int
    let kind: CrowKind
    let parts: CrowParts
    var heading: Float = 0
    var alive = true
    var revealed = false
    var state: CrowState = .wander
    var target = SCNVector3(0, 0, 0)
    var stateTimer: Float = 0
    var speed: Float = 0
    var animPhase: Float = 0
    var peckAnim: Float = 0
    var peckCooldown: Float = 0
    var hopY: Float = 0
    var hopVel: Float = 0
    var flapTimer: Float = 0
    var deathTimer: Float = 0
    var fleeFrom = SCNVector3(0, 0, 0)
    // Agent brain
    var suspicionOfPlayer: Float = 0
    var threshold: Float = 85
    var aimTimer: Float = 0
    var shootCooldown: Float = 0
    var tellCooldown: Float = 0
    var gunFlashTimer: Float = 0
    var lastKnownPlayer = SCNVector3(0, 0, 0)
    var strafeDir: Float = 1

    init(id: Int, kind: CrowKind, parts: CrowParts) {
        self.id = id
        self.kind = kind
        self.parts = parts
    }
    var pos: SCNVector3 { parts.root.position }
}

final class GameEngine: NSObject, ObservableObject, SCNSceneRendererDelegate {

    // Published HUD state (updated on the main queue, throttled).
    @Published var agentsLeft: Int = 7
    @Published var ammo: Int = 6
    @Published var isReloading: Bool = false
    @Published var score: Int = 0
    @Published var health: Int = 100
    @Published var suspicion: Int = 0
    @Published var message: String = ""
    let strings: L
    @Published var elapsedSeconds: Int = 0
    @Published var isAiming: Bool = false
    @Published var damageFlash: Bool = false
    @Published var gameOver: Bool = false
    @Published var won: Bool = false
    @Published var kills: Int = 0
    @Published var accuracyPercent: Int = 100
    @Published var exposed: Bool = false

    let scene = SCNScene()
    let mapKind: MapKind
    let round: Int
    let screenshotMode: Bool
    let sound = SoundEngine()

    weak var scnView: SCNView?

    // Settings (set from SwiftUI).
    var cameraSensitivity: Float = 1.0
    var hapticsEnabled: Bool = true

    private var rng: SeededRNG
    private var map = MapData()
    private var entities: [CrowEntity] = []
    private var player: CrowEntity!
    private let cameraNode = SCNNode()
    private var flashLight = SCNNode()
    private var tracers: [(node: SCNNode, ttl: Float)] = []

    // Input
    private var joyX: Float = 0
    private var joyY: Float = 0   // forward positive
    private var aiming = false
    private var cameraYaw: Float = Float.pi
    private var cameraPitch: Float = 0.34
    private var cameraPos = SCNVector3(0, 5, 17)
    private var currentFOV: CGFloat = 60
    // Smoothed orbit: drags set target angles + velocity (inertia), the
    // rendered angles spring toward them so motion never jitters.
    private var targetYaw: Float = Float.pi
    private var targetPitch: Float = 0.34
    private var yawVelocity: Float = 0
    private var pitchVelocity: Float = 0
    private var lastDragAt: Float = -100
    private var smoothedLook = SCNVector3(0, 1, 0)
    private var aimBlend: Float = 0
    private var playerVel = SCNVector3(0, 0, 0)
    var screenshotAim = false

    // Round state
    private var paused = false
    private var finished = false
    private var elapsed: Float = 0
    private var lastTime: TimeInterval = 0
    private var hudTimer: Float = 0
    private var messageTimer: Float = 0
    private var suspicionValue: Float = 0
    private var healthValue: Float = 100
    private var scoreValue: Int
    private var ammoValue: Int = 6
    private var reloadTimer: Float = 0
    private var shootCooldown: Float = 0
    private var gunVisibleTimer: Float = 0
    private var peckActionCooldown: Float = 0
    private var cawCooldown: Float = 0
    private var playerSpeed: Float = 0
    private var playerRunning = false
    private var playerPeckTimer: Float = 0
    private var lastDamageAt: Float = -100
    private var damageFlashTimer: Float = 0
    private var shotsFired = 0
    private var shotsHit = 0
    private var killCount = 0
    private var agentVsAgentTimer: Float = 30
    private var announcedExposure = false

    private var difficulty: Float { Float(max(round - 1, 0)) }
    private var agentAimDuration: Float { max(0.55, 0.85 - difficulty * 0.05) }
    private var suspicionGainScale: Float { 1 + difficulty * 0.12 }

    init(mapKind: MapKind, round: Int, carryScore: Int, seed: UInt64, screenshotMode: Bool, screenshotAim: Bool = false, language: GameLanguage = .en) {
        self.mapKind = mapKind
        self.round = round
        self.scoreValue = carryScore
        self.screenshotMode = screenshotMode
        self.screenshotAim = screenshotAim
        self.strings = L(language)
        self.rng = SeededRNG(seed: seed)
        super.init()
        score = carryScore
        setupScene()
        spawnCrows()
        if screenshotMode { stageScreenshot() }
        if screenshotMode {
            suspicionValue = 32
            scoreValue = carryScore + 900
            setMessage(strings.msgScreenshot)
        } else {
            setMessage(strings.msgStart)
        }
        publishHUD()
    }

    // MARK: - Setup

    private func setupScene() {
        map = MapBuilder.build(mapKind, into: scene, rng: &rng, language: strings.lang)
        cameraNode.camera = SCNCamera()
        cameraNode.camera?.fieldOfView = 60
        cameraNode.camera?.zNear = 0.1
        cameraNode.camera?.zFar = 220
        #if !targetEnvironment(simulator)
        cameraNode.camera?.wantsHDR = true
        cameraNode.camera?.bloomIntensity = 0.25
        #endif
        cameraNode.camera?.exposureOffset = 0.15
        cameraNode.camera?.bloomThreshold = 0.85
        cameraNode.camera?.vignettingIntensity = 0.35
        cameraNode.camera?.vignettingPower = 0.6
        scene.rootNode.addChildNode(cameraNode)

        flashLight.light = SCNLight()
        flashLight.light?.type = .omni
        flashLight.light?.color = UIColor(red: 1, green: 0.75, blue: 0.4, alpha: 1)
        flashLight.light?.intensity = 0
        flashLight.light?.attenuationStartDistance = 0.5
        flashLight.light?.attenuationEndDistance = 9
        scene.rootNode.addChildNode(flashLight)
    }

    private func randomFreePosition(minPlayerDist: Float, taken: [SCNVector3]) -> SCNVector3 {
        for _ in 0..<80 {
            let p = SCNVector3(rng.range(-map.halfWidth + 1.5, map.halfWidth - 1.5), 0,
                               rng.range(-map.halfDepth + 1.5, map.halfDepth - 1.5))
            if minPlayerDist > 0 && p.horizontalDistance(to: SCNVector3(0, 0, 10)) < minPlayerDist { continue }
            if map.props.contains(where: { $0.height > 0.5 && p.horizontalDistance(to: $0.position) < $0.radius + 0.7 }) { continue }
            if taken.contains(where: { p.horizontalDistance(to: $0) < 1.3 }) { continue }
            return p
        }
        return SCNVector3(rng.range(-8, 8), 0, rng.range(-8, 8))
    }

    private func spawnCrows() {
        var taken: [SCNVector3] = []
        // Player.
        let playerParts = CrowFactory.makeCrow(tintSeed: 0.6, showDisguise: true)
        player = CrowEntity(id: 0, kind: .player, parts: playerParts)
        player.parts.root.name = "crow-0"
        player.parts.root.position = SCNVector3(0, 0, 10)
        player.heading = Float.pi
        player.parts.root.eulerAngles.y = player.heading
        scene.rootNode.addChildNode(player.parts.root)
        entities.append(player)
        taken.append(player.pos)

        // 7 hidden agents.
        for i in 0..<7 {
            let parts = CrowFactory.makeCrow(tintSeed: rng.nextFloat(), showDisguise: false)
            let e = CrowEntity(id: i + 1, kind: .agent, parts: parts)
            e.parts.root.name = "crow-\(i + 1)"
            e.parts.root.position = randomFreePosition(minPlayerDist: 9, taken: taken)
            e.heading = rng.range(0, Float.pi * 2)
            e.parts.root.eulerAngles.y = e.heading
            e.threshold = rng.range(72, 96) - difficulty * 3
            e.tellCooldown = rng.range(4, 12)
            e.strafeDir = rng.chance(0.5) ? 1 : -1
            pickWanderTarget(e)
            scene.rootNode.addChildNode(e.parts.root)
            entities.append(e)
            taken.append(e.pos)
        }
        // ~36 ordinary crows, biased toward breadcrumb spots.
        for i in 0..<36 {
            let parts = CrowFactory.makeCrow(tintSeed: rng.nextFloat(), showDisguise: false)
            let e = CrowEntity(id: 100 + i, kind: .civilian, parts: parts)
            e.parts.root.name = "crow-\(100 + i)"
            if rng.chance(0.65), let crumb = rng.pick(map.breadcrumbs) {
                var p = SCNVector3(crumb.x + rng.range(-2.6, 2.6), 0, crumb.z + rng.range(-2.6, 2.6))
                p.x = clampf(p.x, -map.halfWidth + 1, map.halfWidth - 1)
                p.z = clampf(p.z, -map.halfDepth + 1, map.halfDepth - 1)
                e.parts.root.position = p
            } else {
                e.parts.root.position = randomFreePosition(minPlayerDist: 2.5, taken: taken)
            }
            e.heading = rng.range(0, Float.pi * 2)
            e.parts.root.eulerAngles.y = e.heading
            e.animPhase = rng.range(0, 6)
            pickWanderTarget(e)
            scene.rootNode.addChildNode(e.parts.root)
            entities.append(e)
            taken.append(e.pos)
        }
        cameraYaw = player.heading
        targetYaw = cameraYaw
        updateCamera(dt: 1, snap: true)
    }

    /// Deterministic close-up staging for CI screenshots: player posed in
    /// a small flock near a breadcrumb spot, camera at gameplay distance
    /// (or over-shoulder aim framing when screenshotAim is set).
    private func stageScreenshot() {
        let spot = map.breadcrumbs.first ?? SCNVector3(0, 0, 0)
        player.parts.root.position = SCNVector3(spot.x, 0, spot.z + 1.2)
        player.heading = Float.pi + 0.5
        player.parts.root.eulerAngles.y = player.heading
        player.peckAnim = 0.3
        // Gather a few civilians around the player so the flock reads,
        // spread wide enough not to bury the player/camera in a black
        // pile (r36 shots), and move every other civilian well away from
        // the staging spot instead of leaving the breadcrumb cluster there.
        var placed = 0
        for e in entities where e.kind == .civilian {
            if placed < 7 {
                let a = Float(placed) * 0.9 + 0.4
                let r: Float = 3.0 + Float(placed % 3) * 1.4
                e.parts.root.position = resolveCollisions(SCNVector3(
                    player.pos.x + sinf(a) * r, 0, player.pos.z + cosf(a) * r))
                e.heading = a + 2.2
                e.peckAnim = placed % 2 == 0 ? 0.35 : 0
            } else {
                let a = Float(placed) * 2.4
                let r: Float = 9 + Float(placed % 5) * 1.8
                var p = SCNVector3(player.pos.x + sinf(a) * r, 0,
                                   player.pos.z + cosf(a) * r)
                p.x = clampf(p.x, -map.halfWidth + 1, map.halfWidth - 1)
                p.z = clampf(p.z, -map.halfDepth + 1, map.halfDepth - 1)
                e.parts.root.position = resolveCollisions(p)
                e.heading = a
                e.peckAnim = 0
            }
            e.parts.root.eulerAngles.y = e.heading
            e.state = .idle
            placed += 1
        }
        cameraYaw = player.heading
        targetYaw = cameraYaw
        cameraPitch = screenshotAim ? 0.3 : 0.4
        targetPitch = cameraPitch
        if screenshotAim {
            aiming = true
            aimBlend = 1
            player.parts.gun.isHidden = false
            DispatchQueue.main.async { [weak self] in self?.isAiming = true }
        }
        updateCamera(dt: 1, snap: true)
    }

    // MARK: - Public input API (called from SwiftUI, main thread)

    func setJoystick(x: Float, y: Float) {
        joyX = clampf(x, -1, 1)
        joyY = clampf(y, -1, 1)
    }

    func rotateCamera(dx: Float, dy: Float) {
        guard !paused else { return }
        let dYaw = -dx * 0.0046 * cameraSensitivity
        let dPitch = dy * 0.0036 * cameraSensitivity
        targetYaw += dYaw
        targetPitch = clampf(targetPitch + dPitch, -0.02, 1.02)
        // Remember flick velocity for inertia after release (per second,
        // assuming ~60 drag events/sec while the finger moves).
        yawVelocity = yawVelocity * 0.6 + dYaw * 60 * 0.4
        pitchVelocity = pitchVelocity * 0.6 + dPitch * 60 * 0.4
        lastDragAt = elapsed
    }

    func toggleAim() {
        guard !finished, !paused else { return }
        aiming.toggle()
        if aiming { gunVisibleTimer = max(gunVisibleTimer, 0.6) }
        DispatchQueue.main.async { [weak self] in self?.isAiming = self?.aiming ?? false }
    }

    func setPaused(_ value: Bool) {
        paused = value
        lastTime = 0
    }

    func peckAction() {
        guard !finished, !paused, peckActionCooldown <= 0 else { return }
        peckActionCooldown = 0.55
        playerPeckTimer = 0.55
        player.peckAnim = 0.45
        sound.play(.peck, gain: 0.7)
        spawnDust(at: player.pos + headingDirection(player.heading) * 0.55)
        if nearBreadcrumbs(player.pos, radius: 2.2) {
            suspicionValue = max(0, suspicionValue - 7)
            scoreValue += 5
            setMessage(strings.msgPeck)
        }
        publishHUD()
    }

    func cawAction() {
        guard !finished, !paused, cawCooldown <= 0 else { return }
        cawCooldown = 1.2
        sound.play(.caw, gain: 0.9)
        player.parts.head.eulerAngles.x = -0.35
        suspicionValue = min(100, suspicionValue + 3)
        for e in entities where e.kind == .agent && e.alive && !e.revealed {
            if e.pos.horizontalDistance(to: player.pos) < 9 {
                e.suspicionOfPlayer += 5
            }
        }
        // Nearby civilians glance at you.
        for e in entities where e.kind == .civilian && e.alive {
            if e.pos.horizontalDistance(to: player.pos) < 6 && rng.chance(0.5) {
                e.state = .stare
                e.stateTimer = rng.range(0.6, 1.2)
            }
        }
    }

    func flapAction() {
        guard !finished, !paused, player.hopY <= 0.01 else { return }
        player.hopVel = 3.4
        player.flapTimer = 0.55
        suspicionValue = min(100, suspicionValue + 5)
        sound.play(.peck, gain: 0.35)
        spawnDust(at: player.pos)
        haptic(.light)
    }

    func reloadAction() {
        guard !finished, !paused else { return }
        startReload()
    }

    func shoot() {
        guard !finished, !paused, player.alive, shootCooldown <= 0 else { return }
        if reloadTimer > 0 { return }
        if ammoValue <= 0 {
            sound.play(.emptyClick)
            startReload()
            return
        }
        ammoValue -= 1
        shotsFired += 1
        shootCooldown = 0.34
        gunVisibleTimer = 1.4
        player.parts.gun.isHidden = false
        sound.play(.shot)
        haptic(.heavy)
        suspicionValue = min(100, suspicionValue + (aiming ? 10 : 13) * suspicionGainScale)

        let muzzleWorld = player.parts.muzzle.presentation.worldPosition
        showMuzzleFlash(at: muzzleWorld, node: player.parts.muzzle)

        var hitEntity: CrowEntity?
        var hitPoint: SCNVector3?
        if aiming {
            (hitEntity, hitPoint) = centerScreenHit()
        } else {
            // Hip fire along facing with spread.
            let spread = rng.range(-0.07, 0.07)
            let dir = headingDirection(player.heading + spread)
            let origin = player.pos + SCNVector3(0, 0.65, 0)
            (hitEntity, hitPoint) = raycastCrows(origin: origin, direction: dir, maxDist: 26)
        }

        let tracerEnd = hitPoint ?? (muzzleWorld + (aiming ? cameraForward() : headingDirection(player.heading)) * 22)
        spawnTracer(from: muzzleWorld, to: tracerEnd)

        if let victim = hitEntity, victim.alive {
            shotsHit += 1
            kill(victim, byPlayer: true)
        } else {
            suspicionValue = min(100, suspicionValue + 6)
            setMessage(strings.msgMiss)
        }
        alertOnGunshot(origin: player.pos, shooter: player)
        if ammoValue == 0 { startReload() }
        publishHUD()
    }

    // MARK: - Shooting helpers

    private func cameraForward() -> SCNVector3 {
        // Match the actual look(at:) direction used by updateCamera so the
        // fallback ray and miss tracer line up with the crosshair.
        let lookTarget = player.pos + SCNVector3(0, 1.07, 0)
            + headingDirection(cameraYaw) * (aiming ? 7.5 : 1.6)
        return (lookTarget - cameraPos).normalized
    }

    /// Real SceneKit hitTest from the centre of the screen (aim mode).
    private func centerScreenHit() -> (CrowEntity?, SCNVector3?) {
        if let view = scnView {
            let center = CGPoint(x: view.bounds.midX, y: view.bounds.midY)
            let options: [SCNHitTestOption: Any] = [
                .searchMode: SCNHitTestSearchMode.all.rawValue,
                .ignoreHiddenNodes: true
            ]
            let results = view.hitTest(center, options: options)
            for result in results {
                if result.worldCoordinates.distance(to: cameraPos) > 34 { break }
                var node: SCNNode? = result.node
                var owner: CrowEntity?
                var isCrumb = false
                while let n = node {
                    if n.name == "crumb" { isCrumb = true; break }
                    if let name = n.name, name.hasPrefix("crow-"),
                       let id = Int(name.dropFirst(5)) {
                        owner = entities.first(where: { $0.id == id })
                        break
                    }
                    node = n.parent
                }
                if isCrumb { continue }
                if let owner = owner {
                    if owner.kind == .player { continue }
                    if !owner.alive { continue }
                    return (owner, result.worldCoordinates)
                }
                // Prop / ground blocks the shot.
                return (nil, result.worldCoordinates)
            }
            return (nil, nil)
        }
        // Fallback: manual ray through camera centre.
        let origin = cameraNode.presentation.worldPosition
        return raycastCrows(origin: origin, direction: cameraForward(), maxDist: 34)
    }

    /// Manual ray vs crow spheres and prop cylinders; nearest wins.
    private func raycastCrows(origin: SCNVector3, direction: SCNVector3, maxDist: Float) -> (CrowEntity?, SCNVector3?) {
        var bestT = maxDist
        var best: CrowEntity?
        for e in entities where e.alive && e.kind != .player {
            let centre = e.pos + SCNVector3(0, 0.6, 0)
            let oc = centre - origin
            let tca = oc.dot(direction)
            if tca < 0 { continue }
            let d2 = oc.dot(oc) - tca * tca
            let r: Float = 0.58
            if d2 > r * r { continue }
            let t = tca - sqrtf(r * r - d2)
            if t > 0.2 && t < bestT {
                bestT = t
                best = e
            }
        }
        // Props block.
        for prop in map.props where prop.blocksSight {
            let toProp = SCNVector3(prop.position.x - origin.x, 0, prop.position.z - origin.z)
            let flatDir = SCNVector3(direction.x, 0, direction.z).normalized
            let tca = toProp.dot(flatDir)
            if tca < 0 || tca > bestT { continue }
            let d2 = toProp.dot(toProp) - tca * tca
            if d2 > prop.radius * prop.radius { continue }
            let hitY = origin.y + direction.y * tca
            if hitY < prop.height {
                bestT = tca
                best = nil
            }
        }
        if bestT >= maxDist { return (nil, nil) }
        return (best, origin + direction * bestT)
    }

    private func hasLineOfSight(from: SCNVector3, to: SCNVector3) -> Bool {
        let dir = (to - from)
        let dist = dir.length
        if dist < 0.01 { return true }
        let n = dir * (1 / dist)
        for prop in map.props where prop.blocksSight && prop.height > 0.9 {
            let toProp = SCNVector3(prop.position.x - from.x, 0, prop.position.z - from.z)
            let flatDir = SCNVector3(n.x, 0, n.z).normalized
            let tca = toProp.dot(flatDir)
            if tca < 0.4 || tca > dist - 0.4 { continue }
            let d2 = toProp.dot(toProp) - tca * tca
            if d2 < prop.radius * prop.radius {
                let hitY = from.y + n.y * tca
                if hitY < prop.height { return false }
            }
        }
        return true
    }

    private func startReload() {
        guard reloadTimer <= 0, ammoValue < 6 else { return }
        reloadTimer = 1.6
        gunVisibleTimer = max(gunVisibleTimer, 1.6)
        sound.play(.reload, gain: 0.8)
        publishHUD()
    }

    private func kill(_ victim: CrowEntity, byPlayer: Bool) {
        guard victim.alive else { return }
        victim.alive = false
        victim.state = .dead
        victim.deathTimer = 0
        victim.speed = 0
        victim.parts.gun.isHidden = true
        if victim.kind == .agent {
            victim.revealed = true
            victim.parts.disguise.isHidden = false
        }
        let burst = SCNNode()
        burst.position = victim.pos + SCNVector3(0, 0.6, 0)
        burst.addParticleSystem(CrowFactory.featherBurst())
        scene.rootNode.addChildNode(burst)
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { burst.removeFromParentNode() }

        if byPlayer {
            sound.play(.hit, gain: 0.8)
            haptic(.medium)
            if victim.kind == .agent {
                killCount += 1
                var gained = 300
                if suspicionValue < 50 {
                    gained += Int((50 - suspicionValue) * 4)
                    setMessage(strings.msgStealthKill(gained))
                } else {
                    setMessage(strings.msgKill(gained))
                }
                scoreValue += gained
            } else {
                scoreValue -= 200
                suspicionValue = min(100, suspicionValue + 32)
                setMessage(strings.msgInnocent)
            }
        } else if victim.kind == .agent {
            setMessage(strings.msgAgentDown)
        }
        // Nearby crows scatter.
        for e in entities where e.alive && e.id != victim.id {
            if e.pos.horizontalDistance(to: victim.pos) < 7 && !(e.kind == .agent && e.revealed) {
                startFlee(e, from: victim.pos, duration: rng.range(0.9, 1.5))
            }
        }
        checkEndConditions()
        publishHUD()
    }

    private func alertOnGunshot(origin: SCNVector3, shooter: CrowEntity) {
        for e in entities where e.alive && e.id != shooter.id {
            let dist = e.pos.horizontalDistance(to: origin)
            if e.kind == .civilian && dist < 14 {
                startFlee(e, from: origin, duration: rng.range(1.1, 1.8))
            } else if e.kind == .agent && !e.revealed {
                if shooter.kind == .player {
                    let los = hasLineOfSight(from: e.pos + SCNVector3(0, 0.8, 0),
                                             to: player.pos + SCNVector3(0, 0.7, 0))
                    if dist < 26 {
                        e.suspicionOfPlayer += (los ? 42 : 16) * suspicionGainScale
                        e.lastKnownPlayer = player.pos
                    }
                    if dist < 9 && !los {
                        startFlee(e, from: origin, duration: 0.9)
                    }
                } else if dist < 10 {
                    startFlee(e, from: origin, duration: 0.8)
                }
            }
        }
    }

    private func startFlee(_ e: CrowEntity, from: SCNVector3, duration: Float) {
        e.state = .flee
        e.stateTimer = duration
        e.fleeFrom = from
        if rng.chance(0.4) && e.hopY <= 0.01 {
            e.hopVel = rng.range(2.2, 3.2)
            e.flapTimer = 0.5
        }
    }

    private func checkEndConditions() {
        let left = entities.filter { $0.kind == .agent && $0.alive }.count
        if left == 0 && player.alive && !finished {
            finished = true
            scoreValue += 500 + Int(healthValue) * 2
            sound.play(.win)
            setMessage(strings.msgWon)
            DispatchQueue.main.async { [weak self] in
                self?.won = true
                self?.gameOver = true
            }
        }
    }

    private func damagePlayer(_ amount: Float) {
        guard player.alive, !finished else { return }
        healthValue -= amount
        lastDamageAt = elapsed
        damageFlashTimer = 0.45
        sound.play(.hurt)
        haptic(.heavy)
        if healthValue <= 0 {
            healthValue = 0
            player.alive = false
            player.state = .dead
            player.deathTimer = 0
            finished = true
            let burst = SCNNode()
            burst.position = player.pos + SCNVector3(0, 0.6, 0)
            burst.addParticleSystem(CrowFactory.featherBurst())
            scene.rootNode.addChildNode(burst)
            sound.play(.lose)
            setMessage(strings.msgLost)
            DispatchQueue.main.async { [weak self] in
                self?.won = false
                self?.gameOver = true
            }
        }
        publishHUD()
    }

    // MARK: - Effects

    private func showMuzzleFlash(at worldPos: SCNVector3, node: SCNNode) {
        let flash = CrowFactory.muzzleFlash()
        node.addParticleSystem(flash)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            node.removeParticleSystem(flash)
        }
        flashLight.position = worldPos
        flashLight.light?.intensity = 900
    }

    private func spawnTracer(from: SCNVector3, to: SCNVector3) {
        let length = from.distance(to: to)
        guard length > 0.3 else { return }
        let geo = SCNCylinder(radius: 0.014, height: CGFloat(length))
        let mat = SCNMaterial()
        mat.diffuse.contents = UIColor(red: 1, green: 0.85, blue: 0.4, alpha: 0.9)
        mat.emission.contents = UIColor(red: 1, green: 0.7, blue: 0.25, alpha: 1)
        geo.materials = [mat]
        let node = SCNNode(geometry: geo)
        node.position = SCNVector3((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
        node.look(at: to, up: SCNVector3(0, 1, 0), localFront: SCNVector3(0, 1, 0))
        scene.rootNode.addChildNode(node)
        tracers.append((node: node, ttl: 0.08))
    }

    private func spawnDust(at pos: SCNVector3) {
        let node = SCNNode()
        node.position = SCNVector3(pos.x, 0.12, pos.z)
        node.addParticleSystem(CrowFactory.dustPuff())
        scene.rootNode.addChildNode(node)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { node.removeFromParentNode() }
    }

    private func haptic(_ style: UIImpactFeedbackGenerator.FeedbackStyle) {
        guard hapticsEnabled else { return }
        DispatchQueue.main.async {
            UIImpactFeedbackGenerator(style: style).impactOccurred()
        }
    }

    private func setMessage(_ text: String) {
        messageTimer = 3.2
        DispatchQueue.main.async { [weak self] in self?.message = text }
    }

    private func publishHUD() {
        let left = entities.filter { $0.kind == .agent && $0.alive }.count
        let acc = shotsFired == 0 ? 100 : Int(Float(shotsHit) / Float(shotsFired) * 100)
        let values = (left, ammoValue, reloadTimer > 0, scoreValue, Int(healthValue),
                      Int(suspicionValue), Int(elapsed), killCount, acc,
                      suspicionValue >= 100, damageFlashTimer > 0)
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.agentsLeft = values.0
            self.ammo = values.1
            self.isReloading = values.2
            self.score = values.3
            self.health = values.4
            self.suspicion = values.5
            self.elapsedSeconds = values.6
            self.kills = values.7
            self.accuracyPercent = values.8
            self.exposed = values.9
            self.damageFlash = values.10
        }
    }

    // MARK: - Main update

    func renderer(_ renderer: SCNSceneRenderer, updateAtTime time: TimeInterval) {
        if lastTime == 0 { lastTime = time; return }
        let dt = Float(min(time - lastTime, 0.05))
        lastTime = time
        guard dt > 0 else { return }
        if paused { return }
        // Screenshot mode: hold the deterministic spawn frame (seed 42, HUD
        // values and banner set in init) so CI captures are stable whenever
        // the shutter fires. SceneKit still renders and animates particles.
        if screenshotMode {
            for e in entities { animate(e, dt: dt) }
            updateCamera(dt: dt, snap: false)
            return
        }

        if !finished {
            elapsed += dt
            updatePlayer(dt: dt)
            updateSuspicion(dt: dt)
            updateAgents(dt: dt)
            updateCivilians(dt: dt)
            updateAgentVsAgent(dt: dt)
        } else {
            // Let the flock settle after the round ends.
            updateCivilians(dt: dt)
        }
        for e in entities { animate(e, dt: dt) }
        updateTimers(dt: dt)
        updateCamera(dt: dt, snap: false)

        hudTimer -= dt
        if hudTimer <= 0 {
            hudTimer = 0.12
            publishHUD()
        }
    }

    private func updateTimers(dt: Float) {
        if shootCooldown > 0 { shootCooldown -= dt }
        if peckActionCooldown > 0 { peckActionCooldown -= dt }
        if cawCooldown > 0 { cawCooldown -= dt }
        if gunVisibleTimer > 0 { gunVisibleTimer -= dt }
        if playerPeckTimer > 0 { playerPeckTimer -= dt }
        if reloadTimer > 0 {
            reloadTimer -= dt
            if reloadTimer <= 0 {
                ammoValue = 6
                publishHUD()
            }
        }
        if messageTimer > 0 {
            messageTimer -= dt
            if messageTimer <= 0 {
                DispatchQueue.main.async { [weak self] in self?.message = "" }
            }
        }
        if damageFlashTimer > 0 { damageFlashTimer -= dt }
        if let intensity = flashLight.light?.intensity, intensity > 0 {
            flashLight.light?.intensity = max(0, intensity - CGFloat(dt) * 9000)
        }
        for i in tracers.indices.reversed() {
            tracers[i].ttl -= dt
            if tracers[i].ttl <= 0 {
                tracers[i].node.removeFromParentNode()
                tracers.remove(at: i)
            }
        }
        // Slow health regeneration when safe.
        if player.alive && healthValue > 0 && healthValue < 100 && elapsed - lastDamageAt > 9 {
            healthValue = min(100, healthValue + dt * 2.5)
        }
        player.parts.gun.isHidden = !(aiming || gunVisibleTimer > 0 || reloadTimer > 0)
    }

    // MARK: - Player

    private func updatePlayer(dt: Float) {
        guard player.alive else { playerSpeed = 0; playerVel = SCNVector3(0, 0, 0); return }
        let mag = sqrtf(joyX * joyX + joyY * joyY)
        playerRunning = mag > 0.86 && !aiming
        var desiredVel = SCNVector3(0, 0, 0)
        if mag > 0.1 {
            let forward = headingDirection(cameraYaw)
            let right = SCNVector3(-cosf(cameraYaw), 0, sinf(cameraYaw))
            let dir = (forward * joyY + right * joyX).normalized
            // Analog curve: gentle walk at small deflection, full stride
            // (run) only near the rim.
            let analog = powf(min(mag, 1), 1.35)
            let maxSpeed: Float = aiming ? 1.75 : 4.05
            desiredVel = dir * (maxSpeed * analog)
            if !aiming {
                let targetHeading = atan2f(dir.x, dir.z)
                // Turn faster when slow (responsive), a touch slower at run.
                let turnRate: Float = playerSpeed > 3 ? 7.5 : 11
                player.heading = angleLerp(player.heading, targetHeading,
                                           1 - expf(-turnRate * dt))
            }
        }
        // Acceleration / deceleration smoothing — no sliding starts or stops.
        let accel: Float = desiredVel.horizontalLength > playerVel.horizontalLength ? 14 : 18
        let blend = 1 - expf(-accel * dt)
        playerVel = playerVel + (desiredVel - playerVel) * blend
        playerSpeed = playerVel.horizontalLength
        if playerSpeed > 0.02 {
            player.parts.root.position = resolveCollisions(player.pos + playerVel * dt)
            player.animPhase += dt * (2.2 + playerSpeed * 2.6)
        }
        if aiming {
            player.heading = angleLerp(player.heading, cameraYaw, 1 - expf(-13 * dt))
        }
        player.parts.root.eulerAngles.y = player.heading
        updateHop(player, dt: dt)
    }

    private func resolveCollisions(_ pos: SCNVector3) -> SCNVector3 {
        var p = pos
        p.x = clampf(p.x, -map.halfWidth, map.halfWidth)
        p.z = clampf(p.z, -map.halfDepth, map.halfDepth)
        p.y = 0
        for prop in map.props where prop.height > 0.45 {
            let dx = p.x - prop.position.x
            let dz = p.z - prop.position.z
            let dist = sqrtf(dx * dx + dz * dz)
            let minDist = prop.radius + 0.42
            if dist < minDist && dist > 0.001 {
                p.x = prop.position.x + dx / dist * minDist
                p.z = prop.position.z + dz / dist * minDist
            }
        }
        return p
    }

    private func updateHop(_ e: CrowEntity, dt: Float) {
        if e.hopY > 0 || e.hopVel > 0 {
            e.hopY += e.hopVel * dt
            e.hopVel -= 9.8 * dt
            if e.hopY <= 0 {
                e.hopY = 0
                e.hopVel = 0
                e.flapTimer = 0
            }
        }
        if e.flapTimer > 0 { e.flapTimer -= dt }
    }

    private func nearBreadcrumbs(_ pos: SCNVector3, radius: Float) -> Bool {
        map.breadcrumbs.contains { pos.horizontalDistance(to: $0) < radius }
    }

    private func crowdCount(around pos: SCNVector3, radius: Float) -> Int {
        entities.filter { $0.alive && $0.kind != .player && $0.pos.horizontalDistance(to: pos) < radius }.count
    }

    private func updateSuspicion(dt: Float) {
        guard player.alive else { return }
        var delta: Float = 0
        if playerRunning { delta += 6.5 }
        if aiming { delta += 4.5 }
        if player.hopY > 0.05 { delta += 5 }
        if gunVisibleTimer > 0 && !aiming { delta += 2 }
        // Blending behaviours lower suspicion.
        if playerPeckTimer > 0 && nearBreadcrumbs(player.pos, radius: 2.4) { delta -= 9 }
        if playerSpeed > 0.2 && playerSpeed < 2.0 && crowdCount(around: player.pos, radius: 5) >= 4 { delta -= 5 }
        let anyAgentSees = entities.contains {
            $0.kind == .agent && $0.alive &&
            hasLineOfSight(from: $0.pos + SCNVector3(0, 0.8, 0), to: player.pos + SCNVector3(0, 0.7, 0))
        }
        if !anyAgentSees { delta -= 6 }
        if playerSpeed < 0.1 && !aiming { delta -= 1.6 }
        if delta > 0 { delta *= suspicionGainScale }
        suspicionValue = clampf(suspicionValue + delta * dt, 0, 100)

        if suspicionValue >= 100 && !announcedExposure {
            announcedExposure = true
            setMessage(strings.msgFullyExposed)
            sound.play(.caw)
            for e in entities where e.kind == .agent && e.alive { reveal(e) }
        }
        if suspicionValue < 85 { announcedExposure = false }
    }

    // MARK: - Agent AI

    private func reveal(_ e: CrowEntity) {
        guard !e.revealed else { return }
        e.revealed = true
        e.state = .hunt
        e.lastKnownPlayer = player.pos
        DispatchQueue.main.async {
            e.parts.disguise.isHidden = false
            e.parts.gun.isHidden = false
        }
        setMessage(strings.msgAgentHunting)
        sound.play(.caw, gain: 0.7)
    }

    private func updateAgents(dt: Float) {
        for e in entities where e.kind == .agent && e.alive {
            if e.shootCooldown > 0 { e.shootCooldown -= dt }
            if e.gunFlashTimer > 0 {
                e.gunFlashTimer -= dt
                if e.gunFlashTimer <= 0 && !e.revealed {
                    DispatchQueue.main.async { e.parts.gun.isHidden = true }
                }
            }
            updateHop(e, dt: dt)

            if e.revealed {
                updateHuntingAgent(e, dt: dt)
                continue
            }

            // Suspicion of the player from observed behaviour.
            let dist = e.pos.horizontalDistance(to: player.pos)
            let los = dist < 20 && hasLineOfSight(from: e.pos + SCNVector3(0, 0.8, 0),
                                                  to: player.pos + SCNVector3(0, 0.7, 0))
            if los && player.alive {
                let closeness = clampf(1 - dist / 20, 0.15, 1)
                var gain: Float = 0
                if playerRunning { gain += 11 }
                if aiming { gain += 15 }
                if player.hopY > 0.05 { gain += 9 }
                if gunVisibleTimer > 0 { gain += 6 }
                e.suspicionOfPlayer += gain * closeness * suspicionGainScale * dt
                e.lastKnownPlayer = player.pos
            }
            // Blending calms them down.
            if playerPeckTimer > 0 || (playerSpeed < 2 && crowdCount(around: player.pos, radius: 5) >= 4) {
                e.suspicionOfPlayer = max(0, e.suspicionOfPlayer - dt * 2.2)
            } else {
                e.suspicionOfPlayer = max(0, e.suspicionOfPlayer - dt * 0.7)
            }
            if e.suspicionOfPlayer >= e.threshold || suspicionValue >= 100 {
                reveal(e)
                continue
            }

            // Suspicious tells, occasionally.
            e.tellCooldown -= dt
            if e.tellCooldown <= 0 && (e.state == .wander || e.state == .idle) {
                e.tellCooldown = rng.range(8, 17)
                let roll = rng.nextFloat()
                if roll < 0.3 && dist < 18 {
                    e.state = .stare; e.stateTimer = rng.range(1.2, 2.0)
                } else if roll < 0.55 {
                    e.state = .tilt; e.stateTimer = rng.range(1.6, 2.4)
                } else if roll < 0.8 {
                    e.state = .straight; e.stateTimer = rng.range(3.5, 5.5)
                    e.target = resolveCollisions(e.pos + headingDirection(e.heading) * 15)
                } else {
                    e.state = .still; e.stateTimer = rng.range(2.0, 3.2)
                }
            }
            updateWanderer(e, dt: dt, isAgent: true)
        }
    }

    private func updateHuntingAgent(_ e: CrowEntity, dt: Float) {
        guard player.alive else { e.speed = 0; return }
        let dist = e.pos.horizontalDistance(to: player.pos)
        let los = dist < 24 && hasLineOfSight(from: e.pos + SCNVector3(0, 0.8, 0),
                                              to: player.pos + SCNVector3(0, 0.7, 0))
        if los { e.lastKnownPlayer = player.pos }

        // Face the player (or last known position).
        let faceTarget = los ? player.pos : e.lastKnownPlayer
        let toTarget = faceTarget - e.pos
        if toTarget.horizontalLength > 0.1 {
            e.heading = angleLerp(e.heading, atan2f(toTarget.x, toTarget.z), dt * 7)
        }
        e.parts.root.eulerAngles.y = e.heading

        // Keep a firing distance, strafing slowly; chase if no line of sight.
        var move = SCNVector3(0, 0, 0)
        if los {
            if dist > 9 { move = move + headingDirection(e.heading) }
            else if dist < 5 { move = move - headingDirection(e.heading) * 0.7 }
            let side = SCNVector3(-cosf(e.heading), 0, sinf(e.heading))
            move = move + side * (e.strafeDir * 0.45)
            if rng.chance(dt * 0.25) { e.strafeDir *= -1 }
        } else {
            let toKnown = e.lastKnownPlayer - e.pos
            if toKnown.horizontalLength > 1.2 {
                move = toKnown.normalized
            }
        }
        if move.horizontalLength > 0.05 {
            e.speed = los ? 2.1 : 3.1
            let newPos = resolveCollisions(e.pos + move.normalized * (e.speed * dt))
            e.parts.root.position = newPos
            e.animPhase += dt * e.speed * 3.4
        } else {
            e.speed = 0
        }

        // Aim, then fire. Breaking line of sight resets the aim — cover works.
        if los && dist < 21 && e.shootCooldown <= 0 {
            e.aimTimer += dt
            if e.aimTimer >= agentAimDuration {
                e.aimTimer = 0
                e.shootCooldown = rng.range(1.7, 2.6) - difficulty * 0.08
                agentShoot(e, dist: dist)
            }
        } else {
            e.aimTimer = max(0, e.aimTimer - dt * 2.5)
        }
    }

    private func agentShoot(_ e: CrowEntity, dist: Float) {
        e.parts.gun.isHidden = false
        let gain = clampf(1.1 - dist / 26, 0.15, 1)
        sound.play(.shot, gain: gain)
        let muzzleWorld = e.parts.muzzle.presentation.worldPosition
        showMuzzleFlash(at: muzzleWorld, node: e.parts.muzzle)
        var accuracy: Float = 0.8 - dist * 0.024 - playerSpeed * 0.055 + difficulty * 0.035
        if player.hopY > 0.05 { accuracy -= 0.16 }
        if aiming { accuracy += 0.06 }
        accuracy = clampf(accuracy, 0.1, 0.86)
        let hit = rng.chance(accuracy)
        let targetPoint: SCNVector3
        if hit {
            targetPoint = player.pos + SCNVector3(0, 0.6, 0)
        } else {
            targetPoint = player.pos + SCNVector3(rng.range(-1.6, 1.6), rng.range(0.1, 1.1), rng.range(-1.6, 1.6))
        }
        spawnTracer(from: muzzleWorld, to: targetPoint)
        alertOnGunshot(origin: e.pos, shooter: e)
        if hit {
            damagePlayer(34)
        } else {
            spawnDust(at: targetPoint)
            setMessage(strings.msgNearMiss)
        }
    }

    private func updateAgentVsAgent(dt: Float) {
        agentVsAgentTimer -= dt
        guard agentVsAgentTimer <= 0 else { return }
        agentVsAgentTimer = rng.range(24, 40)
        let agents = entities.filter { $0.kind == .agent && $0.alive && !$0.revealed }
        // Cap: never let the round end by itself.
        guard agents.count > 2, elapsed > 25, rng.chance(0.55),
              let victim = rng.pick(agents) else { return }
        let others = agents.filter { $0.id != victim.id }
        guard let shooter = rng.pick(others) else { return }
        shooter.gunFlashTimer = 0.8
        shooter.parts.gun.isHidden = false
        let dist = shooter.pos.horizontalDistance(to: player.pos)
        sound.play(.shot, gain: clampf(1.05 - dist / 28, 0.12, 1))
        let muzzleWorld = shooter.parts.muzzle.presentation.worldPosition
        showMuzzleFlash(at: muzzleWorld, node: shooter.parts.muzzle)
        spawnTracer(from: muzzleWorld, to: victim.pos + SCNVector3(0, 0.6, 0))
        kill(victim, byPlayer: false)
        alertOnGunshot(origin: shooter.pos, shooter: shooter)
    }

    // MARK: - Flock AI

    private func updateCivilians(dt: Float) {
        for e in entities where e.kind == .civilian && e.alive {
            updateHop(e, dt: dt)
            updateWanderer(e, dt: dt, isAgent: false)
        }
    }

    private func pickWanderTarget(_ e: CrowEntity) {
        if rng.chance(0.75), let crumb = rng.pick(map.breadcrumbs) {
            e.target = SCNVector3(clampf(crumb.x + rng.range(-2.4, 2.4), -map.halfWidth + 1, map.halfWidth - 1), 0,
                                  clampf(crumb.z + rng.range(-2.4, 2.4), -map.halfDepth + 1, map.halfDepth - 1))
        } else {
            e.target = SCNVector3(rng.range(-map.halfWidth + 2, map.halfWidth - 2), 0,
                                  rng.range(-map.halfDepth + 2, map.halfDepth - 2))
        }
        e.state = .wander
    }

    private func moveToward(_ e: CrowEntity, target: SCNVector3, speed: Float, dt: Float) -> Bool {
        let to = target - e.pos
        let dist = to.horizontalLength
        if dist < 0.45 { e.speed = 0; return true }
        let desired = atan2f(to.x, to.z)
        e.heading = angleLerp(e.heading, desired, dt * 5)
        e.speed = speed
        let stepDistance = speed * dt
        let step = SCNVector3(sinf(e.heading) * stepDistance, 0, cosf(e.heading) * stepDistance)
        e.parts.root.position = resolveCollisions(e.pos + step)
        e.animPhase += dt * speed * 3.6
        e.parts.root.eulerAngles.y = e.heading
        return false
    }

    private func updateWanderer(_ e: CrowEntity, dt: Float, isAgent: Bool) {
        e.stateTimer -= dt
        if e.peckCooldown > 0 { e.peckCooldown -= dt }
        switch e.state {
        case .wander:
            let arrived = moveToward(e, target: e.target, speed: isAgent ? 1.35 : rng.range(1.05, 1.2), dt: dt)
            if arrived {
                e.state = .idle
                e.stateTimer = rng.range(2.2, 5.5)
            }
            // Occasional short hop while wandering.
            if rng.chance(dt * 0.05) && e.hopY <= 0.01 {
                e.hopVel = rng.range(1.8, 2.6)
                e.flapTimer = 0.4
            }
        case .idle:
            e.speed = 0
            // Peck at crumbs, tilt head now and then.
            if e.peckCooldown <= 0 && rng.chance(dt * 0.9) {
                e.peckAnim = 0.45
                e.peckCooldown = rng.range(0.7, 1.8)
                if e.pos.horizontalDistance(to: player.pos) < 7 {
                    sound.play(.peck, gain: 0.18)
                }
            }
            if e.stateTimer <= 0 { pickWanderTarget(e) }
        case .flee:
            let away = e.pos - e.fleeFrom
            let fleeTarget = resolveCollisions(e.pos + away.normalized * 6)
            _ = moveToward(e, target: fleeTarget, speed: 3.3, dt: dt)
            if e.stateTimer <= 0 {
                e.state = .idle
                e.stateTimer = rng.range(1, 2.5)
            }
        case .stare:
            e.speed = 0
            let toPlayer = player.pos - e.pos
            if toPlayer.horizontalLength > 0.1 {
                e.heading = angleLerp(e.heading, atan2f(toPlayer.x, toPlayer.z), dt * 6)
                e.parts.root.eulerAngles.y = e.heading
            }
            if e.stateTimer <= 0 { pickWanderTarget(e) }
        case .tilt:
            e.speed = 0
            if e.stateTimer <= 0 { pickWanderTarget(e) }
        case .straight:
            // Long, purposeful straight walk with no pecking — very un-crow-like.
            let arrived = moveToward(e, target: e.target, speed: 1.7, dt: dt)
            if arrived || e.stateTimer <= 0 {
                e.state = .idle
                e.stateTimer = rng.range(1.5, 3)
            }
        case .still:
            e.speed = 0
            if e.stateTimer <= 0 { pickWanderTarget(e) }
        case .hunt, .dead:
            break
        }
    }

    // MARK: - Animation

    private func animate(_ e: CrowEntity, dt: Float) {
        let root = e.parts.root
        if !e.alive {
            e.deathTimer += dt
            let t = min(e.deathTimer * 2.6, 1)
            root.eulerAngles.x = -1.45 * t
            root.eulerAngles.z = 0.5 * t
            root.position.y = 0.28 * t
            // Wings splay as it falls.
            e.parts.wingL.eulerAngles.z = -0.1 - 0.9 * t
            e.parts.wingR.eulerAngles.z = 0.1 + 0.9 * t
            return
        }
        let walking = e.speed > 0.15
        let bob = walking ? abs(sinf(e.animPhase * 2)) * 0.04 : 0
        root.position.y = e.hopY + bob
        root.eulerAngles.z = walking ? sinf(e.animPhase * 2) * 0.07 : 0
        root.eulerAngles.x = e.hopY > 0.05 ? -0.2 : (walking ? 0.045 : 0)
        // Breathing + strut pitch on the body group.
        let breathe = sinf(elapsed * 2.1 + Float(e.id) * 1.3) * 0.008
        e.parts.body.position.y = 0.52 + breathe + (walking ? abs(sinf(e.animPhase * 2)) * 0.02 : 0)
        e.parts.body.eulerAngles.x = walking ? sinf(e.animPhase * 2) * 0.05 : breathe * 2
        // Stepping legs, opposite phase; tucked while airborne.
        if e.hopY > 0.04 {
            e.parts.legL.eulerAngles.x = 0.55
            e.parts.legR.eulerAngles.x = 0.4
        } else if walking {
            let swing = min(e.speed / 2.2, 1) * 0.62
            e.parts.legL.eulerAngles.x = sinf(e.animPhase * 2) * swing
            e.parts.legR.eulerAngles.x = sinf(e.animPhase * 2 + Float.pi) * swing
        } else {
            e.parts.legL.eulerAngles.x *= 0.8
            e.parts.legR.eulerAngles.x *= 0.8
        }

        // Head: forward-back thrust while walking (classic crow strut),
        // idle look-around glances when standing.
        let head = e.parts.head
        head.position.z = 0.38 + (walking ? sinf(e.animPhase * 2) * 0.05 : 0)
        head.position.y = 0.34 + (walking ? cosf(e.animPhase * 2) * 0.018 : 0)
        if !walking && e.state == .idle {
            let glance = sinf(elapsed * 0.55 + Float(e.id) * 2.39)
            head.eulerAngles.y = glance > 0.55 ? 0.65 : (glance < -0.55 ? -0.65 : head.eulerAngles.y * 0.9)
        } else if e.state != .stare {
            head.eulerAngles.y *= 0.88
        }

        if e.peckAnim > 0 {
            e.peckAnim -= dt
            let progress = 1 - max(e.peckAnim, 0) / 0.45
            head.eulerAngles.x = sinf(progress * Float.pi) * 0.95
        } else if e.kind == .player && cawCooldown > 0.85 {
            head.eulerAngles.x = -0.38 // head thrown back while cawing
        } else if e.state == .stare {
            head.eulerAngles.x = -0.08
        } else {
            head.eulerAngles.x = walking ? sinf(e.animPhase * 2) * 0.07 : 0
        }

        // Head tilt: repeated for the agent tell, occasional for civilians.
        if e.state == .tilt {
            head.eulerAngles.z = sinf(elapsed * 5.2 + Float(e.id)) * 0.55
        } else if e.state == .idle && sinf(elapsed * 0.7 + Float(e.id) * 1.7) > 0.92 {
            head.eulerAngles.z = 0.45
        } else {
            head.eulerAngles.z *= 0.85
        }

        // Wings: folded, or flapping when hopping / fleeing.
        let flapping = e.hopY > 0.04 || e.flapTimer > 0
        if flapping {
            let flap = sinf(elapsed * 26 + Float(e.id)) * 1.0
            e.parts.wingL.eulerAngles.z = -0.15 - flap
            e.parts.wingR.eulerAngles.z = 0.15 + flap
        } else {
            // Folded, with a faint idle settle / occasional wing shuffle.
            let shuffle: Float = (e.state == .idle && sinf(elapsed * 0.43 + Float(e.id) * 3.1) > 0.965) ? 0.22 : 0
            e.parts.wingL.eulerAngles.z = -0.34 - shuffle
            e.parts.wingR.eulerAngles.z = 0.34 + shuffle
        }

        // Tail flick.
        e.parts.tail.eulerAngles.x = -0.3 + (walking ? sinf(e.animPhase * 2 + 1) * 0.08 : sinf(elapsed * 1.3 + Float(e.id)) * 0.04)
    }

    // MARK: - Camera

    private func updateCamera(dt: Float, snap: Bool) {
        // Inertia: after the finger lifts, the orbit glides and settles.
        if !snap && elapsed - lastDragAt > 0.05 {
            targetYaw += yawVelocity * dt
            targetPitch = clampf(targetPitch + pitchVelocity * dt, -0.02, 1.02)
            let decay = expf(-3.2 * dt)
            yawVelocity *= decay
            pitchVelocity *= decay
        }
        // Gentle auto-recenter behind movement when not recently dragged.
        if !snap && !aiming && playerSpeed > 1.6 && elapsed - lastDragAt > 2.2 {
            targetYaw = angleLerp(targetYaw, player.heading, 1 - expf(-0.55 * dt))
        }
        if snap {
            cameraYaw = targetYaw
            cameraPitch = targetPitch
        } else {
            let k = 1 - expf(-11 * dt)
            cameraYaw = angleLerp(cameraYaw, targetYaw, k)
            cameraPitch += (targetPitch - cameraPitch) * k
        }
        aimBlend += ((aiming ? 1 : 0) - aimBlend) * (snap ? 1 : 1 - expf(-9 * dt))

        let dist = 5.0 + (3.0 - 5.0) * aimBlend
        let forward = headingDirection(cameraYaw)
        let right = SCNVector3(-cosf(cameraYaw), 0, sinf(cameraYaw))
        // Over-shoulder offset while aiming; centred otherwise.
        let shoulder = right * (0.85 * aimBlend)
        let pivot = player.pos + SCNVector3(0, 0.95, 0) + shoulder
        let horizontal = dist * cosf(cameraPitch)
        let height = dist * sinf(cameraPitch)
        var desired = pivot - forward * horizontal + SCNVector3(0, height, 0)

        // Collision pull-in: shorten the boom before walls/props so the
        // camera never clips inside geometry.
        desired = collideCamera(from: pivot, to: desired)
        desired.y = max(desired.y, 0.55)
        if mapKind == .station { desired.y = min(desired.y, 5.15) }

        if snap {
            cameraPos = desired
        } else {
            // Spring-damped follow: fast enough to track, soft enough to
            // swallow footstep bob and small direction changes.
            let k = 1 - expf(-8.5 * dt)
            cameraPos = cameraPos + (desired - cameraPos) * k
        }
        cameraNode.position = cameraPos

        // Player framed lower-centre: look slightly ahead/above the crow.
        let lookAhead = 1.6 + (7.5 - 1.6) * aimBlend
        let lookTarget = pivot + forward * lookAhead + SCNVector3(0, 0.12, 0)
        if snap {
            smoothedLook = lookTarget
        } else {
            let k = 1 - expf(-14 * dt)
            smoothedLook = smoothedLook + (lookTarget - smoothedLook) * k
        }
        cameraNode.look(at: smoothedLook)

        let targetFOV: CGFloat = 60 + (42 - 60) * CGFloat(aimBlend)
        currentFOV += (targetFOV - currentFOV) * CGFloat(snap ? 1 : 1 - expf(-9 * dt))
        cameraNode.camera?.fieldOfView = currentFOV
    }

    /// Ray from the pivot toward the desired camera spot; stop short of
    /// the first prop / arena wall so the view is never inside geometry.
    private func collideCamera(from pivot: SCNVector3, to desired: SCNVector3) -> SCNVector3 {
        let delta = desired - pivot
        let len = delta.length
        guard len > 0.01 else { return desired }
        let dir = delta * (1 / len)
        var allowed = len
        for prop in map.props where prop.height > 0.8 {
            let toProp = SCNVector3(prop.position.x - pivot.x, 0, prop.position.z - pivot.z)
            let flatDir = SCNVector3(dir.x, 0, dir.z)
            let flatLen = flatDir.length
            if flatLen < 0.01 { continue }
            let tca = toProp.dot(flatDir * (1 / flatLen)) / flatLen
            if tca < 0.3 || tca > allowed { continue }
            let closest = pivot + dir * tca
            let dx = closest.x - prop.position.x, dz = closest.z - prop.position.z
            if dx * dx + dz * dz < (prop.radius + 0.35) * (prop.radius + 0.35)
                && closest.y < prop.height + 0.3 {
                allowed = max(1.15, tca - 0.45)
            }
        }
        var result = pivot + dir * allowed
        result.x = clampf(result.x, -map.halfWidth - 0.4, map.halfWidth + 0.4)
        result.z = clampf(result.z, -map.halfDepth - 0.4, map.halfDepth + 0.4)
        return result
    }
}

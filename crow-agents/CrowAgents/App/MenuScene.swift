import SwiftUI
import SceneKit

/// Live animated menu background matching the user's chosen concept
/// "Sunny daytime rooftop": sunny daytime city rooftop, blue sky with drifting
/// white clouds, pastel skyline, AC units / water tank / antennas, and a
/// large flock of identical crows pecking and wandering — one of them
/// subtly wearing sunglasses, hidden in the flock. Purely decorative —
/// hit testing is disabled so native buttons always win.
struct MenuSceneView: UIViewRepresentable {
    func makeUIView(context: Context) -> SCNView {
        let view = SCNView()
        view.scene = MenuSceneBuilder.build()
        view.allowsCameraControl = false
        #if targetEnvironment(simulator)
        view.antialiasingMode = .none
        view.preferredFramesPerSecond = 30
        #else
        view.antialiasingMode = .multisampling4X
        view.preferredFramesPerSecond = 60
        #endif
        view.backgroundColor = UIColor(red: 0.42, green: 0.70, blue: 0.95, alpha: 1)
        view.isPlaying = true
        view.rendersContinuously = true
        view.isUserInteractionEnabled = false
        return view
    }
    func updateUIView(_ uiView: SCNView, context: Context) {}
}

enum MenuSceneBuilder {

    static func build() -> SCNScene {
        let scene = SCNScene()
        Art.applySky(scene)
        scene.fogColor = UIColor(red: 0.72, green: 0.85, blue: 0.96, alpha: 1)
        scene.fogStartDistance = 45
        scene.fogEndDistance = 115

        addLights(scene)
        addSun(scene)
        addClouds(scene)
        addSkyline(scene)
        addRooftop(scene)
        addWaterTank(scene)
        addAntenna(scene)
        addFlock(scene)
        addCirclingCrows(scene)
        addCamera(scene)
        return scene
    }

    // MARK: helpers

    private static func box(_ scene: SCNScene, pos: SCNVector3, size: SCNVector3,
                            color: UIColor, roughness: CGFloat = 0.9,
                            mat: SCNMaterial? = nil) -> SCNNode {
        let node = SCNNode(geometry: SCNBox(width: CGFloat(size.x), height: CGFloat(size.y),
                                            length: CGFloat(size.z), chamferRadius: 0.02))
        node.position = pos
        node.geometry?.materials = [mat ?? Art.material(color, roughness: roughness)]
        scene.rootNode.addChildNode(node)
        return node
    }

    private static func addLights(_ scene: SCNScene) {
        // Warm sun from the upper left.
        let sun = SCNNode()
        sun.light = SCNLight()
        sun.light?.type = .directional
        sun.light?.color = UIColor(red: 1.0, green: 0.94, blue: 0.82, alpha: 1)
        sun.light?.intensity = 1150
        sun.light?.castsShadow = true
        sun.light?.shadowRadius = 2.5
        #if targetEnvironment(simulator)
        sun.light?.shadowMapSize = CGSize(width: 1024, height: 1024)
        #else
        sun.light?.shadowMapSize = CGSize(width: 2048, height: 2048)
        #endif
        sun.light?.orthographicScale = 22
        sun.light?.zNear = 1
        sun.light?.zFar = 80
        sun.eulerAngles = SCNVector3(-0.85, -0.5, 0)
        sun.position = SCNVector3(-16, 24, 10)
        scene.rootNode.addChildNode(sun)

        // Sky-blue ambient bounce.
        let ambient = SCNNode()
        ambient.light = SCNLight()
        ambient.light?.type = .ambient
        ambient.light?.color = UIColor(red: 0.62, green: 0.76, blue: 0.95, alpha: 1)
        ambient.light?.intensity = 620
        scene.rootNode.addChildNode(ambient)
    }

    private static func addSun(_ scene: SCNScene) {
        let sun = SCNNode(geometry: SCNSphere(radius: 3.4))
        sun.position = SCNVector3(-19, 16.5, -52)
        let mat = SCNMaterial()
        mat.diffuse.contents = UIColor(red: 1.0, green: 0.93, blue: 0.62, alpha: 1)
        mat.emission.contents = UIColor(red: 1.0, green: 0.85, blue: 0.4, alpha: 1)
        mat.lightingModel = .constant
        sun.geometry?.materials = [mat]
        scene.rootNode.addChildNode(sun)

        let halo = SCNNode(geometry: SCNSphere(radius: 5.2))
        halo.position = sun.position
        let hm = SCNMaterial()
        hm.diffuse.contents = UIColor(red: 1.0, green: 0.9, blue: 0.55, alpha: 0.20)
        hm.emission.contents = UIColor(red: 1.0, green: 0.82, blue: 0.4, alpha: 0.35)
        hm.lightingModel = .constant
        hm.isDoubleSided = true
        halo.geometry?.materials = [hm]
        scene.rootNode.addChildNode(halo)
        let pulse = SCNAction.sequence([
            SCNAction.scale(to: 1.07, duration: 3.4),
            SCNAction.scale(to: 1.0, duration: 3.4)])
        pulse.timingMode = .easeInEaseOut
        halo.runAction(SCNAction.repeatForever(pulse))
    }

    private static func addClouds(_ scene: SCNScene) {
        var rng = SeededRNG(seed: 21)
        let cloudMat = SCNMaterial()
        cloudMat.diffuse.contents = UIColor(red: 1, green: 1, blue: 1, alpha: 0.88)
        cloudMat.emission.contents = UIColor(red: 0.9, green: 0.95, blue: 1, alpha: 0.55)
        cloudMat.lightingModel = .constant
        for i in 0..<8 {
            let cloud = SCNNode()
            let puffs = 4 + (i % 3)
            for p in 0..<puffs {
                let puff = SCNNode(geometry: SCNSphere(radius: CGFloat(rng.range(1.3, 2.5))))
                puff.scale = SCNVector3(1.8, 0.45, 0.8)
                puff.position = SCNVector3(Float(p) * rng.range(1.6, 2.4) - Float(puffs), rng.range(-0.2, 0.3), 0)
                puff.geometry?.materials = [cloudMat]
                cloud.addChildNode(puff)
            }
            cloud.position = SCNVector3(rng.range(-44, 44), rng.range(11, 21), rng.range(-46, -34))
            scene.rootNode.addChildNode(cloud)
            let drift = SCNAction.moveBy(x: 16, y: 0, z: 0, duration: Double(rng.range(38, 60)))
            let back = SCNAction.moveBy(x: -16, y: 0, z: 0, duration: Double(rng.range(38, 60)))
            let seq = SCNAction.sequence([drift, back])
            seq.timingMode = .easeInEaseOut
            cloud.runAction(SCNAction.repeatForever(seq))
        }
    }

    private static func addSkyline(_ scene: SCNScene) {
        var rng = SeededRNG(seed: 99)
        let palettes: [UIColor] = [
            UIColor(red: 0.86, green: 0.78, blue: 0.66, alpha: 1), // sand
            UIColor(red: 0.74, green: 0.78, blue: 0.84, alpha: 1), // pale gray-blue
            UIColor(red: 0.80, green: 0.62, blue: 0.50, alpha: 1), // terracotta
            UIColor(red: 0.66, green: 0.76, blue: 0.86, alpha: 1), // glass blue
            UIColor(red: 0.90, green: 0.85, blue: 0.76, alpha: 1), // cream
        ]
        let window = UIColor(red: 0.22, green: 0.34, blue: 0.48, alpha: 1)
        var x: Float = -48
        var idx = 0
        while x < 50 {
            let w = rng.range(3.5, 7)
            let h = rng.range(5, 17)
            let z = rng.range(-40, -30)
            box(scene, pos: SCNVector3(x + w / 2, h / 2 - 2.5, z),
                size: SCNVector3(w, h, 4), color: palettes[idx % palettes.count],
                mat: Art.texMaterial("tex-facade", repeatX: 1, repeatY: max(1, h / 7),
                                     roughness: 0.35, metalness: 0.25,
                                     tint: palettes[idx % palettes.count]))
            idx += 1
            // Reflective daytime windows on the camera-facing side.
            let cols = max(2, Int(w / 1.1))
            let rows = max(3, Int(h / 1.6))
            for c in 0..<cols {
                for r in 0..<rows {
                    if rng.chance(0.55) {
                        box(scene,
                            pos: SCNVector3(x + 0.7 + Float(c) * (w - 1.2) / Float(max(cols - 1, 1)),
                                            0.4 + Float(r) * (h - 2.2) / Float(max(rows - 1, 1)),
                                            z + 2.03),
                            size: SCNVector3(0.36, 0.48, 0.05),
                            color: window, roughness: 0.25)
                    }
                }
            }
            x += w + rng.range(0.4, 1.6)
        }
    }

    private static func addRooftop(_ scene: SCNScene) {
        // Sunlit concrete roof slab the flock stands on.
        box(scene, pos: SCNVector3(0, -0.6, 2), size: SCNVector3(64, 1.2, 30),
            color: UIColor(red: 0.74, green: 0.70, blue: 0.62, alpha: 1),
            mat: Art.texMaterial("tex-concrete", repeatX: 12, repeatY: 6, roughness: 0.94))
        // Parapet at the back edge.
        box(scene, pos: SCNVector3(0, 0.55, -9.5), size: SCNVector3(64, 1.1, 0.7),
            color: UIColor(red: 0.82, green: 0.76, blue: 0.66, alpha: 1))
        // AC units (light gray) with dark fan discs on top.
        let ac = UIColor(red: 0.78, green: 0.80, blue: 0.82, alpha: 1)
        let fan = UIColor(red: 0.25, green: 0.27, blue: 0.30, alpha: 1)
        let units: [(Float, Float, Float)] = [(-9.5, -5.5, 3.2), (11.5, -6.5, 2.6), (4.5, -6.8, 2.2), (-14.5, -2.0, 2.4)]
        for (ux, uz, uw) in units {
            box(scene, pos: SCNVector3(ux, 0.8, uz), size: SCNVector3(uw, 1.6, 2.2),
                color: ac, roughness: 0.45,
                mat: Art.texMaterial("tex-metal", roughness: 0.42, metalness: 0.55))
            let disc = SCNNode(geometry: SCNCylinder(radius: CGFloat(uw) * 0.30, height: 0.08))
            disc.position = SCNVector3(ux, 1.64, uz)
            disc.geometry?.materials = [Art.material(fan, roughness: 0.6)]
            scene.rootNode.addChildNode(disc)
        }
        // Wooden crates.
        let wood = UIColor(red: 0.62, green: 0.45, blue: 0.28, alpha: 1)
        box(scene, pos: SCNVector3(-5.5, 0.55, -2.5), size: SCNVector3(1.5, 1.1, 1.5), color: wood, mat: Art.texMaterial("tex-wood", roughness: 0.85))
        box(scene, pos: SCNVector3(6.8, 0.45, -1.5), size: SCNVector3(1.2, 0.9, 1.2), color: wood, mat: Art.texMaterial("tex-wood", roughness: 0.85))
        box(scene, pos: SCNVector3(-5.4, 1.55, -2.6), size: SCNVector3(1.1, 0.9, 1.1), color: wood, mat: Art.texMaterial("tex-wood", roughness: 0.85))
        // Scattered crumbs the flock pecks at.
        var rng = SeededRNG(seed: 5)
        let crumb = UIColor(red: 0.92, green: 0.78, blue: 0.45, alpha: 1)
        for _ in 0..<40 {
            let c = SCNNode(geometry: SCNSphere(radius: CGFloat(rng.range(0.05, 0.1))))
            c.position = SCNVector3(rng.range(-13, 13), 0.05, rng.range(-1.5, 3.5))
            c.geometry?.materials = [Art.material(crumb)]
            scene.rootNode.addChildNode(c)
        }
    }

    private static func addWaterTank(_ scene: SCNScene) {
        // Classic rooftop water tank on legs, back-left.
        let base = SCNVector3(-12.5, 0, -6.5)
        let steel = UIColor(red: 0.45, green: 0.48, blue: 0.52, alpha: 1)
        for dx in [Float(-1.1), Float(1.1)] {
            for dz in [Float(-1.1), Float(1.1)] {
                let leg = SCNNode(geometry: SCNCylinder(radius: 0.09, height: 2.6))
                leg.position = SCNVector3(base.x + dx, 1.3, base.z + dz)
                leg.geometry?.materials = [Art.material(steel, roughness: 0.45, metalness: 0.5)]
                scene.rootNode.addChildNode(leg)
            }
        }
        let tank = SCNNode(geometry: SCNCylinder(radius: 1.9, height: 2.6))
        tank.position = SCNVector3(base.x, 3.9, base.z)
        tank.geometry?.materials = [Art.texMaterial("tex-wood", repeatX: 4, repeatY: 1, roughness: 0.8)]
        scene.rootNode.addChildNode(tank)
        let roof = SCNNode(geometry: SCNCone(topRadius: 0.15, bottomRadius: 2.1, height: 1.0))
        roof.position = SCNVector3(base.x, 5.7, base.z)
        roof.geometry?.materials = [Art.material(UIColor(red: 0.55, green: 0.36, blue: 0.24, alpha: 1),
                                                 roughness: 0.7)]
        scene.rootNode.addChildNode(roof)
        // A crow perched on the tank roof.
        let crow = CrowFactory.makeCrow(tintSeed: 0.3, showDisguise: false)
        crow.root.position = SCNVector3(base.x + 0.7, 6.05, base.z + 0.4)
        crow.root.scale = SCNVector3(1.15, 1.15, 1.15)
        crow.root.eulerAngles.y = 0.6
        scene.rootNode.addChildNode(crow.root)
        let scan = SCNAction.sequence([
            SCNAction.rotateBy(x: 0, y: 0.5, z: 0, duration: 2.2),
            SCNAction.wait(duration: 1.0),
            SCNAction.rotateBy(x: 0, y: -0.5, z: 0, duration: 2.2),
            SCNAction.wait(duration: 0.8)])
        scan.timingMode = .easeInEaseOut
        crow.head.runAction(SCNAction.repeatForever(scan))
    }

    private static func addAntenna(_ scene: SCNScene) {
        let base = SCNVector3(9.2, 0, -4.6)
        let steel = UIColor(red: 0.42, green: 0.46, blue: 0.52, alpha: 1)
        for dx in [Float(-0.55), Float(0.55)] {
            let leg = SCNNode(geometry: SCNCylinder(radius: 0.06, height: 6.4))
            leg.position = SCNVector3(base.x + dx * 0.55, 3.2, base.z)
            leg.eulerAngles.z = dx * 0.09
            leg.geometry?.materials = [Art.material(steel, roughness: 0.45, metalness: 0.5)]
            scene.rootNode.addChildNode(leg)
        }
        for i in 0..<6 {
            let y = 0.8 + Float(i) * 1.0
            let width = 1.5 - Float(i) * 0.16
            box(scene, pos: SCNVector3(base.x, y, base.z),
                size: SCNVector3(width, 0.07, 0.07), color: steel, roughness: 0.45)
        }
        box(scene, pos: SCNVector3(base.x, 6.45, base.z),
            size: SCNVector3(2.6, 0.09, 0.09), color: steel, roughness: 0.45)

        // Blinking red beacon.
        let beacon = SCNNode(geometry: SCNSphere(radius: 0.16))
        beacon.position = SCNVector3(base.x + 1.35, 6.62, base.z)
        let beaconMat = SCNMaterial()
        beaconMat.diffuse.contents = UIColor.red
        beaconMat.emission.contents = UIColor.red
        beaconMat.lightingModel = .constant
        beacon.geometry?.materials = [beaconMat]
        scene.rootNode.addChildNode(beacon)
        let blink = SCNAction.sequence([
            SCNAction.fadeOpacity(to: 0.15, duration: 0.55),
            SCNAction.fadeOpacity(to: 1.0, duration: 0.55),
            SCNAction.wait(duration: 0.7)])
        beacon.runAction(SCNAction.repeatForever(blink))

        // Ordinary crow perched on the crossbar.
        let crow = CrowFactory.makeCrow(tintSeed: 0.5, showDisguise: false)
        crow.root.position = SCNVector3(base.x - 0.4, 6.5, base.z)
        crow.root.scale = SCNVector3(1.3, 1.3, 1.3)
        crow.root.eulerAngles.y = -0.7
        scene.rootNode.addChildNode(crow.root)
        let bob = SCNAction.sequence([
            SCNAction.moveBy(x: 0, y: 0.04, z: 0, duration: 1.4),
            SCNAction.moveBy(x: 0, y: -0.04, z: 0, duration: 1.4)])
        bob.timingMode = .easeInEaseOut
        crow.body.runAction(SCNAction.repeatForever(bob))
    }

    private static func addFlock(_ scene: SCNScene) {
        var rng = SeededRNG(seed: 4242)
        // Large flock centre-frame; index 5 is the hidden agent with
        // sunglasses, only slightly larger than the rest.
        let spots: [(Float, Float)] = [(-11, 0.5), (-8.2, 2.2), (-4.6, 1.2), (-1.5, 2.8),
                                       (1.8, 0.8), (0.2, 1.9), (4.6, 2.4), (-6.4, -0.6),
                                       (0.4, -0.9), (3.4, -0.4), (-2.8, -1.6), (12.6, 0.6),
                                       (-13.5, 2.6), (7.4, 1.4), (-9.8, -1.2), (10.2, 2.8)]
        for (i, spot) in spots.enumerated() {
            let isAgent = i == 5
            let crow = CrowFactory.makeCrow(tintSeed: rng.range(0, 1), showDisguise: isAgent)
            crow.root.position = SCNVector3(spot.0, 0, spot.1)
            let s: Float = isAgent ? 1.32 : rng.range(0.95, 1.22)
            crow.root.scale = SCNVector3(s, s, s)
            crow.root.eulerAngles.y = rng.range(-1.2, 1.2)
            scene.rootNode.addChildNode(crow.root)
            if isAgent {
                // Agent tell: slow head scan instead of pecking.
                let scan = SCNAction.sequence([
                    SCNAction.rotateBy(x: 0, y: 0.45, z: 0, duration: 2.0),
                    SCNAction.wait(duration: 1.2),
                    SCNAction.rotateBy(x: 0, y: -0.8, z: 0, duration: 2.4),
                    SCNAction.wait(duration: 0.9),
                    SCNAction.rotateBy(x: 0, y: 0.35, z: 0, duration: 1.6)])
                scan.timingMode = .easeInEaseOut
                crow.head.runAction(SCNAction.repeatForever(scan))
            } else {
                let wait = SCNAction.wait(duration: Double(rng.range(0, 2.4)))
                let peck = SCNAction.sequence([
                    SCNAction.rotateBy(x: 0.85, y: 0, z: 0, duration: 0.16),
                    SCNAction.rotateBy(x: -0.85, y: 0, z: 0, duration: 0.22),
                    SCNAction.wait(duration: Double(rng.range(0.5, 2.2)))])
                crow.head.runAction(SCNAction.sequence([wait, SCNAction.repeatForever(peck)]))
            }
            // Occasional hop-turn / short wander.
            if i % 3 == 0 {
                let turn = SCNAction.sequence([
                    SCNAction.wait(duration: Double(rng.range(2.5, 5))),
                    SCNAction.rotateBy(x: 0, y: CGFloat(rng.range(-1.4, 1.4)), z: 0, duration: 0.35),
                    SCNAction.wait(duration: Double(rng.range(2.5, 5)))])
                crow.root.runAction(SCNAction.repeatForever(turn))
            }
            if i % 4 == 1 {
                let wander = SCNAction.sequence([
                    SCNAction.wait(duration: Double(rng.range(3, 6))),
                    SCNAction.moveBy(x: CGFloat(rng.range(-0.9, 0.9)), y: 0,
                                     z: CGFloat(rng.range(-0.5, 0.5)), duration: 1.6),
                    SCNAction.wait(duration: Double(rng.range(3, 6)))])
                wander.timingMode = .easeInEaseOut
                crow.root.runAction(SCNAction.repeatForever(wander))
            }
        }
    }

    private static func addCirclingCrows(_ scene: SCNScene) {
        for i in 0..<5 {
            let orbit = SCNNode()
            orbit.position = SCNVector3(-6 + Float(i) * 4.5, 12.5 + Float(i % 3) * 1.7, -30 - Float(i) * 2)
            scene.rootNode.addChildNode(orbit)
            let crow = CrowFactory.makeCrow(tintSeed: 0.2, showDisguise: false)
            crow.root.position = SCNVector3(7 + Float(i) * 1.6, 0, 0)
            crow.root.eulerAngles.y = -Float.pi / 2 // face travel direction
            let s: Float = 1.15
            crow.root.scale = SCNVector3(s, s, s)
            crow.wingL.eulerAngles.z = -0.15
            crow.wingR.eulerAngles.z = 0.15
            orbit.addChildNode(crow.root)
            let flapL = SCNAction.sequence([
                SCNAction.rotateBy(x: 0, y: 0, z: -0.75, duration: 0.28),
                SCNAction.rotateBy(x: 0, y: 0, z: 0.75, duration: 0.28)])
            let flapR = SCNAction.sequence([
                SCNAction.rotateBy(x: 0, y: 0, z: 0.75, duration: 0.28),
                SCNAction.rotateBy(x: 0, y: 0, z: -0.75, duration: 0.28)])
            crow.wingL.runAction(SCNAction.repeatForever(flapL))
            crow.wingR.runAction(SCNAction.repeatForever(flapR))
            let circle = SCNAction.rotateBy(x: 0, y: CGFloat.pi * 2, z: 0,
                                            duration: 26 + Double(i) * 5)
            orbit.runAction(SCNAction.repeatForever(circle))
        }
    }

    private static func addCamera(_ scene: SCNScene) {
        let camera = SCNNode()
        camera.camera = SCNCamera()
        camera.camera?.fieldOfView = 46
        camera.camera?.zNear = 0.1
        camera.camera?.zFar = 160
        #if !targetEnvironment(simulator)
        camera.camera?.wantsHDR = true
        camera.camera?.bloomIntensity = 0.25
        #endif
        camera.camera?.exposureOffset = 0.15
        camera.camera?.bloomThreshold = 0.85
        camera.camera?.vignettingIntensity = 0.35
        camera.camera?.vignettingPower = 0.6
        camera.position = SCNVector3(-1.2, 5.4, 21.5)
        let target = SCNNode()
        target.position = SCNVector3(1.2, 4.6, -6)
        scene.rootNode.addChildNode(target)
        let look = SCNLookAtConstraint(target: target)
        look.isGimbalLockEnabled = true
        camera.constraints = [look]
        scene.rootNode.addChildNode(camera)
        let drift = SCNAction.sequence([
            SCNAction.moveBy(x: 2.2, y: 0.35, z: 0, duration: 9),
            SCNAction.moveBy(x: -2.2, y: -0.35, z: 0, duration: 9)])
        drift.timingMode = .easeInEaseOut
        camera.runAction(SCNAction.repeatForever(drift))
    }
}

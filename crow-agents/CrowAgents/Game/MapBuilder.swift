import SceneKit
import UIKit

struct Prop {
    var position: SCNVector3
    var radius: Float
    var height: Float
    var blocksSight: Bool
}

struct MapData {
    var halfWidth: Float = 21
    var halfDepth: Float = 15
    var props: [Prop] = []
    var breadcrumbs: [SCNVector3] = []
}

enum MapBuilder {

    static func build(_ kind: MapKind, into scene: SCNScene, rng: inout SeededRNG, language: GameLanguage = .en) -> MapData {
        var data = MapData()
        switch kind {
        case .rooftop: buildRooftop(scene: scene, data: &data, rng: &rng)
        case .garden: buildGarden(scene: scene, data: &data, rng: &rng)
        case .station: buildStation(scene: scene, data: &data, rng: &rng, language: language)
        }
        addBreadcrumbVisuals(scene: scene, data: data, rng: &rng)
        return data
    }

    // MARK: - Shared helpers

    private static func addLights(scene: SCNScene, sunColor: UIColor, sunIntensity: CGFloat,
                                  ambientColor: UIColor, ambientIntensity: CGFloat,
                                  sunEuler: SCNVector3) {
        let sun = SCNNode()
        sun.light = SCNLight()
        sun.light?.type = .directional
        sun.light?.color = sunColor
        sun.light?.intensity = sunIntensity
        sun.light?.castsShadow = true
        sun.light?.shadowRadius = 4
        #if targetEnvironment(simulator)
        sun.light?.shadowMapSize = CGSize(width: 1024, height: 1024)
        #else
        sun.light?.shadowMapSize = CGSize(width: 2048, height: 2048)
        #endif
        sun.light?.orthographicScale = 30
        sun.light?.zNear = 1
        sun.light?.zFar = 90
        sun.light?.shadowColor = UIColor.black.withAlphaComponent(0.42)
        sun.eulerAngles = sunEuler
        sun.position = SCNVector3(18, 26, 10)
        scene.rootNode.addChildNode(sun)

        // Cool sky fill from the opposite side so shadow sides keep shape.
        let fill = SCNNode()
        fill.light = SCNLight()
        fill.light?.type = .directional
        fill.light?.color = ambientColor
        fill.light?.intensity = ambientIntensity * 0.55
        fill.eulerAngles = SCNVector3(-0.6, sunEuler.y + Float.pi, 0)
        scene.rootNode.addChildNode(fill)

        let ambient = SCNNode()
        ambient.light = SCNLight()
        ambient.light?.type = .ambient
        ambient.light?.color = ambientColor
        ambient.light?.intensity = ambientIntensity
        scene.rootNode.addChildNode(ambient)
    }

    private static func groundTex(scene: SCNScene, width: CGFloat, length: CGFloat,
                                  name: String, repeatX: Float, repeatY: Float,
                                  tint: UIColor = .white) {
        let plane = SCNPlane(width: width, height: length)
        plane.materials = [Art.texMaterial(name, repeatX: repeatX, repeatY: repeatY,
                                           roughness: 0.94, tint: tint)]
        let node = SCNNode(geometry: plane)
        node.eulerAngles.x = -Float.pi / 2
        node.name = "ground"
        node.castsShadow = false
        scene.rootNode.addChildNode(node)
    }

    private static func ground(scene: SCNScene, width: CGFloat, length: CGFloat,
                               image: UIImage, repeatX: Float, repeatY: Float) {
        let plane = SCNPlane(width: width, height: length)
        plane.materials = [Art.texturedMaterial(image: image, repeatX: repeatX, repeatY: repeatY)]
        let node = SCNNode(geometry: plane)
        node.eulerAngles.x = -Float.pi / 2
        node.name = "ground"
        scene.rootNode.addChildNode(node)
    }

    @discardableResult
    private static func box(scene: SCNScene, data: inout MapData,
                            pos: SCNVector3, size: SCNVector3, color: UIColor,
                            roughness: CGFloat = 0.85, yaw: Float = 0,
                            collide: Bool = true, blocksSight: Bool = true,
                            metalness: CGFloat = 0, mat: SCNMaterial? = nil) -> SCNNode {
        let node = SCNNode(geometry: SCNBox(width: CGFloat(size.x), height: CGFloat(size.y),
                                            length: CGFloat(size.z), chamferRadius: 0.03))
        node.position = pos
        node.eulerAngles.y = yaw
        node.geometry?.materials = [mat ?? Art.material(color, roughness: roughness, metalness: metalness)]
        node.name = "prop"
        scene.rootNode.addChildNode(node)
        if collide {
            data.props.append(Prop(position: SCNVector3(pos.x, 0, pos.z),
                                   radius: max(size.x, size.z) * 0.42,
                                   height: pos.y + size.y / 2,
                                   blocksSight: blocksSight))
        }
        return node
    }

    @discardableResult
    private static func cylinder(scene: SCNScene, data: inout MapData,
                                 pos: SCNVector3, radius: Float, height: Float, color: UIColor,
                                 roughness: CGFloat = 0.8, collide: Bool = true,
                                 blocksSight: Bool = true, metalness: CGFloat = 0,
                                 mat: SCNMaterial? = nil) -> SCNNode {
        let node = SCNNode(geometry: SCNCylinder(radius: CGFloat(radius), height: CGFloat(height)))
        node.position = pos
        node.geometry?.materials = [mat ?? Art.material(color, roughness: roughness, metalness: metalness)]
        node.name = "prop"
        scene.rootNode.addChildNode(node)
        if collide {
            data.props.append(Prop(position: SCNVector3(pos.x, 0, pos.z), radius: radius,
                                   height: pos.y + height / 2, blocksSight: blocksSight))
        }
        return node
    }

    private static func sphere(scene: SCNScene, pos: SCNVector3, radius: Float,
                               color: UIColor, scale: SCNVector3 = SCNVector3(1, 1, 1),
                               roughness: CGFloat = 0.9, mat: SCNMaterial? = nil) -> SCNNode {
        let node = SCNNode(geometry: SCNSphere(radius: CGFloat(radius)))
        node.position = pos
        node.scale = scale
        node.geometry?.materials = [mat ?? Art.material(color, roughness: roughness)]
        node.name = "prop"
        scene.rootNode.addChildNode(node)
        return node
    }

    private static func addBreadcrumbVisuals(scene: SCNScene, data: MapData, rng: inout SeededRNG) {
        let crumbMat = Art.material(UIColor(red: 0.85, green: 0.68, blue: 0.42, alpha: 1), roughness: 1)
        for point in data.breadcrumbs {
            for _ in 0..<14 {
                let crumb = SCNNode(geometry: SCNSphere(radius: CGFloat(rng.range(0.03, 0.07))))
                crumb.scale = SCNVector3(1, 0.55, 1)
                crumb.position = SCNVector3(point.x + rng.range(-1.1, 1.1), 0.03,
                                            point.z + rng.range(-1.1, 1.1))
                crumb.geometry?.materials = [crumbMat]
                crumb.name = "crumb"
                scene.rootNode.addChildNode(crumb)
            }
        }
    }


    /// Drifting cloud billboards + a soft sun glow disc.
    private static func skyDecor(scene: SCNScene, rng: inout SeededRNG,
                                 sunPos: SCNVector3, sunColor: UIColor, cloudAlpha: CGFloat) {
        let sun = SCNNode(geometry: SCNSphere(radius: 4.2))
        sun.position = sunPos
        let sm = SCNMaterial()
        sm.diffuse.contents = sunColor
        sm.emission.contents = sunColor
        sm.lightingModel = .constant
        sun.geometry?.materials = [sm]
        sun.castsShadow = false
        scene.rootNode.addChildNode(sun)
        for i in 0..<9 {
            let w = CGFloat(rng.range(26, 48))
            let plane = SCNPlane(width: w, height: w * 0.42)
            let m = SCNMaterial()
            m.diffuse.contents = Art.cloudImage(seed: UInt64(100 + i * 7))
            m.diffuse.contents = (m.diffuse.contents as? UIImage)
            m.transparency = cloudAlpha
            m.lightingModel = .constant
            m.isDoubleSided = true
            m.writesToDepthBuffer = false
            plane.materials = [m]
            let node = SCNNode(geometry: plane)
            let angle = rng.range(0, Float.pi * 2)
            let dist = rng.range(78, 105)
            node.position = SCNVector3(sinf(angle) * dist, rng.range(24, 42), cosf(angle) * dist)
            node.constraints = [SCNBillboardConstraint()]
            node.castsShadow = false
            let drift = SCNAction.moveBy(x: CGFloat(rng.range(4, 9)), y: 0, z: 0,
                                         duration: TimeInterval(rng.range(26, 44)))
            drift.timingMode = .easeInEaseOut
            node.runAction(SCNAction.repeatForever(SCNAction.sequence([drift, drift.reversed()])))
            scene.rootNode.addChildNode(node)
        }
    }

    private static func emissiveSphere(scene: SCNScene, pos: SCNVector3, radius: Float,
                                       color: UIColor) {
        let node = SCNNode(geometry: SCNSphere(radius: CGFloat(radius)))
        node.position = pos
        let m = SCNMaterial()
        m.diffuse.contents = color
        m.emission.contents = color
        m.lightingModel = .constant
        node.geometry?.materials = [m]
        node.castsShadow = false
        scene.rootNode.addChildNode(node)
    }

    // MARK: - Rooftop at sunset

    private static func buildRooftop(scene: SCNScene, data: inout MapData, rng: inout SeededRNG) {
        data.halfWidth = 21; data.halfDepth = 15
        Art.applySky(scene)
        scene.fogColor = UIColor(red: 0.72, green: 0.85, blue: 0.96, alpha: 1)
        scene.fogStartDistance = 45
        scene.fogEndDistance = 110
        addLights(scene: scene,
                  sunColor: UIColor(red: 1, green: 0.94, blue: 0.82, alpha: 1), sunIntensity: 1250,
                  ambientColor: UIColor(red: 0.62, green: 0.76, blue: 0.95, alpha: 1), ambientIntensity: 560,
                  sunEuler: SCNVector3(-0.95, 0.65, 0))

        skyDecor(scene: scene, rng: &rng, sunPos: SCNVector3(-52, 46, -70),
                 sunColor: UIColor(red: 1, green: 0.95, blue: 0.78, alpha: 1), cloudAlpha: 0.92)
        groundTex(scene: scene, width: 90, length: 70, name: "tex-concrete", repeatX: 9, repeatY: 7)

        // Parapet walls (arena boundary).
        let parapet = UIColor(red: 0.66, green: 0.62, blue: 0.58, alpha: 1)
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.55, -15.6), size: SCNVector3(44, 1.1, 0.7), color: parapet, collide: false, mat: Art.texMaterial("tex-concrete", repeatX: 8, repeatY: 1, roughness: 0.92))
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.55, 15.6), size: SCNVector3(44, 1.1, 0.7), color: parapet, collide: false, mat: Art.texMaterial("tex-concrete", repeatX: 8, repeatY: 1, roughness: 0.92))
        box(scene: scene, data: &data, pos: SCNVector3(-21.6, 0.55, 0), size: SCNVector3(0.7, 1.1, 32), color: parapet, collide: false, mat: Art.texMaterial("tex-concrete", repeatX: 8, repeatY: 1, roughness: 0.92))
        box(scene: scene, data: &data, pos: SCNVector3(21.6, 0.55, 0), size: SCNVector3(0.7, 1.1, 32), color: parapet, collide: false, mat: Art.texMaterial("tex-concrete", repeatX: 8, repeatY: 1, roughness: 0.92))

        // Distant city skyline silhouettes.
        let cityMat = UIColor(red: 0.45, green: 0.58, blue: 0.72, alpha: 1)
        for i in 0..<26 {
            let angle = Float(i) / 26 * Float.pi * 2
            let dist = rng.range(52, 78)
            let h = rng.range(7, 24)
            let b = SCNNode(geometry: SCNBox(width: CGFloat(rng.range(5, 10)), height: CGFloat(h),
                                             length: CGFloat(rng.range(5, 10)), chamferRadius: 0))
            b.position = SCNVector3(sinf(angle) * dist, h / 2 - 3, cosf(angle) * dist)
            let facade = Art.texMaterial("tex-facade", repeatX: 1,
                                         repeatY: max(1, h / 7), roughness: 0.35,
                                         metalness: 0.25,
                                         tint: i % 3 == 0 ? UIColor(red: 0.95, green: 0.88, blue: 0.78, alpha: 1) : .white)
            b.geometry?.materials = [facade]
            scene.rootNode.addChildNode(b)
        }

        // AC units with fan grilles.
        let acColor = UIColor(red: 0.82, green: 0.83, blue: 0.84, alpha: 1)
        let acSpots: [SCNVector3] = [SCNVector3(-13, 0, -8), SCNVector3(11, 0, -9),
                                     SCNVector3(-6, 0, 7), SCNVector3(15, 0, 6), SCNVector3(2, 0, -3)]
        for spot in acSpots {
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.75, spot.z),
                size: SCNVector3(2.4, 1.5, 1.8), color: acColor, roughness: 0.45, metalness: 0.55,
                mat: Art.texMaterial("tex-metal", roughness: 0.42, metalness: 0.55))
            let fan = SCNNode(geometry: SCNCylinder(radius: 0.62, height: 0.08))
            fan.position = SCNVector3(spot.x, 1.54, spot.z)
            fan.geometry?.materials = [Art.material(UIColor(white: 0.22, alpha: 1), roughness: 0.6, metalness: 0.4)]
            scene.rootNode.addChildNode(fan)
            for ringR in [Float(0.2), Float(0.4), Float(0.58)] {
                let grille = SCNNode(geometry: SCNTorus(ringRadius: CGFloat(ringR), pipeRadius: 0.016))
                grille.position = SCNVector3(spot.x, 1.6, spot.z)
                grille.eulerAngles.x = Float.pi / 2
                grille.geometry?.materials = [Art.material(UIColor(white: 0.32, alpha: 1),
                                                           roughness: 0.5, metalness: 0.5)]
                scene.rootNode.addChildNode(grille)
            }
        }

        // Water tank on legs.
        let tankPos = SCNVector3(-16, 0, 9)
        for dx in [Float(-1.1), Float(1.1)] {
            for dz in [Float(-1.1), Float(1.1)] {
                cylinder(scene: scene, data: &data, pos: SCNVector3(tankPos.x + dx, 1.1, tankPos.z + dz),
                         radius: 0.09, height: 2.2, color: UIColor(white: 0.3, alpha: 1), collide: false)
            }
        }
        cylinder(scene: scene, data: &data, pos: SCNVector3(tankPos.x, 3.4, tankPos.z),
                 radius: 1.7, height: 2.4, color: UIColor(red: 0.58, green: 0.4, blue: 0.24, alpha: 1),
                 roughness: 0.85, metalness: 0,
                 mat: Art.texMaterial("tex-wood", repeatX: 4, repeatY: 1, roughness: 0.85))
        let tankRoof = SCNNode(geometry: SCNCone(topRadius: 0.1, bottomRadius: 1.85, height: 0.8))
        tankRoof.position = SCNVector3(tankPos.x, 5.0, tankPos.z)
        tankRoof.geometry?.materials = [Art.material(UIColor(red: 0.45, green: 0.42, blue: 0.44, alpha: 1), roughness: 0.5, metalness: 0.4)]
        scene.rootNode.addChildNode(tankRoof)
        data.props.append(Prop(position: tankPos, radius: 1.7, height: 4.6, blocksSight: true))

        // Crates and barrels.
        let crate = UIColor(red: 0.55, green: 0.4, blue: 0.24, alpha: 1)
        let crateSpots: [SCNVector3] = [SCNVector3(6, 0, 10), SCNVector3(-10, 0, 1),
                                        SCNVector3(17, 0, -3), SCNVector3(-3, 0, -11), SCNVector3(9, 0, 2)]
        for spot in crateSpots {
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.55, spot.z),
                size: SCNVector3(1.4, 1.1, 1.4), color: crate, yaw: rng.range(0, 1.2), mat: Art.texMaterial("tex-wood", roughness: 0.85))
            if rng.chance(0.7) {
                box(scene: scene, data: &data, pos: SCNVector3(spot.x + 0.15, 1.5, spot.z - 0.1),
                    size: SCNVector3(1.0, 0.8, 1.0), color: crate, yaw: rng.range(0, 1.2), collide: false, mat: Art.texMaterial("tex-wood", roughness: 0.85))
            }
        }
        for spot in [SCNVector3(-18, 0, -4), SCNVector3(13, 0, 11), SCNVector3(-8, 0, -12)] {
            cylinder(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.55, spot.z),
                     radius: 0.42, height: 1.1, color: UIColor(red: 0.25, green: 0.4, blue: 0.55, alpha: 1),
                     roughness: 0.5, metalness: 0.3)
        }

        // Antennas / dishes.
        for spot in [SCNVector3(19, 0, 12), SCNVector3(-19, 0, -12)] {
            cylinder(scene: scene, data: &data, pos: SCNVector3(spot.x, 2.2, spot.z),
                     radius: 0.06, height: 4.4, color: UIColor(white: 0.35, alpha: 1), blocksSight: false)
            for i in 0..<3 {
                let bar = SCNNode(geometry: SCNBox(width: CGFloat(1.6 - Double(i) * 0.35), height: 0.04,
                                                   length: 0.04, chamferRadius: 0))
                bar.position = SCNVector3(spot.x, 3.4 + Float(i) * 0.45, spot.z)
                bar.geometry?.materials = [Art.material(UIColor(white: 0.35, alpha: 1))]
                scene.rootNode.addChildNode(bar)
            }
        }
        // Stairwell hut.
        box(scene: scene, data: &data, pos: SCNVector3(0, 1.4, 12.5), size: SCNVector3(4.2, 2.8, 3),
            color: UIColor(red: 0.6, green: 0.5, blue: 0.44, alpha: 1))
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.95, 10.95), size: SCNVector3(1.0, 1.9, 0.12),
            color: UIColor(red: 0.2, green: 0.16, blue: 0.14, alpha: 1), collide: false)


        // Pipes, vent stacks, puddles, painted marking, string lights.
        let pipeMat = UIColor(red: 0.45, green: 0.47, blue: 0.5, alpha: 1)
        for (x, z, len, yaw) in [(Float(-8), Float(-13.8), Float(16), Float(0)),
                                 (Float(12), Float(13.8), Float(14), Float(0)),
                                 (Float(-20.2), Float(0), Float(20), Float(1.5708))] {
            let pipe = cylinder(scene: scene, data: &data, pos: SCNVector3(x, 0.32, z),
                                radius: 0.17, height: len, color: pipeMat,
                                roughness: 0.4, collide: false, blocksSight: false, metalness: 0.6)
            pipe.eulerAngles.z = Float.pi / 2
            pipe.eulerAngles.y = yaw
        }
        for spot in [SCNVector3(-11, 0, -2), SCNVector3(8, 0, 7), SCNVector3(18, 0, -9)] {
            cylinder(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.65, spot.z),
                     radius: 0.34, height: 1.3, color: pipeMat, roughness: 0.45, metalness: 0.55)
            let cap = SCNNode(geometry: SCNCone(topRadius: 0.06, bottomRadius: 0.5, height: 0.4))
            cap.position = SCNVector3(spot.x, 1.5, spot.z)
            cap.geometry?.materials = [Art.material(UIColor(red: 0.5, green: 0.32, blue: 0.26, alpha: 1),
                                                   roughness: 0.6, metalness: 0.3)]
            scene.rootNode.addChildNode(cap)
        }
        for spot in [SCNVector3(-4, 0, -9), SCNVector3(12, 0, 3), SCNVector3(-16, 0, 12)] {
            let puddle = SCNNode(geometry: SCNCylinder(radius: 1.15, height: 0.025))
            puddle.position = SCNVector3(spot.x, 0.015, spot.z)
            puddle.scale = SCNVector3(1.35, 1, 0.8)
            puddle.geometry?.materials = [Art.material(UIColor(red: 0.55, green: 0.42, blue: 0.5, alpha: 1),
                                                       roughness: 0.03, metalness: 0.9)]
            puddle.castsShadow = false
            scene.rootNode.addChildNode(puddle)
        }
        let ring = SCNNode(geometry: SCNTorus(ringRadius: 2.3, pipeRadius: 0.07))
        ring.position = SCNVector3(5, 0.03, -8)
        ring.eulerAngles.x = Float.pi / 2
        ring.scale = SCNVector3(1, 1, 0.25)
        ring.geometry?.materials = [Art.material(UIColor(red: 0.92, green: 0.75, blue: 0.25, alpha: 1),
                                                 roughness: 0.8)]
        ring.castsShadow = false
        scene.rootNode.addChildNode(ring)
        for i in 0...12 {
            let t = Float(i) / 12
            emissiveSphere(scene: scene,
                           pos: SCNVector3(-19 + t * 38, 2.5 - sinf(t * Float.pi) * 0.55, 14.6),
                           radius: 0.09, color: UIColor(red: 1, green: 0.72, blue: 0.35, alpha: 1))
        }

        // Traffic cones + sagging cables + a farther skyline layer (reference density).
        for spot in [SCNVector3(-7, 0, -13), SCNVector3(16, 0, 10), SCNVector3(3, 0, 6)] {
            let cone = SCNNode(geometry: SCNCone(topRadius: 0.05, bottomRadius: 0.3, height: 0.75))
            cone.position = SCNVector3(spot.x, 0.38, spot.z)
            cone.geometry?.materials = [Art.material(UIColor(red: 0.95, green: 0.45, blue: 0.12, alpha: 1), roughness: 0.6)]
            scene.rootNode.addChildNode(cone)
            let band = SCNNode(geometry: SCNCylinder(radius: 0.19, height: 0.14))
            band.position = SCNVector3(spot.x, 0.42, spot.z)
            band.geometry?.materials = [Art.material(.white, roughness: 0.5)]
            scene.rootNode.addChildNode(band)
        }
        for i in 0..<14 {
            let angle = Float(i) / 14 * Float.pi * 2 + 0.2
            let dist = rng.range(88, 112)
            let h = rng.range(14, 34)
            let b = SCNNode(geometry: SCNBox(width: CGFloat(rng.range(7, 13)), height: CGFloat(h),
                                             length: 7, chamferRadius: 0))
            b.position = SCNVector3(sinf(angle) * dist, h / 2 - 4, cosf(angle) * dist)
            b.geometry?.materials = [Art.texMaterial("tex-facade", repeatY: max(1, h / 8),
                                                     roughness: 0.4, metalness: 0.2,
                                                     tint: UIColor(red: 0.82, green: 0.88, blue: 0.96, alpha: 1))]
            b.castsShadow = false
            scene.rootNode.addChildNode(b)
        }

        data.breadcrumbs = [SCNVector3(-5, 0, -6), SCNVector3(7, 0, -6), SCNVector3(0, 0, 3),
                            SCNVector3(-14, 0, 4), SCNVector3(14, 0, 0), SCNVector3(4, 0, 11),
                            SCNVector3(-9, 0, -12), SCNVector3(18, 0, 9)]
    }

    // MARK: - Garden

    private static func buildGarden(scene: SCNScene, data: inout MapData, rng: inout SeededRNG) {
        data.halfWidth = 21; data.halfDepth = 15
        Art.applySky(scene)
        scene.fogColor = UIColor(red: 0.75, green: 0.88, blue: 0.95, alpha: 1)
        scene.fogStartDistance = 55
        scene.fogEndDistance = 130
        addLights(scene: scene,
                  sunColor: UIColor(red: 1, green: 0.95, blue: 0.85, alpha: 1), sunIntensity: 1200,
                  ambientColor: UIColor(red: 0.6, green: 0.75, blue: 0.9, alpha: 1), ambientIntensity: 480,
                  sunEuler: SCNVector3(-1.0, 0.45, 0))

        skyDecor(scene: scene, rng: &rng, sunPos: SCNVector3(52, 44, -68),
                 sunColor: UIColor(red: 1, green: 0.95, blue: 0.78, alpha: 1), cloudAlpha: 0.9)
        groundTex(scene: scene, width: 100, length: 80, name: "tex-grass", repeatX: 16, repeatY: 13)

        // Crossing paths.
        let pathMat = Art.texturedMaterial(
            image: Art.groundImage(base: UIColor(red: 0.78, green: 0.7, blue: 0.55, alpha: 1),
                                   speckA: UIColor(red: 0.86, green: 0.78, blue: 0.64, alpha: 1),
                                   speckB: UIColor(red: 0.66, green: 0.58, blue: 0.45, alpha: 1),
                                   seed: 31), repeatX: 12, repeatY: 2)
        for (w, l, x, z) in [(CGFloat(46), CGFloat(3.4), Float(0), Float(0)),
                             (CGFloat(3.4), CGFloat(34), Float(0), Float(0))] {
            let path = SCNNode(geometry: SCNPlane(width: w, height: l))
            path.eulerAngles.x = -Float.pi / 2
            path.position = SCNVector3(x, 0.02, z)
            path.geometry?.materials = [pathMat]
            path.name = "ground"
            scene.rootNode.addChildNode(path)
        }

        // Hedge boundary.
        let hedge = UIColor(red: 0.14, green: 0.38, blue: 0.16, alpha: 1)
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.7, -15.8), size: SCNVector3(45, 1.4, 1.2), color: hedge, collide: false, mat: Art.texMaterial("tex-foliage", repeatX: 10, repeatY: 1, roughness: 1))
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.7, 15.8), size: SCNVector3(45, 1.4, 1.2), color: hedge, collide: false, mat: Art.texMaterial("tex-foliage", repeatX: 10, repeatY: 1, roughness: 1))
        box(scene: scene, data: &data, pos: SCNVector3(-21.8, 0.7, 0), size: SCNVector3(1.2, 1.4, 33), color: hedge, collide: false, mat: Art.texMaterial("tex-foliage", repeatX: 10, repeatY: 1, roughness: 1))
        box(scene: scene, data: &data, pos: SCNVector3(21.8, 0.7, 0), size: SCNVector3(1.2, 1.4, 33), color: hedge, collide: false, mat: Art.texMaterial("tex-foliage", repeatX: 10, repeatY: 1, roughness: 1))

        // Fountain at the centre.
        let stone = UIColor(red: 0.72, green: 0.72, blue: 0.7, alpha: 1)
        cylinder(scene: scene, data: &data, pos: SCNVector3(0, 0.35, 0), radius: 2.6, height: 0.7, color: stone)
        let water = SCNNode(geometry: SCNCylinder(radius: 2.35, height: 0.1))
        water.position = SCNVector3(0, 0.62, 0)
        let waterMat = Art.material(UIColor(red: 0.2, green: 0.55, blue: 0.85, alpha: 0.85),
                                    roughness: 0.1, metalness: 0.1)
        waterMat.transparency = 0.85
        water.geometry?.materials = [waterMat]
        scene.rootNode.addChildNode(water)
        cylinder(scene: scene, data: &data, pos: SCNVector3(0, 1.1, 0), radius: 0.28, height: 1.5,
                 color: stone, collide: false)
        cylinder(scene: scene, data: &data, pos: SCNVector3(0, 1.95, 0), radius: 0.95, height: 0.22,
                 color: stone, collide: false)
        let spray = SCNParticleSystem()
        spray.particleImage = Art.particleImage(color: UIColor(red: 0.75, green: 0.9, blue: 1, alpha: 0.8),
                                                elongated: false)
        spray.birthRate = 160
        spray.particleLifeSpan = 0.9
        spray.particleVelocity = 2.6
        spray.emittingDirection = SCNVector3(0, 1, 0)
        spray.spreadingAngle = 28
        spray.acceleration = SCNVector3(0, -5.5, 0)
        spray.particleSize = 0.07
        spray.isAffectedByGravity = false
        spray.blendMode = .alpha
        let sprayNode = SCNNode()
        sprayNode.position = SCNVector3(0, 2.1, 0)
        sprayNode.addParticleSystem(spray)
        scene.rootNode.addChildNode(sprayNode)

        // Trees.
        let trunk = UIColor(red: 0.36, green: 0.24, blue: 0.14, alpha: 1)
        let leafA = UIColor(red: 0.18, green: 0.48, blue: 0.2, alpha: 1)
        let leafB = UIColor(red: 0.28, green: 0.6, blue: 0.24, alpha: 1)
        let treeSpots: [SCNVector3] = [SCNVector3(-14, 0, -9), SCNVector3(13, 0, -10),
                                       SCNVector3(-16, 0, 8), SCNVector3(16, 0, 9),
                                       SCNVector3(-7, 0, 11), SCNVector3(8, 0, -12),
                                       SCNVector3(-18, 0, -2), SCNVector3(19, 0, -3)]
        for spot in treeSpots {
            cylinder(scene: scene, data: &data, pos: SCNVector3(spot.x, 1.4, spot.z),
                     radius: 0.32, height: 2.8, color: trunk)
            let canopyY = rng.range(3.6, 4.4)
            sphere(scene: scene, pos: SCNVector3(spot.x, canopyY, spot.z),
                   radius: rng.range(1.7, 2.2), color: leafA, scale: SCNVector3(1, 0.85, 1), mat: Art.texMaterial("tex-foliage", repeatX: 3, repeatY: 2, roughness: 1))
            sphere(scene: scene, pos: SCNVector3(spot.x + rng.range(-1, 1), canopyY + 0.9, spot.z + rng.range(-1, 1)),
                   radius: rng.range(1.1, 1.5), color: leafB, scale: SCNVector3(1, 0.85, 1))
            sphere(scene: scene, pos: SCNVector3(spot.x + rng.range(-1.4, 1.4), canopyY - 0.5, spot.z + rng.range(-1.4, 1.4)),
                   radius: rng.range(0.9, 1.3), color: leafB, scale: SCNVector3(1, 0.8, 1))
        }

        // Bushes (hide spots).
        for spot in [SCNVector3(-10, 0, -4), SCNVector3(10, 0, 5), SCNVector3(-4, 0, 8),
                     SCNVector3(5, 0, -8), SCNVector3(-12, 0, 12), SCNVector3(14, 0, -6)] {
            sphere(scene: scene, pos: SCNVector3(spot.x, 0.55, spot.z), radius: 0.95,
                   color: leafA, scale: SCNVector3(1.25, 0.7, 1.1), mat: Art.texMaterial("tex-foliage", repeatX: 2, repeatY: 1, roughness: 1))
            data.props.append(Prop(position: spot, radius: 1.05, height: 1.1, blocksSight: true))
        }

        // Benches.
        let benchWood = UIColor(red: 0.5, green: 0.33, blue: 0.18, alpha: 1)
        for (spot, yaw) in [(SCNVector3(-5.5, 0, 3.4), Float(0.2)), (SCNVector3(5.5, 0, -3.4), Float(-2.9)),
                            (SCNVector3(-3.4, 0, -6), Float(1.6)), (SCNVector3(3.4, 0, 6.5), Float(-1.5))] {
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.45, spot.z),
                size: SCNVector3(2.2, 0.12, 0.6), color: benchWood, yaw: yaw, mat: Art.texMaterial("tex-wood", roughness: 0.8))
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.85, spot.z),
                size: SCNVector3(2.2, 0.5, 0.1), color: benchWood, yaw: yaw, collide: false)
        }

        // Lamps.
        for spot in [SCNVector3(-9, 0, 2.6), SCNVector3(9, 0, -2.6),
                     SCNVector3(2.6, 0, 10), SCNVector3(-2.6, 0, -10)] {
            cylinder(scene: scene, data: &data, pos: SCNVector3(spot.x, 1.6, spot.z),
                     radius: 0.07, height: 3.2, color: UIColor(white: 0.18, alpha: 1), blocksSight: false)
            let bulb = sphere(scene: scene, pos: SCNVector3(spot.x, 3.35, spot.z), radius: 0.22,
                              color: UIColor(red: 1, green: 0.92, blue: 0.7, alpha: 1))
            let bm = SCNMaterial()
            bm.diffuse.contents = UIColor(red: 1, green: 0.92, blue: 0.7, alpha: 1)
            bm.emission.contents = UIColor(red: 0.7, green: 0.6, blue: 0.35, alpha: 1)
            bulb.geometry?.materials = [bm]
        }

        // Flower beds.
        let flowerColors = [UIColor(red: 0.9, green: 0.3, blue: 0.4, alpha: 1),
                            UIColor(red: 0.95, green: 0.8, blue: 0.25, alpha: 1),
                            UIColor(red: 0.65, green: 0.4, blue: 0.9, alpha: 1)]
        for bed in [SCNVector3(-11, 0, 6), SCNVector3(11, 0, -7), SCNVector3(-6, 0, -11)] {
            box(scene: scene, data: &data, pos: SCNVector3(bed.x, 0.18, bed.z),
                size: SCNVector3(3.4, 0.36, 1.6), color: UIColor(red: 0.3, green: 0.2, blue: 0.12, alpha: 1),
                blocksSight: false)
            for _ in 0..<26 {
                let f = sphere(scene: scene,
                               pos: SCNVector3(bed.x + rng.range(-1.5, 1.5), 0.5, bed.z + rng.range(-0.65, 0.65)),
                               radius: 0.09, color: flowerColors[rng.intRange(0, 2)])
                f.castsShadow = false
            }
        }


        // Rounded hedge tops, path edging stones, extra shrubs, birdbath.
        for i in 0..<15 {
            let x = -20 + Float(i) * 2.85
            sphere(scene: scene, pos: SCNVector3(x, 1.45, -15.8), radius: 0.85,
                   color: hedge, scale: SCNVector3(1.5, 0.62, 0.8))
            sphere(scene: scene, pos: SCNVector3(x + 1.4, 1.45, 15.8), radius: 0.85,
                   color: hedge, scale: SCNVector3(1.5, 0.62, 0.8))
        }
        for i in 0..<18 {
            let x = -20.5 + Float(i) * 2.4
            sphere(scene: scene, pos: SCNVector3(x, 0.14, 1.95), radius: 0.24,
                   color: stone, scale: SCNVector3(1.2, 0.55, 0.9))
            sphere(scene: scene, pos: SCNVector3(x, 0.14, -1.95), radius: 0.24,
                   color: stone, scale: SCNVector3(1.2, 0.55, 0.9))
        }
        for spot in [SCNVector3(-15, 0, 3), SCNVector3(15, 0, -11), SCNVector3(6, 0, 12)] {
            sphere(scene: scene, pos: SCNVector3(spot.x, 0.6, spot.z), radius: 1.0,
                   color: leafB, scale: SCNVector3(1.3, 0.72, 1.1))
            data.props.append(Prop(position: spot, radius: 1.1, height: 1.15, blocksSight: true))
        }
        cylinder(scene: scene, data: &data, pos: SCNVector3(-8.5, 0.5, -7.5),
                 radius: 0.16, height: 1.0, color: stone)
        cylinder(scene: scene, data: &data, pos: SCNVector3(-8.5, 1.05, -7.5),
                 radius: 0.62, height: 0.16, color: stone, collide: false)

        data.breadcrumbs = [SCNVector3(-4.5, 0, 0), SCNVector3(4.5, 0, 0), SCNVector3(0, 0, 5),
                            SCNVector3(0, 0, -5), SCNVector3(-12, 0, 2), SCNVector3(12, 0, -2),
                            SCNVector3(-8, 0, -8), SCNVector3(8, 0, 9)]
    }

    // MARK: - Train station

    private static func buildStation(scene: SCNScene, data: inout MapData, rng: inout SeededRNG, language: GameLanguage) {
        data.halfWidth = 21; data.halfDepth = 14
        scene.background.contents = Art.skyImage(
            top: UIColor(red: 0.1, green: 0.13, blue: 0.26, alpha: 1),
            middle: UIColor(red: 0.32, green: 0.36, blue: 0.52, alpha: 1),
            bottom: UIColor(red: 0.72, green: 0.6, blue: 0.5, alpha: 1))
        scene.fogColor = UIColor(red: 0.45, green: 0.46, blue: 0.58, alpha: 1)
        scene.fogStartDistance = 42
        scene.fogEndDistance = 105
        addLights(scene: scene,
                  sunColor: UIColor(red: 1, green: 0.82, blue: 0.62, alpha: 1), sunIntensity: 1050,
                  ambientColor: UIColor(red: 0.42, green: 0.46, blue: 0.62, alpha: 1), ambientIntensity: 460,
                  sunEuler: SCNVector3(-0.9, -0.6, 0))

        skyDecor(scene: scene, rng: &rng, sunPos: SCNVector3(-58, 20, -66),
                 sunColor: UIColor(red: 1, green: 0.7, blue: 0.45, alpha: 1), cloudAlpha: 0.55)
        groundTex(scene: scene, width: 100, length: 76, name: "tex-concrete", repeatX: 14, repeatY: 11,
                  tint: UIColor(red: 0.62, green: 0.64, blue: 0.72, alpha: 1))

        // Platform edge + yellow safety line + tracks beyond.
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.35, -16.5), size: SCNVector3(48, 0.7, 5),
            color: UIColor(red: 0.24, green: 0.23, blue: 0.25, alpha: 1), collide: false)
        box(scene: scene, data: &data, pos: SCNVector3(0, 0.03, -13.4), size: SCNVector3(44, 0.05, 0.45),
            color: UIColor(red: 0.95, green: 0.78, blue: 0.2, alpha: 1), collide: false, blocksSight: false)
        for railZ in [Float(-15.6), Float(-17.4)] {
            box(scene: scene, data: &data, pos: SCNVector3(0, 0.78, railZ), size: SCNVector3(48, 0.12, 0.12),
                color: UIColor(red: 0.65, green: 0.67, blue: 0.7, alpha: 1),
                roughness: 0.3, collide: false, blocksSight: false, metalness: 0.8)
        }
        var tieX: Float = -23
        while tieX < 24 {
            box(scene: scene, data: &data, pos: SCNVector3(tieX, 0.72, -16.5), size: SCNVector3(0.35, 0.08, 2.6),
                color: UIColor(red: 0.3, green: 0.22, blue: 0.15, alpha: 1), collide: false, blocksSight: false)
            tieX += 1.4
        }

        // The train (long cover wall along the back).
        let trainBody = UIColor(red: 0.16, green: 0.34, blue: 0.52, alpha: 1)
        let trainStripe = UIColor(red: 0.92, green: 0.55, blue: 0.18, alpha: 1)
        for car in 0..<3 {
            let cx = Float(car - 1) * 14.5
            box(scene: scene, data: &data, pos: SCNVector3(cx, 2.1, -19.6), size: SCNVector3(13.6, 3.2, 3),
                color: trainBody, roughness: 0.3, collide: false, metalness: 0.5,
                mat: Art.texMaterial("tex-train", roughness: 0.3, metalness: 0.45))
            box(scene: scene, data: &data, pos: SCNVector3(cx, 1.15, -18.05), size: SCNVector3(13.6, 0.45, 0.1),
                color: trainStripe, collide: false, blocksSight: false)
            // Lit windows.
            for w in 0..<7 {
                let win = box(scene: scene, data: &data,
                              pos: SCNVector3(cx - 5.4 + Float(w) * 1.8, 2.75, -18.05),
                              size: SCNVector3(1.25, 0.95, 0.08),
                              color: UIColor(red: 1, green: 0.85, blue: 0.55, alpha: 1),
                              collide: false, blocksSight: false)
                let wm = SCNMaterial()
                wm.diffuse.contents = UIColor(red: 1, green: 0.85, blue: 0.55, alpha: 1)
                wm.emission.contents = UIColor(red: 0.75, green: 0.55, blue: 0.25, alpha: 1)
                win.geometry?.materials = [wm]
            }
            // Roof.
            box(scene: scene, data: &data, pos: SCNVector3(cx, 3.85, -19.6), size: SCNVector3(13.2, 0.35, 2.7),
                color: UIColor(white: 0.55, alpha: 1), roughness: 0.5, collide: false, metalness: 0.4)
        }

        // Station wall behind the platform.
        box(scene: scene, data: &data, pos: SCNVector3(0, 3.2, 15.4), size: SCNVector3(46, 6.4, 0.8),
            color: UIColor(red: 0.55, green: 0.44, blue: 0.38, alpha: 1), collide: false,
            mat: Art.texMaterial("tex-brick", repeatX: 10, repeatY: 2, roughness: 0.9))
        for i in 0..<6 {
            box(scene: scene, data: &data, pos: SCNVector3(-17.5 + Float(i) * 7, 3.6, 14.95),
                size: SCNVector3(3.4, 3.6, 0.1), color: UIColor(red: 0.35, green: 0.5, blue: 0.65, alpha: 1),
                roughness: 0.2, collide: false, blocksSight: false, metalness: 0.3)
        }
        // Side fences.
        box(scene: scene, data: &data, pos: SCNVector3(-21.8, 0.9, 0), size: SCNVector3(0.4, 1.8, 30),
            color: UIColor(white: 0.3, alpha: 1), collide: false)
        box(scene: scene, data: &data, pos: SCNVector3(21.8, 0.9, 0), size: SCNVector3(0.4, 1.8, 30),
            color: UIColor(white: 0.3, alpha: 1), collide: false)

        // Columns with canopy beams.
        let columnColor = UIColor(red: 0.3, green: 0.36, blue: 0.42, alpha: 1)
        for cx in [Float(-16), Float(-8), Float(0), Float(8), Float(16)] {
            cylinder(scene: scene, data: &data, pos: SCNVector3(cx, 2.6, 4),
                     radius: 0.34, height: 5.2, color: columnColor, roughness: 0.45, metalness: 0.5)
            box(scene: scene, data: &data, pos: SCNVector3(cx, 5.35, -2), size: SCNVector3(0.35, 0.35, 13),
                color: columnColor, collide: false, blocksSight: false, metalness: 0.5)
        }
        box(scene: scene, data: &data, pos: SCNVector3(0, 5.6, -2), size: SCNVector3(44, 0.18, 13.5),
            color: UIColor(red: 0.36, green: 0.3, blue: 0.3, alpha: 0.92), collide: false, blocksSight: false)

        // Benches, suitcases, crates.
        let benchWood = UIColor(red: 0.45, green: 0.3, blue: 0.17, alpha: 1)
        for spot in [SCNVector3(-12, 0, 9), SCNVector3(4, 0, 9), SCNVector3(14, 0, -6), SCNVector3(-6, 0, -6)] {
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.45, spot.z),
                size: SCNVector3(2.6, 0.12, 0.65), color: benchWood, mat: Art.texMaterial("tex-wood", roughness: 0.8))
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.9, spot.z + 0.3),
                size: SCNVector3(2.6, 0.55, 0.1), color: benchWood, collide: false)
        }
        let caseColors = [UIColor(red: 0.7, green: 0.25, blue: 0.22, alpha: 1),
                          UIColor(red: 0.2, green: 0.45, blue: 0.6, alpha: 1),
                          UIColor(red: 0.85, green: 0.65, blue: 0.2, alpha: 1),
                          UIColor(red: 0.35, green: 0.55, blue: 0.35, alpha: 1)]
        for (i, spot) in [SCNVector3(-10, 0, -2), SCNVector3(9, 0, 2), SCNVector3(-2, 0, 11),
                          SCNVector3(17, 0, 8), SCNVector3(-17, 0, -8), SCNVector3(2, 0, -10)].enumerated() {
            box(scene: scene, data: &data, pos: SCNVector3(spot.x, 0.42, spot.z),
                size: SCNVector3(0.65, 0.85, 0.4), color: caseColors[i % caseColors.count],
                yaw: rng.range(-0.5, 0.5))
            if rng.chance(0.6) {
                box(scene: scene, data: &data, pos: SCNVector3(spot.x + 0.7, 0.3, spot.z + 0.2),
                    size: SCNVector3(0.55, 0.6, 0.35), color: caseColors[(i + 1) % caseColors.count],
                    yaw: rng.range(-0.5, 0.5))
            }
        }
        // Ticket machine + kiosk.
        box(scene: scene, data: &data, pos: SCNVector3(-19, 0.95, 12), size: SCNVector3(1.1, 1.9, 0.7),
            color: UIColor(red: 0.2, green: 0.5, blue: 0.55, alpha: 1), roughness: 0.4, metalness: 0.3)
        box(scene: scene, data: &data, pos: SCNVector3(18.5, 1.3, 11.5), size: SCNVector3(3.2, 2.6, 2.4),
            color: UIColor(red: 0.62, green: 0.48, blue: 0.3, alpha: 1))
        box(scene: scene, data: &data, pos: SCNVector3(18.5, 2.85, 11.5), size: SCNVector3(3.8, 0.25, 3),
            color: UIColor(red: 0.5, green: 0.22, blue: 0.18, alpha: 1), collide: false)

        // Hanging signs with a simple clock.
        for sx in [Float(-10), Float(10)] {
            box(scene: scene, data: &data, pos: SCNVector3(sx, 4.1, -2), size: SCNVector3(3.6, 0.9, 0.12),
                color: UIColor(red: 0.1, green: 0.16, blue: 0.3, alpha: 1), collide: false, blocksSight: false)
            box(scene: scene, data: &data, pos: SCNVector3(sx, 4.1, -1.92), size: SCNVector3(3.2, 0.55, 0.04),
                color: UIColor(red: 0.95, green: 0.8, blue: 0.35, alpha: 1), collide: false, blocksSight: false)
        }
        let clockFace = cylinder(scene: scene, data: &data, pos: SCNVector3(0, 4.3, 4),
                                 radius: 0.65, height: 0.12, color: UIColor(white: 0.95, alpha: 1),
                                 collide: false, blocksSight: false)
        clockFace.eulerAngles.x = Float.pi / 2
        box(scene: scene, data: &data, pos: SCNVector3(0, 4.48, 3.9), size: SCNVector3(0.06, 0.42, 0.04),
            color: .black, collide: false, blocksSight: false)
        let minuteHand = box(scene: scene, data: &data, pos: SCNVector3(0.18, 4.3, 3.9),
                             size: SCNVector3(0.42, 0.05, 0.04), color: .black,
                             collide: false, blocksSight: false)
        minuteHand.eulerAngles.z = 0.0


        // Posters with localized signs, hanging lamps, train doors, floor arrows.
        let posterTexts = L(language).posters
        let posters: [(String, Float, UIColor)] = [
            (posterTexts[0], -14, UIColor(red: 0.12, green: 0.3, blue: 0.5, alpha: 1)),
            (posterTexts[1], -4.5, UIColor(red: 0.55, green: 0.28, blue: 0.14, alpha: 1)),
            (posterTexts[2], 5, UIColor(red: 0.16, green: 0.42, blue: 0.34, alpha: 1)),
            (posterTexts[3], 14.5, UIColor(red: 0.6, green: 0.45, blue: 0.12, alpha: 1))]
        for (text, x, bg) in posters {
            let poster = SCNNode(geometry: SCNPlane(width: 3.4, height: 1.28))
            poster.position = SCNVector3(x, 3.4, 14.93)
            poster.eulerAngles.y = Float.pi
            let pm = SCNMaterial()
            pm.diffuse.contents = Art.signImage(text: text, bg: bg, fg: .white)
            pm.emission.contents = pm.diffuse.contents
            pm.emission.intensity = 0.35
            pm.lightingModel = .physicallyBased
            poster.geometry?.materials = [pm]
            scene.rootNode.addChildNode(poster)
        }
        for lx in [Float(-12), Float(0), Float(12)] {
            cylinder(scene: scene, data: &data, pos: SCNVector3(lx, 5.0, -2),
                     radius: 0.03, height: 1.1, color: UIColor(white: 0.2, alpha: 1),
                     collide: false, blocksSight: false)
            emissiveSphere(scene: scene, pos: SCNVector3(lx, 4.4, -2), radius: 0.24,
                           color: UIColor(red: 1, green: 0.85, blue: 0.58, alpha: 1))
            let lamp = SCNNode()
            lamp.light = SCNLight()
            lamp.light?.type = .omni
            lamp.light?.color = UIColor(red: 1, green: 0.82, blue: 0.55, alpha: 1)
            lamp.light?.intensity = 260
            lamp.light?.attenuationStartDistance = 1
            lamp.light?.attenuationEndDistance = 13
            lamp.position = SCNVector3(lx, 4.3, -2)
            scene.rootNode.addChildNode(lamp)
        }
        for car in 0..<3 {
            let cx = Float(car - 1) * 14.5
            for dx in [Float(-4.6), Float(4.6)] {
                box(scene: scene, data: &data, pos: SCNVector3(cx + dx, 1.85, -18.03),
                    size: SCNVector3(1.5, 2.7, 0.09),
                    color: UIColor(red: 0.75, green: 0.78, blue: 0.8, alpha: 1),
                    roughness: 0.3, collide: false, blocksSight: false, metalness: 0.55)
            }
            for wx in [Float(-5), Float(5)] {
                let wheel = cylinder(scene: scene, data: &data, pos: SCNVector3(cx + wx, 0.55, -18.4),
                                     radius: 0.5, height: 0.22, color: UIColor(white: 0.12, alpha: 1),
                                     collide: false, blocksSight: false)
                wheel.eulerAngles.x = Float.pi / 2
            }
        }

        data.breadcrumbs = [SCNVector3(-8, 0, -3), SCNVector3(8, 0, -3), SCNVector3(0, 0, 7),
                            SCNVector3(-15, 0, 5), SCNVector3(15, 0, 1), SCNVector3(-4, 0, -11),
                            SCNVector3(6, 0, 11), SCNVector3(-13, 0, -10)]
    }
}

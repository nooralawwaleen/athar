import SceneKit
import UIKit

/// References to the animated parts of one crow.
final class CrowParts {
    let root = SCNNode()
    var body = SCNNode()
    var head = SCNNode()
    var wingL = SCNNode()
    var wingR = SCNNode()
    var tail = SCNNode()
    var disguise = SCNNode()   // sunglasses + mustache (agent tell)
    var gun = SCNNode()
    var muzzle = SCNNode()
}

/// Builds a stylised crow entirely from SceneKit primitives.
/// Local space: crow faces +Z, ground at y = 0, body centre ~y 0.55.
enum CrowFactory {

    static func makeCrow(tintSeed: Float, showDisguise: Bool) -> CrowParts {
        let p = CrowParts()

        // Feather material: near-black with a blue/violet sheen.
        let sheen = UIColor(red: 0.05 + CGFloat(tintSeed) * 0.03,
                            green: 0.05,
                            blue: 0.11 + CGFloat(tintSeed) * 0.06,
                            alpha: 1)
        let feather = Art.material(sheen, roughness: 0.38, metalness: 0.25)
        feather.specular.contents = UIColor(red: 0.45, green: 0.4, blue: 0.8, alpha: 1)
        let darkFeather = Art.material(UIColor(red: 0.03, green: 0.03, blue: 0.06, alpha: 1),
                                       roughness: 0.5, metalness: 0.2)
        let beakMat = Art.material(UIColor(red: 0.08, green: 0.08, blue: 0.1, alpha: 1), roughness: 0.35)
        let legMat = Art.material(UIColor(red: 0.12, green: 0.1, blue: 0.1, alpha: 1), roughness: 0.8)

        // Body: oval, tilted slightly nose-down.
        let bodyGeo = SCNSphere(radius: 0.34)
        bodyGeo.segmentCount = 24
        p.body = SCNNode(geometry: bodyGeo)
        p.body.scale = SCNVector3(0.82, 0.88, 1.25)
        p.body.position = SCNVector3(0, 0.56, 0)
        p.body.eulerAngles.x = 0.18
        p.body.geometry?.materials = [feather]
        p.root.addChildNode(p.body)

        // Chest highlight (subtle violet breast).
        let chest = SCNNode(geometry: SCNSphere(radius: 0.24))
        chest.scale = SCNVector3(0.8, 0.95, 0.9)
        chest.position = SCNVector3(0, 0.5, 0.22)
        chest.geometry?.materials = [Art.material(UIColor(red: 0.1, green: 0.07, blue: 0.2, alpha: 1),
                                                  roughness: 0.42, metalness: 0.3)]
        p.root.addChildNode(chest)

        // Head group (pivot at neck so pecking/tilting looks right).
        p.head.position = SCNVector3(0, 0.78, 0.34)
        p.root.addChildNode(p.head)
        let skull = SCNNode(geometry: SCNSphere(radius: 0.21))
        skull.scale = SCNVector3(0.9, 0.95, 1.05)
        skull.position = SCNVector3(0, 0.1, 0.06)
        skull.geometry?.materials = [feather]
        p.head.addChildNode(skull)

        // Beak: cone pointing forward (+Z) and slightly down.
        let beak = SCNNode(geometry: SCNCone(topRadius: 0.005, bottomRadius: 0.075, height: 0.34))
        beak.position = SCNVector3(0, 0.06, 0.36)
        beak.eulerAngles.x = Float.pi / 2 + 0.12
        beak.geometry?.materials = [beakMat]
        p.head.addChildNode(beak)

        // Eyes: glossy black with a tiny white glint.
        for side in [Float(-1), Float(1)] {
            let eye = SCNNode(geometry: SCNSphere(radius: 0.038))
            eye.position = SCNVector3(side * 0.125, 0.16, 0.2)
            eye.geometry?.materials = [Art.material(.black, roughness: 0.1, metalness: 0.1)]
            p.head.addChildNode(eye)
            let glint = SCNNode(geometry: SCNSphere(radius: 0.012))
            glint.position = SCNVector3(side * 0.145, 0.185, 0.225)
            let gm = SCNMaterial()
            gm.diffuse.contents = UIColor.white
            gm.emission.contents = UIColor.white
            glint.geometry?.materials = [gm]
            p.head.addChildNode(glint)
        }

        // Disguise: sunglasses + mustache (the agent tell).
        p.disguise = makeDisguise()
        p.disguise.isHidden = !showDisguise
        p.head.addChildNode(p.disguise)

        // Wings: flattened, tapered boxes pivoting at the shoulder.
        for side in [Float(-1), Float(1)] {
            let pivot = SCNNode()
            pivot.position = SCNVector3(side * 0.22, 0.68, 0.08)
            let wingGeo = SCNBox(width: 0.5, height: 0.045, length: 0.62, chamferRadius: 0.02)
            let wing = SCNNode(geometry: wingGeo)
            wing.position = SCNVector3(side * 0.26, -0.04, -0.1)
            wing.eulerAngles.y = side * -0.18
            wing.geometry?.materials = [darkFeather]
            pivot.addChildNode(wing)
            // Feather tips.
            for i in 0..<3 {
                let tip = SCNNode(geometry: SCNBox(width: 0.09, height: 0.03, length: 0.3, chamferRadius: 0.01))
                tip.position = SCNVector3(side * (0.42 + Float(i) * 0.05), -0.05, -0.38 - Float(i) * 0.03)
                tip.eulerAngles.y = side * (0.15 + Float(i) * 0.12)
                tip.geometry?.materials = [darkFeather]
                pivot.addChildNode(tip)
            }
            pivot.eulerAngles.z = side * 0.28 // folded against body
            p.root.addChildNode(pivot)
            if side < 0 { p.wingL = pivot } else { p.wingR = pivot }
        }

        // Tail: flat fan angled up at the back.
        p.tail.position = SCNVector3(0, 0.58, -0.38)
        for i in -2...2 {
            let featherNode = SCNNode(geometry: SCNBox(width: 0.09, height: 0.03, length: 0.52, chamferRadius: 0.01))
            featherNode.position = SCNVector3(Float(i) * 0.075, 0, -0.24)
            featherNode.eulerAngles.y = Float(i) * 0.13
            featherNode.geometry?.materials = [darkFeather]
            p.tail.addChildNode(featherNode)
        }
        p.tail.eulerAngles.x = -0.32
        p.root.addChildNode(p.tail)

        // Legs + feet.
        for side in [Float(-1), Float(1)] {
            let leg = SCNNode(geometry: SCNCylinder(radius: 0.022, height: 0.34))
            leg.position = SCNVector3(side * 0.11, 0.17, 0.05)
            leg.geometry?.materials = [legMat]
            p.root.addChildNode(leg)
            for toe in -1...1 {
                let toeNode = SCNNode(geometry: SCNCylinder(radius: 0.012, height: 0.16))
                toeNode.position = SCNVector3(side * 0.11 + Float(toe) * 0.045, 0.015, 0.12)
                toeNode.eulerAngles.x = Float.pi / 2
                toeNode.eulerAngles.y = Float(toe) * 0.5
                toeNode.geometry?.materials = [legMat]
                p.root.addChildNode(toeNode)
            }
        }

        // Revolver held in the right wing, hidden until aiming/shooting.
        p.gun = makeRevolver()
        p.gun.position = SCNVector3(0.34, 0.52, 0.34)
        p.gun.isHidden = true
        p.root.addChildNode(p.gun)
        p.muzzle.position = SCNVector3(0, 0.02, 0.42)
        p.gun.addChildNode(p.muzzle)

        p.root.castsShadow = true
        return p
    }

    private static func makeDisguise() -> SCNNode {
        let node = SCNNode()
        let gloss = Art.material(UIColor(red: 0.02, green: 0.02, blue: 0.03, alpha: 1),
                                 roughness: 0.12, metalness: 0.4)
        // Lenses.
        for side in [Float(-1), Float(1)] {
            let lens = SCNNode(geometry: SCNCylinder(radius: 0.085, height: 0.025))
            lens.position = SCNVector3(side * 0.1, 0.16, 0.24)
            lens.eulerAngles.x = Float.pi / 2
            lens.scale = SCNVector3(1.15, 1, 0.9)
            lens.geometry?.materials = [gloss]
            node.addChildNode(lens)
            // Temple arm back to the side of the head.
            let arm = SCNNode(geometry: SCNBox(width: 0.02, height: 0.02, length: 0.24, chamferRadius: 0))
            arm.position = SCNVector3(side * 0.19, 0.19, 0.12)
            arm.geometry?.materials = [gloss]
            node.addChildNode(arm)
        }
        // Bridge.
        let bridge = SCNNode(geometry: SCNBox(width: 0.08, height: 0.02, length: 0.02, chamferRadius: 0))
        bridge.position = SCNVector3(0, 0.18, 0.25)
        bridge.geometry?.materials = [gloss]
        node.addChildNode(bridge)

        // Mustache: two swept flattened ellipsoids under the beak.
        let hair = Art.material(UIColor(red: 0.05, green: 0.03, blue: 0.02, alpha: 1), roughness: 0.95)
        for side in [Float(-1), Float(1)] {
            let half = SCNNode(geometry: SCNSphere(radius: 0.09))
            half.scale = SCNVector3(1.5, 0.38, 0.55)
            half.position = SCNVector3(side * 0.11, -0.045, 0.27)
            half.eulerAngles.z = side * -0.35
            half.eulerAngles.y = side * 0.25
            half.geometry?.materials = [hair]
            node.addChildNode(half)
        }
        return node
    }

    static func makeRevolver() -> SCNNode {
        let gun = SCNNode()
        let steel = Art.material(UIColor(red: 0.32, green: 0.34, blue: 0.38, alpha: 1),
                                 roughness: 0.3, metalness: 0.85)
        let darkSteel = Art.material(UIColor(red: 0.12, green: 0.12, blue: 0.14, alpha: 1),
                                     roughness: 0.4, metalness: 0.8)
        let gripMat = Art.material(UIColor(red: 0.35, green: 0.18, blue: 0.08, alpha: 1), roughness: 0.8)

        // Barrel pointing +Z.
        let barrel = SCNNode(geometry: SCNCylinder(radius: 0.028, height: 0.3))
        barrel.position = SCNVector3(0, 0.02, 0.24)
        barrel.eulerAngles.x = Float.pi / 2
        barrel.geometry?.materials = [steel]
        gun.addChildNode(barrel)
        // Front sight.
        let sight = SCNNode(geometry: SCNBox(width: 0.012, height: 0.035, length: 0.02, chamferRadius: 0))
        sight.position = SCNVector3(0, 0.065, 0.36)
        sight.geometry?.materials = [darkSteel]
        gun.addChildNode(sight)
        // Cylinder (the revolver drum).
        let drum = SCNNode(geometry: SCNCylinder(radius: 0.055, height: 0.09))
        drum.position = SCNVector3(0, 0.01, 0.05)
        drum.eulerAngles.x = Float.pi / 2
        drum.geometry?.materials = [darkSteel]
        gun.addChildNode(drum)
        // Frame.
        let frame = SCNNode(geometry: SCNBox(width: 0.045, height: 0.07, length: 0.16, chamferRadius: 0.01))
        frame.position = SCNVector3(0, 0.02, -0.02)
        frame.geometry?.materials = [steel]
        gun.addChildNode(frame)
        // Grip angled down-back.
        let grip = SCNNode(geometry: SCNBox(width: 0.04, height: 0.16, length: 0.06, chamferRadius: 0.015))
        grip.position = SCNVector3(0, -0.09, -0.08)
        grip.eulerAngles.x = 0.45
        grip.geometry?.materials = [gripMat]
        gun.addChildNode(grip)
        // Hammer.
        let hammer = SCNNode(geometry: SCNBox(width: 0.02, height: 0.05, length: 0.03, chamferRadius: 0))
        hammer.position = SCNVector3(0, 0.07, -0.09)
        hammer.eulerAngles.x = -0.5
        hammer.geometry?.materials = [darkSteel]
        gun.addChildNode(hammer)
        return gun
    }

    // MARK: - Particles

    static func featherBurst() -> SCNParticleSystem {
        let ps = SCNParticleSystem()
        ps.particleImage = Art.particleImage(color: UIColor(red: 0.04, green: 0.04, blue: 0.09, alpha: 1),
                                             elongated: true)
        ps.birthRate = 90
        ps.emissionDuration = 0.35
        ps.particleLifeSpan = 1.6
        ps.particleLifeSpanVariation = 0.6
        ps.particleVelocity = 2.4
        ps.particleVelocityVariation = 1.2
        ps.emittingDirection = SCNVector3(0, 1, 0)
        ps.spreadingAngle = 70
        ps.acceleration = SCNVector3(0, -2.2, 0)
        ps.dampingFactor = 0.6
        ps.particleSize = 0.16
        ps.particleSizeVariation = 0.06
        ps.particleAngularVelocity = 6
        ps.particleAngularVelocityVariation = 5
        ps.isAffectedByGravity = false
        ps.blendMode = .alpha
        ps.loops = false
        return ps
    }

    static func dustPuff() -> SCNParticleSystem {
        let ps = SCNParticleSystem()
        ps.particleImage = Art.particleImage(color: UIColor(white: 0.85, alpha: 0.5), elongated: false)
        ps.birthRate = 40
        ps.emissionDuration = 0.25
        ps.particleLifeSpan = 0.7
        ps.particleVelocity = 0.7
        ps.particleVelocityVariation = 0.4
        ps.emittingDirection = SCNVector3(0, 1, 0)
        ps.spreadingAngle = 55
        ps.particleSize = 0.12
        ps.particleSizeVariation = 0.05
        ps.isAffectedByGravity = false
        ps.blendMode = .alpha
        ps.loops = false
        return ps
    }

    static func muzzleFlash() -> SCNParticleSystem {
        let ps = SCNParticleSystem()
        ps.particleImage = Art.particleImage(color: UIColor(red: 1, green: 0.75, blue: 0.25, alpha: 1),
                                             elongated: false)
        ps.birthRate = 260
        ps.emissionDuration = 0.07
        ps.particleLifeSpan = 0.12
        ps.particleVelocity = 3.5
        ps.particleVelocityVariation = 1.5
        ps.emittingDirection = SCNVector3(0, 0, 1)
        ps.spreadingAngle = 24
        ps.particleSize = 0.14
        ps.particleSizeVariation = 0.06
        ps.isAffectedByGravity = false
        ps.blendMode = .additive
        ps.loops = false
        return ps
    }
}

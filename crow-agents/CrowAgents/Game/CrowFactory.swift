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
    var legL = SCNNode()
    var legR = SCNNode()
    var disguise = SCNNode()   // sunglasses + mustache (agent tell)
    var gun = SCNNode()
    var muzzle = SCNNode()
}

/// Builds a stylised crow entirely from SceneKit primitives, shaped to read
/// as a crow at gameplay distance: teardrop body with a raised breast,
/// distinct neck and head, long slightly-downcurved two-part beak, layered
/// folded wings with primary-feather tips, wedge tail fan, feathered thighs
/// and stepping legs with clawed feet. Blue-violet iridescent sheen.
/// Local space: crow faces +Z, ground at y = 0, back ~y 0.85.
enum CrowFactory {

    static func makeCrow(tintSeed: Float, showDisguise: Bool) -> CrowParts {
        let p = CrowParts()

        // Iridescent feather materials: near-black base, blue/violet sheen
        // that catches the sun (specular + fresnel), never flat gray.
        let sheen = UIColor(red: 0.055 + CGFloat(tintSeed) * 0.025,
                            green: 0.055,
                            blue: 0.125 + CGFloat(tintSeed) * 0.055,
                            alpha: 1)
        let feather = Art.texMaterial("tex-feathers", repeatX: 2, repeatY: 2,
                                      roughness: 0.34, metalness: 0.32, tint: UIColor(red: 0.55 + CGFloat(tintSeed) * 0.2, green: 0.55, blue: 0.85, alpha: 1))
        feather.specular.contents = UIColor(red: 0.5, green: 0.45, blue: 0.95, alpha: 1)
        feather.fresnelExponent = 1.6
        let wingFeather = Art.texMaterial("tex-feathers", repeatX: 3, repeatY: 1,
                                          roughness: 0.42, metalness: 0.3,
                                          tint: UIColor(red: 0.35, green: 0.35, blue: 0.55, alpha: 1))
        wingFeather.specular.contents = UIColor(red: 0.35, green: 0.5, blue: 0.9, alpha: 1)
        wingFeather.fresnelExponent = 1.8
        let breastMat = Art.material(UIColor(red: 0.09, green: 0.065, blue: 0.19, alpha: 1),
                                     roughness: 0.4, metalness: 0.35)
        breastMat.specular.contents = UIColor(red: 0.55, green: 0.4, blue: 1, alpha: 1)
        breastMat.fresnelExponent = 1.5
        let beakMat = Art.material(UIColor(red: 0.07, green: 0.07, blue: 0.09, alpha: 1),
                                   roughness: 0.28, metalness: 0.15)
        let legMat = Art.material(UIColor(red: 0.1, green: 0.085, blue: 0.085, alpha: 1), roughness: 0.75)

        // Body group so breathing / strut pitch can move body+head together.
        p.body.position = SCNVector3(0, 0.52, 0)
        p.root.addChildNode(p.body)

        // Main teardrop: broad breast tapering to the tail.
        let torso = SCNNode(geometry: SCNSphere(radius: 0.34))
        (torso.geometry as? SCNSphere)?.segmentCount = 28
        torso.scale = SCNVector3(0.8, 0.86, 1.28)
        torso.position = SCNVector3(0, 0.04, -0.02)
        torso.eulerAngles.x = 0.16
        torso.geometry?.materials = [feather]
        p.body.addChildNode(torso)

        // Raised violet breast at the front.
        let breast = SCNNode(geometry: SCNSphere(radius: 0.25))
        (breast.geometry as? SCNSphere)?.segmentCount = 24
        breast.scale = SCNVector3(0.78, 0.98, 0.92)
        breast.position = SCNVector3(0, -0.01, 0.24)
        breast.geometry?.materials = [breastMat]
        p.body.addChildNode(breast)

        // Back saddle: slightly flattened, catches sky light.
        let saddle = SCNNode(geometry: SCNSphere(radius: 0.3))
        (saddle.geometry as? SCNSphere)?.segmentCount = 24
        saddle.scale = SCNVector3(0.74, 0.62, 1.18)
        saddle.position = SCNVector3(0, 0.17, -0.08)
        saddle.eulerAngles.x = 0.2
        saddle.geometry?.materials = [wingFeather]
        p.body.addChildNode(saddle)

        // Neck ruff bridging body and head.
        let neck = SCNNode(geometry: SCNSphere(radius: 0.19))
        (neck.geometry as? SCNSphere)?.segmentCount = 20
        neck.scale = SCNVector3(0.85, 1.05, 0.95)
        neck.position = SCNVector3(0, 0.24, 0.34)
        neck.geometry?.materials = [feather]
        p.body.addChildNode(neck)

        // Head group (pivot at neck so pecking/tilting looks right).
        p.head.position = SCNVector3(0, 0.34, 0.38)
        p.body.addChildNode(p.head)
        let skull = SCNNode(geometry: SCNSphere(radius: 0.185))
        (skull.geometry as? SCNSphere)?.segmentCount = 24
        skull.scale = SCNVector3(0.88, 0.94, 1.08)
        skull.position = SCNVector3(0, 0.07, 0.05)
        skull.geometry?.materials = [feather]
        p.head.addChildNode(skull)
        // Crown, slightly domed.
        let crown = SCNNode(geometry: SCNSphere(radius: 0.15))
        (crown.geometry as? SCNSphere)?.segmentCount = 20
        crown.scale = SCNVector3(0.85, 0.7, 1.0)
        crown.position = SCNVector3(0, 0.16, 0.0)
        crown.geometry?.materials = [wingFeather]
        p.head.addChildNode(crown)
        // Throat hackles under the beak.
        let throat = SCNNode(geometry: SCNSphere(radius: 0.13))
        throat.scale = SCNVector3(0.75, 1.0, 0.9)
        throat.position = SCNVector3(0, -0.08, 0.14)
        throat.geometry?.materials = [breastMat]
        p.head.addChildNode(throat)

        // Beak: long, stout, slightly downcurved — upper mandible with a
        // hooked tip, shorter lower mandible. The crow silhouette cue.
        let upper = SCNNode(geometry: SCNCone(topRadius: 0.004, bottomRadius: 0.068, height: 0.4))
        upper.position = SCNVector3(0, 0.055, 0.38)
        upper.eulerAngles.x = Float.pi / 2 + 0.1
        upper.scale = SCNVector3(0.82, 1, 1.15)
        upper.geometry?.materials = [beakMat]
        p.head.addChildNode(upper)
        let hook = SCNNode(geometry: SCNCone(topRadius: 0.002, bottomRadius: 0.03, height: 0.13))
        hook.position = SCNVector3(0, 0.005, 0.565)
        hook.eulerAngles.x = Float.pi / 2 + 0.55
        hook.geometry?.materials = [beakMat]
        p.head.addChildNode(hook)
        let lower = SCNNode(geometry: SCNCone(topRadius: 0.003, bottomRadius: 0.048, height: 0.3))
        lower.position = SCNVector3(0, -0.015, 0.33)
        lower.eulerAngles.x = Float.pi / 2 + 0.04
        lower.scale = SCNVector3(0.8, 1, 0.8)
        lower.geometry?.materials = [beakMat]
        p.head.addChildNode(lower)
        // Nasal bristles at the beak base.
        let bristles = SCNNode(geometry: SCNSphere(radius: 0.07))
        bristles.scale = SCNVector3(0.9, 0.6, 1.1)
        bristles.position = SCNVector3(0, 0.1, 0.22)
        bristles.geometry?.materials = [wingFeather]
        p.head.addChildNode(bristles)

        // Eyes: glossy, set into a subtle brow ridge, with a white glint.
        for side in [Float(-1), Float(1)] {
            let brow = SCNNode(geometry: SCNSphere(radius: 0.075))
            brow.scale = SCNVector3(0.55, 0.5, 1.15)
            brow.position = SCNVector3(side * 0.115, 0.145, 0.13)
            brow.geometry?.materials = [wingFeather]
            p.head.addChildNode(brow)
            let eye = SCNNode(geometry: SCNSphere(radius: 0.034))
            eye.position = SCNVector3(side * 0.128, 0.115, 0.165)
            eye.geometry?.materials = [Art.material(UIColor(red: 0.02, green: 0.015, blue: 0.03, alpha: 1),
                                                    roughness: 0.08, metalness: 0.2)]
            p.head.addChildNode(eye)
            let glint = SCNNode(geometry: SCNSphere(radius: 0.011))
            glint.position = SCNVector3(side * 0.148, 0.14, 0.19)
            let gm = SCNMaterial()
            gm.diffuse.contents = UIColor.white
            gm.emission.contents = UIColor.white
            gm.lightingModel = .constant
            glint.geometry?.materials = [gm]
            p.head.addChildNode(glint)
        }

        // Disguise: sunglasses + mustache (the agent tell).
        p.disguise = makeDisguise()
        p.disguise.isHidden = !showDisguise
        p.head.addChildNode(p.disguise)

        // Wings: layered — shoulder covert, folded blade sweeping back along
        // the flank, and three primary feather tips crossing over the tail.
        for side in [Float(-1), Float(1)] {
            let pivot = SCNNode()
            pivot.position = SCNVector3(side * 0.2, 0.2, 0.14)
            // Shoulder covert (rounded cap).
            let covert = SCNNode(geometry: SCNSphere(radius: 0.17))
            (covert.geometry as? SCNSphere)?.segmentCount = 18
            covert.scale = SCNVector3(0.55, 0.75, 1.35)
            covert.position = SCNVector3(side * 0.05, 0.0, -0.05)
            covert.eulerAngles.x = 0.25
            covert.geometry?.materials = [feather]
            pivot.addChildNode(covert)
            // Folded blade.
            let blade = SCNNode(geometry: SCNBox(width: 0.3, height: 0.035, length: 0.78, chamferRadius: 0.015))
            blade.position = SCNVector3(side * 0.13, -0.05, -0.28)
            blade.eulerAngles.y = side * -0.14
            blade.eulerAngles.x = 0.1
            blade.geometry?.materials = [wingFeather]
            pivot.addChildNode(blade)
            // Primary tips fanning past the tail base.
            for i in 0..<5 {
                let tip = SCNNode(geometry: SCNBox(width: 0.075, height: 0.022, length: 0.42, chamferRadius: 0.008))
                tip.position = SCNVector3(side * (0.1 + Float(i) * 0.055), -0.07 - Float(i) * 0.012,
                                          -0.66 - Float(i) * 0.035)
                tip.eulerAngles.y = side * (0.05 + Float(i) * 0.1)
                tip.eulerAngles.x = 0.12
                tip.geometry?.materials = [wingFeather]
                pivot.addChildNode(tip)
            }
            pivot.eulerAngles.z = side * 0.34 // folded tight against the flank
            p.body.addChildNode(pivot)
            if side < 0 { p.wingL = pivot } else { p.wingR = pivot }
        }

        // Tail: wedge-shaped fan of graduated feathers, angled up.
        p.tail.position = SCNVector3(0, 0.1, -0.42)
        for i in -4...4 {
            let len: Float = 0.58 - abs(Float(i)) * 0.045
            let f = SCNNode(geometry: SCNBox(width: 0.082, height: 0.02, length: CGFloat(len), chamferRadius: 0.008))
            f.position = SCNVector3(Float(i) * 0.062, Float(abs(i)) * -0.006, -len / 2)
            f.eulerAngles.y = Float(i) * 0.085
            f.geometry?.materials = [wingFeather]
            p.tail.addChildNode(f)
        }
        // Tail coverts hiding the feather roots.
        let coverts = SCNNode(geometry: SCNSphere(radius: 0.16))
        coverts.scale = SCNVector3(1.05, 0.55, 1.1)
        coverts.position = SCNVector3(0, 0.03, 0.02)
        coverts.geometry?.materials = [feather]
        p.tail.addChildNode(coverts)
        p.tail.eulerAngles.x = -0.3
        p.body.addChildNode(p.tail)

        // Legs: feathered thigh, bare shin, clawed foot. Pivots at the hip
        // so the engine can swing them in a stepping gait.
        for side in [Float(-1), Float(1)] {
            let hip = SCNNode()
            hip.position = SCNVector3(side * 0.11, 0.34, 0.06)
            let thigh = SCNNode(geometry: SCNSphere(radius: 0.11))
            thigh.scale = SCNVector3(0.7, 1.25, 0.95)
            thigh.position = SCNVector3(0, -0.05, 0)
            thigh.geometry?.materials = [feather]
            hip.addChildNode(thigh)
            let shin = SCNNode(geometry: SCNCylinder(radius: 0.02, height: 0.26))
            shin.position = SCNVector3(0, -0.2, 0.01)
            shin.geometry?.materials = [legMat]
            hip.addChildNode(shin)
            // Three forward toes + one back toe, each ending in a claw.
            for toe in -1...1 {
                let toeNode = SCNNode(geometry: SCNCylinder(radius: 0.013, height: 0.17))
                toeNode.position = SCNVector3(Float(toe) * 0.05, -0.325, 0.075)
                toeNode.eulerAngles.x = Float.pi / 2 - 0.06
                toeNode.eulerAngles.y = Float(toe) * 0.55
                toeNode.geometry?.materials = [legMat]
                hip.addChildNode(toeNode)
                let claw = SCNNode(geometry: SCNCone(topRadius: 0.001, bottomRadius: 0.012, height: 0.055))
                claw.position = SCNVector3(Float(toe) * 0.095, -0.33, 0.16)
                claw.eulerAngles.x = Float.pi / 2 + 0.35
                claw.eulerAngles.y = Float(toe) * 0.55
                claw.geometry?.materials = [beakMat]
                hip.addChildNode(claw)
            }
            let backToe = SCNNode(geometry: SCNCylinder(radius: 0.012, height: 0.11))
            backToe.position = SCNVector3(0, -0.325, -0.05)
            backToe.eulerAngles.x = Float.pi / 2
            backToe.geometry?.materials = [legMat]
            hip.addChildNode(backToe)
            p.root.addChildNode(hip)
            if side < 0 { p.legL = hip } else { p.legR = hip }
        }

        // Revolver held in the right wing, hidden until aiming/shooting.
        p.gun = makeRevolver()
        p.gun.position = SCNVector3(0.36, 0.5, 0.36)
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
        for side in [Float(-1), Float(1)] {
            let lens = SCNNode(geometry: SCNCylinder(radius: 0.08, height: 0.025))
            lens.position = SCNVector3(side * 0.095, 0.115, 0.215)
            lens.eulerAngles.x = Float.pi / 2
            lens.scale = SCNVector3(1.15, 1, 0.9)
            lens.geometry?.materials = [gloss]
            node.addChildNode(lens)
            let arm = SCNNode(geometry: SCNBox(width: 0.02, height: 0.02, length: 0.24, chamferRadius: 0))
            arm.position = SCNVector3(side * 0.175, 0.145, 0.1)
            arm.geometry?.materials = [gloss]
            node.addChildNode(arm)
        }
        let bridge = SCNNode(geometry: SCNBox(width: 0.08, height: 0.02, length: 0.02, chamferRadius: 0))
        bridge.position = SCNVector3(0, 0.135, 0.225)
        bridge.geometry?.materials = [gloss]
        node.addChildNode(bridge)

        let hair = Art.material(UIColor(red: 0.05, green: 0.03, blue: 0.02, alpha: 1), roughness: 0.95)
        for side in [Float(-1), Float(1)] {
            let half = SCNNode(geometry: SCNSphere(radius: 0.085))
            half.scale = SCNVector3(1.5, 0.38, 0.55)
            half.position = SCNVector3(side * 0.105, -0.075, 0.24)
            half.eulerAngles.z = side * -0.35
            half.eulerAngles.y = side * 0.25
            half.geometry?.materials = [hair]
            node.addChildNode(half)
        }
        return node
    }

    static func makeRevolver() -> SCNNode {
        let gun = SCNNode()
        let steel = Art.material(UIColor(red: 0.36, green: 0.38, blue: 0.42, alpha: 1),
                                 roughness: 0.28, metalness: 0.85)
        let darkSteel = Art.material(UIColor(red: 0.13, green: 0.13, blue: 0.15, alpha: 1),
                                     roughness: 0.38, metalness: 0.8)
        let gripMat = Art.material(UIColor(red: 0.38, green: 0.19, blue: 0.08, alpha: 1), roughness: 0.75)

        let barrel = SCNNode(geometry: SCNCylinder(radius: 0.028, height: 0.3))
        barrel.position = SCNVector3(0, 0.02, 0.24)
        barrel.eulerAngles.x = Float.pi / 2
        barrel.geometry?.materials = [steel]
        gun.addChildNode(barrel)
        // Barrel rib + front sight.
        let rib = SCNNode(geometry: SCNBox(width: 0.016, height: 0.018, length: 0.28, chamferRadius: 0))
        rib.position = SCNVector3(0, 0.052, 0.24)
        rib.geometry?.materials = [darkSteel]
        gun.addChildNode(rib)
        let sight = SCNNode(geometry: SCNBox(width: 0.012, height: 0.035, length: 0.02, chamferRadius: 0))
        sight.position = SCNVector3(0, 0.07, 0.37)
        sight.geometry?.materials = [darkSteel]
        gun.addChildNode(sight)
        let drum = SCNNode(geometry: SCNCylinder(radius: 0.056, height: 0.09))
        drum.position = SCNVector3(0, 0.01, 0.05)
        drum.eulerAngles.x = Float.pi / 2
        drum.geometry?.materials = [darkSteel]
        gun.addChildNode(drum)
        // Drum flutes hint.
        for i in 0..<3 {
            let flute = SCNNode(geometry: SCNBox(width: 0.014, height: 0.014, length: 0.07, chamferRadius: 0))
            let a = Float(i) * 2.1
            flute.position = SCNVector3(sinf(a) * 0.052, 0.01 + cosf(a) * 0.052, 0.05)
            flute.geometry?.materials = [steel]
            gun.addChildNode(flute)
        }
        let frame = SCNNode(geometry: SCNBox(width: 0.045, height: 0.07, length: 0.16, chamferRadius: 0.01))
        frame.position = SCNVector3(0, 0.02, -0.02)
        frame.geometry?.materials = [steel]
        gun.addChildNode(frame)
        let grip = SCNNode(geometry: SCNBox(width: 0.04, height: 0.16, length: 0.06, chamferRadius: 0.015))
        grip.position = SCNVector3(0, -0.09, -0.08)
        grip.eulerAngles.x = 0.45
        grip.geometry?.materials = [gripMat]
        gun.addChildNode(grip)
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
        ps.particleImage = Art.particleImage(color: UIColor(red: 0.04, green: 0.04, blue: 0.1, alpha: 1),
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

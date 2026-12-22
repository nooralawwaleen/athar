import Foundation
import SceneKit
import UIKit

// MARK: - Seeded RNG (deterministic, settable seed)

struct SeededRNG {
    private var state: UInt64
    init(seed: UInt64) {
        state = seed == 0 ? 0x9E3779B97F4A7C15 : seed
    }
    mutating func nextUInt() -> UInt64 {
        // xorshift64*
        state ^= state >> 12
        state ^= state << 25
        state ^= state >> 27
        return state &* 0x2545F4914F6CDD1D
    }
    /// Uniform Float in [0, 1)
    mutating func nextFloat() -> Float {
        Float(nextUInt() >> 40) / Float(1 << 24)
    }
    mutating func range(_ lo: Float, _ hi: Float) -> Float {
        lo + nextFloat() * (hi - lo)
    }
    mutating func intRange(_ lo: Int, _ hi: Int) -> Int {
        if hi <= lo { return lo }
        return lo + Int(nextUInt() % UInt64(hi - lo + 1))
    }
    mutating func chance(_ p: Float) -> Bool { nextFloat() < p }
    mutating func pick<T>(_ items: [T]) -> T? {
        guard !items.isEmpty else { return nil }
        return items[intRange(0, items.count - 1)]
    }
}

// MARK: - Maps

enum MapKind: String, CaseIterable, Identifiable {
    case rooftop
    case garden
    case station
    var id: String { rawValue }
    // Localized title/subtitle live in Strings.swift (L.mapTitle/mapSubtitle).
    var iconName: String {
        switch self {
        case .rooftop: return "building.2.fill"
        case .garden: return "leaf.fill"
        case .station: return "tram.fill"
        }
    }
}

// MARK: - Vector helpers

extension SCNVector3 {
    static func + (a: SCNVector3, b: SCNVector3) -> SCNVector3 {
        SCNVector3(a.x + b.x, a.y + b.y, a.z + b.z)
    }
    static func - (a: SCNVector3, b: SCNVector3) -> SCNVector3 {
        SCNVector3(a.x - b.x, a.y - b.y, a.z - b.z)
    }
    static func * (a: SCNVector3, s: Float) -> SCNVector3 {
        SCNVector3(a.x * s, a.y * s, a.z * s)
    }
    var length: Float { sqrtf(x * x + y * y + z * z) }
    var horizontalLength: Float { sqrtf(x * x + z * z) }
    var normalized: SCNVector3 {
        let l = length
        guard l > 0.0001 else { return SCNVector3(0, 0, 0) }
        return self * (1 / l)
    }
    func distance(to other: SCNVector3) -> Float { (self - other).length }
    func horizontalDistance(to other: SCNVector3) -> Float {
        let dx = x - other.x, dz = z - other.z
        return sqrtf(dx * dx + dz * dz)
    }
    func dot(_ other: SCNVector3) -> Float { x * other.x + y * other.y + z * other.z }
}

/// Direction a crow faces for a given yaw heading (crow model faces +Z locally).
func headingDirection(_ heading: Float) -> SCNVector3 {
    SCNVector3(sinf(heading), 0, cosf(heading))
}

func angleLerp(_ a: Float, _ b: Float, _ t: Float) -> Float {
    var diff = (b - a).truncatingRemainder(dividingBy: Float.pi * 2)
    if diff > Float.pi { diff -= Float.pi * 2 }
    if diff < -Float.pi { diff += Float.pi * 2 }
    return a + diff * min(max(t, 0), 1)
}

func clampf(_ v: Float, _ lo: Float, _ hi: Float) -> Float {
    min(max(v, lo), hi)
}

// MARK: - Materials / generated textures

enum Art {
    static func material(_ color: UIColor, roughness: CGFloat = 0.85, metalness: CGFloat = 0.0) -> SCNMaterial {
        let m = SCNMaterial()
        m.diffuse.contents = color
        m.roughness.contents = roughness
        m.metalness.contents = metalness
        m.lightingModel = .physicallyBased
        return m
    }

    static func texturedMaterial(image: UIImage, repeatX: Float = 1, repeatY: Float = 1, roughness: CGFloat = 0.95) -> SCNMaterial {
        let m = SCNMaterial()
        m.diffuse.contents = image
        m.diffuse.wrapS = .repeat
        m.diffuse.wrapT = .repeat
        m.diffuse.mipFilter = .linear
        m.diffuse.contentsTransform = SCNMatrix4MakeScale(repeatX, repeatY, 1)
        m.roughness.contents = roughness
        m.lightingModel = .physicallyBased
        return m
    }

    // Real generated textures bundled in Assets.xcassets (v1.2.0).
    private static var textureCache: [String: UIImage] = [:]
    static func texture(_ name: String) -> UIImage? {
        if let hit = textureCache[name] { return hit }
        let img = UIImage(named: name)
        if let img { textureCache[name] = img }
        return img
    }

    /// PBR material from a bundled texture, tinted, tiled, mipmapped.
    /// Falls back to flat colour if the asset is missing (never crashes).
    static func texMaterial(_ name: String, repeatX: Float = 1, repeatY: Float = 1,
                            roughness: CGFloat = 0.9, metalness: CGFloat = 0,
                            tint: UIColor = .white) -> SCNMaterial {
        guard let img = texture(name) else { return material(tint, roughness: roughness, metalness: metalness) }
        let m = texturedMaterial(image: img, repeatX: repeatX, repeatY: repeatY, roughness: roughness)
        m.metalness.contents = metalness
        m.diffuse.intensity = 1
        if tint != .white { m.multiply.contents = tint }
        return m
    }

    /// Photographic sky panorama as scene background (falls back to gradient).
    static func applySky(_ scene: SCNScene) {
        if let sky = texture("tex-sky") {
            scene.background.contents = sky
        } else {
            scene.background.contents = skyImage(
                top: UIColor(red: 0.13, green: 0.44, blue: 0.86, alpha: 1),
                middle: UIColor(red: 0.38, green: 0.68, blue: 0.96, alpha: 1),
                bottom: UIColor(red: 0.8, green: 0.9, blue: 0.98, alpha: 1))
        }
    }

    /// Vertical gradient sky image used as scene background.
    static func skyImage(top: UIColor, middle: UIColor, bottom: UIColor) -> UIImage {
        let size = CGSize(width: 64, height: 512)
        let renderer = UIGraphicsImageRenderer(size: size)
        return renderer.image { ctx in
            let colors = [top.cgColor, middle.cgColor, bottom.cgColor] as CFArray
            let locations: [CGFloat] = [0, 0.55, 1]
            if let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: locations) {
                ctx.cgContext.drawLinearGradient(gradient,
                                                 start: CGPoint(x: 0, y: 0),
                                                 end: CGPoint(x: 0, y: size.height),
                                                 options: [])
            }
        }
    }

    /// Speckled ground texture (grass / concrete / platform) drawn procedurally.
    static func groundImage(base: UIColor, speckA: UIColor, speckB: UIColor,
                            seed: UInt64, tiles: Bool = false, blades: Bool = false) -> UIImage {
        var rng = SeededRNG(seed: seed)
        let size = CGSize(width: 512, height: 512)
        let renderer = UIGraphicsImageRenderer(size: size)
        return renderer.image { ctx in
            let c = ctx.cgContext
            base.setFill()
            c.fill(CGRect(origin: .zero, size: size))
            for _ in 0..<2600 {
                let col = rng.chance(0.5) ? speckA : speckB
                col.withAlphaComponent(CGFloat(rng.range(0.15, 0.5))).setFill()
                let x = CGFloat(rng.range(0, 512)), y = CGFloat(rng.range(0, 512))
                if blades {
                    c.fill(CGRect(x: x, y: y, width: 2, height: CGFloat(rng.range(4, 11))))
                } else {
                    let r = CGFloat(rng.range(1.5, 5))
                    c.fillEllipse(in: CGRect(x: x, y: y, width: r, height: r))
                }
            }
            // Large soft tonal patches so big surfaces don't read flat.
            for _ in 0..<26 {
                let col = rng.chance(0.5) ? speckA : speckB
                col.withAlphaComponent(CGFloat(rng.range(0.05, 0.13))).setFill()
                let w = CGFloat(rng.range(60, 190))
                c.fillEllipse(in: CGRect(x: CGFloat(rng.range(-40, 470)),
                                         y: CGFloat(rng.range(-40, 470)),
                                         width: w, height: w * CGFloat(rng.range(0.5, 0.9))))
            }
            // Hairline cracks / seams.
            UIColor.black.withAlphaComponent(0.16).setStroke()
            c.setLineWidth(1.4)
            for _ in 0..<14 {
                var x = CGFloat(rng.range(0, 512)), y = CGFloat(rng.range(0, 512))
                c.move(to: CGPoint(x: x, y: y))
                for _ in 0..<5 {
                    x += CGFloat(rng.range(-46, 46)); y += CGFloat(rng.range(-46, 46))
                    c.addLine(to: CGPoint(x: x, y: y))
                }
                c.strokePath()
            }
            if tiles {
                UIColor.black.withAlphaComponent(0.28).setStroke()
                c.setLineWidth(3)
                var i: CGFloat = 0
                while i <= 512 {
                    c.move(to: CGPoint(x: i, y: 0)); c.addLine(to: CGPoint(x: i, y: 512))
                    c.move(to: CGPoint(x: 0, y: i)); c.addLine(to: CGPoint(x: 512, y: i))
                    i += 128
                }
                c.strokePath()
            }
        }
    }

    /// Painted sign / poster texture with Arabic text.
    static func signImage(text: String, bg: UIColor, fg: UIColor) -> UIImage {
        let size = CGSize(width: 512, height: 192)
        let renderer = UIGraphicsImageRenderer(size: size)
        return renderer.image { ctx in
            let c = ctx.cgContext
            bg.setFill(); c.fill(CGRect(origin: .zero, size: size))
            fg.withAlphaComponent(0.9).setStroke(); c.setLineWidth(10)
            c.stroke(CGRect(x: 14, y: 14, width: size.width - 28, height: size.height - 28))
            let attrs: [NSAttributedString.Key: Any] = [
                .font: UIFont.boldSystemFont(ofSize: 74),
                .foregroundColor: fg]
            let str = text as NSString
            let ts = str.size(withAttributes: attrs)
            str.draw(at: CGPoint(x: (size.width - ts.width) / 2,
                                 y: (size.height - ts.height) / 2), withAttributes: attrs)
        }
    }

    /// Lit-window facade texture for distant buildings / train sides.
    static func windowImage(base: UIColor, lit: UIColor, seed: UInt64) -> UIImage {
        var rng = SeededRNG(seed: seed)
        let size = CGSize(width: 256, height: 384)
        let renderer = UIGraphicsImageRenderer(size: size)
        return renderer.image { ctx in
            let c = ctx.cgContext
            base.setFill(); c.fill(CGRect(origin: .zero, size: size))
            for row in 0..<12 {
                for col in 0..<6 {
                    let on = rng.chance(0.42)
                    (on ? lit.withAlphaComponent(CGFloat(rng.range(0.55, 1)))
                        : UIColor.black.withAlphaComponent(0.35)).setFill()
                    c.fill(CGRect(x: 14 + col * 40, y: 16 + row * 30, width: 24, height: 17))
                }
            }
        }
    }

    /// Puffy cloud sprite (cluster of soft ellipses).
    static func cloudImage(seed: UInt64) -> UIImage {
        var rng = SeededRNG(seed: seed)
        let size = CGSize(width: 256, height: 128)
        let renderer = UIGraphicsImageRenderer(size: size)
        return renderer.image { ctx in
            let c = ctx.cgContext
            for _ in 0..<16 {
                let w = CGFloat(rng.range(46, 110))
                let x = CGFloat(rng.range(20, 200)), y = CGFloat(rng.range(38, 78))
                let colors = [UIColor(white: 1, alpha: 0.55).cgColor,
                              UIColor(white: 1, alpha: 0).cgColor] as CFArray
                if let g = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(),
                                      colors: colors, locations: [0, 1]) {
                    c.saveGState()
                    c.translateBy(x: x, y: y); c.scaleBy(x: 1, y: 0.45)
                    c.drawRadialGradient(g, startCenter: .zero, startRadius: 2,
                                         endCenter: .zero, endRadius: w / 2, options: [])
                    c.restoreGState()
                }
            }
        }
    }

    /// Soft round sprite for particles (feather / dust).
    static func particleImage(color: UIColor, elongated: Bool) -> UIImage {
        let size = CGSize(width: 64, height: 64)
        let renderer = UIGraphicsImageRenderer(size: size)
        return renderer.image { ctx in
            let c = ctx.cgContext
            color.setFill()
            if elongated {
                c.saveGState()
                c.translateBy(x: 32, y: 32)
                c.rotate(by: 0.6)
                c.fillEllipse(in: CGRect(x: -8, y: -26, width: 16, height: 52))
                c.restoreGState()
            } else {
                let colors = [color.cgColor, color.withAlphaComponent(0).cgColor] as CFArray
                if let g = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: [0, 1]) {
                    c.drawRadialGradient(g, startCenter: CGPoint(x: 32, y: 32), startRadius: 2,
                                         endCenter: CGPoint(x: 32, y: 32), endRadius: 30, options: [])
                }
            }
        }
    }
}

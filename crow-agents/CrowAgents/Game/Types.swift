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
    var title: String {
        switch self {
        case .rooftop: return "سطح المبنى"
        case .garden: return "الحديقة"
        case .station: return "محطة القطار"
        }
    }
    var subtitle: String {
        switch self {
        case .rooftop: return "غروب دافئ فوق المدينة، مكيفات وخزان ماء تختبئ خلفها"
        case .garden: return "عشب وأشجار ونافورة، سرب يتجمع حول الفتات"
        case .station: return "رصيف وقطار وأعمدة، حقائب ولافتات للتمويه"
        }
    }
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
        m.diffuse.contentsTransform = SCNMatrix4MakeScale(repeatX, repeatY, 1)
        m.roughness.contents = roughness
        m.lightingModel = .physicallyBased
        return m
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

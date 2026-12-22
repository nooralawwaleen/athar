// Generates the Crow Agents menu hero art procedurally; the app icon is
// the chosen PNG in the asset catalog and is only generated as a fallback
// when missing.
// Run on macOS:  swift scripts/make-icon.swift
// All artwork is original: a crow agent (sunglasses + moustache) at sunset.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

func color(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1) -> CGColor {
    CGColor(red: r, green: g, blue: b, alpha: a)
}

func makeContext(_ w: Int, _ h: Int) -> CGContext {
    let cs = CGColorSpaceCreateDeviceRGB()
    return CGContext(data: nil, width: w, height: h, bitsPerComponent: 8,
                     bytesPerRow: 0, space: cs,
                     bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
}

func save(_ ctx: CGContext, to path: String) {
    let dir = (path as NSString).deletingLastPathComponent
    try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
    guard let img = ctx.makeImage(),
          let dest = CGImageDestinationCreateWithURL(
            URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil)
    else { fputs("FAILED \(path)\n", stderr); exit(1) }
    CGImageDestinationAddImage(dest, img, nil)
    if !CGImageDestinationFinalize(dest) { fputs("FAILED write \(path)\n", stderr); exit(1) }
    print("wrote \(path)")
}

func sunset(_ ctx: CGContext, _ w: CGFloat, _ h: CGFloat) {
    let cs = CGColorSpaceCreateDeviceRGB()
    let cols = [color(0.10, 0.08, 0.28), color(0.45, 0.16, 0.38),
                color(0.92, 0.38, 0.20), color(1.00, 0.66, 0.28)] as CFArray
    let grad = CGGradient(colorsSpace: cs, colors: cols, locations: [0, 0.45, 0.78, 1])!
    ctx.drawLinearGradient(grad, start: CGPoint(x: 0, y: h), end: CGPoint(x: 0, y: 0), options: [])
    // sun disc low on the horizon
    ctx.setFillColor(color(1.0, 0.82, 0.45, 0.95))
    let r = w * 0.20
    ctx.fillEllipse(in: CGRect(x: w * 0.82 - r, y: h * 0.34 - r, width: r * 2, height: r * 2))
    // distant rooftops silhouette
    ctx.setFillColor(color(0.07, 0.05, 0.16))
    let roofs: [(CGFloat, CGFloat, CGFloat)] = [
        (0.00, 0.16, 0.30), (0.24, 0.22, 0.20), (0.42, 0.13, 0.26),
        (0.64, 0.20, 0.18), (0.78, 0.15, 0.24)]
    for (x, hh, ww) in roofs {
        ctx.fill(CGRect(x: w * x, y: 0, width: w * ww, height: h * hh))
    }
    // tiny lit windows
    ctx.setFillColor(color(1.0, 0.78, 0.40, 0.9))
    var seed: UInt64 = 42
    func rnd() -> CGFloat { seed = seed &* 6364136223846793005 &+ 1442695040888963407
        return CGFloat((seed >> 33) % 1000) / 1000 }
    for _ in 0..<70 {
        ctx.fill(CGRect(x: w * rnd(), y: h * 0.02 + h * 0.13 * rnd(),
                        width: w * 0.008, height: h * 0.012))
    }
}

/// Draws the crow agent centred at (cx, cy) with head radius `r`.
/// Coordinate system: origin bottom-left (CoreGraphics default).
func crowAgent(_ ctx: CGContext, cx: CGFloat, cy: CGFloat, r: CGFloat) {
    let body = color(0.05, 0.05, 0.09)
    let sheen = color(0.10, 0.22, 0.34)
    // body / chest
    ctx.setFillColor(body)
    ctx.fillEllipse(in: CGRect(x: cx - r * 1.55, y: cy - r * 3.1,
                               width: r * 3.1, height: r * 3.4))
    // chest sheen
    ctx.setFillColor(sheen)
    ctx.fillEllipse(in: CGRect(x: cx - r * 0.85, y: cy - r * 2.55,
                               width: r * 1.7, height: r * 2.2))
    ctx.setFillColor(color(0.06, 0.10, 0.18))
    ctx.fillEllipse(in: CGRect(x: cx - r * 0.55, y: cy - r * 2.30,
                               width: r * 1.1, height: r * 1.8))
    // head
    ctx.setFillColor(body)
    ctx.fillEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2.15))
    // head sheen crescent
    ctx.setFillColor(color(0.16, 0.26, 0.42, 0.85))
    ctx.fillEllipse(in: CGRect(x: cx - r * 0.92, y: cy + r * 0.18,
                               width: r * 0.85, height: r * 0.95))
    ctx.setFillColor(body)
    ctx.fillEllipse(in: CGRect(x: cx - r * 0.78, y: cy + r * 0.30,
                               width: r * 0.85, height: r * 0.95))
    // beak (pointing down-left, front view)
    ctx.setFillColor(color(0.16, 0.15, 0.18))
    ctx.beginPath()
    ctx.move(to: CGPoint(x: cx - r * 0.34, y: cy - r * 0.05))
    ctx.addLine(to: CGPoint(x: cx + r * 0.34, y: cy - r * 0.05))
    ctx.addLine(to: CGPoint(x: cx, y: cy - r * 0.92))
    ctx.closePath(); ctx.fillPath()
    ctx.setFillColor(color(0.30, 0.29, 0.34))
    ctx.beginPath()
    ctx.move(to: CGPoint(x: cx - r * 0.34, y: cy - r * 0.05))
    ctx.addLine(to: CGPoint(x: cx, y: cy - r * 0.05))
    ctx.addLine(to: CGPoint(x: cx, y: cy - r * 0.92))
    ctx.closePath(); ctx.fillPath()
    // moustache: two swept ellipses under the beak
    ctx.setFillColor(color(0.02, 0.02, 0.03))
    for side: CGFloat in [-1, 1] {
        ctx.saveGState()
        ctx.translateBy(x: cx + side * r * 0.44, y: cy - r * 0.78)
        ctx.rotate(by: side * -0.38)
        ctx.fillEllipse(in: CGRect(x: -r * 0.50, y: -r * 0.15,
                                   width: r * 1.00, height: r * 0.32))
        ctx.restoreGState()
    }
    // sunglasses
    let lensW = r * 0.92, lensH = r * 0.78, lensY = cy + r * 0.28
    ctx.setFillColor(color(0.01, 0.01, 0.02))
    for side: CGFloat in [-1, 1] {
        let x = cx + side * r * 0.50 - lensW / 2
        let p = CGPath(roundedRect: CGRect(x: x, y: lensY, width: lensW, height: lensH),
                       cornerWidth: lensH * 0.42, cornerHeight: lensH * 0.42, transform: nil)
        ctx.addPath(p); ctx.fillPath()
        // lens glint
        ctx.setFillColor(color(0.55, 0.75, 0.95, 0.55))
        ctx.saveGState()
        ctx.translateBy(x: x + lensW * 0.34, y: lensY + lensH * 0.62)
        ctx.rotate(by: -0.6)
        ctx.fillEllipse(in: CGRect(x: -lensW * 0.20, y: -lensH * 0.07,
                                   width: lensW * 0.40, height: lensH * 0.14))
        ctx.restoreGState()
        ctx.setFillColor(color(0.01, 0.01, 0.02))
    }
    // bridge + temples
    ctx.fill(CGRect(x: cx - r * 0.16, y: lensY + lensH * 0.62, width: r * 0.32, height: r * 0.10))
    ctx.fill(CGRect(x: cx - r * 1.28, y: lensY + lensH * 0.66, width: r * 0.36, height: r * 0.09))
    ctx.fill(CGRect(x: cx + r * 0.92, y: lensY + lensH * 0.66, width: r * 0.36, height: r * 0.09))
    // one amber eye peeking beside the glasses (suspicious agent)
    ctx.setFillColor(color(1.0, 0.62, 0.10))
    ctx.fillEllipse(in: CGRect(x: cx + r * 0.84, y: cy + r * 0.52,
                               width: r * 0.20, height: r * 0.20))
    ctx.setFillColor(color(0.02, 0.02, 0.02))
    ctx.fillEllipse(in: CGRect(x: cx + r * 0.90, y: cy + r * 0.58,
                               width: r * 0.08, height: r * 0.08))
}

/// Small flock crow silhouette at (cx, cy), scale s.
func flockCrow(_ ctx: CGContext, cx: CGFloat, cy: CGFloat, s: CGFloat, flip: Bool) {
    ctx.saveGState()
    ctx.translateBy(x: cx, y: cy)
    if flip { ctx.scaleBy(x: -1, y: 1) }
    ctx.setFillColor(color(0.04, 0.04, 0.07))
    ctx.fillEllipse(in: CGRect(x: -s * 0.9, y: -s * 0.55, width: s * 1.8, height: s * 1.1)) // body
    ctx.fillEllipse(in: CGRect(x: s * 0.55, y: s * 0.15, width: s * 0.75, height: s * 0.75)) // head
    ctx.beginPath() // beak
    ctx.move(to: CGPoint(x: s * 1.2, y: s * 0.55))
    ctx.addLine(to: CGPoint(x: s * 1.75, y: s * 0.38))
    ctx.addLine(to: CGPoint(x: s * 1.2, y: s * 0.25))
    ctx.closePath(); ctx.fillPath()
    ctx.beginPath() // tail
    ctx.move(to: CGPoint(x: -s * 0.8, y: s * 0.1))
    ctx.addLine(to: CGPoint(x: -s * 1.7, y: -s * 0.25))
    ctx.addLine(to: CGPoint(x: -s * 0.75, y: -s * 0.35))
    ctx.closePath(); ctx.fillPath()
    ctx.fill(CGRect(x: -s * 0.08, y: -s * 1.05, width: s * 0.09, height: s * 0.55)) // legs
    ctx.fill(CGRect(x: s * 0.28, y: -s * 1.05, width: s * 0.09, height: s * 0.55))
    ctx.restoreGState()
}

// MARK: - App icon 1024x1024
// The chosen icon ("night agent on the rooftop") ships as a real PNG in the asset
// catalog and must never be overwritten. Only generate a procedural
// fallback when the PNG is missing (e.g. a text-only snapshot push).
let iconPath = "CrowAgents/Resources/Assets.xcassets/AppIcon.appiconset/icon-1024.png"
if FileManager.default.fileExists(atPath: iconPath) {
    print("keeping chosen app icon at \(iconPath)")
} else {
    print("WARNING: chosen app icon missing, generating procedural fallback")
do {
    let w: CGFloat = 1024, h: CGFloat = 1024
    let ctx = makeContext(1024, 1024)
    sunset(ctx, w, h)
    flockCrow(ctx, cx: w * 0.16, cy: h * 0.20, s: 46, flip: false)
    flockCrow(ctx, cx: w * 0.86, cy: h * 0.17, s: 38, flip: true)
    crowAgent(ctx, cx: w * 0.50, cy: h * 0.62, r: w * 0.235)
    save(ctx, to: iconPath)
}
}

// MARK: - Menu hero
// Hero art ships as the chosen crow artwork PNG; generate a procedural
// fallback only when missing.
let heroPath = "CrowAgents/Resources/Assets.xcassets/Hero.imageset/hero.png"
if FileManager.default.fileExists(atPath: heroPath) {
    print("keeping chosen hero art at \(heroPath)")
} else {
do {
    let w: CGFloat = 1440, h: CGFloat = 1080
    let ctx = makeContext(1440, 1080)
    sunset(ctx, w, h)
    flockCrow(ctx, cx: w * 0.13, cy: h * 0.22, s: 58, flip: false)
    flockCrow(ctx, cx: w * 0.24, cy: h * 0.17, s: 44, flip: true)
    flockCrow(ctx, cx: w * 0.88, cy: h * 0.20, s: 52, flip: true)
    flockCrow(ctx, cx: w * 0.78, cy: h * 0.15, s: 38, flip: false)
    crowAgent(ctx, cx: w * 0.50, cy: h * 0.60, r: w * 0.165)
    save(ctx, to: heroPath)
}
}

import SwiftUI
import UIKit
import Photos

// MARK: - Palettes & presets (Part C, share)

private struct ShareXPalette: Identifiable, Equatable {
    let id: String
    let name: String
    let background: Color
    let foreground: Color
    let accent: Color
}

private let shareXPalettes: [ShareXPalette] = [
    .init(id: "navy", name: "كحلي", background: AtharTheme.navyDeep, foreground: .white, accent: AtharTheme.gold),
    .init(id: "lavender", name: "لافندر", background: AtharTheme.lavender, foreground: AtharTheme.navyDeep, accent: AtharTheme.gold),
    .init(id: "white", name: "أبيض", background: .white, foreground: AtharTheme.navy, accent: AtharTheme.gold),
    .init(id: "periwinkle", name: "أزرق هادئ", background: AtharTheme.periwinkle, foreground: .white, accent: AtharTheme.navyDeep),
    .init(id: "gold", name: "ذهبي", background: AtharTheme.gold, foreground: AtharTheme.navyDeep, accent: .white),
]

private struct ShareXPreset: Identifiable {
    let id = UUID()
    let text: String
    let source: String
}

private let shareXPresets: [ShareXPreset] = [
    .init(text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", source: "سورة الرعد، الآية 28"),
    .init(text: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا", source: "سورة الشرح، الآيتان 5–6"),
    .init(text: "وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ", source: "سورة غافر، الآية 60"),
    .init(text: "اللهم إنك عفوٌّ تحب العفو فاعفُ عني", source: "رواه الترمذي"),
    .init(text: "سبحان الله وبحمده، سبحان الله العظيم", source: "متفق عليه"),
]

private struct ShareXScaffold<Content: View>: View {
    let title: String
    let subtitle: String
    @ViewBuilder var content: Content
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(title).font(AtharFont.largeTitle).foregroundStyle(AtharTheme.navy)
                    Text(subtitle).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                content
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 20)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
    }
}

private struct ShareXPalettePicker: View {
    @Binding var selectedID: String
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("ألوان البطاقة").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            HStack(spacing: 10) {
                ForEach(shareXPalettes) { palette in
                    Button { selectedID = palette.id } label: {
                        VStack(spacing: 5) {
                            Circle().fill(palette.background)
                                .frame(width: 40, height: 40)
                                .overlay {
                                    Circle().stroke(selectedID == palette.id ? AtharTheme.gold : AtharTheme.lavender,
                                                    lineWidth: selectedID == palette.id ? 3 : 1)
                                }
                            Text(palette.name).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        }
                    }
                    .buttonStyle(.plain)
                }
                Spacer()
            }
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }
}

private struct ShareXPresetChips: View {
    let onPick: (ShareXPreset) -> Void
    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(shareXPresets) { preset in
                    Button { onPick(preset) } label: {
                        Text(preset.source)
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.navy)
                            .padding(.horizontal, 12).padding(.vertical, 8)
                            .background(AtharTheme.lavender.opacity(0.7)).clipShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }
}

/// The rendered artwork itself. Fixed point size; ImageRenderer scales it up.
private struct ShareXArtwork: View {
    let text: String
    let source: String
    let palette: ShareXPalette
    let fontSize: Double
    let showBrand: Bool
    let width: CGFloat
    let height: CGFloat

    var body: some View {
        ZStack {
            palette.background
            Circle().fill(palette.accent.opacity(0.16))
                .frame(width: width * 0.85, height: width * 0.85)
                .offset(x: -width * 0.32, y: -height * 0.30)
            Circle().stroke(palette.accent.opacity(0.35), lineWidth: 1.5)
                .frame(width: width * 0.55, height: width * 0.55)
                .offset(x: width * 0.34, y: height * 0.34)
            VStack(spacing: 18) {
                Image(systemName: "moon.stars.fill")
                    .font(.system(size: 26)).foregroundStyle(palette.accent)
                Text(text)
                    .font(.system(size: fontSize, weight: .semibold))
                    .foregroundStyle(palette.foreground)
                    .multilineTextAlignment(.center)
                    .lineSpacing(8)
                    .fixedSize(horizontal: false, vertical: true)
                if !source.trimmingCharacters(in: .whitespaces).isEmpty {
                    Text(source)
                        .font(.system(size: max(12, fontSize * 0.45)))
                        .foregroundStyle(palette.accent)
                        .multilineTextAlignment(.center)
                }
                if showBrand {
                    Text("أَثَر")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(palette.foreground.opacity(0.75))
                        .padding(.top, 6)
                }
            }
            .padding(34)
            .frame(width: width, height: height)
        }
        .frame(width: width, height: height)
        .clipped()
        .environment(\.layoutDirection, .rightToLeft)
    }
}

@MainActor
private func shareXRender(text: String, source: String, palette: ShareXPalette,
                          fontSize: Double, showBrand: Bool,
                          width: CGFloat, height: CGFloat, scale: CGFloat) -> UIImage? {
    let renderer = ImageRenderer(content: ShareXArtwork(
        text: text, source: source, palette: palette, fontSize: fontSize,
        showBrand: showBrand, width: width, height: height))
    renderer.scale = scale
    return renderer.uiImage
}

/// Saves through Photos (add-only). Requires NSPhotoLibraryAddUsageDescription
/// in Info.plist — see integration notes; without it iOS terminates the app.
private func shareXSaveToPhotos(_ image: UIImage, completion: @escaping (String) -> Void) {
    PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
        DispatchQueue.main.async {
            guard status == .authorized || status == .limited else {
                completion("لم يُمنح إذن إضافة الصور. فعّله من إعدادات الجهاز.")
                return
            }
            UIImageWriteToSavedPhotosAlbum(image, nil, nil, nil)
            completion("حُفظت الصورة في مكتبة الصور.")
        }
    }
}

private struct ShareXEditorFields: View {
    @Binding var text: String
    @Binding var source: String
    @Binding var fontSize: Double
    @Binding var showBrand: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            TextEditor(text: $text)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                .frame(minHeight: 96).padding(8)
                .background(AtharTheme.lavender.opacity(0.45))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            TextField("المصدر (سورة ورقم الآية، أو راوي الحديث)", text: $source)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                .padding(12)
                .background(AtharTheme.lavender.opacity(0.45))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            HStack {
                Text("حجم الخط").font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                Slider(value: $fontSize, in: 20...44, step: 1).tint(AtharTheme.gold)
                Text("\(Int(fontSize))").font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted).monospacedDigit()
            }
            Toggle("إظهار اسم «أَثَر» أسفل البطاقة", isOn: $showBrand)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy).tint(AtharTheme.gold)
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }
}

// MARK: - Share card designer

public struct ShareCardView: View {
    public init() {}

    @State private var text = shareXPresets[0].text
    @State private var source = shareXPresets[0].source
    @State private var paletteID = "navy"
    @State private var fontSize: Double = 30
    @State private var showBrand = true
    @State private var rendered: UIImage?
    @State private var note: String?

    private var palette: ShareXPalette {
        shareXPalettes.first { $0.id == paletteID } ?? shareXPalettes[0]
    }

    public var body: some View {
        ShareXScaffold(title: "بطاقة آية ودعاء",
                       subtitle: "صمّم بطاقة مربعة وشاركها؛ تُرسم الصورة على جهازك.") {
            ShareXPresetChips { preset in text = preset.text; source = preset.source }
            ShareXArtwork(text: text, source: source, palette: palette,
                          fontSize: fontSize, showBrand: showBrand, width: 340, height: 340)
                .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
                .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
                .frame(maxWidth: .infinity, alignment: .center)
            ShareXPalettePicker(selectedID: $paletteID)
            ShareXEditorFields(text: $text, source: $source, fontSize: $fontSize, showBrand: $showBrand)

            HStack(spacing: 12) {
                if let rendered {
                    ShareLink(item: Image(uiImage: rendered),
                              preview: SharePreview("بطاقة أَثَر", image: Image(uiImage: rendered))) {
                        Label("مشاركة", systemImage: "square.and.arrow.up")
                            .font(AtharFont.headline).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    Button {
                        shareXSaveToPhotos(rendered) { note = $0 }
                    } label: {
                        Label("حفظ", systemImage: "photo.badge.plus")
                            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.lavender.opacity(0.8))
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    .buttonStyle(.plain)
                } else {
                    Text("جارٍ تجهيز الصورة…").font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                }
            }
            if let note {
                Text(note).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            Text("تحقق من نص الآية ومصدرها قبل المشاركة؛ البطاقة تحمل ما تكتبه كما هو.")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
        .task(id: renderKey) { await refreshRender() }
    }

    private var renderKey: String {
        "\(text)|\(source)|\(paletteID)|\(Int(fontSize))|\(showBrand)"
    }
    @MainActor private func refreshRender() {
        rendered = shareXRender(text: text, source: source, palette: palette,
                                fontSize: fontSize, showBrand: showBrand,
                                width: 360, height: 360, scale: 3) // 1080×1080
    }
}

// MARK: - Verse wallpaper

private struct ShareXWallpaperSize: Identifiable, Equatable {
    let id: String
    let name: String
    let pixels: CGSize
}

private let shareXWallpaperSizes: [ShareXWallpaperSize] = [
    .init(id: "iphone", name: "آيفون 1170×2532", pixels: CGSize(width: 1170, height: 2532)),
    .init(id: "iphoneMax", name: "آيفون ماكس 1290×2796", pixels: CGSize(width: 1290, height: 2796)),
    .init(id: "hd", name: "عام 1080×1920", pixels: CGSize(width: 1080, height: 1920)),
]

public struct VerseWallpaperView: View {
    public init() {}

    @State private var text = shareXPresets[1].text
    @State private var source = shareXPresets[1].source
    @State private var paletteID = "navy"
    @State private var fontSize: Double = 28
    @State private var showBrand = true
    @State private var sizeID = "iphone"
    @State private var rendered: UIImage?
    @State private var note: String?

    private var palette: ShareXPalette {
        shareXPalettes.first { $0.id == paletteID } ?? shareXPalettes[0]
    }
    private var size: ShareXWallpaperSize {
        shareXWallpaperSizes.first { $0.id == sizeID } ?? shareXWallpaperSizes[0]
    }
    /// Point-space canvas that scales to the exact pixel size.
    private var canvas: CGSize {
        let width: CGFloat = 360
        return CGSize(width: width, height: width * size.pixels.height / size.pixels.width)
    }

    public var body: some View {
        ShareXScaffold(title: "خلفية آية",
                       subtitle: "خلفية بمقاس شاشة هاتفك، تُرسم على الجهاز وتحفظ في الصور.") {
            ShareXPresetChips { preset in text = preset.text; source = preset.source }
            ShareXArtwork(text: text, source: source, palette: palette,
                          fontSize: fontSize, showBrand: showBrand,
                          width: 250, height: 250 * size.pixels.height / size.pixels.width)
                .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
                .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
                .frame(maxWidth: .infinity, alignment: .center)

            VStack(alignment: .leading, spacing: 10) {
                Text("مقاس الخلفية").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Picker("مقاس الخلفية", selection: $sizeID) {
                    ForEach(shareXWallpaperSizes) { item in
                        Text(item.name).tag(item.id)
                    }
                }
                .pickerStyle(.segmented)
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            ShareXPalettePicker(selectedID: $paletteID)
            ShareXEditorFields(text: $text, source: $source, fontSize: $fontSize, showBrand: $showBrand)

            HStack(spacing: 12) {
                if let rendered {
                    ShareLink(item: Image(uiImage: rendered),
                              preview: SharePreview("خلفية أَثَر", image: Image(uiImage: rendered))) {
                        Label("مشاركة", systemImage: "square.and.arrow.up")
                            .font(AtharFont.headline).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    Button {
                        shareXSaveToPhotos(rendered) { note = $0 }
                    } label: {
                        Label("حفظ في الصور", systemImage: "photo.badge.plus")
                            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.lavender.opacity(0.8))
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    .buttonStyle(.plain)
                } else {
                    Text("جارٍ تجهيز الخلفية…").font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                }
            }
            if let note {
                Text(note).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            Text("بعد الحفظ: افتح الصورة في «الصور» واختر «استخدام كخلفية».")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
        .task(id: renderKey) { await refreshRender() }
    }

    private var renderKey: String {
        "\(text)|\(source)|\(paletteID)|\(Int(fontSize))|\(showBrand)|\(sizeID)"
    }
    @MainActor private func refreshRender() {
        rendered = shareXRender(text: text, source: source, palette: palette,
                                fontSize: fontSize, showBrand: showBrand,
                                width: canvas.width, height: canvas.height,
                                scale: size.pixels.width / canvas.width)
    }
}

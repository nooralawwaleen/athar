import SwiftUI
import AVFoundation

// MARK: - Reciter

private enum QuranReciter: String, CaseIterable, Identifiable {
    case alafasy = "ar.alafasy"
    case husary = "ar.husary"
    case minshawi = "ar.minshawi"

    var id: String { rawValue }
    var name: String {
        switch self {
        case .alafasy: return "مشاري العفاسي"
        case .husary: return "محمود خليل الحصري"
        case .minshawi: return "محمد صديق المنشاوي"
        }
    }
}

// MARK: - QuranView

/// Madinah-style mushaf reader. Portrait: one page. Landscape: two pages
/// side by side (current page on the right, next on the left, RTL book
/// order). Tap any ayah to stream its recitation.
public struct QuranView: View {
    @StateObject private var store = QuranStore.shared

    @State private var currentPage: Int = QuranStore.shared.savedPage
    @State private var isLandscape = false

    @State private var player = AVPlayer()
    @State private var playingGlobal: Int?
    @State private var selectedGlobal: Int?
    @State private var isPlaying = false
    @State private var repeatAyah = false
    @State private var audioError: String?
    @AppStorage("athar.quran.reciter") private var reciterRaw = QuranReciter.alafasy.rawValue
    @AppStorage("athar.quran.paper") private var paperRaw = MushafPaper.white.rawValue

    @State private var showIndex = false
    @State private var showSearch = false
    @State private var showBookmarks = false

    public init() {}

    private var reciter: QuranReciter {
        QuranReciter(rawValue: reciterRaw) ?? .alafasy
    }

    private var pageStep: Int { isLandscape ? 2 : 1 }
    private var visiblePages: [Int] {
        isLandscape ? [currentPage, currentPage + 1] : [currentPage]
    }
    private var currentAyah: QuranAyah? {
        playingGlobal.flatMap { store.ayah(global: $0) }
    }
    /// Ayah the bookmark button acts on: the playing/selected one, else
    /// the first ayah of the visible page.
    private var bookmarkTarget: QuranAyah? {
        if let global = playingGlobal ?? selectedGlobal,
           let ayah = store.ayah(global: global) {
            return ayah
        }
        return store.ayahs(onPage: currentPage).first
    }
    private var isBookmarkTargetMarked: Bool {
        guard let target = bookmarkTarget else { return false }
        return store.isBookmarked(global: target.global)
    }

    public var body: some View {
        VStack(spacing: 10) {
            header

            if let loadError = store.loadError {
                Spacer()
                Text(loadError)
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.muted)
                    .multilineTextAlignment(.center)
                    .padding()
                Spacer()
            } else {
                pageArea
                pageControls
                playerPill
            }
        }
        .padding(.horizontal, 14)
        .padding(.top, 10)
        // Clearance for the floating pill tab bar in RootView.
        .padding(.bottom, 86)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AtharTheme.background)
        .environment(\.layoutDirection, .rightToLeft)
        .preferredColorScheme(.light)
        .onChange(of: currentPage) { _, newPage in
            store.setSavedPage(newPage)
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemDidPlayToEndTime)) { note in
            guard let item = note.object as? AVPlayerItem,
                  item == player.currentItem,
                  let global = playingGlobal else { return }
            handleAyahFinished(global)
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVPlayerItemFailedToPlayToEndTime)) { note in
            guard let item = note.object as? AVPlayerItem,
                  item == player.currentItem else { return }
            isPlaying = false
            audioError = "تعذّر تشغيل الصوت — تحقق من الاتصال بالإنترنت."
        }
        .sheet(isPresented: $showIndex) {
            QuranIndexSheet(store: store) { page in
                goTo(page: page)
                showIndex = false
            }
        }
        .sheet(isPresented: $showSearch) {
            QuranSearchSheet(store: store) { ayah in
                goTo(ayah: ayah)
                showSearch = false
            }
        }
        .sheet(isPresented: $showBookmarks) {
            QuranBookmarksSheet(store: store) { ayah in
                goTo(ayah: ayah)
                showBookmarks = false
            }
        }
    }

    // MARK: Header

    private var header: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                Text("القرآن الكريم")
                    .font(AtharFont.title)
                    .foregroundStyle(AtharTheme.navy)
                Text(headerSubtitle)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            Spacer()
            HStack(spacing: 4) {
                headerButton(icon: "list.bullet", label: "الفهرس") { showIndex = true }
                headerButton(icon: "magnifyingglass", label: "البحث") { showSearch = true }
                headerButton(icon: "bookmark", label: "العلامات") { showBookmarks = true }
            }
            .padding(5)
            .background(.ultraThinMaterial)
            .clipShape(Capsule())
            .overlay(Capsule().strokeBorder(Color.white.opacity(0.6), lineWidth: 1))
            .shadow(color: AtharTheme.cardShadow, radius: 10, x: 0, y: 4)
        }
    }

    private var headerSubtitle: String {
        guard let first = store.ayahs(onPage: currentPage).first else {
            return "صفحة \(QuranStore.arabicIndic(currentPage))"
        }
        return "\(first.surahName) · الجزء \(QuranStore.arabicIndic(first.juz)) · صفحة \(QuranStore.arabicIndic(currentPage))"
    }

    private func headerButton(icon: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: icon)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(AtharTheme.navy)
                .frame(width: 40, height: 40)
                .background(Color.white)
                .clipShape(Circle())
                .shadow(color: AtharTheme.cardShadow, radius: 8, x: 0, y: 3)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }

    // MARK: Pages

    private var pageArea: some View {
        GeometryReader { geometry in
            // Two pages only on a genuinely wide landscape area. On a
            // portrait phone the page area itself can be wider than it
            // is tall (header + player eat the height), which wrongly
            // showed two pages side by side.
            let landscape = geometry.size.width > geometry.size.height
                && geometry.size.width >= 600
            Group {
                if landscape {
                    // RTL: first child sits on the right = current page.
                    HStack(spacing: 12) {
                        pageView(currentPage, size: pageSize(in: geometry.size, landscape: true))
                        if currentPage + 1 <= QuranStore.totalPages {
                            pageView(currentPage + 1, size: pageSize(in: geometry.size, landscape: true))
                        } else {
                            RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous)
                                .fill(Color.white.opacity(0.5))
                                .frame(width: pageSize(in: geometry.size, landscape: true).width,
                                       height: pageSize(in: geometry.size, landscape: true).height)
                        }
                    }
                } else {
                    pageView(currentPage, size: geometry.size)
                }
            }
            .frame(width: geometry.size.width, height: geometry.size.height)
            .onAppear { isLandscape = landscape }
            .onChange(of: landscape) { _, newValue in isLandscape = newValue }
        }
        .simultaneousGesture(
            DragGesture(minimumDistance: 40)
                .onEnded { value in
                    // RTL book: swipe left = next page, swipe right = previous.
                    if value.translation.width < -50 {
                        nextPage()
                    } else if value.translation.width > 50 {
                        previousPage()
                    }
                }
        )
        .environment(\.openURL, OpenURLAction { url in
            // Ayah tap targets are links of the form athar-quran://ayah/<global>.
            guard url.scheme == "athar-quran",
                  let global = Int(url.lastPathComponent) else { return .discarded }
            play(global: global)
            return .handled
        })
    }

    private func pageSize(in size: CGSize, landscape: Bool) -> CGSize {
        landscape
            ? CGSize(width: (size.width - 12) / 2, height: size.height)
            : size
    }

    private func pageView(_ page: Int, size: CGSize) -> some View {
        MushafPageView(
            page: page,
            ayahs: store.ayahs(onPage: page),
            basmala: store.basmala,
            playingGlobal: playingGlobal,
            selectedGlobal: selectedGlobal,
            size: size
        )
    }

    private var pageControls: some View {
        HStack {
            Button {
                previousPage()
            } label: {
                Label("السابق", systemImage: "chevron.right")
                    .font(.system(size: 14, weight: .semibold))
            }
            .disabled(currentPage <= 1)

            Spacer()
            Text(isLandscape
                 ? "\(QuranStore.arabicIndic(currentPage)) – \(QuranStore.arabicIndic(min(currentPage + 1, QuranStore.totalPages))) / \(QuranStore.arabicIndic(QuranStore.totalPages))"
                 : "\(QuranStore.arabicIndic(currentPage)) / \(QuranStore.arabicIndic(QuranStore.totalPages))")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            Spacer()

            Button {
                nextPage()
            } label: {
                Label("التالي", systemImage: "chevron.left")
                    .font(.system(size: 14, weight: .semibold))
            }
            .disabled(currentPage >= QuranStore.totalPages)
        }
        .foregroundStyle(AtharTheme.navy)
        .padding(.horizontal, 4)
    }

    private func goTo(page: Int) {
        currentPage = min(max(page, 1), QuranStore.totalPages)
    }

    private func goTo(ayah: QuranAyah) {
        selectedGlobal = ayah.global
        if !visiblePages.contains(ayah.page) {
            goTo(page: ayah.page)
        }
    }

    private func nextPage() { goTo(page: currentPage + pageStep) }
    private func previousPage() { goTo(page: currentPage - pageStep) }

    // MARK: Player

    private var playerPill: some View {
        VStack(spacing: 6) {
            HStack(spacing: 14) {
                Button {
                    if let global = playingGlobal, global > 1 {
                        play(global: global - 1)
                    }
                } label: {
                    Image(systemName: "backward.fill")
                }
                .disabled((playingGlobal ?? 1) <= 1)
                .accessibilityLabel("الآية السابقة")

                Button {
                    togglePlayPause()
                } label: {
                    Image(systemName: isPlaying ? "pause.circle.fill" : "play.circle.fill")
                        .font(.system(size: 38))
                        .foregroundStyle(AtharTheme.navy)
                }
                .accessibilityLabel(isPlaying ? "إيقاف مؤقت" : "تشغيل")

                Button {
                    if let global = playingGlobal, global < QuranStore.totalAyahs {
                        play(global: global + 1)
                    }
                } label: {
                    Image(systemName: "forward.fill")
                }
                .disabled((playingGlobal ?? QuranStore.totalAyahs) >= QuranStore.totalAyahs)
                .accessibilityLabel("الآية التالية")

                Divider().frame(height: 26)

                Button {
                    repeatAyah.toggle()
                } label: {
                    Image(systemName: "repeat")
                        .foregroundStyle(repeatAyah ? AtharTheme.gold : AtharTheme.muted)
                }
                .accessibilityLabel("تكرار الآية")

                Button {
                    if let target = bookmarkTarget {
                        store.toggleBookmark(global: target.global)
                    }
                } label: {
                    Image(systemName: isBookmarkTargetMarked ? "bookmark.fill" : "bookmark")
                        .foregroundStyle(isBookmarkTargetMarked ? AtharTheme.gold : AtharTheme.muted)
                }
                .accessibilityLabel("علامة مرجعية")

                Menu {
                    ForEach(QuranReciter.allCases) { option in
                        Button {
                            reciterRaw = option.rawValue
                            if let global = playingGlobal {
                                play(global: global)
                            }
                        } label: {
                            if option == reciter {
                                Label(option.name, systemImage: "checkmark")
                            } else {
                                Text(option.name)
                            }
                        }
                    }
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "person.wave.2")
                        Text(reciter.name)
                            .font(.system(size: 13, weight: .semibold))
                            .lineLimit(1)
                    }
                    .foregroundStyle(AtharTheme.navy)
                }
                .accessibilityLabel("اختيار القارئ")
            }
            .font(.system(size: 17, weight: .semibold))
            .foregroundStyle(AtharTheme.navy)

            Text(playerCaption)
                .font(.system(size: 12))
                .foregroundStyle(audioError == nil ? AtharTheme.muted : Color.red)
                .lineLimit(1)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .frame(maxWidth: .infinity)
        .atharCard()
    }

    private var playerCaption: String {
        if let audioError { return audioError }
        if let ayah = currentAyah {
            return "\(ayah.reference) · \(reciter.name) · بث مباشر · يحتاج إنترنت"
        }
        return "اضغط على أي آية للاستماع · بث مباشر · يحتاج إنترنت"
    }

    private func togglePlayPause() {
        if isPlaying {
            player.pause()
            isPlaying = false
        } else if playingGlobal != nil, player.currentItem != nil {
            player.play()
            isPlaying = true
        } else if let first = store.ayahs(onPage: currentPage).first {
            play(global: first.global)
        }
    }

    private func play(global: Int) {
        guard let ayah = store.ayah(global: global),
              let url = URL(string: "https://cdn.islamic.network/quran/audio/128/\(reciter.rawValue)/\(global).mp3")
        else { return }

        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)

        audioError = nil
        playingGlobal = global
        selectedGlobal = global
        if !visiblePages.contains(ayah.page) {
            goTo(page: ayah.page)
        }
        player.replaceCurrentItem(with: AVPlayerItem(url: url))
        player.play()
        isPlaying = true
    }

    private func handleAyahFinished(_ global: Int) {
        if repeatAyah {
            play(global: global)
        } else if global < QuranStore.totalAyahs {
            play(global: global + 1)   // auto-advances the page when needed
        } else {
            isPlaying = false
        }
    }
}

// MARK: - One mushaf page

private struct MushafPageView: View {
    let page: Int
    let ayahs: [QuranAyah]
    let basmala: String
    let playingGlobal: Int?
    let selectedGlobal: Int?
    let size: CGSize

    /// Contiguous run of ayahs from one surah on this page.
    private struct Segment: Identifiable {
        let surah: Int
        let ayahs: [QuranAyah]
        var id: Int { ayahs.first?.global ?? surah }
        var startsSurah: Bool { ayahs.first?.inSurah == 1 }
    }

    private var segments: [Segment] {
        var result: [Segment] = []
        for ayah in ayahs {
            if let last = result.last, last.surah == ayah.surah {
                result[result.count - 1] = Segment(surah: last.surah, ayahs: last.ayahs + [ayah])
            } else {
                result.append(Segment(surah: ayah.surah, ayahs: [ayah]))
            }
        }
        return result
    }

    /// Font scaled by page density so the text roughly fills the page:
    /// sparse pages (Al-Fatiha) get large type, dense pages smaller.
    /// Diacritics are zero-width, so they are excluded from the count.
    private var fontSize: CGFloat {
        let glyphs = max(ayahs.reduce(0) { $0 + Self.glyphCount($1.displayText) }, 1)
        let headers = CGFloat(segments.filter { $0.startsSurah }.count) * 74
        let usableHeight = max(size.height - 92 - headers, 120)
        let usableWidth = max(size.width - 44, 120)
        // lines ≈ glyphs / (width / (0.30·font)); height ≈ lines · 1.95·font
        let estimate = sqrt(usableHeight * usableWidth / (CGFloat(glyphs) * 0.30 * 1.95))
        let cap: CGFloat = size.width > 600 ? 46 : 34   // iPad full-width pages
        return min(max(estimate, 17), cap)
    }

    private static func glyphCount(_ text: String) -> Int {
        text.unicodeScalars.filter { scalar in
            !(0x064B...0x065F).contains(scalar.value)
                && scalar.value != 0x0670
                && !(0x06D6...0x06ED).contains(scalar.value)
        }.count
    }

    var body: some View {
        VStack(spacing: 0) {
            pageHeader
            ScrollView(.vertical, showsIndicators: false) {
                VStack(spacing: 12) {
                    ForEach(segments) { segment in
                        if segment.startsSurah, let first = segment.ayahs.first {
                            surahHeader(first)
                            if first.surah != 1 && first.surah != 9 {
                                Text(basmala)
                                    .font(.custom("ScheherazadeNew-Regular", size: fontSize))
                                    .foregroundStyle(AtharTheme.navy)
                                    .multilineTextAlignment(.center)
                            }
                        }
                        Text(attributedText(for: segment))
                            .multilineTextAlignment(.center)
                            .lineSpacing(fontSize * 0.62)
                            .frame(maxWidth: .infinity)
                    }
                }
                .padding(.horizontal, 22)
                .padding(.vertical, 14)
                .frame(minHeight: max(size.height - 86, 0), alignment: .center)
            }
            Text(QuranStore.arabicIndic(page))
                .font(.custom("ScheherazadeNew-Regular", size: 14))
                .foregroundStyle(AtharTheme.gold)
                .padding(.bottom, 10)
        }
        .frame(width: size.width, height: size.height)
        .background(MushafPaper.current.color)
        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous)
                .strokeBorder(AtharTheme.gold.opacity(0.55), lineWidth: 1.5)
                .padding(5)
        )
        .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
    }

    private var pageHeader: some View {
        HStack {
            Text(ayahs.first?.surahName ?? "")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(AtharTheme.navy)
            Spacer()
            if let juz = ayahs.first?.juz {
                Text("الجزء \(QuranStore.arabicIndic(juz))")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(AtharTheme.muted)
            }
        }
        .padding(.horizontal, 22)
        .padding(.top, 14)
        .padding(.bottom, 6)
    }

    private func surahHeader(_ first: QuranAyah) -> some View {
        HStack(spacing: 10) {
            Text("۞")
                .foregroundStyle(AtharTheme.gold)
            Text(first.surahName)
                .font(.custom("ScheherazadeNew-Regular", size: 20))
                .foregroundStyle(Color.white)
            Text("۞")
                .foregroundStyle(AtharTheme.gold)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 9)
        .background(
            LinearGradient(
                colors: [AtharTheme.navy, AtharTheme.navyDeep],
                startPoint: .trailing, endPoint: .leading
            )
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(AtharTheme.gold.opacity(0.7), lineWidth: 1)
        )
    }

    /// Flowing ayah text. Each ayah is a tappable link run; the playing
    /// ayah is highlighted soft gold, a search/bookmark target lavender.
    private func attributedText(for segment: Segment) -> AttributedString {
        var result = AttributedString()
        let ayahFont = Font.custom("ScheherazadeNew-Regular", size: fontSize * 1.15)
        let numberFont = Font.custom("ScheherazadeNew-Regular", size: fontSize * 0.8)

        for ayah in segment.ayahs {
            var textRun = AttributedString(ayah.displayText + " ")
            textRun.font = ayahFont
            textRun.foregroundColor = AtharTheme.navyDeep
            textRun.link = URL(string: "athar-quran://ayah/\(ayah.global)")
            if ayah.global == playingGlobal {
                textRun.backgroundColor = AtharTheme.gold.opacity(0.28)
            } else if ayah.global == selectedGlobal {
                textRun.backgroundColor = AtharTheme.lavender
            }
            result += textRun

            var numberRun = AttributedString("﴿\(QuranStore.arabicIndic(ayah.inSurah))﴾ ")
            numberRun.font = numberFont
            numberRun.foregroundColor = AtharTheme.gold
            numberRun.link = URL(string: "athar-quran://ayah/\(ayah.global)")
            if ayah.global == playingGlobal {
                numberRun.backgroundColor = AtharTheme.gold.opacity(0.28)
            }
            result += numberRun
        }
        return result
    }
}

// MARK: - Index sheet (surahs / juz / page jump)

private struct QuranIndexSheet: View {
    @ObservedObject var store: QuranStore
    let onSelectPage: (Int) -> Void

    @State private var tab = 0
    @State private var pageInput = ""
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                Picker("الفهرس", selection: $tab) {
                    Text("السور").tag(0)
                    Text("الأجزاء").tag(1)
                    Text("صفحة").tag(2)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal)

                if tab == 1 {
                    juzList
                } else if tab == 2 {
                    pageJump
                } else {
                    surahList
                }
            }
            .padding(.top, 12)
            .background(AtharTheme.background)
            .navigationTitle("فهرس المصحف")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إغلاق") { dismiss() }
                }
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
        .preferredColorScheme(.light)
    }

    private var surahList: some View {
        List(store.surahs) { surah in
            Button {
                onSelectPage(surah.firstPage)
            } label: {
                HStack(spacing: 12) {
                    Text(QuranStore.arabicIndic(surah.number))
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(Color.white)
                        .frame(width: 36, height: 36)
                        .background(AtharTheme.navy)
                        .clipShape(Circle())
                    VStack(alignment: .leading, spacing: 2) {
                        Text(surah.name)
                            .font(.custom("ScheherazadeNew-Regular", size: 17))
                            .foregroundStyle(AtharTheme.navy)
                        Text("\(surah.englishName) · \(QuranStore.arabicIndic(surah.ayahCount)) آية")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    Text("صفحة \(QuranStore.arabicIndic(surah.firstPage))")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
            }
            .buttonStyle(.plain)
            .listRowBackground(Color.white)
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
    }

    private var juzList: some View {
        List(store.juzStarts) { start in
            Button {
                onSelectPage(start.page)
            } label: {
                HStack(spacing: 12) {
                    Text(QuranStore.arabicIndic(start.juz))
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(Color.white)
                        .frame(width: 36, height: 36)
                        .background(AtharTheme.gold)
                        .clipShape(Circle())
                    VStack(alignment: .leading, spacing: 2) {
                        Text("الجزء \(QuranStore.arabicIndic(start.juz))")
                            .font(.system(size: 17, weight: .semibold))
                            .foregroundStyle(AtharTheme.navy)
                        Text("يبدأ: \(start.surahName) · آية \(QuranStore.arabicIndic(start.inSurah))")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    Text("صفحة \(QuranStore.arabicIndic(start.page))")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
            }
            .buttonStyle(.plain)
            .listRowBackground(Color.white)
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
    }

    private var pageJump: some View {
        VStack(spacing: 16) {
            Text("اذهب إلى صفحة (١ – \(QuranStore.arabicIndic(QuranStore.totalPages)))")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            TextField("رقم الصفحة", text: $pageInput)
                .keyboardType(.numberPad)
                .multilineTextAlignment(.center)
                .font(.system(size: 22, weight: .semibold))
                .padding()
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
                .padding(.horizontal, 40)
            Button {
                if let page = Int(pageInput.filter { $0.isNumber }) {
                    onSelectPage(page)
                }
            } label: {
                Text("اذهب")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(Color.white)
                    .padding(.horizontal, 44)
                    .padding(.vertical, 13)
                    .background(AtharTheme.navy)
                    .clipShape(Capsule())
            }
            .disabled(Int(pageInput.filter { $0.isNumber }) == nil)
            Spacer()
        }
        .padding(.top, 24)
    }
}

// MARK: - Search sheet

private struct QuranSearchSheet: View {
    @ObservedObject var store: QuranStore
    let onSelect: (QuranAyah) -> Void

    @State private var query = ""
    @Environment(\.dismiss) private var dismiss

    private var results: [QuranAyah] { store.search(query) }

    var body: some View {
        NavigationStack {
            Group {
                if query.trimmingCharacters(in: .whitespaces).count < 2 {
                    ContentUnavailableView(
                        "ابحث في القرآن",
                        systemImage: "magnifyingglass",
                        description: Text("اكتب كلمة أو عبارة — البحث يتجاهل التشكيل.")
                    )
                } else if results.isEmpty {
                    ContentUnavailableView(
                        "لا نتائج",
                        systemImage: "text.magnifyingglass",
                        description: Text("جرّب كلمة أخرى أو تحقق من الإملاء.")
                    )
                } else {
                    List(results) { ayah in
                        Button {
                            onSelect(ayah)
                        } label: {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(ayah.displayText)
                                    .font(.custom("ScheherazadeNew-Regular", size: 17))
                                    .foregroundStyle(AtharTheme.navyDeep)
                                    .lineLimit(2)
                                    .multilineTextAlignment(.leading)
                                Text("\(ayah.reference) · صفحة \(QuranStore.arabicIndic(ayah.page))")
                                    .font(AtharFont.caption)
                                    .foregroundStyle(AtharTheme.muted)
                            }
                        }
                        .buttonStyle(.plain)
                        .listRowBackground(Color.white)
                    }
                    .listStyle(.plain)
                    .scrollContentBackground(.hidden)
                }
            }
            .background(AtharTheme.background)
            .navigationTitle("البحث")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $query, prompt: "ابحث عن آية…")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إغلاق") { dismiss() }
                }
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
        .preferredColorScheme(.light)
    }
}

// MARK: - Bookmarks sheet

private struct QuranBookmarksSheet: View {
    @ObservedObject var store: QuranStore
    let onSelect: (QuranAyah) -> Void

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Group {
                if store.bookmarkedAyahs.isEmpty {
                    ContentUnavailableView(
                        "لا علامات بعد",
                        systemImage: "bookmark",
                        description: Text("شغّل آية ثم اضغط زر العلامة في المشغّل لحفظها هنا.")
                    )
                } else {
                    List {
                        ForEach(store.bookmarkedAyahs) { ayah in
                            Button {
                                onSelect(ayah)
                            } label: {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(ayah.displayText)
                                        .font(.custom("ScheherazadeNew-Regular", size: 17))
                                        .foregroundStyle(AtharTheme.navyDeep)
                                        .lineLimit(2)
                                        .multilineTextAlignment(.leading)
                                    Text("\(ayah.reference) · صفحة \(QuranStore.arabicIndic(ayah.page))")
                                        .font(AtharFont.caption)
                                        .foregroundStyle(AtharTheme.muted)
                                }
                            }
                            .buttonStyle(.plain)
                            .listRowBackground(Color.white)
                        }
                        .onDelete { offsets in
                            for offset in offsets {
                                store.toggleBookmark(global: store.bookmarkedAyahs[offset].global)
                            }
                        }
                    }
                    .listStyle(.plain)
                    .scrollContentBackground(.hidden)
                }
            }
            .background(AtharTheme.background)
            .navigationTitle("العلامات المرجعية")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إغلاق") { dismiss() }
                }
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
        .preferredColorScheme(.light)
    }
}

import SwiftUI

enum MushafFormat: String, CaseIterable {
    case madinah = "مصحف"
    case text = "نص قرآني"
    case translation = "ترجمة / نقل صوتي"
}

struct MushafView: View {
    @EnvironmentObject var store: AppStore
    @StateObject private var player = MurattalPlayer()
    @State private var page: Int = 1
    @State private var format: MushafFormat = .madinah
    @State private var showIndex = false
    @State private var showFormat = false
    @State private var hifzMode = false
    @State private var textSize: Double = 26

    var body: some View {
        GeometryReader { geo in
            let landscape = geo.size.width > geo.size.height
            ZStack(alignment: .bottom) {
                Theme.background.ignoresSafeArea()
                VStack(spacing: 10) {
                    topBar
                    if format == .madinah {
                        madinahPager(landscape: landscape)
                    } else {
                        textMode
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, player.currentGlobal == nil ? 112 : 178)
                if player.currentGlobal != nil { playerPill.padding(.bottom, 112) }
            }
        }
        .navigationBarHidden(true)
        .onAppear {
            page = store.mushafPage
            player.onAdvance = { g in
                if let item = QuranStore.ayah(global: g) { page = item.ayah.p }
            }
        }
        .onChange(of: page) { store.mushafPage = $0 }
        .sheet(isPresented: $showIndex) {
            MushafIndexView { p in page = p; showIndex = false }
                .environmentObject(store)
        }
        .sheet(isPresented: $showFormat) { formatSheet }
        .fullScreenCover(isPresented: $hifzMode) {
            HifzView(page: page)
                .environmentObject(store)
        }
    }

    private var topBar: some View {
        HStack(spacing: 10) {
            Button { showIndex = true } label: {
                Image(systemName: "list.bullet").frame(width: 48, height: 48)
                    .background(Theme.card).clipShape(Circle()).foregroundColor(Theme.navy)
            }.accessibilityLabel("فهرس السور والأجزاء")
            VStack(alignment: .leading, spacing: 2) {
                Text(QuranStore.page(page)?.surahName ?? "المصحف")
                    .font(.headline).foregroundColor(Theme.navy)
                if let p = QuranStore.page(page) {
                    Text("صفحة \(p.number) · جزء \(p.juz) · حزب \(p.hizb)")
                        .font(.footnote).foregroundColor(Theme.muted)
                }
            }
            Spacer()
            Button { hifzMode = true } label: {
                Image(systemName: "mic.fill").frame(width: 48, height: 48)
                    .background(Theme.navy).clipShape(Circle()).foregroundColor(.white)
            }.accessibilityLabel("وضع الحفظ والتسميع")
            Button { showFormat = true } label: {
                Image(systemName: "textformat.size").frame(width: 48, height: 48)
                    .background(Theme.card).clipShape(Circle()).foregroundColor(Theme.navy)
            }.accessibilityLabel("تنسيق المصحف")
        }
        .padding(.top, 8)
    }

    // MARK: Madinah pager: 1 page portrait, 2 pages landscape (book order)
    private func madinahPager(landscape: Bool) -> some View {
        TabView(selection: $page) {
            ForEach(QuranStore.pages.filter { abs($0.number - page) <= 2 }) { p in
                HStack(alignment: .top, spacing: 14) {
                    // In RTL book order the current (odd) page sits on the right.
                    pageView(p)
                    if landscape, let next = QuranStore.page(p.number + 1) {
                        pageView(next)
                    }
                }
                .tag(p.number)
                .padding(.vertical, 4)
            }
        }
        .tabViewStyle(.page(indexDisplayMode: .never))
        .environment(\.layoutDirection, .rightToLeft)
    }

    private func pageView(_ p: MushafPage) -> some View {
        GeometryReader { geo in
            ScrollView {
                VStack(spacing: 18) {
                    ForEach(Array(surahGroups(p).enumerated()), id: \.offset) { _, group in
                        if let first = group.first, first.startsSurah {
                            surahHeader(first.surahName)
                            if first.surahNumber != 1 && first.surahNumber != 9 {
                                Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ")
                                    .font(.custom("ScheherazadeNew", size: 26))
                                    .foregroundColor(Theme.navyDeep)
                                    .frame(maxWidth: .infinity, alignment: .center)
                            }
                        }
                        flowText(group, page: p, width: geo.size.width)
                    }
                    Spacer(minLength: 16)
                    Text("— \(p.number) —").font(.footnote).foregroundColor(Theme.muted)
                        .frame(maxWidth: .infinity, alignment: .center)
                }
                .padding(.horizontal, 22)
                .padding(.vertical, 20)
                .frame(maxWidth: .infinity, minHeight: geo.size.height, alignment: .top)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.white)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .shadow(color: Theme.navy.opacity(0.08), radius: 12, x: 0, y: 5)
    }

    /// Consecutive ayahs of one surah on the page, so each surah's text
    /// flows as one continuous Madinah paragraph under its header.
    private func surahGroups(_ p: MushafPage) -> [[PageAyah]] {
        var groups: [[PageAyah]] = []
        for item in p.items {
            if item.startsSurah || groups.isEmpty {
                groups.append([item])
            } else {
                groups[groups.count - 1].append(item)
            }
        }
        return groups
    }

    /// Natural Madinah page: one continuous, centered, large Scheherazade
    /// paragraph filling the page width, ayah markers inline. Each ayah
    /// is a link segment, so tapping it still plays from that ayah and
    /// the playing ayah stays highlighted in soft gold.
    private func flowText(_ group: [PageAyah], page p: MushafPage,
                          width: CGFloat) -> some View {
        let size = mushafFontSize(page: p, width: width)
        var attr = AttributedString()
        for item in group {
            var seg = AttributedString(
                item.ayah.t + " ﴿\(arabicNumber(item.ayah.n))﴾ ")
            seg.font = .custom("ScheherazadeNew", size: size)
            seg.foregroundColor = store.bookmarks.contains(item.ayah.g)
                ? Theme.gold : Theme.navyDeep
            seg.link = URL(string: "athar://ayah/\(item.ayah.g)")
            if player.currentGlobal == item.ayah.g {
                seg.backgroundColor = Theme.gold.opacity(0.22)
            }
            attr += seg
        }
        return Text(attr)
            .lineSpacing(size * 0.55)
            .multilineTextAlignment(.center)
            .tint(Theme.navyDeep)
            .frame(maxWidth: .infinity, alignment: .center)
            .environment(\.openURL, OpenURLAction { url in
                guard url.scheme == "athar", url.host == "ayah",
                      let g = Int(url.lastPathComponent) else { return .discarded }
                player.play(global: g, reciter: store.reciterID)
                return .handled
            })
            .accessibilityLabel("\(group.first?.surahName ?? "")، صفحة \(p.number)")
    }

    /// Large type that fills the page: scaled to page width, boosted on
    /// sparse pages (e.g. Al-Fatiha) so the page never looks empty.
    private func mushafFontSize(page p: MushafPage, width: CGFloat) -> CGFloat {
        var size = min(38, max(27, width / 12.5))
        let chars = p.items.reduce(0) { $0 + $1.ayah.t.count }
        if chars < 250 { size *= 1.25 } else if chars < 600 { size *= 1.12 }
        return min(46, size) * CGFloat(store.fontScale)
    }

    private func surahHeader(_ name: String) -> some View {
        Text("سورة \(name)")
            .font(.custom("ScheherazadeNew", size: 26).weight(.bold))
            .foregroundColor(.white)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 8)
            .background(Theme.navyDeep)
            .overlay(RoundedRectangle(cornerRadius: 10).stroke(Theme.gold, lineWidth: 1.5))
            .clipShape(RoundedRectangle(cornerRadius: 10))
    }

    // MARK: Text / translation modes
    private var textMode: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if format == .text {
                    HStack {
                        Text("حجم النص").foregroundColor(Theme.navy)
                        Slider(value: $textSize, in: 18...40).tint(Theme.navy)
                    }
                    .padding(16).atharCard()
                }
                if format == .translation && !store.translationOn {
                    VStack(spacing: 10) {
                        Image(systemName: "character.book.closed")
                            .font(.largeTitle).foregroundColor(Theme.periwinkle)
                        Text("الترجمة اختيارية ومطفأة افتراضيًا")
                            .font(.headline).foregroundColor(Theme.navy)
                        Text("فعّلها من ملفي ← الإعدادات. النص العربي يبقى هو الأساس دائمًا.")
                            .font(.subheadline).foregroundColor(Theme.muted)
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity).padding(28).atharCard()
                }
                if let p = QuranStore.page(page) {
                    ForEach(p.items) { item in
                        VStack(alignment: .leading, spacing: 6) {
                            Text("\(item.surahName) · آية \(item.ayah.n)")
                                .font(.footnote.weight(.bold)).foregroundColor(Theme.periwinkle)
                            Text(item.ayah.t)
                                .font(.custom("ScheherazadeNew", size: textSize))
                                .lineSpacing(10).foregroundColor(Theme.navyDeep)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(16).atharCard()
                        .onTapGesture {
                            player.play(global: item.ayah.g, reciter: store.reciterID)
                        }
                    }
                    HStack {
                        Button("الصفحة التالية") { if page < 604 { page += 1 } }
                        Spacer()
                        Button("الصفحة السابقة") { if page > 1 { page -= 1 } }
                    }
                    .font(.headline).foregroundColor(Theme.navy)
                    .padding(.vertical, 8)
                }
            }
            .padding(.horizontal, 20).padding(.bottom, 140).atharColumn()
        }
    }

    private var playerPill: some View {
        HStack(spacing: 14) {
            Button {
                if let g = player.currentGlobal, g > 1 {
                    player.play(global: g - 1, reciter: store.reciterID)
                }
            } label: { Image(systemName: "backward.fill") }
            Button { player.toggle() } label: {
                Image(systemName: player.isPlaying ? "pause.fill" : "play.fill")
                    .font(.title3)
            }
            Button {
                if let g = player.currentGlobal, g < 6236 {
                    player.play(global: g + 1, reciter: store.reciterID)
                }
            } label: { Image(systemName: "forward.fill") }
            VStack(alignment: .leading, spacing: 1) {
                Text(reciters.first { $0.id == store.reciterID }?.name ?? "مرتل")
                    .font(.footnote.weight(.bold)).foregroundColor(.white)
                Text("بث مباشر · يحتاج إنترنت")
                    .font(.caption2).foregroundColor(Theme.lavender)
            }
            Button {
                player.repeatAyah.toggle()
            } label: {
                Image(systemName: "repeat")
                    .foregroundColor(player.repeatAyah ? Theme.gold : .white)
            }
            .accessibilityLabel("تكرار الآية للحفظ")
            Button {
                if let g = player.currentGlobal { store.toggleBookmark(g) }
            } label: {
                let marked = player.currentGlobal.map {
                    store.bookmarks.contains($0) } == true
                Image(systemName: marked ? "bookmark.fill" : "bookmark")
                    .foregroundColor(marked ? Theme.gold : .white)
            }
            .accessibilityLabel("حفظ علامة عند الآية المشغلة")
            Button { player.stop() } label: { Image(systemName: "xmark") }
        }
        .foregroundColor(.white)
        .padding(.horizontal, 18).frame(minHeight: 58)
        .background(Theme.navyDeep.opacity(0.96))
        .clipShape(Capsule())
        .shadow(color: Theme.navy.opacity(0.3), radius: 16, x: 0, y: 6)
    }

    private var formatSheet: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("تنسيق المصحف").font(.title3.weight(.bold)).foregroundColor(Theme.navy)
            Text("وضع القراءة").font(.subheadline).foregroundColor(Theme.muted)
            ForEach(MushafFormat.allCases, id: \.self) { f in
                Button {
                    format = f; showFormat = false
                } label: {
                    HStack {
                        Image(systemName: format == f ? "largecircle.fill.circle" : "circle")
                            .foregroundColor(Theme.navy)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(f.rawValue).font(.headline).foregroundColor(Theme.navy)
                            Text(f == .madinah ? "المصحف المدني · ٦٠٤ صفحات"
                                 : f == .text ? "قابل لتغيير الحجم"
                                 : "اختيارية · مطفأة افتراضيًا")
                                .font(.footnote).foregroundColor(Theme.muted)
                        }
                        Spacer()
                    }
                    .padding(16).atharCard()
                }
            }
            Picker("القارئ", selection: $store.reciterID) {
                ForEach(reciters, id: \.id) { Text($0.name).tag($0.id) }
            }
            .pickerStyle(.menu).tint(Theme.navy)
            Spacer()
        }
        .padding(22)
        .background(Theme.background.ignoresSafeArea())
        .presentationDetents([.medium])
        .environment(\.layoutDirection, .rightToLeft)
    }

    private func arabicNumber(_ n: Int) -> String {
        let digits = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"]
        return String(n).map { digits[Int(String($0)) ?? 0] }.joined()
    }
}

struct MushafIndexView: View {
    @EnvironmentObject var store: AppStore
    @State private var query = ""
    @State private var mode = "السور"
    var goPage: (Int) -> Void

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass").foregroundColor(Theme.muted)
                    TextField("ابحث في آيات القرآن", text: $query)
                }
                .padding(.horizontal, 16).frame(minHeight: 52).atharCard()
                .padding(.horizontal, 20)
                if query.count >= 2 {
                    List(QuranStore.search(query)) { item in
                        Button { goPage(item.ayah.p) } label: {
                            VStack(alignment: .leading, spacing: 4) {
                                Text("\(item.surahName) · آية \(item.ayah.n) · صفحة \(item.ayah.p)")
                                    .font(.footnote.weight(.bold)).foregroundColor(Theme.periwinkle)
                                Text(item.ayah.t).lineLimit(2).foregroundColor(Theme.navyDeep)
                            }
                        }
                    }
                    .listStyle(.plain)
                } else {
                    Picker("", selection: $mode) {
                        Text("السور").tag("السور")
                        Text("الأجزاء").tag("الأجزاء")
                        Text("علاماتي").tag("علاماتي")
                    }
                    .pickerStyle(.segmented).padding(.horizontal, 20)
                    List {
                        if mode == "السور" {
                            ForEach(QuranStore.surahs, id: \.number) { surah in
                                Button { goPage(surah.ayahs.first?.p ?? 1) } label: {
                                    HStack {
                                        Text("\(surah.number). \(surah.name)")
                                            .foregroundColor(Theme.navy)
                                        Spacer()
                                        Text("صفحة \(surah.ayahs.first?.p ?? 1)")
                                            .font(.footnote).foregroundColor(Theme.muted)
                                    }
                                }
                            }
                        } else if mode == "الأجزاء" {
                            ForEach(1...30, id: \.self) { juz in
                                Button {
                                    if let p = QuranStore.pages.first(where: { $0.juz == juz }) {
                                        goPage(p.number)
                                    }
                                } label: {
                                    Text("الجزء \(juz)").foregroundColor(Theme.navy)
                                }
                            }
                        } else {
                            if store.bookmarks.isEmpty {
                                Text("لا علامات بعد — اضغط مطولًا على آية لحفظها")
                                    .foregroundColor(Theme.muted)
                            }
                            ForEach(store.bookmarks, id: \.self) { g in
                                if let item = QuranStore.ayah(global: g) {
                                    Button { goPage(item.ayah.p) } label: {
                                        VStack(alignment: .leading, spacing: 4) {
                                            Text("\(item.surahName) · آية \(item.ayah.n)")
                                                .font(.footnote.weight(.bold))
                                                .foregroundColor(Theme.periwinkle)
                                            Text(item.ayah.t).lineLimit(1)
                                                .foregroundColor(Theme.navyDeep)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    .listStyle(.plain)
                }
            }
            .padding(.top, 16)
            .background(Theme.background.ignoresSafeArea())
            .navigationTitle("فهرس المصحف")
            .navigationBarTitleDisplayMode(.inline)
        }
        .environment(\.layoutDirection, .rightToLeft)
    }
}

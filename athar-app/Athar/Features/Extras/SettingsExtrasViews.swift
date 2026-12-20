import SwiftUI
import MapKit
import CoreSpotlight
import UniformTypeIdentifiers
import UserNotifications

// MARK: - Appearance & accessibility settings (glass, font, grandparent, English)

public struct AppearanceSettingsView: View {
    @AppStorage(AtharSettingsKeys.glassAmount) private var glassRaw = GlassAmount.medium.rawValue
    @AppStorage(AtharSettingsKeys.fontScale) private var fontScale = 1.0
    @AppStorage(AtharSettingsKeys.grandparent) private var grandparent = false
    @AppStorage(AtharSettingsKeys.englishUI) private var englishUI = false
    @AppStorage(AtharSettingsKeys.tafsirOn) private var tafsirOn = false
    @AppStorage(AtharSettingsKeys.translationOn) private var translationOn = false
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                GlassHeader(title: "المظهر والزجاج", subtitle: "شاشة زجاجية سائلة بألوان أَثَر")
                VStack(alignment: .leading, spacing: 10) {
                    Text("كمية الزجاج").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Picker("كمية الزجاج", selection: $glassRaw) {
                        ForEach(GlassAmount.allCases, id: \.self) { Text($0.title).tag($0.rawValue) }
                    }.pickerStyle(.segmented)
                    Text("معاينة").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    HStack(spacing: 12) {
                        Image(systemName: "moon.stars.fill").foregroundStyle(AtharTheme.gold).font(.title2)
                        VStack(alignment: .leading) {
                            Text("بطاقة زجاجية").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            Text("هكذا تبدو البطاقات بالكمية المختارة").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(18).glassCard()
                }.padding(18).glassCard()
                VStack(alignment: .leading, spacing: 10) {
                    Text("حجم الخط: \(Int(fontScale * 100))٪").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Slider(value: $fontScale, in: 0.85...1.5, step: 0.05).tint(AtharTheme.gold)
                    Text("معاينة الخط: بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ")
                        .font(.system(size: 17 * fontScale, weight: .semibold))
                        .foregroundStyle(AtharTheme.navy)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(14).glassCard()
                    Toggle("وضع كبار السن (خط وأزرار أكبر)", isOn: $grandparent).tint(AtharTheme.gold)
                    Toggle("English interface (واجهة إنجليزية)", isOn: $englishUI).tint(AtharTheme.gold)
                    Text("تغيير اللغة يطبق على عناوين الواجهة الرئيسية، والمحتوى الديني يبقى بالعربية مع الترجمة الاختيارية.")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }.padding(18).glassCard()
                VStack(alignment: .leading, spacing: 10) {
                    Text("المصحف").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Toggle("إظهار التفسير الميسر", isOn: $tafsirOn).tint(AtharTheme.gold)
                    Toggle("إظهار الترجمة الإنجليزية", isOn: $translationOn).tint(AtharTheme.gold)
                }.padding(18).glassCard()
                Label("يعمل دون إنترنت: المصحف والتفسير والترجمة والأذكار والمواقيت مدمجة", systemImage: "wifi.slash")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.navy).padding(14).glassCard()
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("المظهر").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Home customization

public struct HomeCustomizeView: View {
    @AppStorage(AtharSettingsKeys.homeOrder) private var orderRaw = "prayer,wird,azkar,quick,daily"
    public init() {}
    private let names = ["prayer": "بطاقة الصلاة", "wird": "الورد اليومي", "azkar": "حالة الأذكار", "quick": "اختصارات سريعة", "daily": "آية وحديث اليوم"]
    private var items: [String] { orderRaw.split(separator: ",").map(String.init) }
    public var body: some View {
        List {
            Section("رتّب أقسام الرئيسية") {
                ForEach(items, id: \.self) { item in
                    Label(names[item] ?? item, systemImage: "line.3.horizontal")
                }
                .onMove { from, to in
                    var list = items; list.move(fromOffsets: from, toOffset: to)
                    orderRaw = list.joined(separator: ",")
                }
            }
        }
        .environment(\.editMode, .constant(.active))
        .navigationTitle("تخصيص الرئيسية").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Unified search (Quran + names + tools)

public struct UnifiedSearchView: View {
    @State private var query = ""
    @StateObject private var store = QuranStore.shared
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                GlassHeader(title: "بحث شامل", subtitle: "آيات وأدوات في مكان واحد")
                TextField("ابحث…", text: $query).textFieldStyle(.roundedBorder)
                if query.count >= 2 {
                    Text("من المصحف").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    ForEach(store.search(query, limit: 20)) { ayah in
                        NavigationLink { AyahDetailView(ayah: ayah) } label: {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(ayah.reference).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                                Text(ayah.displayText).lineLimit(2).foregroundStyle(AtharTheme.navy)
                            }.frame(maxWidth: .infinity, alignment: .leading).padding(14).glassCard()
                        }.buttonStyle(.plain)
                    }
                }
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("بحث").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Daily digest

public struct DailyDigestView: View {
    @StateObject private var store = QuranStore.shared
    public init() {}
    private var ayah: QuranAyah? {
        guard !store.allAyahs.isEmpty else { return nil }
        let day = Calendar.current.ordinality(of: .day, in: .year, for: Date()) ?? 1
        return store.allAyahs[(day * 37) % store.allAyahs.count]
    }
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                GlassHeader(title: "ملخص اليوم", subtitle: "آية وورد وتذكير")
                if let ayah {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("آية اليوم · \(ayah.reference)").font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                        Text(ayah.displayText).font(.custom("ScheherazadeNew-Regular", size: 26))
                            .foregroundStyle(AtharTheme.navy).lineSpacing(10)
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(18).glassCard()
                } else { SkeletonCard() }
                Label("أذكار الصباح والمساء من حصن المسلم", systemImage: "sun.max.fill")
                    .padding(14).glassCard()
                Label("وردك من المصحف: صفحة \(store.savedPage)", systemImage: "book.fill")
                    .padding(14).glassCard()
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("اليوم").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Adhan voices + sleep timer

public struct AdhanSettingsView: View {
    @StateObject private var player = AdhanPlayer.shared
    @AppStorage("athar.adhan.muezzin") private var muezzinID = "makkah"
    @AppStorage("athar.adhan.enabled") private var adhanEnabled = false
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                GlassHeader(title: "الأذان", subtitle: "أصوات مؤذنين ومؤقت نوم")
                Toggle("تشغيل الأذان مع التنبيه", isOn: $adhanEnabled).tint(AtharTheme.gold)
                    .padding(14).glassCard()
                ForEach(AdhanPlayer.muezzins) { muezzin in
                    HStack {
                        Text(muezzin.name).foregroundStyle(AtharTheme.navy)
                        Spacer()
                        if muezzinID == muezzin.id {
                            Image(systemName: "checkmark.circle.fill").foregroundStyle(AtharTheme.gold)
                        }
                        Button(player.isPlaying ? "إيقاف" : "استماع") {
                            muezzinID = muezzin.id
                            if player.isPlaying { player.stop() } else { player.play(muezzin) }
                        }.buttonStyle(.bordered).tint(AtharTheme.navy)
                    }.padding(14).glassCard()
                    .onTapGesture { muezzinID = muezzin.id }
                }
                VStack(alignment: .leading, spacing: 8) {
                    Text("مؤقت النوم").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Picker("مؤقت النوم", selection: $player.sleepMinutes) {
                        Text("إيقاف").tag(0); Text("١٠ دقائق").tag(10); Text("٣٠ دقيقة").tag(30); Text("ساعة").tag(60)
                    }.pickerStyle(.segmented)
                }.padding(16).glassCard()
                Text("الأذان يُبث من الإنترنت عند الاستماع؛ التنبيه المحلي يعمل دائمًا دون إنترنت.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("الأذان").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - City search for prayer + high latitude

public struct CitySearchView: View {
    @State private var query = ""
    @State private var results: [MKMapItem] = []
    @AppStorage(AtharStorage.latitude) private var latitude: Double = PrayerCalculator.alAin.latitude
    @AppStorage(AtharStorage.longitude) private var longitude: Double = PrayerCalculator.alAin.longitude
    @AppStorage("athar.prayer.cityName") private var cityName = "العين (الافتراضي)"
    @AppStorage("athar.prayer.highLatitude") private var highLatitude = "angle"
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                GlassHeader(title: "مدينة المواقيت", subtitle: "الحالية: \(cityName)")
                HStack {
                    TextField("ابحث عن مدينة…", text: $query).textFieldStyle(.roundedBorder)
                    Button("بحث") { search() }.buttonStyle(.borderedProminent).tint(AtharTheme.navy)
                }
                ForEach(results, id: \.self) { item in
                    Button {
                        latitude = item.placemark.coordinate.latitude
                        longitude = item.placemark.coordinate.longitude
                        cityName = item.name ?? "مدينة مختارة"
                        AtharHaptics.success()
                    } label: {
                        Label(item.name ?? "مكان", systemImage: "mappin.circle.fill")
                            .foregroundStyle(AtharTheme.navy)
                            .frame(maxWidth: .infinity, alignment: .leading).padding(14).glassCard()
                    }.buttonStyle(.plain)
                }
                VStack(alignment: .leading, spacing: 8) {
                    Text("خطوط العرض العالية").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Picker("القاعدة", selection: $highLatitude) {
                        Text("زاوية الشمس").tag("angle")
                        Text("منتصف الليل").tag("midnight")
                        Text("سُبع الليل").tag("seventh")
                    }.pickerStyle(.segmented)
                    Text("تُستخدم عندما لا تغيب الشمس أو لا يظهر الشفق في الصيف الشمالي.")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }.padding(16).glassCard()
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("المدينة").navigationBarTitleDisplayMode(.inline)
    }
    private func search() {
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = query
        MKLocalSearch(request: request).start { response, _ in
            DispatchQueue.main.async { results = response?.mapItems ?? [] }
        }
    }
}

// MARK: - Spotlight indexing (ayahs searchable from iOS search)

enum SpotlightIndexer {
    static func indexBookmarks() {
        let store = QuranStore.shared
        let items = store.bookmarkedAyahs.map { ayah -> CSSearchableItem in
            let attrs = CSSearchableItemAttributeSet(contentType: .text)
            attrs.title = "أَثَر · \(ayah.reference)"
            attrs.contentDescription = ayah.displayText
            return CSSearchableItem(uniqueIdentifier: "ayah-\(ayah.global)", domainIdentifier: "app.athar.noor", attributeSet: attrs)
        }
        CSSearchableIndex.default().indexSearchableItems(items) { _ in }
    }
}


// MARK: - Notifications center (21)

public struct NotificationsCenterView: View {
    @State private var pending: [UNNotificationRequest] = []
    @State private var authorized: Bool? = nil
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                GlassHeader(title: "مركز الإشعارات",
                            subtitle: "كل تنبيهاتك القادمة في مكان واحد")
                if authorized == false {
                    Label("إذن التنبيهات غير مفعّل — فعّله من إعدادات النظام لتصلك المواقيت والأذكار.",
                          systemImage: "bell.slash.fill")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.navy)
                        .padding(14).glassCard()
                }
                if pending.isEmpty {
                    Text("لا تنبيهات مجدولة الآن. فعّل تنبيهات الصلاة أو الأذكار وستظهر هنا.")
                        .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(18).glassCard()
                } else {
                    Text("مجدولة: \(pending.count)")
                        .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    ForEach(pending, id: \.identifier) { request in
                        HStack(spacing: 12) {
                            Image(systemName: "bell.fill")
                                .foregroundStyle(.white)
                                .frame(width: 44, height: 44)
                                .background(AtharTheme.navy).clipShape(Circle())
                            VStack(alignment: .leading, spacing: 2) {
                                Text(request.content.title.isEmpty ? "تنبيه أَثَر" : request.content.title)
                                    .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                                Text(request.content.body)
                                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                                    .lineLimit(2)
                            }
                            Spacer()
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(14).glassCard()
                    }
                }
            }
            .padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }
        .background(GlassBackground())
        .navigationTitle("الإشعارات").navigationBarTitleDisplayMode(.inline)
        .task {
            let center = UNUserNotificationCenter.current()
            let settings = await center.notificationSettings()
            authorized = settings.authorizationStatus == .authorized
                || settings.authorizationStatus == .provisional
            pending = await center.pendingNotificationRequests()
        }
    }
}

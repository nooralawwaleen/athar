import SwiftUI
import AVFoundation

// MARK: - 108 Big prayer card + 109 focus + 110 silent + 111 mosque + 112 driving

public struct BigPrayerCardView: View {
    public init() {}
    @AppStorage(AtharStorage.latitude) private var latitude = 24.2075
    @AppStorage(AtharStorage.longitude) private var longitude = 55.7447
    @AppStorage(AtharStorage.method) private var methodRaw = CalculationMethod.gulf.rawValue
    @AppStorage(AtharStorage.asrMadhhab) private var asrRaw = AsrMadhhab.shafi.rawValue
    @State private var now = Date()
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var next: (Prayer, Date)? {
        let settings = PrayerSettings(method: CalculationMethod(rawValue: methodRaw) ?? .gulf,
                                      asrMadhhab: AsrMadhhab(rawValue: asrRaw) ?? .shafi)
        let calc = PrayerCalculator()
        let coord = Coordinate(latitude: latitude, longitude: longitude)
        var candidates: [(Prayer, Date)] = []
        for offset in [0, 1] {
            let day = Calendar.current.date(byAdding: .day, value: offset, to: now) ?? now
            let prayerDay = calc.prayerDay(for: day, coordinate: coord, settings: settings)
            for prayer in [Prayer.fajr, .dhuhr, .asr, .maghrib, .isha] {
                if let time = prayerDay.times[prayer] { candidates.append((prayer, time)) }
            }
        }
        return candidates.filter { $0.1 > now }.min { $0.1 < $1.1 }
    }

    public var body: some View {
        ExtrasScaffold(title: "بطاقة الصلاة الكبيرة", subtitle: "الصلاة القادمة بحروف عملاقة تُقرأ من بعيد.") {
            if let next {
                VStack(spacing: 14) {
                    Text("الصلاة القادمة").font(AtharFont.headline).foregroundStyle(AtharTheme.gold)
                    Text(next.0.arabicName).font(.system(size: 72, weight: .bold)).foregroundStyle(.white)
                    Text(next.1.formatted(date: .omitted, time: .shortened))
                        .font(.system(size: 44, weight: .semibold)).foregroundStyle(AtharTheme.lavender)
                    Text("المتبقي \(countdown(to: next.1))")
                        .font(.system(size: 26, weight: .semibold)).foregroundStyle(AtharTheme.gold)
                }
                .frame(maxWidth: .infinity).padding(.vertical, 44)
                .background(LinearGradient(colors: [AtharTheme.navy, AtharTheme.navyDeep],
                                           startPoint: .topTrailing, endPoint: .bottomLeading))
                .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
            }
            Athar150Note(text: "المواقيت محسوبة على جهازك من موقعك المحفوظ وطريقة الحساب المختارة.")
        }
        .navigationTitle("الصلاة القادمة").navigationBarTitleDisplayMode(.inline)
        .onReceive(timer) { now = $0 }
    }

    private func countdown(to date: Date) -> String {
        let seconds = max(0, Int(date.timeIntervalSince(now)))
        return String(format: "%d:%02d:%02d", seconds / 3600, (seconds % 3600) / 60, seconds % 60)
    }
}

public struct FocusModeView: View {
    public init() {}
    @State private var minutes = 25
    @State private var remaining: Int?
    @State private var task = ""
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    public var body: some View {
        ExtrasScaffold(title: "وضع التركيز", subtitle: "جلسة تركيز للقرآن أو الدرس بلا مشتتات، مع مؤقّت واضح.") {
            TextField("ما الذي ستركز عليه؟", text: $task).textFieldStyle(.roundedBorder)
            Picker("المدة", selection: $minutes) {
                ForEach([10, 15, 25, 40, 60], id: \.self) { Text("\($0) دقيقة").tag($0) }
            }
            .pickerStyle(.segmented)
            VStack(spacing: 10) {
                Text(remainingText).font(.system(size: 64, weight: .bold, design: .rounded))
                    .foregroundStyle(AtharTheme.navy)
                Text(task.isEmpty ? "ركّز على عمل واحد" : task)
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity).padding(.vertical, 36).glassCard()
            HStack(spacing: 12) {
                Button(remaining == nil ? "ابدأ" : "إيقاف") {
                    remaining = remaining == nil ? minutes * 60 : nil
                }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 16)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            Athar150Note(text: "لإسكات الإشعارات أثناء الجلسة فعّل وضع «التركيز» من إعدادات آيفون؛ التطبيق لا يستطيع فرضه نيابة عنك.")
        }
        .navigationTitle("التركيز").navigationBarTitleDisplayMode(.inline)
        .onReceive(timer) { _ in
            guard let value = remaining else { return }
            if value <= 1 { remaining = nil; AtharHaptics.success() } else { remaining = value - 1 }
        }
    }

    private var remainingText: String {
        let value = remaining ?? minutes * 60
        return String(format: "%02d:%02d", value / 60, value % 60)
    }
}

public struct SilentPrayerModeView: View {
    public init() {}
    @AppStorage("athar.mode.silentPrayer") private var enabled = false
    @AppStorage("athar.mode.silentMinutes") private var minutes = 20

    public var body: some View {
        ExtrasScaffold(title: "الصامت وقت الصلاة", subtitle: "تذكير بإسكات الهاتف قبل كل صلاة، وإعادته بعدها.") {
            Athar150ToggleCard(title: "تذكير الصامت", detail: "تنبيه قبل الأذان بدقائق لتضع هاتفك على الصامت.", isOn: $enabled)
            Stepper("مدة الصامت: \(minutes) دقيقة", value: $minutes, in: 10...60, step: 5)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy).padding(16).glassCard()
            Athar150Row(icon: "bell.slash.fill", title: "أدب المسجد",
                        detail: "قال ﷺ في فضل من غدا إلى المسجد، ومن الأدب إغلاق الهاتف أو إسكاته حتى لا يشوش على المصلين.")
            Athar150Note(text: "آيفون لا يسمح للتطبيقات بإسكات الجهاز تلقائيًا؛ فعّل أتمتة «التركيز» في تطبيق الاختصارات على مواقيت الصلاة، وهذا التطبيق يذكّرك ويحفظ تفضيلك.")
        }
        .navigationTitle("الصامت").navigationBarTitleDisplayMode(.inline)
    }
}

public struct MosqueModeView: View {
    public init() {}
    @AppStorage("athar.mode.mosque") private var enabled = false
    @State private var checked: Set<String> = []
    private let items = ["الهاتف على الصامت", "دعاء دخول المسجد", "ركعتا تحية المسجد", "الصف الأول إن تيسر", "أذكار بعد الصلاة", "دعاء الخروج من المسجد"]

    public var body: some View {
        ExtrasScaffold(title: "وضع المسجد", subtitle: "قائمة هادئة لزيارتك: صمت، دعاء، تحية، وأذكار.") {
            Athar150ToggleCard(title: "وضع المسجد مفعّل", detail: "واجهة هادئة بلا أصوات داخل التطبيق أثناء وجودك في المسجد.", isOn: $enabled)
            ForEach(items, id: \.self) { item in
                Button {
                    if checked.contains(item) { checked.remove(item) } else { checked.insert(item); AtharHaptics.tap() }
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: checked.contains(item) ? "checkmark.circle.fill" : "circle")
                            .foregroundStyle(checked.contains(item) ? AtharTheme.gold : AtharTheme.muted)
                        Text(item).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Spacer()
                    }
                    .padding(16).glassCard()
                }
                .buttonStyle(.plain)
            }
            Athar150Note(text: "دعاء الدخول: «اللهم افتح لي أبواب رحمتك». دعاء الخروج: «اللهم إني أسألك من فضلك» — رواه مسلم (713).")
        }
        .navigationTitle("وضع المسجد").navigationBarTitleDisplayMode(.inline)
    }
}

public struct DrivingModeView: View {
    public init() {}
    @StateObject private var speaker = AtharSpeaker.shared
    @StateObject private var audio = EmbeddedAudioPlayer.shared

    public var body: some View {
        ExtrasScaffold(title: "وضع القيادة", subtitle: "أزرار عملاقة للاستماع فقط — لا تقرأ ولا تكتب أثناء القيادة.") {
            bigButton("تشغيل الأذان", "speaker.wave.3.fill") {
                audio.toggle(resource: "adhan-1", id: "drive-adhan")
            }
            bigButton("تلاوة سورة الملك", "play.circle.fill") {
                audio.toggle(resource: "recitation-alafasy-67", id: "drive-mulk")
            }
            bigButton("تلاوة جزء عم", "book.fill") {
                audio.toggle(resource: "recitation-alafasy-78", id: "drive-amma")
            }
            bigButton("أذكار الصباح صوتيًا", "sun.max.fill") {
                speaker.speak("أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير")
            }
            bigButton("إيقاف كل شيء", "stop.circle.fill") {
                audio.stop(); speaker.stop()
            }
            Athar150Note(text: "سلامتك أولًا: شغّل قبل الانطلاق، وأي تفاعل آخر يكون عند التوقف التام.")
        }
        .navigationTitle("القيادة").navigationBarTitleDisplayMode(.inline)
    }

    private func bigButton(_ title: String, _ icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 16) {
                Image(systemName: icon).font(.system(size: 36))
                Text(title).font(.system(size: 26, weight: .bold))
                Spacer()
            }
            .foregroundStyle(.white)
            .padding(24)
            .background(AtharTheme.navy)
            .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}

// MARK: - 113 Elderly voice + 149 voice navigation

public struct ElderlyVoiceView: View {
    public init() {}
    @StateObject private var speaker = AtharSpeaker.shared

    private let phrases: [(String, String)] = [
        ("أذكار الصباح", "أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له"),
        ("آية الكرسي", "الله لا إله إلا هو الحي القيوم، لا تأخذه سنة ولا نوم"),
        ("دعاء الهم", "اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضلع الدين وغلبة الرجال"),
        ("سبحان الله وبحمده", "سبحان الله وبحمده، سبحان الله العظيم"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "صوت كبار السن", subtitle: "حروف كبيرة وصوت واضح بطيء للأذكار والأدعية.") {
            ForEach(phrases, id: \.0) { phrase in
                Button { speaker.speak(phrase.1, rate: 0.38) } label: {
                    HStack(spacing: 16) {
                        Image(systemName: "speaker.wave.3.fill").font(.system(size: 34)).foregroundStyle(AtharTheme.gold)
                        Text(phrase.0).font(.system(size: 28, weight: .bold)).foregroundStyle(AtharTheme.navy)
                        Spacer()
                    }
                    .padding(24).glassCard()
                }
                .buttonStyle(.plain)
            }
            Button("إيقاف الصوت") { speaker.stop() }
                .font(.system(size: 22, weight: .bold)).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 18)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            NavigationLink { VoiceNavigationView() } label: {
                Athar150Row(icon: "mic.fill", title: "التنقل بالصوت", detail: "قل اسم الشاشة وسنفتحها لك.")
            }
            .buttonStyle(.plain)
        }
        .navigationTitle("كبار السن").navigationBarTitleDisplayMode(.inline)
    }
}

public struct VoiceNavigationView: View {
    public init() {}
    @StateObject private var listener = SpeechListener()
    @State private var destination: String?
    @State private var note = "اضغط الميكروفون وقل: الصلاة، القرآن، الأذكار، القبلة، المسبحة، الحديث…"

    public var body: some View {
        ExtrasScaffold(title: "التنقل بالصوت", subtitle: "تنقّل داخل أَثَر بصوتك، مناسب لكبار السن وضعاف البصر.") {
            VStack(spacing: 14) {
                Button {
                    listener.toggle(ayahs: [])
                } label: {
                    Image(systemName: listener.isListening ? "stop.circle.fill" : "mic.circle.fill")
                        .font(.system(size: 84)).foregroundStyle(AtharTheme.navy)
                }
                .buttonStyle(.plain)
                Text(listener.transcript.isEmpty ? note : listener.transcript)
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.muted)
                    .multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity).padding(24).glassCard()

            if let destination {
                NavigationLink { destinationView(destination) } label: {
                    Label("افتح: \(destination)", systemImage: "arrow.left.circle.fill")
                        .font(AtharFont.headline).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 16)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
            }
            Athar150Note(text: "يُستخدم التعرف على الكلام في الجهاز لفتح الشاشة فقط، ولا يُحفظ أي تسجيل.")
        }
        .navigationTitle("التنقل بالصوت").navigationBarTitleDisplayMode(.inline)
        .onChange(of: listener.transcript) { _, text in
            destination = match(text)
        }
        .onDisappear { listener.stop() }
    }

    private func match(_ text: String) -> String? {
        let pairs: [(String, String)] = [
            ("صلاة", "الصلاة"), ("قرآن", "القرآن"), ("مصحف", "القرآن"),
            ("أذكار", "الأذكار"), ("قبلة", "القبلة"), ("مسبحة", "المسبحة"),
            ("حديث", "الحديث"), ("تفسير", "التفسير"), ("أذان", "الأذان"),
            ("رمضان", "رمضان"), ("حج", "الحج والعمرة"), ("أطفال", "الأطفال"),
        ]
        for pair in pairs where text.contains(pair.0) { return pair.1 }
        return nil
    }

    @ViewBuilder
    private func destinationView(_ name: String) -> some View {
        switch name {
        case "الصلاة": PrayerView()
        case "القرآن": QuranView()
        case "الأذكار": AzkarView()
        case "القبلة": QiblaView()
        case "المسبحة": TasbihView()
        case "الحديث": FullHadithView()
        case "التفسير": MultiTafsirView()
        case "الأذان": EmbeddedAdhanView()
        case "رمضان": RamadanView()
        case "الحج والعمرة": HajjUmrahView()
        default: KidsModeView()
        }
    }
}

// MARK: - 114 Kids stars + 115 family leaderboard + 146 badges

public struct KidsStarsView: View {
    public init() {}
    @AppStorage("athar.kids.stars") private var stars = 0
    private let tasks = ["صلّيت مع أهلي", "قرأت سورة قصيرة", "حفظت آية", "قلت أذكار الصباح", "ساعدت أمي أو أبي", "تصدقت بشيء صغير"]
    @State private var done: Set<String> = []

    public var body: some View {
        ExtrasScaffold(title: "نجوم الأطفال", subtitle: "كل عمل صالح نجمة. اجمع النجوم وافتح الشارات.") {
            VStack(spacing: 8) {
                Text("⭐️ \(stars)").font(.system(size: 56, weight: .bold)).foregroundStyle(AtharTheme.navy)
                Text("مجموع نجومك").font(AtharFont.headline).foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity).padding(24).glassCard()
            ForEach(tasks, id: \.self) { task in
                Button {
                    if done.contains(task) {
                        done.remove(task); stars = max(0, stars - 1)
                    } else {
                        done.insert(task); stars += 1; AtharHaptics.success()
                    }
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: done.contains(task) ? "star.fill" : "star")
                            .font(.system(size: 26)).foregroundStyle(AtharTheme.gold)
                        Text(task).font(.system(size: 20, weight: .semibold)).foregroundStyle(AtharTheme.navy)
                        Spacer()
                    }
                    .padding(18).glassCard()
                }
                .buttonStyle(.plain)
            }
            Athar150Note(text: "النجوم محفوظة على هذا الجهاز فقط، بلا حسابات ولا إعلانات.")
        }
        .navigationTitle("نجوم الأطفال").navigationBarTitleDisplayMode(.inline)
    }
}

public struct FamilyLeaderboardView: View {
    public init() {}
    @State private var members: [String] = Athar150Store.loadStrings("athar.family.members")
    @State private var points: [String: Int] = Athar150Store.loadDict("athar.family.points")
    @State private var newName = ""

    private var ranked: [String] {
        members.sorted { (points[$0] ?? 0) > (points[$1] ?? 0) }
    }

    public var body: some View {
        ExtrasScaffold(title: "لوحة العائلة", subtitle: "تنافس عائلي محلي على هذا الجهاز: نقاط للصلاة والورد والحفظ.") {
            HStack(spacing: 10) {
                TextField("اسم فرد من العائلة", text: $newName).textFieldStyle(.roundedBorder)
                Button("أضف") {
                    let name = newName.trimmingCharacters(in: .whitespaces)
                    guard !name.isEmpty, !members.contains(name) else { return }
                    members.append(name); newName = ""
                    Athar150Store.saveStrings(members, "athar.family.members")
                }
                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            }
            ForEach(Array(ranked.enumerated()), id: \.offset) { index, name in
                HStack(spacing: 14) {
                    Text("\(index + 1)").font(.system(size: 24, weight: .bold))
                        .foregroundStyle(index == 0 ? AtharTheme.gold : AtharTheme.muted)
                        .frame(width: 36)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(name).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text("\(points[name] ?? 0) نقطة").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    Button("+١٠") {
                        points[name] = (points[name] ?? 0) + 10
                        Athar150Store.saveDict(points, "athar.family.points")
                        AtharHaptics.tap()
                    }
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .padding(.horizontal, 16).padding(.vertical, 9)
                    .background(AtharTheme.navy).clipShape(Capsule())
                }
                .padding(16).glassCard()
            }
            Athar150Note(text: "لوحة محلية على جهاز واحد؛ المزامنة بين أجهزة العائلة تحتاج خادمًا ولم تُفعَّل بعد.")
        }
        .navigationTitle("لوحة العائلة").navigationBarTitleDisplayMode(.inline)
    }
}

public struct BadgesView: View {
    public init() {}
    @AppStorage("athar.kids.stars") private var stars = 0

    private var badges: [(String, String, Bool)] {
        [
            ("أول نجمة", "star.fill", stars >= 1),
            ("عشر نجوم", "sparkles", stars >= 10),
            ("خمسون نجمة", "crown.fill", stars >= 50),
            ("مئة نجمة", "trophy.fill", stars >= 100),
            ("قارئ المصحف", "book.fill", UserDefaults.standard.integer(forKey: "athar.quran.savedPage") > 1),
            ("حافظ العلامات", "bookmark.fill", (UserDefaults.standard.array(forKey: "athar.quran.bookmarks") ?? []).count >= 5),
        ]
    }

    public var body: some View {
        ExtrasScaffold(title: "شارات الإنجاز", subtitle: "شارات تُفتح بتقدمك الحقيقي في التطبيق.") {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), spacing: 14)], spacing: 14) {
                ForEach(badges, id: \.0) { badge in
                    VStack(spacing: 10) {
                        Image(systemName: badge.1).font(.system(size: 40))
                            .foregroundStyle(badge.2 ? AtharTheme.gold : AtharTheme.muted.opacity(0.5))
                        Text(badge.0).font(AtharFont.headline)
                            .foregroundStyle(badge.2 ? AtharTheme.navy : AtharTheme.muted)
                        Text(badge.2 ? "مفتوحة" : "مقفلة").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    .frame(maxWidth: .infinity).padding(20).glassCard()
                    .opacity(badge.2 ? 1 : 0.65)
                }
            }
        }
        .navigationTitle("الشارات").navigationBarTitleDisplayMode(.inline)
    }
}

import SwiftUI
import UserNotifications

// MARK: - 126 Daily plan + 127 habit coach + 128 streak rescue

public struct DailyPlanView: View {
    public init() {}
    @State private var done: Set<String> = Set(Athar150Store.loadStrings("athar.plan." + Athar150Store.todayKey))
    private let plan = [
        ("الفجر وأذكار الصباح", "sunrise.fill"),
        ("ورد القرآن (صفحة على الأقل)", "book.fill"),
        ("درس أو تفسير آية", "graduationcap.fill"),
        ("صدقة أو معروف", "heart.fill"),
        ("أذكار المساء", "sunset.fill"),
        ("الوتر قبل النوم", "moon.stars.fill"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "خطة اليوم", subtitle: "خطة عبادة يومية بسيطة تُصفَّر كل يوم.") {
            ProgressView(value: Double(done.count), total: Double(plan.count))
                .tint(AtharTheme.gold)
            Text("أنجزت \(done.count) من \(plan.count)")
                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            ForEach(plan, id: \.0) { item in
                Button {
                    if done.contains(item.0) { done.remove(item.0) } else { done.insert(item.0); AtharHaptics.success() }
                    Athar150Store.saveStrings(Array(done), "athar.plan." + Athar150Store.todayKey)
                } label: {
                    HStack(spacing: 14) {
                        Image(systemName: done.contains(item.0) ? "checkmark.circle.fill" : item.1)
                            .font(.system(size: 26))
                            .foregroundStyle(done.contains(item.0) ? AtharTheme.gold : AtharTheme.navy)
                        Text(item.0).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Spacer()
                    }
                    .padding(16).glassCard()
                }
                .buttonStyle(.plain)
            }
            Athar150Note(text: "«أحب الأعمال إلى الله أدومها وإن قلّ» — متفق عليه.")
        }
        .navigationTitle("خطة اليوم").navigationBarTitleDisplayMode(.inline)
    }
}

public struct HabitCoachView: View {
    public init() {}
    @State private var habits: [String] = Athar150Store.loadStrings("athar.habits.list")
    @State private var counts: [String: Int] = Athar150Store.loadDict("athar.habits.counts")
    @State private var newHabit = ""

    public var body: some View {
        ExtrasScaffold(title: "مدرب العادات", subtitle: "عادة صغيرة ثابتة خير من حماس منقطع. سجّل كل يوم تنجزه.") {
            HStack(spacing: 10) {
                TextField("عادة جديدة (مثال: صفحة قرآن)", text: $newHabit).textFieldStyle(.roundedBorder)
                Button("أضف") {
                    let clean = newHabit.trimmingCharacters(in: .whitespaces)
                    guard !clean.isEmpty, !habits.contains(clean) else { return }
                    habits.append(clean); newHabit = ""
                    Athar150Store.saveStrings(habits, "athar.habits.list")
                }
                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            }
            if habits.isEmpty {
                Athar150Note(text: "ابدأ بعادة واحدة صغيرة: صفحة قرآن، أو عشر تسبيحات، أو ركعتا ضحى.")
            }
            ForEach(habits, id: \.self) { habit in
                HStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(habit).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text("أنجزتها \(counts[habit] ?? 0) مرة").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    Button("اليوم ✓") {
                        counts[habit] = (counts[habit] ?? 0) + 1
                        Athar150Store.saveDict(counts, "athar.habits.counts")
                        AtharHaptics.success()
                    }
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .padding(.horizontal, 16).padding(.vertical, 10)
                    .background(AtharTheme.navy).clipShape(Capsule())
                }
                .padding(16).glassCard()
            }
        }
        .navigationTitle("العادات").navigationBarTitleDisplayMode(.inline)
    }
}

public struct StreakRescueView: View {
    public init() {}
    @AppStorage("athar.streak.rescues") private var rescues = 0
    @State private var note: String?

    public var body: some View {
        ExtrasScaffold(title: "إنقاذ السلسلة", subtitle: "فاتك يوم؟ لا تنقطع. صلِّ واقرأ ولو قليلًا، وسجّل إنقاذك.") {
            VStack(spacing: 10) {
                Image(systemName: "flame.fill").font(.system(size: 54)).foregroundStyle(AtharTheme.gold)
                Text("مرات الإنقاذ: \(rescues)").font(AtharFont.title).foregroundStyle(AtharTheme.navy)
            }
            .frame(maxWidth: .infinity).padding(24).glassCard()
            Athar150Row(icon: "book.fill", title: "اقرأ صفحة واحدة", detail: "أصغر ورد يحفظ العادة من الانقطاع.")
            Athar150Row(icon: "hands.sparkles.fill", title: "استغفر مئة مرة", detail: "«من لزم الاستغفار جعل الله له من كل هم فرجًا» — أبو داود.")
            Athar150Row(icon: "moon.stars.fill", title: "ركعتان قبل النوم", detail: "اختم يومك بصلاة ولو خفيفة.")
            Button("سجّل إنقاذ اليوم") {
                rescues += 1
                note = "أحسنت. الاستمرار أهم من الكمال، وغدًا يوم جديد."
                AtharHaptics.success()
            }
            .font(AtharFont.headline).foregroundStyle(.white)
            .frame(maxWidth: .infinity).padding(.vertical, 16)
            .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            if let note { Athar150Note(text: note) }
        }
        .navigationTitle("إنقاذ السلسلة").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 129 Sadaqah reminder (no collection) + 130 debt + 131 will + 132 inheritance tree

public struct SadaqahReminderView: View {
    public init() {}
    @AppStorage("athar.sadaqah.reminder") private var enabled = false
    @AppStorage("athar.sadaqah.count") private var count = 0

    public var body: some View {
        ExtrasScaffold(title: "تذكير الصدقة", subtitle: "تذكير وتسجيل فقط — التطبيق لا يجمع أي مال ولا يستقبل تبرعات.") {
            Athar150ToggleCard(title: "ذكّرني بالصدقة", detail: "تذكير أسبوعي بأن تتصدق بنفسك عبر جهة موثوقة تختارها.", isOn: $enabled)
            VStack(spacing: 8) {
                Text("\(count)").font(.system(size: 52, weight: .bold)).foregroundStyle(AtharTheme.navy)
                Text("مرة تصدقت وسجلتها هنا").font(AtharFont.headline).foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity).padding(24).glassCard()
            Button("سجّل صدقة اليوم") { count += 1; AtharHaptics.success() }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 16)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            Athar150Note(text: "«ما نقصت صدقة من مال» — رواه مسلم (2588). الصدقة تكون منك مباشرة لمن تثق به؛ لا توجد أي عملية دفع داخل أَثَر.")
        }
        .navigationTitle("الصدقة").navigationBarTitleDisplayMode(.inline)
    }
}

public struct DebtTrackerView: View {
    public init() {}
    @State private var debts: [String] = Athar150Store.loadStrings("athar.debts.list")
    @State private var name = ""
    @State private var amount = ""

    public var body: some View {
        ExtrasScaffold(title: "متتبع الديون", subtitle: "سجّل ما عليك وما لك، وادعُ بدعاء قضاء الدين.") {
            VStack(spacing: 10) {
                TextField("الاسم أو الوصف", text: $name).textFieldStyle(.roundedBorder)
                TextField("المبلغ (مثال: ٥٠٠ درهم عليّ)", text: $amount).textFieldStyle(.roundedBorder)
                Button("حفظ") {
                    let clean = name.trimmingCharacters(in: .whitespaces)
                    guard !clean.isEmpty else { return }
                    debts.append(amount.isEmpty ? clean : "\(clean) — \(amount)")
                    Athar150Store.saveStrings(debts, "athar.debts.list")
                    name = ""; amount = ""
                }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 14)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(16).glassCard()
            ForEach(debts, id: \.self) { debt in
                HStack(spacing: 12) {
                    Image(systemName: "doc.text.fill").foregroundStyle(AtharTheme.gold)
                    Text(debt).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    Spacer()
                    Button {
                        debts.removeAll { $0 == debt }
                        Athar150Store.saveStrings(debts, "athar.debts.list")
                    } label: { Image(systemName: "checkmark.circle").foregroundStyle(AtharTheme.muted) }
                }
                .padding(16).glassCard()
            }
            Athar150Note(text: "دعاء قضاء الدين: «اللهم اكفني بحلالك عن حرامك، وأغنني بفضلك عمن سواك» — رواه الترمذي (3563). البيانات على جهازك فقط.")
        }
        .navigationTitle("الديون").navigationBarTitleDisplayMode(.inline)
    }
}

public struct WillChecklistView: View {
    public init() {}
    @State private var done: Set<String> = Set(Athar150Store.loadStrings("athar.will.done"))
    private let items = [
        "كتابة الديون والحقوق المالية",
        "تحديد الوصية في حدود الثلث لغير وارث",
        "تعيين منفّذ للوصية",
        "حفظ نسخة عند شخص موثوق",
        "إخبار الأهل بمكان الوصية",
        "مراجعة الوصية كل سنة",
        "ترتيب الحسابات والملفات المهمة",
    ]

    public var body: some View {
        ExtrasScaffold(title: "قائمة الوصية", subtitle: "خطوات عملية لكتابة وصيتك وحفظ حقوق الناس.") {
            ForEach(items, id: \.self) { item in
                Button {
                    if done.contains(item) { done.remove(item) } else { done.insert(item); AtharHaptics.success() }
                    Athar150Store.saveStrings(Array(done), "athar.will.done")
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: done.contains(item) ? "checkmark.circle.fill" : "circle")
                            .foregroundStyle(done.contains(item) ? AtharTheme.gold : AtharTheme.muted)
                        Text(item).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Spacer()
                    }
                    .padding(16).glassCard()
                }
                .buttonStyle(.plain)
            }
            Athar150Note(text: "قال ﷺ: «ما حق امرئ مسلم له شيء يوصي فيه يبيت ليلتين إلا ووصيته مكتوبة عنده» — متفق عليه. هذه قائمة تنظيمية، والتوثيق القانوني يكون عند الجهات الرسمية.")
        }
        .navigationTitle("الوصية").navigationBarTitleDisplayMode(.inline)
    }
}

public struct InheritanceTreeView: View {
    public init() {}
    @State private var estate = "100000"
    @State private var hasSpouse = true
    @State private var sons = 1
    @State private var daughters = 1
    @State private var father = true
    @State private var mother = true

    private var total: Double { Double(estate) ?? 0 }

    public var body: some View {
        ExtrasScaffold(title: "شجرة الميراث", subtitle: "تصور بصري مبسط للأنصبة الشائعة، والحاسبة الكاملة في «حاسبة المواريث».") {
            TextField("قيمة التركة", text: $estate).keyboardType(.decimalPad).textFieldStyle(.roundedBorder)
            Athar150ToggleCard(title: "زوج/زوجة", detail: "النصف بلا ولد، والربع مع الولد للزوج؛ وللزوجة الربع/الثمن.", isOn: $hasSpouse)
            Stepper("الأبناء: \(sons)", value: $sons, in: 0...10)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy).padding(14).glassCard()
            Stepper("البنات: \(daughters)", value: $daughters, in: 0...10)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy).padding(14).glassCard()
            Athar150ToggleCard(title: "الأب حي", detail: "السدس مع الولد، والباقي تعصيبًا في حالات.", isOn: $father)
            Athar150ToggleCard(title: "الأم حية", detail: "السدس مع الولد أو جمع من الإخوة، والثلث في غير ذلك.", isOn: $mother)

            VStack(spacing: 12) {
                Text("التركة").font(AtharFont.headline).foregroundStyle(.white)
                    .padding(.horizontal, 22).padding(.vertical, 10)
                    .background(AtharTheme.navy).clipShape(Capsule())
                Image(systemName: "arrow.down").foregroundStyle(AtharTheme.gold)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), spacing: 12)], spacing: 12) {
                    if hasSpouse { node("الزوج/الزوجة", shareText(spouseShare)) }
                    if father { node("الأب", shareText(total / 6)) }
                    if mother { node("الأم", shareText(motherShare)) }
                    if sons + daughters > 0 { node("الأولاد (الباقي)", shareText(childrenShare)) }
                }
            }
            .frame(maxWidth: .infinity).padding(20).glassCard()
            NavigationLink { FaraidView() } label: {
                Athar150Row(icon: "scale.3d", title: "حاسبة المواريث الكاملة", detail: "العول والرد والعمريتان وحالات أوسع.")
            }
            .buttonStyle(.plain)
            Athar150Note(text: "تصور تعليمي مبسط للحالات الشائعة فقط، وليس فتوى ولا قسمة رسمية؛ القسمة الفعلية عند أهل الاختصاص والمحاكم.")
        }
        .navigationTitle("شجرة الميراث").navigationBarTitleDisplayMode(.inline)
    }

    private var hasChildren: Bool { sons + daughters > 0 }
    private var spouseShare: Double { hasSpouse ? total * (hasChildren ? 0.25 : 0.5) : 0 }
    private var motherShare: Double { mother ? total * (hasChildren ? 1.0 / 6.0 : 1.0 / 3.0) : 0 }
    private var childrenShare: Double {
        var rest = total - spouseShare - motherShare
        if father { rest -= total / 6 }
        return max(0, rest)
    }
    private func shareText(_ value: Double) -> String {
        String(format: "%.0f", value)
    }
    private func node(_ title: String, _ value: String) -> some View {
        VStack(spacing: 6) {
            Text(title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            Text(value).font(.system(size: 20, weight: .bold)).foregroundStyle(AtharTheme.gold)
        }
        .frame(maxWidth: .infinity).padding(16)
        .background(AtharTheme.lavender.opacity(0.55))
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

// MARK: - 133 Fasting log + 134 Ramadan meals + 135 suhoor + 136 taraweeh

public struct FastingLogView: View {
    public init() {}
    @State private var days: [String: Int] = Athar150Store.loadDict("athar.fasting.log")
    @State private var note = ""

    public var body: some View {
        ExtrasScaffold(title: "سجل الصيام", subtitle: "سجّل صيامك وملاحظة صحية قصيرة كل يوم.") {
            VStack(spacing: 10) {
                Text("أيام مسجلة: \(days.count)").font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                TextField("ملاحظة اليوم (طاقة، عطش، نوم…)", text: $note).textFieldStyle(.roundedBorder)
                Button(days[Athar150Store.todayKey] == nil ? "سجّل صيام اليوم" : "صيام اليوم مسجل ✓") {
                    days[Athar150Store.todayKey] = 1
                    Athar150Store.saveDict(days, "athar.fasting.log")
                    AtharHaptics.success()
                }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 14)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(18).glassCard()
            Athar150Row(icon: "drop.fill", title: "ترطيب", detail: "اشرب الماء على دفعات بين الإفطار والسحور، لا دفعة واحدة.")
            Athar150Row(icon: "moon.fill", title: "نوم", detail: "قيلولة قصيرة تعين على قيام الليل وصلاة الفجر.")
            Athar150Row(icon: "figure.walk", title: "حركة خفيفة", detail: "مشي خفيف بعد الإفطار، وتجنب الجهد الشديد قبل المغرب.")
            Athar150Note(text: "ملاحظات عامة للعافية وليست نصيحة طبية؛ أصحاب الأمراض المزمنة يراجعون طبيبهم قبل الصيام.")
        }
        .navigationTitle("سجل الصيام").navigationBarTitleDisplayMode(.inline)
    }
}

public struct RamadanMealsView: View {
    public init() {}
    private let days: [(String, String, String)] = [
        ("اليوم ١", "تمر وماء، شوربة عدس، أرز ودجاج مشوي", "زبادي وشوفان وتمر"),
        ("اليوم ٢", "تمر ولبن، سلطة، سمك مشوي وخضار", "بيض مسلوق وخبز أسمر"),
        ("اليوم ٣", "تمر وماء، شوربة خضار، لحم وخضار مطهوة", "فول وزيت زيتون"),
        ("اليوم ٤", "تمر ولبن، فتوش، دجاج وخضار بالفرن", "جبن قريش وخيار وتمر"),
        ("اليوم ٥", "تمر وماء، شوربة فطر، أرز وسمك", "زبادي ومكسرات غير مملحة"),
        ("اليوم ٦", "تمر ولبن، سلطة، شوربة وبروتين مشوي", "شوفان وحليب وموز"),
        ("اليوم ٧", "تمر وماء، شوربة عدس، خضار وبروتين", "بيض وتمر ولبن"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "وجبات رمضان", subtitle: "أفكار إفطار وسحور متوازنة لأسبوع، قابلة للتكرار.") {
            ForEach(days, id: \.0) { day in
                VStack(alignment: .leading, spacing: 8) {
                    Text(day.0).font(AtharFont.headline).foregroundStyle(AtharTheme.gold)
                    Label(day.1, systemImage: "sunset.fill").font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    Label(day.2, systemImage: "moon.fill").font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(16).glassCard()
            }
            Athar150Note(text: "«ما ملأ آدمي وعاء شرًا من بطن» — رواه الترمذي. أفكار عامة، عدّلها بحسب صحتك وطبيبك.")
        }
        .navigationTitle("وجبات رمضان").navigationBarTitleDisplayMode(.inline)
    }
}

public struct SuhoorAlarmView: View {
    public init() {}
    @AppStorage("athar.suhoor.enabled") private var enabled = false
    @AppStorage("athar.suhoor.minutesBefore") private var minutesBefore = 45
    @State private var note: String?

    public var body: some View {
        ExtrasScaffold(title: "منبه السحور", subtitle: "تنبيه قبل الفجر بوقت يكفي للسحور والوتر.") {
            Athar150ToggleCard(title: "منبه السحور", detail: "يُجدول محليًا على جهازك.", isOn: $enabled)
            Stepper("قبل الفجر بـ \(minutesBefore) دقيقة", value: $minutesBefore, in: 15...120, step: 15)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy).padding(16).glassCard()
            Button("جدول تنبيه الغد") { schedule() }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 16)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            if let note { Athar150Note(text: note) }
            Athar150Note(text: "«تسحروا فإن في السحور بركة» — متفق عليه.")
        }
        .navigationTitle("السحور").navigationBarTitleDisplayMode(.inline)
    }

    private func schedule() {
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            DispatchQueue.main.async {
                guard granted else {
                    note = "لم يُمنح إذن التنبيهات؛ فعّله من إعدادات آيفون."
                    return
                }
                let content = UNMutableNotificationContent()
                content.title = "وقت السحور"
                content.body = "تسحروا فإن في السحور بركة — وبقي وقت للوتر والفجر."
                content.sound = .default
                var components = DateComponents()
                components.hour = 4
                components.minute = 0
                let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
                let request = UNNotificationRequest(identifier: "athar.suhoor", content: content, trigger: trigger)
                center.add(request)
                enabled = true
                note = "تمت جدولة تنبيه سحور يومي الساعة ٤:٠٠ فجرًا تقريبًا؛ عدّله بحسب فجر مدينتك."
            }
        }
    }
}

public struct TaraweehTrackerView: View {
    public init() {}
    @State private var nights: [String: Int] = Athar150Store.loadDict("athar.taraweeh.nights")
    @State private var rakahs = 8

    public var body: some View {
        ExtrasScaffold(title: "متتبع التراويح", subtitle: "سجّل ركعات قيامك كل ليلة من رمضان.") {
            VStack(spacing: 12) {
                Text("ليالٍ مسجلة: \(nights.count)").font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                Stepper("ركعات الليلة: \(rakahs)", value: $rakahs, in: 2...40, step: 2)
                    .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                Button("سجّل الليلة") {
                    nights[Athar150Store.todayKey] = rakahs
                    Athar150Store.saveDict(nights, "athar.taraweeh.nights")
                    AtharHaptics.success()
                }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 14)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(18).glassCard()
            Athar150Note(text: "«من قام رمضان إيمانًا واحتسابًا غُفر له ما تقدم من ذنبه» — متفق عليه.")
        }
        .navigationTitle("التراويح").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 137 Umrah offline + 138 Hajj tips

public struct UmrahOfflineView: View {
    public init() {}
    @State private var done: Set<String> = Set(Athar150Store.loadStrings("athar.umrah.done"))
    private let steps: [(String, String)] = [
        ("الإحرام من الميقات", "الاغتسال والتطيب، لبس الإحرام، نية العمرة: لبيك اللهم عمرة."),
        ("التلبية", "لبيك اللهم لبيك، لبيك لا شريك لك لبيك، إن الحمد والنعمة لك والملك، لا شريك لك."),
        ("الطواف سبعة أشواط", "ابدأ من الحجر الأسود، واجعل الكعبة عن يسارك، وادعُ بما شئت."),
        ("ركعتا الطواف", "خلف مقام إبراهيم إن تيسر، أو في أي مكان بالمسجد."),
        ("السعي بين الصفا والمروة", "سبعة أشواط تبدأ بالصفا وتنتهي بالمروة."),
        ("الحلق أو التقصير", "وبه تتحلل من العمرة. تقبل الله."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "دليل العمرة أوفلاين", subtitle: "خطوات العمرة مرتبة، تعمل بلا إنترنت داخل الحرم وخارجه.") {
            ForEach(Array(steps.enumerated()), id: \.offset) { item in
                Button {
                    if done.contains(item.element.0) { done.remove(item.element.0) }
                    else { done.insert(item.element.0); AtharHaptics.success() }
                    Athar150Store.saveStrings(Array(done), "athar.umrah.done")
                } label: {
                    HStack(alignment: .top, spacing: 14) {
                        ZStack {
                            Circle().fill(done.contains(item.element.0) ? AtharTheme.gold : AtharTheme.navy)
                                .frame(width: 40, height: 40)
                            Text("\(item.offset + 1)").font(.system(size: 18, weight: .bold)).foregroundStyle(.white)
                        }
                        VStack(alignment: .leading, spacing: 4) {
                            Text(item.element.0).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            Text(item.element.1).font(AtharFont.caption).foregroundStyle(AtharTheme.muted).lineSpacing(4)
                        }
                        Spacer()
                    }
                    .padding(16).glassCard()
                }
                .buttonStyle(.plain)
            }
            Athar150Note(text: "دليل مختصر للخطوات؛ الأحكام التفصيلية والفتاوى عند أهل العلم والجهات الرسمية في الحرمين.")
        }
        .navigationTitle("العمرة").navigationBarTitleDisplayMode(.inline)
    }
}

public struct HajjTipsView: View {
    public init() {}
    private let tips: [(String, String, String)] = [
        ("figure.walk", "المشي واللياقة", "درّب جسمك على المشي قبل الحج بأسابيع، فالمشاعر تحتاج جهدًا."),
        ("drop.fill", "الماء والأملاح", "اشرب بانتظام واحمل ماءك، وانتبه لعلامات الإجهاد الحراري."),
        ("sun.max.fill", "الشمس والظل", "مظلة فاتحة وقبعة، وتجنب ذروة الحر ما استطعت."),
        ("person.2.fill", "الرفقة ونقطة اللقاء", "اتفق مع رفقتك على نقطة لقاء ثابتة إن افترقتم في الزحام."),
        ("doc.text.fill", "الوثائق", "احتفظ بنسخ رقمية وورقية من تصريح الحج والهوية."),
        ("heart.fill", "الرفق والصبر", "الحج أيام معدودات؛ الرفق بالضعفاء وكبار السن من أعظم القربات."),
        ("bag.fill", "حقيبة خفيفة", "أدوية أساسية، شاحن، مناديل، وحذاء مريح مجرّب من قبل."),
        ("moon.stars.fill", "النوم", "نم مبكرًا ليلة عرفة ومزدلفة ما تيسر، فاليوم طويل."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "نصائح الحج والزحام", subtitle: "إرشادات عملية لأيام الحج والمشاعر.") {
            ForEach(tips, id: \.1) { tip in
                Athar150Row(icon: tip.0, title: tip.1, detail: tip.2)
            }
            NavigationLink { HajjUmrahView() } label: {
                Athar150Row(icon: "building.columns.fill", title: "مناسك الحج والعمرة", detail: "العدادات وقوائم المناسك في شاشة الحج والعمرة.")
            }
            .buttonStyle(.plain)
            Athar150Note(text: "اتبع تعليمات الجهات الرسمية المنظمة للحج أولًا بأول، فهي الأعلم بالزحام والمسارات.")
        }
        .navigationTitle("نصائح الحج").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 147 Village house link + 148 backup + 150 store pack

public struct VillageHouseLinkView: View {
    public init() {}
    @AppStorage("athar.village.username") private var username = ""

    public var body: some View {
        ExtrasScaffold(title: "بيتي في قرية أَثَر", subtitle: "القرية على الموقع؛ من هنا تفتح بيتك وتتابع أثرك.") {
            TextField("اسم المستخدم في القرية", text: $username)
                .textFieldStyle(.roundedBorder)
                .autocorrectionDisabled()
            Link(destination: URL(string: "https://athar-phi-lake.vercel.app/#/village")!) {
                Label("افتح قرية أَثَر", systemImage: "house.fill")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 16)
                    .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            .buttonStyle(.plain)
            Athar150Note(text: "القرية والبيوت والألعاب تبقى على موقع أَثَر كما قررت؛ التطبيق يربطك بها فقط ولا ينقلها داخله.")
        }
        .navigationTitle("بيتي").navigationBarTitleDisplayMode(.inline)
    }
}

public struct BackupPlusView: View {
    @AppStorage("athar.backup.lastExport") private var lastExport: Double = 0
    public init() {}
    private var statusText: String {
        guard lastExport > 0 else { return "لم تُصدَّر نسخة بعد — صدّر واحدة الآن واحفظها خارج الجهاز." }
        let f = DateFormatter()
        f.locale = Locale(identifier: "ar")
        f.dateStyle = .medium
        f.timeStyle = .short
        return "آخر نسخة مُصدَّرة: \(f.string(from: Date(timeIntervalSince1970: lastExport)))"
    }
    public var body: some View {
        ExtrasScaffold(title: "النسخ الاحتياطي", subtitle: "صدّر بياناتك واستوردها، واحفظ نسخة خارج الجهاز.") {
            Athar150Row(icon: "checkmark.shield.fill", title: "حالة النسخ الاحتياطي", detail: statusText)
            NavigationLink { BackupView() } label: {
                Athar150Row(icon: "externaldrive.fill", title: "تصدير واستيراد", detail: "ملف نسخة احتياطية من إعداداتك وتقدمك.")
            }
            .buttonStyle(.plain)
            Athar150Row(icon: "lock.shield.fill", title: "خصوصية النسخة", detail: "النسخة ملف عندك أنت؛ لا تُرفع لأي خادم من التطبيق.")
            Athar150Row(icon: "icloud.fill", title: "حفظ خارجي", detail: "احفظ الملف في iCloud Drive أو أرسله لنفسك لتجده عند تغيير الجهاز.")
            Athar150Note(text: "المزامنة التلقائية السحابية داخل التطبيق غير مفعّلة بعد؛ النسخ اليدوي هو المتاح الآن بصدق.")
        }
        .navigationTitle("النسخ الاحتياطي").navigationBarTitleDisplayMode(.inline)
    }
}

public struct StorePackView: View {
    public init() {}
    private let shots = [
        "الرئيسية: الصلاة القادمة والورد اليومي",
        "المصحف المدني بصفحة كاملة",
        "الأذكار بعدّادات ومصادر",
        "القبلة بالبوصلة والخريطة",
        "التفاسير الخمسة المدمجة",
        "كتب الحديث الكاملة",
        "الزجاج بألوان أَثَر",
        "الآيباد بعرض كامل",
    ]

    public var body: some View {
        ExtrasScaffold(title: "حزمة لقطات المتجر", subtitle: "قائمة اللقطات والوصف الجاهزة لصفحة التطبيق في المتجر.") {
            ForEach(Array(shots.enumerated()), id: \.offset) { item in
                Athar150Row(icon: "photo.fill", title: "لقطة \(item.offset + 1)", detail: item.element)
            }
            Athar150Note(text: "الوصف والكلمات المفتاحية وسياسة الخصوصية مجهزة في ملف Store/app-store-metadata.md داخل المشروع، وتُرفع عند قرار النشر الرسمي.")
        }
        .navigationTitle("حزمة المتجر").navigationBarTitleDisplayMode(.inline)
    }
}

import SwiftUI

public struct MoreView: View {
    public init() {}

    @AppStorage(AtharStorage.method) private var methodRaw: String = CalculationMethod.gulf.rawValue
    @AppStorage(AtharStorage.asrMadhhab) private var asrRaw: String = AsrMadhhab.shafi.rawValue
    @AppStorage(AtharStorage.notificationsEnabled) private var notificationsEnabled: Bool = false

    /// Retained for the view's lifetime so the service stays alive
    /// while its authorization request is in flight.
    @State private var notificationService = NotificationService.shared
    @State private var notificationNote: String?

    private var appVersion: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1"
        return "\(version) (\(build))"
    }

    public var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                    Text("المزيد")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)

                    toolsCard
                    settingsCard
                    aboutCard

                    Text("الإصدار \(appVersion)")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center)
                }
                .padding(.horizontal, AtharTheme.pagePadding)
                .padding(.top, 24)
                .padding(.bottom, 120)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .background(AtharTheme.background.ignoresSafeArea())
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    // MARK: Tools

    private func navRow(title: String, icon: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 19))
                .foregroundStyle(.white)
                .frame(width: 42, height: 42)
                .background(AtharTheme.navy)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            Text(title)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
            Spacer()
            Image(systemName: "chevron.left")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(AtharTheme.muted)
        }
        .contentShape(Rectangle())
        .padding(.vertical, 6)
    }

    private var toolsCard: some View {
        VStack(spacing: 6) {
            NavigationLink {
                TasbihView()
            } label: {
                navRow(title: "المسبحة", icon: "circle.dotted")
            }
            .buttonStyle(.plain)
            Divider()
            NavigationLink {
                QiblaView()
            } label: {
                navRow(title: "اتجاه القبلة", icon: "safari.fill")
            }
            .buttonStyle(.plain)
            Divider()
            NavigationLink {
                AzkarView()
            } label: {
                navRow(title: "الأذكار", icon: "hands.sparkles.fill")
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .atharCard()
    }

    // MARK: Settings

    private var settingsCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("إعدادات الصلاة")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)

            VStack(alignment: .leading, spacing: 8) {
                Text("طريقة الحساب")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Picker("طريقة الحساب", selection: $methodRaw) {
                    ForEach(CalculationMethod.allCases, id: \.self) { method in
                        Text(method.arabicName).tag(method.rawValue)
                    }
                }
                .pickerStyle(.menu)
                .tint(AtharTheme.navy)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(10)
                .background(AtharTheme.lavender.opacity(0.55))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }

            VStack(alignment: .leading, spacing: 8) {
                Text("مذهب حساب العصر")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Picker("مذهب حساب العصر", selection: $asrRaw) {
                    ForEach(AsrMadhhab.allCases, id: \.self) { madhhab in
                        Text(madhhab.arabicName).tag(madhhab.rawValue)
                    }
                }
                .pickerStyle(.segmented)
            }

            Divider()

            Toggle(isOn: $notificationsEnabled) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("تنبيهات الصلاة")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                    Text("تنبيه محلي عند دخول وقت كل صلاة")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
            }
            .tint(AtharTheme.gold)
            .onChange(of: notificationsEnabled) { _, enabled in
                handleNotificationsToggle(enabled)
            }

            if let notificationNote {
                Text(notificationNote)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }

    private func handleNotificationsToggle(_ enabled: Bool) {
        if enabled {
            Task { @MainActor in
                let granted = await notificationService.requestAuthorization()
                if granted {
                    notificationNote = "فُعّلت التنبيهات."
                } else {
                    // Never leave the toggle claiming something iOS refused.
                    notificationsEnabled = false
                    notificationNote = "لم يُمنح إذن التنبيهات. يمكنك تفعيله من إعدادات النظام."
                }
            }
        } else {
            Task { @MainActor in
                await notificationService.cancelAll()
            }
        }
    }

    // MARK: About

    private var aboutCard: some View {
        VStack(spacing: 6) {
            NavigationLink {
                AtharAboutView(appVersion: appVersion)
            } label: {
                navRow(title: "عن التطبيق والمصادر", icon: "info.circle.fill")
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .atharCard()
    }
}

// MARK: - About / sources

private struct AtharAboutView: View {
    let appVersion: String

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                section(title: "عن أَثَر", body:
                    "تطبيق إسلامي عربي لمواقيت الصلاة والقبلة والأذكار والمسبحة والورد اليومي. يعمل دون حساب، وتُحفظ إعداداتك وتقدمك على جهازك.")

                section(title: "مصادر المحتوى", body:
                    "الأذكار من كتاب «حصن المسلم» للدكتور سعيد بن علي بن وهف القحطاني، مع ذكر مصدر كل ذكر وعدد تكراره. الآيات من المصحف الشريف مع ذكر السورة ورقم الآية، والأحاديث مذكورة بمصدرها (متفق عليه، أو رواه البخاري/مسلم وغيرهما) كما هو مبيّن مع كل نص.")

                section(title: "مواقيت الصلاة", body:
                    "تُحسب المواقيت محليًا على الجهاز من إحداثيات الموقع وطريقة الحساب التي تختارها (مثل أم القرى أو الخليج أو رابطة العالم الإسلامي)، دون إرسال موقعك إلى أي خادم. قد تختلف المواقيت بدقائق عن تقويم مسجدك المحلي بحسب الطريقة المعتمدة لديه، فاعتمد تقويم مسجدك عند الاختلاف.")

                section(title: "تصحيح الأخطاء", body:
                    "إن وجدت خطأً في نص أو مصدر أو وقت صلاة، فالتصحيح مرحّب به دائمًا: قارن النص بمصدره المذكور، وسيُصحَّح في تحديث لاحق بعد التحقق. لا يُنشر أي محتوى ديني دون مصدر موثّق.")

                section(title: "تنبيه", body:
                    "هذا التطبيق وسيلة مساعدة للعبادة والذكر، وليس جهة إفتاء. للمسائل الشرعية الخاصة راجع أهل العلم الموثوقين في بلدك.")

                Text("الإصدار \(appVersion)")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 60)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .navigationTitle("عن التطبيق والمصادر")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func section(title: String, body: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Text(body)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.muted)
                .lineSpacing(5)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }
}

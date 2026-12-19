import SwiftUI

/// Three skippable pages. Nothing is granted or faked here: location and
/// notifications are requested only when the user taps those buttons, and
/// the result shown is the system's real answer.
public struct OnboardingView: View {
    private let onFinish: () -> Void

    public init(onFinish: @escaping () -> Void) {
        self.onFinish = onFinish
    }

    @State private var page: Int = 0
    @State private var locationRequested = false
    @State private var notificationsRequested = false
    @State private var notificationsGranted: Bool?

    /// Retained so the services stay alive while requests are in flight.
    @State private var locationService = LocationService()
    @State private var notificationService = NotificationService.shared

    @AppStorage(AtharStorage.method) private var methodRaw: String = CalculationMethod.gulf.rawValue
    @AppStorage(AtharStorage.notificationsEnabled) private var notificationsEnabled: Bool = false

    private let pageCount = 3

    public var body: some View {
        ZStack {
            AtharTheme.background.ignoresSafeArea()

            VStack(spacing: 16) {
                HStack {
                    Spacer()
                    Button("تخطي") { onFinish() }
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.muted)
                }
                .padding(.horizontal, AtharTheme.pagePadding)
                .padding(.top, 16)

                TabView(selection: $page) {
                    welcomePage.tag(0)
                    locationMethodPage.tag(1)
                    notificationsPage.tag(2)
                }
                .tabViewStyle(.page(indexDisplayMode: .always))
                .indexViewStyle(.page(backgroundDisplayMode: .always))

                Button {
                    if page < pageCount - 1 {
                        withAnimation { page += 1 }
                    } else {
                        onFinish()
                    }
                } label: {
                    Text(page < pageCount - 1 ? "التالي" : "ابدأ")
                        .font(AtharFont.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 16)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius,
                                                    style: .continuous))
                }
                .padding(.horizontal, AtharTheme.pagePadding)
                .padding(.bottom, 28)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .preferredColorScheme(.light)
    }

    // MARK: Pages

    private func pageShell(icon: String, title: String, body: String,
                           @ViewBuilder extra: () -> some View) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Image(systemName: icon)
                    .font(.system(size: 40))
                    .foregroundStyle(AtharTheme.gold)
                    .frame(width: 88, height: 88)
                    .background(AtharTheme.navy)
                    .clipShape(Circle())
                Text(title)
                    .font(AtharFont.largeTitle)
                    .foregroundStyle(AtharTheme.navy)
                Text(body)
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.muted)
                    .lineSpacing(6)
                extra()
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 48)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var welcomePage: some View {
        pageShell(
            icon: "moon.stars.fill",
            title: "مرحبًا بك في أَثَر",
            body: "مواقيت الصلاة، اتجاه القبلة، أذكار موثّقة بمصادرها من حصن المسلم، مسبحة، ووِرد يومي — كل ذلك بالعربية ومن اليمين إلى اليسار، دون حساب ودون إعلانات. تُحفظ إعداداتك وتقدمك على جهازك فقط."
        ) {
            Label("الواجهة بالعربية بالكامل", systemImage: "textformat")
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .atharCard()
        }
    }

    private var locationMethodPage: some View {
        pageShell(
            icon: "location.fill",
            title: "الموقع وطريقة الحساب",
            body: "تُحسب مواقيت الصلاة واتجاه القبلة من موقعك على الجهاز نفسه، ولا يُرسل موقعك إلى أي خادم. إن لم تمنح الإذن، يستخدم التطبيق العين كموقع افتراضي مبيّن بوضوح، ويمكنك تغيير طريقة الحساب في أي وقت من «المزيد»."
        ) {
            VStack(alignment: .leading, spacing: 14) {
                Button {
                    locationService.requestWhenInUseAuthorization()
                    locationRequested = true
                } label: {
                    Label(locationRequested ? "طُلب إذن الموقع" : "السماح بالموقع",
                          systemImage: "location.fill")
                        .font(AtharFont.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(AtharTheme.gold)
                        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius,
                                                    style: .continuous))
                }
                .disabled(locationRequested)

                VStack(alignment: .leading, spacing: 8) {
                    Text("طريقة حساب المواقيت")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                    Picker("طريقة حساب المواقيت", selection: $methodRaw) {
                        ForEach(CalculationMethod.allCases, id: \.self) { method in
                            Text(method.arabicName).tag(method.rawValue)
                        }
                    }
                    .pickerStyle(.menu)
                    .tint(AtharTheme.navy)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(10)
                    .background(Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    .shadow(color: AtharTheme.cardShadow, radius: 10, x: 0, y: 4)
                }
            }
        }
    }

    private var notificationsPage: some View {
        pageShell(
            icon: "bell.fill",
            title: "تنبيهات الصلاة",
            body: "يمكن للتطبيق تنبيهك محليًا عند دخول وقت كل صلاة. التنبيهات اختيارية تمامًا، ويمكنك تفعيلها أو إيقافها لاحقًا من «المزيد»."
        ) {
            VStack(alignment: .leading, spacing: 12) {
                Button {
                    requestNotifications()
                } label: {
                    Label(notificationsRequested ? "طُلب إذن التنبيهات" : "تفعيل التنبيهات",
                          systemImage: "bell.fill")
                        .font(AtharFont.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(AtharTheme.gold)
                        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius,
                                                    style: .continuous))
                }
                .disabled(notificationsRequested)

                if let granted = notificationsGranted {
                    Label(granted ? "فُعّلت التنبيهات" : "لم يُمنح الإذن — يمكنك تفعيله لاحقًا من الإعدادات",
                          systemImage: granted ? "checkmark.circle.fill" : "info.circle.fill")
                        .font(AtharFont.body)
                        .foregroundStyle(granted ? AtharTheme.gold : AtharTheme.muted)
                }
            }
        }
    }

    private func requestNotifications() {
        notificationsRequested = true
        Task { @MainActor in
            let granted = await notificationService.requestAuthorization()
            notificationsGranted = granted
            // Only record "enabled" when the system actually granted it.
            notificationsEnabled = granted
        }
    }
}

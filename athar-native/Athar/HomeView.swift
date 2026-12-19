import SwiftUI

struct HomeView: View {
    @EnvironmentObject var store: AppStore
    var goTab: (AtharTab) -> Void
    @State private var now = Date()
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var today: PrayerDay { PrayerCalculator.day(for: now) }
    private var next: PrayerDay.Entry {
        if let n = today.next(after: now) { return n }
        let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: now) ?? now
        return PrayerCalculator.day(for: tomorrow).entries[0]
    }
    private var hijri: String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .islamicUmmAlQura)
        f.locale = Locale(identifier: "ar")
        f.dateFormat = "EEEE، d MMMM yyyy"
        return f.string(from: now) + " هـ"
    }
    private func countdown(to date: Date) -> String {
        let s = max(0, Int(date.timeIntervalSince(now)))
        return String(format: "%02d:%02d:%02d", s / 3600, (s % 3600) / 60, s % 60)
    }
    private func timeText(_ date: Date) -> String {
        let f = DateFormatter(); f.locale = Locale(identifier: "ar")
        f.dateFormat = "h:mm a"; return f.string(from: date)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                header
                heroCard
                prayerGrid
                wirdCard
                SectionTitle(title: "عبادة اليوم")
                worshipGrid
                if store.ramadanPreview { ramadanBanner }
            }
            .padding(20)
            .padding(.bottom, 140)
            .atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationBarHidden(true)
        .onReceive(timer) { now = $0 }
    }

    private var header: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 4) {
                Text("السلام عليكم، \(store.userName)")
                    .font(.title2.weight(.bold)).foregroundColor(Theme.navy)
                Text("\(hijri) · العين، الإمارات")
                    .font(.subheadline).foregroundColor(Theme.muted)
            }
            Spacer()
            NavigationLink(value: "journal") {
                Image(systemName: "bell")
                    .frame(width: 48, height: 48)
                    .background(Theme.card).clipShape(Circle())
                    .foregroundColor(Theme.navy)
                    .shadow(color: Theme.navy.opacity(0.07), radius: 8, x: 0, y: 3)
            }
            .accessibilityLabel("دفتر الأدعية")
        }
    }

    private var heroCard: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("الصلاة القادمة").font(.subheadline.weight(.semibold))
                    .foregroundColor(Theme.periwinkle)
                Spacer()
                Image(systemName: next.symbol).foregroundColor(Theme.gold)
            }
            Text("صلاة \(next.name)").font(.title.weight(.bold)).foregroundColor(.white)
            Text(countdown(to: next.date))
                .font(.system(size: 44, weight: .bold, design: .rounded))
                .foregroundColor(.white)
                .monospacedDigit()
            Text("متبقّي على \(next.name) · \(timeText(next.date)) · العين")
                .font(.subheadline).foregroundColor(Theme.lavender)
        }
        .padding(22)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(LinearGradient(colors: [Theme.navy, Theme.navyDeep],
                                   startPoint: .topLeading, endPoint: .bottomTrailing))
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
        .shadow(color: Theme.navy.opacity(0.25), radius: 16, x: 0, y: 8)
    }

    private var prayerGrid: some View {
        // Adaptive: 3 columns on iPhone, one row of 6 on iPad.
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 110), spacing: 12)],
                  spacing: 12) {
            ForEach(today.entries) { entry in
                let isNext = entry.id == next.id && entry.date > now
                VStack(spacing: 5) {
                    Image(systemName: entry.symbol)
                        .foregroundColor(isNext ? Theme.gold : Theme.periwinkle)
                    Text(entry.name).font(.subheadline.weight(.bold))
                        .foregroundColor(isNext ? .white : Theme.navy)
                    Text(timeText(entry.date)).font(.footnote)
                        .foregroundColor(isNext ? Theme.lavender : Theme.muted)
                }
                .frame(maxWidth: .infinity).padding(.vertical, 14)
                .background(isNext ? Theme.navy : Theme.card)
                .clipShape(RoundedRectangle(cornerRadius: Theme.radius, style: .continuous))
                .shadow(color: Theme.navy.opacity(0.06), radius: 10, x: 0, y: 4)
            }
        }
    }

    private var wirdCard: some View {
        let done = wirdTasks.filter { store.wirdIsDone($0.id) }.count
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("وردك اليوم").font(.headline).foregroundColor(Theme.navy)
                Spacer()
                Text("\(done) من \(wirdTasks.count)")
                    .font(.subheadline).foregroundColor(Theme.muted)
            }
            ProgressView(value: Double(done), total: Double(wirdTasks.count))
                .tint(Theme.gold)
            Button {
                goTab(.worship)
            } label: {
                Text("أكمل وردك").font(.subheadline.weight(.bold))
                    .frame(maxWidth: .infinity, minHeight: 48)
                    .background(Theme.navy).foregroundColor(.white)
                    .clipShape(Capsule())
            }
        }
        .padding(18).atharCard()
    }

    private var worshipGrid: some View {
        // Adaptive: 2x2 on iPhone, one row of 4 on iPad.
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 160), spacing: 12)], spacing: 12) {
            worshipCard("القرآن", "المصحف · صفحة \(store.mushafPage)", "book.closed.fill") { goTab(.mushaf) }
            NavigationLink(value: "adhkar:morning") {
                worshipLabel("الأذكار", "الصباح والمساء", "sparkles")
            }
            NavigationLink(value: "qibla") {
                worshipLabel("القبلة", "٢٦٢° · العين", "location.north.line.fill")
            }
            worshipCard("المكتبة", "دروس وسيرة", "books.vertical.fill") { goTab(.learn) }
        }
    }

    private func worshipCard(_ t: String, _ s: String, _ icon: String,
                             action: @escaping () -> Void) -> some View {
        Button(action: action) { worshipLabel(t, s, icon) }
    }
    private func worshipLabel(_ t: String, _ s: String, _ icon: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: icon)
                .font(.title3).foregroundColor(Theme.navy)
                .frame(width: 48, height: 48)
                .background(Theme.lavender).clipShape(Circle())
            Text(t).font(.headline).foregroundColor(Theme.navy)
            Text(s).font(.footnote).foregroundColor(Theme.muted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16).atharCard()
    }

    private var ramadanBanner: some View {
        NavigationLink(value: "ramadan") {
            HStack {
                Image(systemName: "moon.stars.fill").foregroundColor(Theme.gold)
                Text("وضع رمضان (معاينة)").font(.headline).foregroundColor(.white)
                Spacer()
                Image(systemName: "chevron.left").foregroundColor(Theme.lavender)
            }
            .padding(18)
            .background(Theme.navyDeep)
            .clipShape(RoundedRectangle(cornerRadius: Theme.radius, style: .continuous))
        }
    }
}

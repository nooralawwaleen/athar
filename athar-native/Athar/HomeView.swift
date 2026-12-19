import SwiftUI

struct HomeView: View {
    @State private var now = Date()
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private var today: PrayerDay { PrayerCalculator.day(for: now) }
    private var next: PrayerDay.Entry? {
        today.next(after: now)
            ?? PrayerCalculator.day(for: now.addingTimeInterval(86400)).entries.first
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                header
                nextPrayerCard
                prayerGrid
                sectionGrid
            }
            .padding(20)
        }
        .background(Theme.background.ignoresSafeArea())
        .onReceive(timer) { now = $0 }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("السلام عليكم")
                        .font(.largeTitle.bold()).foregroundStyle(Theme.navy)
                    Text("نسأل الله أن يبارك يومك")
                        .font(.subheadline).foregroundStyle(Theme.muted)
                }
                Spacer()
                circleButton("magnifyingglass")
                circleButton("bell")
            }
            Text("\(weekday) · \(hijri) · العين")
                .font(.subheadline).foregroundStyle(Theme.muted)
        }
    }

    private func circleButton(_ symbol: String) -> some View {
        Button { Haptics.tap() } label: {
            Image(systemName: symbol)
                .frame(width: 44, height: 44)
                .background(Theme.card).clipShape(Circle())
                .foregroundStyle(Theme.navy)
        }
        .buttonStyle(.plain)
    }

    private var nextPrayerCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("الصلاة القادمة").font(.subheadline).foregroundStyle(Theme.muted)
                    Rectangle().fill(Theme.gold).frame(width: 36, height: 3)
                    Text(next.map { "صلاة \($0.name)" } ?? "")
                        .font(.title.bold()).foregroundStyle(Theme.navy)
                }
                Spacer()
                Image(systemName: "moon.stars")
                    .font(.system(size: 44)).foregroundStyle(Theme.navy)
            }
            Text(countdown)
                .font(.system(size: 44, weight: .bold, design: .rounded))
                .monospacedDigit().foregroundStyle(Theme.navy)
                .frame(maxWidth: .infinity)
            Text(next.map { "متبقّي على \($0.name)" } ?? "")
                .font(.footnote).foregroundStyle(Theme.muted)
                .frame(maxWidth: .infinity)
        }
        .padding(24).atharCard()
    }

    private var prayerGrid: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: 3), spacing: 12) {
            ForEach(today.entries) { entry in
                let isNext = entry.id == next?.id
                VStack(spacing: 6) {
                    Image(systemName: entry.symbol)
                        .foregroundStyle(isNext ? Theme.gold : Theme.navy)
                    Text(entry.name).font(.headline)
                    Text(entry.date, format: .dateTime.hour().minute())
                        .font(.subheadline).monospacedDigit()
                        .foregroundStyle(isNext ? .white.opacity(0.85) : Theme.muted)
                }
                .frame(maxWidth: .infinity).padding(.vertical, 16)
                .background(isNext ? Theme.navy : Theme.card)
                .foregroundStyle(isNext ? .white : Theme.navy)
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
            }
        }
    }

    private var sectionGrid: some View {
        LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
            sectionCard("القرآن", "book.closed")
            sectionCard("الأذكار", "sparkles")
            sectionCard("القبلة", "location.north.line")
            sectionCard("المكتبة", "books.vertical")
        }
    }

    private func sectionCard(_ title: String, _ symbol: String) -> some View {
        Button { Haptics.tap() } label: {
            VStack(spacing: 10) {
                Image(systemName: symbol).font(.title2).foregroundStyle(Theme.navy)
                Text(title).font(.headline).foregroundStyle(Theme.navy)
            }
            .frame(maxWidth: .infinity).padding(.vertical, 22).atharCard()
        }
        .buttonStyle(.plain)
    }

    private var countdown: String {
        guard let next else { return "--:--:--" }
        let s = max(0, Int(next.date.timeIntervalSince(now)))
        return String(format: "%02d:%02d:%02d", s / 3600, (s % 3600) / 60, s % 60)
    }

    private var weekday: String {
        let f = DateFormatter(); f.locale = Locale(identifier: "ar"); f.dateFormat = "EEEE"
        return f.string(from: now)
    }

    private var hijri: String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .islamicUmmAlQura)
        f.locale = Locale(identifier: "ar")
        f.dateFormat = "d MMMM yyyy هـ"
        return f.string(from: now)
    }
}

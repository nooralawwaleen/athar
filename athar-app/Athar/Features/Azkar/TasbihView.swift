import SwiftUI
import UIKit

public struct TasbihView: View {
    public init() {}

    private let presets = [
        "سبحان الله", "الحمد لله", "الله أكبر",
        "لا إله إلا الله", "أستغفر الله", "سبحان الله وبحمده",
        "اللهم صلِّ على محمد",
    ]

    @AppStorage("tasbih.dhikr") private var dhikr: String = "سبحان الله"
    @AppStorage("tasbih.goal") private var goal: Int = 33
    @AppStorage("tasbih.count") private var count: Int = 0
    @AppStorage("tasbih.countDate") private var countDate: String = ""
    /// JSON dictionary "yyyy-MM-dd" -> total taps that day.
    @AppStorage("tasbih.history") private var historyRaw: String = "{}"

    @State private var customDhikr: String = ""
    @State private var reachedGoal = false

    private var history: [String: Int] {
        (try? JSONDecoder().decode([String: Int].self,
                                   from: Data(historyRaw.utf8))) ?? [:]
    }

    private var todayTotal: Int { history[AtharStorage.dayKey()] ?? 0 }

    private var recentDays: [(day: String, total: Int)] {
        history.sorted { $0.key > $1.key }.prefix(7)
            .map { (day: $0.key, total: $0.value) }
    }

    private var fraction: Double {
        goal > 0 ? min(1, Double(count) / Double(goal)) : 0
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                Text("المسبحة")
                    .font(AtharFont.largeTitle)
                    .foregroundStyle(AtharTheme.navy)

                presetChips
                customRow
                goalPicker
                tapCircle

                if reachedGoal {
                    Label("بلغت الهدف \(goal) — تقبّل الله",
                          systemImage: "checkmark.seal.fill")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.gold)
                        .frame(maxWidth: .infinity, alignment: .center)
                }

                HStack(spacing: 14) {
                    Button {
                        count = 0
                        reachedGoal = false
                    } label: {
                        Label("تصفير العدّاد", systemImage: "arrow.counterclockwise")
                            .font(AtharFont.headline)
                            .foregroundStyle(AtharTheme.navy)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .atharCard()
                    }
                    .buttonStyle(.plain)
                }

                historyCard
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .onAppear {
            // A new day starts a fresh counter; history keeps past days.
            if countDate != AtharStorage.dayKey() {
                countDate = AtharStorage.dayKey()
                count = 0
                reachedGoal = false
            }
        }
    }

    private var presetChips: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 10) {
                ForEach(presets, id: \.self) { preset in
                    Button {
                        dhikr = preset
                        count = 0
                        reachedGoal = false
                    } label: {
                        Text(preset)
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(dhikr == preset ? .white : AtharTheme.navy)
                            .padding(.horizontal, 16)
                            .padding(.vertical, 10)
                            .background(dhikr == preset ? AtharTheme.navy : Color.white)
                            .clipShape(Capsule())
                            .shadow(color: AtharTheme.cardShadow, radius: 8, x: 0, y: 3)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.vertical, 2)
        }
    }

    private var customRow: some View {
        HStack(spacing: 10) {
            TextField("ذكر مخصص…", text: $customDhikr)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .padding(14)
                .atharCard()
            Button("استخدام") {
                let trimmed = customDhikr.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !trimmed.isEmpty else { return }
                dhikr = trimmed
                count = 0
                reachedGoal = false
                customDhikr = ""
            }
            .font(AtharFont.headline)
            .foregroundStyle(.white)
            .padding(.horizontal, 18)
            .padding(.vertical, 14)
            .background(AtharTheme.gold)
            .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
        }
    }

    private var goalPicker: some View {
        HStack {
            Text("الهدف")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Spacer()
            Picker("الهدف", selection: $goal) {
                Text("33").tag(33)
                Text("100").tag(100)
            }
            .pickerStyle(.segmented)
            .frame(maxWidth: 220)
        }
        .padding(16)
        .atharCard()
        .onChange(of: goal) { _, _ in reachedGoal = count >= goal }
    }

    private var tapCircle: some View {
        Button {
            tap()
        } label: {
            ZStack {
                Circle()
                    .stroke(AtharTheme.lavender, lineWidth: 14)
                Circle()
                    .trim(from: 0, to: fraction)
                    .stroke(AtharTheme.gold,
                            style: StrokeStyle(lineWidth: 14, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                Circle()
                    .fill(AtharTheme.navy)
                    .padding(22)
                VStack(spacing: 8) {
                    Text(dhikr)
                        .font(.system(size: 22, weight: .bold))
                        .foregroundStyle(.white)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 44)
                    Text("\(count)")
                        .font(.system(size: 52, weight: .bold).monospacedDigit())
                        .foregroundStyle(AtharTheme.gold)
                    Text("من \(goal) — اضغط للتسبيح")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.lavender)
                }
            }
            .frame(width: 300, height: 300)
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(dhikr)، العدّاد \(count) من \(goal)")
        .accessibilityHint("اضغط لزيادة العدّاد")
    }

    private var historyCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("سجل التسبيح")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("اليوم: \(todayTotal)")
                    .font(.system(size: 15, weight: .bold).monospacedDigit())
                    .foregroundStyle(AtharTheme.gold)
            }
            if recentDays.isEmpty {
                Text("لا يوجد سجل بعد — ابدأ التسبيح وسيُحفظ مجموع كل يوم هنا.")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.muted)
            } else {
                ForEach(recentDays, id: \.day) { entry in
                    HStack {
                        Text(entry.day == AtharStorage.dayKey() ? "اليوم" : entry.day)
                            .font(AtharFont.body)
                            .foregroundStyle(AtharTheme.navy)
                        Spacer()
                        Text("\(entry.total)")
                            .font(.system(size: 15, weight: .semibold).monospacedDigit())
                            .foregroundStyle(AtharTheme.muted)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }

    private func tap() {
        if countDate != AtharStorage.dayKey() {
            countDate = AtharStorage.dayKey()
            count = 0
            reachedGoal = false
        }
        count += 1
        UIImpactFeedbackGenerator(style: .light).impactOccurred()

        var updated = history
        updated[AtharStorage.dayKey(), default: 0] += 1
        if let data = try? JSONEncoder().encode(updated),
           let raw = String(data: data, encoding: .utf8) {
            historyRaw = raw
        }

        if count == goal {
            reachedGoal = true
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        }
    }
}

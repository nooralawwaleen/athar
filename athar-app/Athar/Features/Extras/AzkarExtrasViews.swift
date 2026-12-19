import SwiftUI
import AVFoundation
import UserNotifications

/// Azkar audio (Arabic TTS) + morning/evening reminder scheduling.
public struct AzkarAudioRemindersView: View {
    @AppStorage("athar.azkar.reminderMorning") private var morning = "06:00"
    @AppStorage("athar.azkar.reminderEvening") private var evening = "17:00"
    @State private var note: String?
    private let synthesizer = AVSpeechSynthesizer()
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                GlassHeader(title: "صوت وتذكير الأذكار", subtitle: "استمع وتذكّر صباحًا ومساءً")
                VStack(alignment: .leading, spacing: 10) {
                    Text("استمع لذكر").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    ForEach(["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ"], id: \.self) { dhikr in
                        HStack {
                            Text(dhikr).foregroundStyle(AtharTheme.navy)
                            Spacer()
                            Button { speak(dhikr) } label: { Image(systemName: "play.circle.fill").font(.title2) }
                                .tint(AtharTheme.gold)
                        }.padding(12).glassCard()
                    }
                }
                VStack(alignment: .leading, spacing: 12) {
                    Text("تذكيرات يومية").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    timeRow("أذكار الصباح", $morning)
                    timeRow("أذكار المساء", $evening)
                    Button("تفعيل التذكيرات") { schedule() }
                        .buttonStyle(.borderedProminent).tint(AtharTheme.navy)
                    if let note { Text(note).font(AtharFont.caption).foregroundStyle(AtharTheme.muted) }
                }.padding(18).glassCard()
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("الأذكار").navigationBarTitleDisplayMode(.inline)
    }
    private func timeRow(_ title: String, _ value: Binding<String>) -> some View {
        HStack {
            Text(title).foregroundStyle(AtharTheme.navy); Spacer()
            TextField("06:00", text: value).frame(width: 80).textFieldStyle(.roundedBorder)
                .keyboardType(.numbersAndPunctuation)
        }
    }
    private func speak(_ text: String) {
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "ar-SA")
        utterance.rate = 0.42
        synthesizer.speak(utterance)
    }
    private func schedule() {
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            DispatchQueue.main.async {
                guard granted else { note = "لم يُمنح إذن التنبيهات."; return }
                for (id, title, time) in [("azkar.morning", "أذكار الصباح", morning), ("azkar.evening", "أذكار المساء", evening)] {
                    let parts = time.split(separator: ":").compactMap { Int($0) }
                    guard parts.count == 2 else { continue }
                    var comps = DateComponents(); comps.hour = parts[0]; comps.minute = parts[1]
                    let content = UNMutableNotificationContent()
                    content.title = title; content.body = "حان وقت \(title) من حصن المسلم"; content.sound = .default
                    let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)
                    center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
                }
                note = "فُعّلت التذكيرات اليومية."
            }
        }
    }
}

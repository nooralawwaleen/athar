import SwiftUI

/// Sample skeletons only — Learn A / Worship C / Profile A shapes.
/// Full features come after the sample is approved.
struct LearnView: View {
    private let chips = ["الكل", "قرآن", "حديث", "سيرة", "فقه", "قصص"]
    private let lessons = ["مدخل إلى علوم القرآن", "أسماء الله الحسنى", "سيرة النبي ﷺ", "فقه الطهارة"]
    var body: some View {
        NavigationStack {
            List {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack {
                        ForEach(chips, id: \.self) { chip in
                            Text(chip).padding(.horizontal, 16).padding(.vertical, 8)
                                .background(chip == "الكل" ? Theme.navy : Theme.card)
                                .foregroundStyle(chip == "الكل" ? .white : Theme.navy)
                                .clipShape(Capsule())
                        }
                    }
                }
                .listRowBackground(Color.clear)
                ForEach(lessons, id: \.self) { lesson in
                    Label(lesson, systemImage: "book").foregroundStyle(Theme.navy)
                }
            }
            .scrollContentBackground(.hidden)
            .background(Theme.background.ignoresSafeArea())
            .navigationTitle("تعلّم")
        }
    }
}

struct WorshipView: View {
    @State private var done: Set<String> = []
    private let wird = ["أذكار الصباح", "ورد القرآن", "أذكار المساء", "الاستغفار ١٠٠"]
    var body: some View {
        NavigationStack {
            List {
                Section("وردك اليوم") {
                    ForEach(wird, id: \.self) { item in
                        Button {
                            Haptics.tap()
                            if done.contains(item) { done.remove(item) } else { done.insert(item) }
                        } label: {
                            HStack {
                                Image(systemName: done.contains(item) ? "checkmark.circle.fill" : "circle")
                                    .foregroundStyle(done.contains(item) ? Theme.gold : Theme.muted)
                                Text(item).foregroundStyle(Theme.navy)
                            }
                        }
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .background(Theme.background.ignoresSafeArea())
            .navigationTitle("عبادة")
        }
    }
}

struct ProfileView: View {
    var body: some View {
        NavigationStack {
            List {
                HStack(spacing: 16) {
                    Image("CharacterExplorer")
                        .resizable().scaledToFit().frame(width: 72, height: 96)
                        .clipShape(Ellipse())
                    VStack(alignment: .leading, spacing: 4) {
                        Text("ضيف").font(.title2.bold()).foregroundStyle(Theme.navy)
                        Text("مبتدئ · XP 0").font(.subheadline).foregroundStyle(Theme.gold)
                    }
                    Spacer()
                    Button("تعديل") { Haptics.tap() }
                }
                .listRowBackground(Theme.card)
                Label("التنبيهات والتذكير", systemImage: "bell")
                Label("كمية الزجاج", systemImage: "square.stack.3d.up")
                Label("حجم الخط", systemImage: "textformat.size")
                Label("عن أَثَر", systemImage: "info.circle")
            }
            .scrollContentBackground(.hidden)
            .background(Theme.background.ignoresSafeArea())
            .navigationTitle("ملفي")
        }
    }
}

import SwiftUI

/// Hifz listening (Tarteel-style): ayah text hidden behind faint lines in
/// place, circled markers visible; words reveal as the user recites into
/// the real microphone (SFSpeechRecognizer, Arabic). Manual reveal fallback.
struct HifzView: View {
    @EnvironmentObject var store: AppStore
    @Environment(\.dismiss) private var dismiss
    @StateObject private var listener = HifzListener()
    @State private var page: Int
    @State private var revealedWords: Int = 0
    @State private var peeked: Set<Int> = []

    init(page: Int) { _page = State(initialValue: page) }

    private var items: [PageAyah] { QuranStore.page(page)?.items ?? [] }
    private var allWords: [String] {
        items.flatMap { $0.ayah.t.split(separator: " ").map(String.init) }
    }

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            Theme.background.ignoresSafeArea()
            VStack(spacing: 12) {
                topBar
                ScrollView {
                    VStack(spacing: 16) {
                        ForEach(items) { item in
                            if item.startsSurah {
                                Text("سورة \(item.surahName)")
                                    .font(.custom("ScheherazadeNew", size: 24).weight(.bold))
                                    .foregroundColor(.white)
                                    .frame(maxWidth: .infinity).padding(.vertical, 8)
                                    .background(Theme.navyDeep)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                                if item.surahNumber != 1 && item.surahNumber != 9 {
                                    Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ")
                                        .font(.custom("ScheherazadeNew", size: 22))
                                        .foregroundColor(Theme.navyDeep)
                                }
                            }
                            hiddenAyah(item)
                        }
                        Text("— \(page) —").font(.footnote).foregroundColor(Theme.muted)
                    }
                    .padding(20)
                }
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                .shadow(color: Theme.navy.opacity(0.08), radius: 12, x: 0, y: 5)
                controls
            }
            .padding(16)
        }
        .environment(\.layoutDirection, .rightToLeft)
        .onChange(of: listener.transcript) { transcript in
            match(transcript)
        }
        .onDisappear { listener.stop() }
    }

    private var topBar: some View {
        HStack {
            Button { dismiss() } label: {
                Image(systemName: "xmark").frame(width: 48, height: 48)
                    .background(Theme.card).clipShape(Circle()).foregroundColor(Theme.navy)
            }.accessibilityLabel("إغلاق")
            VStack(alignment: .leading, spacing: 2) {
                Text("التسميع والحفظ").font(.headline).foregroundColor(Theme.navy)
                Text("الآيات المخفية: مفعّل · صفحة \(page)")
                    .font(.footnote).foregroundColor(Theme.muted)
            }
            Spacer()
            Text("\(revealedWords)/\(allWords.count) كلمة")
                .font(.footnote.weight(.bold)).foregroundColor(Theme.periwinkle)
        }
    }

    private func hiddenAyah(_ item: PageAyah) -> some View {
        let words = item.ayah.t.split(separator: " ").map(String.init)
        let start = wordOffset(of: item)
        let peek = peeked.contains(item.ayah.g)
        return Button {
            if peek { peeked.remove(item.ayah.g) } else { peeked.insert(item.ayah.g) }
        } label: {
            VStack(alignment: .trailing, spacing: 6) {
                // Words in place: revealed in navy, hidden as faint lines.
                Text(attributed(words: words, start: start, peek: peek))
                    .font(.custom("ScheherazadeNew", size: 26 * store.fontScale))
                    .lineSpacing(14)
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                Text("﴿\(item.ayah.n)﴾")
                    .font(.footnote).foregroundColor(Theme.gold)
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel("آية \(item.ayah.n) مخفية، اضغط للاطلاع")
    }

    private func attributed(words: [String], start: Int, peek: Bool) -> AttributedString {
        var result = AttributedString()
        for (i, word) in words.enumerated() {
            let revealed = peek || (start + i) < revealedWords
            var part = AttributedString(revealed ? word + " " : "ـــــ ")
            part.foregroundColor = revealed ? Theme.navyDeep : Theme.lavender
            result += part
        }
        return result
    }

    private func wordOffset(of item: PageAyah) -> Int {
        var offset = 0
        for other in items {
            if other.ayah.g == item.ayah.g { return offset }
            offset += other.ayah.t.split(separator: " ").count
        }
        return offset
    }

    private var controls: some View {
        VStack(spacing: 10) {
            if let error = listener.errorText {
                Text(error).font(.footnote).foregroundColor(.red)
                    .multilineTextAlignment(.center)
            }
            HStack(spacing: 16) {
                Button {
                    if page > 1 { page -= 1; reset() }
                } label: {
                    Image(systemName: "chevron.right").frame(width: 52, height: 52)
                        .background(Theme.card).clipShape(Circle()).foregroundColor(Theme.navy)
                }.accessibilityLabel("الصفحة السابقة")
                Button {
                    if listener.isListening { listener.stop() } else { listener.start() }
                } label: {
                    Image(systemName: listener.isListening ? "stop.fill" : "mic.fill")
                        .font(.title2).foregroundColor(.white)
                        .frame(width: 72, height: 72)
                        .background(listener.isListening ? Color.red : Color.green)
                        .clipShape(Circle())
                        .shadow(color: Color.green.opacity(0.5), radius: 14, x: 0, y: 4)
                }
                .accessibilityLabel(listener.isListening ? "إيقاف التسميع" : "ابدأ التسميع")
                Button {
                    if page < 604 { page += 1; reset() }
                } label: {
                    Image(systemName: "chevron.left").frame(width: 52, height: 52)
                        .background(Theme.card).clipShape(Circle()).foregroundColor(Theme.navy)
                }.accessibilityLabel("الصفحة التالية")
            }
            HStack(spacing: 12) {
                Button("إظهار كلمة") {
                    revealedWords = min(allWords.count, revealedWords + 1)
                }
                Button("إظهار آية") {
                    // reveal to end of current ayah
                    var acc = 0
                    for item in items {
                        acc += item.ayah.t.split(separator: " ").count
                        if acc > revealedWords { revealedWords = acc; break }
                    }
                }
                Button("إعادة") { reset() }
            }
            .font(.subheadline.weight(.semibold)).foregroundColor(Theme.navy)
            Text("اقرأ بصوتك وستظهر الكلمات في مكانها. دقة التعرف تعتمد على الجهاز والوضوح؛ الإظهار اليدوي متاح دائمًا.")
                .font(.caption).foregroundColor(Theme.muted)
                .multilineTextAlignment(.center)
        }
        .padding(.bottom, 8)
    }

    private func reset() {
        revealedWords = 0
        peeked = []
        listener.transcript = ""
    }

    /// Advance reveal while spoken words match the expected next words.
    private func match(_ transcript: String) {
        let spoken = QuranStore.normalize(transcript)
            .split(separator: " ").map(String.init)
        guard !spoken.isEmpty else { return }
        var idx = revealedWords
        // Look at the tail of the transcript for the next expected word.
        let expected = allWords.map { QuranStore.normalize($0) }
        var progress = true
        while progress && idx < expected.count {
            progress = false
            for word in spoken.suffix(6) {
                if word == expected[idx] {
                    idx += 1
                    progress = true
                    break
                }
            }
        }
        if idx > revealedWords {
            revealedWords = idx
            if idx >= allWords.count { Haptics.success() }
        }
    }
}

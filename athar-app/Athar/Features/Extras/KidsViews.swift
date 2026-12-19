import SwiftUI
import AVFoundation

private final class KidsSpeaker {
    static let shared = KidsSpeaker()
    private let synthesizer = AVSpeechSynthesizer()
    func speak(_ text: String) {
        synthesizer.stopSpeaking(at: .immediate)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "ar-SA")
            ?? AVSpeechSynthesisVoice(language: "ar")
        utterance.rate = 0.42
        utterance.pitchMultiplier = 1.1
        synthesizer.speak(utterance)
    }
}

private struct KidsLetter: Identifiable {
    let id: Int; let letter: String; let name: String; let example: String
}

private let kidsLetters: [KidsLetter] = [
    .init(id: 1, letter: "ا", name: "ألف", example: "أسد"), .init(id: 2, letter: "ب", name: "باء", example: "بطة"),
    .init(id: 3, letter: "ت", name: "تاء", example: "تفاح"), .init(id: 4, letter: "ث", name: "ثاء", example: "ثعلب"),
    .init(id: 5, letter: "ج", name: "جيم", example: "جمل"), .init(id: 6, letter: "ح", name: "حاء", example: "حصان"),
    .init(id: 7, letter: "خ", name: "خاء", example: "خبز"), .init(id: 8, letter: "د", name: "دال", example: "دجاجة"),
    .init(id: 9, letter: "ذ", name: "ذال", example: "ذئب"), .init(id: 10, letter: "ر", name: "راء", example: "رمان"),
    .init(id: 11, letter: "ز", name: "زاي", example: "زرافة"), .init(id: 12, letter: "س", name: "سين", example: "سمكة"),
    .init(id: 13, letter: "ش", name: "شين", example: "شمس"), .init(id: 14, letter: "ص", name: "صاد", example: "صقر"),
    .init(id: 15, letter: "ض", name: "ضاد", example: "ضفدع"), .init(id: 16, letter: "ط", name: "طاء", example: "طائرة"),
    .init(id: 17, letter: "ظ", name: "ظاء", example: "ظبي"), .init(id: 18, letter: "ع", name: "عين", example: "عنب"),
    .init(id: 19, letter: "غ", name: "غين", example: "غيمة"), .init(id: 20, letter: "ف", name: "فاء", example: "فراشة"),
    .init(id: 21, letter: "ق", name: "قاف", example: "قمر"), .init(id: 22, letter: "ك", name: "كاف", example: "كتاب"),
    .init(id: 23, letter: "ل", name: "لام", example: "ليمون"), .init(id: 24, letter: "م", name: "ميم", example: "موز"),
    .init(id: 25, letter: "ن", name: "نون", example: "نجمة"), .init(id: 26, letter: "ه", name: "هاء", example: "هلال"),
    .init(id: 27, letter: "و", name: "واو", example: "وردة"), .init(id: 28, letter: "ي", name: "ياء", example: "يد"),
]

private struct KidsSurah: Identifiable {
    let id: Int; let name: String; let text: String
}

private let kidsSurahs: [KidsSurah] = [
    .init(id: 1, name: "سورة الإخلاص",
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ"),
    .init(id: 2, name: "سورة الفلق",
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ"),
    .init(id: 3, name: "سورة الناس",
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ"),
    .init(id: 4, name: "سورة الكوثر",
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ۝ فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ"),
    .init(id: 5, name: "سورة العصر",
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ"),
    .init(id: 6, name: "سورة الفاتحة",
          text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ"),
]

private struct KidsQuestion: Identifiable {
    let id: Int; let question: String; let options: [String]; let correct: Int
}

private let kidsQuestions: [KidsQuestion] = [
    .init(id: 1, question: "من هو نبينا؟", options: ["محمد ﷺ", "موسى عليه السلام"], correct: 0),
    .init(id: 2, question: "كم عدد أركان الإسلام؟", options: ["ثلاثة", "خمسة"], correct: 1),
    .init(id: 3, question: "ما أول سورة في القرآن؟", options: ["الفاتحة", "البقرة"], correct: 0),
    .init(id: 4, question: "كم صلاة نصلي في اليوم؟", options: ["خمس صلوات", "صلاتان"], correct: 0),
    .init(id: 5, question: "في أي شهر نصوم؟", options: ["رمضان", "شعبان"], correct: 0),
    .init(id: 6, question: "ما لون الشمس؟", options: ["أصفر", "أزرق"], correct: 0),
    .init(id: 7, question: "كم عدد أصابع اليد الواحدة؟", options: ["أربعة", "خمسة"], correct: 1),
    .init(id: 8, question: "ماذا نقول قبل الأكل؟", options: ["بسم الله", "الحمد لله"], correct: 0),
]

private enum KidsSection: String, CaseIterable {
    case letters = "الحروف"
    case surahs = "قصار السور"
    case numbers = "الأرقام والألوان"
    case quiz = "العب واختبر"
    var icon: String {
        switch self {
        case .letters: return "textformat.abc"
        case .surahs: return "book.fill"
        case .numbers: return "123.rectangle.fill"
        case .quiz: return "star.fill"
        }
    }
}

public struct KidsModeView: View {
    public init() {}
    @State private var section: KidsSection = .letters
    @State private var selectedLetter: KidsLetter?
    @State private var quizIndex = 0
    @State private var quizScore = 0
    @State private var quizPicked: Int?
    @State private var quizFinished = false

    public var body: some View {
        ExtrasScaffold(title: "ركن الأطفال", subtitle: "تعلّم والعب: اضغط أي زر كبير واستمع!") {
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                ForEach(KidsSection.allCases, id: \.self) { item in
                    Button {
                        section = item
                        KidsSpeaker.shared.speak(item.rawValue)
                    } label: {
                        VStack(spacing: 10) {
                            Image(systemName: item.icon).font(.system(size: 34))
                            Text(item.rawValue).font(.system(size: 19, weight: .bold))
                        }
                        .foregroundStyle(section == item ? .white : AtharTheme.navy)
                        .frame(maxWidth: .infinity).padding(.vertical, 22)
                        .background(section == item ? AtharTheme.navy : Color.white)
                        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
                        .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
                    }.buttonStyle(.plain)
                }
            }

            switch section {
            case .letters: lettersSection
            case .surahs: surahsSection
            case .numbers: numbersSection
            case .quiz: quizSection
            }
        }
        .navigationTitle("ركن الأطفال").navigationBarTitleDisplayMode(.inline)
    }

    private var lettersSection: some View {
        VStack(spacing: 16) {
            if let selectedLetter {
                VStack(spacing: 6) {
                    Text(selectedLetter.letter)
                        .font(.system(size: 84, weight: .bold)).foregroundStyle(AtharTheme.navy)
                    Text("\(selectedLetter.name) — \(selectedLetter.example)")
                        .font(.system(size: 24, weight: .semibold)).foregroundStyle(AtharTheme.gold)
                }
                .frame(maxWidth: .infinity).padding(20).atharCard()
            }
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 12) {
                ForEach(kidsLetters) { item in
                    Button {
                        selectedLetter = item
                        KidsSpeaker.shared.speak("\(item.name). \(item.example)")
                    } label: {
                        Text(item.letter)
                            .font(.system(size: 40, weight: .bold))
                            .foregroundStyle(selectedLetter?.id == item.id ? .white : AtharTheme.navy)
                            .frame(maxWidth: .infinity).padding(.vertical, 16)
                            .background(selectedLetter?.id == item.id ? AtharTheme.gold : Color.white)
                            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .shadow(color: AtharTheme.cardShadow, radius: 10, x: 0, y: 4)
                    }.buttonStyle(.plain)
                }
            }
        }
    }

    private var surahsSection: some View {
        VStack(spacing: 14) {
            ForEach(kidsSurahs) { surah in
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Text(surah.name).font(.system(size: 22, weight: .bold))
                            .foregroundStyle(AtharTheme.navy)
                        Spacer()
                        Button {
                            KidsSpeaker.shared.speak(surah.text.replacingOccurrences(of: "۝", with: ". "))
                        } label: {
                            Image(systemName: "speaker.wave.2.fill")
                                .font(.system(size: 22)).foregroundStyle(.white)
                                .frame(width: 52, height: 52)
                                .background(AtharTheme.gold).clipShape(Circle())
                        }.buttonStyle(.plain)
                    }
                    Text(surah.text).font(.system(size: 21))
                        .foregroundStyle(AtharTheme.navy).lineSpacing(10)
                }
                .padding(20).atharCard()
            }
        }
    }

    private var numbersSection: some View {
        VStack(spacing: 20) {
            Text("الأرقام من ١ إلى ١٠").font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                .frame(maxWidth: .infinity, alignment: .leading)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 5), spacing: 12) {
                ForEach(1...10, id: \.self) { number in
                    Button {
                        KidsSpeaker.shared.speak(
                            ["واحد", "اثنان", "ثلاثة", "أربعة", "خمسة",
                             "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"][number - 1])
                    } label: {
                        Text("\(number)").font(.system(size: 34, weight: .bold))
                            .foregroundStyle(AtharTheme.navy)
                            .frame(maxWidth: .infinity).padding(.vertical, 18)
                            .background(Color.white)
                            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .shadow(color: AtharTheme.cardShadow, radius: 10, x: 0, y: 4)
                    }.buttonStyle(.plain)
                }
            }
            Text("الألوان").font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                .frame(maxWidth: .infinity, alignment: .leading)
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                ForEach(colorItems) { item in
                    Button { KidsSpeaker.shared.speak(item.name) } label: {
                        HStack(spacing: 12) {
                            Circle().fill(item.color).frame(width: 44, height: 44)
                                .overlay(Circle().stroke(AtharTheme.lavender, lineWidth: 2))
                            Text(item.name).font(.system(size: 22, weight: .bold))
                                .foregroundStyle(AtharTheme.navy)
                            Spacer()
                        }
                        .padding(16).atharCard()
                    }.buttonStyle(.plain)
                }
            }
        }
    }

    private struct ColorItem: Identifiable {
        let id: String; let name: String; let color: Color
        init(_ name: String, _ color: Color) { id = name; self.name = name; self.color = color }
    }

    private var colorItems: [ColorItem] {
        [ColorItem("أحمر", .red), ColorItem("أزرق", .blue), ColorItem("أخضر", .green),
         ColorItem("أصفر", .yellow), ColorItem("برتقالي", .orange), ColorItem("بنفسجي", .purple),
         ColorItem("وردي", .pink), ColorItem("ذهبي", AtharTheme.gold)]
    }

    private var quizSection: some View {
        VStack(spacing: 16) {
            if quizFinished {
                VStack(spacing: 14) {
                    Image(systemName: "trophy.fill").font(.system(size: 56))
                        .foregroundStyle(AtharTheme.gold)
                    Text("أحسنت! نتيجتك \(quizScore) من \(kidsQuestions.count)")
                        .font(.system(size: 24, weight: .bold)).foregroundStyle(AtharTheme.navy)
                        .multilineTextAlignment(.center)
                    Button {
                        quizIndex = 0; quizScore = 0; quizPicked = nil; quizFinished = false
                    } label: {
                        Text("العب مرة أخرى").font(AtharFont.headline).foregroundStyle(.white)
                            .padding(.horizontal, 28).padding(.vertical, 14)
                            .background(AtharTheme.navy).clipShape(Capsule())
                    }.buttonStyle(.plain)
                }
                .frame(maxWidth: .infinity).padding(28).atharCard()
            } else {
                let question = kidsQuestions[quizIndex]
                VStack(alignment: .leading, spacing: 16) {
                    Text("سؤال \(quizIndex + 1) من \(kidsQuestions.count) • النقاط \(quizScore)")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    HStack {
                        Text(question.question)
                            .font(.system(size: 26, weight: .bold)).foregroundStyle(AtharTheme.navy)
                        Spacer()
                        Button { KidsSpeaker.shared.speak(question.question) } label: {
                            Image(systemName: "speaker.wave.2.fill")
                                .font(.system(size: 20)).foregroundStyle(.white)
                                .frame(width: 48, height: 48)
                                .background(AtharTheme.periwinkle).clipShape(Circle())
                        }.buttonStyle(.plain)
                    }
                    ForEach(Array(question.options.enumerated()), id: \.offset) { index, option in
                        Button {
                            guard quizPicked == nil else { return }
                            quizPicked = index
                            if index == question.correct {
                                quizScore += 1
                                KidsSpeaker.shared.speak("أحسنت! إجابة صحيحة")
                            } else {
                                KidsSpeaker.shared.speak("حاول مرة أخرى في السؤال التالي")
                            }
                        } label: {
                            HStack {
                                Text(option).font(.system(size: 21, weight: .semibold))
                                Spacer()
                                if let quizPicked {
                                    Image(systemName: index == question.correct
                                          ? "checkmark.circle.fill"
                                          : (index == quizPicked ? "xmark.circle.fill" : "circle"))
                                }
                            }
                            .foregroundStyle(quizPicked == nil ? AtharTheme.navy : .white)
                            .padding(18).frame(maxWidth: .infinity)
                            .background(quizBackground(index: index, question: question))
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }.buttonStyle(.plain)
                    }
                    if quizPicked != nil {
                        Button {
                            if quizIndex + 1 >= kidsQuestions.count { quizFinished = true }
                            else { quizIndex += 1 }
                            quizPicked = nil
                        } label: {
                            Text(quizIndex + 1 >= kidsQuestions.count ? "النتيجة" : "السؤال التالي")
                                .font(AtharFont.headline).foregroundStyle(.white)
                                .frame(maxWidth: .infinity).padding(.vertical, 16)
                                .background(AtharTheme.navy)
                                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }.buttonStyle(.plain)
                    }
                }
                .padding(20).atharCard()
            }
        }
    }

    private func quizBackground(index: Int, question: KidsQuestion) -> Color {
        guard let quizPicked else { return AtharTheme.lavender.opacity(0.65) }
        if index == question.correct { return .green }
        if index == quizPicked { return .red }
        return AtharTheme.periwinkle
    }
}

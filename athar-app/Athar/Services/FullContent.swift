import Foundation
import AVFoundation
import SwiftUI

// MARK: - Improvements 101-150 shared services
// Full embedded content, size irrelevant per user instruction.
// Sources are stated in UI; selections are labelled honestly.

/// One embedded hadith row: [number, book, text] in bundled JSON.
struct FullHadith: Identifiable, Hashable {
    let number: Int
    let book: String
    let text: String
    var id: String { "\(book)-\(number)-\(text.prefix(24))" }
}

private enum JSONScalar: Decodable {
    case int(Int)
    case string(String)
    init(from decoder: Decoder) throws {
        let box = try decoder.singleValueContainer()
        if let value = try? box.decode(Int.self) {
            self = .int(value)
        } else {
            self = .string(try box.decode(String.self))
        }
    }
}

private struct FullHadithRow: Decodable {
    let number: Int
    let book: String
    let text: String
    init(from decoder: Decoder) throws {
        var box = try decoder.unkeyedContainer()
        number = try box.decode(Int.self)
        // book is Int for Bukhari/Muslim, String for Riyad.
        switch try box.decode(JSONScalar.self) {
        case .int(let value): book = "الكتاب \(value)"
        case .string(let value): book = value
        }
        text = try box.decode(String.self)
    }
}

enum FullHadithCollection: String, CaseIterable, Identifiable {
    case bukhari, muslim, riyad
    var id: String { rawValue }
    var title: String {
        switch self {
        case .bukhari: return "صحيح البخاري"
        case .muslim: return "صحيح مسلم"
        case .riyad: return "رياض الصالحين"
        }
    }
    var fileName: String {
        switch self {
        case .bukhari: return "hadith-bukhari"
        case .muslim: return "hadith-muslim"
        case .riyad: return "hadith-riyad"
        }
    }
    var sourceNote: String {
        switch self {
        case .bukhari: return "النص الكامل المدمج (٧٥٨٠ رواية) — مجموعة بيانات hadith-api المفتوحة."
        case .muslim: return "النص الكامل المدمج (٧٣٦٠ رواية) — مجموعة بيانات hadith-api المفتوحة."
        case .riyad: return "النص الكامل المدمج (١٨٩٦ حديثًا) — بيانات sunnah.com المنظمة."
        }
    }
}

final class FullHadithStore: ObservableObject {
    static let shared = FullHadithStore()
    @Published private(set) var loaded: [String: [FullHadith]] = [:]
    @Published private(set) var loading: Set<String> = []

    func load(_ collection: FullHadithCollection) {
        let key = collection.rawValue
        if loaded[key] != nil || loading.contains(key) { return }
        loading.insert(key)
        let file = collection.fileName
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var rows: [FullHadith] = []
            if let url = Bundle.main.url(forResource: file, withExtension: "json"),
               let data = try? Data(contentsOf: url),
               let decoded = try? JSONDecoder().decode([FullHadithRow].self, from: data) {
                rows = decoded.map { FullHadith(number: $0.number, book: $0.book, text: $0.text) }
            }
            DispatchQueue.main.async {
                self?.loaded[key] = rows
                self?.loading.remove(key)
            }
        }
    }
}

enum TafsirEdition: String, CaseIterable, Identifiable {
    case muyassar, jalalayn, waseet, baghawi, qurtubi
    var id: String { rawValue }
    var title: String {
        switch self {
        case .muyassar: return "التفسير الميسر"
        case .jalalayn: return "تفسير الجلالين"
        case .waseet: return "التفسير الوسيط"
        case .baghawi: return "تفسير البغوي"
        case .qurtubi: return "تفسير القرطبي"
        }
    }
    var fileName: String {
        switch self {
        case .muyassar: return "ar.muyassar"
        case .jalalayn: return "tafsir-jalalayn"
        case .waseet: return "tafsir-waseet"
        case .baghawi: return "tafsir-baghawi"
        case .qurtubi: return "tafsir-qurtubi"
        }
    }
}

final class MultiTafsirStore: ObservableObject {
    static let shared = MultiTafsirStore()
    @Published private(set) var loaded: [String: [String]] = [:]
    @Published private(set) var loading: Set<String> = []

    func load(_ edition: TafsirEdition) {
        let key = edition.rawValue
        if loaded[key] != nil || loading.contains(key) { return }
        loading.insert(key)
        let file = edition.fileName
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var texts: [String] = []
            if let url = Bundle.main.url(forResource: file, withExtension: "json"),
               let data = try? Data(contentsOf: url),
               let decoded = try? JSONDecoder().decode([String].self, from: data) {
                texts = decoded
            }
            DispatchQueue.main.async {
                self?.loaded[key] = texts
                self?.loading.remove(key)
            }
        }
    }

    func text(_ edition: TafsirEdition, global: Int) -> String? {
        guard let list = loaded[edition.rawValue], global >= 1, global <= list.count else { return nil }
        return list[global - 1]
    }
}

/// Embedded audio player (adhan + recitation bundled in the app).
final class EmbeddedAudioPlayer: NSObject, ObservableObject {
    static let shared = EmbeddedAudioPlayer()
    @Published private(set) var playingID: String?
    private var player: AVAudioPlayer?

    func toggle(resource: String, id: String) {
        if playingID == id {
            stop()
            return
        }
        guard let url = Bundle.main.url(forResource: resource, withExtension: "mp3") else { return }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        player = try? AVAudioPlayer(contentsOf: url)
        player?.delegate = self
        player?.play()
        playingID = id
    }

    func stop() {
        player?.stop()
        player = nil
        playingID = nil
    }
}

extension EmbeddedAudioPlayer: AVAudioPlayerDelegate {
    func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        DispatchQueue.main.async { [weak self] in self?.playingID = nil }
    }
}

/// Arabic text-to-speech for elderly voice / pronunciation / audiobooks.
final class AtharSpeaker: NSObject, ObservableObject {
    static let shared = AtharSpeaker()
    @Published private(set) var speaking = false
    private let synthesizer = AVSpeechSynthesizer()

    override init() {
        super.init()
        synthesizer.delegate = self
    }

    func speak(_ text: String, rate: Float = 0.46) {
        synthesizer.stopSpeaking(at: .immediate)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "ar-SA")
        utterance.rate = rate
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        synthesizer.speak(utterance)
        speaking = true
    }

    func stop() {
        synthesizer.stopSpeaking(at: .immediate)
        speaking = false
    }
}

extension AtharSpeaker: AVSpeechSynthesizerDelegate {
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        DispatchQueue.main.async { [weak self] in self?.speaking = false }
    }
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        DispatchQueue.main.async { [weak self] in self?.speaking = false }
    }
}

// MARK: - Small shared UI helpers (101-150)

struct Athar150Row: View {
    let icon: String
    let title: String
    let detail: String
    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 22))
                .foregroundStyle(AtharTheme.gold)
                .frame(width: 50, height: 50)
                .background(AtharTheme.lavender.opacity(0.7))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text(detail).font(AtharFont.caption).foregroundStyle(AtharTheme.muted).lineSpacing(3)
            }
            Spacer()
        }
        .padding(16)
        .glassCard()
    }
}

struct Athar150ToggleCard: View {
    let title: String
    let detail: String
    @Binding var isOn: Bool
    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text(detail).font(AtharFont.caption).foregroundStyle(AtharTheme.muted).lineSpacing(3)
            }
            Spacer()
            Toggle("", isOn: $isOn).labelsHidden().tint(AtharTheme.navy)
        }
        .padding(16)
        .glassCard()
    }
}

struct Athar150Note: View {
    let text: String
    var body: some View {
        Text(text)
            .font(AtharFont.caption)
            .foregroundStyle(AtharTheme.muted)
            .lineSpacing(4)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(14)
            .background(AtharTheme.lavender.opacity(0.45))
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}

enum Athar150Store {
    static func loadStrings(_ key: String) -> [String] {
        UserDefaults.standard.stringArray(forKey: key) ?? []
    }
    static func saveStrings(_ value: [String], _ key: String) {
        UserDefaults.standard.set(value, forKey: key)
    }
    static func loadDict(_ key: String) -> [String: Int] {
        guard let data = UserDefaults.standard.data(forKey: key),
              let value = try? JSONDecoder().decode([String: Int].self, from: data) else { return [:] }
        return value
    }
    static func saveDict(_ value: [String: Int], _ key: String) {
        if let data = try? JSONEncoder().encode(value) {
            UserDefaults.standard.set(data, forKey: key)
        }
    }
    static var todayKey: String { AtharStorage.dayKey() }
}

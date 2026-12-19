import Foundation
import AVFoundation

/// Embedded per-ayah content (6236 entries, global order): tafsir al-Muyassar,
/// Sahih International translation, tajweed markup, word-by-word meanings.
/// Source: api.alquran.cloud editions, bundled at build time, works offline.
final class AyahContentStore: ObservableObject {
    static let shared = AyahContentStore()
    @Published private(set) var tafsir: [String] = []
    @Published private(set) var translation: [String] = []
    @Published private(set) var tajweed: [String] = []
    @Published private(set) var wordByWord: [String] = []
    private var loaded = false

    func loadIfNeeded() {
        guard !loaded else { return }
        loaded = true
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            let t = Self.load("ar.muyassar"); let tr = Self.load("en.sahih")
            let tj = Self.load("quran-tajweed"); let wb = Self.load("quran-wordbyword")
            DispatchQueue.main.async {
                self?.tafsir = t; self?.translation = tr; self?.tajweed = tj; self?.wordByWord = wb
            }
        }
    }
    private static func load(_ name: String) -> [String] {
        guard let url = Bundle.main.url(forResource: name, withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let list = try? JSONDecoder().decode([String].self, from: data) else { return [] }
        return list
    }
    func tafsirText(global: Int) -> String? { text(tafsir, global) }
    func translationText(global: Int) -> String? { text(translation, global) }
    func tajweedText(global: Int) -> String? { text(tajweed, global) }
    func wordByWordText(global: Int) -> String? { text(wordByWord, global) }
    private func text(_ list: [String], _ global: Int) -> String? {
        guard global >= 1, global <= list.count else { return nil }
        return list[global - 1]
    }
}

/// Offline recitation downloads: per-surah MP3 from Islamic Network CDN,
/// saved in Documents/Recitation. Size is irrelevant per user instruction.
final class RecitationDownloader: NSObject, ObservableObject {
    static let shared = RecitationDownloader()
    @Published var downloading: Set<Int> = []
    @Published var downloaded: Set<Int> = []
    @Published var lastError: String?

    private var folder: URL {
        let base = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        let dir = base.appendingPathComponent("Recitation", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }
    func localURL(surah: Int, reciter: String) -> URL {
        folder.appendingPathComponent("\(reciter)-\(surah).mp3")
    }
    func isDownloaded(surah: Int, reciter: String) -> Bool {
        FileManager.default.fileExists(atPath: localURL(surah: surah, reciter: reciter).path)
    }
    func refresh(reciter: String) {
        downloaded = Set((1...114).filter { isDownloaded(surah: $0, reciter: reciter) })
    }
    func download(surah: Int, reciter: String) {
        guard !downloading.contains(surah) else { return }
        downloading.insert(surah)
        let remote = URL(string: "https://cdn.islamic.network/quran/audio-surah/128/\(reciter)/\(surah).mp3")!
        let dest = localURL(surah: surah, reciter: reciter)
        URLSession.shared.downloadTask(with: remote) { [weak self] temp, _, error in
            DispatchQueue.main.async {
                self?.downloading.remove(surah)
                if let error { self?.lastError = error.localizedDescription; return }
                guard let temp else { return }
                try? FileManager.default.removeItem(at: dest)
                do { try FileManager.default.moveItem(at: temp, to: dest); self?.downloaded.insert(surah) }
                catch { self?.lastError = error.localizedDescription }
            }
        }.resume()
    }
    func delete(surah: Int, reciter: String) {
        try? FileManager.default.removeItem(at: localURL(surah: surah, reciter: reciter))
        downloaded.remove(surah)
    }
}

/// Adhan playback (streaming muezzin options) + sleep timer.
final class AdhanPlayer: NSObject, ObservableObject {
    static let shared = AdhanPlayer()
    @Published var isPlaying = false
    @Published var sleepMinutes: Int = 0
    private var player: AVPlayer?
    private var sleepTimer: Timer?

    struct Muezzin: Identifiable, Hashable {
        let id: String; let name: String; let url: String
    }
    static let muezzins: [Muezzin] = [
        .init(id: "makkah", name: "أذان الحرم المكي", url: "https://www.islamcan.com/audio/adhan/azan1.mp3"),
        .init(id: "madinah", name: "أذان الحرم المدني", url: "https://www.islamcan.com/audio/adhan/azan2.mp3"),
        .init(id: "aqsa", name: "أذان الأقصى", url: "https://www.islamcan.com/audio/adhan/azan3.mp3"),
        .init(id: "egypt", name: "أذان مصري", url: "https://www.islamcan.com/audio/adhan/azan4.mp3"),
    ]

    func play(_ muezzin: Muezzin) {
        guard let url = URL(string: muezzin.url) else { return }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        player = AVPlayer(url: url)
        player?.play()
        isPlaying = true
        if sleepMinutes > 0 {
            sleepTimer?.invalidate()
            sleepTimer = Timer.scheduledTimer(withTimeInterval: Double(sleepMinutes * 60), repeats: false) { [weak self] _ in self?.stop() }
        }
    }
    func stop() { player?.pause(); player = nil; isPlaying = false; sleepTimer?.invalidate() }
}

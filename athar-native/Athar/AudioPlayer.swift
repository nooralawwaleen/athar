import Foundation
import AVFoundation

let reciters: [(id: String, name: String)] = [
    ("ar.alafasy", "مشاري راشد العفاسي"),
    ("ar.husary", "محمود خليل الحصري"),
    ("ar.minshawi", "محمد صديق المنشاوي"),
]

/// Murattal streaming player (per-ayah, online). State is honest in UI:
/// audio streams from the Islamic Network CDN; it is not stored offline.
final class MurattalPlayer: NSObject, ObservableObject {
    @Published var currentGlobal: Int? = nil
    @Published var isPlaying = false
    @Published var repeatAyah = false
    private var player: AVPlayer?
    private var endObserver: NSObjectProtocol?
    var onAdvance: ((Int) -> Void)?

    func play(global: Int, reciter: String) {
        let urlString = "https://cdn.islamic.network/quran/audio/128/\(reciter)/\(global).mp3"
        guard let url = URL(string: urlString) else { return }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        let item = AVPlayerItem(url: url)
        if let obs = endObserver { NotificationCenter.default.removeObserver(obs) }
        endObserver = NotificationCenter.default.addObserver(
            forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main
        ) { [weak self] _ in
            guard let self = self, let g = self.currentGlobal else { return }
            if self.repeatAyah {
                self.play(global: g, reciter: reciter)
            } else if g < 6236 {
                self.onAdvance?(g + 1)
                self.play(global: g + 1, reciter: reciter)
            } else {
                self.stop()
            }
        }
        if player == nil { player = AVPlayer(playerItem: item) }
        else { player?.replaceCurrentItem(with: item) }
        currentGlobal = global
        player?.play()
        isPlaying = true
    }
    func toggle() {
        guard let player = player else { return }
        if isPlaying { player.pause() } else { player.play() }
        isPlaying.toggle()
    }
    func stop() {
        player?.pause()
        isPlaying = false
        currentGlobal = nil
    }
}

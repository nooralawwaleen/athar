import Foundation
import AVFoundation

/// All sounds are synthesized into PCM buffers at launch — no audio files.
final class SoundEngine {
    enum Sound: CaseIterable {
        case caw, shot, peck, reload, hit, hurt, win, lose, emptyClick
    }

    var enabled: Bool = true
    var volume: Float = 0.8 {
        didSet { engine.mainMixerNode.outputVolume = volume }
    }

    private let engine = AVAudioEngine()
    private var players: [AVAudioPlayerNode] = []
    private var buffers: [Sound: AVAudioPCMBuffer] = [:]
    private var nextPlayer = 0
    private let sampleRate: Double = 44100
    private var started = false

    init() {
        let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1)!
        for _ in 0..<8 {
            let p = AVAudioPlayerNode()
            engine.attach(p)
            engine.connect(p, to: engine.mainMixerNode, format: format)
            players.append(p)
        }
        engine.mainMixerNode.outputVolume = volume
        buildBuffers(format: format)
    }

    func start() {
        guard !started else { return }
        do {
            try AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
            try AVAudioSession.sharedInstance().setActive(true)
            try engine.start()
            started = true
        } catch {
            started = false
        }
    }

    func play(_ sound: Sound, gain: Float = 1.0) {
        guard enabled else { return }
        start()
        guard started, let buffer = buffers[sound], !players.isEmpty else { return }
        let player = players[nextPlayer % players.count]
        nextPlayer += 1
        player.volume = gain
        player.scheduleBuffer(buffer, at: nil, options: .interrupts, completionHandler: nil)
        if !player.isPlaying { player.play() }
    }

    // MARK: - Synthesis

    private func makeBuffer(format: AVAudioFormat, duration: Double,
                            _ sample: (Double, inout SeededRNG) -> Float) -> AVAudioPCMBuffer {
        let frames = AVAudioFrameCount(sampleRate * duration)
        let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames)!
        buffer.frameLength = frames
        var rng = SeededRNG(seed: 0xC0FFEE)
        if let data = buffer.floatChannelData?[0] {
            for i in 0..<Int(frames) {
                let t = Double(i) / sampleRate
                data[i] = max(-1, min(1, sample(t, &rng)))
            }
        }
        return buffer
    }

    private func buildBuffers(format: AVAudioFormat) {
        // Crow caw: harsh descending saw-ish call, two syllables.
        buffers[.caw] = makeBuffer(format: format, duration: 0.55) { t, rng in
            let syllable = t < 0.26 ? t : t - 0.30
            guard syllable >= 0, syllable < 0.25 else { return 0 }
            let f = 880.0 - syllable * 1500.0
            let phase = 2 * Double.pi * f * syllable
            let saw = Float(2 * (phase / (2 * Double.pi)).truncatingRemainder(dividingBy: 1) - 1)
            let harm = sin(phase * 2) * 0.35 + sin(phase * 3.01) * 0.18
            let noise = Double(rng.range(-1, 1)) * 0.22
            let env = sin(Double.pi * min(syllable / 0.25, 1))
            return Float((Double(saw) * 0.45 + harm + noise) * env * 0.8)
        }
        // Gunshot: noise crack + low thump.
        buffers[.shot] = makeBuffer(format: format, duration: 0.4) { t, rng in
            let noise = Double(rng.range(-1, 1)) * exp(-t * 55) * 0.95
            let thump = sin(2 * Double.pi * (120 - t * 160) * t) * exp(-t * 22) * 0.7
            return Float(noise + thump)
        }
        // Peck: tiny click.
        buffers[.peck] = makeBuffer(format: format, duration: 0.08) { t, rng in
            Float((Double(rng.range(-1, 1)) * 0.5 + sin(2 * Double.pi * 1400 * t) * 0.4) * exp(-t * 90))
        }
        // Reload: two metallic clicks.
        buffers[.reload] = makeBuffer(format: format, duration: 0.9) { t, rng in
            var v = 0.0
            for clickAt in [0.05, 0.45, 0.75] {
                let dt = t - clickAt
                if dt >= 0 && dt < 0.09 {
                    v += (Double(rng.range(-1, 1)) * 0.35 + sin(2 * Double.pi * 2100 * dt) * 0.35) * exp(-dt * 70)
                }
            }
            return Float(v)
        }
        buffers[.emptyClick] = makeBuffer(format: format, duration: 0.12) { t, rng in
            Float((Double(rng.range(-1, 1)) * 0.3 + sin(2 * Double.pi * 1800 * t) * 0.3) * exp(-t * 60))
        }
        // Hit confirm: soft thud + chirp.
        buffers[.hit] = makeBuffer(format: format, duration: 0.3) { t, _ in
            Float((sin(2 * Double.pi * 220 * t) * 0.6 + sin(2 * Double.pi * 990 * t) * 0.25) * exp(-t * 14))
        }
        buffers[.hurt] = makeBuffer(format: format, duration: 0.35) { t, rng in
            let f = 520 - t * 700
            return Float((sin(2 * Double.pi * f * t) * 0.55 + Double(rng.range(-1, 1)) * 0.15) * exp(-t * 9))
        }
        // Win: ascending arpeggio.
        buffers[.win] = makeBuffer(format: format, duration: 1.1) { t, _ in
            let notes = [523.25, 659.25, 783.99, 1046.5]
            var v = 0.0
            for (i, f) in notes.enumerated() {
                let dt = t - Double(i) * 0.16
                if dt >= 0 { v += sin(2 * Double.pi * f * dt) * exp(-dt * 4) * 0.32 }
            }
            return Float(v)
        }
        // Lose: descending tones.
        buffers[.lose] = makeBuffer(format: format, duration: 1.2) { t, _ in
            let notes = [392.0, 329.63, 261.63, 196.0]
            var v = 0.0
            for (i, f) in notes.enumerated() {
                let dt = t - Double(i) * 0.22
                if dt >= 0 { v += (sin(2 * Double.pi * f * dt) + sin(2 * Double.pi * f * 2 * dt) * 0.3) * exp(-dt * 3.5) * 0.3 }
            }
            return Float(v)
        }
    }
}

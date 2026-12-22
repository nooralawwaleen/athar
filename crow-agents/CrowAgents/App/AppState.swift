import Foundation
import SwiftUI

enum AppScreen: Equatable {
    case menu
    case howTo
    case maps
    case settings
    case game(MapKind)
}

final class AppState: ObservableObject {
    @Published var screen: AppScreen = .menu
    @Published var round: Int = 1
    @Published var carryScore: Int = 0
    @Published var gameSession: Int = 0
    @Published var currentSeed: UInt64 = 1
    @Published var screenshotMode: Bool = false
    @Published var screenshotAim: Bool = false
    /// English is the base language; Arabic is a player option.
    @Published var language: GameLanguage = GameLanguage(
        rawValue: UserDefaults.standard.string(forKey: "gameLanguage") ?? "en") ?? .en {
        didSet { UserDefaults.standard.set(language.rawValue, forKey: "gameLanguage") }
    }
    var strings: L { L(language) }

    // Persisted settings (UserDefaults keys, same storage @AppStorage uses;
    // computed accessors so changes also publish to SwiftUI).
    var cameraSensitivity: Double {
        get { UserDefaults.standard.object(forKey: "cameraSensitivity") as? Double ?? 1.0 }
        set { objectWillChange.send(); UserDefaults.standard.set(newValue, forKey: "cameraSensitivity") }
    }
    var soundEnabled: Bool {
        get { UserDefaults.standard.object(forKey: "soundEnabled") as? Bool ?? true }
        set { objectWillChange.send(); UserDefaults.standard.set(newValue, forKey: "soundEnabled") }
    }
    var soundVolume: Double {
        get { UserDefaults.standard.object(forKey: "soundVolume") as? Double ?? 0.8 }
        set { objectWillChange.send(); UserDefaults.standard.set(newValue, forKey: "soundVolume") }
    }
    var hapticsEnabled: Bool {
        get { UserDefaults.standard.object(forKey: "hapticsEnabled") as? Bool ?? true }
        set { objectWillChange.send(); UserDefaults.standard.set(newValue, forKey: "hapticsEnabled") }
    }

    init() {
        // Screenshot mode for CI: -crowScreen menu|maps|settings|rooftop|garden|station
        let args = ProcessInfo.processInfo.arguments
        if let idx = args.firstIndex(of: "-crowScreen"), idx + 1 < args.count {
            screenshotMode = true
            currentSeed = 42
            var arg = args[idx + 1]
            if arg.hasSuffix("-ar") {
                language = .ar
                arg = String(arg.dropLast(3))
            } else {
                // Screenshot runs share one simulator install, so a prior
                // menu-ar run would otherwise leak Arabic into every later
                // shot. English is the base language: force it unless -ar.
                language = .en
            }
            if arg.hasSuffix("-aim") {
                screenshotAim = true
                arg = String(arg.dropLast(4))
            }
            switch arg {
            case "menu": screen = .menu
            case "maps": screen = .maps
            case "settings": screen = .settings
            case "howto": screen = .howTo
            case "rooftop": screen = .game(.rooftop)
            case "garden": screen = .game(.garden)
            case "station": screen = .game(.station)
            default: screen = .menu
            }
        }
    }

    func startGame(map: MapKind) {
        if !screenshotMode {
            currentSeed = UInt64(Date().timeIntervalSince1970 * 1000) ^ UInt64.random(in: 1...UInt64.max)
        }
        gameSession += 1
        screen = .game(map)
    }

    func nextRound(map: MapKind, score: Int) {
        round += 1
        carryScore = score
        startGame(map: map)
    }

    func restartRound(map: MapKind) {
        startGame(map: map)
    }

    func backToMenu(score: Int? = nil) {
        if let score = score { carryScore = score }
        screen = .menu
    }
}

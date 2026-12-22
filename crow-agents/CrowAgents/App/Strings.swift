import Foundation

// MARK: - Language
// English is the base/default language. Arabic is a player option in
// Settings, persisted in UserDefaults, applied immediately (layout flips
// RTL for Arabic, LTR for English).

enum GameLanguage: String, CaseIterable, Identifiable {
    case en
    case ar
    var id: String { rawValue }
    var isRTL: Bool { self == .ar }
    /// Name shown in the picker, always in its own language.
    var pickerName: String {
        switch self {
        case .en: return "English"
        case .ar: return "العربية"
        }
    }
}

/// Clean strings table: every user-facing string in both languages.
struct L {
    let lang: GameLanguage
    init(_ lang: GameLanguage) { self.lang = lang }
    private func s(_ en: String, _ ar: String) -> String { lang == .ar ? ar : en }

    // Menu
    var title: String { s("Crow Agents", "عملاء الغراب") }
    var subtitle: String { s("Hide in the flock… expose the agents", "اختبئ بين السرب… واكشف العملاء") }
    func roundScore(round: Int, score: Int) -> String {
        s("Round \(round) • Score \(score)", "الجولة \(round) • النقاط \(score)")
    }
    var play: String { s("Play", "العب") }
    var maps: String { s("Maps", "الخرائط") }
    var settings: String { s("Settings", "الإعدادات") }
    var howToPlay: String { s("How to Play", "كيف تلعب") }

    // How to play
    var howToRows: [(icon: String, title: String, body: String)] {
        [
            ("bird.fill",
             s("You are a hidden agent", "أنت عميل متخفٍّ"),
             s("You are a crow in sunglasses and a moustache, and seven other agents hide inside a flock of ordinary crows. Take them out before they take you out.",
               "أنت غراب بنظارة وشنب، وسبعة عملاء آخرين مختبئون وسط سرب من الغربان العادية. اقضِ عليهم قبل أن يقضوا عليك.")),
            ("eye.fill",
             s("Spot the tells", "راقب الأخطاء المريبة"),
             s("An agent stares at you, tilts its head again and again, walks a long straight line without pecking, or freezes. An ordinary crow pecks crumbs and waddles.",
               "العميل يحدّق بك، يميل رأسه مرارًا، يمشي بخط مستقيم طويل دون نقر، أو يقف جامدًا. الغراب العادي ينقر الفتات ويتمايل.")),
            ("gauge.with.dots.needle.50percent",
             s("Suspicion meter", "عدّاد الشبهة"),
             s("Running, fluttering, open aiming and firing raise your suspicion. Peck crumbs, walk slowly inside the flock and hide behind props to lower it. At 100 you are exposed and everyone hunts you.",
               "الركض والرفرفة والتصويب العلني وإطلاق النار يرفع شبهتك. انقر الفتات وامشِ ببطء وسط السرب واختبئ خلف العناصر لتنخفض. عند 100 تنكشف ويطاردك الجميع.")),
            ("scope",
             s("Aim and fire", "التصويب والإطلاق"),
             s("Aim to zoom in with a crosshair, then fire. An agent kill is +300 with a stealth bonus; killing an innocent is -200 and your suspicion flares.",
               "فعّل التصويب للتقريب وعلامة التصويب، ثم أطلق. قتل العميل +300 مع مكافأة تخفٍّ، وقتل البريء -200 وشبهة مشتعلة.")),
            ("shield.fill",
             s("Break line of sight", "اكسر خط النظر"),
             s("If an agent aims at you, run or hide behind an AC unit, a tree or a pillar before it fires.",
               "إذا صوّب عليك عميل، اهرب أو اختبئ خلف مكيف أو شجرة أو عمود قبل أن يطلق.")),
            ("gamecontroller.fill",
             s("Controls", "التحكم"),
             s("Left stick to move, drag the screen to rotate the camera, right buttons to fire, aim, peck, caw, flutter and reload.",
               "العصا اليسرى للحركة، اسحب الشاشة لتدوير الكاميرا، والأزرار اليمنى للإطلاق والتصويب والنقر والنعيق والرفرفة وإعادة التعبئة."))
        ]
    }
    var chooseMap: String { s("Choose Map", "اختر الخريطة") }

    // Map select
    var chooseMissionArea: String { s("Choose Mission Area", "اختر ساحة المهمة") }
    var agentsFlock: String { s("8 agents • flock of 36 crows", "8 عملاء • سرب من 36 غرابًا") }
    func roundDifficulty(round: Int) -> String {
        s("Round \(round) — every next round is harder: agents aim better and suspicion rises faster",
          "الجولة \(round) — كل جولة تالية أصعب: العملاء أدقّ وأسرع شبهة")
    }
    func mapTitle(_ map: MapKind) -> String {
        switch map {
        case .rooftop: return s("Rooftop", "سطح المبنى")
        case .garden: return s("The Garden", "الحديقة")
        case .station: return s("Train Station", "محطة القطار")
        }
    }
    func mapSubtitle(_ map: MapKind) -> String {
        switch map {
        case .rooftop:
            return s("Sunny rooftop over the city, AC units and a water tank to hide behind",
                     "سطح مشمس فوق المدينة، مكيفات وخزان ماء تختبئ خلفها")
        case .garden:
            return s("Grass, trees and a fountain, the flock gathers around the crumbs",
                     "عشب وأشجار ونافورة، سرب يتجمع حول الفتات")
        case .station:
            return s("Platform, train and pillars, bags and signs for camouflage",
                     "رصيف وقطار وأعمدة، حقائب ولافتات للتمويه")
        }
    }

    // Settings
    var language: String { s("Language", "اللغة") }
    var cameraSensitivity: String { s("Camera Sensitivity", "حساسية الكاميرا") }
    var slow: String { s("Slow", "بطيئة") }
    var fast: String { s("Fast", "سريعة") }
    var sound: String { s("Sound", "الصوت") }
    var enableSounds: String { s("Enable sounds", "تشغيل الأصوات") }
    var haptics: String { s("Haptics", "الاهتزاز") }
    var hapticsToggle: String { s("Vibrate on firing and hits", "اهتزاز عند الإطلاق والإصابة") }
    var settingsSaved: String { s("Settings are saved automatically on your device.", "تُحفظ الإعدادات تلقائيًا على جهازك.") }

    // HUD & controls
    var exposed: String { s("EXPOSED!", "منكشف!") }
    func agentsLeft(_ n: Int) -> String { s("Agents: \(n)", "عملاء: \(n)") }
    var reloading: String { s("Reloading…", "تعبئة…") }
    var reload: String { s("Reload", "تعبئة") }
    var flutter: String { s("Flutter", "رفرفة") }
    var caw: String { s("Caw", "نعيق") }
    var peck: String { s("Peck", "نقر") }
    var aim: String { s("Aim", "تصويب") }
    var fire: String { s("Fire", "إطلاق") }

    // Pause & round end
    var paused: String { s("Paused", "إيقاف مؤقت") }
    var resume: String { s("Resume", "استئناف") }
    var restartRound: String { s("Restart Round", "إعادة الجولة") }
    var mainMenu: String { s("Main Menu", "القائمة الرئيسية") }
    var lastAgentStanding: String { s("Last Agent Standing!", "آخر عميل واقف!") }
    var agentDown: String { s("Agent Down…", "سقط العميل…") }
    var wonBody: String {
        s("You took out all seven agents and stayed hidden to the end",
          "قضيت على العملاء السبعة وبقيت متخفيًا حتى النهاية")
    }
    var lostBody: String {
        s("You were exposed inside the flock. Stay stealthier next round",
          "انكشف أمرك وسط السرب. حاول التخفي أكثر في الجولة القادمة")
    }
    var score: String { s("Score", "النقاط") }
    var kills: String { s("Kills", "قتلات") }
    var accuracy: String { s("Accuracy", "الدقة") }
    var time: String { s("Time", "الوقت") }
    var nextRoundHarder: String { s("Next Round (Harder)", "الجولة التالية (أصعب)") }
    var tryAgain: String { s("Try Again", "حاول مجددًا") }
    var changeMap: String { s("Change Map", "تغيير الخريطة") }

    // In-game messages
    var msgScreenshot: String { s("Blend into the flock… hunt the seven agents", "تخفَّ وسط السرب… واصطد العملاء السبعة") }
    var msgStart: String { s("Seven agents hide inside the flock. Don't get exposed!", "سبعة عملاء مختبئون وسط السرب. لا تنكشف!") }
    var msgPeck: String { s("Pecking crumbs like any crow… suspicion falling", "تنقر الفتات كأي غراب… الشبهة تنخفض") }
    var msgMiss: String { s("Missed! Every eye is on you now", "أخطأت! كل العيون عليك الآن") }
    func msgStealthKill(_ gained: Int) -> String { s("Agent down, perfect stealth! +\(gained)", "عميل سقط بتخفٍّ ممتاز! +\(gained)") }
    func msgKill(_ gained: Int) -> String { s("Agent down! +\(gained)", "عميل سقط! +\(gained)") }
    var msgInnocent: String { s("You killed an innocent crow! -200 and suspicion flares", "قتلت غرابًا بريئًا! -200 والشبهة تشتعل") }
    var msgAgentDown: String { s("An agent is down!", "سقط عميل!") }
    var msgWon: String { s("You are the last agent standing. You win!", "أنت آخر عميل واقف. فزت!") }
    var msgLost: String { s("You are down… your cover is blown", "سقطت… انكشف أمرك") }
    var msgFullyExposed: String { s("Fully exposed! Every agent is hunting you", "انكشفت تمامًا! كل العملاء يطاردونك") }
    var msgAgentHunting: String { s("An agent is exposed and hunting you!", "عميل انكشف ويطاردك!") }
    var msgNearMiss: String { s("A shot flew past you! Hide behind a prop", "طلقة مرت بجانبك! اختبئ خلف عنصر") }

    // Station posters (in-world)
    var posters: [String] {
        lang == .ar
            ? ["القطار القادم", "قهوة الغربان", "رحلات يومية", "انتبه للرصيف"]
            : ["NEXT TRAIN", "CROW COFFEE", "DAILY TRIPS", "MIND THE PLATFORM"]
    }
}

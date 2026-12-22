using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Localization table ported 1:1 from the Swift version
    /// (CrowAgents/App/Strings.swift). English is the base/default language;
    /// Arabic is a player option in Settings, persisted in PlayerPrefs and
    /// applied immediately. Usage: L.Get("play"), L.Format("agentsLeft", n).
    /// Unknown keys return the key itself so missing strings are visible.
    /// </summary>
    public static class L
    {
        private const string PrefKey = "crowagents.language"; // "en" | "ar"
        private static bool? _arabic;

        /// <summary>Raised after the language changes so UI can rebuild labels.</summary>
        public static event Action LanguageChanged;

        public static bool Arabic
        {
            get
            {
                if (!_arabic.HasValue)
                    _arabic = PlayerPrefs.GetString(PrefKey, "en") == "ar";
                return _arabic.Value;
            }
            set
            {
                if (_arabic.HasValue && _arabic.Value == value) return;
                _arabic = value;
                PlayerPrefs.SetString(PrefKey, value ? "ar" : "en");
                PlayerPrefs.Save();
                LanguageChanged?.Invoke();
            }
        }

        public static string Get(string key)
        {
            if (key == null) return string.Empty;
            if (Table.TryGetValue(key, out var pair))
                return Arabic ? pair.Ar : pair.En;
            return key;
        }

        /// <summary>string.Format over the localized template, e.g. L.Format("msgKill", 300).</summary>
        public static string Format(string key, params object[] args)
        {
            try { return string.Format(Get(key), args); }
            catch (FormatException) { return Get(key); }
        }

        /// <summary>Localized text prepared for uGUI: Arabic is reshaped to
        /// presentation forms and put in visual (RTL) order, because Unity's
        /// legacy Text does no bidi shaping. English passes through.</summary>
        public static string Display(string key) => ArabicText.Fix(Get(key));
        public static string DisplayFormat(string key, params object[] args) =>
            ArabicText.Fix(Format(key, args));

        private readonly struct Pair
        {
            public readonly string En, Ar;
            public Pair(string en, string ar) { En = en; Ar = ar; }
        }

        private static Pair P(string en, string ar) => new Pair(en, ar);

        // Keys mirror the Swift property names. {0}/{1} replace Swift interpolation.
        private static readonly Dictionary<string, Pair> Table = new Dictionary<string, Pair>
        {
            // Menu
            ["title"] = P("Crow Agents", "عملاء الغراب"),
            ["subtitle"] = P("Hide in the flock… expose the agents", "اختبئ بين السرب… واكشف العملاء"),
            ["roundScore"] = P("Round {0} • Score {1}", "الجولة {0} • النقاط {1}"),
            ["play"] = P("Play", "العب"),
            ["maps"] = P("Maps", "الخرائط"),
            ["settings"] = P("Settings", "الإعدادات"),
            ["howToPlay"] = P("How to Play", "كيف تلعب"),
            ["back"] = P("Back", "رجوع"), // Unity UI addition (panel navigation)

            // How to play (title/body pairs; Swift SF Symbol names dropped)
            ["howTo1Title"] = P("You are a hidden agent", "أنت عميل متخفٍّ"),
            ["howTo1Body"] = P("You are a crow in sunglasses and a moustache, and seven other agents hide inside a flock of ordinary crows. Take them out before they take you out.",
                               "أنت غراب بنظارة وشنب، وسبعة عملاء آخرين مختبئون وسط سرب من الغربان العادية. اقضِ عليهم قبل أن يقضوا عليك."),
            ["howTo2Title"] = P("Spot the tells", "راقب الأخطاء المريبة"),
            ["howTo2Body"] = P("An agent stares at you, tilts its head again and again, walks a long straight line without pecking, or freezes. An ordinary crow pecks crumbs and waddles.",
                               "العميل يحدّق بك، يميل رأسه مرارًا، يمشي بخط مستقيم طويل دون نقر، أو يقف جامدًا. الغراب العادي ينقر الفتات ويتمايل."),
            ["howTo3Title"] = P("Suspicion meter", "عدّاد الشبهة"),
            ["howTo3Body"] = P("Running, fluttering, open aiming and firing raise your suspicion. Peck crumbs, walk slowly inside the flock and hide behind props to lower it. At 100 you are exposed and everyone hunts you.",
                               "الركض والرفرفة والتصويب العلني وإطلاق النار يرفع شبهتك. انقر الفتات وامشِ ببطء وسط السرب واختبئ خلف العناصر لتنخفض. عند 100 تنكشف ويطاردك الجميع."),
            ["howTo4Title"] = P("Aim and fire", "التصويب والإطلاق"),
            ["howTo4Body"] = P("Aim to zoom in with a crosshair, then fire. An agent kill is +300 with a stealth bonus; killing an innocent is -200 and your suspicion flares.",
                               "فعّل التصويب للتقريب وعلامة التصويب، ثم أطلق. قتل العميل +300 مع مكافأة تخفٍّ، وقتل البريء -200 وشبهة مشتعلة."),
            ["howTo5Title"] = P("Break line of sight", "اكسر خط النظر"),
            ["howTo5Body"] = P("If an agent aims at you, run or hide behind an AC unit, a tree or a pillar before it fires.",
                               "إذا صوّب عليك عميل، اهرب أو اختبئ خلف مكيف أو شجرة أو عمود قبل أن يطلق."),
            ["howTo6Title"] = P("Controls", "التحكم"),
            ["howTo6Body"] = P("Left stick to move, drag the screen to rotate the camera, right buttons to fire, aim, peck, caw, flutter and reload.",
                               "العصا اليسرى للحركة، اسحب الشاشة لتدوير الكاميرا، والأزرار اليمنى للإطلاق والتصويب والنقر والنعيق والرفرفة وإعادة التعبئة."),
            ["chooseMap"] = P("Choose Map", "اختر الخريطة"),

            // Map select
            ["chooseMissionArea"] = P("Choose Mission Area", "اختر ساحة المهمة"),
            ["agentsFlock"] = P("8 agents • flock of 36 crows", "8 عملاء • سرب من 36 غرابًا"),
            ["roundDifficulty"] = P("Round {0} — every next round is harder: agents aim better and suspicion rises faster",
                                    "الجولة {0} — كل جولة تالية أصعب: العملاء أدقّ وأسرع شبهة"),
            ["map_rooftop"] = P("Rooftop", "سطح المبنى"),
            ["map_garden"] = P("The Garden", "الحديقة"),
            ["map_station"] = P("Train Station", "محطة القطار"),
            ["mapSub_rooftop"] = P("Sunny rooftop over the city, AC units and a water tank to hide behind",
                                    "سطح مشمس فوق المدينة، مكيفات وخزان ماء تختبئ خلفها"),
            ["mapSub_garden"] = P("Grass, trees and a fountain, the flock gathers around the crumbs",
                                   "عشب وأشجار ونافورة، سرب يتجمع حول الفتات"),
            ["mapSub_station"] = P("Platform, train and pillars, bags and signs for camouflage",
                                    "رصيف وقطار وأعمدة، حقائب ولافتات للتمويه"),

            // Settings
            ["language"] = P("Language", "اللغة"),
            ["cameraSensitivity"] = P("Camera Sensitivity", "حساسية الكاميرا"),
            ["slow"] = P("Slow", "بطيئة"),
            ["fast"] = P("Fast", "سريعة"),
            ["sound"] = P("Sound", "الصوت"),
            ["enableSounds"] = P("Enable sounds", "تشغيل الأصوات"),
            ["haptics"] = P("Haptics", "الاهتزاز"),
            ["hapticsToggle"] = P("Vibrate on firing and hits", "اهتزاز عند الإطلاق والإصابة"),
            ["settingsSaved"] = P("Settings are saved automatically on your device.", "تُحفظ الإعدادات تلقائيًا على جهازك."),

            // HUD & controls
            ["exposed"] = P("EXPOSED!", "منكشف!"),
            ["agentsLeft"] = P("Agents: {0}", "عملاء: {0}"),
            ["reloading"] = P("Reloading…", "تعبئة…"),
            ["reload"] = P("Reload", "تعبئة"),
            ["flutter"] = P("Flutter", "رفرفة"),
            ["caw"] = P("Caw", "نعيق"),
            ["peck"] = P("Peck", "نقر"),
            ["aim"] = P("Aim", "تصويب"),
            ["fire"] = P("Fire", "إطلاق"),
            ["health"] = P("Health", "الصحة"),       // Unity HUD additions
            ["suspicion"] = P("Suspicion", "الشبهة"),
            ["ammo"] = P("Ammo", "الذخيرة"),
            ["pause"] = P("Pause", "إيقاف"),

            // Pause & round end
            ["paused"] = P("Paused", "إيقاف مؤقت"),
            ["resume"] = P("Resume", "استئناف"),
            ["restartRound"] = P("Restart Round", "إعادة الجولة"),
            ["mainMenu"] = P("Main Menu", "القائمة الرئيسية"),
            ["lastAgentStanding"] = P("Last Agent Standing!", "آخر عميل واقف!"),
            ["agentDown"] = P("Agent Down…", "سقط العميل…"),
            ["wonBody"] = P("You took out all seven agents and stayed hidden to the end",
                            "قضيت على العملاء السبعة وبقيت متخفيًا حتى النهاية"),
            ["lostBody"] = P("You were exposed inside the flock. Stay stealthier next round",
                             "انكشف أمرك وسط السرب. حاول التخفي أكثر في الجولة القادمة"),
            ["score"] = P("Score", "النقاط"),
            ["kills"] = P("Kills", "قتلات"),
            ["accuracy"] = P("Accuracy", "الدقة"),
            ["time"] = P("Time", "الوقت"),
            ["nextRoundHarder"] = P("Next Round (Harder)", "الجولة التالية (أصعب)"),
            ["tryAgain"] = P("Try Again", "حاول مجددًا"),
            ["changeMap"] = P("Change Map", "تغيير الخريطة"),

            // In-game messages
            ["msgScreenshot"] = P("Blend into the flock… hunt the seven agents", "تخفَّ وسط السرب… واصطد العملاء السبعة"),
            ["msgStart"] = P("Seven agents hide inside the flock. Don't get exposed!", "سبعة عملاء مختبئون وسط السرب. لا تنكشف!"),
            ["msgPeck"] = P("Pecking crumbs like any crow… suspicion falling", "تنقر الفتات كأي غراب… الشبهة تنخفض"),
            ["msgMiss"] = P("Missed! Every eye is on you now", "أخطأت! كل العيون عليك الآن"),
            ["msgStealthKill"] = P("Agent down, perfect stealth! +{0}", "عميل سقط بتخفٍّ ممتاز! +{0}"),
            ["msgKill"] = P("Agent down! +{0}", "عميل سقط! +{0}"),
            ["msgInnocent"] = P("You killed an innocent crow! -200 and suspicion flares", "قتلت غرابًا بريئًا! -200 والشبهة تشتعل"),
            ["msgAgentDown"] = P("An agent is down!", "سقط عميل!"),
            ["msgWon"] = P("You are the last agent standing. You win!", "أنت آخر عميل واقف. فزت!"),
            ["msgLost"] = P("You are down… your cover is blown", "سقطت… انكشف أمرك"),
            ["msgFullyExposed"] = P("Fully exposed! Every agent is hunting you", "انكشفت تمامًا! كل العملاء يطاردونك"),
            ["msgAgentHunting"] = P("An agent is exposed and hunting you!", "عميل انكشف ويطاردك!"),
            ["msgNearMiss"] = P("A shot flew past you! Hide behind a prop", "طلقة مرت بجانبك! اختبئ خلف عنصر"),

            // GDD 2.0 §11 screens (Offline+Online both core modes)
            ["offline"] = P("Offline", "دون اتصال"),
            ["online"] = P("Online", "عبر الإنترنت"),
            ["loadout"] = P("Loadout", "التجهيز"),
            ["challenges"] = P("Challenges", "التحديات"),
            ["profile"] = P("Profile", "الملف الشخصي"),
            ["modeSelect"] = P("Choose Mode", "اختر الوضع"),
            ["offlineDesc"] = P("Play now, no internet needed. You + 7 AI agents, local progress, guest play — no account.",
                                "العب الآن دون إنترنت. أنت + 7 عملاء ذكاء اصطناعي، تقدم محلي ولعب كضيف دون حساب."),
            ["onlineDesc"] = P("Real players on iOS and Android together. Quick Match or a private room with an invite code. Bots that fill seats are always labelled BOT.",
                               "لاعبون حقيقيون على iOS وأندرويد معًا. مباراة سريعة أو غرفة خاصة برمز دعوة. الروبوتات التي تملأ المقاعد موسومة دائمًا بـ BOT."),
            ["quickMatch"] = P("Quick Match", "مباراة سريعة"),
            ["privateRoom"] = P("Private Room", "غرفة خاصة"),
            ["createRoom"] = P("Create Room", "إنشاء غرفة"),
            ["joinRoom"] = P("Join with Code", "انضم برمز"),
            ["inviteCode"] = P("Invite Code", "رمز الدعوة"),
            ["lobby"] = P("Online Lobby", "ردهة اللعب الجماعي"),
            ["ready"] = P("Ready", "جاهز"),
            ["notReady"] = P("Not Ready", "غير جاهز"),
            ["waitingPlayers"] = P("Waiting for players…", "بانتظار اللاعبين…"),
            ["connectionStatus"] = P("Connection", "الاتصال"),
            ["notConnected"] = P("Not connected", "غير متصل"),
            ["connecting"] = P("Connecting…", "جارٍ الاتصال…"),
            ["connected"] = P("Connected", "متصل"),
            ["reconnecting"] = P("Reconnecting…", "جارٍ إعادة الاتصال…"),
            // Honest P3 labelling: loopback is local debug, never "online".
            ["notConnectedOnline"] = P("Not connected online yet — local debug room only",
                                       "غير متصل عبر الإنترنت بعد — غرفة تجريبية محلية فقط"),
            ["localDebugLobby"] = P("Local debug room — not connected online",
                                    "غرفة تجريبية محلية — غير متصلة عبر الإنترنت"),
            ["localDebugRunning"] = P("Local debug match running — not connected online",
                                      "مباراة تجريبية محلية جارية — غير متصلة عبر الإنترنت"),
            ["localDebug"] = P("Local debug", "تجريبي محلي"),
            ["simulateDrop"] = P("Simulate Drop", "محاكاة انقطاع"),
            ["reconnect"] = P("Reconnect", "إعادة اتصال"),
            ["joinFailed"] = P("Room not found — check the code", "الغرفة غير موجودة — تحقق من الرمز"),
            ["bot"] = P("BOT", "BOT"),
            ["you"] = P("You", "أنت"),
            ["emptySlot"] = P("Empty slot", "مقعد فارغ"),
            ["guest"] = P("Guest", "ضيف"),
            ["level"] = P("Level {0}", "المستوى {0}"),
            ["dailyChallenges"] = P("Daily Challenges", "التحديات اليومية"),
            ["weeklyChallenges"] = P("Weekly Challenges", "التحديات الأسبوعية"),
            ["challengeWin"] = P("Win a round", "افز بجولة"),
            ["challengeStealth"] = P("Win without being exposed", "افز دون أن تنكشف"),
            ["challengePeck"] = P("Peck 50 crumbs", "انقر 50 فتاتة"),
            ["comingSoon"] = P("Coming soon", "قريبًا"),
            ["cosmeticShades"] = P("Sunglasses", "نظارة شمسية"),
            ["cosmeticMoustache"] = P("Moustache", "شنب"),
            ["cosmeticHat"] = P("Hat", "قبعة"),
            ["cosmeticNone"] = P("None", "بدون"),
            ["loadoutNote"] = P("Cosmetics only — never a combat advantage.", "تجميل فقط — لا أفضلية قتالية أبدًا."),
            ["networkOffline"] = P("Offline", "دون اتصال"),

            // Station posters (in-world)
            ["poster1"] = P("NEXT TRAIN", "القطار القادم"),
            ["poster2"] = P("CROW COFFEE", "قهوة الغربان"),
            ["poster3"] = P("DAILY TRIPS", "رحلات يومية"),
            ["poster4"] = P("MIND THE PLATFORM", "انتبه للرصيف"),
        };
    }

    /// <summary>
    /// Minimal Arabic shaping for legacy uGUI Text (which renders Arabic
    /// disconnected and left-to-right): maps letters to their presentation
    /// forms (isolated/final/initial/medial, incl. lam-alef ligatures) and
    /// reverses each line into visual order. Digits/Latin runs keep their
    /// internal order. Diacritics (tashkeel) are dropped — at HUD sizes they
    /// render as stray marks in the builtin font; the logical strings in
    /// <see cref="L"/> keep them. NOTE: the builtin LegacyRuntime font has
    /// limited Arabic coverage; ship an Arabic-capable TTF in Resources and
    /// assign it (see UiFactory.Font) for production. TextMeshPro with a
    /// proper Arabic font asset is the long-term fix.
    /// </summary>
    public static class ArabicText
    {
        // base letter -> (isolated, final, initial, medial); 0 = form absent
        private static readonly Dictionary<char, char[]> Forms = new Dictionary<char, char[]>
        {
            ['\u0621'] = F(0xFE80, 0, 0, 0),          // hamza
            ['\u0622'] = F(0xFE81, 0xFE82, 0, 0),     // alef madda
            ['\u0623'] = F(0xFE83, 0xFE84, 0, 0),     // alef hamza above
            ['\u0624'] = F(0xFE85, 0xFE86, 0, 0),     // waw hamza
            ['\u0625'] = F(0xFE87, 0xFE88, 0, 0),     // alef hamza below
            ['\u0626'] = F(0xFE89, 0xFE8A, 0xFE8B, 0xFE8C), // yeh hamza
            ['\u0627'] = F(0xFE8D, 0xFE8E, 0, 0),     // alef
            ['\u0628'] = F(0xFE8F, 0xFE90, 0xFE91, 0xFE92), // beh
            ['\u0629'] = F(0xFE93, 0xFE94, 0, 0),     // teh marbuta
            ['\u062A'] = F(0xFE95, 0xFE96, 0xFE97, 0xFE98), // teh
            ['\u062B'] = F(0xFE99, 0xFE9A, 0xFE9B, 0xFE9C), // theh
            ['\u062C'] = F(0xFE9D, 0xFE9E, 0xFE9F, 0xFEA0), // jeem
            ['\u062D'] = F(0xFEA1, 0xFEA2, 0xFEA3, 0xFEA4), // hah
            ['\u062E'] = F(0xFEA5, 0xFEA6, 0xFEA7, 0xFEA8), // khah
            ['\u062F'] = F(0xFEA9, 0xFEAA, 0, 0),     // dal
            ['\u0630'] = F(0xFEAB, 0xFEAC, 0, 0),     // thal
            ['\u0631'] = F(0xFEAD, 0xFEAE, 0, 0),     // reh
            ['\u0632'] = F(0xFEAF, 0xFEB0, 0, 0),     // zain
            ['\u0633'] = F(0xFEB1, 0xFEB2, 0xFEB3, 0xFEB4), // seen
            ['\u0634'] = F(0xFEB5, 0xFEB6, 0xFEB7, 0xFEB8), // sheen
            ['\u0635'] = F(0xFEB9, 0xFEBA, 0xFEBB, 0xFEBC), // sad
            ['\u0636'] = F(0xFEBD, 0xFEBE, 0xFEBF, 0xFEC0), // dad
            ['\u0637'] = F(0xFEC1, 0xFEC2, 0xFEC3, 0xFEC4), // tah
            ['\u0638'] = F(0xFEC5, 0xFEC6, 0xFEC7, 0xFEC8), // zah
            ['\u0639'] = F(0xFEC9, 0xFECA, 0xFECB, 0xFECC), // ain
            ['\u063A'] = F(0xFECD, 0xFECE, 0xFECF, 0xFED0), // ghain
            ['\u0641'] = F(0xFED1, 0xFED2, 0xFED3, 0xFED4), // feh
            ['\u0642'] = F(0xFED5, 0xFED6, 0xFED7, 0xFED8), // qaf
            ['\u0643'] = F(0xFED9, 0xFEDA, 0xFEDB, 0xFEDC), // kaf
            ['\u0644'] = F(0xFEDD, 0xFEDE, 0xFEDF, 0xFEE0), // lam
            ['\u0645'] = F(0xFEE1, 0xFEE2, 0xFEE3, 0xFEE4), // meem
            ['\u0646'] = F(0xFEE5, 0xFEE6, 0xFEE7, 0xFEE8), // noon
            ['\u0647'] = F(0xFEE9, 0xFEEA, 0xFEEB, 0xFEEC), // heh
            ['\u0648'] = F(0xFEED, 0xFEEE, 0, 0),     // waw
            ['\u0649'] = F(0xFEEF, 0xFEF0, 0, 0),     // alef maksura
            ['\u064A'] = F(0xFEF1, 0xFEF2, 0xFEF3, 0xFEF4), // yeh
        };

        private static char[] F(int iso, int fin, int ini, int med) =>
            new[] { (char)iso, (char)fin, (char)ini, (char)med };

        private static bool IsArabic(char c) => Forms.ContainsKey(c);
        private static bool JoinsForward(char c) =>
            Forms.TryGetValue(c, out var f) && f[2] != 0; // has initial form
        private static bool IsDiacritic(char c) => c >= '\u064B' && c <= '\u0652' || c == '\u0670';

        public static string Fix(string s)
        {
            if (string.IsNullOrEmpty(s)) return s;
            bool anyArabic = false;
            foreach (char c in s) if (IsArabic(c)) { anyArabic = true; break; }
            if (!anyArabic) return s;

            var lines = s.Split('\n');
            for (int i = 0; i < lines.Length; i++) lines[i] = FixLine(lines[i]);
            return string.Join("\n", lines);
        }

        private static string FixLine(string s)
        {
            // 1) Shape in logical order.
            var shaped = new List<char>(s.Length);
            for (int i = 0; i < s.Length; i++)
            {
                char c = s[i];
                if (IsDiacritic(c)) continue;
                if (!IsArabic(c)) { shaped.Add(c); continue; }

                // Lam-alef ligature.
                if (c == '\u0644' && i + 1 < s.Length)
                {
                    char lig = s[i + 1] switch
                    {
                        '\u0622' => '\uFEF5', '\u0623' => '\uFEF7',
                        '\u0625' => '\uFEF9', '\u0627' => '\uFEFB', _ => '\0'
                    };
                    if (lig != '\0')
                    {
                        bool prevJoins = i > 0 && JoinsForward(PrevBase(s, i));
                        shaped.Add(prevJoins ? (char)(lig + 1) : lig); // final form follows isolated
                        i++;
                        continue;
                    }
                }

                char prev = PrevBase(s, i), next = NextBase(s, i);
                bool joinPrev = prev != '\0' && JoinsForward(prev);
                bool joinNext = next != '\0' && IsArabic(next) && JoinsForward(c);
                var f = Forms[c];
                shaped.Add(joinPrev && joinNext && f[3] != 0 ? f[3]
                         : joinPrev && f[1] != 0 ? f[1]
                         : joinNext && f[2] != 0 ? f[2]
                         : f[0]);
            }

            // 2) Reverse into visual order, keeping Latin/digit runs intact.
            var sb = new StringBuilder(shaped.Count);
            int end = shaped.Count;
            while (end > 0)
            {
                int start = end - 1;
                if (IsLatinRun(shaped[start]))
                    while (start > 0 && IsLatinRun(shaped[start - 1])) start--;
                for (int j = start; j < end; j++) sb.Append(shaped[j]);
                end = start;
            }
            return sb.ToString();
        }

        private static bool IsLatinRun(char c) =>
            c >= '0' && c <= '9' || c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c == '+' || c == '-';

        private static char PrevBase(string s, int i)
        {
            for (int j = i - 1; j >= 0; j--)
                if (!IsDiacritic(s[j])) return s[j];
            return '\0';
        }

        private static char NextBase(string s, int i)
        {
            for (int j = i + 1; j < s.Length; j++)
                if (!IsDiacritic(s[j])) return s[j];
            return '\0';
        }
    }
}

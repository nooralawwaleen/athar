using System;
using System.Collections.Generic;
using System.Reflection;
using UnityEngine;
using UnityEngine.UI;
using Random = UnityEngine.Random;

namespace CrowAgents
{
    /// <summary>
    /// Main menu, built entirely in code: animated sunny-rooftop backdrop
    /// (the real rooftop map + a wandering/pecking flock + slow camera
    /// drift), Play / Maps / Settings / How to Play panels, English default
    /// with an Arabic toggle in Settings (persisted via <see cref="L"/>).
    ///
    /// Core integration:
    ///   var menu = MenuController.Create();
    ///   menu.OnPlayRequested += mapId => StartRound(mapId);
    ///   menu.Show(); / menu.Hide();
    /// Selected map persists in PlayerPrefs "crowagents.map".
    /// </summary>
    public sealed class MenuController : MonoBehaviour
    {
        public const string MapPrefKey = "crowagents.map";
        public const string SensitivityPrefKey = "crowagents.sensitivity";
        public const string HapticsPrefKey = "crowagents.haptics";

        public event Action<string> OnPlayRequested; // legacy: offline play with selected map
        public event Action<string> OnOfflineRequested;
        public event Action<string> OnOnlineRequested;

        private INetworkLobby _lobby = new StubNetworkLobby();
        /// <summary>Inject the real network implementation (P3/P4); default is the honest stub.</summary>
        public void SetNetworkLobby(INetworkLobby lobby)
        {
            if (_lobby != null) _lobby.Changed -= RefreshLobby;
            _lobby = lobby ?? new StubNetworkLobby();
            _lobby.Changed += RefreshLobby;
            RefreshLobby();
        }
        public string SelectedMap
        {
            get => PlayerPrefs.GetString(MapPrefKey, "rooftop");
            set { PlayerPrefs.SetString(MapPrefKey, value); PlayerPrefs.Save(); RefreshMapCards(); }
        }

        public static MenuController Create()
        {
            var go = new GameObject("MenuController");
            return go.AddComponent<MenuController>();
        }

        private Canvas _canvas;
        private GameObject _backdrop, _mainPanel, _mapsPanel, _settingsPanel, _howPanel,
            _modePanel, _lobbyPanel, _loadoutPanel, _challengesPanel, _profilePanel;
        private Camera _menuCamera;
        private readonly List<(Text label, string key)> _localized = new List<(Text, string)>();
        private readonly List<(string mapId, Image bg, Text title, Text sub)> _mapCards =
            new List<(string, Image, Text, Text)>();
        private Text _roundScoreLabel, _soundValue, _hapticsValue, _langValue;
        private Text _lobbyStatus, _lobbyCode, _readyLabel, _lobbyNote;
        private readonly List<Text> _lobbyRows = new List<Text>();
        private bool _ready;
        private int _round = 1, _score;
        private float _time;

        private sealed class MenuBird
        {
            public Transform Root; public Transform Head; public Transform WingL, WingR;
            public Vector3 Target; public float PeckTimer, FlapTimer, Speed;
        }
        private readonly List<MenuBird> _birds = new List<MenuBird>();

        // -------------------------------------------------------------- lifecycle

        private void Awake()
        {
            BuildBackdrop();
            BuildUi();
            L.LanguageChanged += RefreshTexts;
            RefreshTexts();
            ShowPanel(_mainPanel);
        }

        private void OnDestroy() => L.LanguageChanged -= RefreshTexts;

        public void Show()
        {
            gameObject.SetActive(true);
            if (_canvas != null) _canvas.gameObject.SetActive(true);
            if (_backdrop != null) _backdrop.SetActive(true);
            ShowPanel(_mainPanel);
        }

        public void Hide()
        {
            if (_canvas != null) _canvas.gameObject.SetActive(false);
            if (_backdrop != null) _backdrop.SetActive(false);
        }

        public void SetRoundScore(int round, int score)
        {
            _round = round; _score = score;
            if (_roundScoreLabel != null)
                _roundScoreLabel.text = L.DisplayFormat("roundScore", _round, _score);
        }

        private void Update()
        {
            _time += Time.deltaTime;
            if (_menuCamera != null && _backdrop.activeSelf)
            {
                float a = Mathf.Sin(_time * 0.05f) * 0.35f;
                _menuCamera.transform.position = new Vector3(Mathf.Sin(a) * 26f, 13f, -Mathf.Cos(a) * 26f);
                _menuCamera.transform.LookAt(new Vector3(0f, 1.2f, 2f));
            }
            foreach (var b in _birds) AnimateBird(b);
        }

        // -------------------------------------------------------------- backdrop

        private void BuildBackdrop()
        {
            _backdrop = new GameObject("MenuBackdrop");
            _backdrop.transform.SetParent(transform, false);
            // Core GameManager.BuildMenu() already builds the rooftop + flock
            // when present (Bootstrap creates it before the menu); building a
            // second identical map would z-fight. Standalone, we build it.
            if (!CoreBackdropPresent())
                MapBuilderFactory.Create("rooftop").Build(_backdrop.transform);

            var camGo = new GameObject("MenuCamera");
            camGo.transform.SetParent(_backdrop.transform, false);
            _menuCamera = camGo.AddComponent<Camera>();
            _menuCamera.fieldOfView = 55f;
            _menuCamera.farClipPlane = 400f;
            camGo.AddComponent<AudioListener>();

            for (int i = 0; i < 16; i++) _birds.Add(MakeBird(i));
        }

        private static bool CoreBackdropPresent()
        {
            var t = Type.GetType("CrowAgents.GameManager, Assembly-CSharp");
            var prop = t?.GetProperty("Instance", BindingFlags.Public | BindingFlags.Static);
            return prop?.GetValue(null) != null;
        }

        private MenuBird MakeBird(int index)
        {
            var root = TryCoreCrow() ?? MakeSimpleCrow();
            root.transform.SetParent(_backdrop.transform, false);
            root.transform.position = new Vector3(Random.Range(-15f, 15f), 0f, Random.Range(-10f, 10f));
            var bird = new MenuBird
            {
                Root = root.transform,
                Head = root.transform.Find("Head"),
                WingL = root.transform.Find("WingL"),
                WingR = root.transform.Find("WingR"),
                Speed = Random.Range(0.7f, 1.3f),
            };
            bird.Target = bird.Root.position;
            return bird;
        }

        /// <summary>Use core's CrowFactory when it exists (reflection, so this
        /// compiles before core lands): static CreateCrow/BuildCrow/Create
        /// returning a GameObject, optionally taking a Transform parent.</summary>
        private GameObject TryCoreCrow()
        {
            foreach (var typeName in new[] { "CrowAgents.CrowFactory", "CrowAgents.Core.CrowFactory" })
            {
                var type = Type.GetType(typeName + ", Assembly-CSharp");
                if (type == null) continue;
                foreach (var methodName in new[] { "CreateCrow", "BuildCrow", "Create" })
                {
                    foreach (var m in type.GetMethods(BindingFlags.Public | BindingFlags.Static))
                    {
                        if (m.Name != methodName || m.ReturnType != typeof(GameObject)) continue;
                        var ps = m.GetParameters();
                        try
                        {
                            if (ps.Length == 0) return (GameObject)m.Invoke(null, null);
                            if (ps.Length == 1 && ps[0].ParameterType == typeof(Transform))
                                return (GameObject)m.Invoke(null, new object[] { _backdrop.transform });
                        }
                        catch (Exception e)
                        {
                            Debug.LogWarning($"[CrowAgents] CrowFactory.{methodName} failed: {e.Message}");
                            return null;
                        }
                    }
                }
            }
            return null;
        }

        private GameObject MakeSimpleCrow()
        {
            var root = new GameObject("MenuCrow");
            var feathers = Resources.Load<Texture2D>("Textures/tex-feathers");
            var bodyMat = new Material(Shader.Find(
                UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline != null
                    ? "Universal Render Pipeline/Lit" : "Standard"));
            if (feathers != null) bodyMat.mainTexture = feathers;
            var tint = new Color(0.16f, 0.16f, 0.2f);
            if (bodyMat.HasProperty("_BaseColor")) bodyMat.SetColor("_BaseColor", tint);
            if (bodyMat.HasProperty("_Color")) bodyMat.SetColor("_Color", tint);
            var beakMat = new Material(bodyMat.shader);
            if (beakMat.HasProperty("_BaseColor")) beakMat.SetColor("_BaseColor", new Color(0.95f, 0.65f, 0.15f));
            if (beakMat.HasProperty("_Color")) beakMat.SetColor("_Color", new Color(0.95f, 0.65f, 0.15f));

            GameObject Part(string name, PrimitiveType type, Vector3 pos, Vector3 scale, Material mat, Transform parent)
            {
                var go = GameObject.CreatePrimitive(type);
                go.name = name;
                go.transform.SetParent(parent, false);
                go.transform.localPosition = pos;
                go.transform.localScale = scale;
                go.GetComponent<MeshRenderer>().sharedMaterial = mat;
                Destroy(go.GetComponent<Collider>());
                return go;
            }

            Part("Body", PrimitiveType.Sphere, new Vector3(0f, 0.42f, 0f), new Vector3(0.55f, 0.5f, 0.8f), bodyMat, root.transform);
            var head = new GameObject("Head");
            head.transform.SetParent(root.transform, false);
            head.transform.localPosition = new Vector3(0f, 0.72f, 0.34f);
            Part("Skull", PrimitiveType.Sphere, Vector3.zero, new Vector3(0.36f, 0.36f, 0.38f), bodyMat, head.transform);
            var beak = Part("Beak", PrimitiveType.Cylinder, new Vector3(0f, -0.02f, 0.3f),
                            new Vector3(0.1f, 0.16f, 0.1f), beakMat, head.transform);
            beak.transform.rotation = Quaternion.Euler(90f, 0f, 0f);
            // Sunglasses + moustache: the agent tell.
            Part("Shades", PrimitiveType.Cube, new Vector3(0f, 0.05f, 0.16f), new Vector3(0.34f, 0.09f, 0.06f), beakMat, head.transform);
            var tail = Part("Tail", PrimitiveType.Cube, new Vector3(0f, 0.5f, -0.5f),
                            new Vector3(0.3f, 0.05f, 0.45f), bodyMat, root.transform);
            tail.transform.rotation = Quaternion.Euler(-18f, 0f, 0f);
            var wingL = Part("WingL", PrimitiveType.Sphere, new Vector3(-0.3f, 0.5f, -0.02f),
                             new Vector3(0.12f, 0.34f, 0.62f), bodyMat, root.transform);
            var wingR = Part("WingR", PrimitiveType.Sphere, new Vector3(0.3f, 0.5f, -0.02f),
                             new Vector3(0.12f, 0.34f, 0.62f), bodyMat, root.transform);
            wingL.name = "WingL"; wingR.name = "WingR";
            return root;
        }

        private void AnimateBird(MenuBird b)
        {
            if (b.Root == null) return;
            Vector3 pos = b.Root.position;
            Vector3 to = b.Target - pos; to.y = 0f;
            if (to.magnitude < 0.4f)
            {
                b.PeckTimer -= Time.deltaTime;
                if (b.PeckTimer <= 0f)
                {
                    b.PeckTimer = Random.Range(1.2f, 3.5f);
                    b.Target = new Vector3(Random.Range(-17f, 17f), 0f, Random.Range(-12f, 12f));
                    if (Random.value < 0.25f) b.FlapTimer = 0.7f;
                }
                // Peck: head dips in a quick bob.
                if (b.Head != null)
                {
                    float dip = Mathf.Max(0f, Mathf.Sin(Time.time * 7f + b.Speed * 10f)) * 0.5f;
                    b.Head.localRotation = Quaternion.Euler(dip * 55f, 0f, 0f);
                }
            }
            else
            {
                Vector3 dir = to.normalized;
                pos += dir * b.Speed * Time.deltaTime;
                pos.y = Mathf.Abs(Mathf.Sin(Time.time * 9f + b.Speed * 20f)) * 0.05f; // waddle bob
                b.Root.position = pos;
                b.Root.rotation = Quaternion.Slerp(b.Root.rotation,
                    Quaternion.LookRotation(dir), Time.deltaTime * 4f);
                b.Root.rotation *= Quaternion.Euler(0f, 0f, Mathf.Sin(Time.time * 9f + b.Speed * 20f) * 4f);
                if (b.Head != null) b.Head.localRotation = Quaternion.identity;
            }
            if (b.FlapTimer > 0f)
            {
                b.FlapTimer -= Time.deltaTime;
                float flap = Mathf.Sin(Time.time * 26f) * 55f;
                if (b.WingL != null) b.WingL.localRotation = Quaternion.Euler(0f, 0f, flap);
                if (b.WingR != null) b.WingR.localRotation = Quaternion.Euler(0f, 0f, -flap);
            }
            else
            {
                if (b.WingL != null) b.WingL.localRotation = Quaternion.identity;
                if (b.WingR != null) b.WingR.localRotation = Quaternion.identity;
            }
        }

        // -------------------------------------------------------------- UI

        private Text Loc(Transform parent, string name, string key, int size, Color color,
                         TextAnchor align = TextAnchor.MiddleCenter, FontStyle style = FontStyle.Normal)
        {
            var t = UiFactory.Label(parent, name, L.Display(key), size, color, align, style);
            _localized.Add((t, key));
            return t;
        }

        private Text LocButton(Transform parent, string name, string key, Vector2 anchor,
                               Vector2 pos, Vector2 size, Color bg, Action onClick, int fontSize = 44)
        {
            var t = UiFactory.Button(parent, name, L.Display(key), anchor, pos, size, bg, onClick, fontSize);
            _localized.Add((t, key));
            return t;
        }

        private GameObject Panel(string name)
        {
            var rt = UiFactory.Rect(_canvas.transform, name, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            return rt.gameObject;
        }

        private void BuildUi()
        {
            _canvas = UiFactory.MakeCanvas("MenuCanvas", sortingOrder: 10);
            _canvas.transform.SetParent(transform, false);

            // ---- main panel
            _mainPanel = Panel("MainPanel");
            var title = Loc(_mainPanel.transform, "Title", "title", 120, UiFactory.Cream,
                            style: FontStyle.Bold);
            UiFactory.Place(title.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -130f), new Vector2(1400f, 160f));
            var subtitle = Loc(_mainPanel.transform, "Subtitle", "subtitle", 42, UiFactory.Cream);
            UiFactory.Place(subtitle.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -235f), new Vector2(1400f, 70f));
            _roundScoreLabel = UiFactory.Label(_mainPanel.transform, "RoundScore", string.Empty, 38, UiFactory.Accent);
            UiFactory.Place(_roundScoreLabel.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -300f), new Vector2(900f, 60f));
            SetRoundScore(_round, _score);

            var center = new Vector2(0.5f, 0.5f);
            // GDD 2.0 §11 main menu: Play / Offline / Online / Loadout /
            // Challenges / Settings / Profile (+ How to Play, Maps via Play).
            LocButton(_mainPanel.transform, "PlayButton", "play", center, new Vector2(0f, 90f),
                      new Vector2(620f, 135f), UiFactory.Accent, () => ShowPanel(_modePanel), fontSize: 68);
            LocButton(_mainPanel.transform, "OfflineButton", "offline", center, new Vector2(-320f, -55f),
                      new Vector2(600f, 110f), UiFactory.Cream, () => ShowPanel(_mapsPanel), fontSize: 52);
            LocButton(_mainPanel.transform, "OnlineButton", "online", center, new Vector2(320f, -55f),
                      new Vector2(600f, 110f), UiFactory.Sky, () => { ShowPanel(_lobbyPanel); RefreshLobby(); }, fontSize: 52);
            LocButton(_mainPanel.transform, "LoadoutButton", "loadout", center, new Vector2(-320f, -195f),
                      new Vector2(600f, 100f), UiFactory.Cream, () => ShowPanel(_loadoutPanel));
            LocButton(_mainPanel.transform, "ChallengesButton", "challenges", center, new Vector2(320f, -195f),
                      new Vector2(600f, 100f), UiFactory.Cream, () => ShowPanel(_challengesPanel));
            LocButton(_mainPanel.transform, "SettingsButton", "settings", center, new Vector2(-320f, -325f),
                      new Vector2(600f, 100f), UiFactory.Cream, () => ShowPanel(_settingsPanel));
            LocButton(_mainPanel.transform, "ProfileButton", "profile", center, new Vector2(320f, -325f),
                      new Vector2(600f, 100f), UiFactory.Cream, () => ShowPanel(_profilePanel));
            LocButton(_mainPanel.transform, "HowButton", "howToPlay", new Vector2(1f, 0f), new Vector2(-270f, 75f),
                      new Vector2(460f, 90f), UiFactory.Cream, () => ShowPanel(_howPanel), fontSize: 38);

            // ---- maps panel
            _mapsPanel = Panel("MapsPanel");
            UiFactory.PanelImage(_mapsPanel.transform, "Dim", new Color(0f, 0f, 0f, 0.35f),
                                 Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var mapsTitle = Loc(_mapsPanel.transform, "Title", "chooseMissionArea", 72, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(mapsTitle.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -110f), new Vector2(1400f, 110f));
            var flock = Loc(_mapsPanel.transform, "Flock", "agentsFlock", 38, UiFactory.Accent);
            UiFactory.Place(flock.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -190f), new Vector2(1200f, 60f));
            string[] ids = MapBuilderFactory.MapIds;
            for (int i = 0; i < ids.Length; i++)
            {
                string id = ids[i];
                float x = (i - 1) * 590f;
                var card = UiFactory.Rect(_mapsPanel.transform, $"Card_{id}", center, center, Vector2.zero, Vector2.zero);
                UiFactory.Place(card, center, new Vector2(x, 40f), new Vector2(540f, 460f));
                var bg = card.gameObject.AddComponent<Image>();
                bg.color = UiFactory.Cream;
                var btn = card.gameObject.AddComponent<Button>();
                btn.targetGraphic = bg;
                btn.onClick.AddListener(() => { SelectedMap = id; AudioSynth.Play("peck"); });
                var cardTitle = Loc(card, "Title", "map_" + id, 58, UiFactory.Ink, style: FontStyle.Bold);
                UiFactory.Place(cardTitle.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -80f), new Vector2(500f, 90f));
                var cardSub = Loc(card, "Sub", "mapSub_" + id, 34, UiFactory.Ink);
                UiFactory.Place(cardSub.rectTransform, center, new Vector2(0f, -30f), new Vector2(480f, 260f));
                _mapCards.Add((id, bg, cardTitle, cardSub));
            }
            LocButton(_mapsPanel.transform, "PlayButton", "play", center, new Vector2(0f, -320f),
                      new Vector2(520f, 115f), UiFactory.Accent, () =>
                      {
                          AudioSynth.Play("caw");
                          // Fire Offline only: Bootstrap also subscribes to
                          // OnPlayRequested, firing both would start twice.
                          OnOfflineRequested?.Invoke(SelectedMap);
                      }, fontSize: 56);
            LocButton(_mapsPanel.transform, "BackButton", "back", new Vector2(0f, 0f), new Vector2(190f, 80f),
                      new Vector2(320f, 95f), UiFactory.Cream, () => ShowPanel(_mainPanel));

            // ---- settings panel
            _settingsPanel = Panel("SettingsPanel");
            UiFactory.PanelImage(_settingsPanel.transform, "Dim", new Color(0f, 0f, 0f, 0.45f),
                                 Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var sheet = UiFactory.PanelImage(_settingsPanel.transform, "Sheet", UiFactory.Panel,
                                             center, center, new Vector2(-560f, -400f), new Vector2(560f, 400f));
            sheet.raycastTarget = true;
            var setTitle = Loc(_settingsPanel.transform, "Title", "settings", 68, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(setTitle.rectTransform, center, new Vector2(0f, 320f), new Vector2(900f, 100f));

            var langLabel = Loc(_settingsPanel.transform, "LangLabel", "language", 44, UiFactory.Cream,
                                TextAnchor.MiddleLeft);
            UiFactory.Place(langLabel.rectTransform, center, new Vector2(-280f, 210f), new Vector2(440f, 70f));
            _langValue = UiFactory.Button(_settingsPanel.transform, "LangToggle",
                L.Arabic ? "العربية" : "English", center, new Vector2(300f, 210f),
                new Vector2(400f, 95f), UiFactory.Accent, () =>
                {
                    L.Arabic = !L.Arabic; // persists + raises LanguageChanged
                    AudioSynth.Play("peck");
                }, fontSize: 44);

            var soundLabel = Loc(_settingsPanel.transform, "SoundLabel", "enableSounds", 44, UiFactory.Cream,
                                 TextAnchor.MiddleLeft);
            UiFactory.Place(soundLabel.rectTransform, center, new Vector2(-280f, 90f), new Vector2(440f, 70f));
            _soundValue = UiFactory.Button(_settingsPanel.transform, "SoundToggle", "ON", center,
                new Vector2(300f, 90f), new Vector2(400f, 95f), UiFactory.Cream, () =>
                {
                    AudioSynth.Instance.Enabled = !AudioSynth.Instance.Enabled;
                    RefreshSettingsValues();
                });

            var hapLabel = Loc(_settingsPanel.transform, "HapticsLabel", "hapticsToggle", 40, UiFactory.Cream,
                               TextAnchor.MiddleLeft);
            UiFactory.Place(hapLabel.rectTransform, center, new Vector2(-280f, -30f), new Vector2(440f, 90f));
            _hapticsValue = UiFactory.Button(_settingsPanel.transform, "HapticsToggle", "ON", center,
                new Vector2(300f, -30f), new Vector2(400f, 95f), UiFactory.Cream, () =>
                {
                    bool on = PlayerPrefs.GetInt(HapticsPrefKey, 1) != 0;
                    PlayerPrefs.SetInt(HapticsPrefKey, on ? 0 : 1);
                    PlayerPrefs.Save();
                    RefreshSettingsValues();
                });

            var sensLabel = Loc(_settingsPanel.transform, "SensLabel", "cameraSensitivity", 44, UiFactory.Cream,
                                TextAnchor.MiddleLeft);
            UiFactory.Place(sensLabel.rectTransform, center, new Vector2(-280f, -150f), new Vector2(440f, 70f));
            var sliderRt = UiFactory.Rect(_settingsPanel.transform, "Sensitivity", center, center, Vector2.zero, Vector2.zero);
            UiFactory.Place(sliderRt, center, new Vector2(300f, -150f), new Vector2(400f, 60f));
            var slider = sliderRt.gameObject.AddComponent<Slider>();
            slider.minValue = 0.3f; slider.maxValue = 2.5f;
            slider.value = PlayerPrefs.GetFloat(SensitivityPrefKey, 1f);
            var track = UiFactory.PanelImage(sliderRt, "Track", new Color(1f, 1f, 1f, 0.35f),
                                             new Vector2(0f, 0.5f), new Vector2(1f, 0.5f),
                                             new Vector2(0f, -8f), new Vector2(0f, 8f));
            var fillRt = UiFactory.Rect(sliderRt, "Fill", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var fill = fillRt.gameObject.AddComponent<Image>();
            fill.color = UiFactory.Accent; fill.raycastTarget = false;
            slider.fillRect = fillRt;
            var handleRt = UiFactory.Rect(sliderRt, "Handle", center, center, Vector2.zero, Vector2.zero);
            UiFactory.Place(handleRt, center, Vector2.zero, new Vector2(44f, 44f));
            var handle = handleRt.gameObject.AddComponent<Image>();
            handle.color = UiFactory.Cream;
            slider.handleRect = handleRt;
            slider.targetGraphic = handle;
            slider.onValueChanged.AddListener(v =>
            {
                PlayerPrefs.SetFloat(SensitivityPrefKey, v);
                PlayerPrefs.Save();
            });

            var saved = Loc(_settingsPanel.transform, "Saved", "settingsSaved", 32,
                            new Color(1f, 1f, 1f, 0.75f));
            UiFactory.Place(saved.rectTransform, center, new Vector2(0f, -260f), new Vector2(1000f, 60f));
            LocButton(_settingsPanel.transform, "BackButton", "back", center, new Vector2(0f, -345f),
                      new Vector2(360f, 90f), UiFactory.Cream, () => ShowPanel(_mainPanel));
            RefreshSettingsValues();

            // ---- how to play panel
            _howPanel = Panel("HowPanel");
            UiFactory.PanelImage(_howPanel.transform, "Dim", new Color(0f, 0f, 0f, 0.45f),
                                 Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var howSheet = UiFactory.PanelImage(_howPanel.transform, "Sheet", UiFactory.Panel,
                                                center, center, new Vector2(-820f, -450f), new Vector2(820f, 450f));
            howSheet.raycastTarget = true;
            var howTitle = Loc(_howPanel.transform, "Title", "howToPlay", 64, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(howTitle.rectTransform, center, new Vector2(0f, 385f), new Vector2(1200f, 95f));
            for (int i = 1; i <= 6; i++)
            {
                float y = 285f - (i - 1) * 112f;
                var rowTitle = Loc(_howPanel.transform, $"Row{i}Title", $"howTo{i}Title", 38, UiFactory.Accent,
                                   TextAnchor.MiddleLeft, FontStyle.Bold);
                UiFactory.Place(rowTitle.rectTransform, center, new Vector2(-430f, y), new Vector2(700f, 55f));
                var rowBody = Loc(_howPanel.transform, $"Row{i}Body", $"howTo{i}Body", 30, UiFactory.Cream,
                                  TextAnchor.UpperLeft);
                UiFactory.Place(rowBody.rectTransform, center, new Vector2(330f, y - 8f), new Vector2(880f, 100f));
            }
            LocButton(_howPanel.transform, "BackButton", "back", center, new Vector2(0f, -395f),
                      new Vector2(360f, 90f), UiFactory.Cream, () => ShowPanel(_mainPanel));

            BuildModePanel(center);
            BuildLobbyPanel(center);
            BuildSimplePanels(center);
            _lobby.Changed += RefreshLobby;
            RefreshMapCards();
        }

        // GDD §11 Mode Select: Offline vs Online explained.
        private void BuildModePanel(Vector2 center)
        {
            _modePanel = Panel("ModePanel");
            UiFactory.PanelImage(_modePanel.transform, "Dim", new Color(0f, 0f, 0f, 0.35f),
                                 Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var title = Loc(_modePanel.transform, "Title", "modeSelect", 76, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(title.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -115f), new Vector2(1300f, 110f));
            void Card(float x, string nameKey, string descKey, Color bg, Action onClick)
            {
                var card = UiFactory.Rect(_modePanel.transform, "Card_" + nameKey, center, center, Vector2.zero, Vector2.zero);
                UiFactory.Place(card, center, new Vector2(x, 30f), new Vector2(760f, 520f));
                var img = card.gameObject.AddComponent<Image>(); img.color = bg;
                var btn = card.gameObject.AddComponent<Button>(); btn.targetGraphic = img;
                btn.onClick.AddListener(() => onClick());
                var t = Loc(card, "Title", nameKey, 64, UiFactory.Ink, style: FontStyle.Bold);
                UiFactory.Place(t.rectTransform, new Vector2(0.5f, 1f), new Vector2(0f, -85f), new Vector2(700f, 95f));
                var d = Loc(card, "Desc", descKey, 36, UiFactory.Ink);
                UiFactory.Place(d.rectTransform, center, new Vector2(0f, -45f), new Vector2(680f, 330f));
            }
            Card(-420f, "offline", "offlineDesc", UiFactory.Cream, () => ShowPanel(_mapsPanel));
            Card(420f, "online", "onlineDesc", UiFactory.Sky, () => { ShowPanel(_lobbyPanel); RefreshLobby(); });
            LocButton(_modePanel.transform, "BackButton", "back", new Vector2(0f, 0f), new Vector2(190f, 80f),
                      new Vector2(320f, 95f), UiFactory.Cream, () => ShowPanel(_mainPanel));
        }

        // GDD §11 Online Lobby shell wired to INetworkLobby (stub by default).
        private void BuildLobbyPanel(Vector2 center)
        {
            _lobbyPanel = Panel("LobbyPanel");
            UiFactory.PanelImage(_lobbyPanel.transform, "Dim", new Color(0f, 0f, 0f, 0.45f),
                                 Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var sheet = UiFactory.PanelImage(_lobbyPanel.transform, "Sheet", UiFactory.Panel,
                                             center, center, new Vector2(-800f, -450f), new Vector2(800f, 450f));
            sheet.raycastTarget = true;
            var title = Loc(_lobbyPanel.transform, "Title", "lobby", 66, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(title.rectTransform, center, new Vector2(0f, 385f), new Vector2(1200f, 95f));
            _lobbyStatus = UiFactory.Label(_lobbyPanel.transform, "Status", string.Empty, 38, UiFactory.Accent);
            UiFactory.Place(_lobbyStatus.rectTransform, center, new Vector2(-380f, 310f), new Vector2(720f, 60f));
            _lobbyCode = UiFactory.Label(_lobbyPanel.transform, "Code", string.Empty, 38, UiFactory.Cream);
            UiFactory.Place(_lobbyCode.rectTransform, center, new Vector2(430f, 310f), new Vector2(620f, 60f));
            for (int i = 0; i < 8; i++)
            {
                var row = UiFactory.Label(_lobbyPanel.transform, $"Player{i}", string.Empty, 40,
                                          UiFactory.Cream, TextAnchor.MiddleLeft);
                UiFactory.Place(row.rectTransform, center,
                                new Vector2(i < 4 ? -400f : 400f, 215f - (i % 4) * 78f),
                                new Vector2(700f, 65f));
                _lobbyRows.Add(row);
            }
            LocButton(_lobbyPanel.transform, "QuickMatchButton", "quickMatch", center, new Vector2(-560f, -120f),
                      new Vector2(480f, 100f), UiFactory.Accent, () => _lobby.QuickMatch(), fontSize: 42);
            LocButton(_lobbyPanel.transform, "CreateRoomButton", "createRoom", center, new Vector2(0f, -120f),
                      new Vector2(480f, 100f), UiFactory.Cream, () => _lobby.CreatePrivateRoom(), fontSize: 42);
            _readyLabel = LocButton(_lobbyPanel.transform, "ReadyButton", "ready", center, new Vector2(560f, -120f),
                      new Vector2(480f, 100f), UiFactory.Good, () =>
                      {
                          _ready = !_ready;
                          _lobby.SetReady(_ready);
                          if (_ready) OnOnlineRequested?.Invoke(SelectedMap);
                      }, fontSize: 46);
            // P3 loopback debug row: join by invite code + drop/reconnect (§7.2).
            LocButton(_lobbyPanel.transform, "JoinRoomButton", "joinRoom", center, new Vector2(-560f, -240f),
                      new Vector2(480f, 90f), UiFactory.Sky, () => _lobby.JoinPrivateRoom(_lobby.InviteCode), fontSize: 40);
            LocButton(_lobbyPanel.transform, "SimulateDropButton", "simulateDrop", center, new Vector2(0f, -240f),
                      new Vector2(480f, 90f), UiFactory.Cream, () => _lobby.SimulateDrop(), fontSize: 40);
            LocButton(_lobbyPanel.transform, "ReconnectButton", "reconnect", center, new Vector2(560f, -240f),
                      new Vector2(480f, 90f), UiFactory.Cream, () => _lobby.SimulateReconnect(), fontSize: 40);
            _lobbyNote = UiFactory.Label(_lobbyPanel.transform, "Note", string.Empty, 32,
                                         new Color(1f, 1f, 1f, 0.85f));
            UiFactory.Place(_lobbyNote.rectTransform, center, new Vector2(0f, -330f), new Vector2(1500f, 50f));
            LocButton(_lobbyPanel.transform, "BackButton", "back", center, new Vector2(0f, -405f),
                      new Vector2(360f, 90f), UiFactory.Cream, () =>
                      {
                          _ready = false; _lobby.Leave(); ShowPanel(_mainPanel);
                      });
        }

        private void RefreshLobby()
        {
            if (_lobbyStatus == null) return;
            string stateKey = _lobby.State == ConnectionState.Disconnected ? "notConnected"
                            : _lobby.State == ConnectionState.Reconnecting ? "reconnecting"
                            : _lobby.IsLocalDebug ? "localDebug" : "connected";
            _lobbyStatus.text = ArabicText.Fix(L.Get("connectionStatus") + ": " + L.Get(stateKey));
            if (_lobbyNote != null)
            {
                // Honest status: loopback is labelled not-connected-online
                // until a real P4 transport lands (GDD §7/§17).
                string note = L.Get(_lobby.StatusNoteKey);
                if (!string.IsNullOrEmpty(_lobby.DebugInfo)) note += "  ·  " + _lobby.DebugInfo;
                _lobbyNote.text = ArabicText.Fix(note);
            }
            _lobbyCode.text = ArabicText.Fix(L.Get("inviteCode") + ": " +
                              (string.IsNullOrEmpty(_lobby.InviteCode) ? "----" : _lobby.InviteCode));
            var players = _lobby.Players;
            for (int i = 0; i < _lobbyRows.Count; i++)
            {
                if (i < players.Count)
                {
                    var pl = players[i];
                    // Bots are ALWAYS labelled (GDD §3.2).
                    string name = pl.IsBot ? $"{pl.Name}  [{L.Get("bot")}]" : pl.Name;
                    string ping = pl.PingMs >= 0 ? $"  {pl.PingMs}ms" : string.Empty;
                    _lobbyRows[i].text = ArabicText.Fix(
                        $"{name}   {(pl.IsReady ? L.Get("ready") : L.Get("notReady"))}{ping}");
                }
                else _lobbyRows[i].text = L.Display("emptySlot");
            }
            if (_readyLabel != null) _readyLabel.text = L.Display(_ready ? "notReady" : "ready");
        }

        // Loadout / Challenges / Profile shells (GDD §11/§13, phase P6).
        private void BuildSimplePanels(Vector2 center)
        {
            GameObject SheetPanel(string name, string titleKey)
            {
                var panel = Panel(name);
                UiFactory.PanelImage(panel.transform, "Dim", new Color(0f, 0f, 0f, 0.45f),
                                     Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
                var sheet = UiFactory.PanelImage(panel.transform, "Sheet", UiFactory.Panel,
                                                 center, center, new Vector2(-700f, -420f), new Vector2(700f, 420f));
                sheet.raycastTarget = true;
                var t = Loc(panel.transform, "Title", titleKey, 66, UiFactory.Cream, style: FontStyle.Bold);
                UiFactory.Place(t.rectTransform, center, new Vector2(0f, 345f), new Vector2(1100f, 95f));
                LocButton(panel.transform, "BackButton", "back", center, new Vector2(0f, -350f),
                          new Vector2(360f, 90f), UiFactory.Cream, () => ShowPanel(_mainPanel));
                return panel;
            }

            _loadoutPanel = SheetPanel("LoadoutPanel", "loadout");
            string[] cosmetics = { "cosmeticShades", "cosmeticMoustache", "cosmeticHat", "cosmeticNone" };
            for (int i = 0; i < cosmetics.Length; i++)
            {
                string key = cosmetics[i];
                LocButton(_loadoutPanel.transform, "Cosmetic_" + key, key, center,
                          new Vector2((i % 2 == 0 ? -300f : 300f), 170f - (i / 2) * 150f),
                          new Vector2(540f, 115f), UiFactory.Cream, () =>
                          {
                              PlayerPrefs.SetString("crowagents.cosmetic", key);
                              PlayerPrefs.Save();
                              AudioSynth.Play("peck");
                          }, fontSize: 44);
            }
            var note = Loc(_loadoutPanel.transform, "Note", "loadoutNote", 34, UiFactory.Accent);
            UiFactory.Place(note.rectTransform, center, new Vector2(0f, -205f), new Vector2(1100f, 60f));

            _challengesPanel = SheetPanel("ChallengesPanel", "challenges");
            var daily = Loc(_challengesPanel.transform, "Daily", "dailyChallenges", 46, UiFactory.Accent,
                            TextAnchor.MiddleLeft, FontStyle.Bold);
            UiFactory.Place(daily.rectTransform, center, new Vector2(-320f, 235f), new Vector2(640f, 65f));
            string[] rows = { "challengeWin", "challengeStealth", "challengePeck" };
            for (int i = 0; i < rows.Length; i++)
            {
                var row = Loc(_challengesPanel.transform, "Row" + i, rows[i], 40, UiFactory.Cream,
                              TextAnchor.MiddleLeft);
                UiFactory.Place(row.rectTransform, center, new Vector2(-320f, 150f - i * 85f), new Vector2(900f, 65f));
                var prog = UiFactory.Label(_challengesPanel.transform, "Prog" + i, "0/1", 40, UiFactory.Accent);
                UiFactory.Place(prog.rectTransform, center, new Vector2(480f, 150f - i * 85f), new Vector2(220f, 65f));
            }
            var weekly = Loc(_challengesPanel.transform, "Weekly", "weeklyChallenges", 46, UiFactory.Accent,
                             TextAnchor.MiddleLeft, FontStyle.Bold);
            UiFactory.Place(weekly.rectTransform, center, new Vector2(-320f, -140f), new Vector2(640f, 65f));
            var soon = Loc(_challengesPanel.transform, "Soon", "comingSoon", 38,
                           new Color(1f, 1f, 1f, 0.75f), TextAnchor.MiddleLeft);
            UiFactory.Place(soon.rectTransform, center, new Vector2(-320f, -220f), new Vector2(640f, 60f));

            _profilePanel = SheetPanel("ProfilePanel", "profile");
            var guest = Loc(_profilePanel.transform, "Guest", "guest", 72, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(guest.rectTransform, center, new Vector2(0f, 200f), new Vector2(800f, 100f));
            var lvl = UiFactory.Label(_profilePanel.transform, "Level", L.DisplayFormat("level", 1), 46, UiFactory.Accent);
            UiFactory.Place(lvl.rectTransform, center, new Vector2(0f, 95f), new Vector2(800f, 70f));
            var profScore = UiFactory.Label(_profilePanel.transform, "Score", string.Empty, 42, UiFactory.Cream);
            UiFactory.Place(profScore.rectTransform, center, new Vector2(0f, -10f), new Vector2(800f, 65f));
            profScore.text = ArabicText.Fix(L.Get("score") + ": " + _score);
        }

        private void ShowPanel(GameObject panel)
        {
            foreach (var p in new[] { _mainPanel, _mapsPanel, _settingsPanel, _howPanel,
                                      _modePanel, _lobbyPanel, _loadoutPanel, _challengesPanel, _profilePanel })
                if (p != null) p.SetActive(p == panel);
        }

        private void RefreshMapCards()
        {
            foreach (var (id, bg, _, _) in _mapCards)
                bg.color = id == SelectedMap ? UiFactory.Accent : UiFactory.Cream;
        }

        private void RefreshSettingsValues()
        {
            if (_soundValue != null) _soundValue.text = AudioSynth.Instance.Enabled ? "ON" : "OFF";
            if (_hapticsValue != null)
                _hapticsValue.text = PlayerPrefs.GetInt(HapticsPrefKey, 1) != 0 ? "ON" : "OFF";
        }

        private void RefreshTexts()
        {
            foreach (var (label, key) in _localized)
                if (label != null) label.text = L.Display(key);
            if (_langValue != null) _langValue.text = ArabicText.Fix(L.Arabic ? "العربية" : "English");
            SetRoundScore(_round, _score);
            RefreshSettingsValues();
            RefreshLobby();
        }
    }
}

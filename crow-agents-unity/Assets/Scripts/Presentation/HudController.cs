using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace CrowAgents
{
    /// <summary>
    /// In-round HUD, built in code (GDD 2.0 §11): health + suspicion bars,
    /// timer, ammo, agents left, message line, EXPOSED banner, crosshair
    /// (while aiming), network status indicator (online only), floating
    /// left joystick, drag-to-look area, and right-hand action buttons
    /// (Fire/Aim/Peck/Caw/Flutter/Reload + Pause). All input is written to
    /// the <see cref="HudInput"/> contract for core gameplay to consume.
    ///
    /// Core integration:
    ///   var hud = HudController.Create();
    ///   hud.SetHealth(0.8f); hud.SetSuspicion(42f); hud.SetTimer(95f);
    ///   hud.SetAmmo(4, 6); hud.SetAgentsLeft(5); hud.ShowMessageKey("msgStart");
    ///   hud.SetNetworkStatus(true, ConnectionState.Connected, 38);
    /// </summary>
    public sealed class HudController : MonoBehaviour
    {
        public static HudController Create()
        {
            var go = new GameObject("HudController");
            return go.AddComponent<HudController>();
        }

        private Canvas _canvas;
        private Image _healthFill, _suspicionFill;
        private Text _timerLabel, _ammoLabel, _agentsLabel, _messageLabel,
                     _exposedLabel, _networkLabel, _healthText, _suspicionText;
        private GameObject _crosshair, _networkPill;
        private RectTransform _joyBase, _joyKnob;
        private readonly List<(Text label, string key)> _localized = new List<(Text, string)>();
        private float _messageUntil, _exposedPulse;
        private bool _online;

        private void Awake()
        {
            BuildUi();
            L.LanguageChanged += RefreshTexts;
            RefreshTexts();
            SetHealth(1f); SetSuspicion(0f); SetTimer(0f); SetAmmo(6, 6); SetAgentsLeft(7);
            SetNetworkStatus(false, ConnectionState.Disconnected, -1);
        }

        private void OnDestroy() => L.LanguageChanged -= RefreshTexts;

        public void Show() { if (_canvas != null) _canvas.gameObject.SetActive(true); }
        public void Hide()
        {
            if (_canvas != null) _canvas.gameObject.SetActive(false);
            HudInput.Reset();
        }

        // ---------------------------------------------------------- core-facing state

        public void SetHealth(float fraction01)
        {
            fraction01 = Mathf.Clamp01(fraction01);
            if (_healthFill != null)
            {
                _healthFill.rectTransform.anchorMax = new Vector2(fraction01, 1f);
                _healthFill.color = Color.Lerp(UiFactory.Danger, UiFactory.Good, fraction01);
            }
            if (_healthText != null) _healthText.text = Mathf.RoundToInt(fraction01 * 100f).ToString();
        }

        /// <summary>Suspicion 0..100 (Swift scale; 100 = exposed).</summary>
        public void SetSuspicion(float value0To100)
        {
            float f = Mathf.Clamp01(value0To100 / 100f);
            if (_suspicionFill != null)
            {
                _suspicionFill.rectTransform.anchorMax = new Vector2(f, 1f);
                _suspicionFill.color = Color.Lerp(new Color(0.95f, 0.8f, 0.3f), UiFactory.Danger, f);
            }
            if (_suspicionText != null) _suspicionText.text = Mathf.RoundToInt(value0To100).ToString();
            if (_exposedLabel != null) _exposedLabel.gameObject.SetActive(value0To100 >= 100f);
        }

        public void SetTimer(float seconds)
        {
            if (_timerLabel == null) return;
            int s = Mathf.Max(0, Mathf.CeilToInt(seconds));
            _timerLabel.text = $"{s / 60:0}:{s % 60:00}";
        }

        public void SetAmmo(int inMagazine, int magazineSize)
        {
            if (_ammoLabel != null)
                _ammoLabel.text = inMagazine <= 0 ? L.Display("reloading") : $"{inMagazine} / {magazineSize}";
        }

        public void SetAgentsLeft(int count)
        {
            if (_agentsLabel != null) _agentsLabel.text = L.DisplayFormat("agentsLeft", count);
        }

        public void ShowMessageKey(string key, float seconds = 3.5f) =>
            ShowMessage(L.Display(key), seconds);

        public void ShowMessage(string text, float seconds = 3.5f)
        {
            if (_messageLabel == null) return;
            _messageLabel.text = text;
            _messageLabel.gameObject.SetActive(true);
            _messageUntil = Time.time + seconds;
        }

        /// <summary>GDD §11: network status shown only when online, unobtrusive pill.</summary>
        public void SetNetworkStatus(bool online, ConnectionState state, int pingMs,
                                     bool isLocalDebug = false)
        {
            _online = online;
            if (_networkPill != null) _networkPill.SetActive(online);
            if (!online || _networkLabel == null) return;
            // Loopback debug is labelled as such, never as real online (§7/§17 P3).
            string key = state == ConnectionState.Disconnected ? "notConnected"
                       : state == ConnectionState.Reconnecting ? "reconnecting"
                       : isLocalDebug ? "localDebug" : "connected";
            string ping = pingMs >= 0 ? $" {pingMs}ms" : string.Empty;
            _networkLabel.text = ArabicText.Fix(L.Get(key) + ping);
            _networkLabel.color = state == ConnectionState.Connected ? UiFactory.Good : UiFactory.Accent;
        }

        private void Update()
        {
            if (_messageLabel != null && _messageLabel.gameObject.activeSelf && Time.time > _messageUntil)
                _messageLabel.gameObject.SetActive(false);
            if (_crosshair != null) _crosshair.SetActive(HudInput.AimHeld);
            if (_exposedLabel != null && _exposedLabel.gameObject.activeSelf)
            {
                _exposedPulse += Time.deltaTime * 6f;
                float s = 1f + Mathf.Sin(_exposedPulse) * 0.08f;
                _exposedLabel.rectTransform.localScale = new Vector3(s, s, 1f);
            }
        }

        // ---------------------------------------------------------- build

        private Text Loc(Transform parent, string name, string key, int size, Color color,
                         TextAnchor align = TextAnchor.MiddleCenter)
        {
            var t = UiFactory.Label(parent, name, L.Display(key), size, color, align, FontStyle.Bold);
            _localized.Add((t, key));
            return t;
        }

        private void RefreshTexts()
        {
            foreach (var (label, key) in _localized)
                if (label != null) label.text = L.Display(key);
        }

        private Image Bar(Transform parent, string name, Vector2 anchor, Vector2 pos, Vector2 size,
                          Color fillColor, out Text valueText)
        {
            var bg = UiFactory.PanelImage(parent, name + "Bg", new Color(0f, 0f, 0f, 0.45f),
                                          anchor, anchor, Vector2.zero, Vector2.zero);
            UiFactory.Place(bg.rectTransform, anchor, pos, size);
            var fillRt = UiFactory.Rect(bg.transform, name + "Fill", Vector2.zero, Vector2.one,
                                        new Vector2(3f, 3f), new Vector2(-3f, -3f));
            var fill = fillRt.gameObject.AddComponent<Image>();
            fill.color = fillColor; fill.raycastTarget = false;
            valueText = UiFactory.Label(bg.transform, name + "Value", string.Empty, 30, UiFactory.Cream);
            var vrt = valueText.rectTransform;
            vrt.anchorMin = Vector2.zero; vrt.anchorMax = Vector2.one;
            vrt.offsetMin = Vector2.zero; vrt.offsetMax = Vector2.zero;
            return fill;
        }

        private void BuildUi()
        {
            _canvas = UiFactory.MakeCanvas("HudCanvas", sortingOrder: 20);
            _canvas.transform.SetParent(transform, false);
            var root = _canvas.transform;
            var topLeft = new Vector2(0f, 1f);
            var topRight = new Vector2(1f, 1f);
            var topCenter = new Vector2(0.5f, 1f);

            // Drag-to-look layer first (behind buttons, above nothing else).
            var lookRt = UiFactory.Rect(root, "LookArea", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var lookImg = lookRt.gameObject.AddComponent<Image>();
            lookImg.color = new Color(0f, 0f, 0f, 0f);
            lookRt.gameObject.AddComponent<LookDragArea>();

            // Health + suspicion, top-left.
            var hpLabel = Loc(root, "HealthLabel", "health", 30, UiFactory.Cream, TextAnchor.MiddleLeft);
            UiFactory.Place(hpLabel.rectTransform, topLeft, new Vector2(150f, -48f), new Vector2(240f, 45f));
            _healthFill = Bar(root, "Health", topLeft, new Vector2(330f, -48f), new Vector2(420f, 42f),
                              UiFactory.Good, out _healthText);
            var susLabel = Loc(root, "SuspicionLabel", "suspicion", 30, UiFactory.Cream, TextAnchor.MiddleLeft);
            UiFactory.Place(susLabel.rectTransform, topLeft, new Vector2(150f, -105f), new Vector2(240f, 45f));
            _suspicionFill = Bar(root, "Suspicion", topLeft, new Vector2(330f, -105f), new Vector2(420f, 42f),
                                 new Color(0.95f, 0.8f, 0.3f), out _suspicionText);

            // Timer + agents + message, top-center.
            _timerLabel = UiFactory.Label(root, "Timer", "0:00", 56, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(_timerLabel.rectTransform, topCenter, new Vector2(0f, -60f), new Vector2(320f, 80f));
            _agentsLabel = UiFactory.Label(root, "Agents", string.Empty, 40, UiFactory.Accent, style: FontStyle.Bold);
            UiFactory.Place(_agentsLabel.rectTransform, topCenter, new Vector2(0f, -125f), new Vector2(420f, 60f));
            _messageLabel = UiFactory.Label(root, "Message", string.Empty, 40, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(_messageLabel.rectTransform, topCenter, new Vector2(0f, -205f), new Vector2(1500f, 70f));
            _messageLabel.gameObject.SetActive(false);
            _exposedLabel = Loc(root, "Exposed", "exposed", 84, UiFactory.Danger);
            UiFactory.Place(_exposedLabel.rectTransform, topCenter, new Vector2(0f, -320f), new Vector2(700f, 110f));
            _exposedLabel.gameObject.SetActive(false);

            // Network pill under timer (online only).
            var pill = UiFactory.PanelImage(root, "NetworkPill", new Color(0f, 0f, 0f, 0.45f),
                                            topCenter, topCenter, Vector2.zero, Vector2.zero);
            UiFactory.Place(pill.rectTransform, topCenter, new Vector2(0f, -178f), new Vector2(360f, 48f));
            _networkPill = pill.gameObject;
            _networkLabel = UiFactory.Label(pill.transform, "NetworkLabel", string.Empty, 30, UiFactory.Good);
            var nrt = _networkLabel.rectTransform;
            nrt.anchorMin = Vector2.zero; nrt.anchorMax = Vector2.one;
            nrt.offsetMin = Vector2.zero; nrt.offsetMax = Vector2.zero;

            // Ammo + pause, top-right.
            _ammoLabel = UiFactory.Label(root, "Ammo", "6 / 6", 52, UiFactory.Cream, style: FontStyle.Bold);
            UiFactory.Place(_ammoLabel.rectTransform, topRight, new Vector2(-230f, -60f), new Vector2(340f, 75f));
            var pauseLabel = UiFactory.Button(root, "PauseButton", "II", topRight, new Vector2(-70f, -60f),
                new Vector2(95f, 95f), UiFactory.Panel, () => HudInput.RaisePause(), fontSize: 40,
                textColor: UiFactory.Cream);

            // Crosshair (aim only).
            _crosshair = new GameObject("Crosshair", typeof(RectTransform));
            _crosshair.transform.SetParent(root, false);
            var crt = (RectTransform)_crosshair.transform;
            UiFactory.Place(crt, new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(90f, 90f));
            foreach (var (pos, size) in new[]
                     {
                         (new Vector2(0f, 28f), new Vector2(5f, 34f)), (new Vector2(0f, -28f), new Vector2(5f, 34f)),
                         (new Vector2(28f, 0f), new Vector2(34f, 5f)), (new Vector2(-28f, 0f), new Vector2(34f, 5f)),
                     })
            {
                var line = UiFactory.PanelImage(_crosshair.transform, "Line", UiFactory.Accent,
                                                new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f),
                                                Vector2.zero, Vector2.zero);
                UiFactory.Place(line.rectTransform, new Vector2(0.5f, 0.5f), pos, size);
            }
            _crosshair.SetActive(false);

            BuildJoystick(root);
            BuildActionButtons(root);
        }

        private void BuildJoystick(Transform root)
        {
            // Floating joystick: base appears where the left thumb lands.
            var zoneRt = UiFactory.Rect(root, "JoystickZone", new Vector2(0f, 0f), new Vector2(0.45f, 0.75f),
                                        Vector2.zero, Vector2.zero);
            var zoneImg = zoneRt.gameObject.AddComponent<Image>();
            zoneImg.color = new Color(0f, 0f, 0f, 0f);
            var joy = zoneRt.gameObject.AddComponent<FloatingJoystick>();

            var baseImg = UiFactory.PanelImage(root, "JoystickBase", new Color(1f, 1f, 1f, 0.18f),
                                               Vector2.zero, Vector2.zero, Vector2.zero, Vector2.zero);
            _joyBase = baseImg.rectTransform;
            UiFactory.Place(_joyBase, Vector2.zero, new Vector2(260f, 260f), new Vector2(300f, 300f));
            var knobImg = UiFactory.PanelImage(_joyBase, "JoystickKnob", new Color(1f, 1f, 1f, 0.45f),
                                               new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f),
                                               Vector2.zero, Vector2.zero);
            _joyKnob = knobImg.rectTransform;
            UiFactory.Place(_joyKnob, new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(130f, 130f));
            joy.Bind(_canvas, _joyBase, _joyKnob);
        }

        private void BuildActionButtons(Transform root)
        {
            var bottomRight = new Vector2(1f, 0f);
            void Action(string name, string key, Vector2 pos, float size, Color bg, System.Action onDown)
            {
                var label = UiFactory.Button(root, name, L.Display(key), bottomRight, pos,
                                             new Vector2(size, size), bg, null, fontSize: 34);
                _localized.Add((label, key));
                var trigger = label.transform.parent.gameObject.AddComponent<PressTrigger>();
                trigger.OnDown = onDown;
            }

            Action("FireButton", "fire", new Vector2(-190f, 210f), 210f, UiFactory.Danger,
                   () => { HudInput.RaiseFire(); AudioSynth.Play("shot"); });
            // Aim is hold-to-aim.
            var aimLabel = UiFactory.Button(root, "AimButton", L.Display("aim"), bottomRight,
                new Vector2(-440f, 150f), new Vector2(170f, 170f), UiFactory.Sky, null, fontSize: 36);
            _localized.Add((aimLabel, "aim"));
            var aimTrigger = aimLabel.transform.parent.gameObject.AddComponent<PressTrigger>();
            aimTrigger.OnDown = () => HudInput.AimHeld = true;
            aimTrigger.OnUp = () => HudInput.AimHeld = false;

            Action("PeckButton", "peck", new Vector2(-200f, 470f), 150f, UiFactory.Cream,
                   () => { HudInput.RaisePeck(); AudioSynth.Play("peck"); });
            Action("FlutterButton", "flutter", new Vector2(-420f, 360f), 150f, UiFactory.Cream,
                   () => HudInput.RaiseFlutter());
            Action("CawButton", "caw", new Vector2(-620f, 170f), 140f, UiFactory.Cream,
                   () => { HudInput.RaiseCaw(); AudioSynth.Play("caw"); });
            Action("ReloadButton", "reload", new Vector2(-620f, 350f), 140f, UiFactory.Cream,
                   () => { HudInput.RaiseReload(); AudioSynth.Play("reload"); });
        }

        // ---------------------------------------------------------- input behaviours

        private sealed class PressTrigger : MonoBehaviour, IPointerDownHandler, IPointerUpHandler
        {
            public System.Action OnDown, OnUp;
            public void OnPointerDown(PointerEventData e) => OnDown?.Invoke();
            public void OnPointerUp(PointerEventData e) => OnUp?.Invoke();
        }

        private sealed class LookDragArea : MonoBehaviour, IDragHandler
        {
            public void OnDrag(PointerEventData e)
            {
                float sensitivity = PlayerPrefs.GetFloat(MenuController.SensitivityPrefKey, 1f);
                HudInput.AddCameraDelta(e.delta * sensitivity);
            }
        }

        private sealed class FloatingJoystick : MonoBehaviour,
            IPointerDownHandler, IDragHandler, IPointerUpHandler
        {
            private Canvas _canvas;
            private RectTransform _base, _knob;
            private Vector2 _origin; // canvas-space
            private const float Radius = 110f;

            public void Bind(Canvas canvas, RectTransform joyBase, RectTransform knob)
            { _canvas = canvas; _base = joyBase; _knob = knob; }

            private Vector2 ToCanvas(Vector2 screenPos)
            {
                RectTransformUtility.ScreenPointToLocalPointInRectangle(
                    (RectTransform)_canvas.transform, screenPos, null, out var local);
                var canvasRect = (RectTransform)_canvas.transform;
                return local + canvasRect.rect.size * 0.5f; // to bottom-left origin
            }

            public void OnPointerDown(PointerEventData e)
            {
                _origin = ToCanvas(e.position);
                _base.anchoredPosition = _origin;
                _knob.anchoredPosition = Vector2.zero;
                HudInput.MoveVector = Vector2.zero;
            }

            public void OnDrag(PointerEventData e)
            {
                Vector2 delta = ToCanvas(e.position) - _origin;
                Vector2 clamped = Vector2.ClampMagnitude(delta, Radius);
                _knob.anchoredPosition = clamped;
                HudInput.MoveVector = clamped / Radius;
            }

            public void OnPointerUp(PointerEventData e)
            {
                HudInput.MoveVector = Vector2.zero;
                _knob.anchoredPosition = Vector2.zero;
                _base.anchoredPosition = new Vector2(260f, 260f);
            }
        }
    }
}

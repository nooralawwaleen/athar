using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace CrowAgents
{
    /// <summary>
    /// Shared code-built uGUI helpers (no prefabs/scenes to hand-author).
    /// Sunny rooftop palette from the reference menu art: sky blue, warm
    /// cream panels, crow-black text, amber accent.
    /// </summary>
    public static class UiFactory
    {
        public static readonly Color Ink = new Color(0.13f, 0.14f, 0.18f);
        public static readonly Color Cream = new Color(1f, 0.97f, 0.9f);
        public static readonly Color Panel = new Color(0.1f, 0.14f, 0.2f, 0.72f);
        public static readonly Color Accent = new Color(0.98f, 0.68f, 0.16f);
        public static readonly Color AccentDark = new Color(0.85f, 0.5f, 0.1f);
        public static readonly Color Sky = new Color(0.45f, 0.72f, 0.95f);
        public static readonly Color Danger = new Color(0.9f, 0.25f, 0.2f);
        public static readonly Color Good = new Color(0.35f, 0.8f, 0.4f);

        private static Font _font;
        /// <summary>True only when a shipped Resources/Fonts/GameFont was
        /// found; the builtin fallback has limited Arabic coverage
        /// (see Assets/Resources/Fonts/README.md).</summary>
        public static bool HasShippedFont { get; private set; }
        /// <summary>Resources/Fonts/GameFont if the team ships one (needed for
        /// full Arabic glyph coverage), else Unity's builtin font.</summary>
        public static Font Font
        {
            get
            {
                if (_font == null)
                {
                    _font = Resources.Load<Font>("Fonts/GameFont");
                    HasShippedFont = _font != null;
                    if (_font == null)
                    {
                        Debug.LogWarning("[CrowAgents] No Resources/Fonts/GameFont shipped; " +
                            "builtin font fallback has limited Arabic glyph coverage. " +
                            "See Assets/Resources/Fonts/README.md.");
                        _font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf")
                                ?? Resources.GetBuiltinResource<Font>("Arial.ttf");
                    }
                }
                return _font;
            }
        }

        public static Canvas MakeCanvas(string name, int sortingOrder = 0)
        {
            var go = new GameObject(name);
            var canvas = go.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = sortingOrder;
            var scaler = go.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1920f, 1080f); // landscape 16:9
            scaler.matchWidthOrHeight = 0.5f;
            go.AddComponent<GraphicRaycaster>();
            EnsureEventSystem();
            return canvas;
        }

        public static void EnsureEventSystem()
        {
            if (Object.FindFirstObjectByType<EventSystem>() != null) return;
            var go = new GameObject("EventSystem");
            go.AddComponent<EventSystem>();
            // Input System package is in the manifest; its UI module is used
            // when present, legacy StandaloneInputModule otherwise. Resolved
            // by reflection so this file compiles either way.
            var inputModule = System.Type.GetType(
                "UnityEngine.InputSystem.UI.InputSystemUIInputModule, Unity.InputSystem");
            if (inputModule != null) go.AddComponent(inputModule);
            else go.AddComponent<StandaloneInputModule>();
        }

        public static RectTransform Rect(Transform parent, string name,
            Vector2 anchorMin, Vector2 anchorMax, Vector2 offsetMin, Vector2 offsetMax)
        {
            var go = new GameObject(name, typeof(RectTransform));
            var rt = (RectTransform)go.transform;
            rt.SetParent(parent, false);
            rt.anchorMin = anchorMin; rt.anchorMax = anchorMax;
            rt.offsetMin = offsetMin; rt.offsetMax = offsetMax;
            return rt;
        }

        public static Image PanelImage(Transform parent, string name, Color color,
            Vector2 anchorMin, Vector2 anchorMax, Vector2 offsetMin, Vector2 offsetMax)
        {
            var rt = Rect(parent, name, anchorMin, anchorMax, offsetMin, offsetMax);
            var img = rt.gameObject.AddComponent<Image>();
            img.color = color;
            img.raycastTarget = false;
            return img;
        }

        public static Text Label(Transform parent, string name, string text, int fontSize,
            Color color, TextAnchor align = TextAnchor.MiddleCenter, FontStyle style = FontStyle.Normal)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            var t = go.AddComponent<Text>();
            t.font = Font;
            t.fontSize = fontSize;
            t.fontStyle = style;
            t.color = color;
            t.alignment = align;
            t.text = text;
            t.raycastTarget = false;
            t.horizontalOverflow = HorizontalWrapMode.Wrap;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            var shadow = go.AddComponent<Shadow>();
            shadow.effectColor = new Color(0f, 0f, 0f, 0.45f);
            shadow.effectDistance = new Vector2(2f, -2f);
            return t;
        }

        public static void Place(RectTransform rt, Vector2 anchor, Vector2 anchoredPos, Vector2 size)
        {
            rt.anchorMin = rt.anchorMax = anchor;
            rt.pivot = new Vector2(0.5f, 0.5f);
            rt.anchoredPosition = anchoredPos;
            rt.sizeDelta = size;
        }

        /// <summary>Real uGUI Button with a label; returns the label so callers
        /// can relocalize it. Minimum 96px tall touch target at 1080p ref.</summary>
        public static Text Button(Transform parent, string name, string text,
            Vector2 anchor, Vector2 anchoredPos, Vector2 size, Color bg,
            System.Action onClick, int fontSize = 44, Color? textColor = null)
        {
            var rt = Rect(parent, name, anchor, anchor, Vector2.zero, Vector2.zero);
            Place(rt, anchor, anchoredPos, size);
            var img = rt.gameObject.AddComponent<Image>();
            img.color = bg;
            var btn = rt.gameObject.AddComponent<Button>();
            btn.targetGraphic = img;
            var colors = btn.colors;
            colors.highlightedColor = Color.Lerp(bg, Color.white, 0.18f);
            colors.pressedColor = Color.Lerp(bg, Color.black, 0.18f);
            colors.selectedColor = colors.highlightedColor;
            btn.colors = colors;
            if (onClick != null) btn.onClick.AddListener(() => onClick());
            var label = Label(rt, "Label", text, fontSize, textColor ?? Ink, style: FontStyle.Bold);
            var lrt = label.rectTransform;
            lrt.anchorMin = Vector2.zero; lrt.anchorMax = Vector2.one;
            lrt.offsetMin = new Vector2(12f, 4f); lrt.offsetMax = new Vector2(-12f, -4f);
            return label;
        }
    }
}

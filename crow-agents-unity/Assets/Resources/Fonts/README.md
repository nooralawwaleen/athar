# Arabic font (required before shipping Arabic UI)

`UiFactory.Font` loads `Resources/Fonts/GameFont` first and only falls back
to Unity's builtin LegacyRuntime font. The builtin font has limited Arabic
glyph coverage, so Arabic text may render with missing/disconnected glyphs
until a real font is shipped here.

To fix (zero-cost, user-approved font only — check its licence first):
1. Place an Arabic-capable TTF in this folder named exactly `GameFont.ttf`
   (Unity will generate `GameFont.ttf.meta` on import; keep it).
2. Verify in the editor: Settings → Language → العربية, check menu, lobby,
   HUD and posters for connected letterforms and no missing glyphs.
3. Record the font source + licence in the asset register (GDD §2).

Long-term: TextMeshPro (merged into uGUI in Unity 6) with a proper Arabic
font asset + RTL shaping. Until then `ArabicText.Fix` reshapes logical
strings to presentation forms for legacy uGUI Text (see Strings.cs).

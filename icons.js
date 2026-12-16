/* ATHAR luxurious SVG icons (2026-12-16): ordinary emoji in the
   UI are swapped for gold/teal line icons, site-wide incl. admin.
   Country flags stay as flags. Canvas posters use draw(). */
(function () {
"use strict";
// ---------- Luxurious SVG icons (2026-12-16) ----------
// Ordinary emoji in the UI are swapped at render time for gold/teal
// line icons, site-wide. Country flags (regional indicators) stay
// as flags. Canvas story posters and shared text are untouched.
var ICON_PATHS = {
  home:'<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  houses:'<path d="M3 12l6-5 6 5v8H9v-5H6v5H3z"/><path d="M15 10l6-4v14h-6"/>',
  castle:'<path d="M5 21V8h3V5h3v3h2V5h3v3h3v13z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  mosque:'<path d="M12 3c.6 2.4 4.5 3.6 4.5 7v11H7.5V10C7.5 6.6 11.4 5.4 12 3z"/><path d="M4 21V9M20 21V9M2.5 21h19"/><circle cx="12" cy="14.5" r="1.6"/>',
  kaaba:'<path d="M5 8l7-3 7 3v10l-7 3-7-3z"/><path d="M5 8l7 3 7-3M12 11v10M5 12l7 3 7-3"/>',
  lantern:'<path d="M9 3h6M12 3v2M8 7h8l1.2 4L16 19H8L6.8 11z"/><path d="M9.5 21h5M12 10.5c1.4 1.2 1.4 3 0 4.2-1.4-1.2-1.4-3 0-4.2z"/>',
  moon:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
  sunrise:'<path d="M6 17a6 6 0 0 1 12 0"/><path d="M12 5V2.5M5.6 8.6 4 7M18.4 8.6 20 7M3 21h18M3 17h2.5M18.5 17H21"/>',
  sunset:'<path d="M6 17a6 6 0 0 1 12 0"/><path d="M12 2.5V6M5.6 7 7 8.4M18.4 7 17 8.4M3 21h18M3 17h2.5M18.5 17H21"/>',
  star:'<path fill="currentColor" stroke="none" d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7l-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z"/>',
  starline:'<path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.6l5.9-.8z"/>',
  sparkle:'<path fill="currentColor" stroke="none" d="M12 2.5l2.1 7.4 7.4 2.1-7.4 2.1L12 21.5l-2.1-7.4L2.5 12l7.4-2.1z"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8.2 12.4 2.6 2.6 5-5.4"/>',
  checkplain:'<path d="m4.5 12.5 5 5L19.5 7"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  flame:'<path d="M12 3c.8 3.6 5 5.4 5 9.6A5 5 0 0 1 7 12.6C7 10 8.4 8.4 9.7 7c.2 1.4.9 2.3 2 2.8C11.2 7.6 11.3 5.2 12 3z"/>',
  trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3.4 3M17 5h3a3 3 0 0 1-3.4 3M12 14v3M8.5 21h7M10 17h4l.6 4H9.4z"/>',
  medal:'<circle cx="12" cy="15" r="5"/><path d="m12 12.6 1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5L11 14.6zM8.5 10.5 6 3h4l2 4 2-4h4l-2.5 7.5"/>',
  crown:'<path d="m3.5 18-1-9.5L8 12l4-6.5L16 12l5.5-3.5-1 9.5z"/><path d="M4 21h16"/>',
  book:'<path d="M12 6c-1.8-1.4-4.2-2-7-2v14c2.8 0 5.2.6 7 2 1.8-1.4 4.2-2 7-2V4c-2.8 0-5.2.6-7 2z"/><path d="M12 6v14"/>',
  books:'<path d="M5 4h3v16H5zM10.5 4h3v16h-3z"/><path d="m16.5 5.2 2.9-.8 3.4 15.4-2.9.8z"/>',
  scroll:'<path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7"/><path d="M7 4a2 2 0 1 0 0 4h11M7 20a2 2 0 1 1 0-4h11M11 9h6M11 13h6"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
  camera:'<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="14" r="3.6"/>',
  link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 1 0-6.4-6.4l-1.5 1.5"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 1 0 6.4 6.4l1.5-1.5"/>',
  chat:'<path d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4v4l5-4h7a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z"/><path d="M7.5 9h9M7.5 12.5h6"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  key:'<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16 7l3 3M13.5 9.5l2.5 2.5"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4"/>',
  gift:'<rect x="4" y="10" width="16" height="4"/><path d="M6 14v7h12v-7M12 10v11M12 10a3 3 0 1 1 3-3c0 2-3 3-3 3zm0 0a3 3 0 1 0-3-3c0 2 3 3 3 3z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  map:'<path d="m3.5 6 5.5-2 6 2 5.5-2v14l-5.5 2-6-2-5.5 2z"/><path d="M9 4v14M15 6v14"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  leaf:'<path d="M5 19C5 10 11 4.5 20 4c.5 9-5 15-14 15"/><path d="M5 19c2-6 6-10 11-12"/>',
  sprout:'<path d="M12 21v-8"/><path d="M12 13c0-4-3-6.5-8-6.5C4 11 7 13.5 12 13zm0-2c0-4 3-6.5 8-6.5 0 4.5-3 7-8 6.5z"/>',
  palm:'<path d="M12 21c-.4-5 .2-9 1.6-12.5"/><path d="M13.6 8.5C11 5.6 7 4.8 3.8 6.2 6.6 5.2 9.4 6 11 8M13.6 8.5C13.4 5 15 2.8 18 2c-2 1.6-2.8 3.8-2.4 6.2M13.6 8.5c3-2.4 6.6-2.6 9.4-.8-3-.8-5.6.2-7.2 2.2"/>',
  desert:'<circle cx="17" cy="6.5" r="2.6"/><path d="M2.5 18c4-3.4 8-3.4 12 0 2.4 2 5 2.4 7 1M2.5 21.5h19"/>',
  jar:'<path d="M9.5 3h5M10 3c0 2.5-3.4 3.6-3.4 7.4C6.6 15.5 8.8 21 12 21s5.4-5.5 5.4-10.6C17.4 6.6 14 5.5 14 3"/><path d="M7.2 12h9.6"/>',
  door:'<path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M3.5 21h17"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  calendar:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10.5h16M8.5 3.5V7M15.5 3.5V7"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/>',
  users:'<circle cx="9" cy="9" r="3.4"/><path d="M2.8 20c1.1-3 3.3-4.5 6.2-4.5s5.1 1.5 6.2 4.5M16 6.2a3.4 3.4 0 0 1 0 5.9M17.8 15.9c1.7.7 2.9 2.1 3.6 4.1"/>',
  game:'<path d="M7 8h10a5 5 0 0 1 4.9 6.2c-.4 1.9-2.6 2.8-4.2 1.6L15.6 14H8.4l-2.1 1.8c-1.6 1.2-3.8.3-4.2-1.6A5 5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="11.2" r=".9" fill="currentColor"/><circle cx="18" cy="13.4" r=".9" fill="currentColor"/>',
  swords:'<path d="M5 4l11 11M19 4 8 15"/><path d="m14.5 14.5 4.5 4.5M9.5 14.5 5 19M16.8 12.2l2 2M7.2 12.2l-2 2"/>',
  shield:'<path d="M12 3l7 2.5V11c0 4.8-3 8.2-7 10-4-1.8-7-5.2-7-10V5.5z"/><path d="m8.8 11.6 2.2 2.2 4.2-4.4"/>',
  flag:'<path d="M5.5 21.5v-18"/><path d="M5.5 4c4-2.2 7.5 1.8 13 0v8c-5.5 1.8-9-2.2-13 0"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.7 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.7-3.9-9S9.4 5.6 12 3z"/>',
  pen:'<path d="m14.5 5.5 4 4L8 20l-4.5.5L4 16z"/><path d="m13 7 4 4"/>',
  scale:'<path d="M12 4v13M7 20h10M12 6H5m7 0h7"/><path d="m5 6-2.5 6a3.4 3.4 0 0 0 5 0zm14 0-2.5 6a3.4 3.4 0 0 0 5 0z"/>',
  warn:'<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".9" fill="currentColor"/>',
  bolt:'<path fill="currentColor" stroke="none" d="M13.2 2.5 5 13.5h5L8.8 21.5 19 10h-5.2z"/>',
  play:'<path d="M8 5.5v13l11-6.5z"/>',
  film:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M8 5v14M16 5v14M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5"/>',
  coffee:'<path d="M5 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 11h1.6a2.9 2.9 0 0 1 0 5.8H17M8.5 3.5c0 1.4-1.2 1.8-1.2 3.2M12.5 3.5c0 1.4-1.2 1.8-1.2 3.2"/>',
  heart:'<path d="M12 20.5S4 15.6 4 9.9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.9c0 5.7-8 10.6-8 10.6z"/>',
  drop:'<path d="M12 3.5c2.8 3.8 5.5 7.2 5.5 10.3a5.5 5.5 0 0 1-11 0C6.5 10.7 9.2 7.3 12 3.5z"/>',
  snow:'<path d="M12 3v18M5 7l14 10M19 7 5 17M12 3l-2.2 2.4M12 3l2.2 2.4M12 21l-2.2-2.4M12 21l2.2-2.4"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  phone:'<rect x="7" y="2.8" width="10" height="18.4" rx="2.2"/><path d="M10.8 18.6h2.4"/>',
  chart:'<path d="M4 4v16h16"/><path d="m7.5 15 4-4.5 3 2.5L19 7.5"/>',
  refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3.8V8h-4.2"/>',
  save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h8V4M8 20v-6h8v6"/>',
  mail:'<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="m4 7.5 8 6 8-6"/>',
  palette:'<path d="M12 4a8 8 0 1 0 0 16c1.2 0 1.6-.8 1.6-1.7 0-.8.6-1.3 1.4-1.3H17a4.5 4.5 0 0 0 4.5-4.5C21.5 8 17.2 4 12 4z"/><circle cx="7.8" cy="10" r="1.1" fill="currentColor"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor"/><circle cx="16.2" cy="10" r="1.1" fill="currentColor"/>',
  tent:'<path d="M12 4 2.8 20h18.4z"/><path d="m12 11.5-3.6 8.5h7.2z"/>',
  grad:'<path d="m12 5 10 4.5-10 4.5L2 9.5z"/><path d="M6.5 11.8V17c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-5.2M22 9.5V16"/>',
  mask:'<path d="M4 5h16c0 6-3 10-8 10S4 11 4 5z"/><circle cx="8.5" cy="9.5" r="1.1"/><circle cx="15.5" cy="9.5" r="1.1"/><path d="M9 16.5c1.8 1.2 4.2 1.2 6 0"/>',
  hands:'<path d="M7 11.5V6a1.8 1.8 0 0 1 3.6 0v4M10.6 10V4.8a1.8 1.8 0 0 1 3.6 0V10M14.2 10V6a1.8 1.8 0 0 1 3.6 0v6.5c0 4.4-2.8 7.5-6.8 7.5-3 0-4.7-1.2-6.2-4L3.4 13c-.6-1.2.9-2.4 2-1.5L7 13"/>',
  wave:'<path d="M8.5 12V6.2a1.7 1.7 0 0 1 3.4 0V11m0-6.4a1.7 1.7 0 0 1 3.4 0V11m0-5a1.7 1.7 0 0 1 3.4 0v7.2c0 4.3-2.9 7.3-7 7.3-3.1 0-4.9-1.3-6.5-4.2L3.6 13c-.6-1.2 1-2.4 2.1-1.4l2.8 2.6"/>',
  walk:'<circle cx="13.5" cy="4.4" r="1.9"/><path d="M12.8 8 10 12l2.4 2.6.8 5.4M10 12l-3.2 2.6M12.8 8l2.8 2.2 2.9.8M12.8 8l-3 1.6-2.3 2.9M12.4 14.6 9 17.4l-1 4.1"/>',
  brick:'<rect x="3.5" y="6" width="17" height="12" rx="1"/><path d="M3.5 10h17M3.5 14h17M9 6v4M15 10v4M9 14v4"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  tool:'<path d="M14.5 6.5a4.2 4.2 0 0 1 5.6-4L17.4 5.2l2 2 2.7-2.7a4.2 4.2 0 0 1-5.6 5L8 18.1a2.1 2.1 0 0 1-3-3z"/>',
  trash:'<path d="M4.5 6.5h15M9.5 6V4h5v2M6.5 6.5l1 14h9l1-14M10 10.5v6M14 10.5v6"/>',
  folder:'<path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
  expand:'<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  menu:'<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
  up:'<path d="M12 20V5M6 10.5 12 4.5l6 6"/>',
  down:'<path d="M12 4v15M6 13.5l6 6 6-6"/>',
  question:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4A2.6 2.6 0 1 1 12 12.6V14"/><circle cx="12" cy="17.2" r=".9" fill="currentColor"/>',
  hourglass:'<path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 5.5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 5.5-8 8.5s8 3.5 8 8.5"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  cloud:'<path d="M7 18.5h10a4.2 4.2 0 0 0 .8-8.3A6 6 0 0 0 6.2 11 3.8 3.8 0 0 0 7 18.5z"/>',
  dot:'<circle cx="12" cy="12" r="5.5" fill="currentColor" stroke="none"/>',
  torch:'<path d="m9 3 6 6-2.5 2.5-6-6z"/><path d="m11.5 10.5-5 8.5a1.8 1.8 0 0 0 2.6 2.4l7.4-6.4"/>',
  steth:'<path d="M6 4v5a4 4 0 0 0 8 0V4M6 4H4.5M14 4h1.5M10 13v2.5a4.5 4.5 0 0 0 9 0V13"/><circle cx="19" cy="10.5" r="2.2"/>'
};
var EMOJI_ICON = {
  "⌂":"home","⏰":"clock","⏱":"clock","⏳":"hourglass","⏹":"stop","☀":"sun","☁":"cloud",
  "☆":"starline","☕":"coffee","☰":"menu","⚔":"swords","⚖":"scale","⚙":"gear","⚠":"warn",
  "⚡":"bolt","⛶":"expand","✅":"check","✉":"mail","✏":"pen","✓":"checkplain","✕":"x",
  "✨":"sparkle","❌":"x","❓":"question","⬆":"up","⬇":"down","⭐":"star","🌅":"sunrise",
  "🌇":"sunset","🌐":"globe","🌙":"moon","🌟":"star","🌱":"sprout","🌴":"palm","🌿":"leaf",
  "🎁":"gift","🎉":"sparkle","🎊":"sparkle","🎓":"grad","🎨":"palette","🎪":"tent","🎬":"film",
  "🎭":"mask","🎮":"game","🎯":"target","🏅":"medal","🏆":"trophy","🏘":"houses","🏜":"desert",
  "🏠":"home","🏮":"lantern","🏰":"castle","🏺":"jar","👀":"eye","👋":"wave","👑":"crown",
  "👤":"user","👥":"users","💧":"drop","💬":"chat","💾":"save","📅":"calendar","📈":"chart",
  "📖":"book","📚":"books","📜":"scroll","📝":"pen","📱":"phone","📲":"phone","📷":"camera",
  "📸":"camera","🔁":"refresh","🔄":"refresh","🔍":"search","🔎":"search","🔐":"lock",
  "🔑":"key","🔒":"lock","🔔":"bell","🔗":"link","🔥":"flame","🔦":"torch","🕋":"kaaba",
  "🕌":"mosque","🕐":"clock","🕵":"search","🗂":"folder","🗑":"trash","🗓":"calendar",
  "🗝":"key","🗺":"map","🚩":"flag","🚪":"door","🚶":"walk","🛠":"tool","🟢":"dot",
  "🤖":"lantern","🤝":"users","🤲":"hands","🥇":"medal","🥈":"medal","🥉":"medal",
  "🧊":"snow","🧭":"compass","🧱":"brick","🩺":"steth"
};
var EMOJI_RE = /(?:[\u{1F000}-\u{1F1E5}\u{1F200}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}][\u{1F3FB}-\u{1F3FF}]?\uFE0F?(?:\u200D[\u{1F000}-\u{1F1E5}\u{1F200}-\u{1FAFF}\u{2600}-\u{27BF}][\u{1F3FB}-\u{1F3FF}]?\uFE0F?)*)/gu;
function iconSvg(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true" focusable="false">' +
    (ICON_PATHS[name] || ICON_PATHS.sparkle) + "</svg>";
}
var iconBusy = false;
function sweepIcons(root) {
  if (iconBusy || !root) return;
  iconBusy = true;
  try {
    // Attributes cannot hold SVG: strip emoji from placeholders.
    var ph = (root.querySelectorAll ? root.querySelectorAll("[placeholder]") : []);
  if (root.placeholder !== undefined && root.tagName === "INPUT") {
    ph = Array.prototype.slice.call(ph); ph.push(root);
  }
    ph.forEach(function (el) {
      if (EMOJI_RE.test(el.placeholder)) {
        el.placeholder = el.placeholder.replace(EMOJI_RE, "").replace(/\s+/g, " ").trim();
      }
      EMOJI_RE.lastIndex = 0;
    });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || p.closest("script,style,textarea,option,.athar-ic")) {
          return NodeFilter.FILTER_REJECT;
        }
        EMOJI_RE.lastIndex = 0;
        return EMOJI_RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      if (!node.parentNode) return;
      var frag = document.createDocumentFragment(), last = 0, m;
      EMOJI_RE.lastIndex = 0;
      while ((m = EMOJI_RE.exec(node.nodeValue))) {
        if (m.index > last) {
          frag.appendChild(document.createTextNode(node.nodeValue.slice(last, m.index)));
        }
        var first = String.fromCodePoint(m[0].codePointAt(0));
        var span = document.createElement("span");
        span.className = "athar-ic";
        span.setAttribute("aria-hidden", "true");
        span.innerHTML = iconSvg(EMOJI_ICON[first] || "sparkle");
        frag.appendChild(span);
        last = m.index + m[0].length;
      }
      if (last < node.nodeValue.length) {
        frag.appendChild(document.createTextNode(node.nodeValue.slice(last)));
      }
      node.parentNode.replaceChild(frag, node);
    });
    // <option> cannot hold SVG either: strip emoji, keep flags/text.
    if (root.querySelectorAll) root.querySelectorAll("option").forEach(function (o) {
      EMOJI_RE.lastIndex = 0;
      if (EMOJI_RE.test(o.textContent)) {
        o.textContent = o.textContent.replace(EMOJI_RE, "").replace(/\s+/g, " ").trim();
      }
      EMOJI_RE.lastIndex = 0;
    });
  } catch (e) {}
  iconBusy = false;
}

var started = false;
function start() {
  if (!document.body) return;
  sweepIcons(document.body);
  if (started || !window.MutationObserver) return;
  started = true;
  var queued = false, pending = [];
  new MutationObserver(function (muts) {
    if (iconBusy) return;
    muts.forEach(function (m) {
      if (m.type === "characterData") {
        if (m.target.parentElement) pending.push(m.target.parentElement);
      } else {
        m.addedNodes.forEach(function (n) {
          pending.push(n.nodeType === 1 ? n : n.parentElement);
        });
      }
    });
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      var list = pending; pending = [];
      list.forEach(function (el) { if (el && el.isConnected) sweepIcons(el); });
    });
  }).observe(document.body,
    { childList: true, subtree: true, characterData: true });
}
function strip(s) {
  EMOJI_RE.lastIndex = 0;
  return String(s == null ? "" : s).replace(EMOJI_RE, "")
    .replace(/\s+/g, " ").trim();
}
// Draw an icon on canvas (story posters) in gold/teal, no emoji glyph.
function draw(c, emojiOrName, cx, cy, size, color) {
  var name = ICON_PATHS[emojiOrName] ? emojiOrName
    : EMOJI_ICON[String.fromCodePoint(String(emojiOrName).codePointAt(0))];
  var inner = ICON_PATHS[name] || ICON_PATHS.sparkle;
  c.save();
  c.translate(cx - size / 2, cy - size / 2);
  c.scale(size / 24, size / 24);
  c.strokeStyle = color; c.fillStyle = color;
  c.lineWidth = 1.8; c.lineCap = "round"; c.lineJoin = "round";
  var re = /<(path|circle|rect)\b([^>]*)>/g, m;
  while ((m = re.exec(inner))) {
    var attrs = m[2], filled = /fill="currentColor"/.test(attrs);
    function at(k) {
      var mm = attrs.match(new RegExp(k + '="([0-9.]+)"'));
      return mm ? parseFloat(mm[1]) : 0;
    }
    c.beginPath();
    if (m[1] === "path") {
      var d = (attrs.match(/d="([^"]+)"/) || [])[1];
      if (!d) continue;
      var p = new Path2D(d);
      if (filled) c.fill(p); else c.stroke(p);
    } else if (m[1] === "circle") {
      c.arc(at("cx"), at("cy"), at("r"), 0, Math.PI * 2);
      if (filled) c.fill(); else c.stroke();
    } else {
      if (c.roundRect) c.roundRect(at("x"), at("y"), at("width"), at("height"), at("rx"));
      else c.rect(at("x"), at("y"), at("width"), at("height"));
      if (filled) c.fill(); else c.stroke();
    }
  }
  c.restore();
}
window.ATHAR_ICONS = { start: start, sweep: sweepIcons, draw: draw, strip: strip };
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else start();

})();

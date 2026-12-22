# Crow Agents — Unity 6

Landscape third-person stealth/social-deduction game: you are a crow agent
hiding in a flock, hunting seven hidden agents. **Offline** (you + 7 AI,
guest, no account) and **Online** (Quick Match / Private Rooms, cross-platform
iOS+Android, server-authoritative, bots always labelled BOT) are both core
modes on one shared gameplay core — governing doc: GDD 2.0 Offline+Online
(`../crow-agents/Crow_Agents_GDD_2.0_Offline_Online_AR.docx`). English is the
default language; Arabic (RTL) is a Settings option.

This project was hand-authored without the Unity editor. The Swift/SceneKit
prototype in `../crow-agents/` is the reference implementation and is not
modified by this project.

## Versions (zero cost, Unity Personal free)

| Item | Version |
|---|---|
| Unity Editor | **6000.3.31f1** (Unity 6.3 LTS) — `ProjectSettings/ProjectVersion.txt` |
| Universal Render Pipeline | 17.3.0 |
| Input System | 1.20.0 |
| uGUI (incl. TextMeshPro) | 2.0.0 — no separate `com.unity.textmeshpro` package |
| Bundle id | `app.crowagents.game` (Android + iOS) |
| Orientation | Landscape only (both landscape directions) |

## First open (local)

1. Install Unity Hub + Editor **6000.3.31f1** with Android Build Support
   (SDK/NDK/OpenJDK) and iOS Build Support modules. Unity Personal is free.
2. Open this folder as a project. Unity will expand the minimal
   hand-authored `ProjectSettings/ProjectSettings.asset` with defaults and
   resolve `Packages/manifest.json` — commit the resulting changes.
3. Create/assign a URP pipeline asset (Assets ▸ Create ▸ Rendering ▸ URP
   Asset) in Project Settings ▸ Graphics + Quality. Until then, presentation
   materials automatically fall back to the built-in pipeline shaders, so
   nothing renders magenta.
4. App icon: `Assets/Resources/app-icon-1024.png` — assign it in
   Player Settings ▸ Icon (Default Icon) for Android/iOS.
5. Optional but recommended for Arabic: drop an Arabic-capable TTF at
   `Assets/Resources/Fonts/GameFont.ttf`; UI picks it up automatically
   (`UiFactory.Font`). Without it the builtin font is used and Arabic glyph
   coverage may be incomplete.

## Presentation layer (`Assets/Scripts/Presentation/`)

| File | What |
|---|---|
| `IMapBuilder.cs` | Map contract: `Build(parent)`, `SpawnPoints`, `CrumbSpots`, `PlayBounds` |
| `MapBuilder.cs` | `MapBuilderFactory.Create("rooftop"\|"garden"\|"station")` — sunny rooftop / park fountain / train station, 44×32 m, colliders on cover, boundary walls, sky panorama + sun |
| `Strings.cs` | `L.Get(key)` / `L.Arabic` (persisted, English default), full EN/AR table ported from Swift + GDD screens; `ArabicText.Fix` reshapes Arabic for legacy uGUI Text |
| `MenuController.cs` | Animated sunny-rooftop entry (real rooftop map + flock + camera drift); Main Menu Play/Offline/Online/Loadout/Challenges/Settings/Profile, Mode Select, Maps, Online Lobby shell, How to Play |
| `NetworkStubs.cs` | `INetworkLobby` UI contract + honest stub (not connected, BOT-labelled seats) until the real transport lands |
| `HudController.cs` | Health/suspicion/timer/ammo/agents/message/EXPOSED, crosshair, network pill (online only), floating joystick, drag-look, action buttons |
| `HudInput.cs` | Input contract core reads: `MoveVector`, `ConsumeCameraDelta()`, `AimHeld`, button events |
| `AudioSynth.cs` | Procedural caw/shot/peck/reload/hit/hurt/win/lose — no audio files |
| `UiFactory.cs` | Shared code-built uGUI helpers + palette |
| `Assets/Resources/Textures/tex-*.jpg` | Shared textures (concrete, metal, wood, brick, facade, grass, foliage, train, feathers, sky) |

Core integration sketch:

```csharp
var menu = MenuController.Create();
menu.OnOfflineRequested += mapId => StartOffline(mapId);
menu.OnOnlineRequested  += mapId => StartOnline(mapId);
menu.SetNetworkLobby(realLobby);            // when networking lands

var map = MapBuilderFactory.Create("rooftop");
Transform root = map.Build(null);
Vector3[] spawns = map.SpawnPoints;         // >= 12, ground level
Vector3[] crumbs = map.CrumbSpots;

var hud = HudController.Create();
hud.SetHealth(0.8f); hud.SetSuspicion(42f); hud.SetTimer(95f);
hud.SetAmmo(4, 6); hud.SetAgentsLeft(5);
hud.SetNetworkStatus(online: true, ConnectionState.Connected, pingMs: 38);
// per frame: HudInput.MoveVector, HudInput.ConsumeCameraDelta(), HudInput.AimHeld
// events: HudInput.FirePressed / PeckPressed / CawPressed / FlutterPressed /
//         ReloadPressed / PausePressed
```

## CI (GitHub Actions, game-ci)

Workflow: `.github/workflows/build-crow-agents-unity.yml` in this folder.
**GitHub only runs workflows from the repository root** — copy that file to
`<repo-root>/.github/workflows/` to enable it. It is **manual dispatch only**
(`workflow_dispatch`, choose android/ios/both) so no minutes burn on push.
Jobs: Android APK on `ubuntu-latest`; iOS Xcode project via unity-builder,
then a `macos-latest` job builds an **unsigned IPA** from it. `Library/` is
cached per platform.

### Secrets (all three required for Unity Personal)

Add under repo Settings ▸ Secrets and variables ▸ Actions:

| Secret | Value |
|---|---|
| `UNITY_LICENSE` | Contents of your Unity Personal `.ulf` license file |
| `UNITY_EMAIL` | Unity account email |
| `UNITY_PASSWORD` | Unity account password |

To get the `.ulf`: run game-ci's activation flow once — create a temporary
workflow with `game-ci/unity-request-activation-file@v2`, download the `.alf`
artifact, upload it at <https://license.unity3d.com/manual>, download the
`.ulf`, paste its contents into `UNITY_LICENSE`, delete the temp workflow.
(Full walkthrough: game-ci docs ▸ "Activation".) Never commit the `.ulf`,
email, or password to the repo.

The unsigned IPA installs only via sideloading tools / a paid Apple Developer
account re-sign; store distribution needs signing + App Store Connect setup
(GDD phase P8).

using System.Collections;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Code-generated scene bootstrap. Justification: this project is
    /// hand-authored without a local Unity editor, so a hand-written .unity
    /// scene YAML (GUIDs, component fileIDs) is the most fragile artifact
    /// possible. Instead the build needs only ONE empty scene in Build
    /// Settings; RuntimeInitializeOnLoadMethod builds camera, light,
    /// GameManager, menu and HUD in code, and every match world is built
    /// procedurally (MapBuilderFactory + CrowFactory). Zero scene assets,
    /// zero prefab GUIDs to break. When an editor workflow exists, this can
    /// move into a Boot scene unchanged — the wiring below is the contract.
    /// </summary>
    public class Bootstrap : MonoBehaviour
    {
        private GameManager _gm;
        private CameraRig _rig;
        private Camera _cam;
        private MenuController _menu;
        private HudController _hud;
        private LoopbackNetworkLobby _loopbackLobby;
        private string _lastHudMessage;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Boot()
        {
            if (GameManager.Instance != null) return;
            var go = new GameObject("Bootstrap");
            DontDestroyOnLoad(go);
            go.AddComponent<Bootstrap>();
        }

        private void Awake()
        {
            Application.targetFrameRate = 60;
            Screen.orientation = ScreenOrientation.LandscapeLeft;
            LocalSave.Load();

            // Camera + sun (maps add their own dressing/lights as needed).
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            _cam = camGo.AddComponent<Camera>();
            _cam.nearClipPlane = 0.1f;
            _cam.farClipPlane = 220f;
            camGo.AddComponent<AudioListener>();
            _rig = camGo.AddComponent<CameraRig>();
            _rig.Init(_cam);
            _rig.Sensitivity = PlayerPrefs.GetFloat(MenuController.SensitivityPrefKey, 1f);

            // No Bootstrap sun: every map (menu rooftop included) builds its
            // own directional sun in MapBuilder.AddSkyAndSun. A second sun
            // here doubled intensity/shadows (known risk, fixed).
            RenderSettings.ambientLight = new Color(0.55f, 0.6f, 0.7f);

            var gmGo = new GameObject("GameManager");
            DontDestroyOnLoad(gmGo);
            _gm = gmGo.AddComponent<GameManager>();
            _gm.AttachCamera(_rig);

            _hud = HudController.Create();
            _hud.Hide();

            _menu = MenuController.Create();
            // P3 loopback debug room behind the Online lobby (in-process,
            // labelled not-connected-online in the UI; no SDK/account).
            _loopbackLobby = new LoopbackNetworkLobby(() => _menu.SelectedMap);
            _menu.SetNetworkLobby(_loopbackLobby);
            LoopbackSnapshotRenderer.Create(_loopbackLobby.Room);
            _menu.SetRoundScore(LocalSave.Round, LocalSave.TotalScore);
            _menu.OnOfflineRequested += mapId => StartRound(mapId, MatchMode.Offline);
            _menu.OnOnlineRequested += mapId => StartRound(mapId, MatchMode.Online);
            _menu.OnPlayRequested += mapId => StartRound(mapId, MatchMode.Offline);
            _menu.Show();

            // Menu backdrop has its own camera; ours takes over in-match.
            _cam.enabled = false;
            _gm.BuildMenu();
            _rig.MenuMode = true;
        }

        private void StartRound(string mapId, MatchMode mode)
        {
            _menu.Hide();
            _cam.enabled = true;
            _hud.Show();
            // Online entry currently runs the P3 loopback debug room;
            // HUD pill shows its real (local) state, never a fake ping.
            _hud.SetNetworkStatus(mode == MatchMode.Online,
                                  _loopbackLobby != null ? _loopbackLobby.State
                                                         : ConnectionState.Disconnected, -1,
                                  isLocalDebug: _loopbackLobby != null && _loopbackLobby.IsLocalDebug);
            _gm.StartMatch(mapId, LocalSave.Round, mode);
        }

        private void Update()
        {
            // Pump the 20 Hz loopback authoritative tick (no-op when idle).
            _loopbackLobby?.Update(Time.deltaTime);
            if (_gm == null) return;

            // Desktop fallback: Enter starts offline from the menu.
            if (_gm.State == MatchState.Menu && Input.GetKeyDown(KeyCode.Return))
                StartRound(LocalSave.LastMapId, MatchMode.Offline);

            if (_gm.State == MatchState.Playing || _gm.State == MatchState.Paused ||
                _gm.State == MatchState.RoundOver)
            {
                // HUD bind: push core state into presentation widgets.
                _hud.SetHealth(_gm.Player != null ? _gm.Player.Health / _gm.Player.MaxHealth : 0f);
                _hud.SetSuspicion(_gm.SuspicionDisplay);
                _hud.SetTimer(_gm.TimeLeft);
                _hud.SetAmmo(_gm.Ammo, Tuning.CylinderSize);
                _hud.SetAgentsLeft(_gm.AgentsLeft);
                if (_gm.Message != _lastHudMessage)
                {
                    _lastHudMessage = _gm.Message;
                    if (!string.IsNullOrEmpty(_gm.Message)) _hud.ShowMessage(_gm.Message);
                }
            }

            if (_gm.State == MatchState.RoundOver && !_returning)
                StartCoroutine(ReturnToMenuAfter(4f));
        }

        private bool _returning;
        private IEnumerator ReturnToMenuAfter(float seconds)
        {
            _returning = true;
            yield return new WaitForSeconds(seconds);
            _hud.Hide();
            _gm.ReturnToMenu();
            _cam.enabled = false;
            _menu.SetRoundScore(LocalSave.Round, LocalSave.TotalScore);
            _menu.Show();
            _returning = false;
        }
    }
}

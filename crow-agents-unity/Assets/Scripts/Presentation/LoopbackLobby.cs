using System;
using System.Collections.Generic;
using CrowAgents.Network;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// P3 loopback lobby (GDD 2.0 §3.2/§7/§11/§17 P3): implements the
    /// lobby UI contract over <see cref="LoopbackDebugRoom"/> — create a
    /// private room with an invite code, a simulated second client joins
    /// BY CODE, Ready starts the 20 Hz authoritative tick with labelled
    /// bot fill, and drop/reconnect can be simulated from the lobby.
    ///
    /// HONESTY: in-process only — no socket, SDK, account or server.
    /// <see cref="IsLocalDebug"/> is always true and the status note
    /// always says "not connected online" until a real P4 transport lands.
    /// Bootstrap calls <see cref="Update"/> every frame.
    /// </summary>
    public sealed class LoopbackNetworkLobby : INetworkLobby
    {
        private readonly LoopbackDebugRoom _room = new LoopbackDebugRoom();
        private readonly Func<string> _mapIdProvider;
        private readonly List<LobbyPlayer> _players = new List<LobbyPlayer>();
        private float _refreshTimer;
        private bool _joinFailed;

        public LoopbackDebugRoom Room => _room;
        public event Action Changed;

        public LoopbackNetworkLobby(Func<string> mapIdProvider = null)
        {
            _mapIdProvider = mapIdProvider ?? (() => "rooftop");
            _room.Changed += () => { RebuildPlayers(); Changed?.Invoke(); };
        }

        private string NetworkMapId
        {
            get
            {
                switch (_mapIdProvider())
                {
                    case "garden": return "park_fountain";
                    case "station": return "train_station";
                    default: return "sunny_rooftop";
                }
            }
        }

        public ConnectionState State
        {
            get
            {
                if (!_room.HasRoom) return ConnectionState.Disconnected;
                if (_room.GuestReconnectPhase == ReconnectPhase.Reconnecting ||
                    _room.GuestReconnectPhase == ReconnectPhase.Resyncing)
                    return ConnectionState.Reconnecting;
                return ConnectionState.Connected; // locally connected debug room only
            }
        }

        public string InviteCode => _room.InviteCode;
        public IReadOnlyList<LobbyPlayer> Players => _players;
        public bool IsLocalDebug => true;
        public string StatusNoteKey =>
            _joinFailed ? "joinFailed"
            : !_room.HasRoom ? "notConnectedOnline"
            : _room.IsRunning ? "localDebugRunning"
            : "localDebugLobby";
        public string DebugInfo => _room.HasRoom
            ? $"tick {_room.TickCount} · humans {_room.HumanCount} · bots {_room.BotCount} · 20Hz"
            : string.Empty;

        private void RebuildPlayers()
        {
            _players.Clear();
            foreach (var p in _room.Roster)
            {
                bool ready = p.IsBot || _room.IsMatchStarted ||
                             (p.Id.Value == 1 ? _room.HostReady : _room.GuestReady);
                // Ping stays -1: never fake a network ping for a local room.
                _players.Add(new LobbyPlayer(p.DisplayName, p.IsBot, ready && p.IsConnected, -1));
            }
        }

        /// <summary>Frame pump: advances the 20 Hz authoritative tick and
        /// refreshes the lobby status line a few times per second.</summary>
        public void Update(float deltaTime)
        {
            _room.Advance(deltaTime);
            if (!_room.IsRunning) return;
            _refreshTimer += deltaTime;
            if (_refreshTimer >= 0.25f)
            {
                _refreshTimer = 0f;
                RebuildPlayers();
                Changed?.Invoke();
            }
        }

        public void QuickMatch()
        {
            _joinFailed = false;
            _room.QuickMatch(NetworkMapId, L.Get("you"));
            RebuildPlayers();
            Changed?.Invoke();
        }

        public void CreatePrivateRoom()
        {
            _joinFailed = false;
            string code = _room.CreatePrivateRoom(NetworkMapId, L.Get("you"));
            // Simulated second client joins by the invite code, proving
            // the private-room join path on one device.
            _room.JoinByCode(code);
            RebuildPlayers();
            Changed?.Invoke();
        }

        public void JoinPrivateRoom(string inviteCode)
        {
            if (_room.HasGuest) { Changed?.Invoke(); return; } // already joined
            // No code typed (debug UI): join the room shown in the lobby.
            string code = string.IsNullOrEmpty(inviteCode) ? _room.InviteCode : inviteCode;
            if (!_room.HasRoom)
            {
                // Nothing to join yet: create a room first so the code exists,
                // then join it as the simulated guest.
                code = _room.CreatePrivateRoom(NetworkMapId, L.Get("you"));
            }
            _joinFailed = !_room.JoinByCode(code);
            RebuildPlayers();
            Changed?.Invoke();
        }

        public void SetReady(bool ready)
        {
            _room.SetReady(LoopbackClientRole.Host, ready);
            if (ready)
            {
                if (!_room.HasRoom) CreatePrivateRoom();
                _room.StartMatch(); // bots fill (labelled) on first tick
            }
            else _room.StopMatch();
            RebuildPlayers();
            Changed?.Invoke();
        }

        public void Leave()
        {
            _joinFailed = false;
            _room.Leave();
            RebuildPlayers();
            Changed?.Invoke();
        }

        public void SimulateDrop()
        {
            _room.SimulateGuestDrop();
            RebuildPlayers();
            Changed?.Invoke();
        }

        public async void SimulateReconnect()
        {
            await _room.ReconnectGuestAsync();
            RebuildPlayers();
            Changed?.Invoke();
        }
    }

    /// <summary>
    /// Snapshot rendering hook (GDD §7.1): draws one debug marker per
    /// authoritative participant at its interpolated snapshot position —
    /// green = human, amber = [BOT], grey = eliminated/disconnected.
    /// Markers are named with the participant's display label, so bots
    /// are labelled in the hierarchy too. Debug visualisation only;
    /// real crow rendering binds to the same snapshot stream in P4.
    /// </summary>
    public sealed class LoopbackSnapshotRenderer : MonoBehaviour
    {
        private LoopbackDebugRoom _room;
        private readonly Dictionary<int, GameObject> _markers = new Dictionary<int, GameObject>();
        private Material _humanMat, _botMat, _deadMat;

        public static LoopbackSnapshotRenderer Create(LoopbackDebugRoom room)
        {
            var go = new GameObject("LoopbackSnapshotRenderer");
            var renderer = go.AddComponent<LoopbackSnapshotRenderer>();
            renderer._room = room;
            return renderer;
        }

        private Material MakeMaterial(Color color)
        {
            var shader = Shader.Find("Universal Render Pipeline/Unlit")
                         ?? Shader.Find("Unlit/Color")
                         ?? Shader.Find("Standard");
            var mat = new Material(shader);
            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", color);
            if (mat.HasProperty("_Color")) mat.SetColor("_Color", color);
            return mat;
        }

        private void Update()
        {
            if (_room == null || !_room.IsRunning || _room.LatestSnapshot == null)
            {
                foreach (var marker in _markers.Values)
                    if (marker != null && marker.activeSelf) marker.SetActive(false);
                return;
            }
            if (_humanMat == null)
            {
                _humanMat = MakeMaterial(new Color(0.35f, 0.8f, 0.4f));
                _botMat = MakeMaterial(new Color(0.98f, 0.68f, 0.16f));
                _deadMat = MakeMaterial(new Color(0.45f, 0.45f, 0.5f));
            }

            var positions = _room.SampleInterpolatedPositions();
            var labels = new Dictionary<int, string>();
            foreach (var p in _room.Roster) labels[p.Id.Value] = p.DisplayLabel;

            var seen = new HashSet<int>();
            foreach (var participant in _room.LatestSnapshot.Value.Participants)
            {
                int id = participant.Id.Value;
                seen.Add(id);
                if (!_markers.TryGetValue(id, out var marker) || marker == null)
                {
                    marker = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                    marker.name = "SnapshotMarker " +
                        (labels.TryGetValue(id, out var label) ? label : participant.Id.ToString());
                    var collider = marker.GetComponent<Collider>();
                    if (collider != null) Destroy(collider);
                    marker.transform.localScale = Vector3.one * 0.35f;
                    _markers[id] = marker;
                }
                marker.SetActive(true);
                if (positions.TryGetValue(participant.Id, out var pos))
                {
                    // Clamp debug markers into the play area; authoritative
                    // wander is unbounded in the loopback room.
                    float x = Mathf.Clamp(pos.X, -18f, 18f);
                    float z = Mathf.Clamp(pos.Z, -18f, 18f);
                    marker.transform.position = new Vector3(x, 2.4f, z);
                }
                var meshRenderer = marker.GetComponent<MeshRenderer>();
                if (meshRenderer != null)
                    meshRenderer.sharedMaterial =
                        !participant.Alive || !participant.Connected ? _deadMat
                        : participant.Kind == ParticipantKind.Bot ? _botMat
                        : _humanMat;
            }
            foreach (var pair in _markers)
                if (!seen.Contains(pair.Key) && pair.Value != null)
                    pair.Value.SetActive(false);
        }
    }
}

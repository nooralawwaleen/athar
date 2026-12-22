// P3 online loopback prototype driver (GDD 2.0 §3.2, §7, §17 P3).
// Wires LocalLoopbackHub into a runnable debug/local room flow:
//   create private room (invite code) -> second local client joins BY CODE
//   -> ready -> 20 Hz authoritative tick -> input commands in,
//   snapshots out (with interpolation sampling for rendering)
//   -> labelled bot fill -> simulated drop -> reconnect + full re-sync.
//
// HONESTY: this is IN-PROCESS ONLY. No socket, no SDK, no account, no
// server. It proves the contract a real transport (P4) must implement;
// the UI must keep labelling it "local debug — not connected online".
// Pure C# (no UnityEngine) so it is testable headless and reusable.
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CrowAgents.Network
{
    public enum LoopbackClientRole { Host = 0, Guest = 1 }

    /// <summary>
    /// Drives one loopback room with up to two local client sessions
    /// (host = the player on this device, guest = a simulated second
    /// client proving the 2-client path on one device).
    /// Call <see cref="Advance"/> every frame with real delta time;
    /// the authoritative simulation steps at a fixed 20 Hz.
    /// </summary>
    public sealed class LoopbackDebugRoom : IDisposable
    {
        public const int TickRateHz = 20;
        public const double TickIntervalSeconds = 1.0 / TickRateHz;

        private LocalLoopbackHub _hub;
        private LoopbackClientSession _host;
        private LoopbackClientSession _guest;
        private double _now;                 // manual clock fed to the hub (deterministic)
        private double _accumulator;
        private uint _hostSequence;
        private uint _guestSequence;
        private int _guestAutoplayStep;
        private readonly List<string> _log = new List<string>();

        public string InviteCode { get; private set; }
        public bool HasRoom => _host != null;
        public bool HasGuest => _guest != null;
        public bool IsRunning { get; private set; }        // tick loop active
        public bool IsMatchStarted { get; private set; }   // authoritative match live (bots filled)
        public bool HostReady { get; private set; }
        public bool GuestReady { get; private set; }
        public bool SimulatedGuestAutoPlay { get; set; } = true;
        public ReconnectPhase GuestReconnectPhase { get; private set; } = ReconnectPhase.Connected;
        public int TickCount { get; private set; }
        public ServerSnapshot? LatestSnapshot { get; private set; }
        public ServerSnapshot? PreviousSnapshot { get; private set; }
        public IReadOnlyList<string> Log => _log;

        /// <summary>Fraction between the last two snapshots, for render interpolation (§7.1).</summary>
        public double InterpolationAlpha =>
            Math.Max(0.0, Math.Min(1.0, _accumulator / TickIntervalSeconds));

        public SessionState HostState => _host != null ? _host.State : SessionState.Idle;
        public SessionState GuestState => _guest != null ? _guest.State : SessionState.Idle;

        public IReadOnlyList<ParticipantInfo> Roster =>
            _host != null ? _host.Roster : (IReadOnlyList<ParticipantInfo>)new ParticipantInfo[0];

        public int HumanCount { get { int n = 0; foreach (var p in Roster) if (!p.IsBot) n++; return n; } }
        public int BotCount { get { int n = 0; foreach (var p in Roster) if (p.IsBot) n++; return n; } }

        /// <summary>Forwarded authoritative snapshots (deduplicated across the two local clients).</summary>
        public event Action<ServerSnapshot> SnapshotReceived;
        /// <summary>Forwarded reliable session events (join/leave/bot-fill/reconnect/rejection).</summary>
        public event Action<SessionEvent> SessionEventReceived;
        /// <summary>Roster/state/log changed; UI should refresh.</summary>
        public event Action Changed;

        private void AddLog(string line)
        {
            _log.Add(line);
            if (_log.Count > 64) _log.RemoveAt(0);
        }

        private void Reset()
        {
            _host?.Dispose();
            _guest?.Dispose();
            _host = null; _guest = null;
            _hub = new LocalLoopbackHub(() => _now);
            InviteCode = null;
            IsRunning = false; IsMatchStarted = false;
            HostReady = false; GuestReady = false;
            GuestReconnectPhase = ReconnectPhase.Connected;
            TickCount = 0;
            LatestSnapshot = null; PreviousSnapshot = null;
            _accumulator = 0; _hostSequence = 0; _guestSequence = 0; _guestAutoplayStep = 0;
        }

        private void Wire(LoopbackClientSession session)
        {
            session.SnapshotReceived += OnSnapshot;
            session.EventReceived += OnSessionEvent;
            session.StateChanged += _ => Changed?.Invoke();
        }

        private void OnSnapshot(ServerSnapshot snapshot)
        {
            if (LatestSnapshot.HasValue && snapshot.ServerTick <= LatestSnapshot.Value.ServerTick)
                return; // same snapshot delivered to both local clients
            PreviousSnapshot = LatestSnapshot;
            LatestSnapshot = snapshot;
            TickCount = snapshot.ServerTick;
            if (snapshot.MatchEnded) AddLog("match-ended winner=" + snapshot.Winner);
            SnapshotReceived?.Invoke(snapshot);
        }

        private void OnSessionEvent(SessionEvent e)
        {
            if (e.Kind == SessionEventKind.MatchStarted) IsMatchStarted = true;
            AddLog(e.Kind + " " + e.Participant + " " + e.ParticipantKind +
                   (string.IsNullOrEmpty(e.Detail) ? "" : " " + e.Detail));
            SessionEventReceived?.Invoke(e);
            Changed?.Invoke();
        }

        // ------------------------------------------------------------ room flow

        /// <summary>Create a private room; returns the invite code (e.g. CROW-0001).</summary>
        public string CreatePrivateRoom(string mapId = "sunny_rooftop", string hostName = "You")
        {
            Reset();
            var config = new MatchConfig(Playlist.PrivateLobby, mapId, capacity: 8,
                                         allowBotFill: true, minHumansToStart: 1);
            // Loopback tasks complete synchronously; .Result is safe here and
            // keeps the debug flow usable from Unity UI callbacks.
            var result = _hub.CreateRoomAsync(hostName, config).Result;
            _host = (LoopbackClientSession)result.Session;
            InviteCode = _hub.LastInviteCode;
            Wire(_host);
            AddLog("room-created code=" + InviteCode + " map=" + mapId);
            Changed?.Invoke();
            return InviteCode;
        }

        /// <summary>Quick Match over loopback: host + simulated guest land in one public room.</summary>
        public bool QuickMatch(string mapId = "sunny_rooftop", string hostName = "You")
        {
            Reset();
            var config = new MatchConfig(Playlist.OnlinePublic, mapId, capacity: 8,
                                         allowBotFill: true, minHumansToStart: 1);
            var hostResult = _hub.FindMatchAsync(
                new MatchmakingRequest(hostName, "", 0, config)).Result;
            if (!hostResult.Success) { AddLog("quick-match-failed " + hostResult.FailureReason); return false; }
            _host = (LoopbackClientSession)hostResult.Session;
            InviteCode = null; // public match: no invite code
            Wire(_host);
            AddLog("quick-match-joined map=" + mapId);
            JoinSimulatedGuest(config);
            Changed?.Invoke();
            return true;
        }

        /// <summary>Join the current private room BY INVITE CODE as the simulated
        /// second client. Exercises the exact join-by-code path (§3.2).</summary>
        public bool JoinByCode(string inviteCode, string guestName = "Guest [LOCAL]")
        {
            if (_hub == null || _guest != null) return false;
            var result = _hub.JoinRoomAsync(inviteCode, guestName).Result;
            if (!result.Success)
            {
                AddLog("join-failed code=" + inviteCode + " " + result.FailureReason);
                Changed?.Invoke();
                return false;
            }
            _guest = (LoopbackClientSession)result.Session;
            GuestReady = true; // simulated peer is always ready
            Wire(_guest);
            AddLog("guest-joined-by-code code=" + inviteCode);
            Changed?.Invoke();
            return true;
        }

        private bool JoinSimulatedGuest(MatchConfig config)
        {
            var result = _hub.FindMatchAsync(
                new MatchmakingRequest("Guest [LOCAL]", "", 0, config)).Result;
            if (!result.Success) return false;
            _guest = (LoopbackClientSession)result.Session;
            GuestReady = true;
            Wire(_guest);
            AddLog("guest-joined-quick-match");
            return true;
        }

        public void SetReady(LoopbackClientRole role, bool ready)
        {
            if (role == LoopbackClientRole.Host) HostReady = ready;
            else GuestReady = ready;
            Changed?.Invoke();
        }

        /// <summary>Start the 20 Hz authoritative tick loop. The room itself
        /// starts the match (and fills labelled bots) on the first tick
        /// once MinHumansToStart is met.</summary>
        public bool StartMatch()
        {
            if (_host == null) return false;
            IsRunning = true;
            AddLog("tick-loop-started " + TickRateHz + "hz");
            Changed?.Invoke();
            return true;
        }

        public void StopMatch()
        {
            IsRunning = false;
            Changed?.Invoke();
        }

        public void Leave()
        {
            _host?.DisconnectAsync(DisconnectReason.LeftVoluntarily);
            _guest?.DisconnectAsync(DisconnectReason.LeftVoluntarily);
            Reset();
            AddLog("left-room");
            Changed?.Invoke();
        }

        // ------------------------------------------------------------ ticking

        /// <summary>Advance real time; steps the authoritative room at 20 Hz.
        /// Safe to call every frame with Time.deltaTime.</summary>
        public void Advance(double realDeltaSeconds)
        {
            if (realDeltaSeconds <= 0) return;
            _now += realDeltaSeconds;
            if (!IsRunning || _host == null) return;
            _accumulator += realDeltaSeconds;
            // Cap catch-up so a hitch cannot spiral (max 5 ticks per frame).
            int steps = 0;
            while (_accumulator >= TickIntervalSeconds && steps < 5)
            {
                _accumulator -= TickIntervalSeconds;
                steps++;
                if (SimulatedGuestAutoPlay) DriveSimulatedGuest();
                // Tick via host session; room notifies ALL clients of match
                // start and broadcasts the snapshot to connected clients.
                _host.TickRoom(TickIntervalSeconds);
            }
            if (steps == 5) _accumulator = 0;
        }

        /// <summary>Simulated second client sends real input commands (never
        /// state), so the 2-client command path is exercised continuously.</summary>
        private void DriveSimulatedGuest()
        {
            if (_guest == null || _guest.State != SessionState.InMatch) return;
            if (TickCount % 20 != 0) return; // new heading once per second
            _guestAutoplayStep++;
            double angle = _guestAutoplayStep * 1.7;
            var dir = new NetVector3((float)Math.Cos(angle), 0f, (float)Math.Sin(angle));
            SubmitMove(LoopbackClientRole.Guest, dir, sprint: false);
        }

        // ------------------------------------------------------------ commands

        /// <summary>Submit one input command with an auto-incremented sequence.
        /// Returns the authoritative accept/reject verdict.</summary>
        public bool SubmitCommand(LoopbackClientRole role, CommandKind kind,
                                  NetVector3 moveDirection, NetVector3 aimDirection,
                                  bool sprint = false)
        {
            var session = role == LoopbackClientRole.Host ? _host : _guest;
            if (session == null) return false;
            uint sequence = role == LoopbackClientRole.Host ? ++_hostSequence : ++_guestSequence;
            var command = new PlayerInputCommand(session.LocalParticipant, sequence,
                                                 TickCount, kind, moveDirection, aimDirection, sprint);
            bool accepted = session.SendCommand(command);
            if (!accepted) AddLog("command-rejected role=" + role + " kind=" + kind);
            return accepted;
        }

        public bool SubmitMove(LoopbackClientRole role, NetVector3 direction, bool sprint = false)
            => SubmitCommand(role, CommandKind.Move, direction, new NetVector3(0, 0, 0), sprint);

        public bool SubmitFire(LoopbackClientRole role, NetVector3 aimDirection)
            => SubmitCommand(role, CommandKind.Fire, new NetVector3(0, 0, 0), aimDirection);

        public bool SubmitReload(LoopbackClientRole role)
            => SubmitCommand(role, CommandKind.Reload, new NetVector3(0, 0, 0), new NetVector3(0, 0, 0));

        public bool SubmitPeck(LoopbackClientRole role)
            => SubmitCommand(role, CommandKind.Peck, new NetVector3(0, 0, 0), new NetVector3(0, 0, 0));

        public bool SubmitCaw(LoopbackClientRole role)
            => SubmitCommand(role, CommandKind.Caw, new NetVector3(0, 0, 0), new NetVector3(0, 0, 0));

        // ------------------------------------------------------------ reconnect (§7.2)

        /// <summary>Simulate a connection drop for the guest; its slot is held
        /// server-side for the reconnect window, state shows Reconnecting.</summary>
        public void SimulateGuestDrop()
        {
            if (_guest == null) return;
            GuestReconnectPhase = ReconnectPhase.Reconnecting;
            _guest.DisconnectAsync(DisconnectReason.ConnectionLost);
            AddLog("guest-connection-lost");
            Changed?.Invoke();
        }

        /// <summary>Reconnect the guest within the window; the room re-syncs a
        /// full snapshot on success. Phase: Reconnecting -> Resyncing -> Connected
        /// (or Expired when the window has passed).</summary>
        public async Task<bool> ReconnectGuestAsync()
        {
            if (_guest == null) return false;
            GuestReconnectPhase = ReconnectPhase.Resyncing;
            Changed?.Invoke();
            bool ok = await _guest.ReconnectAsync();
            GuestReconnectPhase = ok ? ReconnectPhase.Connected : ReconnectPhase.Expired;
            AddLog(ok ? "guest-reconnected-resynced" : "guest-reconnect-expired");
            Changed?.Invoke();
            return ok;
        }

        // ------------------------------------------------------------ snapshot rendering hook

        /// <summary>
        /// Interpolated authoritative positions for rendering (§7.1): lerps
        /// between the previous and latest snapshot. Rendering code consumes
        /// this; it never invents state. Alpha defaults to the tick fraction.
        /// </summary>
        public Dictionary<ParticipantId, NetVector3> SampleInterpolatedPositions(double? alpha = null)
        {
            var result = new Dictionary<ParticipantId, NetVector3>();
            if (!LatestSnapshot.HasValue) return result;
            double a = alpha ?? InterpolationAlpha;
            var previous = new Dictionary<ParticipantId, NetVector3>();
            if (PreviousSnapshot.HasValue)
                foreach (var p in PreviousSnapshot.Value.Participants)
                    previous[p.Id] = p.Position;
            foreach (var p in LatestSnapshot.Value.Participants)
            {
                if (previous.TryGetValue(p.Id, out var from))
                    result[p.Id] = new NetVector3(
                        from.X + (p.Position.X - from.X) * (float)a,
                        from.Y + (p.Position.Y - from.Y) * (float)a,
                        from.Z + (p.Position.Z - from.Z) * (float)a);
                else
                    result[p.Id] = p.Position; // newly joined/filled: snap, no history
            }
            return result;
        }

        public void Dispose()
        {
            _host?.Dispose();
            _guest?.Dispose();
        }
    }
}

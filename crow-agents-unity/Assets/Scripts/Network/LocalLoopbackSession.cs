// In-process authoritative loopback (§14 offline layer + §17 P3 foundation).
// Purpose: prove the full contract — 2+ clients, quick match, private-room code,
// labelled bot fill, server validation, disconnect/reconnect — at ZERO cost,
// with no SDK, no account and no socket. A real adapter (NGO+UGS / Photon)
// later implements the same interfaces; gameplay code does not change.
// NOTE: main-thread only, like Unity gameplay code. Not a production server.
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace CrowAgents.Network
{
    /// <summary>Shared authoritative room. Clients never touch this directly.</summary>
    internal sealed class LoopbackRoom
    {
        internal sealed class Slot
        {
            public AuthoritativeParticipantState State;
            public string Name;
            public bool IsHost;
            public string Token;
            public double DisconnectedAt = -1;
            public NetVector3 MoveIntent;
            public bool Sprint;
            public LoopbackClientSession Client;
        }

        public MatchConfig Config;
        public readonly Dictionary<int, Slot> Slots = new Dictionary<int, Slot>();
        public int NextId = 1;
        public int TickCount;
        public bool Started;
        public bool Ended;
        public ParticipantId Winner;
        public readonly ICommandValidator Validator = new DefaultCommandValidator();
        public ValidationRules Rules = ValidationRules.Default;
        private readonly Random _rng = new Random(12345); // deterministic bot wander for tests

        public int HumanCount { get { int n = 0; foreach (var s in Slots.Values) if (s.State.Kind == ParticipantKind.Human) n++; return n; } }
        public int BotCount { get { int n = 0; foreach (var s in Slots.Values) if (s.State.Kind == ParticipantKind.Bot) n++; return n; } }

        public Slot AddParticipant(string name, ParticipantKind kind, bool isHost)
        {
            var id = new ParticipantId(NextId++);
            var slot = new Slot
            {
                Name = name,
                IsHost = isHost,
                Token = Guid.NewGuid().ToString("N"),
                State = new AuthoritativeParticipantState
                {
                    Id = id, Kind = kind, Alive = true, Connected = true,
                    Ammo = Rules.MagazineSize,
                    Position = new NetVector3((id.Value - 1) * 2f, 0f, 0f), // spawn spread (§9, refined by map)
                    Facing = new NetVector3(0f, 0f, 1f),
                    LastFireAtSeconds = -10
                }
            };
            Slots[id.Value] = slot;
            BroadcastEvent(new SessionEvent(
                kind == ParticipantKind.Bot ? SessionEventKind.BotFilled : SessionEventKind.ParticipantJoined,
                id, kind, kind == ParticipantKind.Bot ? "labelled-bot" : ""));
            return slot;
        }

        public void FillBots()
        {
            var decision = BotFillPolicy.Decide(Config, HumanCount, BotCount);
            for (int i = 0; i < decision.BotsToAdd; i++)
                AddParticipant(BotFillPolicy.BotName(BotCount), ParticipantKind.Bot, false);
        }

        public bool TryStart()
        {
            if (Started || Ended) return Started;
            if (HumanCount < Config.MinHumansToStart) return false;
            FillBots();
            Started = true;
            BroadcastEvent(new SessionEvent(SessionEventKind.MatchStarted, default, ParticipantKind.Human, Config.MapId));
            return true;
        }

        public bool ApplyCommand(Slot slot, in PlayerInputCommand command, double now)
        {
            if (!Started || Ended) return false;
            var result = Validator.Validate(ref slot.State, command, now, Rules);
            if (!result.Accepted)
            {
                slot.Client?.RaiseEvent(new SessionEvent(SessionEventKind.CommandRejected,
                    slot.State.Id, slot.State.Kind, result.Reason));
                return false;
            }
            switch (command.Kind)
            {
                case CommandKind.Move:
                    slot.MoveIntent = command.MoveDirection.Normalized; // clamp: magnitude never trusted
                    slot.Sprint = command.Sprint;
                    if (slot.MoveIntent.Length > 0.001f) slot.State.Facing = slot.MoveIntent;
                    break;
                case CommandKind.Aim:
                    if (command.AimDirection.Length > 0.001f) slot.State.Facing = command.AimDirection.Normalized;
                    break;
                case CommandKind.Fire:
                    slot.State.Facing = command.AimDirection.Normalized;
                    slot.State.Ammo--;                       // server-owned ammo (§7.3)
                    slot.State.LastFireAtSeconds = now;
                    ResolveShot(slot);
                    break;
                case CommandKind.Reload:
                    slot.State.Ammo = Rules.MagazineSize;    // reload rule TBD by test (§10)
                    break;
                // Peck/Caw/Flap/Interact: suspicion/animation events belong to gameplay layer (§5);
                // the network layer only guarantees they were validated and sequenced.
            }
            return true;
        }

        private void ResolveShot(Slot shooter)
        {
            Slot best = null; float bestDistance = float.MaxValue;
            foreach (var candidate in Slots.Values)
            {
                if (candidate == shooter || !candidate.State.Alive) continue;
                if (!Validator.ValidateShot(shooter.State, candidate.State, Rules).Accepted) continue;
                float d = shooter.State.Position.DistanceTo(candidate.State.Position);
                if (d < bestDistance) { bestDistance = d; best = candidate; }
            }
            if (best == null) return;
            best.State.Alive = false;
            CheckWin();
        }

        private void CheckWin()
        {
            int alive = 0; Slot last = null;
            foreach (var s in Slots.Values) if (s.State.Alive) { alive++; last = s; }
            if (Started && alive <= 1 && Slots.Count > 1)
            {
                Ended = true;
                Winner = last != null ? last.State.Id : default;
                BroadcastEvent(new SessionEvent(SessionEventKind.MatchEnded, Winner,
                    last != null ? last.State.Kind : ParticipantKind.Human, ""));
            }
        }

        /// <summary>Advance authoritative simulation one step and broadcast a snapshot.</summary>
        public void Tick(double dtSeconds, double now)
        {
            TickCount++;
            // Expire held reconnect slots (§7.2); replace with labelled bot only if allowed.
            var expired = new List<Slot>();
            foreach (var s in Slots.Values)
                if (!s.State.Connected && s.DisconnectedAt >= 0 &&
                    now - s.DisconnectedAt > Config.ReconnectWindowSeconds)
                    expired.Add(s);
            foreach (var s in expired)
            {
                Slots.Remove(s.State.Id.Value);
                BroadcastEvent(new SessionEvent(SessionEventKind.ParticipantLeft, s.State.Id, s.State.Kind, "reconnect-expired"));
                if (Started && !Ended && BotFillPolicy.ShouldReplaceLeaverWithBot(Config))
                    AddParticipant(BotFillPolicy.BotName(BotCount), ParticipantKind.Bot, false);
            }

            if (Started && !Ended)
            {
                foreach (var s in Slots.Values)
                {
                    if (!s.State.Alive) continue;
                    NetVector3 intent = s.MoveIntent;
                    if (s.State.Kind == ParticipantKind.Bot)
                    {
                        // Placeholder wander ONLY to prove bot slots move in snapshots.
                        // Real AI (FSM/utility/perception, §6) plugs in here, server-side.
                        if (TickCount % 60 == s.State.Id.Value % 60)
                            intent = new NetVector3((float)(_rng.NextDouble() * 2 - 1), 0f,
                                (float)(_rng.NextDouble() * 2 - 1)).Normalized;
                        else intent = s.State.Facing;
                        s.State.Facing = intent.Length > 0.001f ? intent : s.State.Facing;
                    }
                    float speed = s.Sprint ? Rules.MaxSprintSpeed : Rules.MaxMoveSpeed;
                    s.State.Position = s.State.Position + intent * (speed * (float)dtSeconds);
                }
            }
            BroadcastSnapshot(now);
        }

        public ServerSnapshot BuildSnapshot(double now)
        {
            var participants = new ParticipantSnapshot[Slots.Count];
            int i = 0;
            foreach (var s in Slots.Values)
                participants[i++] = new ParticipantSnapshot(s.State.Id, s.State.Kind, s.State.Position,
                    s.State.Facing, s.State.Ammo, s.State.Alive, s.State.Connected, s.State.LastSequence);
            return new ServerSnapshot(TickCount, now, participants, Ended, Winner);
        }

        public List<ParticipantInfo> Roster()
        {
            var list = new List<ParticipantInfo>(Slots.Count);
            foreach (var s in Slots.Values)
                list.Add(new ParticipantInfo(s.State.Id, s.Name, s.State.Kind, s.State.Connected, s.IsHost));
            return list;
        }

        private void BroadcastSnapshot(double now)
        {
            var snapshot = BuildSnapshot(now);
            foreach (var s in Slots.Values) if (s.State.Connected) s.Client?.RaiseSnapshot(snapshot);
        }

        public void BroadcastEvent(SessionEvent e)
        {
            foreach (var s in Slots.Values) if (s.State.Connected) s.Client?.RaiseEvent(e);
        }
    }

    /// <summary>One client's view of a loopback room. Implements the production contract.</summary>
    public sealed class LoopbackClientSession : INetworkSession
    {
        private readonly LoopbackRoom _room;
        private readonly LoopbackRoom.Slot _slot;
        private readonly Func<double> _clock;
        private readonly ReconnectStateMachine _reconnect;

        public SessionState State { get; private set; } = SessionState.InLobby;
        public MatchConfig Config => _room.Config;
        public ParticipantId LocalParticipant => _slot.State.Id;
        public IReadOnlyList<ParticipantInfo> Roster => _room.Roster();
        public ReconnectToken ReconnectToken => new ReconnectToken(_slot.Token);

        public event Action<ServerSnapshot> SnapshotReceived;
        public event Action<SessionEvent> EventReceived;
        public event Action<SessionState> StateChanged;

        internal LoopbackClientSession(LoopbackRoom room, LoopbackRoom.Slot slot, Func<double> clock)
        {
            _room = room; _slot = slot; _clock = clock;
            _reconnect = new ReconnectStateMachine(room.Config.ReconnectWindowSeconds);
            slot.Client = this;
            if (room.Started) State = SessionState.InMatch; // joined mid-match
        }

        internal void NotifyMatchStarted()
        {
            if (_slot.State.Connected) SetState(SessionState.InMatch);
        }

        internal void RaiseSnapshot(ServerSnapshot s) => SnapshotReceived?.Invoke(s);
        internal void RaiseEvent(SessionEvent e) => EventReceived?.Invoke(e);
        private void SetState(SessionState s) { if (State != s) { State = s; StateChanged?.Invoke(s); } }

        /// <summary>Test/driver hook: advance the shared authoritative room (a real adapter ticks itself).</summary>
        public void TickRoom(double dtSeconds)
        {
            _room.TryStart();
            if (_room.Started)
            {
                // ALL clients enter InMatch, not only the ticking one —
                // otherwise a joined guest's commands are rejected forever.
                foreach (var s in _room.Slots.Values) s.Client?.NotifyMatchStarted();
            }
            _room.Tick(dtSeconds, _clock());
        }

        public bool SendCommand(PlayerInputCommand command)
        {
            if (State != SessionState.InMatch || !_slot.State.Connected) return false;
            return _room.ApplyCommand(_slot, command, _clock());
        }

        public Task DisconnectAsync(DisconnectReason reason = DisconnectReason.LeftVoluntarily)
        {
            _slot.State.Connected = false;
            _slot.DisconnectedAt = _clock();
            _slot.MoveIntent = new NetVector3(0, 0, 0);
            if (reason == DisconnectReason.ConnectionLost)
            {
                _reconnect.OnConnectionLost(_clock());
                SetState(SessionState.Reconnecting);
            }
            else SetState(SessionState.Closed);
            _room.BroadcastEvent(new SessionEvent(SessionEventKind.ParticipantDisconnected,
                _slot.State.Id, _slot.State.Kind, reason.ToString()));
            return Task.CompletedTask;
        }

        public Task<bool> ReconnectAsync(CancellationToken cancellationToken = default)
        {
            double now = _clock();
            if (_slot.State.Connected) return Task.FromResult(true);
            if (_slot.DisconnectedAt < 0 || now - _slot.DisconnectedAt > _room.Config.ReconnectWindowSeconds)
            { SetState(SessionState.Failed); return Task.FromResult(false); }
            _reconnect.OnTransportRestored(now);
            _slot.State.Connected = true;
            _slot.DisconnectedAt = -1;
            SetState(_room.Started ? SessionState.InMatch : SessionState.InLobby);
            _room.BroadcastEvent(new SessionEvent(SessionEventKind.ParticipantReconnected,
                _slot.State.Id, _slot.State.Kind, ""));
            RaiseSnapshot(_room.BuildSnapshot(now)); // full re-sync (§7.2)
            _reconnect.OnSnapshotResynced();
            return Task.FromResult(true);
        }

        public void Dispose() { /* loopback: nothing to release; slot expiry handles cleanup */ }
    }

    /// <summary>
    /// Offline hub implementing Quick Match + Private Rooms over loopback rooms.
    /// This is the 2-client prototype path: create two sessions, TickRoom, send commands.
    /// </summary>
    public sealed class LocalLoopbackHub : IMatchmaking, IPrivateRoom
    {
        private readonly Func<double> _clock;
        private readonly Dictionary<string, LoopbackRoom> _privateRooms = new Dictionary<string, LoopbackRoom>();
        private LoopbackRoom _openPublicRoom;
        private int _codeCounter;

        public LocalLoopbackHub(Func<double> clock = null)
        {
            _clock = clock ?? (() => Environment.TickCount / 1000.0);
        }

        public Task<MatchmakingResult> FindMatchAsync(MatchmakingRequest request,
            CancellationToken cancellationToken = default)
        {
            if (_openPublicRoom == null || _openPublicRoom.Ended ||
                _openPublicRoom.HumanCount >= request.Config.Capacity)
                _openPublicRoom = new LoopbackRoom { Config = request.Config };
            var slot = _openPublicRoom.AddParticipant(request.DisplayName, ParticipantKind.Human, false);
            var session = new LoopbackClientSession(_openPublicRoom, slot, _clock);
            return Task.FromResult(new MatchmakingResult(true, session));
        }

        public Task CancelSearchAsync() => Task.CompletedTask; // loopback matches instantly

        public Task<MatchmakingResult> CreateRoomAsync(string hostDisplayName, MatchConfig config,
            CancellationToken cancellationToken = default)
        {
            string code = "CROW-" + (++_codeCounter).ToString("D4");
            var room = new LoopbackRoom { Config = config };
            _privateRooms[code] = room;
            var slot = room.AddParticipant(hostDisplayName, ParticipantKind.Human, true);
            var session = new LoopbackClientSession(room, slot, _clock);
            return Task.FromResult(new MatchmakingResult(true, session));
        }

        /// <summary>Invite code of the most recently created room (prototype convenience;
        /// production returns the code inside the create response / lobby UI).</summary>
        public string LastInviteCode => "CROW-" + _codeCounter.ToString("D4");

        public Task<MatchmakingResult> JoinRoomAsync(string inviteCode, string displayName,
            CancellationToken cancellationToken = default)
        {
            if (inviteCode == null || !_privateRooms.TryGetValue(inviteCode.Trim().ToUpperInvariant(), out var room))
                return Task.FromResult(new MatchmakingResult(false, null, "room-not-found"));
            if (room.HumanCount >= room.Config.Capacity)
                return Task.FromResult(new MatchmakingResult(false, null, "room-full"));
            var slot = room.AddParticipant(displayName, ParticipantKind.Human, false);
            var session = new LoopbackClientSession(room, slot, _clock);
            return Task.FromResult(new MatchmakingResult(true, session));
        }

        public bool TryGetRoomInfo(string inviteCode, out PrivateRoomInfo info)
        {
            info = default;
            if (inviteCode == null || !_privateRooms.TryGetValue(inviteCode.Trim().ToUpperInvariant(), out var room))
                return false;
            info = new PrivateRoomInfo(inviteCode.Trim().ToUpperInvariant(), room.Config, room.HumanCount, room.BotCount);
            return true;
        }
    }
}

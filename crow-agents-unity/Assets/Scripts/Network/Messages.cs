// Transport-agnostic wire messages (§7.1, §14: rules separated from transport).
// A future adapter serializes these with NGO / Photon / Mirror / FishNet / raw UDP
// without changing gameplay code. Clients send commands; server sends snapshots.
namespace CrowAgents.Network
{
    public enum CommandKind { Move, Aim, Fire, Reload, Peck, Caw, Flap, Interact }

    /// <summary>
    /// One player input command. NOTE: no position, ammo, hit or score fields —
    /// the client cannot assert state, only intent (§7.1/§7.3). Sequence rejects replays.
    /// ClientTick is advisory (lag compensation input); server time is authoritative.
    /// </summary>
    public readonly struct PlayerInputCommand
    {
        public readonly ParticipantId Sender;
        public readonly uint Sequence;        // strictly increasing per sender
        public readonly int ClientTick;
        public readonly CommandKind Kind;
        public readonly NetVector3 MoveDirection; // desired direction, magnitude clamped server-side
        public readonly NetVector3 AimDirection;  // desired aim, validated server-side
        public readonly bool Sprint;
        public PlayerInputCommand(ParticipantId sender, uint sequence, int clientTick, CommandKind kind,
            NetVector3 moveDirection, NetVector3 aimDirection, bool sprint = false)
        {
            Sender = sender; Sequence = sequence; ClientTick = clientTick; Kind = kind;
            MoveDirection = moveDirection; AimDirection = aimDirection; Sprint = sprint;
        }
        public static PlayerInputCommand Move(ParticipantId s, uint seq, int tick, NetVector3 dir, bool sprint = false)
            => new PlayerInputCommand(s, seq, tick, CommandKind.Move, dir, new NetVector3(0, 0, 0), sprint);
        public static PlayerInputCommand Fire(ParticipantId s, uint seq, int tick, NetVector3 aim)
            => new PlayerInputCommand(s, seq, tick, CommandKind.Fire, new NetVector3(0, 0, 0), aim);
    }

    /// <summary>Authoritative per-participant state as decided by the server.</summary>
    public readonly struct ParticipantSnapshot
    {
        public readonly ParticipantId Id;
        public readonly ParticipantKind Kind; // bot label survives into snapshots (§3.2)
        public readonly NetVector3 Position;
        public readonly NetVector3 Facing;
        public readonly int Ammo;             // server-owned (§7.3); pistol = 6 (§10)
        public readonly bool Alive;
        public readonly bool Connected;
        public readonly uint LastProcessedSequence; // lets owner reconcile prediction (§7.1)
        public ParticipantSnapshot(ParticipantId id, ParticipantKind kind, NetVector3 position, NetVector3 facing,
            int ammo, bool alive, bool connected, uint lastProcessedSequence)
        {
            Id = id; Kind = kind; Position = position; Facing = facing; Ammo = ammo;
            Alive = alive; Connected = connected; LastProcessedSequence = lastProcessedSequence;
        }
    }

    /// <summary>Full authoritative snapshot at a server tick. Clients interpolate between these (§7.1).</summary>
    public readonly struct ServerSnapshot
    {
        public readonly int ServerTick;
        public readonly double ServerTimeSeconds;
        public readonly ParticipantSnapshot[] Participants;
        public readonly bool MatchEnded;
        public readonly ParticipantId Winner; // valid only when MatchEnded
        public ServerSnapshot(int serverTick, double serverTimeSeconds, ParticipantSnapshot[] participants,
            bool matchEnded = false, ParticipantId winner = default)
        {
            ServerTick = serverTick; ServerTimeSeconds = serverTimeSeconds;
            Participants = participants ?? new ParticipantSnapshot[0];
            MatchEnded = matchEnded; Winner = winner;
        }
    }

    public enum SessionEventKind
    {
        ParticipantJoined, ParticipantLeft, ParticipantDisconnected, ParticipantReconnected,
        BotFilled, BotRemoved, MatchStarted, MatchEnded, CommandRejected, HostLeft
    }

    /// <summary>Reliable discrete event (join/leave/bot-fill/rejection). Movement uses snapshots, not events.</summary>
    public readonly struct SessionEvent
    {
        public readonly SessionEventKind Kind;
        public readonly ParticipantId Participant;
        public readonly ParticipantKind ParticipantKind;
        public readonly string Detail; // e.g. rejection reason; never a secret/token
        public SessionEvent(SessionEventKind kind, ParticipantId participant, ParticipantKind participantKind, string detail = "")
        { Kind = kind; Participant = participant; ParticipantKind = participantKind; Detail = detail ?? ""; }
    }
}

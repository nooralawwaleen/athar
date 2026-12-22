// Session / matchmaking / private-room contracts (§3.2, §7, §17 P3–P4).
// Implementations later: LocalLoopbackSession (now, offline test), then ONE chosen
// adapter (NGO+UGS or Photon Fusion — see report). Gameplay depends only on these.
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace CrowAgents.Network
{
    /// <summary>
    /// One match session from a client's point of view. Also usable server-side:
    /// the authoritative implementation validates every command before applying it.
    /// </summary>
    public interface INetworkSession : IDisposable
    {
        SessionState State { get; }
        MatchConfig Config { get; }
        ParticipantId LocalParticipant { get; }
        IReadOnlyList<ParticipantInfo> Roster { get; }
        ReconnectToken ReconnectToken { get; }

        event Action<ServerSnapshot> SnapshotReceived;
        event Action<SessionEvent> EventReceived;
        event Action<SessionState> StateChanged;

        /// <summary>Send one input command. Returns false if rejected locally (not in match / replay seq).</summary>
        bool SendCommand(PlayerInputCommand command);
        Task DisconnectAsync(DisconnectReason reason = DisconnectReason.LeftVoluntarily);
        /// <summary>§7.2: rejoin within the window; server re-syncs full snapshot on success.</summary>
        Task<bool> ReconnectAsync(CancellationToken cancellationToken = default);
    }

    public readonly struct MatchmakingRequest
    {
        public readonly string DisplayName;
        public readonly string Region;      // §3.2 region/connection first, skill when data exists
        public readonly int SkillRating;    // 0 = unknown; widen search gradually (§3.2)
        public readonly MatchConfig Config;
        public MatchmakingRequest(string displayName, string region, int skillRating, MatchConfig config)
        { DisplayName = displayName ?? "Crow"; Region = region ?? ""; SkillRating = skillRating; Config = config; }
    }

    public readonly struct MatchmakingResult
    {
        public readonly bool Success;
        public readonly INetworkSession Session;
        public readonly string FailureReason;
        public MatchmakingResult(bool success, INetworkSession session, string failureReason = "")
        { Success = success; Session = session; FailureReason = failureReason ?? ""; }
    }

    /// <summary>Quick Match (§3.2/§17 P4). Implementations must not fake humans with bots silently.</summary>
    public interface IMatchmaking
    {
        Task<MatchmakingResult> FindMatchAsync(MatchmakingRequest request, CancellationToken cancellationToken = default);
        Task CancelSearchAsync();
    }

    public readonly struct PrivateRoomInfo
    {
        public readonly string InviteCode; // short human code, e.g. "CROW-7K2P"
        public readonly MatchConfig Config;
        public readonly int HumanCount;
        public readonly int BotCount;      // shown in lobby details (§3.2)
        public PrivateRoomInfo(string inviteCode, MatchConfig config, int humanCount, int botCount)
        { InviteCode = inviteCode ?? ""; Config = config; HumanCount = humanCount; BotCount = botCount; }
    }

    /// <summary>Private Rooms with invite codes (§3.2/§17 P4). Host leaving must not silently kill
    /// a public match: prefer dedicated/hosted server or proven host migration (§7.2).</summary>
    public interface IPrivateRoom
    {
        Task<MatchmakingResult> CreateRoomAsync(string hostDisplayName, MatchConfig config,
            CancellationToken cancellationToken = default);
        Task<MatchmakingResult> JoinRoomAsync(string inviteCode, string displayName,
            CancellationToken cancellationToken = default);
        bool TryGetRoomInfo(string inviteCode, out PrivateRoomInfo info);
    }
}

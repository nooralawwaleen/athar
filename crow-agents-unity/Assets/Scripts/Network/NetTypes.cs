// Crow Agents — Network skeleton (GDD 2.0 §3, §7, §8, §14, §17 P3/P4).
// Transport-agnostic, SDK-free, UnityEngine-free on purpose: the same types run
// in Offline loopback, a future NGO/Photon adapter, or a headless server build.
// Authority rule (§7.1): clients send INPUT commands only; the server owns state.
using System;

namespace CrowAgents.Network
{
    /// <summary>Stable participant identity inside one match (not an account id, §8).</summary>
    public readonly struct ParticipantId : IEquatable<ParticipantId>
    {
        public readonly int Value;
        public ParticipantId(int value) { Value = value; }
        public bool Equals(ParticipantId other) => Value == other.Value;
        public override bool Equals(object obj) => obj is ParticipantId o && Equals(o);
        public override int GetHashCode() => Value;
        public override string ToString() => "P" + Value;
        public static bool operator ==(ParticipantId a, ParticipantId b) => a.Value == b.Value;
        public static bool operator !=(ParticipantId a, ParticipantId b) => a.Value != b.Value;
    }

    /// <summary>Engine-free vector so snapshots/commands never depend on UnityEngine.Vector3.</summary>
    public readonly struct NetVector3
    {
        public readonly float X, Y, Z;
        public NetVector3(float x, float y, float z) { X = x; Y = y; Z = z; }
        public float Length => (float)Math.Sqrt(X * X + Y * Y + Z * Z);
        public float DistanceTo(NetVector3 o)
        {
            float dx = X - o.X, dy = Y - o.Y, dz = Z - o.Z;
            return (float)Math.Sqrt(dx * dx + dy * dy + dz * dz);
        }
        public NetVector3 Normalized
        {
            get { float l = Length; return l <= 0.0001f ? new NetVector3(0, 0, 0) : new NetVector3(X / l, Y / l, Z / l); }
        }
        public static NetVector3 operator +(NetVector3 a, NetVector3 b) => new NetVector3(a.X + b.X, a.Y + b.Y, a.Z + b.Z);
        public static NetVector3 operator *(NetVector3 a, float s) => new NetVector3(a.X * s, a.Y * s, a.Z * s);
        public override string ToString() => $"({X:0.00},{Y:0.00},{Z:0.00})";
    }

    /// <summary>
    /// §3.2 transparency: a bot must NEVER be presented as a human.
    /// Kind travels in every roster/snapshot so UI can label it in match details.
    /// </summary>
    public enum ParticipantKind { Human = 0, Bot = 1 }

    /// <summary>Playlists from §3.3. Ranked is later (§3.2) — declared, not enabled.</summary>
    public enum Playlist { SoloPracticeOffline = 0, OfflineChallenge = 1, OnlinePublic = 2, PrivateLobby = 3, RankedLater = 4 }

    public enum SessionState { Idle, Connecting, InLobby, InMatch, Reconnecting, Closed, Failed }

    public enum DisconnectReason { None, LeftVoluntarily, ConnectionLost, Kicked, MatchEnded, ServerError, ReconnectWindowExpired }

    /// <summary>One roster slot. DisplayLabel enforces bot labelling at the type level.</summary>
    public readonly struct ParticipantInfo
    {
        public readonly ParticipantId Id;
        public readonly string DisplayName;
        public readonly ParticipantKind Kind;
        public readonly bool IsConnected;
        public readonly bool IsHost; // private-room owner only; never implies authority in public matches (§7.2)
        public ParticipantInfo(ParticipantId id, string displayName, ParticipantKind kind, bool isConnected, bool isHost)
        { Id = id; DisplayName = displayName ?? ""; Kind = kind; IsConnected = isConnected; IsHost = isHost; }
        public bool IsBot => Kind == ParticipantKind.Bot;
        /// <summary>UI must use this (or an equivalent localized "[BOT]" tag), never the raw name alone for bots.</summary>
        public string DisplayLabel => IsBot ? "[BOT] " + DisplayName : DisplayName;
    }

    /// <summary>Match configuration shared by Offline and Online (§14 shared layer).</summary>
    public readonly struct MatchConfig
    {
        public readonly Playlist Playlist;
        public readonly string MapId;          // e.g. "sunny_rooftop" (§9)
        public readonly int Capacity;          // GDD target 8, not final until tested (§3.3)
        public readonly bool AllowBotFill;     // per-playlist (§3.2); false for Ranked
        public readonly int MinHumansToStart;
        public readonly double ReconnectWindowSeconds;
        public MatchConfig(Playlist playlist, string mapId, int capacity = 8, bool allowBotFill = true,
            int minHumansToStart = 2, double reconnectWindowSeconds = 60)
        {
            Playlist = playlist; MapId = mapId ?? "sunny_rooftop"; Capacity = Math.Max(2, capacity);
            AllowBotFill = allowBotFill; MinHumansToStart = Math.Max(1, minHumansToStart);
            ReconnectWindowSeconds = Math.Max(0, reconnectWindowSeconds);
        }
        public static MatchConfig OnlinePublicDefault => new MatchConfig(Playlist.OnlinePublic, "sunny_rooftop");
        public static MatchConfig PrivateDefault => new MatchConfig(Playlist.PrivateLobby, "sunny_rooftop", 8, true, 1);
    }

    /// <summary>Opaque reconnect credential issued by the server (§7.2). Never trust a client-chosen id.</summary>
    public readonly struct ReconnectToken
    {
        public readonly string Value;
        public ReconnectToken(string value) { Value = value ?? ""; }
        public bool IsValid => Value.Length > 0;
    }
}

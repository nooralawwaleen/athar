using System;
using System.Collections.Generic;

namespace CrowAgents
{
    /// <summary>
    /// NETWORK UI CONTRACT (GDD 2.0 §3.2/§7/§11, phase P3/P4).
    /// Presentation (lobby screen, HUD indicator) codes against this
    /// interface only; the networking agent supplies the real
    /// server-authoritative implementation later. Until then
    /// <see cref="StubNetworkLobby"/> keeps the UI honest: not connected,
    /// no fake matchmaking, and every bot seat clearly labelled BOT
    /// (GDD: bots must never appear as real players).
    /// </summary>
    public enum ConnectionState { Disconnected, Connecting, Connected, Reconnecting }

    public readonly struct LobbyPlayer
    {
        public readonly string Name;
        public readonly bool IsBot;      // UI must render the BOT label when true
        public readonly bool IsReady;
        public readonly int PingMs;      // -1 when unknown/bot
        public LobbyPlayer(string name, bool isBot, bool isReady, int pingMs)
        { Name = name; IsBot = isBot; IsReady = isReady; PingMs = pingMs; }
    }

    public interface INetworkLobby
    {
        ConnectionState State { get; }
        /// <summary>Private-room invite code, or null/empty when none.</summary>
        string InviteCode { get; }
        IReadOnlyList<LobbyPlayer> Players { get; }
        /// <summary>True for the in-process P3 loopback debug room. The UI
        /// must then label it local-debug / not connected online — a
        /// loopback room is never presented as a real online match.</summary>
        bool IsLocalDebug { get; }
        /// <summary>Localization key for the honest status note under the roster.</summary>
        string StatusNoteKey { get; }
        /// <summary>Language-neutral debug line (tick/humans/bots), or empty.</summary>
        string DebugInfo { get; }
        event Action Changed; // state/players/code changed -> UI refresh
        void QuickMatch();
        void CreatePrivateRoom();
        void JoinPrivateRoom(string inviteCode);
        void SetReady(bool ready);
        void Leave();
        /// <summary>Debug only: simulate the second client's connection drop (§7.2).</summary>
        void SimulateDrop();
        /// <summary>Debug only: reconnect the dropped client + snapshot re-sync (§7.2).</summary>
        void SimulateReconnect();
    }

    /// <summary>Placeholder until the real transport lands: reports
    /// Disconnected, shows the local player plus BOT-labelled filler seats
    /// so the lobby layout is testable, and never pretends to matchmake.</summary>
    public sealed class StubNetworkLobby : INetworkLobby
    {
        private readonly List<LobbyPlayer> _players = new List<LobbyPlayer>();
        private bool _ready;

        public ConnectionState State => ConnectionState.Disconnected;
        public string InviteCode => null;
        public IReadOnlyList<LobbyPlayer> Players => _players;
        public bool IsLocalDebug => false;
        public string StatusNoteKey => "notConnectedOnline";
        public string DebugInfo => string.Empty;
        public event Action Changed;

        public StubNetworkLobby()
        {
            Rebuild();
        }

        private void Rebuild()
        {
            _players.Clear();
            _players.Add(new LobbyPlayer(L.Get("you"), isBot: false, _ready, -1));
            for (int i = 1; i < 8; i++)
                _players.Add(new LobbyPlayer($"Agent {i}", isBot: true, isReady: true, -1));
        }

        public void QuickMatch() => Changed?.Invoke();        // no-op stub
        public void CreatePrivateRoom() => Changed?.Invoke(); // no-op stub
        public void JoinPrivateRoom(string inviteCode) => Changed?.Invoke();
        public void SetReady(bool ready) { _ready = ready; Rebuild(); Changed?.Invoke(); }
        public void Leave() { _ready = false; Rebuild(); Changed?.Invoke(); }
        public void SimulateDrop() => Changed?.Invoke();      // no transport to drop
        public void SimulateReconnect() => Changed?.Invoke(); // no transport to restore
    }
}

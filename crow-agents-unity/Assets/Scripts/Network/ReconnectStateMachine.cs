// Reconnect state machine (§7.2 network states, §16 online tests).
// Pure logic + injected clock: testable without sockets, reusable by any adapter.
// UI contract: short drop shows connection state, never freezes the game UI.
using System;

namespace CrowAgents.Network
{
    public enum ReconnectPhase { Connected, SuspectDrop, Reconnecting, Resyncing, Restored, Expired, Closed }

    public sealed class ReconnectStateMachine
    {
        private readonly double _windowSeconds;
        private readonly int _maxAttempts;
        private double _droppedAt = -1;
        private double _nextAttemptAt;

        public ReconnectPhase Phase { get; private set; } = ReconnectPhase.Connected;
        public int Attempts { get; private set; }
        public event Action<ReconnectPhase> PhaseChanged;

        public ReconnectStateMachine(double windowSeconds = 60, int maxAttempts = 8)
        {
            _windowSeconds = Math.Max(1, windowSeconds);
            _maxAttempts = Math.Max(1, maxAttempts);
        }

        private void Set(ReconnectPhase phase)
        {
            if (Phase == phase) return;
            Phase = phase;
            PhaseChanged?.Invoke(phase);
        }

        /// <summary>Transport reports loss. Starts the §7.2 window; slot is held server-side.</summary>
        public void OnConnectionLost(double nowSeconds)
        {
            if (Phase == ReconnectPhase.Closed || Phase == ReconnectPhase.Expired) return;
            if (_droppedAt < 0) _droppedAt = nowSeconds;
            Attempts = 0;
            _nextAttemptAt = nowSeconds; // first retry immediately, then backoff
            Set(ReconnectPhase.Reconnecting);
        }

        /// <summary>True when the caller should attempt a reconnect now (exponential backoff, capped).</summary>
        public bool ShouldAttemptNow(double nowSeconds)
        {
            if (Phase != ReconnectPhase.Reconnecting) return false;
            if (nowSeconds - _droppedAt > _windowSeconds || Attempts >= _maxAttempts)
            { Set(ReconnectPhase.Expired); return false; }
            if (nowSeconds < _nextAttemptAt) return false;
            Attempts++;
            double backoff = Math.Min(8.0, Math.Pow(2, Attempts - 1) * 0.5); // 0.5,1,2,4,8…
            _nextAttemptAt = nowSeconds + backoff;
            return true;
        }

        /// <summary>Transport re-established; caller must request a full snapshot before Restored.</summary>
        public void OnTransportRestored(double nowSeconds)
        {
            if (Phase != ReconnectPhase.Reconnecting) return;
            if (nowSeconds - _droppedAt > _windowSeconds) { Set(ReconnectPhase.Expired); return; }
            Set(ReconnectPhase.Resyncing);
        }

        public void OnSnapshotResynced()
        {
            if (Phase != ReconnectPhase.Resyncing) return;
            _droppedAt = -1; Attempts = 0;
            Set(ReconnectPhase.Restored);
            Set(ReconnectPhase.Connected);
        }

        public double RemainingWindowSeconds(double nowSeconds)
            => _droppedAt < 0 ? _windowSeconds : Math.Max(0, _windowSeconds - (nowSeconds - _droppedAt));

        public void Close() => Set(ReconnectPhase.Closed);
    }
}

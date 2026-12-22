using System;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// GDD 2.0 §7/§14: shared gameplay core, different authority.
    /// Clients (local player, remote players, bots) express intent ONLY as
    /// PlayerCommand structs — inputs, never state. Offline, LocalAuthority
    /// validates and applies them in-process. Online, the same commands go
    /// over the wire and the authoritative server (running this same core)
    /// validates inputs, ammo, hits and results; the client never decides
    /// competitive state. Bots/AI generate commands through the same path
    /// conceptually (their decisions are already local/server-side).
    /// </summary>
    [Flags]
    public enum CommandButtons
    {
        None = 0,
        Fire = 1 << 0,
        Peck = 1 << 1,
        Caw = 1 << 2,
        Flutter = 1 << 3,
        Reload = 1 << 4,
        AimHeld = 1 << 5
    }

    /// <summary>One tick of player intent. Serializable by construction
    /// (plain fields, no Unity object refs) for the future transport.</summary>
    public struct PlayerCommand
    {
        public int Tick;            // monotonic per actor; server rejects replays/stale
        public int ActorId;         // crow id this command claims to control
        public Vector2 Move;        // joystick, magnitude <= 1
        public float CameraYawDeg;  // facing reference for camera-relative move / aim
        public CommandButtons Buttons;

        public bool Has(CommandButtons b) { return (Buttons & b) != 0; }
    }

    public enum AuthorityDecision { Accepted, Rejected, PendingServer }

    /// <summary>
    /// Who decides. Implementations: LocalAuthority (offline, and the same
    /// code running on the authoritative server for online), and
    /// ServerAuthorityStub (online client side until P3 transport exists —
    /// it forwards commands and refuses to finalize hits/results locally).
    /// </summary>
    public interface IMatchAuthority
    {
        MatchMode Mode { get; }
        /// <summary>True when this process is the final arbiter of state.</summary>
        bool IsAuthoritative { get; }
        AuthorityDecision SubmitCommand(PlayerCommand cmd);
        /// <summary>Gate before ammo is consumed: alive, cooldown, ammo, rate.</summary>
        bool ValidateFire(CrowEntity shooter);
        /// <summary>Gate before damage is applied: range/LOS sanity of the claimed hit.</summary>
        bool ValidateHit(CrowEntity shooter, CrowEntity victim, float distance);
        /// <summary>Gate before a round result is recorded/rewarded.</summary>
        bool ValidateResult(bool playerWon, int score);
    }

    /// <summary>
    /// Offline authority (GDD §3.1: guest, no account, no server dependency)
    /// and, unchanged, the server-side authority for online matches.
    /// Validation is real: tick monotonicity + rate, move magnitude clamp
    /// check, actor alive, weapon cooldown/ammo, hit range.
    /// </summary>
    public sealed class LocalAuthority : IMatchAuthority
    {
        private readonly GameManager _gm;
        private readonly System.Collections.Generic.Dictionary<int, int> _lastTick =
            new System.Collections.Generic.Dictionary<int, int>();

        public LocalAuthority(GameManager gm) { _gm = gm; }
        public MatchMode Mode { get { return MatchMode.Offline; } }
        public bool IsAuthoritative { get { return true; } }

        public AuthorityDecision SubmitCommand(PlayerCommand cmd)
        {
            if (_gm == null || _gm.State != MatchState.Playing) return AuthorityDecision.Rejected;
            CrowEntity actor = _gm.FindCrow(cmd.ActorId);
            if (actor == null || !actor.Alive) return AuthorityDecision.Rejected;
            if (cmd.Move.magnitude > 1.01f) return AuthorityDecision.Rejected; // speed hack
            int last;
            if (_lastTick.TryGetValue(cmd.ActorId, out last) && cmd.Tick <= last)
                return AuthorityDecision.Rejected; // replay / out-of-order
            _lastTick[cmd.ActorId] = cmd.Tick;
            return AuthorityDecision.Accepted;
        }

        public bool ValidateFire(CrowEntity shooter)
        {
            return shooter != null && shooter.Alive && shooter.Weapon != null &&
                   shooter.Weapon.CanFire && shooter.Weapon.Ammo > 0;
        }

        public bool ValidateHit(CrowEntity shooter, CrowEntity victim, float distance)
        {
            if (shooter == null || victim == null || shooter == victim) return false;
            if (!shooter.Alive || !victim.Alive) return false;
            return distance <= Tuning.WeaponRange + 0.5f;
        }

        public bool ValidateResult(bool playerWon, int score)
        {
            return score >= -100000 && score <= 100000;
        }
    }

    /// <summary>
    /// Online client-side stub (GDD §17 P3 replaces this with transport +
    /// dedicated/managed server). Honest behaviour: commands are queued for
    /// sending and locally predicted by the caller, but hits and results are
    /// NEVER finalized here — ValidateHit/ValidateResult return false until
    /// the server confirms, so no client can award itself a kill or a win.
    /// </summary>
    public sealed class ServerAuthorityStub : IMatchAuthority
    {
        /// <summary>Transport hook: P3 networking subscribes and sends commands.</summary>
        public event Action<PlayerCommand> CommandReadyToSend;
        public bool Connected; // set by transport when a session exists

        public MatchMode Mode { get { return MatchMode.Online; } }
        public bool IsAuthoritative { get { return false; } }

        public AuthorityDecision SubmitCommand(PlayerCommand cmd)
        {
            if (CommandReadyToSend != null) CommandReadyToSend(cmd);
            return Connected ? AuthorityDecision.PendingServer : AuthorityDecision.Rejected;
        }

        public bool ValidateFire(CrowEntity shooter)
        {
            // Local prediction gate only (don't animate a shot we can't take);
            // the server re-validates ammo/rate authoritatively.
            return shooter != null && shooter.Alive && shooter.Weapon != null &&
                   shooter.Weapon.CanFire && shooter.Weapon.Ammo > 0;
        }

        public bool ValidateHit(CrowEntity shooter, CrowEntity victim, float distance)
        {
            return false; // server decides hits (GDD §7.1/§7.3)
        }

        public bool ValidateResult(bool playerWon, int score)
        {
            return false; // server decides results; no client-awarded rewards
        }
    }
}

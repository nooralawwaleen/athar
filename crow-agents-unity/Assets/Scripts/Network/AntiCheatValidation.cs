// Server-side anti-cheat validation hooks (§7.3, §10, §16).
// The server NEVER trusts client clock, ammo, hits, position or economy values.
// Default validator is deliberately conservative: reject the command, record a
// violation, do not auto-ban on a single anomaly (§7.3 gradual detection).
using System;

namespace CrowAgents.Network
{
    /// <summary>Tunable authoritative limits. Values are starting points to balance by test (§10).</summary>
    public readonly struct ValidationRules
    {
        public readonly float MaxMoveSpeed;        // units/sec, walk
        public readonly float MaxSprintSpeed;
        public readonly double MinFireIntervalSeconds;
        public readonly int MagazineSize;          // 6 (§10)
        public readonly float MaxFireRange;
        public readonly int MaxCommandsPerSecond;  // rate limit / anti-flood (§7.3)
        public ValidationRules(float maxMoveSpeed = 4f, float maxSprintSpeed = 6.5f,
            double minFireIntervalSeconds = 0.25, int magazineSize = 6,
            float maxFireRange = 60f, int maxCommandsPerSecond = 60)
        {
            MaxMoveSpeed = maxMoveSpeed; MaxSprintSpeed = maxSprintSpeed;
            MinFireIntervalSeconds = minFireIntervalSeconds; MagazineSize = magazineSize;
            MaxFireRange = maxFireRange; MaxCommandsPerSecond = maxCommandsPerSecond;
        }
        public static ValidationRules Default => new ValidationRules();
    }

    /// <summary>Authoritative state the validator checks against (server-owned copy).</summary>
    public struct AuthoritativeParticipantState
    {
        public ParticipantId Id;
        public ParticipantKind Kind;
        public NetVector3 Position;
        public NetVector3 Facing;
        public int Ammo;
        public bool Alive;
        public bool Connected;
        public uint LastSequence;
        public double LastFireAtSeconds;
        public double CommandWindowStartSeconds;
        public int CommandsInWindow;
        public int Violations;
    }

    public readonly struct ValidationResult
    {
        public readonly bool Accepted;
        public readonly string Reason; // "" when accepted; logged for report review (§7.3)
        public ValidationResult(bool accepted, string reason = "") { Accepted = accepted; Reason = reason ?? ""; }
        public static ValidationResult Ok => new ValidationResult(true);
        public static ValidationResult Reject(string reason) => new ValidationResult(false, reason);
    }

    /// <summary>Hook interface: swap in stricter checks (LOS, hit rewind) without touching transport.</summary>
    public interface ICommandValidator
    {
        ValidationResult Validate(ref AuthoritativeParticipantState state, in PlayerInputCommand command,
            double serverNowSeconds, in ValidationRules rules);
        /// <summary>Server-only hit check: range + facing cone. Full LOS/occlusion is the
        /// gameplay layer's job (§5 witnesses/LOS); this hook guarantees range/ammo/rate.</summary>
        ValidationResult ValidateShot(in AuthoritativeParticipantState shooter,
            in AuthoritativeParticipantState target, in ValidationRules rules);
    }

    public sealed class DefaultCommandValidator : ICommandValidator
    {
        public ValidationResult Validate(ref AuthoritativeParticipantState state, in PlayerInputCommand command,
            double serverNowSeconds, in ValidationRules rules)
        {
            if (command.Sender != state.Id) return Reject(ref state, "sender-mismatch");
            if (!state.Connected) return Reject(ref state, "not-connected");
            if (!state.Alive && command.Kind != CommandKind.Caw) return Reject(ref state, "not-alive");
            // Replay / out-of-order protection (§7.3 anti-replay).
            if (command.Sequence <= state.LastSequence) return Reject(ref state, "replayed-sequence");

            // Per-sender rate limit (fixed 1s window).
            if (serverNowSeconds - state.CommandWindowStartSeconds >= 1.0)
            { state.CommandWindowStartSeconds = serverNowSeconds; state.CommandsInWindow = 0; }
            if (++state.CommandsInWindow > rules.MaxCommandsPerSecond)
                return Reject(ref state, "rate-limit");

            switch (command.Kind)
            {
                case CommandKind.Move:
                    // Magnitude > 1 would be a speed hack if applied raw; server clamps in sim,
                    // but a grossly oversized vector is recorded as a violation signal.
                    if (command.MoveDirection.Length > 1.5f) return Reject(ref state, "move-vector-oversized");
                    break;
                case CommandKind.Fire:
                    if (state.Ammo <= 0) return Reject(ref state, "no-ammo");
                    if (serverNowSeconds - state.LastFireAtSeconds < rules.MinFireIntervalSeconds)
                        return Reject(ref state, "fire-rate");
                    if (command.AimDirection.Length < 0.001f) return Reject(ref state, "aim-zero");
                    break;
            }
            state.LastSequence = command.Sequence;
            return ValidationResult.Ok;
        }

        public ValidationResult ValidateShot(in AuthoritativeParticipantState shooter,
            in AuthoritativeParticipantState target, in ValidationRules rules)
        {
            if (!shooter.Alive) return ValidationResult.Reject("shooter-not-alive");
            if (!target.Alive) return ValidationResult.Reject("target-not-alive");
            if (shooter.Ammo <= 0) return ValidationResult.Reject("no-ammo");
            float distance = shooter.Position.DistanceTo(target.Position);
            if (distance > rules.MaxFireRange) return ValidationResult.Reject("out-of-range");
            // Facing cone (~35°): dot of normalized facing vs direction to target.
            NetVector3 toTarget = new NetVector3(
                target.Position.X - shooter.Position.X,
                target.Position.Y - shooter.Position.Y,
                target.Position.Z - shooter.Position.Z).Normalized;
            NetVector3 facing = shooter.Facing.Normalized;
            float dot = facing.X * toTarget.X + facing.Y * toTarget.Y + facing.Z * toTarget.Z;
            if (dot < 0.82f) return ValidationResult.Reject("outside-aim-cone");
            return ValidationResult.Ok;
        }

        /// <summary>Movement plausibility between snapshots: catches teleport/speed hacks
        /// even if a future transport ever relays client positions (it must not, §7.1).</summary>
        public static bool IsMovementPlausible(NetVector3 from, NetVector3 to, double dtSeconds,
            bool sprinting, in ValidationRules rules, float tolerance = 1.25f)
        {
            if (dtSeconds <= 0) return false;
            float maxSpeed = sprinting ? rules.MaxSprintSpeed : rules.MaxMoveSpeed;
            return from.DistanceTo(to) <= maxSpeed * (float)dtSeconds * tolerance;
        }

        private static ValidationResult Reject(ref AuthoritativeParticipantState state, string reason)
        {
            state.Violations++;
            return ValidationResult.Reject(reason);
        }
    }
}

using System;
using UnityEngine;

namespace CrowAgents
{
    public enum CrowKind { Player, Agent, Civilian }

    /// <summary>Behaviour states shared by flock, camouflaged agents and tells.</summary>
    public enum CrowState
    {
        Wander, Idle, Peck, Flee, Glance,
        Stare, Tilt, Straight, Still,          // agent camouflage "tells"
        Investigate, Hunt, Dead
    }

    public enum MatchState { Menu, Playing, Paused, RoundOver }

    /// <summary>GDD 2.0 §3: both modes are core, sharing this gameplay core;
    /// only the IMatchAuthority (who validates/decides) differs.</summary>
    public enum MatchMode { Offline, Online }

    /// <summary>
    /// Gameplay tuning ported from the Swift prototype (GameEngine.swift),
    /// so balance survives the engine migration unchanged unless noted.
    /// </summary>
    public static class Tuning
    {
        public const int AgentCount = 7;
        public const int FlockCount = 36;
        public const int MenuFlockCount = 23;

        public const float PlayerMaxSpeed = 4.05f;
        public const float PlayerAimSpeed = 1.75f;
        public const float RunThreshold = 0.86f;      // joystick magnitude
        public const float JoystickDeadzone = 0.10f;
        public const float AgentWanderSpeed = 1.35f;
        public const float FlockWanderMin = 1.05f;
        public const float FlockWanderMax = 1.20f;
        public const float FleeSpeed = 3.3f;
        public const float HuntMoveSpeed = 2.1f;      // while target in sight
        public const float ChaseSpeed = 3.1f;         // to last-known position
        public const float StraightTellSpeed = 1.7f;

        public const int CylinderSize = 6;
        public const float ReloadSeconds = 1.6f;
        public const float ShootCooldown = 0.34f;
        public const float GunVisibleSeconds = 1.4f;
        public const float WeaponRange = 26f;
        public const float HipSpreadRadians = 0.07f;
        public const float BulletDamage = 34f;        // player 100hp = 3 hits; agents/flock 34hp = 1 hit

        public const float PlayerHealth = 100f;
        public const float CrowHealth = 34f;
        public const float HealthRegenDelay = 9f;
        public const float HealthRegenPerSecond = 2.5f;

        public const float PerceptionRange = 20f;     // suspicion gain range
        public const float HuntSightRange = 24f;
        public const float AgentFireRange = 21f;
        public const float VisionFovDegrees = 160f;   // audit fix: Swift had no vision cone
        public const float GunshotHearRange = 26f;
        public const float RoundSoftSeconds = 180f;  // GDD §4: 2-4 min target; sudden-death reveal
        public const float RoundHardSeconds = 240f;  // survive to here = win (GDD §1)

        public static float AgentAimSeconds(int round)
        {
            return Mathf.Max(0.55f, 0.85f - Mathf.Max(round - 1, 0) * 0.05f);
        }

        public static float SuspicionGainScale(int round)
        {
            return 1f + Mathf.Max(round - 1, 0) * 0.12f;
        }
    }

    // IMapBuilder is defined once in Presentation/IMapBuilder.cs (identical
    // contract); core codes against it via MapBuilderFactory.Create(mapId).

    /// <summary>Simple static event hub. Presentation/audio subscribe; core raises.</summary>
    public static class GameEvents
    {
        public static event Action<MatchState> StateChanged;
        public static event Action<string> MessageChanged;          // already-localized text
        public static event Action HudChanged;                      // score/ammo/health/agents-left
        public static event Action<CrowEntity, CrowEntity> CrowKilled;   // victim, killer (may be null)
        public static event Action<CrowEntity> ShotFired;           // shooter
        public static event Action<CrowEntity> PlayerDamaged;       // attacker (may be null)
        public static event Action PlayerExposed;
        public static event Action<bool> RoundEnded;               // won

        public static void RaiseStateChanged(MatchState s) { if (StateChanged != null) StateChanged(s); }
        public static void RaiseMessage(string m) { if (MessageChanged != null) MessageChanged(m); }
        public static void RaiseHudChanged() { if (HudChanged != null) HudChanged(); }
        public static void RaiseCrowKilled(CrowEntity v, CrowEntity k) { if (CrowKilled != null) CrowKilled(v, k); }
        public static void RaiseShotFired(CrowEntity s) { if (ShotFired != null) ShotFired(s); }
        public static void RaisePlayerDamaged(CrowEntity a) { if (PlayerDamaged != null) PlayerDamaged(a); }
        public static void RaisePlayerExposed() { if (PlayerExposed != null) PlayerExposed(); }
        public static void RaiseRoundEnded(bool won) { if (RoundEnded != null) RoundEnded(won); }
    }
}

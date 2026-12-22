using UnityEngine;

namespace CrowAgents
{
    public enum SuspiciousAct
    {
        Running, Aiming, GunVisible, Hopping, Staring, HeadTilt,
        StraightWalk, Freezing, Firing, Cawing, InnocentKill, Blending
    }

    /// <summary>One witnessed (or witnessable) behaviour. GDD §5: suspicion
    /// is computed from events each observer actually perceived — never a
    /// global number everyone magically knows.</summary>
    public struct WitnessedEvent
    {
        public CrowEntity Actor;
        public SuspiciousAct Act;
        public Vector3 Position;
        public float Duration;     // seconds the act lasted (continuous acts)
        public float NoiseRadius;  // 0 = silent; firing/cawing carry
    }

    /// <summary>
    /// Per-observer suspicion (GDD §5). Evidence strength per witness =
    /// base(act) × distance factor × duration factor × witness-count factor,
    /// gated by that witness's own LOS/FOV/range for sight and by occlusion-
    /// aware hearing for noise. Evidence lands in the observer's private
    /// memory (CrowAgent.AddSuspicion); agents act only on their own.
    /// The HUD meter is a player-facing risk summary = the most suspicious
    /// single observer of the player; it is not world truth and no AI reads it.
    /// </summary>
    public class SuspicionSystem : MonoBehaviour
    {
        private GameManager _gm;
        private float _continuousTimer;
        private bool _exposureAnnounced;

        /// <summary>HUD summary: highest per-observer suspicion of the player, 0..100.</summary>
        public float DisplayValue
        {
            get
            {
                if (_gm == null) return 0f;
                float max = 0f;
                for (int i = 0; i < _gm.Agents.Count; i++)
                    if (_gm.Agents[i].Entity.Alive)
                        max = Mathf.Max(max, _gm.Agents[i].SuspicionOfPlayer);
                return Mathf.Clamp(max, 0f, 100f);
            }
        }

        public bool Exposed { get { return DisplayValue >= 100f; } }

        public void Init(GameManager gm)
        {
            _gm = gm;
            _continuousTimer = 0f;
            _exposureAnnounced = false;
        }

        private static float BaseStrength(SuspiciousAct act)
        {
            switch (act)
            {
                case SuspiciousAct.Firing: return 42f;        // very high (GDD §5)
                case SuspiciousAct.InnocentKill: return 32f;
                case SuspiciousAct.Aiming: return 15f;        // per second witnessed
                case SuspiciousAct.Running: return 11f;
                case SuspiciousAct.Hopping: return 9f;
                case SuspiciousAct.Staring: return 7f;
                case SuspiciousAct.HeadTilt: return 6f;
                case SuspiciousAct.GunVisible: return 6f;
                case SuspiciousAct.StraightWalk: return 5f;
                case SuspiciousAct.Cawing: return 5f;
                case SuspiciousAct.Freezing: return 4f;
                case SuspiciousAct.Blending: return -7f;      // peck/waddle in flock calms witnesses
                default: return 0f;
            }
        }

        private static bool IsContinuous(SuspiciousAct act)
        {
            return act == SuspiciousAct.Running || act == SuspiciousAct.Aiming ||
                   act == SuspiciousAct.GunVisible || act == SuspiciousAct.Hopping ||
                   act == SuspiciousAct.Staring || act == SuspiciousAct.HeadTilt ||
                   act == SuspiciousAct.StraightWalk || act == SuspiciousAct.Freezing;
        }

        /// <summary>Report an act; each agent witness judges it privately.</summary>
        public void Report(WitnessedEvent ev)
        {
            if (_gm == null || ev.Actor == null) return;
            float baseStrength = BaseStrength(ev.Act);
            if (IsContinuous(ev.Act)) baseStrength *= Mathf.Max(ev.Duration, 0f);
            if (Mathf.Approximately(baseStrength, 0f)) return;
            float scale = baseStrength > 0f ? Tuning.SuspicionGainScale(_gm.Round) : 1f;

            // First pass: who can perceive it at all?
            int witnesses = 0;
            for (int i = 0; i < _gm.Agents.Count; i++)
            {
                CrowAgent a = _gm.Agents[i];
                if (!a.Entity.Alive || a.Entity == ev.Actor) continue;
                if (Perception.CanSee(a.Entity, ev.Actor, Tuning.PerceptionRange, Tuning.VisionFovDegrees) ||
                    (ev.NoiseRadius > 0f && Perception.HearLoudness(a.Entity, ev.Position, ev.NoiseRadius) > 0f))
                    witnesses++;
            }
            if (witnesses == 0) return;
            float witnessFactor = 1f + Mathf.Min(witnesses - 1, 6) * 0.05f;

            for (int i = 0; i < _gm.Agents.Count; i++)
            {
                CrowAgent observer = _gm.Agents[i];
                if (!observer.Entity.Alive || observer.Entity == ev.Actor) continue;
                float dist = CrowMotor.PlanarDistance(observer.Entity.Position, ev.Position);
                bool sees = Perception.CanSee(observer.Entity, ev.Actor,
                                              Tuning.PerceptionRange, Tuning.VisionFovDegrees);
                float strength;
                if (sees)
                {
                    float distanceFactor = Mathf.Clamp(1f - dist / Tuning.PerceptionRange, 0.15f, 1f);
                    strength = baseStrength * distanceFactor;
                }
                else if (ev.NoiseRadius > 0f)
                {
                    float loudness = Perception.HearLoudness(observer.Entity, ev.Position, ev.NoiseRadius);
                    if (loudness <= 0f) continue;
                    strength = baseStrength * loudness * 0.4f; // heard, not seen: weaker, vaguer
                }
                else continue;

                observer.AddSuspicion(ev.Actor, strength * witnessFactor * scale, ev.Position);
            }
            CheckExposure();
        }

        public void Report(CrowEntity actor, SuspiciousAct act, float noiseRadius)
        {
            Report(new WitnessedEvent
            {
                Actor = actor,
                Act = act,
                Position = actor != null ? actor.Position : Vector3.zero,
                Duration = 1f,
                NoiseRadius = noiseRadius
            });
        }

        private void CheckExposure()
        {
            // Exposure is per-observer too: an agent whose private suspicion
            // crossed its own threshold reveals itself in CrowAgent. This
            // event only tells presentation "someone is onto you".
            if (DisplayValue >= 100f && !_exposureAnnounced)
            {
                _exposureAnnounced = true;
                GameEvents.RaisePlayerExposed();
                _gm.ShowMessage(L.Get("msgFullyExposed"));
            }
            if (DisplayValue < 85f) _exposureAnnounced = false;
        }

        /// <summary>Continuous behaviours are sampled as short witnessed
        /// events 4×/s for player and agents alike (tells incriminate agents
        /// to each other exactly as running incriminates the player).</summary>
        public void Tick(float dt)
        {
            if (_gm == null || _gm.State != MatchState.Playing) return;
            _continuousTimer -= dt;
            if (_continuousTimer > 0f) return;
            float step = 0.25f;
            _continuousTimer = step;

            for (int i = 0; i < _gm.AllCrows.Count; i++)
            {
                CrowEntity e = _gm.AllCrows[i];
                if (!e.Alive || e.Kind == CrowKind.Civilian) continue;
                if (e.IsRunning) ReportContinuous(e, SuspiciousAct.Running, step);
                if (e.IsAiming) ReportContinuous(e, SuspiciousAct.Aiming, step);
                else if (e.GunVisible && !e.Revealed) ReportContinuous(e, SuspiciousAct.GunVisible, step);
                if (e.HopHeight > 0.05f) ReportContinuous(e, SuspiciousAct.Hopping, step);
                if (e.Kind == CrowKind.Agent && !e.Revealed)
                {
                    if (e.State == CrowState.Stare) ReportContinuous(e, SuspiciousAct.Staring, step);
                    else if (e.State == CrowState.Tilt) ReportContinuous(e, SuspiciousAct.HeadTilt, step);
                    else if (e.State == CrowState.Straight) ReportContinuous(e, SuspiciousAct.StraightWalk, step);
                    else if (e.State == CrowState.Still) ReportContinuous(e, SuspiciousAct.Freezing, step);
                }
            }
            CheckExposure();
        }

        private void ReportContinuous(CrowEntity actor, SuspiciousAct act, float duration)
        {
            Report(new WitnessedEvent
            {
                Actor = actor,
                Act = act,
                Position = actor.Position,
                Duration = duration,
                NoiseRadius = 0f
            });
        }
    }
}

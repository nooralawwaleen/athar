using System.Collections.Generic;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// AI agent. Camouflaged phase: wanders exactly like the flock, with
    /// occasional readable tells (stare / head-tilt / straight walk /
    /// freeze). It builds suspicion of the player — and of other agents —
    /// ONLY from behaviour it actually perceives (range + FOV + LOS, or
    /// hearing). Hunting phase: it may fire ONLY while it has real line
    /// of sight, is within fire range, and has aimed continuously for
    /// AgentAimSeconds; breaking LOS resets the aim, so cover works.
    ///
    /// Agent-vs-agent combat is fully simulated through this same path
    /// (observe tells/gun/hunting -&gt; suspect -&gt; hunt -&gt; aim -&gt; raycast
    /// shot). The Swift prototype's random timer kill with no distance or
    /// LOS check (audit §5.3, HIGH) does not exist here.
    /// </summary>
    /// <summary>GDD §6: seven behavioural archetypes, one per agent.</summary>
    public enum AgentArchetype
    {
        Hungry,     // pecks/searches food, returns to crumb spots
        Observer,   // repositions and scans, rarely stares mechanically
        Nervous,    // reacts strongly to noise/approach, flees early
        Professional,// blends best, cautious timing, accurate
        Explorer,   // roams between points of interest, varied routes
        Cautious,   // avoids noise/confrontation without cause
        Opportunist // strikes when others are distracted, no extra knowledge
    }

    public struct ArchetypeParams
    {
        public float ThresholdOffset;   // + = harder to provoke
        public float TellCooldownScale; // <1 = tells more often
        public float WanderSpeedScale;
        public float PeckBias;          // utility weight
        public float ExploreBias;
        public float FleeBias;
        public float AimSecondsScale;
        public float AccuracyOffset;
        public float SuspicionGainScale;

        public static ArchetypeParams For(AgentArchetype a)
        {
            switch (a)
            {
                case AgentArchetype.Hungry:      return new ArchetypeParams { ThresholdOffset=6,  TellCooldownScale=0.8f, WanderSpeedScale=0.95f, PeckBias=2.2f, ExploreBias=0.7f, FleeBias=1.0f, AimSecondsScale=1.1f, AccuracyOffset=-0.03f, SuspicionGainScale=0.9f };
                case AgentArchetype.Observer:    return new ArchetypeParams { ThresholdOffset=2,  TellCooldownScale=1.3f, WanderSpeedScale=1.05f, PeckBias=0.7f, ExploreBias=1.4f, FleeBias=0.9f, AimSecondsScale=1.0f, AccuracyOffset=0.02f,  SuspicionGainScale=1.15f };
                case AgentArchetype.Nervous:     return new ArchetypeParams { ThresholdOffset=-10,TellCooldownScale=0.6f, WanderSpeedScale=1.1f,  PeckBias=0.8f, ExploreBias=0.6f, FleeBias=1.8f, AimSecondsScale=1.2f, AccuracyOffset=-0.06f, SuspicionGainScale=1.25f };
                case AgentArchetype.Professional:return new ArchetypeParams { ThresholdOffset=12, TellCooldownScale=1.8f, WanderSpeedScale=1.0f,  PeckBias=1.3f, ExploreBias=0.9f, FleeBias=0.7f, AimSecondsScale=0.8f, AccuracyOffset=0.06f,  SuspicionGainScale=1.1f };
                case AgentArchetype.Explorer:    return new ArchetypeParams { ThresholdOffset=4,  TellCooldownScale=0.9f, WanderSpeedScale=1.15f, PeckBias=0.6f, ExploreBias=2.2f, FleeBias=1.0f, AimSecondsScale=1.05f,AccuracyOffset=-0.02f, SuspicionGainScale=0.95f };
                case AgentArchetype.Cautious:    return new ArchetypeParams { ThresholdOffset=10, TellCooldownScale=1.4f, WanderSpeedScale=0.9f,  PeckBias=1.0f, ExploreBias=0.5f, FleeBias=1.6f, AimSecondsScale=1.15f,AccuracyOffset=0.0f,   SuspicionGainScale=1.0f };
                default: /* Opportunist */       return new ArchetypeParams { ThresholdOffset=-4, TellCooldownScale=1.0f, WanderSpeedScale=1.05f, PeckBias=0.9f, ExploreBias=1.1f, FleeBias=0.8f, AimSecondsScale=0.9f, AccuracyOffset=0.03f,  SuspicionGainScale=1.05f };
            }
        }
    }

    public class CrowAgent : MonoBehaviour
    {
        public CrowEntity Entity { get; private set; }
        public float SuspicionOfPlayer;
        public float Threshold = 85f;
        public AgentArchetype Archetype { get; private set; }
        public ArchetypeParams Params { get; private set; }
        /// <summary>Why the last utility decision was taken (GDD §6: log AI decisions).</summary>
        public string LastDecisionReason { get; private set; }
        // Short-term memory of perceived events only (GDD §6): last place we
        // personally saw/heard something suspicious, and when.
        public Vector3 MemoryPosition { get; private set; }
        public float MemoryAt { get; private set; }

        private GameManager _gm;
        private System.Random _rng;
        private readonly WanderBrain _brain = new WanderBrain();
        private readonly Dictionary<int, float> _suspicionOfAgent = new Dictionary<int, float>();
        private CrowEntity _target;            // who we hunt (player or agent)
        private Vector3 _lastKnown;
        private bool _hasLastKnown;
        private float _aimTimer;
        private float _shootCooldown;
        private float _tellCooldown;
        private float _perceptionTimer;
        private float _stateTimer;
        private float _strafeDir = 1f;
        private Vector3 _fleeFrom;

        public void Init(GameManager gm, CrowEntity entity, System.Random rng, AgentArchetype archetype)
        {
            _gm = gm;
            Entity = entity;
            _rng = rng;
            Archetype = archetype;
            Params = ArchetypeParams.For(archetype);
            Threshold = WanderBrain.Rand(rng, 72f, 96f) + Params.ThresholdOffset
                        - Mathf.Max(gm.Round - 1, 0) * 3f;
            _tellCooldown = WanderBrain.Rand(rng, 4f, 12f) * Params.TellCooldownScale;
            _perceptionTimer = WanderBrain.Rand(rng, 0f, 0.15f); // stagger raycasts
            _strafeDir = rng.NextDouble() < 0.5 ? -1f : 1f;
            _brain.PauseEnded = ChooseUtilityAction;
            _brain.PickTarget(entity, gm, rng);
            _brain.StateTimer = WanderBrain.Rand(rng, 1f, 5f);
            entity.State = CrowState.Idle;
        }

        /// <summary>Private evidence intake from SuspicionSystem: only what
        /// THIS observer perceived, scaled by archetype temperament.</summary>
        public void AddSuspicion(CrowEntity actor, float amount, Vector3 atPosition)
        {
            if (!Entity.Alive || actor == null || actor == Entity) return;
            amount *= Params.SuspicionGainScale;
            MemoryPosition = atPosition;
            MemoryAt = Time.time;
            if (actor.Kind == CrowKind.Player)
            {
                SuspicionOfPlayer = Mathf.Max(0f, SuspicionOfPlayer + amount);
                if (amount > 0f) { _lastKnown = atPosition; _hasLastKnown = true; }
                if (!Entity.Revealed && SuspicionOfPlayer >= Threshold) Reveal(actor);
            }
            else if (actor.Kind == CrowKind.Agent)
            {
                float s;
                _suspicionOfAgent.TryGetValue(actor.Id, out s);
                s = Mathf.Max(0f, s + amount);
                _suspicionOfAgent[actor.Id] = s;
                if (!Entity.Revealed && s >= 90f) Reveal(actor);
            }
        }

        public float SuspicionOf(CrowEntity actor)
        {
            if (actor == null) return 0f;
            if (actor.Kind == CrowKind.Player) return SuspicionOfPlayer;
            float s;
            return _suspicionOfAgent.TryGetValue(actor.Id, out s) ? s : 0f;
        }

        /// <summary>
        /// Utility layer over the FSM (GDD §6): when a camouflaged agent
        /// finishes a pause, score peck/explore/observe/avoid by archetype
        /// and context, pick the best, and record why. No omniscience:
        /// context is only memory + local crowding + own suspicion.
        /// </summary>
        private void ChooseUtilityAction()
        {
            float crowd = _gm.CrowdCount(Entity.Position, 5f);
            float recentDanger = (Time.time - MemoryAt < 6f) ? 1f : 0f;
            float peck = Params.PeckBias * (0.6f + crowd * 0.12f) + (float)_rng.NextDouble() * 0.4f;
            float explore = Params.ExploreBias + (float)_rng.NextDouble() * 0.4f;
            float observe = (Archetype == AgentArchetype.Observer ? 1.6f : 0.7f)
                            + SuspicionOfPlayer / 120f + (float)_rng.NextDouble() * 0.3f;
            float avoid = Params.FleeBias * recentDanger * 1.8f;

            if (avoid > peck && avoid > explore && avoid > observe)
            {
                LastDecisionReason = Archetype + ": avoid remembered danger";
                _brain.Target = CrowMotor.Resolve(Entity,
                    Entity.Position + (Entity.Position - MemoryPosition).normalized * 8f,
                    _gm.PlayBounds);
                Entity.State = CrowState.Wander;
                _brain.StateTimer = WanderBrain.Rand(_rng, 4f, 7f);
            }
            else if (observe > peck && observe > explore)
            {
                LastDecisionReason = Archetype + ": observe surroundings";
                Entity.State = CrowState.Still;
                _stateTimer = WanderBrain.Rand(_rng, 1.2f, 2.2f);
            }
            else if (peck > explore)
            {
                LastDecisionReason = Archetype + ": peck crumbs";
                _brain.PickTarget(Entity, _gm, _rng); // crumb-biased
                _brain.StateTimer = WanderBrain.Rand(_rng, 6f, 12f);
            }
            else
            {
                LastDecisionReason = Archetype + ": explore";
                Bounds b = _gm.PlayBounds;
                _brain.Target = new Vector3(
                    WanderBrain.Rand(_rng, b.min.x + 2f, b.max.x - 2f), 0f,
                    WanderBrain.Rand(_rng, b.min.z + 2f, b.max.z - 2f));
                Entity.State = CrowState.Wander;
                _brain.StateTimer = WanderBrain.Rand(_rng, 8f, 14f);
            }
        }

        // ---------- external stimuli (all perception-gated by callers) ----------

        /// <summary>Heard a shot. If we can see the shooter, we know; else investigate the sound.</summary>
        public void OnGunshotHeard(CrowEntity shooter, Vector3 origin)
        {
            if (!Entity.Alive || shooter == Entity) return;
            bool seesShooter = Perception.CanSee(Entity, shooter, Tuning.PerceptionRange, Tuning.VisionFovDegrees);
            if (shooter.Kind == CrowKind.Player)
            {
                // Evidence amount is added per-observer by SuspicionSystem;
                // here we only react (flee / engage) to what we perceived.
                if (seesShooter) { _lastKnown = shooter.Position; _hasLastKnown = true; }
                if (!Entity.Revealed && SuspicionOfPlayer >= Threshold)
                    Reveal(shooter);
                else if (!Entity.Revealed && !seesShooter &&
                         CrowMotor.PlanarDistance(Entity.Position, origin) < 9f)
                    StartFlee(origin, 0.9f);
            }
            else if (shooter.Kind == CrowKind.Agent)
            {
                if (seesShooter)
                {
                    // Caught red-handed: that crow is an agent. Hunt it for real.
                    _suspicionOfAgent[shooter.Id] = 200f;
                    if (!Entity.Revealed) Reveal(shooter);
                    else if (_target == null || !_target.Alive) _target = shooter;
                }
                else if (!Entity.Revealed && CrowMotor.PlanarDistance(Entity.Position, origin) < 10f)
                {
                    StartFlee(origin, 0.8f);
                }
            }
            else if (!Entity.Revealed)
            {
                StartFlee(origin, 0.8f);
            }
        }

        /// <summary>Global exposure alarm: only hunters who can perceive the player engage directly.</summary>
        public void OnPlayerExposed()
        {
            if (!Entity.Alive || _gm.Player == null) return;
            if (Perception.CanSee(Entity, _gm.Player, Tuning.HuntSightRange, Tuning.VisionFovDegrees) ||
                Perception.HearLoudness(Entity, _gm.Player.Position, Tuning.GunshotHearRange) > 0.35f)
            {
                Reveal(_gm.Player);
            }
            else if (!Entity.Revealed)
            {
                // Alarm only: go look where the trouble was reported, then
                // acquire with our own eyes before any shot is possible.
                Entity.State = CrowState.Investigate;
                _lastKnown = _gm.Player.Position;
                _hasLastKnown = true;
                _stateTimer = 8f;
            }
        }

        public void StartFlee(Vector3 origin, float duration)
        {
            if (!Entity.Alive || Entity.Revealed) return;
            Entity.State = CrowState.Flee;
            _fleeFrom = origin;
            _stateTimer = duration;
            if (_rng.NextDouble() < 0.4) Entity.Hop(WanderBrain.Rand(_rng, 2.2f, 3.2f));
        }

        private void Reveal(CrowEntity target)
        {
            _target = target;
            _lastKnown = target.Position;
            _hasLastKnown = true;
            if (!Entity.Revealed)
            {
                Entity.Revealed = true;
                Entity.Weapon.ShowGun(9999f);
                if (target.Kind == CrowKind.Player)
                    _gm.ShowMessage(L.Get("msgAgentHunting"));
            }
            Entity.State = CrowState.Hunt;
        }

        // ---------- per-frame ----------

        private void Update()
        {
            if (_gm == null || !Entity.Alive || _gm.State != MatchState.Playing) return;
            float dt = Mathf.Min(Time.deltaTime, 0.05f);
            if (_shootCooldown > 0f) _shootCooldown -= dt;

            _perceptionTimer -= dt;
            if (_perceptionTimer <= 0f)
            {
                _perceptionTimer = 0.15f;
                Perceive(0.15f);
            }

            if (Entity.Revealed) { UpdateHunt(dt); return; }

            switch (Entity.State)
            {
                case CrowState.Flee:
                    _stateTimer -= dt;
                    Vector3 away = Entity.Position - _fleeFrom;
                    away.y = 0f;
                    if (away.sqrMagnitude < 0.01f) away = Entity.Forward;
                    _brain.MoveToward(Entity, _gm, Entity.Position + away.normalized * 6f,
                                      Tuning.FleeSpeed, dt);
                    if (_stateTimer <= 0f) ToIdle(1f, 2.5f);
                    return;
                case CrowState.Investigate:
                    _stateTimer -= dt;
                    if (_hasLastKnown &&
                        _brain.MoveToward(Entity, _gm, _lastKnown, 2.4f, dt))
                        ToIdle(1.5f, 3f);
                    else if (_stateTimer <= 0f) ToIdle(1f, 2.5f);
                    return;
                case CrowState.Stare:
                    _stateTimer -= dt;
                    Entity.Speed = 0f;
                    if (_gm.Player != null)
                    {
                        Vector3 to = _gm.Player.Position - Entity.Position;
                        to.y = 0f;
                        CrowMotor.FaceTowards(Entity, to, 6f, dt);
                    }
                    if (_stateTimer <= 0f) ToIdle(0.5f, 2f);
                    return;
                case CrowState.Tilt:
                case CrowState.Still:
                    _stateTimer -= dt;
                    Entity.Speed = 0f;
                    if (_stateTimer <= 0f) ToIdle(0.5f, 2f);
                    return;
                case CrowState.Straight:
                    _stateTimer -= dt;
                    if (_brain.MoveToward(Entity, _gm, _brain.Target, Tuning.StraightTellSpeed, dt) ||
                        _stateTimer <= 0f)
                        ToIdle(1.5f, 3f);
                    return;
                default:
                    MaybeTell(dt);
                    if (Entity.State == CrowState.Wander || Entity.State == CrowState.Idle)
                        _brain.Tick(Entity, _gm, _rng, Tuning.AgentWanderSpeed * Params.WanderSpeedScale, dt);
                    return;
            }
        }

        private void ToIdle(float min, float max)
        {
            Entity.State = CrowState.Idle;
            Entity.Speed = 0f;
            _brain.StateTimer = WanderBrain.Rand(_rng, min, max);
        }

        private void MaybeTell(float dt)
        {
            _tellCooldown -= dt;
            if (_tellCooldown > 0f) return;
            if (Entity.State != CrowState.Wander && Entity.State != CrowState.Idle) return;
            _tellCooldown = WanderBrain.Rand(_rng, 8f, 17f) * Params.TellCooldownScale;
            float playerDist = _gm.Player != null
                ? CrowMotor.PlanarDistance(Entity.Position, _gm.Player.Position) : 999f;
            double roll = _rng.NextDouble();
            if (roll < 0.30 && playerDist < 18f)
            {
                Entity.State = CrowState.Stare;
                _stateTimer = WanderBrain.Rand(_rng, 1.2f, 2.0f);
            }
            else if (roll < 0.55)
            {
                Entity.State = CrowState.Tilt;
                _stateTimer = WanderBrain.Rand(_rng, 1.6f, 2.4f);
            }
            else if (roll < 0.80)
            {
                Entity.State = CrowState.Straight;
                _stateTimer = WanderBrain.Rand(_rng, 3.5f, 5.5f);
                _brain.Target = CrowMotor.Resolve(Entity,
                    Entity.Position + Entity.Forward * 15f, _gm.PlayBounds);
            }
            else
            {
                Entity.State = CrowState.Still;
                _stateTimer = WanderBrain.Rand(_rng, 2.0f, 3.2f);
            }
        }

        // ---------- perception & suspicion ----------

        private void Perceive(float step)
        {
            // Evidence gain arrives via SuspicionSystem.Report (per-observer).
            // Here: decay private suspicion, refresh memory of a target we
            // can currently see, and cross thresholds into hunting.
            CrowEntity player = _gm.Player;
            if (player != null && player.Alive)
            {
                bool blending = (_gm.PlayerController != null && _gm.PlayerController.PeckTimer > 0f) ||
                                (player.Speed < 2f && _gm.CrowdCount(player.Position, 5f) >= 4);
                SuspicionOfPlayer = Mathf.Max(0f,
                    SuspicionOfPlayer - step * (blending ? 2.2f : 0.7f));
                if (!Entity.Revealed && SuspicionOfPlayer >= Threshold)
                {
                    Reveal(player);
                    return;
                }
            }
            // Decay suspicion of other agents; hunt only on strong evidence.
            var keys = new System.Collections.Generic.List<int>(_suspicionOfAgent.Keys);
            for (int i = 0; i < keys.Count; i++)
            {
                float v = Mathf.Max(0f, _suspicionOfAgent[keys[i]] - step * 0.7f);
                _suspicionOfAgent[keys[i]] = v;
            }
        }

        // ---------- hunting ----------

        private void UpdateHunt(float dt)
        {
            if (_target == null || !_target.Alive)
            {
                // Target down: if the player is still a threat, switch; else
                // stay revealed and patrol toward last-known (no re-hiding).
                if (_gm.Player != null && _gm.Player.Alive &&
                    SuspicionOfPlayer >= Threshold * 0.7f)
                {
                    _target = _gm.Player;
                }
                else
                {
                    Entity.Speed = 0f;
                    _aimTimer = 0f;
                    if (_hasLastKnown)
                        _brain.MoveToward(Entity, _gm, _lastKnown, Tuning.ChaseSpeed, dt);
                    return;
                }
            }

            float dist = CrowMotor.PlanarDistance(Entity.Position, _target.Position);
            bool los = Perception.CanSee(Entity, _target,
                                         Tuning.HuntSightRange, 360f); // hunting: tracking, cone-free
            if (los)
            {
                _lastKnown = _target.Position;
                _hasLastKnown = true;
            }

            Vector3 faceTarget = los ? _target.Position : _lastKnown;
            Vector3 toFace = faceTarget - Entity.Position;
            toFace.y = 0f;
            CrowMotor.FaceTowards(Entity, toFace, 7f, dt);

            Vector3 move = Vector3.zero;
            if (los)
            {
                if (dist > 9f) move += Entity.Forward;
                else if (dist < 5f) move -= Entity.Forward * 0.7f;
                Vector3 side = new Vector3(Entity.Forward.z, 0f, -Entity.Forward.x);
                move += side * (_strafeDir * 0.45f);
                if (_rng.NextDouble() < dt * 0.25) _strafeDir *= -1f;
            }
            else if (_hasLastKnown &&
                     CrowMotor.PlanarDistance(Entity.Position, _lastKnown) > 1.2f)
            {
                move = (_lastKnown - Entity.Position);
                move.y = 0f;
                move.Normalize();
            }

            if (move.sqrMagnitude > 0.0025f)
            {
                float speed = los ? Tuning.HuntMoveSpeed : Tuning.ChaseSpeed;
                Entity.Speed = speed;
                Vector3 dir = move.normalized +
                              CrowMotor.Separation(Entity, _gm.AllCrows, 0.9f) * 0.5f;
                dir.y = 0f;
                CrowMotor.Move(Entity, dir.normalized * speed, dt, _gm.PlayBounds);
            }
            else Entity.Speed = 0f;

            // Fire discipline: real LOS + in range + continuous aim time.
            // Losing sight decays the aim fast — cover genuinely saves you.
            if (los && dist < Tuning.AgentFireRange && _shootCooldown <= 0f &&
                Entity.Weapon.Ammo > 0)
            {
                _aimTimer += dt;
                if (_aimTimer >= Tuning.AgentAimSeconds(_gm.Round) * Params.AimSecondsScale)
                {
                    _aimTimer = 0f;
                    _shootCooldown = WanderBrain.Rand(_rng, 1.7f, 2.6f) -
                                     Mathf.Max(_gm.Round - 1, 0) * 0.08f;
                    ShootAtTarget(dist);
                }
            }
            else
            {
                _aimTimer = Mathf.Max(0f, _aimTimer - dt * 2.5f);
                if (Entity.Weapon.Ammo <= 0) Entity.Weapon.StartReload();
            }
        }

        private void ShootAtTarget(float dist)
        {
            // Swift accuracy model, expressed as aim error; the raycast then
            // decides what is actually hit (target, flock, prop, ground).
            float accuracy = 0.8f - dist * 0.024f - _target.Speed * 0.055f +
                             Mathf.Max(_gm.Round - 1, 0) * 0.035f;
            if (_target.HopHeight > 0.05f) accuracy -= 0.16f;
            if (_target.IsAiming) accuracy += 0.06f;
            accuracy = Mathf.Clamp(accuracy + Params.AccuracyOffset, 0.10f, 0.86f);

            Vector3 aimPoint = _target.ChestPosition;
            if (_rng.NextDouble() >= accuracy)
            {
                aimPoint += new Vector3(WanderBrain.Rand(_rng, -1.6f, 1.6f),
                                        WanderBrain.Rand(_rng, -0.5f, 0.5f),
                                        WanderBrain.Rand(_rng, -1.6f, 1.6f));
            }
            else
            {
                aimPoint += new Vector3(WanderBrain.Rand(_rng, -0.15f, 0.15f), 0f,
                                        WanderBrain.Rand(_rng, -0.15f, 0.15f));
            }
            Vector3 origin = Entity.ChestPosition;
            Entity.Weapon.TryFire(origin, (aimPoint - origin).normalized);
        }
    }
}

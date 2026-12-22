using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Shared civilian-style wandering used by the flock AND by camouflaged
    /// agents, so agents move with exactly the flock's rhythm (the whole
    /// game). Crumb-biased targets, peck/idle pauses, occasional hop.
    /// Speed is rolled once per leg (audit §5.6: Swift re-rolled per frame).
    /// </summary>
    public class WanderBrain
    {
        public Vector3 Target;
        public float StateTimer;
        public float LegSpeed;
        private float _peckCooldown;
        private Vector3 _lastPos;
        private float _stuckTimer;
        private float _avoidTimer;
        private float _avoidSide = 1f;
        /// <summary>Optional utility hook (agents): replaces default re-target.</summary>
        public System.Action PauseEnded;

        public void PickTarget(CrowEntity e, GameManager gm, System.Random rng)
        {
            Vector3[] crumbs = gm.CrumbSpots;
            Bounds b = gm.PlayBounds;
            if (crumbs != null && crumbs.Length > 0 && rng.NextDouble() < 0.75)
            {
                Vector3 c = crumbs[rng.Next(crumbs.Length)];
                Target = new Vector3(
                    Mathf.Clamp(c.x + Rand(rng, -2.4f, 2.4f), b.min.x + 1f, b.max.x - 1f), 0f,
                    Mathf.Clamp(c.z + Rand(rng, -2.4f, 2.4f), b.min.z + 1f, b.max.z - 1f));
            }
            else
            {
                Target = new Vector3(Rand(rng, b.min.x + 2f, b.max.x - 2f), 0f,
                                     Rand(rng, b.min.z + 2f, b.max.z - 2f));
            }
            e.State = CrowState.Wander;
        }

        public static float Rand(System.Random rng, float min, float max)
        {
            return min + (float)rng.NextDouble() * (max - min);
        }

        /// <summary>Move toward Target with separation; true when arrived.</summary>
        public bool MoveToward(CrowEntity e, GameManager gm, Vector3 target, float speed, float dt)
        {
            Vector3 to = target - e.Position;
            to.y = 0f;
            if (to.magnitude < 0.45f) { e.Speed = 0f; return true; }
            Vector3 dir = to.normalized;
            // Simple navigation: if progress stalls against a prop, detour
            // sideways for a second instead of scraping forever (GDD §6).
            _stuckTimer += dt;
            if (_stuckTimer > 0.6f)
            {
                if (CrowMotor.PlanarDistance(e.Position, _lastPos) < 0.05f && _avoidTimer <= 0f)
                {
                    _avoidTimer = 1.0f;
                    _avoidSide = -_avoidSide;
                }
                _lastPos = e.Position;
                _stuckTimer = 0f;
            }
            if (_avoidTimer > 0f)
            {
                _avoidTimer -= dt;
                dir += new Vector3(dir.z, 0f, -dir.x) * _avoidSide * 1.2f;
            }
            dir += CrowMotor.Separation(e, gm.AllCrows, 0.9f) * 0.7f;
            dir.y = 0f;
            dir.Normalize();
            CrowMotor.FaceTowards(e, dir, 6f, dt);
            e.Speed = speed;
            CrowMotor.Move(e, e.Forward * speed, dt, gm.PlayBounds);
            return false;
        }

        /// <summary>One wander/idle/peck tick. speed = this crow's walk speed.</summary>
        public void Tick(CrowEntity e, GameManager gm, System.Random rng, float speed, float dt)
        {
            if (_peckCooldown > 0f) _peckCooldown -= dt;
            StateTimer -= dt;

            if (e.State == CrowState.Wander)
            {
                if (MoveToward(e, gm, Target, speed, dt) || StateTimer <= 0f)
                {
                    e.State = CrowState.Idle;
                    StateTimer = Rand(rng, 2.2f, 5.5f);
                    e.Speed = 0f;
                }
                else if (rng.NextDouble() < dt * 0.05 && e.HopHeight <= 0.01f)
                {
                    e.Hop(Rand(rng, 1.8f, 2.6f));
                }
            }
            else // Idle / Peck pause: peck crumbs, glance around (visual handles glances)
            {
                e.Speed = 0f;
                e.State = CrowState.Idle;
                if (_peckCooldown <= 0f && rng.NextDouble() < dt * 0.9)
                {
                    e.Visual.PlayPeck();
                    _peckCooldown = Rand(rng, 0.7f, 1.8f);
                }
                if (StateTimer <= 0f)
                {
                    LegSpeed = speed;
                    PickTarget(e, gm, rng);
                    StateTimer = Rand(rng, 6f, 12f);
                }
            }
        }
    }

    /// <summary>Civilian crow: peck/wander camouflage baseline, flees danger.</summary>
    public class FlockCrow : MonoBehaviour
    {
        public CrowEntity Entity { get; private set; }
        private GameManager _gm;
        private System.Random _rng;
        private readonly WanderBrain _brain = new WanderBrain();
        private float _walkSpeed;
        private Vector3 _fleeFrom;
        private Vector3 _glanceTarget;
        private float _stateTimer;

        public void Init(GameManager gm, CrowEntity entity, System.Random rng)
        {
            _gm = gm;
            Entity = entity;
            _rng = rng;
            _walkSpeed = WanderBrain.Rand(rng, Tuning.FlockWanderMin, Tuning.FlockWanderMax);
            _brain.PickTarget(entity, gm, rng);
            _brain.StateTimer = WanderBrain.Rand(rng, 1f, 5f);
            entity.State = CrowState.Idle;
        }

        public void FleeFrom(Vector3 origin, float duration)
        {
            if (!Entity.Alive) return;
            Entity.State = CrowState.Flee;
            _fleeFrom = origin;
            _stateTimer = duration;
            if (_rng.NextDouble() < 0.4) Entity.Hop(WanderBrain.Rand(_rng, 2.2f, 3.2f));
            Entity.Visual.PlayFlap(duration);
        }

        public void GlanceAt(Vector3 target)
        {
            if (!Entity.Alive || Entity.State == CrowState.Flee) return;
            Entity.State = CrowState.Glance;
            _glanceTarget = target;
            _stateTimer = WanderBrain.Rand(_rng, 0.6f, 1.2f);
        }

        private void Update()
        {
            if (_gm == null || !Entity.Alive) return;
            if (_gm.State != MatchState.Playing && _gm.State != MatchState.Menu) return;
            float dt = Mathf.Min(Time.deltaTime, 0.05f);

            if (Entity.State == CrowState.Flee)
            {
                _stateTimer -= dt;
                Vector3 away = Entity.Position - _fleeFrom;
                away.y = 0f;
                if (away.sqrMagnitude < 0.01f) away = Entity.Forward;
                Vector3 target = Entity.Position + away.normalized * 6f;
                _brain.MoveToward(Entity, _gm, target, Tuning.FleeSpeed, dt);
                Entity.Visual.PlayFlap(0.2f);
                if (_stateTimer <= 0f)
                {
                    Entity.State = CrowState.Idle;
                    _brain.StateTimer = WanderBrain.Rand(_rng, 1f, 2.5f);
                }
                return;
            }

            if (Entity.State == CrowState.Glance)
            {
                _stateTimer -= dt;
                Entity.Speed = 0f;
                Vector3 to = _glanceTarget - Entity.Position;
                to.y = 0f;
                CrowMotor.FaceTowards(Entity, to, 6f, dt);
                if (_stateTimer <= 0f)
                {
                    Entity.State = CrowState.Idle;
                    _brain.StateTimer = WanderBrain.Rand(_rng, 1f, 3f);
                }
                return;
            }

            _brain.Tick(Entity, _gm, _rng, _walkSpeed, dt);
        }
    }
}

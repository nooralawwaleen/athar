using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// One crow in the simulation (player, agent or civilian). Owns health,
    /// hop physics and death; behaviour lives in PlayerController /
    /// CrowAgent / FlockCrow, looks in CrowVisual. Every crow — player
    /// included — is built identically by CrowFactory (audit fix: the Swift
    /// player always wore sunglasses+moustache, marking them out).
    /// </summary>
    public class CrowEntity : MonoBehaviour
    {
        public int Id;
        public CrowKind Kind;
        public CrowState State = CrowState.Wander;
        public bool Alive = true;
        public bool Revealed;              // agents only: gun out, hunting
        public float Health;
        public float MaxHealth;
        public float Speed;                // current planar speed, for animation/perception
        public bool IsRunning;
        public bool IsAiming;
        public float HopHeight;
        public float LastDamagedAt = -100f;

        public CrowVisual Visual { get; private set; }
        public Weapon Weapon { get; private set; }
        public Collider BodyCollider { get; private set; }

        private float _hopVelocity;
        private float _deathTimer;

        public Vector3 Position { get { return transform.position; } }
        public Vector3 EyePosition { get { return transform.position + Vector3.up * (0.8f + HopHeight); } }
        public Vector3 ChestPosition { get { return transform.position + Vector3.up * (0.6f + HopHeight); } }
        public Vector3 Forward
        {
            get
            {
                Vector3 f = transform.forward;
                f.y = 0f;
                return f.sqrMagnitude > 0.0001f ? f.normalized : Vector3.forward;
            }
        }
        public bool GunVisible { get { return Weapon != null && Weapon.GunVisible; } }

        public void Init(int id, CrowKind kind, CrowVisual visual, Weapon weapon)
        {
            Id = id;
            Kind = kind;
            Visual = visual;
            Weapon = weapon;
            MaxHealth = kind == CrowKind.Player ? Tuning.PlayerHealth : Tuning.CrowHealth;
            Health = MaxHealth;
            BodyCollider = GetComponent<Collider>();
        }

        public void Hop(float velocity)
        {
            if (HopHeight <= 0.01f && Alive)
            {
                _hopVelocity = velocity;
                if (Visual != null) Visual.PlayFlap(0.55f);
            }
        }

        /// <summary>Returns true if this damage killed the crow.</summary>
        public bool TakeDamage(float amount, CrowEntity attacker)
        {
            if (!Alive) return false;
            Health -= amount;
            LastDamagedAt = Time.time;
            if (Kind == CrowKind.Player) GameEvents.RaisePlayerDamaged(attacker);
            if (Health > 0f) return false;
            Die(attacker);
            return true;
        }

        public void Die(CrowEntity killer)
        {
            if (!Alive) return;
            Alive = false;
            Health = 0f;
            State = CrowState.Dead;
            Speed = 0f;
            IsRunning = false;
            IsAiming = false;
            _deathTimer = 0f;
            if (Weapon != null) Weapon.SetGunVisible(false);
            if (BodyCollider != null) BodyCollider.enabled = false; // shots pass over the body
            CrowFactory.SpawnFeatherBurst(ChestPosition);
            if (GameManager.Instance != null) GameManager.Instance.OnCrowKilled(this, killer);
            GameEvents.RaiseCrowKilled(this, killer);
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            if (!Alive)
            {
                _deathTimer += dt;
                if (Visual != null) Visual.TickDeath(_deathTimer);
                return;
            }

            // Hop / flutter ballistics (Swift: gravity 9.8, flap while airborne).
            if (HopHeight > 0f || _hopVelocity > 0f)
            {
                HopHeight += _hopVelocity * dt;
                _hopVelocity -= 9.8f * dt;
                if (HopHeight <= 0f) { HopHeight = 0f; _hopVelocity = 0f; }
            }

            // Slow player regen once safe (Swift: after 9 s, +2.5/s).
            if (Kind == CrowKind.Player && Health > 0f && Health < MaxHealth &&
                Time.time - LastDamagedAt > Tuning.HealthRegenDelay)
            {
                Health = Mathf.Min(MaxHealth, Health + Tuning.HealthRegenPerSecond * dt);
            }

            if (Visual != null) Visual.Tick(dt, this);
        }
    }
}

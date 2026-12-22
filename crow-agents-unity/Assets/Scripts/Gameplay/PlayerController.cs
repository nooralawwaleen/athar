using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Player crow: floating-joystick input (via HudInput contract) merged
    /// with keyboard/mouse fallback, camera-relative analog movement with
    /// the Swift tuning (deadzone, pow-1.35 curve, run at rim, accel
    /// smoothing), and the camouflage/combat actions: peck, caw, flutter,
    /// aim, fire, reload.
    /// </summary>
    public class PlayerController : MonoBehaviour
    {
        public float PeckTimer { get; private set; }

        private GameManager _gm;
        private CrowEntity _e;
        private Vector3 _velocity;
        private float _peckCooldown;
        private float _cawCooldown;
        private int _tick;
        private bool _pendingFire, _pendingPeck, _pendingCaw, _pendingFlutter, _pendingReload;
        /// <summary>Last command sent to the authority (online: same struct goes over the wire).</summary>
        public PlayerCommand LastCommand { get; private set; }

        public void Init(GameManager gm, CrowEntity entity)
        {
            _gm = gm;
            _e = entity;
            HudInput.FirePressed += OnFire;
            HudInput.PeckPressed += OnPeck;
            HudInput.CawPressed += OnCaw;
            HudInput.FlutterPressed += OnFlutter;
            HudInput.ReloadPressed += OnReload;
        }

        private void OnFire() { _pendingFire = true; }
        private void OnPeck() { _pendingPeck = true; }
        private void OnCaw() { _pendingCaw = true; }
        private void OnFlutter() { _pendingFlutter = true; }
        private void OnReload() { _pendingReload = true; }

        private void OnDestroy()
        {
            HudInput.FirePressed -= OnFire;
            HudInput.PeckPressed -= OnPeck;
            HudInput.CawPressed -= OnCaw;
            HudInput.FlutterPressed -= OnFlutter;
            HudInput.ReloadPressed -= OnReload;
        }

        private void Update()
        {
            if (_gm == null || _e == null || _gm.State != MatchState.Playing || !_e.Alive) return;
            float dt = Mathf.Min(Time.deltaTime, 0.05f);

            if (_peckCooldown > 0f) _peckCooldown -= dt;
            if (_cawCooldown > 0f) _cawCooldown -= dt;
            if (PeckTimer > 0f) PeckTimer -= dt;

            // --- Merge HUD + keyboard/mouse fallback ---
            Vector2 move = HudInput.MoveVector;
            Vector2 keys = Vector2.zero;
            if (Input.GetKey(KeyCode.W)) keys.y += 1f;
            if (Input.GetKey(KeyCode.S)) keys.y -= 1f;
            if (Input.GetKey(KeyCode.D)) keys.x += 1f;
            if (Input.GetKey(KeyCode.A)) keys.x -= 1f;
            if (keys.sqrMagnitude > 0.01f) move = Vector2.ClampMagnitude(keys, 1f);

            bool aimHeld = HudInput.AimHeld || Input.GetMouseButton(1) ||
                           Input.GetKey(KeyCode.LeftShift);
            bool fire = _pendingFire || Input.GetMouseButtonDown(0);
            bool peck = _pendingPeck || Input.GetKeyDown(KeyCode.E);
            bool caw = _pendingCaw || Input.GetKeyDown(KeyCode.Q);
            bool flutter = _pendingFlutter || Input.GetKeyDown(KeyCode.Space);
            bool reload = _pendingReload || Input.GetKeyDown(KeyCode.R);
            _pendingFire = _pendingPeck = _pendingCaw = _pendingFlutter = _pendingReload = false;

            // Intent as a command struct through the authority (GDD §7):
            // offline it validates+applies here; online the identical
            // struct is sent to the server, which decides. Inputs, not state.
            CommandButtons buttons = CommandButtons.None;
            if (fire) buttons |= CommandButtons.Fire;
            if (peck) buttons |= CommandButtons.Peck;
            if (caw) buttons |= CommandButtons.Caw;
            if (flutter) buttons |= CommandButtons.Flutter;
            if (reload) buttons |= CommandButtons.Reload;
            if (aimHeld) buttons |= CommandButtons.AimHeld;
            LastCommand = new PlayerCommand
            {
                Tick = ++_tick,
                ActorId = _e.Id,
                Move = Vector2.ClampMagnitude(move, 1f),
                CameraYawDeg = _gm.CameraRig != null ? _gm.CameraRig.YawDeg : 0f,
                Buttons = buttons
            };
            if (_gm.Authority != null &&
                _gm.Authority.SubmitCommand(LastCommand) == AuthorityDecision.Rejected)
                return; // invalid/replayed command: authority says no

            _e.IsAiming = aimHeld;
            if (aimHeld) _e.Weapon.ShowGun(0.6f);

            // --- Camera-relative analog movement ---
            float mag = move.magnitude;
            _e.IsRunning = mag > Tuning.RunThreshold && !aimHeld;
            Vector3 desiredVel = Vector3.zero;
            if (mag > Tuning.JoystickDeadzone)
            {
                Vector3 forward = _gm.CameraRig != null ? _gm.CameraRig.PlanarForward : Vector3.forward;
                Vector3 right = new Vector3(forward.z, 0f, -forward.x);
                Vector3 dir = (forward * move.y + right * move.x).normalized;
                float analog = Mathf.Pow(Mathf.Min(mag, 1f), 1.35f);
                float maxSpeed = aimHeld ? Tuning.PlayerAimSpeed : Tuning.PlayerMaxSpeed;
                desiredVel = dir * (maxSpeed * analog);
                if (!aimHeld)
                {
                    float turnRate = _e.Speed > 3f ? 7.5f : 11f;
                    CrowMotor.FaceTowards(_e, dir, turnRate, dt);
                }
            }
            float accel = desiredVel.magnitude > _velocity.magnitude ? 14f : 18f;
            _velocity = Vector3.Lerp(_velocity, desiredVel, 1f - Mathf.Exp(-accel * dt));
            _e.Speed = _velocity.magnitude;
            if (_e.Speed > 0.02f)
                CrowMotor.Move(_e, _velocity, dt, _gm.PlayBounds);

            if (aimHeld && _gm.CameraRig != null)
                CrowMotor.FaceYaw(_e, _gm.CameraRig.YawDeg, 13f, dt);

            // --- Actions ---
            if (peck) Peck();
            if (caw) Caw();
            if (flutter) Flutter();
            if (reload) _e.Weapon.StartReload();
            if (fire) Fire(aimHeld);
        }

        private void Peck()
        {
            if (_peckCooldown > 0f) return;
            _peckCooldown = 0.55f;
            PeckTimer = 0.55f;
            _e.Visual.PlayPeck();
            if (_gm.NearCrumb(_e.Position, 2.2f))
            {
                // Blending calms only agents who witnessed the peck (GDD §5).
                _gm.Suspicion.Report(_e, SuspiciousAct.Blending, 0f);
                _gm.AddScore(5);
                _gm.ShowMessage(L.Get("msgPeck"));
            }
        }

        private void Caw()
        {
            if (_cawCooldown > 0f) return;
            _cawCooldown = 1.2f;
            _e.Visual.PlayCaw();
            // Noise event: only agents who hear/see it get warier.
            _gm.Suspicion.Report(_e, SuspiciousAct.Cawing, 9f);
            for (int i = 0; i < _gm.Flock.Count; i++)
            {
                FlockCrow f = _gm.Flock[i];
                if (f.Entity.Alive && CrowMotor.PlanarDistance(f.Entity.Position, _e.Position) < 6f &&
                    Random.value < 0.5f)
                    f.GlanceAt(_e.Position);
            }
        }

        private void Flutter()
        {
            if (_e.HopHeight > 0.01f) return;
            _e.Hop(3.4f); // witnessed hopping is reported by SuspicionSystem.Tick
        }

        private void Fire(bool aiming)
        {
            if (!_e.Weapon.CanFire) return;
            bool hadAmmo = _e.Weapon.Ammo > 0;
            CrowEntity hit;
            if (aiming && _gm.CameraRig != null)
            {
                Ray ray = _gm.CameraRig.AimRay;
                // Start the ray at the crow so cover between camera and crow
                // can't eat the shot, but keep the crosshair direction.
                Vector3 origin = _e.ChestPosition;
                Vector3 targetPoint = ray.origin + ray.direction * Tuning.WeaponRange;
                hit = _e.Weapon.TryFire(origin, (targetPoint - origin).normalized);
            }
            else
            {
                float spread = Random.Range(-Tuning.HipSpreadRadians, Tuning.HipSpreadRadians);
                Vector3 dir = Quaternion.Euler(0f, spread * Mathf.Rad2Deg, 0f) * _e.Forward;
                hit = _e.Weapon.TryFire(_e.ChestPosition, dir);
            }
            if (!hadAmmo) return; // empty click + auto-reload, no suspicion spike
            // Firing evidence is reported per-witness in GameManager.OnShotFired.
            if (hit == null) _gm.ShowMessage(L.Get("msgMiss"));
        }
    }
}

using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// 6-shot revolver, shared by player and agents (agents now have real
    /// ammo/reload too — audit §5.8). Hitscan via Physics raycast against
    /// crow body colliders and map props: one hit model for everyone,
    /// replacing the Swift split between screen hit-test, analytic spheres
    /// and probability rolls. Accuracy is expressed as aim error, then the
    /// ray decides — cover, flock and props genuinely intercept shots.
    /// </summary>
    public class Weapon : MonoBehaviour
    {
        public int Ammo { get; private set; }
        public bool Reloading { get { return _reloadTimer > 0f; } }
        public bool GunVisible { get; private set; }

        private CrowEntity _owner;
        private CrowVisual _visual;
        private float _reloadTimer;
        private float _cooldown;
        private float _gunVisibleTimer;
        private static readonly RaycastHit[] Hits = new RaycastHit[32];
        private static Material _tracerMat;
        private static Material _flashMat;

        public void Init(CrowEntity owner, CrowVisual visual)
        {
            _owner = owner;
            _visual = visual;
            Ammo = Tuning.CylinderSize;
        }

        public void SetGunVisible(bool visible)
        {
            GunVisible = visible;
            if (_visual != null) _visual.SetGunVisible(visible);
        }

        /// <summary>Keep the gun out for a while (aiming, just fired, reloading, revealed).</summary>
        public void ShowGun(float seconds)
        {
            _gunVisibleTimer = Mathf.Max(_gunVisibleTimer, seconds);
            SetGunVisible(true);
        }

        public bool StartReload()
        {
            if (_reloadTimer > 0f || Ammo >= Tuning.CylinderSize || !_owner.Alive) return false;
            _reloadTimer = Tuning.ReloadSeconds;
            ShowGun(Tuning.ReloadSeconds);
            if (_owner.Kind == CrowKind.Player) GameEvents.RaiseHudChanged();
            return true;
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            if (_cooldown > 0f) _cooldown -= dt;
            if (_reloadTimer > 0f)
            {
                _reloadTimer -= dt;
                if (_reloadTimer <= 0f)
                {
                    Ammo = Tuning.CylinderSize;
                    if (_owner.Kind == CrowKind.Player) GameEvents.RaiseHudChanged();
                }
            }
            if (_gunVisibleTimer > 0f)
            {
                _gunVisibleTimer -= dt;
                if (_gunVisibleTimer <= 0f && !_owner.Revealed && !_owner.IsAiming)
                    SetGunVisible(false);
            }
        }

        public bool CanFire { get { return _owner.Alive && _cooldown <= 0f && _reloadTimer <= 0f; } }

        /// <summary>
        /// Fire along a direction. Returns the crow hit (or null).
        /// Caller supplies origin/direction: player aim uses the camera
        /// centre ray, hip-fire the facing + spread, agents an aim point
        /// with error. Empty cylinder auto-reloads and returns null.
        /// </summary>
        public CrowEntity TryFire(Vector3 origin, Vector3 direction)
        {
            if (!CanFire) return null;
            // Authority validates ammo/rate before anything is consumed
            // (offline: LocalAuthority; online: server re-validates, GDD §7.3).
            if (GameManager.Instance != null && GameManager.Instance.Authority != null &&
                !GameManager.Instance.Authority.ValidateFire(_owner))
                return null;
            if (Ammo <= 0)
            {
                StartReload();
                return null;
            }
            Ammo--;
            _cooldown = Tuning.ShootCooldown;
            ShowGun(Tuning.GunVisibleSeconds);
            direction = direction.normalized;

            Vector3 muzzle = _visual != null && _visual.Muzzle != null
                ? _visual.Muzzle.position : origin;
            SpawnMuzzleFlash(muzzle);

            CrowEntity hitCrow = null;
            Vector3 endPoint = origin + direction * Tuning.WeaponRange;
            int n = Physics.RaycastNonAlloc(origin, direction, Hits, Tuning.WeaponRange);
            float bestDist = float.MaxValue;
            for (int i = 0; i < n; i++)
            {
                RaycastHit hit = Hits[i];
                if (hit.collider == null || hit.collider.isTrigger) continue;
                CrowEntity owner = hit.collider.GetComponentInParent<CrowEntity>();
                if (owner == _owner) continue;
                if (!owner && hit.collider.bounds.max.y < 0.2f && hit.distance > 1f)
                {
                    // Ground plane far ahead still stops the tracer visually;
                    // keep it as a candidate like any prop.
                }
                if (hit.distance < bestDist)
                {
                    bestDist = hit.distance;
                    endPoint = hit.point;
                    hitCrow = owner != null && owner.Alive ? owner : null;
                }
            }

            SpawnTracer(muzzle, endPoint);
            GameEvents.RaiseShotFired(_owner);
            if (GameManager.Instance != null)
                GameManager.Instance.OnShotFired(_owner, hitCrow, endPoint);
            if (hitCrow != null &&
                (GameManager.Instance == null || GameManager.Instance.Authority == null ||
                 GameManager.Instance.Authority.ValidateHit(_owner, hitCrow, bestDist)))
                hitCrow.TakeDamage(Tuning.BulletDamage, _owner);
            if (Ammo == 0) StartReload();
            if (_owner.Kind == CrowKind.Player) GameEvents.RaiseHudChanged();
            return hitCrow;
        }

        private static void EnsureFxMaterials()
        {
            if (_tracerMat != null) return;
            _tracerMat = CrowFactory.MakeMaterial(new Color(1f, 0.85f, 0.4f), 0.1f, null);
            if (_tracerMat.HasProperty("_EmissionColor"))
            {
                _tracerMat.EnableKeyword("_EMISSION");
                _tracerMat.SetColor("_EmissionColor", new Color(1f, 0.7f, 0.25f) * 2f);
            }
            _flashMat = CrowFactory.MakeMaterial(new Color(1f, 0.8f, 0.35f), 0.1f, null);
            if (_flashMat.HasProperty("_EmissionColor"))
            {
                _flashMat.EnableKeyword("_EMISSION");
                _flashMat.SetColor("_EmissionColor", new Color(1f, 0.65f, 0.2f) * 3f);
            }
        }

        private static void SpawnTracer(Vector3 from, Vector3 to)
        {
            if (Vector3.Distance(from, to) < 0.3f) return;
            EnsureFxMaterials();
            GameObject go = new GameObject("Tracer");
            LineRenderer line = go.AddComponent<LineRenderer>();
            line.sharedMaterial = _tracerMat;
            line.positionCount = 2;
            line.SetPosition(0, from);
            line.SetPosition(1, to);
            line.startWidth = 0.028f;
            line.endWidth = 0.012f;
            line.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            Object.Destroy(go, 0.08f);
        }

        private static void SpawnMuzzleFlash(Vector3 pos)
        {
            EnsureFxMaterials();
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = "MuzzleFlash";
            Object.Destroy(go.GetComponent<Collider>());
            go.transform.position = pos;
            go.transform.localScale = Vector3.one * 0.22f;
            MeshRenderer r = go.GetComponent<MeshRenderer>();
            r.sharedMaterial = _flashMat;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            Light light = go.AddComponent<Light>();
            light.type = LightType.Point;
            light.color = new Color(1f, 0.75f, 0.4f);
            light.intensity = 6f;
            light.range = 5f;
            Object.Destroy(go, 0.05f);
        }
    }
}

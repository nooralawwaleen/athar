using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Procedural crow, built once from shared meshes/materials and reused
    /// for player, agents and flock — identical silhouette, size and tint
    /// range for everyone, so camouflage is honest (audit §5.4). No
    /// disguise parts exist at all. ~30 renderers/crow (Swift: ~75 nodes,
    /// unique geometry/material per crow); shared assets let Unity batch.
    /// Feather texture: Resources/Textures/tex-feathers if the presentation
    /// layer ships it, flat-colour fallback otherwise.
    /// </summary>
    public static class CrowFactory
    {
        private static Material _featherA, _featherB, _featherC, _dark, _beak, _eye, _metal, _grip;
        private static Mesh _sphere, _box, _cylinder, _capsule;
        private static bool _ready;

        public static Material MakeMaterial(Color color, float smoothness, Texture2D tex)
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null) shader = Shader.Find("Standard");
            Material m = new Material(shader);
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", color);
            if (m.HasProperty("_Color")) m.SetColor("_Color", color);
            if (tex != null)
            {
                if (m.HasProperty("_BaseMap")) m.SetTexture("_BaseMap", tex);
                if (m.HasProperty("_MainTex")) m.SetTexture("_MainTex", tex);
            }
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smoothness);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", smoothness);
            return m;
        }

        private static void EnsureAssets()
        {
            if (_ready) return;
            _ready = true;
            Texture2D feathers = Resources.Load<Texture2D>("Textures/tex-feathers");
            // Subtle blue-black iridescence variants; every crow draws from the same set.
            _featherA = MakeMaterial(new Color(0.055f, 0.06f, 0.09f), 0.55f, feathers);
            _featherB = MakeMaterial(new Color(0.075f, 0.065f, 0.10f), 0.5f, feathers);
            _featherC = MakeMaterial(new Color(0.045f, 0.07f, 0.085f), 0.6f, feathers);
            _dark = MakeMaterial(new Color(0.03f, 0.03f, 0.04f), 0.35f, null);
            _beak = MakeMaterial(new Color(0.09f, 0.09f, 0.10f), 0.45f, null);
            _eye = MakeMaterial(new Color(0.01f, 0.01f, 0.01f), 0.9f, null);
            _metal = MakeMaterial(new Color(0.45f, 0.47f, 0.52f), 0.85f, null);
            _grip = MakeMaterial(new Color(0.32f, 0.19f, 0.10f), 0.4f, null);

            _sphere = PrimitiveMesh(PrimitiveType.Sphere);
            _box = PrimitiveMesh(PrimitiveType.Cube);
            _cylinder = PrimitiveMesh(PrimitiveType.Cylinder);
            _capsule = PrimitiveMesh(PrimitiveType.Capsule);
        }

        private static Mesh PrimitiveMesh(PrimitiveType type)
        {
            GameObject tmp = GameObject.CreatePrimitive(type);
            Mesh mesh = tmp.GetComponent<MeshFilter>().sharedMesh;
            Object.Destroy(tmp);
            return mesh;
        }

        private static Transform Part(Transform parent, string name, Mesh mesh, Material mat,
                                      Vector3 pos, Vector3 scale, Vector3 euler)
        {
            GameObject go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            go.transform.localRotation = Quaternion.Euler(euler);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            MeshRenderer r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = mat;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
            return go.transform;
        }

        private static Transform Pivot(Transform parent, string name, Vector3 pos)
        {
            GameObject go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            return go.transform;
        }

        /// <summary>Create a complete crow (entity + visual + weapon + body collider).</summary>
        public static CrowEntity CreateCrow(int id, CrowKind kind, Vector3 position, float yawDeg, float tintSeed)
        {
            EnsureAssets();
            Material feather = tintSeed < 0.34f ? _featherA : (tintSeed < 0.67f ? _featherB : _featherC);

            GameObject root = new GameObject("Crow_" + kind + "_" + id);
            root.transform.position = position;
            root.transform.rotation = Quaternion.Euler(0f, yawDeg, 0f);
            SphereCollider body = root.AddComponent<SphereCollider>();
            body.center = new Vector3(0f, 0.55f, 0f);
            body.radius = 0.45f;

            Transform visualRoot = Pivot(root.transform, "Visual", Vector3.zero);
            Transform bodyPivot = Pivot(visualRoot, "Body", new Vector3(0f, 0.52f, 0f));

            // Torso / breast / saddle — one tapered mass, head forward (+Z).
            Part(bodyPivot, "Torso", _sphere, feather, new Vector3(0f, 0f, -0.02f),
                 new Vector3(0.52f, 0.5f, 0.78f), new Vector3(-8f, 0f, 0f));
            Part(bodyPivot, "Breast", _sphere, feather, new Vector3(0f, -0.06f, 0.24f),
                 new Vector3(0.44f, 0.46f, 0.44f), Vector3.zero);
            Part(bodyPivot, "Saddle", _sphere, _dark, new Vector3(0f, 0.14f, -0.14f),
                 new Vector3(0.46f, 0.3f, 0.6f), new Vector3(-10f, 0f, 0f));

            // Head: skull, crown, throat, two-part beak, eyes with glint scale.
            Transform head = Pivot(bodyPivot, "Head", new Vector3(0f, 0.34f, 0.38f));
            Part(head, "Skull", _sphere, feather, Vector3.zero, new Vector3(0.34f, 0.34f, 0.38f), Vector3.zero);
            Part(head, "Crown", _sphere, _dark, new Vector3(0f, 0.09f, -0.03f),
                 new Vector3(0.3f, 0.22f, 0.32f), Vector3.zero);
            Part(head, "Throat", _sphere, feather, new Vector3(0f, -0.13f, 0.08f),
                 new Vector3(0.26f, 0.26f, 0.3f), Vector3.zero);
            Part(head, "BeakUpper", _capsule, _beak, new Vector3(0f, 0.01f, 0.30f),
                 new Vector3(0.11f, 0.20f, 0.11f), new Vector3(96f, 0f, 0f));
            Part(head, "BeakLower", _capsule, _beak, new Vector3(0f, -0.05f, 0.26f),
                 new Vector3(0.09f, 0.16f, 0.09f), new Vector3(92f, 0f, 0f));
            Part(head, "EyeL", _sphere, _eye, new Vector3(-0.135f, 0.05f, 0.13f),
                 new Vector3(0.07f, 0.07f, 0.07f), Vector3.zero);
            Part(head, "EyeR", _sphere, _eye, new Vector3(0.135f, 0.05f, 0.13f),
                 new Vector3(0.07f, 0.07f, 0.07f), Vector3.zero);

            // Wings: shoulder pivot, folded coverts + 3 layered primaries each.
            Transform wingL = BuildWing(bodyPivot, feather, -1f);
            Transform wingR = BuildWing(bodyPivot, feather, 1f);

            // Tail: 5 fanned feathers.
            Transform tail = Pivot(bodyPivot, "Tail", new Vector3(0f, 0.05f, -0.38f));
            for (int i = -2; i <= 2; i++)
            {
                Part(tail, "TailFeather" + i, _box, _dark,
                     new Vector3(i * 0.055f, 0f, -0.20f),
                     new Vector3(0.085f, 0.025f, 0.44f),
                     new Vector3(6f, i * 7f, 0f));
            }

            // Legs + feet.
            Transform legL = BuildLeg(visualRoot, -1f);
            Transform legR = BuildLeg(visualRoot, 1f);

            // Revolver under the right wing; hidden until drawn.
            Transform gun = BuildRevolver(wingR);
            Transform muzzle = Pivot(gun, "Muzzle", new Vector3(0f, 0.02f, 0.34f));
            gun.gameObject.SetActive(false);

            CrowVisual visual = root.AddComponent<CrowVisual>();
            visual.Bind(visualRoot, bodyPivot, head, wingL, wingR, tail, legL, legR, gun, muzzle, id);
            Weapon weapon = root.AddComponent<Weapon>();
            CrowEntity entity = root.AddComponent<CrowEntity>();
            weapon.Init(entity, visual);
            entity.Init(id, kind, visual, weapon);
            return entity;
        }

        private static Transform BuildWing(Transform bodyPivot, Material feather, float side)
        {
            Transform wing = Pivot(bodyPivot, side < 0 ? "WingL" : "WingR",
                                   new Vector3(side * 0.22f, 0.10f, 0.10f));
            Part(wing, "Coverts", _sphere, feather, new Vector3(side * 0.06f, -0.02f, -0.14f),
                 new Vector3(0.16f, 0.34f, 0.62f), new Vector3(-6f, 0f, side * 10f));
            for (int i = 0; i < 3; i++)
            {
                Part(wing, "Primary" + i, _box, _dark,
                     new Vector3(side * (0.05f + i * 0.035f), -0.10f - i * 0.03f, -0.42f - i * 0.05f),
                     new Vector3(0.09f, 0.02f, 0.42f - i * 0.04f),
                     new Vector3(4f, side * (4f + i * 5f), side * 6f));
            }
            return wing;
        }

        private static Transform BuildLeg(Transform visualRoot, float side)
        {
            Transform leg = Pivot(visualRoot, side < 0 ? "LegL" : "LegR",
                                  new Vector3(side * 0.11f, 0.34f, 0.02f));
            Part(leg, "Shin", _cylinder, _beak, new Vector3(0f, -0.15f, 0f),
                 new Vector3(0.045f, 0.16f, 0.045f), Vector3.zero);
            Part(leg, "Foot", _box, _beak, new Vector3(0f, -0.325f, 0.07f),
                 new Vector3(0.13f, 0.025f, 0.24f), Vector3.zero);
            return leg;
        }

        private static Transform BuildRevolver(Transform wingR)
        {
            Transform gun = Pivot(wingR, "Revolver", new Vector3(0.16f, -0.18f, 0.30f));
            Part(gun, "Barrel", _cylinder, _metal, new Vector3(0f, 0.02f, 0.16f),
                 new Vector3(0.045f, 0.17f, 0.045f), new Vector3(90f, 0f, 0f));
            Part(gun, "Cylinder", _cylinder, _metal, new Vector3(0f, 0f, 0.0f),
                 new Vector3(0.085f, 0.055f, 0.085f), new Vector3(90f, 0f, 0f));
            Part(gun, "Frame", _box, _metal, new Vector3(0f, -0.01f, -0.07f),
                 new Vector3(0.05f, 0.09f, 0.12f), Vector3.zero);
            Part(gun, "Grip", _box, _grip, new Vector3(0f, -0.11f, -0.11f),
                 new Vector3(0.05f, 0.16f, 0.07f), new Vector3(18f, 0f, 0f));
            return gun;
        }

        /// <summary>Feather burst on death — no blood, slapstick (per SPEC).</summary>
        public static void SpawnFeatherBurst(Vector3 pos)
        {
            EnsureAssets();
            GameObject go = new GameObject("FeatherBurst");
            go.transform.position = pos;
            ParticleSystem ps = go.AddComponent<ParticleSystem>();
            ParticleSystem.MainModule main = ps.main;
            main.duration = 0.6f;
            main.loop = false;
            main.startLifetime = 0.9f;
            main.startSpeed = 2.2f;
            main.startSize = 0.09f;
            main.startColor = new Color(0.06f, 0.06f, 0.09f, 1f);
            main.gravityModifier = 0.55f;
            main.maxParticles = 42;
            ParticleSystem.EmissionModule emission = ps.emission;
            emission.rateOverTime = 0f;
            emission.SetBursts(new[] { new ParticleSystem.Burst(0f, 42) });
            ParticleSystem.ShapeModule shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Sphere;
            shape.radius = 0.25f;
            ParticleSystemRenderer renderer = go.GetComponent<ParticleSystemRenderer>();
            renderer.material = MakeMaterial(new Color(0.06f, 0.06f, 0.09f), 0.2f, null);
            ps.Play();
            Object.Destroy(go, 1.6f);
        }
    }

    /// <summary>
    /// Procedural animation (ported from Swift GameEngine.animate): walk
    /// bob + head thrust, leg swing, idle glances, peck, head-tilt tell,
    /// flap, tail flick, death splay. Frame-rate independent decays.
    /// </summary>
    public class CrowVisual : MonoBehaviour
    {
        private Transform _visualRoot, _body, _head, _wingL, _wingR, _tail, _legL, _legR, _gun;
        public Transform Muzzle { get; private set; }
        private int _seed;
        private float _phase;
        private float _peckTimer;
        private float _cawTimer;
        private float _flapTimer;
        private float _time;

        public void Bind(Transform visualRoot, Transform body, Transform head,
                         Transform wingL, Transform wingR, Transform tail,
                         Transform legL, Transform legR, Transform gun, Transform muzzle, int seed)
        {
            _visualRoot = visualRoot; _body = body; _head = head;
            _wingL = wingL; _wingR = wingR; _tail = tail;
            _legL = legL; _legR = legR; _gun = gun; Muzzle = muzzle;
            _seed = seed;
            _phase = seed * 1.37f;
        }

        public void SetGunVisible(bool visible)
        {
            if (_gun != null && _gun.gameObject.activeSelf != visible)
                _gun.gameObject.SetActive(visible);
        }

        public void PlayPeck() { _peckTimer = 0.45f; }
        public void PlayCaw() { _cawTimer = 0.4f; }
        public void PlayFlap(float seconds) { _flapTimer = Mathf.Max(_flapTimer, seconds); }

        public void Tick(float dt, CrowEntity e)
        {
            _time += dt;
            bool walking = e.Speed > 0.15f;
            if (walking) _phase += dt * (2.2f + e.Speed * 2.6f);
            float bob = walking ? Mathf.Abs(Mathf.Sin(_phase * 2f)) * 0.04f : 0f;

            _visualRoot.localPosition = new Vector3(0f, e.HopHeight + bob, 0f);
            _visualRoot.localRotation = Quaternion.Euler(
                e.HopHeight > 0.05f ? -11f : (walking ? 2.6f : 0f),
                0f,
                walking ? Mathf.Sin(_phase * 2f) * 4f : 0f);

            float breathe = Mathf.Sin(_time * 2.1f + _seed * 1.3f) * 0.008f;
            _body.localPosition = new Vector3(0f, 0.52f + breathe + bob * 0.5f, 0f);

            // Legs: opposite-phase swing, tucked airborne, settle idle.
            float legLx, legRx;
            if (e.HopHeight > 0.04f) { legLx = 31f; legRx = 23f; }
            else if (walking)
            {
                float swing = Mathf.Min(e.Speed / 2.2f, 1f) * 35f;
                legLx = Mathf.Sin(_phase * 2f) * swing;
                legRx = Mathf.Sin(_phase * 2f + Mathf.PI) * swing;
            }
            else { legLx = 0f; legRx = 0f; }
            float legK = 1f - Mathf.Exp(-14f * dt);
            _legL.localRotation = Quaternion.Slerp(_legL.localRotation, Quaternion.Euler(legLx, 0f, 0f), legK);
            _legR.localRotation = Quaternion.Slerp(_legR.localRotation, Quaternion.Euler(legRx, 0f, 0f), legK);

            // Head thrust while walking; glances idle; peck/caw/tilt overrides.
            _head.localPosition = new Vector3(0f,
                0.34f + (walking ? Mathf.Cos(_phase * 2f) * 0.018f : 0f),
                0.38f + (walking ? Mathf.Sin(_phase * 2f) * 0.05f : 0f));
            float headX = walking ? Mathf.Sin(_phase * 2f) * 4f : 0f;
            float headY = 0f;
            float headZ = 0f;
            if (!walking && (e.State == CrowState.Idle || e.State == CrowState.Peck))
            {
                float glance = Mathf.Sin(_time * 0.55f + _seed * 2.39f);
                headY = glance > 0.55f ? 37f : (glance < -0.55f ? -37f : 0f);
                if (Mathf.Sin(_time * 0.7f + _seed * 1.7f) > 0.92f) headZ = 26f;
            }
            if (e.State == CrowState.Tilt)
                headZ = Mathf.Sin(_time * 5.2f + _seed) * 31f;
            if (e.State == CrowState.Stare) headX = -5f;
            if (_peckTimer > 0f)
            {
                _peckTimer -= dt;
                float progress = 1f - Mathf.Max(_peckTimer, 0f) / 0.45f;
                headX = Mathf.Sin(progress * Mathf.PI) * 54f;
            }
            else if (_cawTimer > 0f)
            {
                _cawTimer -= dt;
                headX = -22f;
            }
            float headK = 1f - Mathf.Exp(-12f * dt);
            _head.localRotation = Quaternion.Slerp(_head.localRotation,
                Quaternion.Euler(headX, headY, headZ), headK);

            // Wings: flap airborne/fleeing, folded with idle shuffle otherwise.
            if (_flapTimer > 0f) _flapTimer -= dt;
            bool flapping = e.HopHeight > 0.04f || _flapTimer > 0f;
            float wingZ;
            if (flapping) wingZ = 8f + Mathf.Sin(_time * 26f + _seed) * 57f;
            else
            {
                float shuffle = (!walking && Mathf.Sin(_time * 0.43f + _seed * 3.1f) > 0.965f) ? 13f : 0f;
                wingZ = 19f + shuffle;
            }
            float wingK = 1f - Mathf.Exp(-(flapping ? 30f : 8f) * dt);
            _wingL.localRotation = Quaternion.Slerp(_wingL.localRotation, Quaternion.Euler(0f, 0f, wingZ), wingK);
            _wingR.localRotation = Quaternion.Slerp(_wingR.localRotation, Quaternion.Euler(0f, 0f, -wingZ), wingK);

            _tail.localRotation = Quaternion.Euler(
                -17f + (walking ? Mathf.Sin(_phase * 2f + 1f) * 4.6f
                                : Mathf.Sin(_time * 1.3f + _seed) * 2.3f), 0f, 0f);
        }

        public void TickDeath(float deathTimer)
        {
            float t = Mathf.Min(deathTimer * 2.6f, 1f);
            float ease = 1f - (1f - t) * (1f - t);
            _visualRoot.localPosition = new Vector3(0f, 0.28f * ease, 0f);
            _visualRoot.localRotation = Quaternion.Euler(-83f * ease, 0f, 29f * ease);
            _wingL.localRotation = Quaternion.Euler(0f, 0f, 6f + 52f * ease);
            _wingR.localRotation = Quaternion.Euler(0f, 0f, -6f - 52f * ease);
        }
    }
}

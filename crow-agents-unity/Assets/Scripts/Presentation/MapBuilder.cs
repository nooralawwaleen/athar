using System;
using System.Collections.Generic;
using UnityEngine;
using Random = UnityEngine.Random;

namespace CrowAgents
{
    /// <summary>
    /// Procedural maps ported from the Swift SceneKit MapBuilder
    /// (CrowAgents/Game/MapBuilder.swift): same 44x32 m play area, prop
    /// layout, breadcrumb spots and sunny look, rebuilt with Unity
    /// primitives + the shared tex-*.jpg textures (Assets/Resources/Textures).
    /// Materials use URP Lit when a URP pipeline asset is active and fall
    /// back to Standard otherwise, so the project renders either way.
    /// Deterministic: fixed seed per map, same layout every run.
    /// </summary>
    public static class MapBuilderFactory
    {
        /// <param name="mapId">"rooftop" | "garden" | "station" (case-insensitive).
        /// Unknown ids fall back to rooftop with a warning.</param>
        public static IMapBuilder Create(string mapId)
        {
            switch ((mapId ?? string.Empty).Trim().ToLowerInvariant())
            {
                case "garden": return new GardenMapBuilder();
                case "station": return new StationMapBuilder();
                case "rooftop": return new RooftopMapBuilder();
                default:
                    Debug.LogWarning($"[CrowAgents] Unknown map id '{mapId}', using rooftop.");
                    return new RooftopMapBuilder();
            }
        }

        public static readonly string[] MapIds = { "rooftop", "garden", "station" };
    }

    // ------------------------------------------------------------------ base

    public abstract class MapBuilderBase : IMapBuilder
    {
        protected const float HalfW = 22f, HalfD = 16f; // Swift halfWidth/halfDepth
        private readonly Dictionary<string, Material> _matCache = new Dictionary<string, Material>();
        private Transform _root;

        public Bounds PlayBounds => new Bounds(Vector3.zero, new Vector3(HalfW * 2f, 6f, HalfD * 2f));
        public abstract Vector3[] SpawnPoints { get; }
        public abstract Vector3[] CrumbSpots { get; }
        protected abstract string MapName { get; }
        protected abstract void BuildMap();

        public Transform Build(Transform parent)
        {
            Random.InitState(MapName.GetHashCode() & 0x7fffffff);
            _root = new GameObject($"Map_{MapName}").transform;
            _root.SetParent(parent, false);
            BuildMap();
            AddCrumbs(CrumbSpots);
            AddBoundaryWalls();
            return _root;
        }

        // ---------------------------------------------------------- materials

        protected static bool UrpActive =>
            UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline != null;

        /// <summary>URP Lit (or Standard fallback) material; texName is a
        /// Resources/Textures name like "tex-concrete", or null for flat colour.</summary>
        protected Material Mat(string texName, Color tint, float repeatX = 1f, float repeatY = 1f,
                               float metallic = 0f, float smoothness = 0.25f, bool emissive = false)
        {
            string key = $"{texName}|{tint}|{repeatX}|{repeatY}|{metallic}|{smoothness}|{emissive}";
            if (_matCache.TryGetValue(key, out var cached)) return cached;

            var shader = Shader.Find(UrpActive ? "Universal Render Pipeline/Lit" : "Standard")
                         ?? Shader.Find("Standard");
            var m = new Material(shader) { name = key };
            Texture2D tex = texName != null ? Resources.Load<Texture2D>($"Textures/{texName}") : null;
            if (tex != null)
            {
                tex.wrapMode = TextureWrapMode.Repeat;
                m.mainTexture = tex;
                m.mainTextureScale = new Vector2(repeatX, repeatY);
            }
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", tint);
            if (m.HasProperty("_Color")) m.SetColor("_Color", tint);
            if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", metallic);
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smoothness);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", smoothness);
            if (emissive)
            {
                m.EnableKeyword("_EMISSION");
                if (m.HasProperty("_EmissionColor")) m.SetColor("_EmissionColor", tint * 1.6f);
                if (tex != null && m.HasProperty("_EmissionMap")) m.SetTexture("_EmissionMap", tex);
            }
            _matCache[key] = m;
            return m;
        }

        protected Material Unlit(string texName, Color tint)
        {
            string key = $"unlit|{texName}|{tint}";
            if (_matCache.TryGetValue(key, out var cached)) return cached;
            var shader = Shader.Find(UrpActive ? "Universal Render Pipeline/Unlit" : "Unlit/Texture")
                         ?? Shader.Find("Unlit/Color");
            var m = new Material(shader) { name = key };
            Texture2D tex = texName != null ? Resources.Load<Texture2D>($"Textures/{texName}") : null;
            if (tex != null) { tex.wrapMode = TextureWrapMode.Repeat; m.mainTexture = tex; }
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", tint);
            if (m.HasProperty("_Color")) m.SetColor("_Color", tint);
            _matCache[key] = m;
            return m;
        }

        // ---------------------------------------------------------- primitives
        // Primitives ship with colliders: cover collides by default,
        // pass collide:false for pure decor.

        protected GameObject Box(string name, Vector3 pos, Vector3 size, Material mat,
                                 float yaw = 0f, bool collide = true)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(_root, false);
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            go.transform.localScale = size;
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            if (!collide) UnityEngine.Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        protected GameObject Cyl(string name, Vector3 pos, float radius, float height, Material mat,
                                 bool collide = true, Vector3? euler = null)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = name;
            go.transform.SetParent(_root, false);
            go.transform.position = pos;
            if (euler.HasValue) go.transform.rotation = Quaternion.Euler(euler.Value);
            go.transform.localScale = new Vector3(radius * 2f, height * 0.5f, radius * 2f);
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            if (!collide) UnityEngine.Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        protected GameObject Ball(string name, Vector3 pos, float radius, Material mat,
                                  Vector3? scale = null, bool collide = false)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = name;
            go.transform.SetParent(_root, false);
            go.transform.position = pos;
            Vector3 s = scale ?? Vector3.one;
            go.transform.localScale = new Vector3(radius * 2f * s.x, radius * 2f * s.y, radius * 2f * s.z);
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            if (!collide) UnityEngine.Object.Destroy(go.GetComponent<Collider>());
            return go;
        }

        /// <summary>Cone via a small generated mesh (Unity has no cone primitive).</summary>
        protected GameObject Cone(string name, Vector3 pos, float radius, float height, Material mat,
                                  bool collide = false)
        {
            const int seg = 16;
            var verts = new List<Vector3> { new Vector3(0f, height * 0.5f, 0f) };
            for (int i = 0; i <= seg; i++)
            {
                float a = i / (float)seg * Mathf.PI * 2f;
                verts.Add(new Vector3(Mathf.Cos(a) * radius, -height * 0.5f, Mathf.Sin(a) * radius));
            }
            var tris = new List<int>();
            for (int i = 1; i <= seg; i++) { tris.Add(0); tris.Add(i + 1); tris.Add(i); }
            var mesh = new Mesh { vertices = verts.ToArray(), triangles = tris.ToArray() };
            mesh.RecalculateNormals();
            var go = new GameObject(name);
            go.transform.SetParent(_root, false);
            go.transform.position = pos;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            if (collide)
            {
                var cap = go.AddComponent<CapsuleCollider>();
                cap.radius = radius * 0.8f; cap.height = height;
            }
            return go;
        }

        protected GameObject Ground(float width, float depth, Material mat, float y = 0f)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Plane);
            go.name = "Ground";
            go.transform.SetParent(_root, false);
            go.transform.position = new Vector3(0f, y, 0f);
            go.transform.localScale = new Vector3(width / 10f, 1f, depth / 10f);
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            return go;
        }

        // ---------------------------------------------------------- shared set dressing

        /// <summary>Sun + sky dome (tex-sky panorama) + fog/ambient, sunny grade.</summary>
        protected void AddSkyAndSun(Vector3 sunEuler, Color sunColor, float intensity = 1.25f,
                                    Color? fog = null)
        {
            var dome = Ball("SkyDome", Vector3.zero, 160f, Unlit("tex-sky", Color.white));
            dome.GetComponent<MeshRenderer>().material.SetInt("_Cull", 1); // front faces culled => inside visible
            if (dome.GetComponent<MeshRenderer>().material.HasProperty("_Cull"))
                dome.GetComponent<MeshRenderer>().material.SetInt("_CullMode", 1);
            // Flip winding as a belt-and-braces for shaders ignoring _Cull.
            var mf = dome.GetComponent<MeshFilter>();
            var mesh = Instantiate(mf.sharedMesh);
            var tris = mesh.triangles;
            for (int i = 0; i < tris.Length; i += 3) (tris[i + 1], tris[i + 2]) = (tris[i + 2], tris[i + 1]);
            mesh.triangles = tris;
            mf.sharedMesh = mesh;
            dome.GetComponent<MeshRenderer>().shadowCastingMode =
                UnityEngine.Rendering.ShadowCastingMode.Off;

            var sunGo = new GameObject("Sun");
            sunGo.transform.SetParent(_root, false);
            sunGo.transform.rotation = Quaternion.Euler(sunEuler);
            var sun = sunGo.AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = sunColor;
            sun.intensity = intensity;
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = 0.85f;

            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.62f, 0.72f, 0.85f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = fog ?? new Color(0.75f, 0.85f, 0.95f);
            RenderSettings.fogStartDistance = 55f;
            RenderSettings.fogEndDistance = 150f;
        }

        protected void AddClouds(int count = 9)
        {
            var mat = Mat(null, new Color(1f, 1f, 1f, 0.92f), smoothness: 0f);
            for (int i = 0; i < count; i++)
            {
                float a = Random.Range(0f, Mathf.PI * 2f), dist = Random.Range(55f, 95f);
                var c = new Vector3(Mathf.Sin(a) * dist, Random.Range(24f, 42f), Mathf.Cos(a) * dist);
                float w = Random.Range(9f, 18f);
                Ball("Cloud", c, w * 0.5f, mat, new Vector3(1f, 0.32f, 0.6f));
                Ball("Cloud", c + new Vector3(w * 0.35f, w * 0.06f, 0f), w * 0.34f, mat, new Vector3(1f, 0.3f, 0.55f));
            }
        }

        protected void AddBench(Vector3 pos, float yaw)
        {
            var wood = Mat("tex-wood", new Color(0.72f, 0.55f, 0.38f), smoothness: 0.15f);
            var iron = Mat("tex-metal", new Color(0.3f, 0.32f, 0.35f), metallic: 0.6f, smoothness: 0.5f);
            float rad = yaw * Mathf.Deg2Rad;
            Vector3 fwd = new Vector3(Mathf.Sin(rad), 0f, Mathf.Cos(rad));
            Box("BenchSeat", pos + Vector3.up * 0.45f, new Vector3(2.2f, 0.12f, 0.6f), wood, yaw);
            Box("BenchBack", pos - fwd * 0.28f + Vector3.up * 0.85f, new Vector3(2.2f, 0.55f, 0.1f), wood, yaw);
            Box("BenchLeg", pos + Vector3.up * 0.22f, new Vector3(2.0f, 0.44f, 0.45f), iron, yaw, collide: false);
        }

        protected void AddLamp(Vector3 pos, float height = 3.2f, bool lit = false)
        {
            var iron = Mat("tex-metal", new Color(0.22f, 0.24f, 0.27f), metallic: 0.6f, smoothness: 0.5f);
            Cyl("LampPost", pos + Vector3.up * height * 0.5f, 0.07f, height, iron);
            Ball("LampBulb", pos + Vector3.up * (height + 0.15f), 0.22f,
                 Mat(null, new Color(1f, 0.92f, 0.7f), emissive: lit));
            if (lit)
            {
                var go = new GameObject("LampLight");
                go.transform.SetParent(_root, false);
                go.transform.position = pos + Vector3.up * (height + 0.1f);
                var l = go.AddComponent<Light>();
                l.type = LightType.Point; l.range = 9f; l.intensity = 0.7f;
                l.color = new Color(1f, 0.9f, 0.72f); l.shadows = LightShadows.None;
            }
        }

        private void AddCrumbs(Vector3[] spots)
        {
            var crumbMat = Mat(null, new Color(0.85f, 0.72f, 0.45f), smoothness: 0.1f);
            foreach (var spot in spots)
                for (int i = 0; i < 7; i++)
                {
                    var p = spot + new Vector3(Random.Range(-1.1f, 1.1f), 0.03f, Random.Range(-1.1f, 1.1f));
                    Ball("Crumb", p, Random.Range(0.05f, 0.1f), crumbMat, new Vector3(1f, 0.55f, 1f));
                }
        }

        private void AddBoundaryWalls()
        {
            // Invisible, tall enough that flutter hops cannot leave the arena.
            var walls = new GameObject("BoundaryWalls");
            walls.transform.SetParent(_root, false);
            void Wall(Vector3 pos, Vector3 size)
            {
                var go = new GameObject("Wall");
                go.transform.SetParent(walls.transform, false);
                go.transform.position = pos;
                go.AddComponent<BoxCollider>().size = size;
            }
            Wall(new Vector3(0f, 3f, -HalfD - 0.3f), new Vector3(HalfW * 2f + 2f, 6f, 0.6f));
            Wall(new Vector3(0f, 3f, HalfD + 0.3f), new Vector3(HalfW * 2f + 2f, 6f, 0.6f));
            Wall(new Vector3(-HalfW - 0.3f, 3f, 0f), new Vector3(0.6f, 6f, HalfD * 2f + 2f));
            Wall(new Vector3(HalfW + 0.3f, 3f, 0f), new Vector3(0.6f, 6f, HalfD * 2f + 2f));
        }

        protected static Vector3[] RingSpawns(float rx, float rz, float y = 0f)
        {
            var pts = new List<Vector3>();
            for (int i = 0; i < 12; i++)
            {
                float a = i / 12f * Mathf.PI * 2f;
                pts.Add(new Vector3(Mathf.Cos(a) * rx, y, Mathf.Sin(a) * rz));
            }
            pts.Add(new Vector3(0f, y, rz * 0.45f));
            pts.Add(new Vector3(0f, y, -rz * 0.45f));
            return pts.ToArray();
        }
    }

    // ------------------------------------------------------------------ rooftop

    public sealed class RooftopMapBuilder : MapBuilderBase
    {
        protected override string MapName => "rooftop";
        public override Vector3[] SpawnPoints => RingSpawns(17f, 11.5f);
        public override Vector3[] CrumbSpots => new[]
        {
            new Vector3(-5, 0, -6), new Vector3(7, 0, -6), new Vector3(0, 0, 3),
            new Vector3(-14, 0, 4), new Vector3(14, 0, 0), new Vector3(4, 0, 11),
            new Vector3(-9, 0, -12), new Vector3(18, 0, 9),
        };

        protected override void BuildMap()
        {
            AddSkyAndSun(new Vector3(52f, -38f, 0f), new Color(1f, 0.95f, 0.85f), 1.35f);
            AddClouds();
            Ground(90f, 70f, Mat("tex-concrete", Color.white, 9f, 7f, smoothness: 0.12f));

            var parapet = Mat("tex-concrete", new Color(0.82f, 0.8f, 0.76f), 8f, 1f, smoothness: 0.1f);
            Box("Parapet", new Vector3(0, 0.55f, -15.6f), new Vector3(44, 1.1f, 0.7f), parapet);
            Box("Parapet", new Vector3(0, 0.55f, 15.6f), new Vector3(44, 1.1f, 0.7f), parapet);
            Box("Parapet", new Vector3(-21.6f, 0.55f, 0), new Vector3(0.7f, 1.1f, 32), parapet);
            Box("Parapet", new Vector3(21.6f, 0.55f, 0), new Vector3(0.7f, 1.1f, 32), parapet);

            // Skyline of facade-textured towers beyond the parapet.
            for (int i = 0; i < 26; i++)
            {
                float a = i / 26f * Mathf.PI * 2f + Random.Range(-0.06f, 0.06f);
                float dist = Random.Range(42f, 68f), h = Random.Range(10f, 30f);
                var pos = new Vector3(Mathf.Sin(a) * dist, h * 0.5f - 4f, Mathf.Cos(a) * dist);
                Box("Skyline", pos, new Vector3(Random.Range(6f, 12f), h, Random.Range(6f, 12f)),
                    Mat("tex-facade", Color.white, 2f, Mathf.Max(2f, h / 6f), smoothness: 0.2f),
                    yaw: a * Mathf.Rad2Deg, collide: false);
            }

            // AC units (metal) with fan discs — prime cover.
            var acMat = Mat("tex-metal", new Color(0.85f, 0.88f, 0.9f), metallic: 0.55f, smoothness: 0.5f);
            var darkMetal = Mat("tex-metal", new Color(0.35f, 0.38f, 0.42f), metallic: 0.6f, smoothness: 0.45f);
            foreach (var s in new[] { new Vector3(-13, 0, -8), new Vector3(11, 0, -9), new Vector3(-6, 0, 7),
                                      new Vector3(15, 0, 6), new Vector3(2, 0, -3) })
            {
                Box("ACUnit", s + Vector3.up * 0.75f, new Vector3(2.4f, 1.5f, 1.8f), acMat,
                    yaw: Random.Range(-12f, 12f));
                Cyl("ACFan", s + Vector3.up * 1.54f, 0.62f, 0.08f, darkMetal, collide: false);
                Cyl("ACGrille", s + Vector3.up * 1.6f, 0.3f, 0.05f, acMat, collide: false);
            }

            // Wooden water tank on legs.
            var tankPos = new Vector3(-16, 0, 9);
            var wood = Mat("tex-wood", new Color(0.75f, 0.58f, 0.4f), 3f, 1f, smoothness: 0.15f);
            foreach (var d in new[] { new Vector2(-1.1f, -1.1f), new Vector2(1.1f, -1.1f),
                                      new Vector2(-1.1f, 1.1f), new Vector2(1.1f, 1.1f) })
                Cyl("TankLeg", tankPos + new Vector3(d.x, 1.1f, d.y), 0.09f, 2.2f, darkMetal, collide: false);
            Cyl("WaterTank", tankPos + Vector3.up * 3.4f, 1.7f, 2.4f, wood);
            Cone("TankRoof", tankPos + Vector3.up * 5.0f, 1.85f, 0.8f,
                 Mat("tex-wood", new Color(0.5f, 0.36f, 0.24f), smoothness: 0.15f));
            Cyl("TankShadowPost", tankPos + Vector3.up * 1.1f, 1.55f, 2.2f,
                Mat(null, new Color(0f, 0f, 0f, 0f)), collide: true)
                .GetComponent<MeshRenderer>().enabled = false; // ground-level cover under tank

            // Crates, barrels, vents, stair bulkhead, antennas, cones, puddles.
            foreach (var s in new[] { new Vector3(6, 0, 10), new Vector3(-10, 0, 1), new Vector3(17, 0, -3),
                                      new Vector3(-3, 0, -11), new Vector3(9, 0, 2) })
            {
                float yaw = Random.Range(0f, 70f);
                Box("Crate", s + Vector3.up * 0.55f, new Vector3(1.4f, 1.1f, 1.4f), wood, yaw);
                Box("Crate", s + new Vector3(0.15f, 1.5f, -0.1f), new Vector3(1f, 0.8f, 1f), wood, yaw + 20f, collide: false);
            }
            var barrelMat = Mat("tex-metal", new Color(0.3f, 0.48f, 0.65f), metallic: 0.4f, smoothness: 0.5f);
            foreach (var s in new[] { new Vector3(-18, 0, -4), new Vector3(13, 0, 11), new Vector3(-8, 0, -12) })
                Cyl("Barrel", s + Vector3.up * 0.55f, 0.42f, 1.1f, barrelMat);

            Box("Bulkhead", new Vector3(0, 1.4f, 12.5f), new Vector3(4.2f, 2.8f, 3f),
                Mat("tex-brick", Color.white, 3f, 2f, smoothness: 0.1f));
            Box("BulkheadDoor", new Vector3(0, 0.95f, 10.95f), new Vector3(1f, 1.9f, 0.12f),
                Mat("tex-metal", new Color(0.4f, 0.45f, 0.5f), metallic: 0.5f, smoothness: 0.5f), collide: false);

            foreach (var s in new[] { new Vector3(19, 0, 12), new Vector3(-19, 0, -12) })
            {
                Cyl("Antenna", s + Vector3.up * 2.2f, 0.06f, 4.4f, darkMetal);
                for (int i = 0; i < 3; i++)
                    Box("AntennaBar", s + Vector3.up * (3.4f + i * 0.45f),
                        new Vector3(1.6f - i * 0.35f, 0.04f, 0.04f), darkMetal, collide: false);
            }
            foreach (var s in new[] { new Vector3(-11, 0, -2), new Vector3(8, 0, 7), new Vector3(18, 0, -9) })
            {
                Cyl("Vent", s + Vector3.up * 0.65f, 0.34f, 1.3f, acMat);
                Cone("VentCap", s + Vector3.up * 1.5f, 0.5f, 0.4f, darkMetal);
            }
            var coneMat = Mat(null, new Color(0.95f, 0.45f, 0.12f), smoothness: 0.3f);
            foreach (var s in new[] { new Vector3(-7, 0, -13), new Vector3(16, 0, 10), new Vector3(3, 0, 6) })
            {
                Cone("TrafficCone", s + Vector3.up * 0.38f, 0.3f, 0.75f, coneMat, collide: true);
                Cyl("ConeBand", s + Vector3.up * 0.42f, 0.19f, 0.14f,
                    Mat(null, Color.white, smoothness: 0.3f), collide: false);
            }
            var puddleMat = Mat(null, new Color(0.45f, 0.62f, 0.8f), metallic: 0.1f, smoothness: 0.95f);
            foreach (var s in new[] { new Vector3(-4, 0, -9), new Vector3(12, 0, 3), new Vector3(-16, 0, 12) })
                Cyl("Puddle", s + Vector3.up * 0.015f, 1.15f, 0.025f, puddleMat, collide: false);

            // Helipad ring + string lights along the back parapet.
            var ring = Cyl("Helipad", new Vector3(5, 0.02f, -8), 2.6f, 0.03f,
                           Mat(null, new Color(0.95f, 0.8f, 0.25f), smoothness: 0.2f), collide: false);
            ring.transform.localScale = new Vector3(5.2f, 0.015f, 5.2f);
            Cyl("HelipadInner", new Vector3(5, 0.035f, -8), 2.25f, 0.03f,
                Mat("tex-concrete", Color.white, 2f, 2f, smoothness: 0.12f), collide: false);
            var bulbMat = Mat(null, new Color(1f, 0.85f, 0.5f), emissive: true);
            for (int i = 0; i <= 14; i++)
            {
                float t = i / 14f;
                Ball("StringLight", new Vector3(-19f + t * 38f, 2.5f - Mathf.Sin(t * Mathf.PI) * 0.55f, 14.6f),
                     0.09f, bulbMat);
            }
        }
    }

    // ------------------------------------------------------------------ garden

    public sealed class GardenMapBuilder : MapBuilderBase
    {
        protected override string MapName => "garden";
        public override Vector3[] SpawnPoints => RingSpawns(17f, 11.5f);
        public override Vector3[] CrumbSpots => new[]
        {
            new Vector3(-4.5f, 0, 0), new Vector3(4.5f, 0, 0), new Vector3(0, 0, 5),
            new Vector3(0, 0, -5), new Vector3(-12, 0, 6), new Vector3(12, 0, -6),
            new Vector3(-8, 0, -9), new Vector3(9, 0, 9),
        };

        protected override void BuildMap()
        {
            AddSkyAndSun(new Vector3(55f, -28f, 0f), new Color(1f, 0.97f, 0.88f), 1.3f);
            AddClouds();
            Ground(100f, 80f, Mat("tex-grass", Color.white, 16f, 13f, smoothness: 0.05f));

            // Crossing gravel paths.
            var pathMat = Mat("tex-concrete", new Color(0.88f, 0.82f, 0.7f), 10f, 1f, smoothness: 0.1f);
            Box("Path", new Vector3(0, 0.02f, 0), new Vector3(44, 0.04f, 3.6f), pathMat, collide: false);
            Box("Path", new Vector3(0, 0.02f, 0), new Vector3(3.6f, 0.04f, 32), pathMat, collide: false);
            Cyl("Plaza", new Vector3(0, 0.03f, 0), 4.6f, 0.05f,
                Mat("tex-concrete", new Color(0.85f, 0.8f, 0.72f), 4f, 4f, smoothness: 0.15f), collide: false);

            // Hedge boundary with rounded tops.
            var hedge = Mat("tex-foliage", new Color(0.55f, 0.8f, 0.5f), 10f, 1f, smoothness: 0.05f);
            Box("Hedge", new Vector3(0, 0.7f, -15.8f), new Vector3(45, 1.4f, 1.2f), hedge);
            Box("Hedge", new Vector3(0, 0.7f, 15.8f), new Vector3(45, 1.4f, 1.2f), hedge);
            Box("Hedge", new Vector3(-21.8f, 0.7f, 0), new Vector3(1.2f, 1.4f, 33), hedge);
            Box("Hedge", new Vector3(21.8f, 0.7f, 0), new Vector3(1.2f, 1.4f, 33), hedge);
            for (float x = -21f; x <= 21f; x += 2.8f)
            {
                Ball("HedgeTop", new Vector3(x, 1.45f, -15.8f), 0.85f, hedge);
                Ball("HedgeTop", new Vector3(x + 1.4f, 1.45f, 15.8f), 0.85f, hedge);
            }

            // Central fountain: basin, water, column, upper bowl, spray.
            var stone = Mat("tex-concrete", new Color(0.88f, 0.86f, 0.8f), 3f, 1f, smoothness: 0.3f);
            Cyl("FountainBasin", new Vector3(0, 0.35f, 0), 2.6f, 0.7f, stone);
            Cyl("FountainWater", new Vector3(0, 0.68f, 0), 2.35f, 0.06f,
                Mat(null, new Color(0.35f, 0.65f, 0.9f), metallic: 0.1f, smoothness: 0.95f), collide: false);
            Cyl("FountainColumn", new Vector3(0, 1.1f, 0), 0.28f, 1.5f, stone);
            Cyl("FountainBowl", new Vector3(0, 1.95f, 0), 0.95f, 0.22f, stone, collide: false);
            Ball("FountainSpray", new Vector3(0, 2.45f, 0), 0.4f,
                 Mat(null, new Color(0.75f, 0.9f, 1f), smoothness: 0.9f), new Vector3(1f, 1.5f, 1f));
            for (int i = 0; i < 8; i++)
            {
                float a = i / 8f * Mathf.PI * 2f;
                Ball("FountainDrop", new Vector3(Mathf.Cos(a) * 0.8f, 1.65f, Mathf.Sin(a) * 0.8f), 0.12f,
                     Mat(null, new Color(0.75f, 0.9f, 1f), smoothness: 0.9f));
            }

            // Trees (trunk collides, canopy is cover visually), bushes, benches, lamps.
            var trunk = Mat("tex-wood", new Color(0.45f, 0.33f, 0.22f), 1f, 2f, smoothness: 0.1f);
            var canopy = Mat("tex-foliage", new Color(0.6f, 0.9f, 0.55f), 2f, 2f, smoothness: 0.05f);
            var canopy2 = Mat("tex-foliage", new Color(0.45f, 0.78f, 0.42f), 2f, 2f, smoothness: 0.05f);
            foreach (var s in new[] { new Vector3(-14, 0, -9), new Vector3(14, 0, -9), new Vector3(-14, 0, 9),
                                      new Vector3(14, 0, 9), new Vector3(-7, 0, -12), new Vector3(8, 0, 12),
                                      new Vector3(-18, 0, 0), new Vector3(18, 0, 1) })
            {
                Cyl("TreeTrunk", s + Vector3.up * 1.4f, 0.32f, 2.8f, trunk);
                float cy = Random.Range(3.4f, 4.2f);
                Ball("TreeCanopy", s + Vector3.up * cy, 1.9f, canopy, new Vector3(1f, 0.85f, 1f));
                Ball("TreeCanopy", s + new Vector3(Random.Range(-1f, 1f), cy + 0.9f, Random.Range(-1f, 1f)),
                     1.35f, canopy2, new Vector3(1f, 0.85f, 1f));
                Ball("TreeCanopy", s + new Vector3(Random.Range(-1.4f, 1.4f), cy - 0.5f, Random.Range(-1.4f, 1.4f)),
                     1.2f, canopy, new Vector3(1f, 0.8f, 1f));
            }
            foreach (var s in new[] { new Vector3(-5, 0, 8), new Vector3(6, 0, -8), new Vector3(-11, 0, 3),
                                      new Vector3(11, 0, 4), new Vector3(3, 0, 12), new Vector3(-3, 0, -12) })
                Ball("Bush", s + Vector3.up * 0.55f, 0.95f, canopy2, new Vector3(1f, 0.75f, 1f), collide: true);

            AddBench(new Vector3(-4.2f, 0, 3.4f), 90f);
            AddBench(new Vector3(4.2f, 0, -3.4f), -90f);
            AddBench(new Vector3(-9, 0, -4), 0f);
            AddBench(new Vector3(9, 0, 5), 180f);
            foreach (var s in new[] { new Vector3(-6, 0, 6), new Vector3(6, 0, -6),
                                      new Vector3(-16, 0, -5), new Vector3(16, 0, 6) })
                AddLamp(s);

            // Flower beds + birdbath + path edging stones.
            var soil = Mat(null, new Color(0.35f, 0.25f, 0.17f), smoothness: 0.05f);
            var flowerCols = new[] { new Color(0.95f, 0.4f, 0.5f), new Color(0.98f, 0.8f, 0.3f),
                                     new Color(0.7f, 0.5f, 0.95f), Color.white };
            foreach (var bed in new[] { new Vector3(-10, 0, 11), new Vector3(10, 0, -11),
                                        new Vector3(-17, 0, 7), new Vector3(17, 0, -7) })
            {
                Box("FlowerBed", bed + Vector3.up * 0.18f, new Vector3(3.4f, 0.36f, 1.4f), soil);
                for (int i = 0; i < 14; i++)
                    Ball("Flower", bed + new Vector3(Random.Range(-1.5f, 1.5f), 0.48f, Random.Range(-0.55f, 0.55f)),
                         0.13f, Mat(null, flowerCols[i % flowerCols.Length], smoothness: 0.2f));
            }
            Cyl("BirdbathPost", new Vector3(-8.5f, 0.5f, -7.5f), 0.16f, 1f, stone);
            Cyl("BirdbathBowl", new Vector3(-8.5f, 1.05f, -7.5f), 0.55f, 0.16f, stone, collide: false);
            for (float x = -20f; x <= 20f; x += 2f)
            {
                Ball("EdgingStone", new Vector3(x, 0.14f, 1.95f), 0.24f, stone, new Vector3(1f, 0.6f, 1f));
                Ball("EdgingStone", new Vector3(x, 0.14f, -1.95f), 0.24f, stone, new Vector3(1f, 0.6f, 1f));
            }
        }
    }

    // ------------------------------------------------------------------ station

    public sealed class StationMapBuilder : MapBuilderBase
    {
        protected override string MapName => "station";
        public override Vector3[] SpawnPoints => RingSpawns(17f, 9f);
        public override Vector3[] CrumbSpots => new[]
        {
            new Vector3(-8, 0, -3), new Vector3(8, 0, -3), new Vector3(0, 0, 7),
            new Vector3(-14, 0, 5), new Vector3(14, 0, 5), new Vector3(0, 0, -8),
            new Vector3(-5, 0, 11), new Vector3(6, 0, -10),
        };

        protected override void BuildMap()
        {
            AddSkyAndSun(new Vector3(48f, -45f, 0f), new Color(1f, 0.93f, 0.8f), 1.2f,
                         fog: new Color(0.8f, 0.83f, 0.88f));
            AddClouds(6);
            Ground(100f, 76f, Mat("tex-concrete", new Color(0.9f, 0.9f, 0.9f), 14f, 11f, smoothness: 0.15f));

            var darkMetal = Mat("tex-metal", new Color(0.3f, 0.33f, 0.37f), metallic: 0.6f, smoothness: 0.5f);

            // Platform edge, yellow safety line, tracks.
            Box("PlatformEdge", new Vector3(0, 0.35f, -16.5f), new Vector3(48, 0.7f, 5),
                Mat("tex-concrete", new Color(0.7f, 0.7f, 0.72f), 12f, 1f, smoothness: 0.15f), collide: false);
            Box("SafetyLine", new Vector3(0, 0.03f, -13.4f), new Vector3(44, 0.05f, 0.45f),
                Mat(null, new Color(0.98f, 0.8f, 0.15f), smoothness: 0.2f), collide: false);
            foreach (float railZ in new[] { -15.6f, -17.4f })
                Box("Rail", new Vector3(0, 0.78f, railZ), new Vector3(48, 0.12f, 0.12f), darkMetal, collide: false);
            var tieMat = Mat("tex-wood", new Color(0.4f, 0.3f, 0.2f), smoothness: 0.1f);
            for (float x = -23f; x <= 23f; x += 1.6f)
                Box("Tie", new Vector3(x, 0.72f, -16.5f), new Vector3(0.35f, 0.08f, 2.6f), tieMat, collide: false);

            // Train: three carriages as a long cover wall along the back.
            var trainMat = Mat("tex-train", Color.white, 1f, 1f, metallic: 0.35f, smoothness: 0.55f);
            var windowMat = Mat(null, new Color(0.55f, 0.75f, 0.9f), metallic: 0.2f, smoothness: 0.9f, emissive: true);
            foreach (float cx in new[] { -14.2f, 0f, 14.2f })
            {
                Box("TrainCar", new Vector3(cx, 2.1f, -19.6f), new Vector3(13.6f, 3.2f, 3f), trainMat);
                Box("TrainStripe", new Vector3(cx, 1.15f, -18.05f), new Vector3(13.6f, 0.45f, 0.1f),
                    Mat(null, new Color(0.85f, 0.25f, 0.2f), smoothness: 0.4f), collide: false);
                for (int i = 0; i < 6; i++)
                    Box("TrainWindow", new Vector3(cx - 5.4f + i * 2.15f, 2.75f, -18.06f),
                        new Vector3(1.5f, 0.95f, 0.08f), windowMat, collide: false);
                foreach (float dx in new[] { -6.2f, 6.2f })
                    Box("TrainDoor", new Vector3(cx + dx, 1.85f, -18.03f), new Vector3(1.1f, 2.3f, 0.1f),
                        darkMetal, collide: false);
                Box("TrainRoof", new Vector3(cx, 3.85f, -19.6f), new Vector3(13.2f, 0.35f, 2.7f),
                    darkMetal, collide: false);
                foreach (float wx in new[] { -5f, -3.6f, 3.6f, 5f })
                    Cyl("TrainWheel", new Vector3(cx + wx, 0.55f, -18.4f), 0.42f, 0.18f, darkMetal,
                        collide: false, euler: new Vector3(90f, 0f, 0f));
            }

            // Brick station wall + arched windows + localized posters (colour panels;
            // text via L.Get("poster1".."poster4") if core adds TextMesh signage).
            Box("StationWall", new Vector3(0, 3.2f, 15.4f), new Vector3(46, 6.4f, 0.8f),
                Mat("tex-brick", Color.white, 12f, 2f, smoothness: 0.1f));
            var posterCols = new[] { new Color(0.2f, 0.5f, 0.85f), new Color(0.85f, 0.45f, 0.2f),
                                     new Color(0.3f, 0.7f, 0.4f), new Color(0.9f, 0.75f, 0.2f) };
            for (int i = 0; i < 7; i++)
            {
                float x = -17.5f + i * 7f;
                Box("StationWindow", new Vector3(x, 3.9f, 14.95f), new Vector3(2.6f, 3.4f, 0.1f),
                    windowMat, collide: false);
                if (i < 4)
                    Box($"Poster{i + 1}_{L.Get("poster" + (i + 1))}", new Vector3(-14f + i * 9.3f, 1.7f, 14.93f),
                        new Vector3(2.2f, 2.6f, 0.08f),
                        Mat(null, posterCols[i], smoothness: 0.3f), collide: false);
            }
            Box("SideFence", new Vector3(-21.8f, 0.9f, 0), new Vector3(0.4f, 1.8f, 30),
                Mat("tex-metal", new Color(0.45f, 0.5f, 0.55f), 8f, 1f, metallic: 0.5f, smoothness: 0.5f));
            Box("SideFence", new Vector3(21.8f, 0.9f, 0), new Vector3(0.4f, 1.8f, 30),
                Mat("tex-metal", new Color(0.45f, 0.5f, 0.55f), 8f, 1f, metallic: 0.5f, smoothness: 0.5f));

            // Columns + canopy roof (open sides so gameplay light gets in).
            foreach (float cx in new[] { -16f, -8f, 0f, 8f, 16f })
            {
                Cyl("Column", new Vector3(cx, 2.6f, 4f), 0.34f, 5.2f,
                    Mat("tex-metal", new Color(0.55f, 0.6f, 0.65f), metallic: 0.55f, smoothness: 0.5f));
                Box("CanopyBeam", new Vector3(cx, 5.35f, -2f), new Vector3(0.35f, 0.35f, 13f),
                    darkMetal, collide: false);
            }
            Box("Canopy", new Vector3(0, 5.6f, -2f), new Vector3(44, 0.18f, 13.5f),
                Mat("tex-metal", new Color(0.65f, 0.7f, 0.75f), 10f, 3f, metallic: 0.4f, smoothness: 0.5f),
                collide: false);

            // Benches, suitcases, crates, ticket machine, kiosk.
            AddBench(new Vector3(-8, 0, 1), 180f);
            AddBench(new Vector3(8, 0, 1), 180f);
            AddBench(new Vector3(0, 0, 9), 0f);
            var caseCols = new[] { new Color(0.75f, 0.3f, 0.25f), new Color(0.25f, 0.45f, 0.75f),
                                   new Color(0.85f, 0.65f, 0.25f), new Color(0.4f, 0.65f, 0.4f) };
            int ci = 0;
            foreach (var s in new[] { new Vector3(-5, 0, 3), new Vector3(11, 0, -5),
                                      new Vector3(-13, 0, -6), new Vector3(4, 0, 12) })
            {
                Box("Suitcase", s + Vector3.up * 0.42f, new Vector3(0.85f, 0.85f, 0.35f),
                    Mat(null, caseCols[ci++ % caseCols.Length], smoothness: 0.35f), yaw: Random.Range(-25f, 25f));
                Box("Suitcase", s + new Vector3(0.7f, 0.3f, 0.2f), new Vector3(0.65f, 0.6f, 0.3f),
                    Mat(null, caseCols[ci++ % caseCols.Length], smoothness: 0.35f), yaw: Random.Range(-25f, 25f));
            }
            var wood = Mat("tex-wood", new Color(0.72f, 0.55f, 0.38f), smoothness: 0.15f);
            foreach (var s in new[] { new Vector3(-17, 0, -9), new Vector3(17, 0, -9), new Vector3(-2, 0, -11) })
                Box("Crate", s + Vector3.up * 0.55f, new Vector3(1.4f, 1.1f, 1.4f), wood, yaw: Random.Range(0f, 60f));

            Box("TicketMachine", new Vector3(-19, 0.95f, 12), new Vector3(1.1f, 1.9f, 0.7f),
                Mat("tex-metal", new Color(0.25f, 0.55f, 0.8f), metallic: 0.4f, smoothness: 0.5f));
            Box("TicketScreen", new Vector3(-19, 1.35f, 11.62f), new Vector3(0.7f, 0.6f, 0.06f),
                windowMat, collide: false);
            Box("Kiosk", new Vector3(18.5f, 1.3f, 11.5f), new Vector3(3.2f, 2.6f, 2.4f),
                Mat("tex-wood", Color.white, 2f, 1f, smoothness: 0.2f));
            Box("KioskRoof", new Vector3(18.5f, 2.85f, 11.5f), new Vector3(3.8f, 0.25f, 3f),
                Mat(null, new Color(0.8f, 0.3f, 0.25f), smoothness: 0.3f), collide: false);

            // Hanging signs, station clock, lamps under canopy.
            foreach (float sx in new[] { -11f, 11f })
            {
                Box("Sign", new Vector3(sx, 4.1f, -2f), new Vector3(3.6f, 0.9f, 0.12f),
                    Mat(null, new Color(0.12f, 0.2f, 0.4f), smoothness: 0.3f), collide: false);
                Box("SignFace", new Vector3(sx, 4.1f, -1.92f), new Vector3(3.2f, 0.55f, 0.04f),
                    Mat(null, Color.white, emissive: true), collide: false);
            }
            Cyl("Clock", new Vector3(0, 4.3f, 4f), 0.65f, 0.16f,
                Mat(null, Color.white, smoothness: 0.3f), collide: false, euler: new Vector3(90f, 0f, 0f));
            Box("ClockHourHand", new Vector3(0, 4.48f, 3.9f), new Vector3(0.06f, 0.42f, 0.04f),
                Mat(null, Color.black), collide: false);
            Box("ClockMinuteHand", new Vector3(0.18f, 4.3f, 3.9f), new Vector3(0.42f, 0.05f, 0.04f),
                Mat(null, Color.black), collide: false);
            foreach (float lx in new[] { -16f, -8f, 0f, 8f, 16f })
            {
                Cyl("HangLampStem", new Vector3(lx, 5.0f, -2f), 0.04f, 1f, darkMetal, collide: false);
                Ball("HangLamp", new Vector3(lx, 4.45f, -2f), 0.24f,
                     Mat(null, new Color(1f, 0.92f, 0.7f), emissive: true));
            }
            AddLamp(new Vector3(-19, 0, -6), 3.4f, lit: false);
            AddLamp(new Vector3(19, 0, -6), 3.4f, lit: false);
        }
    }
}

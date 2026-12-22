using System.Collections.Generic;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Match flow and shared rules (GDD §4/§14): menu -&gt; playing -&gt; paused
    /// -&gt; round over, for BOTH modes. Offline: LocalAuthority, 1 player +
    /// 7 archetype AI agents + 36 flock, guest local save. Online: same
    /// core, ServerAuthorityStub until P3 transport/server exists — hits
    /// and results are not finalized client-side. Round target 2–4 min:
    /// at 180 s remaining agents are forced to reveal/hunt (sudden death),
    /// at 240 s surviving wins. Last-agent-standing wins earlier.
    /// </summary>
    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        public MatchState State { get; private set; }
        public MatchMode Mode { get; private set; }
        public IMatchAuthority Authority { get; private set; }
        public int Round { get; private set; }
        public string MapId { get; private set; }
        public int Score { get; private set; }
        public int Kills { get; private set; }
        public int ShotsFired { get; private set; }
        public int ShotsHit { get; private set; }
        public float Elapsed { get; private set; }
        public float TimeLeft { get { return Mathf.Max(0f, Tuning.RoundHardSeconds - Elapsed); } }
        public bool Won { get; private set; }
        public string Message { get; private set; }

        public CrowEntity Player { get; private set; }
        public PlayerController PlayerController { get; private set; }
        public CameraRig CameraRig { get; private set; }
        public SuspicionSystem Suspicion { get; private set; }
        public IMapBuilder Map { get; private set; }
        public Bounds PlayBounds { get { return Map != null ? Map.PlayBounds : new Bounds(Vector3.zero, new Vector3(44f, 6f, 32f)); } }
        public Vector3[] CrumbSpots { get { return Map != null ? Map.CrumbSpots : new Vector3[0]; } }

        public readonly List<CrowEntity> AllCrows = new List<CrowEntity>();
        public readonly List<CrowAgent> Agents = new List<CrowAgent>();
        public readonly List<FlockCrow> Flock = new List<FlockCrow>();

        public int AgentsLeft
        {
            get
            {
                int n = 0;
                for (int i = 0; i < Agents.Count; i++) if (Agents[i].Entity.Alive) n++;
                return n;
            }
        }
        public int Ammo { get { return Player != null ? Player.Weapon.Ammo : 0; } }
        public bool IsReloading { get { return Player != null && Player.Weapon.Reloading; } }
        public int Health { get { return Player != null ? Mathf.CeilToInt(Player.Health) : 0; } }
        public int SuspicionDisplay { get { return Suspicion != null ? Mathf.RoundToInt(Suspicion.DisplayValue) : 0; } }
        public int AccuracyPercent { get { return ShotsFired == 0 ? 100 : ShotsHit * 100 / ShotsFired; } }

        private Transform _worldRoot;
        private System.Random _rng;
        private float _messageTimer;
        private bool _suddenDeath;
        private bool _finished;

        private void Awake()
        {
            Instance = this;
            State = MatchState.Menu;
            Suspicion = gameObject.AddComponent<SuspicionSystem>();
            LocalSave.Load();
            Round = LocalSave.Round;
            MapId = LocalSave.LastMapId;
        }

        public void AttachCamera(CameraRig rig) { CameraRig = rig; }

        public CrowEntity FindCrow(int id)
        {
            for (int i = 0; i < AllCrows.Count; i++)
                if (AllCrows[i].Id == id) return AllCrows[i];
            return null;
        }

        // ---------------- world construction ----------------

        private void ClearWorld()
        {
            if (_worldRoot != null) Destroy(_worldRoot.gameObject);
            _worldRoot = new GameObject("World").transform;
            AllCrows.Clear();
            Agents.Clear();
            Flock.Clear();
            Player = null;
            PlayerController = null;
        }

        /// <summary>Menu background: rooftop map + ambient flock, slow orbit.
        /// Presentation menu UI overlays this (MenuController hook in Bootstrap).</summary>
        public void BuildMenu()
        {
            ClearWorld();
            State = MatchState.Menu;
            _rng = new System.Random(12345);
            Map = MapBuilderFactory.Create("rooftop");
            Map.Build(_worldRoot);
            SpawnFlock(Tuning.MenuFlockCount, 100);
            if (CameraRig != null)
            {
                CameraRig.MenuMode = true;
                CameraRig.SetTarget(null, PlayBounds);
            }
            GameEvents.RaiseStateChanged(State);
        }

        public void StartMatch(string mapId, int round, MatchMode mode)
        {
            ClearWorld();
            MapId = string.IsNullOrEmpty(mapId) ? "rooftop" : mapId;
            Round = Mathf.Max(1, round);
            Mode = mode;
            Authority = mode == MatchMode.Online
                ? (IMatchAuthority)new ServerAuthorityStub()
                : new LocalAuthority(this);
            Score = 0; Kills = 0; ShotsFired = 0; ShotsHit = 0;
            Elapsed = 0f; Won = false; _finished = false; _suddenDeath = false;
            _rng = new System.Random((MapId.GetHashCode() & 0xffff) * 1000 + Round * 7919);

            Map = MapBuilderFactory.Create(MapId);
            Map.Build(_worldRoot);
            Suspicion.Init(this);
            HudInput.Reset();

            Vector3[] spawns = ShuffledSpawns();
            int spawnIndex = 0;

            // Player — identical crow, no marker (audit §5.4).
            Player = CrowFactory.CreateCrow(0, CrowKind.Player,
                NextSpawn(spawns, ref spawnIndex), RandYaw(), 0.5f);
            Player.transform.SetParent(_worldRoot, true);
            PlayerController = Player.gameObject.AddComponent<PlayerController>();
            PlayerController.Init(this, Player);
            AllCrows.Add(Player);

            // 7 agents, one of each archetype, shuffled (GDD §6).
            var archetypes = new List<AgentArchetype>
            {
                AgentArchetype.Hungry, AgentArchetype.Observer, AgentArchetype.Nervous,
                AgentArchetype.Professional, AgentArchetype.Explorer,
                AgentArchetype.Cautious, AgentArchetype.Opportunist
            };
            Shuffle(archetypes);
            for (int i = 0; i < Tuning.AgentCount; i++)
            {
                CrowEntity e = CrowFactory.CreateCrow(i + 1, CrowKind.Agent,
                    NextSpawn(spawns, ref spawnIndex), RandYaw(), (float)_rng.NextDouble());
                e.transform.SetParent(_worldRoot, true);
                CrowAgent agent = e.gameObject.AddComponent<CrowAgent>();
                agent.Init(this, e, new System.Random(_rng.Next()), archetypes[i]);
                Agents.Add(agent);
                AllCrows.Add(e);
            }

            SpawnFlock(Tuning.FlockCount, 100);

            if (CameraRig != null)
            {
                CameraRig.MenuMode = false;
                CameraRig.SetTarget(Player, PlayBounds);
            }
            State = MatchState.Playing;
            ShowMessage(L.Get("msgStart"));
            GameEvents.RaiseStateChanged(State);
            GameEvents.RaiseHudChanged();
        }

        private void SpawnFlock(int count, int idBase)
        {
            Vector3[] crumbs = CrumbSpots;
            Bounds b = PlayBounds;
            for (int i = 0; i < count; i++)
            {
                Vector3 pos;
                if (crumbs != null && crumbs.Length > 0 && _rng.NextDouble() < 0.65)
                {
                    Vector3 c = crumbs[_rng.Next(crumbs.Length)];
                    pos = new Vector3(c.x + WanderBrain.Rand(_rng, -2.6f, 2.6f), 0f,
                                      c.z + WanderBrain.Rand(_rng, -2.6f, 2.6f));
                }
                else
                {
                    pos = new Vector3(WanderBrain.Rand(_rng, b.min.x + 2f, b.max.x - 2f), 0f,
                                      WanderBrain.Rand(_rng, b.min.z + 2f, b.max.z - 2f));
                }
                pos.x = Mathf.Clamp(pos.x, b.min.x + 1f, b.max.x - 1f);
                pos.z = Mathf.Clamp(pos.z, b.min.z + 1f, b.max.z - 1f);
                CrowEntity e = CrowFactory.CreateCrow(idBase + i, CrowKind.Civilian,
                    pos, RandYaw(), (float)_rng.NextDouble());
                e.transform.SetParent(_worldRoot, true);
                FlockCrow f = e.gameObject.AddComponent<FlockCrow>();
                f.Init(this, e, new System.Random(_rng.Next()));
                Flock.Add(f);
                AllCrows.Add(e);
            }
        }

        private Vector3[] ShuffledSpawns()
        {
            Vector3[] src = Map.SpawnPoints;
            if (src == null || src.Length == 0)
            {
                // Fallback ring if a map ever ships without spawns.
                src = new Vector3[12];
                for (int i = 0; i < src.Length; i++)
                {
                    float a = i / (float)src.Length * Mathf.PI * 2f;
                    src[i] = new Vector3(Mathf.Sin(a) * 12f, 0f, Mathf.Cos(a) * 9f);
                }
            }
            var list = new List<Vector3>(src);
            Shuffle(list);
            return list.ToArray();
        }

        private Vector3 NextSpawn(Vector3[] spawns, ref int index)
        {
            Vector3 p = spawns[index % spawns.Length];
            index++;
            p.y = 0f;
            return p;
        }

        private float RandYaw() { return (float)_rng.NextDouble() * 360f; }

        private void Shuffle<T>(List<T> list)
        {
            for (int i = list.Count - 1; i > 0; i--)
            {
                int j = _rng.Next(i + 1);
                T tmp = list[i]; list[i] = list[j]; list[j] = tmp;
            }
        }

        // ---------------- flow control (presentation calls these) ----------------

        public void SetPaused(bool paused)
        {
            if (State == MatchState.Playing && paused)
            {
                State = MatchState.Paused;
                Time.timeScale = 0f;
            }
            else if (State == MatchState.Paused && !paused)
            {
                State = MatchState.Playing;
                Time.timeScale = 1f;
            }
            else return;
            GameEvents.RaiseStateChanged(State);
        }

        public void RestartRound() { Time.timeScale = 1f; StartMatch(MapId, Round, Mode); }
        public void NextRound() { Time.timeScale = 1f; StartMatch(MapId, Round + 1, Mode); }
        public void ReturnToMenu() { Time.timeScale = 1f; BuildMenu(); }

        public void ShowMessage(string text)
        {
            Message = text;
            _messageTimer = 3.2f;
            GameEvents.RaiseMessage(text);
        }

        public void AddScore(int amount)
        {
            Score += amount;
            GameEvents.RaiseHudChanged();
        }

        // ---------------- simulation events ----------------

        public bool NearCrumb(Vector3 pos, float radius)
        {
            Vector3[] crumbs = CrumbSpots;
            if (crumbs == null) return false;
            for (int i = 0; i < crumbs.Length; i++)
                if (CrowMotor.PlanarDistance(pos, crumbs[i]) < radius) return true;
            return false;
        }

        public int CrowdCount(Vector3 pos, float radius)
        {
            int n = 0;
            for (int i = 0; i < AllCrows.Count; i++)
            {
                CrowEntity e = AllCrows[i];
                if (e.Alive && e.Kind != CrowKind.Player &&
                    CrowMotor.PlanarDistance(e.Position, pos) < radius) n++;
            }
            return n;
        }

        public bool AnyAgentSeesPlayer()
        {
            if (Player == null) return false;
            for (int i = 0; i < Agents.Count; i++)
                if (Perception.CanSee(Agents[i].Entity, Player,
                                      Tuning.PerceptionRange, Tuning.VisionFovDegrees))
                    return true;
            return false;
        }

        /// <summary>Called by Weapon for every shot, whoever fired.</summary>
        public void OnShotFired(CrowEntity shooter, CrowEntity hitCrow, Vector3 hitPoint)
        {
            if (shooter.Kind == CrowKind.Player)
            {
                ShotsFired++;
                if (hitCrow != null) ShotsHit++;
            }
            // Per-witness evidence: sighted witnesses get full strength,
            // hearers a weaker/vaguer version (SuspicionSystem decides).
            Suspicion.Report(shooter, SuspiciousAct.Firing, Tuning.GunshotHearRange);

            // Reactions, all perception-gated: flock flees the sound,
            // agents react via their own hearing/sight.
            for (int i = 0; i < Flock.Count; i++)
            {
                FlockCrow f = Flock[i];
                if (f.Entity.Alive &&
                    Perception.HearLoudness(f.Entity, shooter.Position, 14f) > 0f)
                    f.FleeFrom(shooter.Position, WanderBrain.Rand(_rng, 1.1f, 1.8f));
            }
            for (int i = 0; i < Agents.Count; i++)
            {
                CrowAgent a = Agents[i];
                if (!a.Entity.Alive || a.Entity == shooter) continue;
                if (Perception.HearLoudness(a.Entity, shooter.Position, Tuning.GunshotHearRange) > 0f ||
                    Perception.CanSee(a.Entity, shooter, Tuning.PerceptionRange, Tuning.VisionFovDegrees))
                    a.OnGunshotHeard(shooter, shooter.Position);
            }
            if (shooter.Kind == CrowKind.Agent && Player != null && Player.Alive &&
                hitCrow != Player &&
                CrowMotor.PlanarDistance(Player.Position, hitPoint) < 2.5f)
                ShowMessage(L.Get("msgNearMiss"));
            GameEvents.RaiseHudChanged();
        }

        public void OnCrowKilled(CrowEntity victim, CrowEntity killer)
        {
            if (victim.Kind == CrowKind.Agent) victim.Revealed = true;

            if (killer != null && killer.Kind == CrowKind.Player)
            {
                if (victim.Kind == CrowKind.Agent)
                {
                    Kills++;
                    float suspicion = Suspicion.DisplayValue;
                    int gained = 300;
                    if (suspicion < 50f)
                    {
                        gained += Mathf.RoundToInt((50f - suspicion) * 4f);
                        ShowMessage(L.Format("msgStealthKill", gained));
                    }
                    else ShowMessage(L.Format("msgKill", gained));
                    AddScore(gained);
                }
                else if (victim.Kind == CrowKind.Civilian)
                {
                    AddScore(-200);
                    Suspicion.Report(killer, SuspiciousAct.InnocentKill, 12f);
                    ShowMessage(L.Get("msgInnocent"));
                }
            }
            else if (victim.Kind == CrowKind.Agent && killer != null && killer.Kind == CrowKind.Agent)
            {
                ShowMessage(L.Get("msgAgentDown")); // simulated agent-vs-agent kill
            }

            // Nearby crows scatter from the body — if they perceived it.
            for (int i = 0; i < Flock.Count; i++)
            {
                FlockCrow f = Flock[i];
                if (f.Entity.Alive && CrowMotor.PlanarDistance(f.Entity.Position, victim.Position) < 7f)
                    f.FleeFrom(victim.Position, WanderBrain.Rand(_rng, 0.9f, 1.5f));
            }
            for (int i = 0; i < Agents.Count; i++)
            {
                CrowAgent a = Agents[i];
                if (a.Entity.Alive && !a.Entity.Revealed &&
                    CrowMotor.PlanarDistance(a.Entity.Position, victim.Position) < 7f)
                    a.StartFlee(victim.Position, WanderBrain.Rand(_rng, 0.9f, 1.5f));
            }

            if (victim.Kind == CrowKind.Player) EndRound(false);
            else if (AgentsLeft == 0 && Player != null && Player.Alive)
            {
                AddScore(500 + Health * 2);
                EndRound(true);
            }
            GameEvents.RaiseHudChanged();
        }

        private void EndRound(bool won)
        {
            if (_finished) return;
            _finished = true;
            Won = won;
            State = MatchState.RoundOver;
            ShowMessage(L.Get(won ? "msgWon" : "msgLost"));
            // Results are authority-gated: offline records locally; online
            // stub refuses, so no client-awarded wins/rewards (GDD §7.3/§8).
            if (Authority != null && Authority.ValidateResult(won, Score))
                LocalSave.RecordRound(won, Score, MapId);
            GameEvents.RaiseStateChanged(State);
            GameEvents.RaiseRoundEnded(won);
            GameEvents.RaiseHudChanged();
        }

        private void Update()
        {
            if (HudInput_PausePressed()) SetPaused(State == MatchState.Playing);
            if (State != MatchState.Playing) return;
            float dt = Mathf.Min(Time.deltaTime, 0.05f);
            Elapsed += dt;
            if (_messageTimer > 0f)
            {
                _messageTimer -= dt;
                if (_messageTimer <= 0f) { Message = ""; GameEvents.RaiseMessage(""); }
            }
            Suspicion.Tick(dt);

            if (!_suddenDeath && Elapsed >= Tuning.RoundSoftSeconds)
            {
                _suddenDeath = true;
                ShowMessage(L.Get("msgFullyExposed"));
                for (int i = 0; i < Agents.Count; i++)
                    if (Agents[i].Entity.Alive) Agents[i].OnPlayerExposed();
            }
            if (Elapsed >= Tuning.RoundHardSeconds && Player != null && Player.Alive)
                EndRound(true); // survived the round (GDD §1)
        }

        private bool _pauseQueued;
        private bool HudInput_PausePressed()
        {
            bool q = _pauseQueued;
            _pauseQueued = false;
            return q || Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.P);
        }

        private void OnEnable() { HudInput.PausePressed += QueuePause; }
        private void OnDisable() { HudInput.PausePressed -= QueuePause; }
        private void QueuePause() { _pauseQueued = true; }
    }
}

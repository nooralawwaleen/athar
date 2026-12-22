using System.Collections.Generic;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// All sounds synthesized into AudioClips at first use — no audio files.
    /// Direct port of the Swift SoundEngine synthesis formulas
    /// (CrowAgents/Game/SoundEngine.swift). Usage:
    ///   AudioSynth.Instance.Play(AudioSynth.Sound.Caw);
    ///   AudioSynth.Play("shot"); // string convenience for core code
    /// Respects the Settings sound toggle (PlayerPrefs "crowagents.sound").
    /// </summary>
    public sealed class AudioSynth : MonoBehaviour
    {
        public enum Sound { Caw, Shot, Peck, Reload, Hit, Hurt, Win, Lose, EmptyClick }

        public const string SoundPrefKey = "crowagents.sound";
        private const int SampleRate = 44100;

        private static AudioSynth _instance;
        public static AudioSynth Instance
        {
            get
            {
                if (_instance == null)
                {
                    var go = new GameObject("AudioSynth");
                    DontDestroyOnLoad(go);
                    _instance = go.AddComponent<AudioSynth>();
                }
                return _instance;
            }
        }

        public bool Enabled
        {
            get => PlayerPrefs.GetInt(SoundPrefKey, 1) != 0;
            set { PlayerPrefs.SetInt(SoundPrefKey, value ? 1 : 0); PlayerPrefs.Save(); }
        }

        private readonly Dictionary<Sound, AudioClip> _clips = new Dictionary<Sound, AudioClip>();
        private AudioSource[] _sources;
        private int _next;

        private void Awake()
        {
            if (_instance != null && _instance != this) { Destroy(gameObject); return; }
            _instance = this;
            _sources = new AudioSource[8];
            for (int i = 0; i < _sources.Length; i++)
            {
                _sources[i] = gameObject.AddComponent<AudioSource>();
                _sources[i].playOnAwake = false;
                _sources[i].volume = 0.8f;
            }
        }

        public static void Play(string name, float gain = 1f)
        {
            if (System.Enum.TryParse(name, true, out Sound s)) Instance.Play(s, gain);
            else Debug.LogWarning($"[CrowAgents] Unknown sound '{name}'.");
        }

        public void Play(Sound sound, float gain = 1f)
        {
            if (!Enabled) return;
            var src = _sources[_next++ % _sources.Length];
            src.volume = 0.8f * Mathf.Clamp01(gain);
            src.PlayOneShot(GetClip(sound));
        }

        public AudioClip GetClip(Sound sound)
        {
            if (_clips.TryGetValue(sound, out var clip)) return clip;
            clip = Build(sound);
            _clips[sound] = clip;
            return clip;
        }

        // ---------------------------------------------------------- synthesis
        // Seeded xorshift noise so clips are identical every launch.

        private struct Rng
        {
            private uint _s;
            public Rng(uint seed) { _s = seed == 0 ? 0xC0FFEEu : seed; }
            public double Range(double lo, double hi)
            {
                _s ^= _s << 13; _s ^= _s >> 17; _s ^= _s << 5;
                return lo + (_s / (double)uint.MaxValue) * (hi - lo);
            }
        }

        private delegate double SampleFn(double t, ref Rng rng);

        private AudioClip Make(string name, double duration, SampleFn fn)
        {
            int frames = Mathf.RoundToInt(SampleRate * (float)duration);
            var data = new float[frames];
            var rng = new Rng(0xC0FFEE);
            for (int i = 0; i < frames; i++)
            {
                double t = i / (double)SampleRate;
                data[i] = (float)System.Math.Max(-1.0, System.Math.Min(1.0, fn(t, ref rng)));
            }
            var clip = AudioClip.Create(name, frames, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private AudioClip Build(Sound sound)
        {
            switch (sound)
            {
                // Crow caw: harsh descending saw-ish call, two syllables.
                case Sound.Caw:
                    return Make("caw", 0.55, (t, ref Rng rng) =>
                    {
                        double syl = t < 0.26 ? t : t - 0.30;
                        if (syl < 0 || syl >= 0.25) return 0;
                        double f = 880.0 - syl * 1500.0;
                        double phase = 2 * System.Math.PI * f * syl;
                        double saw = 2 * (phase / (2 * System.Math.PI) % 1.0) - 1;
                        double harm = System.Math.Sin(phase * 2) * 0.35 + System.Math.Sin(phase * 3.01) * 0.18;
                        double noise = rng.Range(-1, 1) * 0.22;
                        double env = System.Math.Sin(System.Math.PI * System.Math.Min(syl / 0.25, 1));
                        return (saw * 0.45 + harm + noise) * env * 0.8;
                    });
                // Gunshot: noise crack + low thump.
                case Sound.Shot:
                    return Make("shot", 0.4, (t, ref Rng rng) =>
                        rng.Range(-1, 1) * System.Math.Exp(-t * 55) * 0.95
                        + System.Math.Sin(2 * System.Math.PI * (120 - t * 160) * t) * System.Math.Exp(-t * 22) * 0.7);
                // Peck: tiny click.
                case Sound.Peck:
                    return Make("peck", 0.08, (t, ref Rng rng) =>
                        (rng.Range(-1, 1) * 0.5 + System.Math.Sin(2 * System.Math.PI * 1400 * t) * 0.4)
                        * System.Math.Exp(-t * 90));
                // Reload: three metallic clicks.
                case Sound.Reload:
                    return Make("reload", 0.9, (t, ref Rng rng) =>
                    {
                        double v = 0;
                        foreach (double at in new[] { 0.05, 0.45, 0.75 })
                        {
                            double dt = t - at;
                            if (dt >= 0 && dt < 0.09)
                                v += (rng.Range(-1, 1) * 0.35 + System.Math.Sin(2 * System.Math.PI * 2100 * dt) * 0.35)
                                     * System.Math.Exp(-dt * 70);
                        }
                        return v;
                    });
                case Sound.EmptyClick:
                    return Make("emptyClick", 0.12, (t, ref Rng rng) =>
                        (rng.Range(-1, 1) * 0.3 + System.Math.Sin(2 * System.Math.PI * 1800 * t) * 0.3)
                        * System.Math.Exp(-t * 60));
                // Hit confirm: soft thud + chirp.
                case Sound.Hit:
                    return Make("hit", 0.3, (t, ref Rng rng) =>
                        (System.Math.Sin(2 * System.Math.PI * 220 * t) * 0.6
                         + System.Math.Sin(2 * System.Math.PI * 990 * t) * 0.25) * System.Math.Exp(-t * 14));
                case Sound.Hurt:
                    return Make("hurt", 0.35, (t, ref Rng rng) =>
                    {
                        double f = 520 - t * 700;
                        return (System.Math.Sin(2 * System.Math.PI * f * t) * 0.55 + rng.Range(-1, 1) * 0.15)
                               * System.Math.Exp(-t * 9);
                    });
                // Win: ascending arpeggio.
                case Sound.Win:
                    return Make("win", 1.1, (t, ref Rng rng) =>
                    {
                        double v = 0;
                        double[] notes = { 523.25, 659.25, 783.99, 1046.5 };
                        for (int i = 0; i < notes.Length; i++)
                        {
                            double dt = t - i * 0.16;
                            if (dt >= 0) v += System.Math.Sin(2 * System.Math.PI * notes[i] * dt)
                                              * System.Math.Exp(-dt * 4) * 0.32;
                        }
                        return v;
                    });
                // Lose: descending tones.
                case Sound.Lose:
                    return Make("lose", 1.2, (t, ref Rng rng) =>
                    {
                        double v = 0;
                        double[] notes = { 392.0, 329.63, 261.63, 196.0 };
                        for (int i = 0; i < notes.Length; i++)
                        {
                            double dt = t - i * 0.22;
                            if (dt >= 0) v += (System.Math.Sin(2 * System.Math.PI * notes[i] * dt)
                                               + System.Math.Sin(2 * System.Math.PI * notes[i] * 2 * dt) * 0.3)
                                              * System.Math.Exp(-dt * 3.5) * 0.3;
                        }
                        return v;
                    });
                default:
                    return Make("silence", 0.05, (t, ref Rng rng) => 0);
            }
        }
    }
}

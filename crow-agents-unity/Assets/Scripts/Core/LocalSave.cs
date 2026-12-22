using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Guest local save (GDD §3.1/§8: offline playable with no account,
    /// progress/settings stored locally). PlayerPrefs-backed, versioned,
    /// corruption-tolerant: any unreadable value falls back to defaults
    /// instead of blocking play. Online/cloud sync (P6) layers on top and
    /// must not grant competitive rewards from offline results (GDD §8).
    /// </summary>
    public static class LocalSave
    {
        private const string Prefix = "crowagents.save.v1.";
        public static int Round = 1;
        public static int TotalScore;
        public static int Wins;
        public static int RoundsPlayed;
        public static string LastMapId = "rooftop";
        private static bool _loaded;

        public static void Load()
        {
            if (_loaded) return;
            _loaded = true;
            try
            {
                Round = Mathf.Clamp(PlayerPrefs.GetInt(Prefix + "round", 1), 1, 999);
                TotalScore = PlayerPrefs.GetInt(Prefix + "totalScore", 0);
                Wins = Mathf.Max(0, PlayerPrefs.GetInt(Prefix + "wins", 0));
                RoundsPlayed = Mathf.Max(0, PlayerPrefs.GetInt(Prefix + "roundsPlayed", 0));
                string map = PlayerPrefs.GetString(Prefix + "map", "rooftop");
                LastMapId = (map == "garden" || map == "station") ? map : "rooftop";
            }
            catch (System.Exception)
            {
                Round = 1; TotalScore = 0; Wins = 0; RoundsPlayed = 0; LastMapId = "rooftop";
            }
        }

        public static void RecordRound(bool won, int score, string mapId)
        {
            Load();
            RoundsPlayed++;
            if (won) { Wins++; Round++; }
            TotalScore += score;
            if (!string.IsNullOrEmpty(mapId)) LastMapId = mapId;
            Save();
        }

        public static void Save()
        {
            try
            {
                PlayerPrefs.SetInt(Prefix + "round", Round);
                PlayerPrefs.SetInt(Prefix + "totalScore", TotalScore);
                PlayerPrefs.SetInt(Prefix + "wins", Wins);
                PlayerPrefs.SetInt(Prefix + "roundsPlayed", RoundsPlayed);
                PlayerPrefs.SetString(Prefix + "map", LastMapId);
                PlayerPrefs.Save();
            }
            catch (System.Exception)
            {
                // Full/corrupt storage must never break a round (GDD §16).
            }
        }
    }
}

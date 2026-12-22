// Bot-fill policy + labelling (§3.2, §6, §17 P4).
// Rules encoded here: fill only where the playlist allows, always labelled,
// bots get no perception/information beyond human rules (§6), and a bot slot
// yields to a real player / is replaced on disconnect only per playlist policy (§7.2).
using System;

namespace CrowAgents.Network
{
    public readonly struct BotFillDecision
    {
        public readonly int BotsToAdd;
        public readonly string Reason;
        public BotFillDecision(int botsToAdd, string reason) { BotsToAdd = botsToAdd; Reason = reason ?? ""; }
    }

    public static class BotFillPolicy
    {
        private static readonly string[] BotNames =
            { "Peck", "Flap", "Caw", "Perch", "Glide", "Hop", "Preen", "Roost" };

        /// <summary>Deterministic bot display name; the [BOT] tag is added by ParticipantInfo.DisplayLabel.</summary>
        public static string BotName(int index) => BotNames[Math.Abs(index) % BotNames.Length] + "-" + (Math.Abs(index) + 1);

        public static BotFillDecision Decide(in MatchConfig config, int humanCount, int currentBotCount)
        {
            if (!config.AllowBotFill) return new BotFillDecision(0, "playlist-disallows-bots");
            if (config.Playlist == Playlist.RankedLater) return new BotFillDecision(0, "ranked-no-bots");
            if (humanCount < config.MinHumansToStart)
                return new BotFillDecision(0, "waiting-for-humans"); // never start a fake match of bots alone
            int target = config.Capacity - humanCount;
            int add = Math.Max(0, target - currentBotCount);
            return new BotFillDecision(add, add > 0 ? "fill-to-capacity" : "already-full");
        }

        /// <summary>§7.2 leave policy: replace a disconnected human with a labelled bot only
        /// if the playlist allows it; otherwise the slot is a withdrawal.</summary>
        public static bool ShouldReplaceLeaverWithBot(in MatchConfig config)
            => config.AllowBotFill && config.Playlist != Playlist.RankedLater;
    }
}

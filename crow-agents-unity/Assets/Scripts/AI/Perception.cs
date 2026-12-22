using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Real perception: range + vision cone + physics line-of-sight, and
    /// hearing with occlusion falloff. This replaces the Swift checks that
    /// had no vision cone and (for suspicion decay) no range limit at all
    /// (audit §5.5, §8). Nothing in the AI may act on a target it cannot
    /// perceive through here — that is what makes cover work.
    /// </summary>
    public static class Perception
    {
        private static readonly RaycastHit[] Hits = new RaycastHit[32];

        /// <summary>Unobstructed straight line between two points (crows never block LOS).</summary>
        public static bool HasLineOfSight(Vector3 from, Vector3 to, CrowEntity ignoreA, CrowEntity ignoreB)
        {
            Vector3 delta = to - from;
            float dist = delta.magnitude;
            if (dist < 0.05f) return true;
            int n = Physics.RaycastNonAlloc(from, delta / dist, Hits, dist - 0.35f);
            for (int i = 0; i < n; i++)
            {
                Collider c = Hits[i].collider;
                if (c == null || c.isTrigger) continue;
                CrowEntity owner = c.GetComponentInParent<CrowEntity>();
                if (owner != null) continue;              // flock does not occlude
                if (Hits[i].distance < dist - 0.35f) return false;
            }
            return true;
        }

        /// <summary>Can `observer` actually see `target` right now?</summary>
        public static bool CanSee(CrowEntity observer, CrowEntity target, float range, float fovDegrees)
        {
            if (observer == null || target == null || !observer.Alive || !target.Alive) return false;
            float dist = CrowMotor.PlanarDistance(observer.Position, target.Position);
            if (dist > range) return false;
            if (dist > 1.6f) // point-blank: always noticed, cone or not
            {
                Vector3 to = target.Position - observer.Position;
                to.y = 0f;
                float angle = Vector3.Angle(observer.Forward, to.normalized);
                if (angle > fovDegrees * 0.5f) return false;
            }
            return HasLineOfSight(observer.EyePosition, target.ChestPosition, observer, target);
        }

        /// <summary>
        /// Hearing: loud sounds carry, walls muffle. Returns perceived
        /// loudness 0..1 (0 = not heard). Direction/origin are only as
        /// precise as the caller chooses to use them.
        /// </summary>
        public static float HearLoudness(CrowEntity listener, Vector3 soundOrigin, float hearRange)
        {
            if (listener == null || !listener.Alive) return 0f;
            float dist = CrowMotor.PlanarDistance(listener.Position, soundOrigin);
            if (dist > hearRange) return 0f;
            float loudness = 1f - dist / hearRange;
            bool occluded = !HasLineOfSight(listener.EyePosition,
                                            soundOrigin + Vector3.up * 0.7f, listener, null);
            if (occluded) loudness *= 0.45f;
            return loudness;
        }
    }
}

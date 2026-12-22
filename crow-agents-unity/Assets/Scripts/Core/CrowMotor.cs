using System.Collections.Generic;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Planar movement shared by player/AI/flock: move, clamp to play
    /// bounds, push out of prop colliders (real colliders, replacing the
    /// Swift circle approximations), plus separation steering so crows
    /// stop overlapping each other (audit §5.7).
    /// </summary>
    public static class CrowMotor
    {
        private static readonly Collider[] OverlapBuffer = new Collider[24];
        public const float BodyRadius = 0.42f;

        public static void Move(CrowEntity e, Vector3 planarVelocity, float dt, Bounds bounds)
        {
            if (planarVelocity.sqrMagnitude < 0.000001f) return;
            Vector3 p = e.transform.position + planarVelocity * dt;
            p = Resolve(e, p, bounds);
            e.transform.position = p;
        }

        public static Vector3 Resolve(CrowEntity e, Vector3 p, Bounds bounds)
        {
            p.x = Mathf.Clamp(p.x, bounds.min.x + 0.4f, bounds.max.x - 0.4f);
            p.z = Mathf.Clamp(p.z, bounds.min.z + 0.4f, bounds.max.z - 0.4f);
            p.y = 0f;

            // Push out of tall props only; low ground/crumb geometry is walked over.
            Vector3 centre = p + Vector3.up * 0.5f;
            int n = Physics.OverlapSphereNonAlloc(centre, BodyRadius, OverlapBuffer);
            for (int i = 0; i < n; i++)
            {
                Collider c = OverlapBuffer[i];
                if (c == null || c.isTrigger) continue;
                if (c.GetComponentInParent<CrowEntity>() != null) continue;
                if (c.bounds.max.y < 0.45f) continue;
                Vector3 dir;
                float dist;
                if (Physics.ComputePenetration(
                        e.BodyCollider, p, Quaternion.identity,
                        c, c.transform.position, c.transform.rotation,
                        out dir, out dist))
                {
                    dir.y = 0f;
                    if (dir.sqrMagnitude > 0.0001f)
                        p += dir.normalized * dist;
                }
            }
            p.y = 0f;
            return p;
        }

        /// <summary>Turn smoothly toward a planar direction. Returns heading error in degrees.</summary>
        public static float FaceTowards(CrowEntity e, Vector3 planarDir, float turnRate, float dt)
        {
            if (planarDir.sqrMagnitude < 0.0001f) return 0f;
            float targetYaw = Mathf.Atan2(planarDir.x, planarDir.z) * Mathf.Rad2Deg;
            float yaw = e.transform.eulerAngles.y;
            float k = 1f - Mathf.Exp(-turnRate * dt);
            float newYaw = Mathf.LerpAngle(yaw, targetYaw, k);
            e.transform.rotation = Quaternion.Euler(0f, newYaw, 0f);
            return Mathf.Abs(Mathf.DeltaAngle(newYaw, targetYaw));
        }

        public static void FaceYaw(CrowEntity e, float targetYawDeg, float turnRate, float dt)
        {
            float yaw = e.transform.eulerAngles.y;
            float k = 1f - Mathf.Exp(-turnRate * dt);
            e.transform.rotation = Quaternion.Euler(0f, Mathf.LerpAngle(yaw, targetYawDeg, k), 0f);
        }

        /// <summary>Steering away from nearby crows, so the flock reads as individuals.</summary>
        public static Vector3 Separation(CrowEntity e, List<CrowEntity> all, float radius)
        {
            Vector3 push = Vector3.zero;
            Vector3 p = e.transform.position;
            for (int i = 0; i < all.Count; i++)
            {
                CrowEntity other = all[i];
                if (other == e || !other.Alive) continue;
                Vector3 d = p - other.transform.position;
                d.y = 0f;
                float dist = d.magnitude;
                if (dist > 0.001f && dist < radius)
                    push += d.normalized * (1f - dist / radius);
            }
            return push;
        }

        public static float PlanarDistance(Vector3 a, Vector3 b)
        {
            float dx = a.x - b.x;
            float dz = a.z - b.z;
            return Mathf.Sqrt(dx * dx + dz * dz);
        }
    }
}

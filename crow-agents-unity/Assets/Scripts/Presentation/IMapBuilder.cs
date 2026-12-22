using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Contract between core gameplay and presentation map building.
    /// Defined here because no core definition existed when presentation was
    /// authored — if core adds its own, delete this file (single definition).
    /// Implementations are created via <see cref="MapBuilderFactory.Create"/>.
    /// All positions are world-space once <see cref="Build"/> has run under a
    /// parent at origin (the expected usage).
    /// </summary>
    public interface IMapBuilder
    {
        /// <summary>Builds the whole map under <paramref name="parent"/> and
        /// returns the map root transform. Cover props carry colliders;
        /// boundary walls keep agents inside <see cref="PlayBounds"/>.</summary>
        Transform Build(Transform parent);

        /// <summary>Ground-level spawn points spread over the map (>= 12).</summary>
        Vector3[] SpawnPoints { get; }

        /// <summary>Breadcrumb spots crows gather/peck at (visual crumbs included).</summary>
        Vector3[] CrumbSpots { get; }

        /// <summary>Playable area. Swift parity: 44 x 32 m centred on origin,
        /// i.e. half extents (22, *, 16).</summary>
        Bounds PlayBounds { get; }
    }
}

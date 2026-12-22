using System;
using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// INPUT CONTRACT between presentation (HudController touch controls) and
    /// core gameplay. Defined here because no Assets/Scripts/Core/HudInput.cs
    /// existed when presentation was authored — if core adds its own, delete
    /// this file and keep one definition with this exact surface.
    ///
    /// Core reads each frame:
    ///   Vector2 move = HudInput.MoveVector;          // floating joystick, -1..1
    ///   Vector2 cam  = HudInput.ConsumeCameraDelta();// drag-look, pixels since last read
    ///   bool aiming  = HudInput.AimHeld;
    /// and subscribes to the button events below (fired on touch-down).
    /// HudController is the only writer.
    /// </summary>
    public static class HudInput
    {
        /// <summary>Floating-joystick vector, magnitude clamped to 1. Zero when released.</summary>
        public static Vector2 MoveVector { get; internal set; }

        /// <summary>True while the Aim button is held.</summary>
        public static bool AimHeld { get; internal set; }

        private static Vector2 _cameraDelta;

        /// <summary>Accumulated camera-drag delta in screen pixels; resets on read.</summary>
        public static Vector2 ConsumeCameraDelta()
        {
            var d = _cameraDelta;
            _cameraDelta = Vector2.zero;
            return d;
        }

        internal static void AddCameraDelta(Vector2 delta) => _cameraDelta += delta;

        public static event Action FirePressed;
        public static event Action PeckPressed;
        public static event Action CawPressed;
        public static event Action FlutterPressed;
        public static event Action ReloadPressed;
        public static event Action PausePressed;

        internal static void RaiseFire() => FirePressed?.Invoke();
        internal static void RaisePeck() => PeckPressed?.Invoke();
        internal static void RaiseCaw() => CawPressed?.Invoke();
        internal static void RaiseFlutter() => FlutterPressed?.Invoke();
        internal static void RaiseReload() => ReloadPressed?.Invoke();
        internal static void RaisePause() => PausePressed?.Invoke();

        /// <summary>Clear transient state (call on round start/end).</summary>
        public static void Reset()
        {
            MoveVector = Vector2.zero;
            AimHeld = false;
            _cameraDelta = Vector2.zero;
        }
    }
}

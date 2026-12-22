using UnityEngine;

namespace CrowAgents
{
    /// <summary>
    /// Third-person orbit camera ported from Swift updateCamera: drag orbit
    /// with flick inertia, exponential smoothing, gentle auto-recenter
    /// behind movement, over-shoulder aim blend (distance 5.0-&gt;3.0 m,
    /// FOV 60-&gt;42, shoulder 0.85 m), and collision pull-in so the camera
    /// never sits inside props (physics raycast vs real colliders now).
    /// Also drives the slow menu-background orbit.
    /// </summary>
    public class CameraRig : MonoBehaviour
    {
        public Camera Cam { get; private set; }
        public float YawDeg { get; private set; }
        public bool MenuMode;

        private CrowEntity _target;
        private float _pitch = 0.34f;          // radians, Swift default
        private float _targetYaw = 180f;       // degrees
        private float _targetPitch = 0.34f;
        private float _yawVelocity;
        private float _pitchVelocity;
        private float _lastDragAt = -100f;
        private float _aimBlend;
        private Vector3 _camPos;
        private Vector3 _smoothedLook;
        private bool _snapped;
        private float _menuAngle;
        private Bounds _bounds;
        private bool _hasBounds;
        private static readonly RaycastHit[] Hits = new RaycastHit[24];

        public float Sensitivity = 1f; // settings hook for presentation

        public void Init(Camera cam)
        {
            Cam = cam;
            _camPos = cam.transform.position;
            _smoothedLook = Vector3.up;
        }

        public void SetTarget(CrowEntity target, Bounds bounds)
        {
            _target = target;
            _bounds = bounds;
            _hasBounds = true;
            _snapped = false;
        }

        public Vector3 PlanarForward
        {
            get
            {
                float rad = YawDeg * Mathf.Deg2Rad;
                return new Vector3(Mathf.Sin(rad), 0f, Mathf.Cos(rad));
            }
        }

        /// <summary>HUD drag layer forwards pixel deltas here (via HudInput).</summary>
        public void AddDrag(Vector2 deltaPixels)
        {
            float dYaw = -deltaPixels.x * 0.0046f * Sensitivity;   // radians, Swift factor
            float dPitch = deltaPixels.y * 0.0036f * Sensitivity;
            _targetYaw += dYaw * Mathf.Rad2Deg;
            _targetPitch = Mathf.Clamp(_targetPitch + dPitch, -0.02f, 1.02f);
            _yawVelocity = _yawVelocity * 0.6f + dYaw * Mathf.Rad2Deg * 60f * 0.4f;
            _pitchVelocity = _pitchVelocity * 0.6f + dPitch * 60f * 0.4f;
            _lastDragAt = Time.time;
        }

        private void LateUpdate()
        {
            float dt = Mathf.Min(Time.deltaTime, 0.05f);
            if (Cam == null) return;
            if (MenuMode) { UpdateMenu(dt); return; }
            if (_target == null) return;

            // Keyboard fallback orbit (arrow keys) + middle-mouse drag.
            Vector2 drag = HudInput.ConsumeCameraDelta();
            if (Input.GetKey(KeyCode.LeftArrow)) drag.x += 14f;
            if (Input.GetKey(KeyCode.RightArrow)) drag.x -= 14f;
            if (Input.GetKey(KeyCode.UpArrow)) drag.y -= 10f;
            if (Input.GetKey(KeyCode.DownArrow)) drag.y += 10f;
            if (Input.GetMouseButton(2))
                drag += new Vector2(Input.GetAxis("Mouse X"), -Input.GetAxis("Mouse Y")) * 14f;
            if (drag.sqrMagnitude > 0.0001f) AddDrag(drag);

            bool aiming = _target.IsAiming && _target.Alive;

            if (Time.time - _lastDragAt > 0.05f)
            {
                _targetYaw += _yawVelocity * dt;
                _targetPitch = Mathf.Clamp(_targetPitch + _pitchVelocity * dt, -0.02f, 1.02f);
                float decay = Mathf.Exp(-3.2f * dt);
                _yawVelocity *= decay;
                _pitchVelocity *= decay;
            }
            if (!aiming && _target.Speed > 1.6f && Time.time - _lastDragAt > 2.2f)
            {
                float heading = _target.transform.eulerAngles.y;
                _targetYaw = Mathf.LerpAngle(_targetYaw, heading, 1f - Mathf.Exp(-0.55f * dt));
            }

            if (!_snapped)
            {
                YawDeg = _targetYaw;
                _pitch = _targetPitch;
                _aimBlend = aiming ? 1f : 0f;
            }
            else
            {
                float k = 1f - Mathf.Exp(-11f * dt);
                YawDeg = Mathf.LerpAngle(YawDeg, _targetYaw, k);
                _pitch += (_targetPitch - _pitch) * k;
                _aimBlend += ((aiming ? 1f : 0f) - _aimBlend) * (1f - Mathf.Exp(-9f * dt));
            }

            float dist = Mathf.Lerp(5.0f, 3.0f, _aimBlend);
            Vector3 forward = PlanarForward;
            Vector3 right = new Vector3(forward.z, 0f, -forward.x);
            Vector3 pivot = _target.Position + Vector3.up * 0.95f + right * (0.85f * _aimBlend);
            float horizontal = dist * Mathf.Cos(_pitch);
            float height = dist * Mathf.Sin(_pitch);
            Vector3 desired = pivot - forward * horizontal + Vector3.up * height;
            desired = CollideCamera(pivot, desired);
            desired.y = Mathf.Max(desired.y, 0.55f);

            if (!_snapped)
            {
                _camPos = desired;
                _snapped = true;
            }
            else
            {
                float k = 1f - Mathf.Exp(-8.5f * dt);
                _camPos = Vector3.Lerp(_camPos, desired, k);
            }
            Cam.transform.position = _camPos;

            float lookAhead = Mathf.Lerp(1.6f, 7.5f, _aimBlend);
            Vector3 lookTarget = pivot + forward * lookAhead + Vector3.up * 0.12f;
            _smoothedLook = Vector3.Lerp(_smoothedLook, lookTarget, 1f - Mathf.Exp(-14f * dt));
            Cam.transform.LookAt(_smoothedLook);
            Cam.fieldOfView = Mathf.Lerp(60f, 42f, _aimBlend);
        }

        private Vector3 CollideCamera(Vector3 pivot, Vector3 desired)
        {
            Vector3 delta = desired - pivot;
            float len = delta.magnitude;
            if (len < 0.01f) return desired;
            Vector3 dir = delta / len;
            float allowed = len;
            int n = Physics.SphereCastNonAlloc(pivot, 0.28f, dir, Hits, len);
            for (int i = 0; i < n; i++)
            {
                Collider c = Hits[i].collider;
                if (c == null || c.isTrigger) continue;
                if (c.GetComponentInParent<CrowEntity>() != null) continue;
                if (c.bounds.max.y < 0.8f) continue; // low props don't block the boom
                allowed = Mathf.Min(allowed, Mathf.Max(1.15f, Hits[i].distance - 0.15f));
            }
            Vector3 result = pivot + dir * allowed;
            if (_hasBounds)
            {
                result.x = Mathf.Clamp(result.x, _bounds.min.x - 0.4f, _bounds.max.x + 0.4f);
                result.z = Mathf.Clamp(result.z, _bounds.min.z - 0.4f, _bounds.max.z + 0.4f);
            }
            return result;
        }

        private void UpdateMenu(float dt)
        {
            _menuAngle += dt * 4.5f;
            float rad = _menuAngle * Mathf.Deg2Rad;
            Vector3 centre = _hasBounds ? _bounds.center : Vector3.zero;
            centre.y = 0f;
            Vector3 pos = centre + new Vector3(Mathf.Sin(rad) * 13f, 6.5f, Mathf.Cos(rad) * 13f);
            Cam.transform.position = Vector3.Lerp(Cam.transform.position, pos, 1f - Mathf.Exp(-2f * dt));
            Cam.transform.LookAt(centre + Vector3.up * 0.8f);
            Cam.fieldOfView = 55f;
        }

        /// <summary>Centre-screen ray for aimed fire.</summary>
        public Ray AimRay
        {
            get { return Cam != null ? Cam.ViewportPointToRay(new Vector3(0.5f, 0.5f, 0f)) : new Ray(); }
        }
    }
}

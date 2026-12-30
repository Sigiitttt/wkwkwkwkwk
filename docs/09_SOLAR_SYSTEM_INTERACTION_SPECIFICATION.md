
# 09 — Solar System Interaction Specification

## 1. Purpose

This document defines how hand gestures and hand movement control the Solar System.

The Solar System must remain an interactive HandVerse mode.

It must not become a passive animation.

---

# 2. Mode Activation

Initial activation:

```text
PEACE
    ↓
SOLAR_SYSTEM
```

Peace must first pass temporal smoothing.

Do not activate Solar System from a single noisy frame.

---

# 3. Hand Position

Normalized hand position can control camera or scene interaction.

Concept:

```text
Hand X
  ↓
Horizontal camera influence

Hand Y
  ↓
Vertical camera influence
```

Movement must be smoothed.

---

# 4. Horizontal Movement

Moving the hand left/right may influence the Solar System camera.

```text
Hand →
Camera / scene rotates →
```

Do not make the camera movement too sensitive.

---

# 5. Vertical Movement

Moving the hand vertically may control camera elevation.

```text
Hand ↑
    ↓
Camera elevation ↑
```

Use limits to prevent the camera from flipping.

---

# 6. Zoom

Future interaction:

```text
Hand closer to camera
        ↓
Zoom in

Hand farther from camera
        ↓
Zoom out
```

This may initially be implemented using normalized hand size or palm distance.

---

# 7. Pinch Interaction

Future:

```text
Thumb ↔ Index
```

can be used as a pinch gesture.

Concept:

```text
Pinch closed
    ↓
Zoom in

Pinch open
    ↓
Zoom out
```

This feature is optional for the first implementation.

---

# 8. Planet Selection

Point gesture may be reused inside Solar System mode.

Concept:

```text
POINT
   ↓
Ray / direction
   ↓
Nearest / intersected planet
   ↓
Planet Highlight
```

The selected planet may display:

```text
Planet name
```

and optionally minimal information.

---

# 9. Interaction Priority

When Solar System mode is active:

```text
Gesture
   ↓
Mode Control
   ↓
Movement
   ↓
Camera / Selection
```

Avoid allowing every gesture to trigger unrelated effects simultaneously.

---

# 10. Gesture Conflict

Example:

```text
PEACE
```

should activate or maintain Solar System mode.

Once already inside Solar System:

```text
PEACE
```

should NOT repeatedly restart the entire transition every frame.

The system must detect state changes.

---

# 11. State Transition

Concept:

```text
NON_SOLAR
    ↓
PEACE STABLE
    ↓
ENTERING_SOLAR_SYSTEM
    ↓
SOLAR_SYSTEM
```

Leaving:

```text
SOLAR_SYSTEM
    ↓
NEW MODE
    ↓
TRANSITION
    ↓
NEW VISUAL STATE
```

---

# 12. Smoothing

Camera interaction must be smoother than raw hand movement.

Concept:

```text
Raw Hand Position
      ↓
Smoothing
      ↓
Interaction Position
      ↓
Camera
```

Do not directly map raw MediaPipe coordinates to camera rotation.

---

# 13. Sensitivity

Interaction sensitivity should be configurable.

Concept:

```text
CAMERA_ROTATION_SENSITIVITY
ZOOM_SENSITIVITY
MOVEMENT_SMOOTHING
```

Do not expose every technical parameter in the UI initially.

---

# 14. Safety Limits

Camera must have:

* minimum distance,
* maximum distance,
* vertical rotation limits,
* reasonable horizontal rotation behavior.

User movement must never create an invalid camera state.

---

# 15. Future Two-Hand Interaction

Potential:

```text
Two Hands Apart
    ↓
Expand Solar System

Two Hands Together
    ↓
Contract Solar System
```

Another possibility:

```text
Left Hand
→ Camera

Right Hand
→ Selected Planet
```

These are future features.

---

# 16. Acceptance Criteria

* [ ] Peace activates Solar System.
* [ ] Peace does not retrigger every frame.
* [ ] Hand movement can influence the scene.
* [ ] Interaction is smooth.
* [ ] Camera cannot enter invalid positions.
* [ ] Interaction does not interfere with rendering.
* [ ] Point can potentially be extended to planet selection.

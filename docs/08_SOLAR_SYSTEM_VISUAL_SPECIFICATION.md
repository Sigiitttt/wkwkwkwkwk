
# 08 — Solar System Visual Specification

## 1. Visual Direction

The Solar System should look like:

> A cinematic interactive 3D space visualization.

It should NOT look like:

* a school astronomy diagram,
* a flat infographic,
* a dashboard,
* a collection of glowing circles.

---

# 2. Visual Layers

```text
Background
    ↓
Starfield
    ↓
Far Objects
    ↓
Orbit System
    ↓
Planets
    ↓
Sun
    ↓
Atmosphere / Glow
    ↓
Interaction Feedback
    ↓
Minimal UI
```

---

# 3. Depth

Depth must be visually obvious.

Use:

* perspective camera,
* z-position,
* lighting,
* scale variation,
* atmospheric effects,
* depth-based opacity,
* subtle fog if appropriate.

---

# 4. Lighting

The Sun is the primary light source.

Planets must have visible light/shadow separation.

Avoid making every planet self-lit.

The viewer should be able to visually understand:

> The Sun illuminates the planets.

---

# 5. Materials

Prefer physically-inspired materials where appropriate.

Possible material properties:

```text
roughness
metalness
emissive
opacity
```

Do not overuse emissive materials on planets.

---

# 6. Earth

Earth is allowed to receive additional visual detail because it is visually recognizable.

Possible layers:

```text
Earth
├── Surface
├── Clouds
└── Atmosphere
```

Clouds and atmosphere are optional if performance becomes an issue.

---

# 7. Saturn

Saturn should have a clearly visible ring system.

Conceptually:

```text
Saturn
    ╲
  ───────
    ●
  ───────
    ╱
```

The ring should exist in 3D rather than being a flat UI decoration.

---

# 8. Sun Glow

The Sun may use:

* emissive material,
* bloom,
* corona,
* subtle animated surface.

Do not make bloom so strong that the Sun becomes an oversized white blob.

---

# 9. Starfield

Star brightness should vary.

Avoid:

```text
every star = same size
every star = same brightness
```

Prefer subtle randomness.

---

# 10. Motion

There should always be some subtle movement.

Examples:

* planetary orbit,
* planetary rotation,
* starfield depth,
* Sun surface movement,
* camera movement.

The scene should never feel completely static.

---

# 11. Composition

The Sun should not always be exactly centered.

The camera may create compositions where:

```text
Sun
    +
planet
    +
empty space
```

creates depth.

Do not force every object to remain perfectly centered.

---

# 12. Color

Use realistic-inspired colors but prioritize visual readability.

Avoid making every object:

```text
neon
glowing
high saturation
```

Glow should be reserved mainly for:

* Sun,
* atmosphere,
* selected interaction,
* subtle visual effects.

---

# 13. Orbit Style

Orbit lines:

```text
thin
subtle
semi-transparent
```

They should disappear visually when not needed.

The planets should remain understandable even if orbit lines are very faint.

---

# 14. Interaction Highlight

When the user points toward a planet, that planet may receive:

* subtle glow,
* scale increase,
* label,
* ring highlight.

Do not use excessive UI.

---

# 15. Presentation Target

The final visual should feel closer to:

```text
interactive 3D installation
```

than:

```text
astronomy dashboard
```

The visual should be understandable without requiring labels for every planet.

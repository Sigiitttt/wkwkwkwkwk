
# 07 — Solar System Specification

## 1. Purpose

This document defines the Solar System visual mode for HandVerse.

The Solar System is a gesture-controlled interactive 3D visual experience.

It must not behave like a static 2D infographic.

The intended experience is:

```text
Peace Gesture
      ↓
Solar System Mode
      ↓
3D Solar System Formation
      ↓
Interactive Solar System
      ↓
Hand Controls Visual Scene
```

---

# 2. Core Vision

The Solar System should feel like an interactive 3D simulation inspired by the real Solar System.

It should communicate:

* depth,
* scale,
* orbital motion,
* lighting,
* planetary rotation,
* spatial relationships,
* cinematic atmosphere,
* real-time interaction.

The system does NOT need to be scientifically accurate in every physical parameter.

The priority is:

> Scientifically inspired + visually convincing + interactive + performant.

---

# 3. Current Problem

The current Solar System visual behaves more like a 2D diagram.

Problems to solve:

* planets look mostly flat,
* orbit lines are too prominent,
* scene lacks depth,
* planets lack convincing lighting,
* planets do not feel volumetric,
* orbital movement is insufficient,
* camera perspective is weak,
* labels are too dominant,
* background lacks spatial depth,
* hand interaction is limited,
* transition into Solar System mode is abrupt.

---

# 4. Target Experience

When the user performs the Peace gesture:

```text
PEACE
  ↓
Gesture becomes stable
  ↓
Current visual begins transitioning
  ↓
Particles converge
  ↓
Sun forms
  ↓
Planets appear
  ↓
Orbits fade in
  ↓
Camera settles
  ↓
SOLAR SYSTEM ACTIVE
```

The result should feel like a transformation rather than simply switching to another screen.

---

# 5. Solar System Components

The scene consists of:

```text
SolarSystemScene
│
├── StarField
│
├── Sun
│   ├── Core
│   ├── Surface
│   ├── Corona
│   └── Light Source
│
├── Orbits
│   ├── Mercury
│   ├── Venus
│   ├── Earth
│   ├── Mars
│   ├── Jupiter
│   ├── Saturn
│   ├── Uranus
│   └── Neptune
│
├── Planets
│   ├── Mercury
│   ├── Venus
│   ├── Earth
│   ├── Mars
│   ├── Jupiter
│   ├── Saturn
│   ├── Uranus
│   └── Neptune
│
├── Camera Controller
├── Interaction Controller
└── Post Processing
```

---

# 6. Planet Requirements

Every planet should be rendered as a 3D object.

Minimum:

```text
Sphere Geometry
+
Material
+
Lighting
+
Rotation
+
Orbital Movement
```

The planets should not be represented merely by flat circles or sprites.

---

# 7. Planet Visual Hierarchy

Different planets should have visually different characteristics.

### Mercury

* small rocky planet
* subtle gray/brown surface
* low visual complexity

### Venus

* yellowish/cloudy atmosphere
* slightly hazy appearance

### Earth

* blue ocean
* land masses
* cloud layer if performance allows
* subtle atmosphere

### Mars

* reddish rocky surface
* subtle surface variation

### Jupiter

* large gas giant
* visible atmospheric bands
* subtle Great Red Spot-like detail if available

### Saturn

* gas giant
* clearly visible ring system
* ring must exist in 3D space

### Uranus

* pale cyan/blue
* subtle atmosphere

### Neptune

* deeper blue
* subtle atmospheric appearance

---

# 8. Visual Scale

Do not use scientifically accurate size ratios.

Use visually optimized scale.

Example:

```text
Sun       5.0
Jupiter   1.0
Saturn    0.85
Earth     0.35
Venus     0.32
Mars      0.25
Uranus    0.55
Neptune   0.52
Mercury   0.20
```

These values are conceptual and may be tuned after visual testing.

The goal is visibility and composition.

---

# 9. Orbital Distance

Orbital distances should also be visually optimized.

The full Solar System must fit within a reasonable camera composition.

Planets farther from the Sun should not become invisible.

---

# 10. Orbital Motion

Every planet must orbit the Sun.

Conceptually:

```text
angle += orbitalSpeed * deltaTime

x = cos(angle) * orbitRadius
z = sin(angle) * orbitRadius
```

The orbital speed does not need to use scientifically accurate time scales.

Use visually meaningful relative speeds.

Inner planets may move faster than outer planets.

---

# 11. Planet Rotation

Each planet should have its own rotation speed.

```text
planet.rotation.y += rotationSpeed * deltaTime
```

Rotation should be subtle and continuous.

---

# 12. Orbital Inclination

Orbits should not all be perfectly flat.

Small inclination differences may be used to create depth.

Scientific accuracy is secondary to visual clarity.

---

# 13. Orbit Visuals

Orbit lines must be subtle.

Target:

```text
thin
low opacity
soft glow
non-dominant
```

Orbit lines must support the scene rather than become the main visual.

Avoid the current appearance of many bright concentric rings.

---

# 14. Sun

The Sun should become a major 3D light source.

Structure:

```text
Sun
├── Sphere
├── Emissive Surface
├── Glow
├── Corona
└── Point Light
```

The Sun should illuminate nearby planets.

Lighting must create:

```text
lit side
+
shadow side
```

on planets.

---

# 15. Starfield

The Solar System should exist in a deep space environment.

Use subtle stars with variation in:

* position,
* size,
* brightness,
* depth.

Stars should not visually compete with planets.

---

# 16. Camera

Use a perspective camera.

Avoid a completely flat top-down view.

Camera should provide:

* perspective,
* depth,
* subtle movement,
* zoom,
* rotation.

The scene should feel like the user is observing a 3D space.

---

# 17. Camera Motion

Camera movement should be subtle.

Possible behavior:

```text
Idle
→ slow cinematic movement
```

Avoid aggressive camera rotation.

---

# 18. Labels

Planet labels should not always dominate the scene.

Default:

```text
No excessive labels
```

Labels may appear when:

* user points at a planet,
* user interacts with a planet,
* debug mode is active.

Presentation mode should remain visually clean.

---

# 19. UI

Debug mode may display:

```text
Gesture: PEACE
Mode: SOLAR_SYSTEM
Tracking: ACTIVE
Confidence: 0.94
FPS: 58
```

Presentation mode should display something minimal:

```text
✦ SOLAR SYSTEM
```

Avoid large technical HUD elements during normal interaction.

---

# 20. Transition

Entering Solar System mode should use a transition.

Concept:

```text
Previous Visual
      ↓
Particles Gather
      ↓
Sun Formation
      ↓
Planet Formation
      ↓
Orbit Formation
      ↓
Solar System Active
```

Leaving Solar System mode should also transition smoothly.

---

# 21. Performance

The Solar System must remain real-time.

Target:

```text
Minimum: ~30 FPS
Preferred: ~60 FPS
```

Do not sacrifice the entire application's performance for excessive planetary detail.

Use high detail only where it has visible value.

---

# 22. Implementation Boundary

Solar System must be implemented as a dedicated visual module.

Do not put Solar System logic directly inside:

```text
Gesture recognition
React UI
Camera module
```

Recommended conceptual structure:

```text
engine/
└── solarSystem/
    ├── SolarSystemScene
    ├── planets
    ├── sun
    ├── orbits
    ├── starfield
    ├── camera
    └── transition
```

The exact structure may be adjusted after inspecting the existing project.

---

# 23. Acceptance Criteria

Solar System mode is considered successful when:

* [ ] Peace gesture activates it.
* [ ] Scene is genuinely 3D.
* [ ] Planets are volumetric.
* [ ] Sun provides lighting.
* [ ] Planets orbit the Sun.
* [ ] Planets rotate.
* [ ] Orbit lines are subtle.
* [ ] Scene has depth.
* [ ] Camera has perspective.
* [ ] Saturn has rings.
* [ ] Starfield exists.
* [ ] Transition is smooth.
* [ ] Labels do not dominate.
* [ ] Performance remains acceptable.
* [ ] Hand interaction can control the scene.

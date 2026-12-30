<div align="center">
  <h1>🌌 Celestial Hand (HandVerse) 🤚</h1>
  <p><strong>A Next-Generation Real-Time Hand-Tracking Interactive Visualizer</strong></p>
</div>

<br/>

**Celestial Hand** (also known as HandVerse) is a cutting-edge web experience that translates your physical hand movements into stunning digital magic. By leveraging advanced computer vision directly in your browser, this project allows you to control immersive particles, summon elements, and even navigate a 3D Solar System using nothing but your webcam and bare hands. 

There is no need for external hardware, VR headsets, or heavy backend GPU servers—everything runs entirely on the client side in real-time.

---

## ✨ Signature Gestures & Visual Modes

The core of Celestial Hand revolves around 6 signature gestures, each triggering a unique, high-performance visual state. The gesture recognition engine uses temporal smoothing (hysteresis) and confidence gating to ensure robust, flicker-free transitions.

| Gesture | Mode | Description |
| :--- | :--- | :--- |
| ✋ **Open Palm** | **Aurora Flow** | Drives fluid, glowing particle simulations that follow the velocity and direction of your hand. |
| ✊ **Fist** | **Tesseract 4D** | Summons a multidimensional geometry construct. |
| 👆 **Point** | **Romantic** | Triggers an interactive snow particle system accompanied by Web Audio synthesizers. |
| ✌️ **Peace** | **Solar System** | Unlocks a fully 3D interactive Solar System where hand X/Y axes dynamically control camera orbits and elevation. |
| 👍 **Thumbs Up** | **Fire Dragon** | Ignites a fiery flamethrower effect following your palm. |
| 🫶 **Love** | **Beating Heart** | Manifests a glowing ruby heart that pulses with your hand's presence. |

---

## 🛠️ Technology Stack

This project is built using modern web technologies to ensure a highly responsive, 60-FPS experience without compromising on visual aesthetics.

* **Frontend Framework:** React 18
* **Language:** TypeScript
* **Build Tool:** Vite 6
* **Styling:** Tailwind CSS v3
* **Computer Vision:** MediaPipe Tasks Vision (`@mediapipe/tasks-vision`)
* **Graphics & Rendering:** Custom Canvas API and WebGL implementations for particle systems and 3D scenes.
* **Audio:** Native Web Audio API for interactive soundscapes.

---

## 🧠 Architectural Highlights

1. **100% Client-Side Processing:** No images or video streams are ever sent to a server. Inference is done completely locally using WebAssembly-powered MediaPipe models.
2. **Separation of Concerns:** React strictly manages the UI (HUD, Menus, Modals), while the intensive computer vision loop and particle engines run independently. This prevents React from constantly re-rendering on every frame, preserving performance.
3. **Advanced Smoothing:** Features a custom temporal smoother that applies minimum hold durations (180ms) and grace periods to handle temporary tracking losses, ensuring gestures feel incredibly stable.
4. **Distance-Invariant Tracking:** The geometry engine accurately calculates hand openness and palm scale regardless of how close or far the hand is from the camera.

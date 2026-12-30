# HANDVERSE

## Technology Stack & Technical Specification

**Document:** 03 — Technology Stack & Technical Specification
**Status:** Draft v1.0
**Purpose:** Mendefinisikan teknologi, library, runtime, rendering technology, development tools, serta batasan teknologi yang digunakan dalam HandVerse.

---

# 1. Technology Philosophy

HandVerse dibangun sebagai **client-side real-time web application**.

Prioritas teknologi:

1. Real-time performance
2. Maintainability
3. Modular architecture
4. Type safety
5. Visual quality
6. Browser compatibility
7. Developer experience
8. Easy deployment

Teknologi tidak dipilih hanya karena populer. Setiap dependency harus memiliki fungsi yang jelas dalam arsitektur.

Prinsip:

```text
Requirement
    ↓
Technical Need
    ↓
Technology
    ↓
Implementation
```

Bukan:

```text
Popular Library
    ↓
Find a reason to use it
```

---

# 2. Core Technology Stack

Stack utama:

```text
Frontend
├── React
├── TypeScript
└── Vite

Styling / UI
├── Tailwind CSS
├── shadcn/ui
└── Motion

Computer Vision
└── MediaPipe

Visual Rendering
├── Three.js
└── React Three Fiber

Development
├── Node.js
├── npm
├── Git
└── GitHub

Deployment
└── Vercel
```

---

# 3. Technology Classification

Teknologi dibagi menjadi tiga kategori.

## 3.1 Core

Harus menjadi bagian dari architecture utama:

```text
React
TypeScript
Vite
MediaPipe
Three.js / React Three Fiber
```

## 3.2 Supporting

Digunakan untuk meningkatkan development dan UI:

```text
Tailwind CSS
shadcn/ui
Motion
ESLint
Prettier
Git
```

## 3.3 Optional / Future

Tidak dipasang pada awal project kecuali memang diperlukan:

```text
GSAP
PixiJS
Zustand
Next.js
Backend
Database
Web Workers
Custom WebGL shaders
```

Penambahan teknologi optional harus mempunyai alasan teknis yang jelas.

---

# 4. React

**Role:** Frontend application framework/library.

React bertanggung jawab terhadap:

* UI
* component structure
* application state
* user interaction
* screen transitions
* settings
* status display
* accessibility structure

React tidak bertanggung jawab terhadap:

* particle simulation
* raw WebGL rendering
* per-frame visual calculations
* hand landmark processing secara langsung di component

Konsep:

```text
React
├── Start Screen
├── Camera UI
├── Gesture Panel
├── Settings
├── Status
└── Controls
```

---

# 5. TypeScript

**Role:** Main programming language.

TypeScript digunakan untuk memberikan:

* static typing
* interface
* type safety
* predictable data structures
* better IDE support
* safer refactoring

Contoh domain type:

```typescript
type Gesture =
  | "IDLE"
  | "OPEN_PALM"
  | "FIST"
  | "POINT"
  | "PEACE"
  | "THUMBS_UP"
  | "LOVE";
```

Contoh interaction state:

```typescript
type InteractionMode =
  | "IDLE"
  | "TRACKING"
  | "AURORA"
  | "COLLAPSE"
  | "FOLLOW"
  | "DUAL_STREAM"
  | "BURST"
  | "HEART";
```

Raw strings yang tersebar di seluruh project harus dihindari jika dapat digantikan dengan type yang jelas.

---

# 6. Vite

**Role:** Development server dan build tool.

Vite digunakan untuk:

* local development
* hot module replacement
* TypeScript/React development
* production build
* asset handling

Development:

```text
npm run dev
```

Production build:

```text
npm run build
```

Preview:

```text
npm run preview
```

Vite dipilih karena kebutuhan project adalah client-side application dan tidak membutuhkan server-side rendering untuk MVP.

---

# 7. Tailwind CSS

**Role:** Styling system.

Tailwind digunakan untuk:

* layout
* spacing
* typography
* responsive design
* colors
* borders
* states
* basic visual styling

Contoh penggunaan:

```text
Layout
→ Tailwind

Component
→ shadcn/ui

Complex visual
→ Three.js
```

Tailwind tidak digunakan untuk menggambar particle atau WebGL visual.

---

# 8. shadcn/ui

**Role:** UI component foundation.

shadcn/ui digunakan untuk component interface seperti:

* Button
* Dialog
* Tabs
* Slider
* Switch
* Tooltip
* Card
* Dropdown
* Sheet
* Input

Tujuan:

```text
Consistent UI
+
Accessible components
+
Customizable design
```

shadcn/ui bukan visual engine.

Ia hanya menangani interface application.

---

# 9. Motion

**Role:** UI animation.

Motion digunakan untuk:

* page transition
* component entrance
* exit animation
* hover interaction
* panel transition
* state transition
* micro-interactions

Contoh:

```text
Start Screen
    ↓
fade / scale
    ↓
Experience Screen
```

Motion tidak digunakan untuk particle simulation.

Untuk ribuan particle, gunakan visual engine / GPU rendering.

---

# 10. Aceternity UI / React Bits

**Role:** Optional visual UI components.

Aceternity UI atau React Bits dapat digunakan jika terdapat component yang benar-benar sesuai dengan visual identity HandVerse.

Namun keduanya **tidak menjadi dependency wajib**.

Prinsip:

```text
shadcn/ui
    ↓
Base UI

Aceternity / React Bits
    ↓
Selected visual enhancement
```

Tidak diperbolehkan mencampurkan banyak animated component hanya karena terlihat menarik.

UI harus tetap memiliki visual consistency.

---

# 11. MediaPipe

**Role:** Hand tracking / computer vision input.

MediaPipe digunakan untuk mendapatkan hand landmarks dari webcam stream.

Pipeline:

```text
Camera
   ↓
Video Frame
   ↓
MediaPipe
   ↓
Hand Detection / Tracking
   ↓
21 Landmarks
```

MediaPipe bertanggung jawab terhadap:

* hand detection
* hand landmark estimation
* tracking information

MediaPipe tidak bertanggung jawab terhadap:

* application gesture meaning
* particle behavior
* UI
* visual effects

Prinsip:

> MediaPipe menjawab "di mana tangan?", sedangkan HandVerse menjawab "apa yang dilakukan tangan tersebut?"

---

# 12. Gesture Recognition

**Technology:** Custom TypeScript logic.

Versi awal tidak menggunakan custom machine learning model.

Pipeline:

```text
MediaPipe Landmarks
        ↓
Feature Extraction
        ↓
Geometry
        ↓
Finger State
        ↓
Rule-Based Recognition
        ↓
Gesture
```

Contoh:

```text
Index extended
Middle extended
Ring folded
Pinky folded
        ↓
POINT
```

Keuntungan pendekatan awal:

* mudah dijelaskan
* mudah di-debug
* tidak membutuhkan training dataset
* ringan
* cepat untuk real-time
* mudah dikontrol

Machine learning dapat dipertimbangkan sebagai pengembangan masa depan jika rule-based recognition tidak mencukupi.

---

# 13. Gesture Recognition Future Options

Jika sistem nantinya membutuhkan recognition yang lebih kompleks, kandidat:

```text
Random Forest
SVM
MLP
LSTM
Temporal Neural Network
```

Namun tidak ada model ML yang digunakan pada MVP tanpa kebutuhan yang terbukti.

Jika ML ditambahkan, keputusan harus didasarkan pada:

* recognition accuracy
* gesture complexity
* temporal behavior
* robustness
* latency
* training data availability

---

# 14. Three.js

**Role:** 3D graphics / WebGL abstraction.

Three.js digunakan apabila visual membutuhkan:

* GPU rendering
* large particle count
* 3D space
* shader
* camera
* post-processing
* advanced visual effects

Three.js menyediakan abstraction di atas WebGL/WebGL2.

---

# 15. React Three Fiber

**Role:** React integration untuk Three.js.

React Three Fiber (R3F) digunakan sebagai bridge antara React application dan Three.js scene.

Konsep:

```text
React
   ↓
React Three Fiber
   ↓
Three.js
   ↓
WebGL
   ↓
GPU
```

React mengatur scene-level state dan integration.

Three.js/R3F mengurus visual rendering.

---

# 16. Canvas 2D vs WebGL

Rendering strategy bersifat bertahap.

## MVP

Canvas 2D dapat digunakan jika:

* jumlah particle masih sedikit
* effect sederhana
* kebutuhan rendering belum berat

## Advanced Visual

Three.js + WebGL digunakan jika:

* particle count meningkat
* effect semakin kompleks
* membutuhkan GPU acceleration
* membutuhkan shader
* membutuhkan 3D visual

Evolution:

```text
Canvas 2D
    ↓
Three.js
    ↓
React Three Fiber
    ↓
Custom Shader / GPU Optimization
```

Tidak perlu langsung menggunakan shader kompleks pada tahap awal.

---

# 17. Particle Engine

Particle engine merupakan **custom system**.

Tidak bergantung pada UI library.

Particle dapat memiliki:

```typescript
interface Particle {
  position: Vector;
  velocity: Vector;
  acceleration: Vector;
  size: number;
  opacity: number;
  age: number;
  lifetime: number;
  target?: Vector;
}
```

Behavior:

```text
Follow
Attraction
Repulsion
Explosion
Collapse
Orbit
Flow
Trail
Dispersion
```

Particle simulation harus berjalan secara efisien dan tidak membuat React melakukan re-render per particle.

---

# 18. Aurora Engine

Aurora merupakan custom visual system.

Technology:

```text
Particle System
+
Mathematical Functions
+
Interpolation
+
Noise / Wave Motion
+
GPU Rendering when needed
```

Parameter:

```text
position
width
height
direction
speed
intensity
density
spread
```

Aurora harus menerima interaction parameters, bukan raw MediaPipe data.

---

# 19. Heart Engine

Heart formation menggunakan custom mathematical target generation.

Konsep:

```text
Parametric Heart Curve
        ↓
Target Positions
        ↓
Particle Attraction
        ↓
Formation
```

Heart system tidak perlu mengetahui:

```text
MediaPipe
Camera
React
```

Heart hanya menerima:

```text
target
intensity
formation progress
particle parameters
```

---

# 20. State Management

MVP tidak langsung membutuhkan state management library tambahan.

React state dapat digunakan untuk:

* camera status
* current mode
* UI state
* settings sederhana

Contoh:

```text
React State
├── cameraReady
├── activeMode
├── showDebug
└── settings
```

Sedangkan high-frequency data:

```text
landmarks
particle positions
frame-by-frame values
```

tidak boleh dipaksa menjadi React state setiap frame.

---

# 21. Zustand

Zustand merupakan **optional future technology**.

Dapat digunakan apabila application state mulai kompleks dan mencakup:

```text
Camera
Gesture
Interaction
Visual Settings
UI
User Preferences
```

Tetapi Zustand tidak digunakan hanya karena project menggunakan React.

Decision rule:

```text
React State masih cukup
        ↓
Tidak perlu Zustand

State mulai kompleks
        ↓
Evaluasi Zustand
```

---

# 22. Web Workers

Web Worker merupakan optional performance technology.

Dapat dipertimbangkan jika proses CPU tertentu mengganggu main thread.

Contoh:

```text
Main Thread
├── UI
├── Rendering
└── User Interaction

Worker
└── Heavy CPU Processing
```

Namun jangan menggunakan Worker sebelum bottleneck benar-benar terukur.

---

# 23. GSAP

GSAP merupakan optional animation library.

Motion tetap menjadi pilihan utama untuk UI animation.

GSAP dapat dipertimbangkan jika membutuhkan:

* complex timeline
* precise sequence animation
* advanced choreography

Tidak digunakan untuk menggantikan particle engine.

---

# 24. PixiJS

PixiJS merupakan alternatif terhadap Three.js untuk 2D GPU rendering.

Tidak digunakan pada baseline architecture.

Dapat dievaluasi jika project membutuhkan:

```text
2D particle
+
high-performance GPU rendering
```

tanpa kebutuhan 3D scene.

Baseline tetap:

```text
Three.js + React Three Fiber
```

---

# 25. Backend

Backend tidak diperlukan untuk MVP.

Tidak menggunakan:

```text
Express
FastAPI
Flask
Node API
```

untuk computer vision processing.

Alasan:

```text
Camera
   ↓
Client
   ↓
MediaPipe
   ↓
Gesture
   ↓
Visual
```

semuanya dapat berjalan pada device pengguna.

Backend baru dipertimbangkan jika kebutuhan aplikasi berkembang.

---

# 26. Database

Database tidak diperlukan untuk MVP.

Tidak ada kebutuhan awal untuk menyimpan:

* user account
* gesture history
* personal profile
* visual configuration
* cloud data

Jika fitur tersebut muncul, database akan dipilih berdasarkan requirement aktual.

---

# 27. Development Environment

Required:

```text
Node.js
npm
Git
GitHub
VS Code
Modern Web Browser
Webcam
```

Recommended browser untuk development:

```text
Chrome
Edge
```

Browser compatibility harus diuji setelah MVP stabil.

---

# 28. Initial Dependencies

Initial project harus dijaga minimal.

Core:

```text
react
react-dom
typescript
vite
```

Styling/UI:

```text
tailwindcss
shadcn/ui
motion
```

Computer Vision:

```text
MediaPipe package(s)
```

Visual:

```text
three
@react-three/fiber
```

Tooling:

```text
eslint
prettier
```

Dependency version harus mengikuti versi stabil yang kompatibel ketika project diinisialisasi.

Versi tidak boleh di-hardcode dalam dokumentasi ini karena dapat berubah dari waktu ke waktu.

---

# 29. Dependency Addition Policy

Sebelum menambahkan package baru, jawab:

1. Masalah apa yang diselesaikan?
2. Apakah masalah tersebut dapat diselesaikan dengan dependency yang sudah ada?
3. Apakah package tersebut memengaruhi bundle size?
4. Apakah package tersebut aktif dipelihara?
5. Apakah package tersebut kompatibel dengan arsitektur?
6. Apakah manfaatnya sebanding dengan kompleksitas tambahan?

Jika tidak ada alasan kuat:

```text
DO NOT ADD DEPENDENCY
```

---

# 30. Technology Decision Matrix

| Requirement          | Technology            |
| -------------------- | --------------------- |
| Web application      | React                 |
| Language             | TypeScript            |
| Build tool           | Vite                  |
| Styling              | Tailwind CSS          |
| UI components        | shadcn/ui             |
| UI animation         | Motion                |
| Hand tracking        | MediaPipe             |
| Gesture recognition  | Custom TypeScript     |
| Particle system      | Custom                |
| 2D initial rendering | Canvas                |
| Advanced rendering   | Three.js              |
| React + Three.js     | React Three Fiber     |
| State                | React State initially |
| Version control      | Git                   |
| Repository           | GitHub                |
| Deployment           | Vercel                |

---

# 31. Technology Evolution

## V0.1 — Foundation

```text
React
TypeScript
Vite
Tailwind
shadcn/ui
```

Target:

```text
Basic application
+
basic UI
```

---

## V0.2 — Camera

```text
Browser Camera API
```

Target:

```text
Webcam
+
Permission handling
```

---

## V0.3 — Computer Vision

```text
MediaPipe
```

Target:

```text
Hand
+
21 Landmarks
```

---

## V0.4 — Interaction

```text
Custom Gesture Engine
+
Movement Detection
+
Interaction Controller
```

Target:

```text
Hand
→ Gesture
→ Interaction
```

---

## V0.5 — Visual Engine

```text
Canvas / Initial Renderer
+
Custom Particle System
```

Target:

```text
Gesture
→ Particle Response
```

---

## V0.6 — Advanced Rendering

```text
Three.js
+
React Three Fiber
+
WebGL
```

Target:

```text
GPU-powered visual experience
```

---

## V0.7 — Signature Effects

```text
Aurora
Heart
Burst
Follow
Collapse
```

---

## V0.8 — UX Polish

```text
Motion
UI refinement
Responsive design
Loading states
Error states
Accessibility
```

---

## V0.9 — Optimization

```text
FPS profiling
Particle optimization
Memory optimization
Render optimization
Camera optimization
```

---

## V1.0 — Production Demo

```text
Stable
Responsive
Public
Deployable
Portfolio-ready
```

---

# 32. What We Are NOT Using by Default

Untuk mencegah technology creep, project tidak menggunakan secara default:

```text
❌ Python backend
❌ Flask
❌ FastAPI
❌ Django
❌ TensorFlow
❌ PyTorch
❌ custom ML gesture model
❌ database
❌ authentication
❌ Redux
❌ Zustand
❌ GSAP
❌ PixiJS
❌ Next.js
```

Teknologi tersebut dapat dipertimbangkan kembali apabila terdapat requirement yang membenarkannya.

---

# 33. Final Technology Architecture

Technology stack final baseline:

```text
┌─────────────────────────────────────────┐
│               HANDVERSE                 │
├─────────────────────────────────────────┤
│                                         │
│ React + TypeScript + Vite               │
│              │                          │
│      Tailwind + shadcn/ui               │
│              │                          │
│            Motion                       │
│              │                          │
├──────────────┼──────────────────────────┤
│              │                          │
│       MediaPipe                         │
│              ↓                          │
│       Hand Landmarks                    │
│              ↓                          │
│    Custom Gesture Engine                │
│              ↓                          │
│    Interaction Controller               │
│              ↓                          │
│       Visual Engine                    │
│              ↓                          │
│   React Three Fiber / Three.js          │
│              ↓                          │
│          WebGL / GPU                   │
│                                         │
└─────────────────────────────────────────┘
```

---

# 34. Technology Principle

Teknologi utama HandVerse harus mengikuti prinsip:

> **React mengatur application experience. MediaPipe membaca dunia fisik. Custom logic menerjemahkan input. Three.js/WebGL menghasilkan dunia visual.**

Dengan demikian setiap teknologi memiliki peran yang jelas dan tidak saling menggantikan.

Arsitektur teknologi harus tetap sederhana sampai kompleksitas proyek benar-benar membutuhkan peningkatan.

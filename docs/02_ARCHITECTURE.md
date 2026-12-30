# HANDVERSE

## System Architecture

**Document:** 02 — System Architecture
**Status:** Draft v1.0
**Purpose:** Mendefinisikan struktur teknis, aliran data, tanggung jawab setiap layer, serta hubungan antar-komponen HandVerse.

---

# 1. Architecture Overview

HandVerse menggunakan arsitektur **client-side real-time web application**.

Sebagian besar proses interaksi dilakukan langsung di browser pengguna.

High-level architecture:

```text
┌─────────────────────────────────────────────────────────┐
│                       BROWSER                           │
│                                                         │
│  ┌──────────────┐                                      │
│  │ Camera Input │                                      │
│  └──────┬───────┘                                      │
│         ↓                                               │
│  ┌──────────────┐                                      │
│  │ Hand Tracker │                                      │
│  └──────┬───────┘                                      │
│         ↓                                               │
│  ┌──────────────┐                                      │
│  │  Landmarks   │                                      │
│  └──────┬───────┘                                      │
│         ↓                                               │
│  ┌─────────────────────┐                               │
│  │ Feature Extraction  │                               │
│  └──────────┬──────────┘                               │
│             ↓                                           │
│  ┌─────────────────────┐                               │
│  │ Gesture Recognition │                               │
│  └──────────┬──────────┘                               │
│             ↓                                           │
│  ┌─────────────────────┐                               │
│  │ Movement Detection  │                               │
│  └──────────┬──────────┘                               │
│             ↓                                           │
│  ┌─────────────────────┐                               │
│  │ Interaction         │                               │
│  │ Controller          │                               │
│  └──────────┬──────────┘                               │
│             ↓                                           │
│  ┌─────────────────────┐                               │
│  │ Visual Engine       │                               │
│  └──────────┬──────────┘                               │
│             ↓                                           │
│  ┌─────────────────────┐                               │
│  │ Canvas / WebGL      │                               │
│  └──────────┬──────────┘                               │
│             ↓                                           │
│       Visual Output                                    │
│                                                         │
│  ┌─────────────────────┐                               │
│  │ React UI Layer      │                               │
│  └─────────────────────┘                               │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

# 2. Core Architectural Principle

Setiap bagian sistem memiliki tanggung jawab yang berbeda.

```text
React
    → UI dan application state

Camera
    → mendapatkan video dari webcam

Hand Tracking
    → mendeteksi dan melacak tangan

Feature Extraction
    → mengubah landmark menjadi fitur yang berguna

Gesture Recognition
    → menentukan gesture

Movement Detection
    → menentukan perubahan posisi/gerakan

Interaction Controller
    → menerjemahkan input menjadi interaction state

Visual Engine
    → mengatur perilaku visual

Renderer
    → menggambar visual ke layar
```

Komponen tidak boleh mengambil alih tanggung jawab layer lain tanpa alasan teknis yang jelas.

---

# 3. Layer Architecture

## Layer 1 — Presentation / UI

Tanggung jawab:

* landing screen
* start button
* camera status
* settings
* gesture information
* mode information
* controls
* help/instruction
* debug information
* responsive layout

React berada pada layer ini.

UI tidak boleh menjalankan particle loop atau perhitungan computer vision berat secara langsung di React component.

---

# 4. Camera Layer

Camera layer bertanggung jawab terhadap input video.

Alur:

```text
Browser
   ↓
Camera Permission
   ↓
getUserMedia()
   ↓
Video Stream
   ↓
Hand Tracking
```

Tanggung jawab:

* meminta permission
* membuka kamera
* memilih camera jika diperlukan
* mengatur resolusi input
* start/stop camera
* menangani camera error
* menyediakan video stream kepada tracking layer

Camera layer tidak bertanggung jawab mengenali gesture.

---

# 5. Hand Tracking Layer

Hand tracking menggunakan sistem hand landmark tracking.

Output utama:

```text
Hand
 ↓
21 Landmarks
```

Setiap landmark memiliki informasi posisi.

Secara konseptual:

```text
Landmark
{
    x,
    y,
    z
}
```

Sistem dapat menggunakan satu atau lebih tangan sesuai kemampuan dan scope versi yang sedang dikembangkan.

Hand tracking hanya menjawab:

> "Di mana posisi bagian-bagian tangan?"

Hand tracking **tidak menentukan**:

> "Ini gesture apa?"

Interpretasi gesture merupakan tanggung jawab layer berikutnya.

---

# 6. Landmark Representation

Tangan direpresentasikan menggunakan 21 landmark.

Secara konseptual:

```text
        WRIST
          │
    ┌─────┼─────┐
    │     │     │
 Thumb  Index  Middle
    │     │     │
    │    ...   ...
    │
 Ring / Pinky
```

Landmark digunakan sebagai dasar untuk:

* finger state
* distance
* angle
* direction
* hand position
* movement
* gesture recognition

Raw landmarks tidak boleh langsung digunakan sebagai application state tanpa proses yang sesuai.

---

# 7. Feature Extraction Layer

Feature extraction mengubah raw landmark menjadi informasi yang lebih bermakna.

Contoh:

```text
Raw Landmarks
      ↓
Finger Angles
Finger State
Hand Center
Palm Orientation
Finger Distance
Hand Position
      ↓
Normalized Features
```

Contoh feature:

```text
index_extended
middle_extended
ring_extended
pinky_extended
thumb_extended

hand_x
hand_y

index_x
index_y

distance_thumb_index
distance_hand_center
```

Feature extraction harus bersifat modular agar dapat digunakan oleh gesture recognition dan movement detection.

---

# 8. Gesture Recognition Layer

Gesture recognition menentukan gesture berdasarkan feature yang telah dihitung.

Versi awal menggunakan pendekatan **rule-based geometric recognition**.

Contoh konseptual:

```text
Index  = extended
Middle = extended
Ring   = folded
Pinky  = folded
        ↓
POINT
```

Atau:

```text
Thumb  = extended
Index  = extended
Middle = extended
Ring   = extended
Pinky  = extended
        ↓
OPEN PALM
```

Gesture recognition tidak bergantung pada React UI.

Input:

```text
Features
```

Output:

```text
Gesture
```

Contoh:

```text
"IDLE"
"OPEN_PALM"
"FIST"
"POINT"
"PEACE"
"THUMBS_UP"
"LOVE"
```

---

# 9. Movement Detection Layer

Gesture adalah kondisi bentuk tangan.

Movement adalah perubahan kondisi antar-frame.

Secara konseptual:

```text
Previous Position
        ↓
Current Position
        ↓
Δ Position
        ↓
Velocity / Direction
```

Contoh:

```text
x_previous = 0.40
x_current  = 0.55

Δx = +0.15

→ hand moved RIGHT
```

Movement information dapat berupa:

```text
direction
speed
velocity
acceleration
movement type
```

Movement digunakan sebagai parameter tambahan untuk interaction.

---

# 10. Interaction Controller

Interaction Controller merupakan jembatan antara computer vision dan visual engine.

Alur:

```text
Gesture
Movement
Position
Confidence
       ↓
Interaction Controller
       ↓
Visual State
```

Contoh:

```text
OPEN_PALM
+
Hand moving left
        ↓
AURORA
flowDirection = LEFT
```

Contoh lain:

```text
POINT
+
index position
        ↓
FOLLOW
target = index position
```

Controller bertanggung jawab menentukan **apa yang harus dilakukan sistem**, bukan menggambar visual secara langsung.

---

# 11. Interaction State

Visual tidak seharusnya bergantung langsung pada raw gesture string.

Sistem menggunakan interaction state.

Contoh state:

```text
IDLE
TRACKING
AURORA
COLLAPSE
FOLLOW
DUAL_STREAM
BURST
HEART
```

State transition:

```text
IDLE
  ↓
HAND DETECTED
  ↓
TRACKING
  ↓
GESTURE DETECTED
  ↓
INTERACTION STATE
  ↓
VISUAL EFFECT
```

Contoh:

```text
OPEN_PALM
    ↓
AURORA

FIST
    ↓
COLLAPSE

POINT
    ↓
FOLLOW

PEACE
    ↓
DUAL_STREAM

THUMBS_UP
    ↓
BURST

LOVE
    ↓
HEART
```

---

# 12. Temporal Smoothing

Gesture recognition pada real-time video dapat berubah-ubah antar-frame.

Contoh masalah:

```text
Frame 1 → OPEN_PALM
Frame 2 → OPEN_PALM
Frame 3 → FIST
Frame 4 → OPEN_PALM
Frame 5 → FIST
```

Padahal pengguna sebenarnya masih melakukan Open Palm.

Sistem harus menggunakan mekanisme smoothing.

Strategi yang dapat digunakan:

```text
Gesture History
       ↓
Temporal Smoothing
       ↓
Confidence Threshold
       ↓
Minimum Hold Duration
       ↓
Confirmed Gesture
```

Tujuannya mencegah visual terus berpindah mode secara tidak stabil.

---

# 13. Visual Engine

Visual Engine bertanggung jawab terhadap perilaku visual.

Komponen utama:

```text
Visual Engine
├── Particle System
├── Aurora System
├── Heart System
├── Burst System
├── Follow System
└── Transition System
```

Visual Engine menerima:

```text
Interaction State
+
Parameters
```

dan menghasilkan:

```text
Visual State
```

---

# 14. Particle System

Particle merupakan unit dasar sebagian besar visual effect.

Setiap particle secara konseptual memiliki:

```text
position
velocity
acceleration
size
opacity
lifetime
age
target
```

Particle behavior dapat mencakup:

```text
attraction
repulsion
follow
orbit
flow
explosion
collapse
trail
dispersion
```

Particle engine harus dipisahkan dari React component tree.

Particle update loop berjalan pada rendering system.

---

# 15. Aurora System

Aurora merupakan visual effect yang dibangun dari particle atau visual field yang bergerak secara kontinu.

Parameter awal:

```text
position
width
height
flow direction
speed
intensity
density
spread
```

Input:

```text
OPEN_PALM
+
hand position
+
movement
```

Output:

```text
Aurora Visual
```

Aurora tidak boleh mengetahui detail MediaPipe.

Aurora hanya menerima parameter interaksi yang sudah diproses.

---

# 16. Heart System

Heart effect menggunakan konsep target particle.

Alur:

```text
Free Particles
      ↓
Transition
      ↓
Target Positions
      ↓
Heart Formation
      ↓
Hold
      ↓
Dispersion
```

Heart target dapat berasal dari parametric heart curve.

Secara konseptual:

```text
Particle Position
        ↓
Heart Target Position
        ↓
Interpolation / Attraction
        ↓
Heart Formation
```

---

# 17. Rendering Layer

Rendering bertanggung jawab menggambar visual.

Rendering tidak sama dengan UI.

```text
React
 ↓
UI

Renderer
 ↓
Visual
```

Untuk visual effect yang kompleks, rendering dapat menggunakan:

```text
Canvas
      ↓
WebGL
      ↓
Three.js
      ↓
React Three Fiber
```

Pemilihan rendering technology lebih detail akan ditetapkan dalam **03 — Technology Stack**.

---

# 18. React and Visual Engine Boundary

React digunakan untuk:

```text
UI
Application State
User Controls
Settings
Status
Navigation
```

Visual engine digunakan untuk:

```text
Animation Loop
Particles
GPU Rendering
Visual Simulation
Effects
```

React **tidak** digunakan untuk membuat ribuan particle sebagai individual React components.

Arsitektur yang diinginkan:

```text
React
  │
  │ high-level state
  ↓
Visual Engine
  │
  ↓
Renderer
  │
  ↓
GPU
```

---

# 19. Data Flow

Full data flow:

```text
WEBCAM
   │
   ↓
VIDEO FRAME
   │
   ↓
HAND TRACKER
   │
   ↓
21 LANDMARKS
   │
   ├──────────────┐
   ↓              ↓
FEATURE       POSITION
EXTRACTION    HISTORY
   │              │
   ↓              ↓
GESTURE       MOVEMENT
RECOGNITION   DETECTION
   │              │
   └───────┬──────┘
           ↓
INTERACTION CONTROLLER
           │
           ↓
INTERACTION STATE
           │
           ↓
VISUAL ENGINE
           │
     ┌─────┼─────┐
     ↓     ↓     ↓
 Particle Aurora Heart
     │     │     │
     └─────┼─────┘
           ↓
       RENDERER
           ↓
        DISPLAY
```

---

# 20. UI Data Flow

UI memiliki alur terpisah tetapi dapat membaca application state.

```text
Computer Vision
      ↓
Application State
      ↓
React UI
```

Contoh state yang dapat ditampilkan:

```text
cameraStatus
handDetected
gesture
confidence
activeMode
fps
particleCount
```

UI tidak melakukan perhitungan ulang gesture.

---

# 21. Proposed Module Structure

Struktur awal:

```text
src/
│
├── app/
│   ├── App.tsx
│   └── routes.tsx
│
├── components/
│   ├── StartScreen.tsx
│   ├── CameraView.tsx
│   ├── GesturePanel.tsx
│   ├── ControlPanel.tsx
│   └── StatusPanel.tsx
│
├── cv/
│   ├── tracker.ts
│   ├── landmarks.ts
│   ├── geometry.ts
│   ├── gesture.ts
│   └── movement.ts
│
├── interaction/
│   ├── controller.ts
│   ├── state.ts
│   └── smoothing.ts
│
├── engine/
│   ├── particle.ts
│   ├── particleSystem.ts
│   ├── aurora.ts
│   ├── heart.ts
│   └── effects.ts
│
├── rendering/
│   └── renderer.ts
│
├── hooks/
│   ├── useCamera.ts
│   └── useHandTracking.ts
│
├── types/
│   ├── gesture.ts
│   ├── hand.ts
│   └── interaction.ts
│
└── lib/
    └── utils.ts
```

Struktur ini merupakan baseline dan dapat berubah apabila terdapat kebutuhan teknis yang jelas.

---

# 22. Dependency Direction

Dependency harus bergerak secara terkontrol.

Ideal:

```text
UI
 ↓
Application State
 ↓
Interaction
 ↓
CV / Visual Engine
```

Namun CV dan Visual Engine tidak boleh bergantung langsung pada UI.

Contoh yang dihindari:

```text
tracker.ts
   ↓
React Component
```

atau:

```text
particleSystem.ts
   ↓
Button component
```

Sebaliknya:

```text
React
   ↓
Application State
   ↓
Independent Systems
```

---

# 23. Separation of Concerns

Setiap layer harus menjawab pertanyaan berbeda.

| Layer         | Pertanyaan                             |
| ------------- | -------------------------------------- |
| Camera        | "Apa input video?"                     |
| Tracking      | "Di mana tangan?"                      |
| Features      | "Apa karakteristik tangan?"            |
| Gesture       | "Gesture apa?"                         |
| Movement      | "Bagaimana tangan bergerak?"           |
| Controller    | "Interaksi apa yang terjadi?"          |
| Visual Engine | "Bagaimana visual berperilaku?"        |
| Renderer      | "Bagaimana visual digambar?"           |
| React UI      | "Apa yang dilihat dan dikontrol user?" |

Jika sebuah module mulai menjawab pertanyaan milik layer lain, arsitektur harus ditinjau kembali.

---

# 24. Performance Architecture

Real-time loop harus dipisahkan dari React rendering cycle.

Konsep:

```text
Camera / Tracking Loop
          ↓
Interaction Data
          ↓
Visual Simulation Loop
          ↓
GPU Rendering Loop
```

React hanya melakukan update ketika application-level state memang berubah.

Contoh yang tidak diinginkan:

```text
60 FPS
 ↓
setReactState()
 ↓
React re-render
 ↓
60 FPS
```

untuk setiap particle atau landmark.

Sebaliknya:

```text
60 FPS
 ↓
Visual Engine
 ↓
GPU
```

sedangkan React menerima state tingkat tinggi seperti:

```text
gesture = OPEN_PALM
mode = AURORA
```

---

# 25. Error Handling Architecture

Sistem harus menangani kondisi:

```text
Camera unavailable
Camera permission denied
No hand detected
Hand temporarily lost
Multiple hands
Low confidence
Tracking failure
Unsupported browser
Rendering failure
```

Contoh:

```text
Camera Permission Denied
        ↓
UI Error State
        ↓
User Instruction
```

Kegagalan satu komponen tidak boleh menyebabkan seluruh aplikasi crash jika dapat ditangani dengan graceful fallback.

---

# 26. Two-Hand Extension

Two-hand interaction bukan prioritas MVP tetapi arsitektur harus memungkinkan penambahan di masa depan.

Informasi yang dapat digunakan:

```text
Hand A
Hand B
   ↓
Distance
Midpoint
Relative Position
Relative Velocity
Combined Gesture
```

Contoh:

```text
Hands move apart
        ↓
Expand particle field

Hands move together
        ↓
Contract particle field
```

Two-hand logic harus ditambahkan sebagai extension, bukan memaksa arsitektur MVP menjadi kompleks sejak awal.

---

# 27. Backend Boundary

Arsitektur utama tidak memerlukan backend untuk computer vision real-time.

```text
USER DEVICE
├── Camera
├── MediaPipe
├── Gesture Recognition
├── Interaction
└── Rendering

SERVER
└── Static Web Application
```

Backend hanya dipertimbangkan jika kebutuhan masa depan memerlukan:

* authentication
* user profiles
* saved configurations
* analytics
* cloud processing
* multiplayer
* persistent data

Backend tidak boleh ditambahkan hanya karena "web app biasanya menggunakan backend".

---

# 28. Deployment Architecture

Target deployment:

```text
Git Repository
      ↓
Web Hosting
      ↓
HTTPS
      ↓
Browser
      ↓
Camera Permission
      ↓
Client-side Application
```

HTTPS diperlukan agar browser dapat menggunakan fitur kamera pada deployment publik.

Development:

```text
localhost
```

Production:

```text
Public HTTPS URL
```

---

# 29. Architectural Rules

1. React menangani UI, bukan particle simulation.
2. MediaPipe menangani hand tracking, bukan business interaction.
3. Gesture recognition merupakan custom application logic.
4. Interaction Controller menjadi penghubung CV dan visual.
5. Visual Engine tidak bergantung pada React UI.
6. Rendering loop tidak boleh dipaksa mengikuti React re-render.
7. Raw landmarks tidak boleh tersebar ke seluruh aplikasi.
8. Gunakan typed data structures untuk komunikasi antar-layer.
9. Tambahkan dependency baru hanya jika memiliki kebutuhan yang jelas.
10. Backend bukan bagian dari MVP.
11. Computer vision real-time diproses di client.
12. Setiap module harus memiliki satu tanggung jawab utama.

---

# 30. Architecture Goal

Arsitektur final harus memungkinkan sistem berkembang dari:

```text
MVP
Camera
+
Hand Tracking
+
Simple Gesture
+
Simple Particle
```

menjadi:

```text
Full Experience
Camera
+
Multi-Hand Tracking
+
Gesture
+
Movement
+
Interaction State
+
Advanced Particle Simulation
+
Aurora
+
Heart
+
WebGL
+
Advanced UI
```

tanpa harus membangun ulang keseluruhan aplikasi.

Prinsip utamanya:

> **Computer Vision membaca tangan. Interaction Layer memahami maksud. Visual Engine menciptakan respons. React mengatur pengalaman pengguna. Renderer menggambar visual.**

---

# 05 — Development Roadmap

## 1. Tujuan Dokumen

Dokumen ini mendefinisikan urutan pengembangan HandVerse dari project kosong hingga menjadi aplikasi web interaktif yang dapat digunakan dan dipublikasikan.

Roadmap digunakan sebagai:

* urutan kerja development,
* checklist progress,
* acuan ketika bekerja dengan AI coding assistant,
* batasan agar development tidak melompat terlalu jauh,
* acuan testing setiap fase.

Prinsip utama:

> **Bangun pipeline input terlebih dahulu, kemudian interpretation, kemudian interaction, lalu visual complexity dan polish.**

---

# 2. Development Strategy

HandVerse dikembangkan secara incremental.

Tidak menggunakan pendekatan:

```text
Build everything
    ↓
Hope everything works
```

Tetapi:

```text
Build small component
        ↓
Test
        ↓
Integrate
        ↓
Test again
        ↓
Move to next component
```

Setiap fase harus menghasilkan sesuatu yang dapat diverifikasi.

---

# 3. Overall Roadmap

Urutan utama:

```text
Phase 0  — Project Foundation
Phase 1  — Application Shell
Phase 2  — Camera Pipeline
Phase 3  — Hand Tracking
Phase 4  — Landmark & Feature Pipeline
Phase 5  — Gesture Recognition
Phase 6  — Movement & Temporal Smoothing
Phase 7  — Interaction Controller
Phase 8  — Visual Engine Foundation
Phase 9  — Gesture Visual Effects
Phase 10 — UI/UX Integration
Phase 11 — Performance Optimization
Phase 12 — Testing & Stabilization
Phase 13 — Deployment
Phase 14 — Advanced Features
```

Tidak semua fase harus memiliki durasi yang sama.

---

# 4. Phase 0 — Project Foundation

## Goal

Membuat project web yang bersih dan siap dikembangkan.

## Tasks

* [ ] Buat project React + TypeScript + Vite.
* [ ] Konfigurasi package manager.
* [ ] Konfigurasi Tailwind.
* [ ] Konfigurasi shadcn/ui jika diperlukan.
* [ ] Konfigurasi ESLint.
* [ ] Konfigurasi Prettier.
* [ ] Inisialisasi Git.
* [ ] Buat repository GitHub.
* [ ] Buat struktur folder awal.
* [ ] Pastikan development server berjalan.

## Expected Structure

```text
src/
├── app/
├── components/
├── cv/
├── interaction/
├── engine/
├── rendering/
├── hooks/
├── types/
└── lib/
```

## Output

Project dapat dijalankan menggunakan development server.

## Acceptance Criteria

```text
npm run dev
```

berhasil menjalankan aplikasi tanpa error.

---

# 5. Phase 1 — Application Shell

## Goal

Membuat kerangka aplikasi sebelum memasukkan Computer Vision.

## Tasks

* [ ] Buat App root.
* [ ] Buat landing/start screen.
* [ ] Buat experience screen.
* [ ] Buat basic navigation/state.
* [ ] Buat layout utama.
* [ ] Buat basic design system.
* [ ] Buat reusable Button.
* [ ] Buat basic status component.
* [ ] Buat placeholder visual area.

## Output

Aplikasi sudah memiliki alur:

```text
Landing
   ↓
Start
   ↓
Experience
```

Belum membutuhkan camera atau MediaPipe.

## Acceptance Criteria

* User dapat berpindah dari landing ke experience.
* Layout tidak rusak.
* Tidak ada dependency yang belum diperlukan.

---

# 6. Phase 2 — Camera Pipeline

## Goal

Membuat browser dapat menggunakan kamera secara aman.

## Tasks

* [ ] Implement camera hook/module.
* [ ] Request camera permission.
* [ ] Start MediaStream.
* [ ] Display video.
* [ ] Stop stream.
* [ ] Handle permission denied.
* [ ] Handle unavailable camera.
* [ ] Handle stream error.
* [ ] Cleanup stream ketika component unmount.

## Output

Camera preview bekerja secara mandiri.

## Acceptance Criteria

```text
Start
 ↓
Permission
 ↓
Camera Active
 ↓
Video Preview
```

dan:

```text
Stop
 ↓
Camera Stream Closed
```

---

# 7. Phase 3 — Hand Tracking

## Goal

Menghubungkan camera dengan MediaPipe.

## Tasks

* [ ] Integrasikan MediaPipe.
* [ ] Kirim video frame ke hand tracker.
* [ ] Dapatkan hand landmarks.
* [ ] Handle no-hand condition.
* [ ] Handle tracking loss.
* [ ] Handle confidence.
* [ ] Buat typed landmark structure.
* [ ] Buat tracking status.

## Output

Aplikasi dapat mengetahui:

```text
Hand detected
21 landmarks
Tracking status
```

## Debug Output

Minimal:

```text
Hand: detected
Landmarks: 21
```

## Acceptance Criteria

* Tangan dapat dideteksi secara real-time.
* Landmark berubah ketika tangan bergerak.
* Tidak crash ketika tangan hilang.

---

# 8. Phase 4 — Landmark & Feature Pipeline

## Goal

Mengubah landmark mentah menjadi data yang berguna.

## Tasks

* [ ] Buat landmark type.
* [ ] Buat hand center calculation.
* [ ] Buat finger state calculation.
* [ ] Buat distance calculation.
* [ ] Buat angle calculation jika diperlukan.
* [ ] Buat hand openness calculation.
* [ ] Buat normalized coordinates.
* [ ] Pisahkan geometry utility dari gesture logic.

## Output

Pipeline:

```text
21 Landmarks
      ↓
Feature Extraction
      ↓
Hand Features
```

Contoh data konseptual:

```text
HandFeatures {
    center
    fingers
    openness
    angles
    distances
}
```

## Acceptance Criteria

* Feature extraction tidak bergantung pada React UI.
* Utility dapat diuji secara terpisah.
* Data memiliki tipe yang jelas.

---

# 9. Phase 5 — Gesture Recognition

## Goal

Membuat sistem mengenali gesture dasar.

## Development Order

Jangan membuat semua gesture sekaligus.

Urutan:

```text
1. Open Palm
2. Fist
3. Point
4. Peace
5. Thumbs Up
6. Love
```

## Tasks

* [ ] Implement finger-state logic.
* [ ] Implement Open Palm.
* [ ] Implement Fist.
* [ ] Implement Point.
* [ ] Implement Peace.
* [ ] Implement Thumbs Up.
* [ ] Implement Love.
* [ ] Buat gesture enum/type.
* [ ] Buat confidence/result structure.
* [ ] Test setiap gesture secara manual.

## Output

Contoh:

```text
Input:
21 landmarks

Output:
{
    gesture: OPEN_PALM,
    confidence: 0.91
}
```

## Acceptance Criteria

Setiap gesture dapat:

* dikenali,
* dibedakan dari gesture lain,
* memberikan result yang konsisten dalam kondisi normal.

---

# 10. Phase 6 — Movement Detection

## Goal

Menambahkan informasi gerakan tangan.

## Tasks

* [ ] Simpan posisi frame sebelumnya.
* [ ] Hitung delta position.
* [ ] Hitung velocity.
* [ ] Tentukan direction.
* [ ] Deteksi stationary.
* [ ] Deteksi fast/slow jika diperlukan.
* [ ] Tambahkan movement type.

## Pipeline

```text
Current Position
       +
Previous Position
       ↓
Delta
       ↓
Velocity
       ↓
Movement
```

## Output

Contoh:

```text
movement:
    direction = RIGHT
    speed = FAST
```

## Acceptance Criteria

* Gerakan kiri/kanan dapat dibedakan.
* Gerakan atas/bawah dapat dideteksi.
* Noise kecil tidak dianggap sebagai movement besar.

---

# 11. Phase 7 — Temporal Smoothing

## Goal

Membuat hasil gesture dan movement stabil.

## Tasks

* [ ] Buat history buffer.
* [ ] Implement confidence threshold.
* [ ] Implement minimum stable duration.
* [ ] Implement gesture transition.
* [ ] Handle tracking loss.
* [ ] Test gesture flickering.

## Pipeline

```text
Raw Detection
      ↓
History
      ↓
Stability Check
      ↓
Stable Gesture
```

## Acceptance Criteria

Gesture tidak berubah hanya karena satu atau beberapa frame noisy.

Contoh:

```text
OPEN
OPEN
FIST
OPEN
OPEN
```

tidak langsung menghasilkan:

```text
OPEN → FIST → OPEN
```

jika FIST tidak cukup stabil.

---

# 12. Phase 8 — Interaction Controller

## Goal

Menyatukan hasil Computer Vision menjadi interaction state.

## Input

```text
Gesture
Movement
Position
Confidence
Tracking State
```

## Output

```text
Interaction State
```

## Tasks

* [ ] Buat interaction types.
* [ ] Buat state definitions.
* [ ] Buat transition logic.
* [ ] Hubungkan gesture ke visual state.
* [ ] Pisahkan event dan continuous state.
* [ ] Handle no-hand.
* [ ] Handle invalid/uncertain detection.

## Mapping Awal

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

## Acceptance Criteria

Interaction Controller dapat menghasilkan state yang konsisten tanpa bergantung pada rendering engine.

---

# 13. Phase 9 — Visual Engine Foundation

## Goal

Membangun visual engine sebelum menghubungkannya dengan semua gesture.

## Development Order

Mulai dari visual paling sederhana.

```text
Basic Render
   ↓
Particle
   ↓
Particle Movement
   ↓
Particle Target
   ↓
Particle Behaviors
```

## Tasks

* [ ] Pilih rendering path awal.
* [ ] Buat render loop.
* [ ] Buat particle data structure.
* [ ] Buat particle initialization.
* [ ] Buat position update.
* [ ] Buat velocity update.
* [ ] Buat rendering.
* [ ] Buat particle count configuration.

## Output

Visual particle dasar dapat berjalan tanpa gesture.

## Acceptance Criteria

* Particle tampil.
* Particle bergerak.
* Rendering stabil.
* Visual engine tidak bergantung pada React re-render setiap frame.

---

# 14. Phase 10 — Basic Interaction Visual

## Goal

Menghubungkan Interaction Controller dengan Visual Engine.

Jangan langsung membuat enam visual kompleks.

Mulai:

```text
Gesture
  ↓
Particle Behavior
```

## Tasks

* [ ] Connect AURORA state.
* [ ] Connect COLLAPSE state.
* [ ] Connect FOLLOW state.
* [ ] Connect DUAL_STREAM state.
* [ ] Connect BURST event.
* [ ] Connect HEART state.

## Development Order

### Step 1

```text
POINT → FOLLOW
```

### Step 2

```text
FIST → COLLAPSE
```

### Step 3

```text
THUMBS_UP → BURST
```

### Step 4

```text
OPEN_PALM → AURORA
```

### Step 5

```text
PEACE → DUAL_STREAM
```

### Step 6

```text
LOVE → HEART
```

Urutan dapat berubah jika hasil eksperimen menunjukkan dependency berbeda.

---

# 15. Phase 11 — Signature Visual Effects

## Goal

Meningkatkan visual dari prototype menjadi signature experience.

## Aurora

Tasks:

* [ ] Flow movement.
* [ ] Position response.
* [ ] Intensity control.
* [ ] Smooth transition.

## Collapse

Tasks:

* [ ] Attraction.
* [ ] Target center.
* [ ] Compression.
* [ ] Recovery.

## Follow

Tasks:

* [ ] Target tracking.
* [ ] Inertia.
* [ ] Distance-based behavior.
* [ ] Smooth movement.

## Dual Stream

Tasks:

* [ ] Two stream targets.
* [ ] Flow direction.
* [ ] Dynamic response.

## Burst

Tasks:

* [ ] Burst trigger.
* [ ] Explosion velocity.
* [ ] Particle dispersion.
* [ ] Recovery.

## Heart

Tasks:

* [ ] Heart curve.
* [ ] Target generation.
* [ ] Particle assignment.
* [ ] Formation.
* [ ] Hold.
* [ ] Dispersion.

## Acceptance Criteria

Setiap effect:

* dapat dipicu,
* memiliki karakter visual yang berbeda,
* merespons input,
* memiliki transition,
* tidak menyebabkan crash,
* tetap memiliki performance yang dapat diterima.

---

# 16. Phase 12 — UI/UX Integration

## Goal

Mengubah prototype teknis menjadi aplikasi yang nyaman digunakan.

## Tasks

* [ ] Polish landing screen.
* [ ] Polish start experience.
* [ ] Camera preview.
* [ ] Gesture indicator.
* [ ] Tracking status.
* [ ] Error states.
* [ ] Control panel.
* [ ] Debug panel.
* [ ] Presentation mode.
* [ ] Responsive layout.
* [ ] Loading states.
* [ ] Transition animations.

## UI Animation

Gunakan Motion untuk:

* panel transition,
* fade,
* scale,
* modal,
* status change,
* micro-interactions.

Jangan menggunakan React UI animation untuk particle simulation.

---

# 17. Phase 13 — Performance Optimization

## Goal

Memastikan aplikasi tetap responsive pada perangkat nyata.

Optimasi dilakukan berdasarkan profiling, bukan asumsi.

## Metrics

Minimal monitor:

```text
FPS
Frame time
Particle count
Hand tracking latency
CPU usage
GPU behavior
Memory usage
```

## Tasks

* [ ] Measure baseline FPS.
* [ ] Measure particle performance.
* [ ] Measure CV processing.
* [ ] Identify bottleneck.
* [ ] Reduce unnecessary allocations.
* [ ] Optimize render loop.
* [ ] Optimize particle count.
* [ ] Reduce unnecessary React updates.
* [ ] Test multiple browsers.

## Important Rule

Jangan langsung menambahkan:

* Web Worker,
* shader kompleks,
* PixiJS,
* custom optimization layer,

sebelum bottleneck benar-benar diketahui.

---

# 18. Phase 14 — Testing & Stabilization

## Goal

Memastikan aplikasi stabil sebelum deployment.

## Functional Testing

Test:

* [ ] Camera permission.
* [ ] Camera denied.
* [ ] Camera unavailable.
* [ ] No hand.
* [ ] One hand.
* [ ] Hand leaves frame.
* [ ] Gesture transition.
* [ ] Movement.
* [ ] Burst trigger.
* [ ] Visual transition.
* [ ] Stop/start camera.

## Gesture Testing

Setiap gesture diuji dalam kondisi:

```text
Normal
Fast movement
Slow movement
Near camera
Far from camera
Partially outside frame
Different hand orientation
```

## Browser Testing

Minimal target:

* Chrome/Chromium-based browser.
* Browser lain jika memungkinkan.

## Device Testing

Minimal:

* Development laptop.
* One lower-performance device if available.

---

# 19. Phase 15 — Deployment

## Goal

Mempublikasikan HandVerse sebagai website yang dapat diakses melalui internet.

## Tasks

* [ ] Production build.
* [ ] Fix build errors.
* [ ] Configure environment if needed.
* [ ] Push final code.
* [ ] Deploy to Vercel.
* [ ] Verify HTTPS.
* [ ] Test camera permission on deployed site.
* [ ] Test production performance.
* [ ] Test refresh/reload.
* [ ] Verify assets.
* [ ] Verify responsive layout.

## Deployment Flow

```text
GitHub
   ↓
Vercel
   ↓
HTTPS
   ↓
Browser
   ↓
Camera Permission
   ↓
HandVerse
```

## Acceptance Criteria

Website dapat dibuka melalui public URL dan camera interaction berjalan di production environment.

---

# 20. Phase 16 — Advanced Features

Advanced features hanya dikerjakan setelah MVP stabil.

Potential features:

### Two-Hand Interaction

* [ ] Two-hand detection.
* [ ] Hand distance.
* [ ] Midpoint.
* [ ] Relative movement.
* [ ] Combined gestures.

### Advanced Visuals

* [ ] Custom shaders.
* [ ] More advanced particle simulation.
* [ ] GPU optimization.
* [ ] Complex fluid-like effects.

### Interaction Customization

* [ ] User-configurable gesture mapping.
* [ ] Visual presets.
* [ ] Sensitivity settings.

### Performance

* [ ] Web Worker.
* [ ] More efficient CV pipeline.
* [ ] Advanced GPU pipeline.

---

# 21. Development Milestones

Milestone digunakan untuk mengetahui posisi project tanpa melihat setiap task satu per satu.

## M0 — Project Ready

```text
React
TypeScript
Vite
Git
```

Project dapat berjalan.

---

## M1 — Camera Ready

```text
Browser
  ↓
Camera
  ↓
Video
```

Camera pipeline stabil.

---

## M2 — Vision Ready

```text
Camera
  ↓
MediaPipe
  ↓
21 Landmarks
```

Hand tracking stabil.

---

## M3 — Understanding Ready

```text
Landmarks
  ↓
Features
  ↓
Gesture
  ↓
Movement
```

Computer Vision pipeline sudah menghasilkan informasi yang dapat digunakan aplikasi.

---

## M4 — Interaction Ready

```text
Gesture
  ↓
Interaction Controller
  ↓
State
```

Application dapat memahami input pengguna.

---

## M5 — Visual Ready

```text
State
  ↓
Particle Engine
  ↓
Visual Response
```

Visual dapat dikontrol oleh gesture.

---

## M6 — Experience Ready

```text
Camera
+
CV
+
Interaction
+
Visual
+
UI
```

Aplikasi sudah dapat digunakan sebagai pengalaman interaktif.

---

## M7 — Production Ready

```text
Stable
+
Optimized
+
Tested
+
Deployed
```

HandVerse siap dipublikasikan.

---

# 22. Development Rules

## Rule 1 — Jangan Skip Foundation

Jangan membuat visual kompleks sebelum camera dan CV pipeline bekerja.

---

## Rule 2 — Satu Masalah pada Satu Waktu

Jika hand tracking belum stabil, jangan sekaligus mengubah particle engine.

Pisahkan debugging:

```text
Camera problem
≠
CV problem
≠
Gesture problem
≠
Visual problem
```

---

## Rule 3 — Setiap Phase Harus Bisa Diverifikasi

Sebelum pindah fase, harus ada bukti bahwa fase sebelumnya bekerja.

Contoh:

```text
Phase 3
Hand tracking works
        ↓
Phase 4
Feature extraction
```

---

## Rule 4 — Jangan Overengineering

Jangan menambahkan teknologi hanya karena teknologi tersebut tersedia.

Contoh:

```text
Need not proven
      ↓
Do not add
```

---

## Rule 5 — Profile Before Optimization

Jika performance bermasalah:

```text
Measure
  ↓
Find bottleneck
  ↓
Optimize
  ↓
Measure again
```

Bukan:

```text
Performance feels slow
  ↓
Add Web Worker
  ↓
Add Zustand
  ↓
Add shader
  ↓
Hope it improves
```

---

# 23. AI-Assisted Development Workflow

Karena HandVerse akan dikembangkan dengan bantuan AI coding assistant, setiap AI harus mengikuti workflow:

```text
Read documentation
        ↓
Understand current phase
        ↓
Inspect existing code
        ↓
Identify smallest required change
        ↓
Implement
        ↓
Run/check
        ↓
Explain changes
        ↓
Update documentation if necessary
```

AI tidak boleh langsung membuat ulang project hanya karena menemukan pendekatan yang berbeda.

---

# 24. AI Task Boundary

Ketika meminta AI mengerjakan sesuatu, task sebaiknya spesifik.

Contoh task yang baik:

> “Implement `useCamera.ts` untuk meminta webcam permission, mengembalikan video stream, menyediakan start/stop, dan menangani permission denied. Jangan mengubah arsitektur file lain.”

Contoh task yang terlalu besar:

> “Buat semua camera, MediaPipe, gesture, particle, dan UI sekaligus.”

Task kecil lebih mudah:

* diuji,
* di-debug,
* direview,
* di-revert,
* dipahami.

---

# 25. Git Milestones

Commit sebaiknya mengikuti milestone atau perubahan yang jelas.

Contoh:

```text
feat: initialize React TypeScript project
feat: add camera pipeline
feat: add hand tracking
feat: add landmark feature extraction
feat: add gesture recognition
feat: add movement detection
feat: add interaction controller
feat: add particle engine
feat: add gesture visual effects
feat: add presentation mode
perf: optimize particle rendering
fix: handle camera permission error
fix: stabilize gesture transition
```

Commit tidak harus selalu satu phase penuh.

---

# 26. Recommended Working Cycle

Untuk setiap development session:

```text
1. Tentukan task
        ↓
2. Baca dokumentasi terkait
        ↓
3. Inspect existing code
        ↓
4. Implement task kecil
        ↓
5. Run application
        ↓
6. Test behavior
        ↓
7. Fix issue
        ↓
8. Commit
        ↓
9. Update documentation jika diperlukan
```

---

# 27. Current Development Starting Point

Jika project benar-benar dimulai dari nol, urutan kerja yang direkomendasikan adalah:

```text
CURRENT
   ↓
Phase 0
Project Foundation
   ↓
Phase 1
Application Shell
   ↓
Phase 2
Camera
   ↓
Phase 3
MediaPipe
   ↓
Phase 4
Feature Extraction
   ↓
Phase 5
Gesture Recognition
   ↓
Phase 6
Movement
   ↓
Phase 7
Interaction Controller
   ↓
Phase 8
Particle Engine
   ↓
Phase 9
Visual Effects
   ↓
Phase 10
UI/UX
   ↓
Phase 11
Optimization
   ↓
Phase 12
Testing
   ↓
Phase 13
Deployment
```

---

# 28. Definition of Project Completion

HandVerse mencapai **Version 1.0** ketika:

* [ ] Website dapat diakses secara public.
* [ ] Camera dapat digunakan melalui browser.
* [ ] Hand tracking bekerja.
* [ ] 21 landmarks dapat diproses.
* [ ] Gesture recognition bekerja.
* [ ] Movement detection bekerja.
* [ ] Temporal smoothing bekerja.
* [ ] Interaction Controller bekerja.
* [ ] Particle engine bekerja.
* [ ] Gesture menghasilkan visual response.
* [ ] Aurora bekerja.
* [ ] Collapse bekerja.
* [ ] Follow bekerja.
* [ ] Dual Stream bekerja.
* [ ] Burst bekerja.
* [ ] Heart bekerja.
* [ ] UI polished.
* [ ] Error states ditangani.
* [ ] Performance telah diuji.
* [ ] Production build berhasil.
* [ ] Deployment berhasil.
* [ ] Tidak ada critical bug yang diketahui.

---

# 29. Roadmap Principle

Roadmap HandVerse mengikuti prinsip:

> **Detect → Understand → Control → Render → Polish → Optimize → Deploy**

Bukan:

> **Build beautiful visual first, then try to connect Computer Vision later.**

Urutan ini menjaga agar HandVerse tetap modular dan memungkinkan setiap bagian diuji secara independen sebelum digabungkan menjadi pengalaman interaktif penuh.

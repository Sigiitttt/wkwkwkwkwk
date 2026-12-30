# 04 — Feature Specification

## 1. Tujuan Dokumen

Dokumen ini mendefinisikan fitur-fitur yang akan dimiliki HandVerse, perilaku yang diharapkan, prioritas pengembangan, serta kriteria keberhasilan setiap fitur.

Dokumen ini menjadi acuan ketika:

* merancang UI,
* membuat modul Computer Vision,
* membuat gesture recognition,
* membuat visual interaction,
* melakukan testing,
* menentukan apakah sebuah fitur sudah selesai.

Dokumen ini menjawab:

> **“Apa yang harus bisa dilakukan HandVerse?”**

Detail mengenai struktur sistem dan pembagian modul dijelaskan pada `02_ARCHITECTURE.md`, sedangkan teknologi yang digunakan dijelaskan pada `03_TECHNOLOGY_STACK.md`.

---

# 2. Feature Philosophy

HandVerse memiliki prinsip utama:

> **Hand gesture → Computer Vision → Interpretation → Visual Response**

Setiap fitur harus memberikan hubungan yang jelas antara input pengguna dan respons visual.

Fitur tidak hanya dinilai berdasarkan apakah fitur bekerja, tetapi juga berdasarkan:

* responsiveness,
* stability,
* visual feedback,
* consistency,
* performance,
* usability.

Prioritas utama adalah membuat interaksi terasa **langsung dan natural**, bukan sekadar mendeteksi gesture.

---

# 3. Feature Priority

Fitur dibagi menjadi beberapa tingkat prioritas.

### Priority P0 — Foundation

Fitur yang wajib ada agar aplikasi dapat berjalan.

* Application shell
* Camera access
* Camera permission handling
* Hand tracking
* Landmark extraction
* Basic rendering
* Basic application state

### Priority P1 — Core Interaction

Fitur utama yang menjadi identitas HandVerse.

* Gesture recognition
* Movement detection
* Temporal smoothing
* Interaction controller
* Particle system
* Gesture-based visual effects
* Aurora
* Heart formation
* Burst
* Follow
* Collapse

### Priority P2 — Experience

Fitur yang meningkatkan kualitas penggunaan.

* Gesture status
* Camera preview
* Visual feedback
* Settings
* Debug mode
* Performance indicator
* Start/stop camera
* Responsive layout
* Error states

### Priority P3 — Advanced

Fitur pengembangan lanjutan.

* Two-hand interaction
* More complex visual effects
* Advanced particle behavior
* GPU optimization
* Web Workers
* Custom shaders
* Gesture customization

---

# 4. Application Entry Experience

## 4.1 Landing / Start Screen

Saat pengguna membuka HandVerse, aplikasi menampilkan halaman awal sebelum kamera digunakan.

### Required elements

* Project name / branding
* Short description
* Start interaction button
* Basic explanation of camera requirement
* Optional gesture preview

### Expected behavior

User memilih:

**Start Experience**

→ browser meminta izin kamera
→ kamera aktif
→ hand tracking dimulai.

### Acceptance Criteria

* User dapat memahami fungsi aplikasi tanpa membaca dokumentasi eksternal.
* Tombol Start dapat memulai pengalaman.
* Kamera belum digunakan sebelum user memulai experience.
* Jika kamera gagal diakses, user mendapatkan feedback yang jelas.

---

# 5. Camera Feature

## 5.1 Camera Access

HandVerse menggunakan kamera perangkat sebagai input utama.

### Requirements

* Request camera permission.
* Start camera stream.
* Display camera preview jika diperlukan.
* Stop camera ketika experience dihentikan.
* Handle permission errors.
* Handle unavailable camera.
* Handle unsupported browser.

### Camera states

```text
IDLE
REQUESTING_PERMISSION
ACTIVE
DENIED
UNAVAILABLE
ERROR
STOPPED
```

### Acceptance Criteria

* Kamera dapat digunakan melalui browser.
* Permission request muncul secara normal.
* Aplikasi tidak crash ketika permission ditolak.
* User mendapatkan informasi mengenai masalah kamera.
* Kamera dapat dihentikan dan dijalankan kembali.

---

# 6. Hand Tracking

## 6.1 Hand Detection

HandVerse menggunakan MediaPipe untuk mendeteksi tangan secara real-time.

Output utama:

```text
21 hand landmarks
```

Setiap landmark memiliki informasi posisi.

Konsep data:

```text
x
y
z
```

### Expected behavior

```text
Camera Frame
    ↓
Hand Tracker
    ↓
Hand Detected?
    ↓
21 Landmarks
```

### Acceptance Criteria

* Tangan dapat dideteksi secara real-time.
* Landmark tersedia ketika tangan terdeteksi.
* Tidak ada tangan tetap dianggap sebagai kondisi valid.
* Tracking tidak menyebabkan aplikasi crash ketika tangan keluar frame.

---

# 7. Landmark Visualization

Fitur ini terutama digunakan untuk development dan debugging.

Ketika debug mode aktif, aplikasi dapat menampilkan:

* landmark points,
* hand connections,
* hand bounding area,
* hand center,
* gesture result,
* confidence,
* movement direction.

Contoh:

```text
Hand
 ├── Landmarks
 ├── Center
 ├── Gesture
 ├── Confidence
 └── Movement
```

### Acceptance Criteria

* Developer dapat melihat apakah landmark tracking bekerja.
* Visualisasi tidak mengganggu rendering utama ketika debug mode dimatikan.
* Debug visualization dapat diaktifkan/dimatikan.

---

# 8. Feature Extraction

Landmark mentah tidak langsung digunakan untuk menentukan gesture.

HandVerse mengubah landmark menjadi fitur yang lebih bermakna.

Contoh fitur:

```text
Finger states
Finger angles
Palm orientation
Hand center
Finger distances
Hand openness
Normalized position
```

### Contoh

```text
21 landmarks
      ↓
Feature Extraction
      ↓
Finger State
Hand Center
Angles
Distances
Orientation
```

Feature extraction harus bersifat reusable agar dapat digunakan oleh beberapa gesture sekaligus.

### Acceptance Criteria

* Feature extraction tidak bergantung pada UI.
* Fitur dapat digunakan oleh gesture recognition dan movement detection.
* Data memiliki struktur TypeScript yang jelas.

---

# 9. Gesture Recognition

Gesture recognition bertugas menerjemahkan posisi landmark menjadi gesture.

Pada versi awal, sistem menggunakan **rule-based geometric recognition**.

Gesture tidak ditentukan berdasarkan nama visual semata, tetapi berdasarkan karakteristik geometris tangan.

---

# 10. Initial Gesture Set

Gesture awal HandVerse:

| Gesture   | Visual Response   |
| --------- | ----------------- |
| Open Palm | Aurora Mode       |
| Fist      | Particle Collapse |
| Point     | Particle Follow   |
| Peace     | Dual Stream       |
| Thumbs Up | Particle Burst    |
| Love      | Heart Formation   |

Gesture recognition menghasilkan semantic state, bukan langsung mengontrol particle.

Contoh:

```text
Landmarks
    ↓
Feature Extraction
    ↓
Gesture Recognition
    ↓
"OPEN_PALM"
    ↓
Interaction Controller
    ↓
"AURORA"
```

Dengan demikian gesture logic tetap terpisah dari visual engine.

---

# 11. Open Palm

## Input

Tangan terbuka dengan sebagian besar jari dalam posisi extended.

## Output

```text
AURORA
```

Visual menjadi aurora-like flow.

### Expected behavior

* Aurora muncul secara smooth.
* Posisi tangan memengaruhi posisi/arah visual.
* Gerakan tangan dapat memengaruhi flow.
* Visual tidak langsung berpindah secara kasar.

### Acceptance Criteria

* Open Palm dapat dikenali secara konsisten.
* Aurora aktif setelah gesture cukup stabil.
* Perubahan posisi tangan memengaruhi visual.

---

# 12. Fist

## Input

Tangan mengepal.

## Output

```text
COLLAPSE
```

Particle bergerak menuju titik pusat atau target tertentu.

### Expected behavior

```text
Free Particles
      ↓
Attraction
      ↓
Compression
      ↓
Collapse
```

### Acceptance Criteria

* Fist dapat dikenali.
* Particle bergerak menuju target.
* Transition tidak menghasilkan visual yang patah-patah.

---

# 13. Point

## Input

Satu jari utama menunjuk.

## Output

```text
FOLLOW
```

Particle mengikuti posisi tangan atau titik jari yang relevan.

### Expected behavior

* Target mengikuti pergerakan tangan.
* Particle memiliki inertia.
* Particle tidak langsung teleport ke target.
* Gerakan cepat menghasilkan respons yang tetap smooth.

### Acceptance Criteria

* Point dapat dibedakan dari Open Palm dan Fist.
* Target bergerak mengikuti tangan.
* Particle tetap stabil pada pergerakan cepat.

---

# 14. Peace

## Input

Gesture dua jari.

## Output

```text
DUAL_STREAM
```

Particle membentuk dua aliran visual.

### Expected behavior

* Dua stream memiliki hubungan dengan posisi tangan/jari.
* Movement dapat memengaruhi arah stream.
* Transition dari gesture lain tetap smooth.

### Acceptance Criteria

* Peace dapat dikenali.
* Dua stream muncul secara konsisten.
* Stream merespons perubahan posisi tangan.

---

# 15. Thumbs Up

## Input

Ibu jari extended dengan konfigurasi jari lainnya relatif tertutup.

## Output

```text
BURST
```

Particle melakukan efek ledakan/dispersi.

### Expected behavior

```text
Stable State
    ↓
Burst Trigger
    ↓
Particle Explosion
    ↓
Dispersion
    ↓
Recovery
```

Burst sebaiknya diperlakukan sebagai **event/effect**, bukan hanya state permanen.

### Acceptance Criteria

* Burst tidak dipicu berkali-kali secara tidak terkendali.
* Gesture yang ditahan tidak menyebabkan ledakan setiap frame.
* Setelah burst selesai, sistem dapat kembali ke state visual yang sesuai.

---

# 16. Love Gesture

## Input

Gesture love yang didefinisikan oleh konfigurasi landmark yang digunakan HandVerse.

## Output

```text
HEART
```

Particle membentuk simbol hati.

### Expected behavior

```text
Free Particles
      ↓
Transition
      ↓
Heart Formation
      ↓
Hold
      ↓
Dispersion
```

### Acceptance Criteria

* Gesture dapat dikenali dengan stabil.
* Particle dapat membentuk heart shape.
* Formation berlangsung secara smooth.
* Particle dapat kembali ke kondisi normal.

---

# 17. Movement Detection

Gesture hanya menjelaskan **bentuk tangan**.

Movement detection menjelaskan **bagaimana tangan bergerak**.

Contoh:

```text
Position(t)
Position(t-1)
      ↓
Delta
      ↓
Velocity
      ↓
Direction
```

Movement information dapat berupa:

```text
LEFT
RIGHT
UP
DOWN
FORWARD
BACKWARD
CIRCULAR
STATIONARY
FAST
SLOW
```

Tidak semua kategori harus langsung digunakan pada MVP.

---

# 18. Position Interaction

Posisi tangan pada frame digunakan untuk mengontrol posisi visual.

Contoh:

```text
Hand X → Visual X
Hand Y → Visual Y
```

Namun mapping tidak harus satu-to-one.

Sistem dapat menggunakan:

* normalized coordinates,
* smoothing,
* scaling,
* offset,
* inertia.

Tujuannya agar visual terasa natural.

### Acceptance Criteria

* Pergerakan tangan menghasilkan perubahan visual yang terlihat.
* Tidak terjadi jitter berlebihan.
* Posisi tangan di edge kamera tetap ditangani dengan aman.

---

# 19. Temporal Smoothing

Gesture recognition tidak boleh langsung mengganti state berdasarkan satu frame.

Contoh masalah:

```text
OPEN_PALM
OPEN_PALM
FIST
OPEN_PALM
FIST
```

Jika langsung digunakan, visual akan flicker.

HandVerse menggunakan temporal smoothing.

Konsep:

```text
Raw Gesture
     ↓
History
     ↓
Confidence / Stability
     ↓
Stable Gesture
```

Parameter yang dapat digunakan:

* confidence threshold,
* minimum hold duration,
* history length,
* transition delay.

### Acceptance Criteria

* Gesture tidak mudah flicker.
* Pergantian state terasa smooth.
* Noise dari beberapa frame tidak langsung mengubah state.

---

# 20. Interaction State Machine

Interaction Controller mengelola state visual.

State awal:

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

Contoh:

```text
IDLE
 ↓
TRACKING
 ↓
OPEN_PALM
 ↓
AURORA
```

Contoh perubahan:

```text
AURORA
   ↓
FIST
   ↓
COLLAPSE
```

State transition harus dikontrol oleh Interaction Controller, bukan langsung oleh UI atau gesture module.

---

# 21. No-Hand Behavior

Ketika tangan tidak ditemukan:

```text
NO HAND
```

aplikasi tidak boleh langsung crash atau reset secara kasar.

Behavior yang diharapkan:

* visual dapat tetap berjalan,
* visual dapat masuk idle,
* visual dapat fade,
* atau particle mempertahankan momentum.

Behavior final dapat dipilih ketika visual engine mulai dibuat.

### Acceptance Criteria

* Tidak ada error ketika tangan keluar frame.
* Visual transition tetap smooth.
* Sistem dapat kembali tracking ketika tangan muncul lagi.

---

# 22. Particle System

Particle system merupakan salah satu komponen visual utama.

Particle minimal memiliki konsep:

```text
Position
Velocity
Acceleration
Size
Opacity
Age
Lifetime
Target
```

Particle behavior:

```text
Follow
Attract
Repel
Orbit
Collapse
Explode
Flow
Trail
Disperse
```

Particle simulation berjalan di visual engine, bukan sebagai React component per particle.

---

# 23. Aurora System

Aurora merupakan visual utama untuk Open Palm.

Parameter konseptual:

```text
Position
Width
Height
Flow Direction
Speed
Intensity
Density
Spread
```

Aurora harus memberikan kesan:

* fluid,
* smooth,
* responsive,
* dynamic.

Visual tidak harus berupa simulasi fisika yang kompleks pada versi pertama.

---

# 24. Heart System

Heart system menggunakan target positions berbentuk hati.

Konsep:

```text
Heart Curve
     ↓
Target Positions
     ↓
Particle Assignment
     ↓
Particle Attraction
     ↓
Heart Formation
```

Target heart dapat dibuat menggunakan parametric curve.

Contoh konsep matematis:

```text
x = f(t)
y = g(t)
```

Particle kemudian bergerak menuju posisi target.

---

# 25. Visual Transition

Pergantian gesture tidak boleh menghasilkan pergantian visual yang terlalu abrupt.

Contoh:

```text
AURORA
   ↓
transition
   ↓
FOLLOW
```

Transition dapat menggunakan:

* interpolation,
* easing,
* particle reassignment,
* fade,
* blending,
* velocity transition.

Tujuan:

> **Visual harus terasa berubah, bukan berganti secara kasar.**

---

# 26. UI Features

UI utama terdiri dari beberapa bagian.

### Start Screen

Berisi:

* branding,
* deskripsi singkat,
* Start button.

### Experience UI

Berisi:

* visual utama,
* camera preview,
* current gesture,
* tracking status,
* optional controls.

### Control Panel

Dapat berisi:

* camera toggle,
* debug toggle,
* particle density,
* visual intensity,
* performance display.

### Status Panel

Menampilkan informasi seperti:

```text
Camera: Active
Hand: Detected
Gesture: Open Palm
Confidence: 92%
FPS: 58
```

Status detail dapat disembunyikan pada presentation mode.

---

# 27. Debug Mode

Debug mode ditujukan untuk developer.

Ketika aktif, dapat menampilkan:

```text
FPS
Camera status
Hand detected
Gesture
Confidence
Landmarks
Movement
Current state
Particle count
```

Debug mode tidak boleh menjadi dependency utama visual engine.

---

# 28. Presentation Mode

Presentation mode merupakan mode yang ditujukan untuk demo/portfolio.

Berbeda dengan debug mode.

### Presentation Mode

Menampilkan:

* visual utama,
* minimal UI,
* gesture indicator yang elegan,
* status penting saja.

Tidak menampilkan:

* raw landmarks,
* internal values,
* technical logs,
* excessive debug information.

Tujuannya agar aplikasi terlihat sebagai **produk**, bukan prototype debugging.

---

# 29. Settings

Settings awal bersifat sederhana.

Contoh:

```text
Camera
Visual Intensity
Particle Density
Debug Mode
Presentation Mode
```

Settings yang belum diperlukan tidak perlu ditambahkan.

Prinsip:

> Jangan membuat configuration untuk parameter yang belum memiliki use case.

---

# 30. Error Handling

HandVerse harus menangani kondisi berikut.

### Camera Permission Denied

Tampilkan informasi:

> Camera access is required to interact with HandVerse.

### Camera Unavailable

Tampilkan:

> No usable camera was detected.

### No Hand

Tampilkan status:

> Show your hand to begin.

### Hand Lost

Visual tidak langsung crash atau reset.

### Unsupported Browser

Tampilkan informasi bahwa browser/perangkat mungkin tidak mendukung fitur tertentu.

### Tracking Error

Sistem harus melakukan graceful recovery jika memungkinkan.

---

# 31. Performance Requirements

Performance merupakan bagian dari fitur, bukan optimasi setelah semuanya selesai.

Target awal:

```text
Minimum target: ~30 FPS
Preferred target: ~60 FPS
```

Target dapat berubah berdasarkan perangkat dan kompleksitas visual.

### Performance principles

* Jangan update React setiap frame.
* Jangan membuat ribuan React components untuk particle.
* Hindari object allocation berlebihan pada render loop.
* Gunakan GPU rendering untuk visual kompleks.
* Gunakan profiling sebelum melakukan optimasi kompleks.
* Visual quality harus tetap mempertimbangkan perangkat pengguna.

---

# 32. Responsive Behavior

Aplikasi harus dapat digunakan pada berbagai ukuran layar desktop.

Minimal:

```text
Desktop
Laptop
Tablet-sized viewport
```

Prioritas awal tetap desktop karena aplikasi membutuhkan webcam dan visual rendering.

Mobile dapat menjadi pengembangan lanjutan jika camera tracking dan performance sudah stabil.

---

# 33. Two-Hand Interaction — Future Feature

Two-hand interaction bukan bagian wajib MVP.

Konsep masa depan:

```text
Left Hand
Right Hand
     ↓
Distance
Midpoint
Relative Movement
     ↓
Combined Interaction
```

Contoh:

```text
Hands Apart
    ↓
Expand Particle Field

Hands Together
    ↓
Contract Particle Field
```

Two-hand support hanya ditambahkan setelah single-hand interaction stabil.

---

# 34. Feature Dependency

Urutan ketergantungan fitur:

```text
Camera
  ↓
Hand Tracking
  ↓
Landmarks
  ↓
Feature Extraction
  ↓
Gesture Recognition
  ↓
Movement Detection
  ↓
Temporal Smoothing
  ↓
Interaction Controller
  ↓
Visual Engine
  ↓
Gesture Effects
  ↓
Advanced UX
```

Visual effect tidak boleh dikembangkan terlalu jauh sebelum input pipeline stabil.

---

# 35. MVP Definition

MVP HandVerse dianggap selesai jika minimal dapat melakukan:

### Input

* [ ] User dapat membuka website.
* [ ] User dapat memulai experience.
* [ ] Camera permission dapat diproses.
* [ ] Camera dapat aktif.
* [ ] Hand dapat dideteksi.
* [ ] 21 landmarks tersedia.

### Interpretation

* [ ] Feature extraction bekerja.
* [ ] Minimal beberapa gesture dapat dikenali.
* [ ] Movement dapat dideteksi.
* [ ] Gesture smoothing bekerja.

### Interaction

* [ ] Interaction Controller bekerja.
* [ ] State visual dapat berubah berdasarkan gesture.

### Visual

* [ ] Particle system bekerja.
* [ ] Minimal satu gesture menghasilkan visual yang berbeda.
* [ ] Visual merespons posisi tangan.
* [ ] Transition tidak terlalu abrupt.

### UX

* [ ] Status tracking terlihat.
* [ ] Error kamera ditangani.
* [ ] Tidak ada crash ketika tangan hilang.
* [ ] Experience dapat dihentikan.

---

# 36. Full Feature Definition

Versi yang dianggap sebagai HandVerse lengkap mencakup:

```text
Camera
   ↓
Hand Tracking
   ↓
Landmarks
   ↓
Feature Extraction
   ↓
Gesture Recognition
   ↓
Movement Detection
   ↓
Temporal Smoothing
   ↓
Interaction Controller
   ↓
State Machine
   ↓
Particle / Visual Engine
   ↓
Aurora
Collapse
Follow
Dual Stream
Burst
Heart
   ↓
Polished UI
   ↓
Presentation Mode
   ↓
Performance Optimization
   ↓
Public Deployment
```

---

# 37. Feature Development Rule

Setiap fitur baru harus menjawab tiga pertanyaan:

### 1. Apa inputnya?

Contoh:

```text
Open Palm
```

### 2. Apa interpretasinya?

```text
AURORA
```

### 3. Apa respons visualnya?

```text
Aurora flow mengikuti posisi dan movement tangan.
```

Jika hubungan antara input dan output tidak jelas, fitur belum memiliki spesifikasi yang cukup.

---

# 38. Definition of Done

Sebuah fitur dianggap selesai apabila:

* behavior sesuai spesifikasi,
* tidak menyebabkan error pada kondisi normal,
* memiliki feedback yang jelas,
* tidak merusak fitur lain,
* memiliki struktur kode yang sesuai arsitektur,
* performanya masih dapat diterima,
* dapat diuji secara manual,
* dan dokumentasinya diperbarui jika behavior berubah.

---

# 39. Core Product Principle

HandVerse bukan sekadar:

> “Website yang bisa mendeteksi tangan.”

HandVerse adalah:

> **Interactive visual system yang menerjemahkan gesture dan movement tangan menjadi respons visual secara real-time.**

Karena itu, keberhasilan fitur diukur dari keseluruhan pipeline:

```text
Physical Input
      ↓
Computer Vision
      ↓
Interpretation
      ↓
Interaction
      ↓
Visual Response
      ↓
User Experience
```

Setiap bagian harus bekerja sebagai satu sistem yang konsisten.

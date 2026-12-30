# HANDVERSE

## Interactive Hand Gesture Visual System

**Document:** 01 — Project Overview
**Status:** Draft v1.0
**Purpose:** Menjadi sumber konteks utama mengenai tujuan, konsep, ruang lingkup, dan arah pengembangan proyek.

---

# 1. Project Identity

**Project Name:** HandVerse

**Project Type:**
Real-time interactive web application berbasis Computer Vision dan generative visual effects.

**Core Concept:**

> HandVerse adalah aplikasi web interaktif yang memungkinkan pengguna mengendalikan visual digital menggunakan bentuk, posisi, dan gerakan tangan yang ditangkap melalui kamera secara real-time.

Pengguna tidak menggunakan mouse atau keyboard sebagai kontrol utama. Tangan pengguna menjadi sebuah **natural visual controller**.

Contoh:

```text
User moves hand
       ↓
Webcam captures hand
       ↓
Hand tracking
       ↓
21 hand landmarks
       ↓
Feature extraction
       ↓
Gesture recognition
       ↓
Interaction controller
       ↓
Visual response
```

---

# 2. Project Vision

HandVerse bertujuan membuat pengalaman interaksi manusia-komputer yang terasa langsung dan visual.

Alih-alih:

```text
Mouse → Button → Action
```

HandVerse menggunakan:

```text
Hand → Gesture / Movement → Visual Response
```

Sistem harus terasa:

* real-time
* responsive
* visual
* immersive
* smooth
* sederhana untuk digunakan
* menarik ketika didemonstrasikan

Target akhirnya adalah sebuah website yang dapat dibuka melalui browser tanpa pengguna harus menginstal Python atau software development environment.

---

# 3. Problem / Motivation

Interaksi pada aplikasi digital umumnya menggunakan perangkat konvensional seperti:

* mouse
* keyboard
* touchscreen

HandVerse mengeksplorasi bentuk interaksi yang lebih natural dengan menggunakan tangan sebagai input.

Project ini menggabungkan tiga area:

```text
Computer Vision
        +
Gesture Interaction
        +
Real-time Generative Visual
```

Computer Vision digunakan untuk memahami posisi tangan.

Gesture recognition digunakan untuk memahami maksud interaksi.

Visual engine digunakan untuk menerjemahkan interaksi tersebut menjadi pengalaman visual.

---

# 4. Main Objective

Tujuan utama proyek adalah membangun sistem web real-time yang mampu:

1. Mengakses kamera pengguna.
2. Mendeteksi tangan pengguna.
3. Melacak 21 landmark tangan.
4. Mengekstraksi fitur geometris dari landmark.
5. Mengenali beberapa gesture tangan.
6. Mendeteksi pergerakan tangan.
7. Mengubah gesture dan movement menjadi interaction state.
8. Mengendalikan particle dan visual effects.
9. Menampilkan visual secara real-time.
10. Menyediakan pengalaman interaktif yang dapat diakses melalui browser.

---

# 5. Target User Experience

Alur penggunaan yang diharapkan:

```text
Open Website
     ↓
Landing / Start Screen
     ↓
User clicks "Start Experience"
     ↓
Browser requests camera permission
     ↓
Camera activated
     ↓
Hand detected
     ↓
User performs gesture
     ↓
System recognizes gesture
     ↓
Visual responds immediately
```

Contoh:

```text
Open Palm
     ↓
Aurora appears

Fist
     ↓
Particles collapse

Point
     ↓
Particles follow hand

Thumbs Up
     ↓
Particle burst

Love Gesture
     ↓
Particles form heart
```

---

# 6. Core Interaction Concept

HandVerse menggunakan tiga jenis input utama:

### 6.1 Hand Shape

Bentuk tangan digunakan untuk menentukan gesture.

Contoh:

```text
OPEN PALM
FIST
POINT
PEACE
THUMBS UP
LOVE
```

### 6.2 Hand Position

Posisi tangan pada area kamera digunakan untuk mengontrol posisi atau parameter visual.

Contoh:

```text
Hand moves left
        ↓
Visual moves left

Hand moves right
        ↓
Visual moves right

Hand moves upward
        ↓
Visual moves upward
```

### 6.3 Hand Movement

Perubahan posisi tangan antar-frame digunakan untuk mendapatkan informasi gerakan.

Contoh:

```text
slow movement
fast movement
left/right movement
up/down movement
circular movement
```

Ketiga input tersebut dapat dikombinasikan:

```text
Gesture
+
Position
+
Movement
        ↓
Interaction
        ↓
Visual Response
```

---

# 7. Initial Gesture Set

Versi awal sistem menggunakan gesture berikut:

| Gesture   | Initial Meaning | Visual Response                   |
| --------- | --------------- | --------------------------------- |
| Open Palm | Aurora Mode     | Aurora / flowing particles        |
| Fist      | Collapse        | Particles collapse toward a point |
| Point     | Follow          | Particles follow index finger     |
| Peace     | Dual Stream     | Two particle streams              |
| Thumbs Up | Burst           | Particle explosion                |
| Love      | Heart           | Particles form heart              |

Gesture set dapat berkembang selama development.

Gesture baru tidak boleh ditambahkan hanya untuk menambah jumlah fitur. Gesture harus mempunyai fungsi interaksi yang jelas.

---

# 8. Initial Visual Effects

Visual utama yang direncanakan:

### 8.1 Aurora

Visual berupa kumpulan particle atau flowing field yang bergerak secara halus.

Dipengaruhi oleh:

* hand position
* movement direction
* movement speed
* intensity
* particle density
* flow direction

### 8.2 Particle Collapse

Particle bergerak menuju titik tertentu ketika pengguna mengepalkan tangan.

### 8.3 Particle Follow

Particle mengikuti posisi tangan atau index finger ketika pengguna melakukan pointing gesture.

### 8.4 Dual Stream

Dua kelompok particle bergerak mengikuti atau merespons gesture Peace.

### 8.5 Particle Burst

Particle melakukan ekspansi cepat dari suatu titik.

### 8.6 Heart Formation

Particle berpindah dari keadaan bebas menuju bentuk hati berdasarkan target position pada heart curve.

---

# 9. Project Scope

## Included

Versi utama proyek mencakup:

* browser-based application
* webcam input
* hand tracking
* 21 hand landmarks
* gesture recognition
* movement detection
* interaction state
* particle system
* aurora effect
* heart formation
* real-time rendering
* responsive UI
* camera permission handling
* public web deployment

---

# 10. Out of Scope for Initial Version

Hal-hal berikut tidak menjadi prioritas versi awal:

* custom deep learning model untuk gesture recognition
* training dataset gesture sendiri
* backend computer vision processing
* database pengguna
* authentication
* cloud GPU
* video upload processing
* social media integration
* multiplayer interaction
* mobile native application

Jika suatu fitur diperlukan di masa depan, fitur tersebut harus ditambahkan melalui perubahan scope yang jelas.

---

# 11. Initial Technical Philosophy

HandVerse dirancang sebagai **client-side real-time application**.

Sebisa mungkin proses berikut dilakukan pada device pengguna:

```text
Camera
Hand Tracking
Feature Extraction
Gesture Recognition
Interaction
Visual Rendering
```

Server terutama digunakan untuk:

```text
Hosting
Static Assets
Application Delivery
```

Video kamera pengguna tidak perlu dikirim ke backend untuk pemrosesan real-time pada arsitektur utama.

---

# 12. Expected Final Architecture

Konsep tingkat tinggi:

```text
                    HANDVERSE
                        │
                        ↓
                    BROWSER
                        │
                 Camera Input
                        │
                        ↓
                 Hand Tracking
                        │
                        ↓
                 21 Landmarks
                        │
                        ↓
              Feature Extraction
                        │
                        ↓
             Gesture Recognition
                        │
                        ↓
             Movement Detection
                        │
                        ↓
             Interaction Controller
                        │
                        ↓
                Visual Engine
                        │
                        ↓
              Particle / Effects
                        │
                        ↓
               GPU Rendering
                        │
                        ↓
                Visual Output
```

Detail implementasi masing-masing layer dijelaskan dalam **02 — Architecture**.

---

# 13. Performance Target

Target awal:

* real-time interaction
* target minimal sekitar 30 FPS
* ideal visual rendering sekitar 60 FPS pada perangkat yang mampu
* gesture response harus terasa cepat
* tidak terjadi perubahan gesture yang berkedip-kedip secara berlebihan
* visual effect harus tetap stabil ketika tangan bergerak

Performance dapat berbeda berdasarkan:

* CPU
* GPU
* browser
* webcam resolution
* jumlah particle
* kompleksitas rendering
* kemampuan device pengguna

Performance optimization merupakan bagian dari tahap akhir development, bukan alasan untuk mengorbankan arsitektur pada tahap awal.

---

# 14. Development Principle

Pengembangan dilakukan secara incremental.

Urutan umum:

```text
Foundation
    ↓
Camera
    ↓
Hand Tracking
    ↓
Landmarks
    ↓
Gesture
    ↓
Movement
    ↓
Interaction
    ↓
Particle
    ↓
Effects
    ↓
UI Polish
    ↓
Optimization
    ↓
Deployment
```

Setiap tahap harus menghasilkan sistem yang dapat diuji sebelum tahap berikutnya dibangun.

Tidak membangun seluruh fitur sekaligus.

---

# 15. Definition of Done

HandVerse dianggap mencapai versi utama apabila:

* website dapat dibuka melalui browser
* kamera dapat digunakan
* tangan dapat dideteksi
* landmark tangan dapat dilacak
* gesture utama dapat dikenali
* movement dapat digunakan sebagai input
* gesture dapat mengubah visual
* particle system berjalan secara real-time
* aurora dapat dikontrol
* heart formation dapat ditampilkan
* UI dapat digunakan dengan baik
* aplikasi cukup stabil untuk demonstrasi
* aplikasi dapat di-deploy secara publik

---

# 16. Project Direction

HandVerse bukan sekadar project "hand detection".

Fokus proyek adalah:

> **Mengubah informasi tangan menjadi bahasa interaksi visual real-time.**

Computer vision merupakan bagian input.

Gesture recognition merupakan bagian interpretasi.

Visual engine merupakan bagian output.

Keseluruhan sistem harus dipandang sebagai satu interactive experience:

```text
SEE
 ↓
UNDERSTAND
 ↓
INTERPRET
 ↓
RESPOND
```

atau:

```text
Hand
 ↓
Computer Vision
 ↓
Gesture
 ↓
Interaction
 ↓
Visual
```

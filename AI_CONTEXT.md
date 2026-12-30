# HandVerse — AI Context & Session State

> **Dokumen ini adalah *living memory* dan catatan pelacak sesi proyek HandVerse.**  
> Dokumen ini diperbarui setiap kali perintah `/end` dijalankan, dan dibaca saat `/start` dimulai.

---

## 📌 Status Terkini
* **Fase Aktif:** Phase 8 / Phase S11 — Solar System Hand Interaction (V1: Hand -> Camera)
* **Milestone Terakhir:** 
  - **Temporal Confirmation & Gesture Hysteresis Architecture Selesai 100%**:
    - **6 Pemetaan Resmi Dipertahankan Utuh**: Open Palm $\rightarrow$ Aurora, Fist $\rightarrow$ Tesseract, Point $\rightarrow$ Romantic, Peace $\rightarrow$ Skokolar System, Thumbs Up $\rightarrow$ Fire Dragon, Love $\rightarrow$ Beating Heart.
    - **Separation of Concerns**: GESTURE SHAPE = Mode Command (Diskrit), HAND POSITION = Continuous Control Input (Kontinu X/Y).
    - **Temporal Stability & Hysteresis**: Gestur baru diperlakukan sebagai `candidateGesture`. Hanya berpindah mode jika kandidat ditahan stabil selama `GESTURE_CONFIRMATION_DURATION_MS: 650ms` (`src/config/interaction.ts`).
    - Fluktuasi sesaat selama menggerakkan tangan untuk mengemudi kamera (misal Open Palm 100-200ms) diabaikan secara otomatis karena reset sebelum 650ms tercapai.
    - Mode tidak dikunci permanen: pengguna tetap bisa berganti ke mode manapun secara sengaja dengan menahan gestur resmi secara mantap selama 650ms.
    - Telemetri debug menampilkan: Active Mode, Detected Gesture, Candidate Gesture, Candidate Duration, Confidence, Mode State (STABLE / SWITCHING).
    - Build produksi Vite & TypeScript 100% sukses tanpa error (exit code 0).
* **Tanggal / Waktu Pembaruan Terakhir:** 2026-09-29 12:15 WIB

---

## 📋 Ringkasan Roadmap & Progress
- [x] Inisialisasi struktur dokumen (`docs/`)
- [x] Pemahaman Dokumen 01 - 05 (`OVERVIEW`, `ARCHITECTURE`, `TECH_STACK`, `FEATURE_SPEC`, `ROADMAP`)
- [x] Ekstraksi & penataan komponen UI Base UI dari user ke `src/components/ui/` (`button`, `card`, `switch`, `slider`, `dialog`, `tooltip`, `tabs`, `badge`) serta `src/lib/utils.ts`
- [x] **Phase 0 — Project Foundation:** Inisialisasi React 18 + TypeScript + Vite 6 + Tailwind CSS v3 di root workspace, verifikasi build 100% lulus tanpa error.
- [x] **Phase 1 — Application Shell:** Landing screen, experience screen, interactive particle canvas, dialog panduan 6 gesture, HUD controls, dan camera viewport PIP terverifikasi live di browser (`http://localhost:5174/`).
- [x] **Phase 2 — Camera Pipeline:** Hook `src/hooks/useCamera.ts` & komponen `src/components/CameraView.tsx` berhasil dibuat, mengelola lifecycle izin webcam, mirrored stream horizontal, penanganan error izin ditolak, dan auto-cleanup saat keluar experience.
- [x] **Phase 3 — Hand Tracking:** MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) terintegrasi penuh. Modul `src/cv/handTracker.ts`, hook `src/hooks/useHandTracking.ts`, overlay skeleton 21 landmark di `src/components/LandmarkOverlay.tsx`, dan kemudi partikel kanvas fisik langsung via posisi tangan.
- [x] **Phase 4 — Feature Pipeline:** Modul geometri `src/cv/geometry.ts` dan types `src/types/features.ts` selesai. Mengkalkulasi status 5 jari (extended vs folded), skala telapak tangan bebas jarak (*distance-invariant*), meteran keterbukaan tangan (*openness factor*), jarak jempol-telunjuk, dan kartu telemetri geometris HUD di mode debug.
- [x] **Phase 5 — Gesture Recognition:** Engine pengenal gesture geometris di `src/cv/gestureRecognizer.ts` dan types di `src/types/gesture.ts`. Mengenali 6 gesture utama (Open Palm, Fist, Point, Peace, Thumbs Up, Love) dengan sinkronisasi otomatis (*Auto Gesture Sync*) yang langsung mengendalikan mode visual canvas partikel!
- [x] **Phase 6 — Movement Detection:** Modul `src/cv/movementTracker.ts` dan types `src/types/movement.ts`. Menghitung delta koordinat, vektor kecepatan ($v_x, v_y$), filter jitter/noise, klasifikasi arah gerak (`LEFT`, `RIGHT`, `UP`, `DOWN`, `STATIONARY`), dan memodulasi arah serta kecepatan aliran aurora di kanvas secara dinamis!
- [x] **Phase 7 — Temporal Smoothing:** Modul `src/cv/temporalSmoother.ts` dan interface `StableGestureResult`. Menerapkan threshold durasi penahanan (*minimum hold duration 180ms*), *confidence gating*, grace period penanganan tracking loss sesaat, serta visualisasi progress penahanan (*Hold Progress 0-100%*) untuk transisi gesture yang kokoh dan bebas flickering!
- [x] **Visual & Gesture Overhaul (6 Signature Modes):** Implementasi penuh 6 visual baru: Aurora Bridge, Tesseract 4D, Romantic I Love You + Snow + Web Audio Synth, Solar System 8 Planet + 3 Spaceships, Fire Dragon Flamethrower, dan Beating Ruby Heart + Twinkle Stars.
- [ ] Pengisian pedoman kode `06_CODING_GUIDELINES.md` *(opsional/menyusul)*
- [ ] **Phase 8 — Interaction Controller:** State machine visual terpusat (`src/interaction/controller.ts`)
- [ ] **Phase 9 — Visual Engine Foundation:** Particle loop & renderer
- [ ] **Phase 10 — Basic Interaction Visual:** Menghubungkan gesture dengan respon partikel
- [ ] **Phase 11 — Signature Visual Effects:** Aurora, Heart, Burst, Collapse, Dual Stream
- [ ] **Phase 12 — UI/UX Integration:** Polish panel, presentation mode, debug mode
- [ ] **Phase 13 — Performance Optimization:** Profiling 30-60 FPS
- [ ] **Phase 14 — Testing & Stabilization:** Penanganan edge cases & error kamera
- [ ] **Phase 15 — Deployment:** Vercel deployment (HTTPS)

---

## 🎯 Langkah Selanjutnya (Next Steps)
1. Melanjutkan ke **Phase 8: Interaction Controller (Central State Machine)**:
   - Membuat modul terpusat `src/interaction/controller.ts` dan `src/interaction/state.ts`.
   - Menggabungkan seluruh input (Hand Landmarks + Stable Gesture + Movement Direction + Velocity + User Controls) menjadi satu objek *InteractionState* terpadu.
   - Memisahkan *Continuous State* (misal AURORA flow, FOLLOW tracking) dengan *One-Shot Trigger Events* (misal BURST explosion yang hanya meledak 1 kali saat gesture terdeteksi).
   - Menjadi jembatan utama yang memberi makan data siap pakai ke **Phase 9 (Visual Engine)** tanpa ada kebocoran kode MediaPipe ke visual engine!

---

## 📝 Catatan Arsitektur & Aturan Penting (AI Notes)
1. **Separation of Concerns:** React hanya untuk UI & high-level state. Simulasi partikel dan loop CV berjalan di visual engine / WebGL tanpa memicu re-render React tiap frame.
2. **Client-side Pure:** Tidak menggunakan backend Python / server GPU. Semua inferensi MediaPipe & rendering visual dilakukan langsung di browser pengguna.
3. **No Premature Optimization:** Profiling sebelum menambahkan Web Worker atau shader kustom.
4. **Input First:** Selalu pastikan pipeline tracking (kamera -> landmark -> gesture) stabil sebelum membuat efek visual yang rumit.

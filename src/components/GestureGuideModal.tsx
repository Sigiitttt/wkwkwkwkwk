import React, { useState } from 'react'
import { Hand, Orbit, Camera, Sparkles, Globe2, Bot } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface GestureGuideModalProps {
  trigger?: React.ReactNode
}

interface ModeGuide {
  id: string
  title: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  control: string
  visual: string
  combo?: string
  tips: string
  tech: string
}

const MODE_GUIDES: ModeGuide[] = [
  {
    id: 'aurora',
    title: 'Aurora (Gestur AR · 0–5 Jari)',
    subtitle: 'Kamera penuh dengan 30.000 partikel halus dan patung 3D bergaya studio halaman utama',
    icon: Hand,
    control: '0 Jari: Wave (gelombang partikel) · 1 Jari: Eclipse (lubang hitam & cakram akresi, ikut telunjuk) · 2 Jari: Heart (kaca rubi 3D + lagu & lirik Shape of My Heart) · 3 Jari: Silk (pita krom cair iridisen) · 4 Jari: Vortex (galaksi spiral 30.000 bintang) · 5 Jari: Island (gunung es glasial melayang).',
    visual: 'Seluruh gestur memakai bahasa desain Obsidian Studio yang sama dengan halaman depan — partikel mikro tajam dengan shading kedalaman 3D yang hancur lebur lalu menyatu ulang setiap berpindah gestur.',
    combo: '2 tangan terbuka (5+5): memunculkan Bumi 3D — lebarkan/dekatkan tangan untuk skala, tarik jauh untuk membelah jadi Dual. 1 tangan 5 jari + tangan ke-2 (0–4 jari): geser naik-turun untuk ubah pencahayaan pulau.',
    tips: 'Jarak ideal 0,5–1,5 m dengan cahaya merata. Klik ikon kumbang di kanan atas kalau ingin melihat kerangka tracking tangan.',
    tech: 'MediaPipe Hand Tracking (2 tangan) · Three.js Studio Shaders & 30K Morph Engine',
  },
  {
    id: 'solar',
    title: 'Tata Surya → Alam Semesta 93M tc',
    subtitle: '7 skala kosmik logaritmik · 23 kajian ilmiah · Belahan Struktur Dalam 3D',
    icon: Orbit,
    control: 'Scroll / pinch keluar atau geser Slider Skala Kosmik untuk menembus 7 skala dari Tata Surya hingga batas Alam Semesta Teramati (93 miliar tahun cahaya). Klik objek atau skala mana pun untuk kajian & Struktur 3D.',
    visual: 'Tata Surya & Kuiper → Awan Oort & Alpha Centauri → Galaksi Bima Sakti → Grup Lokal & Andromeda → Supergugus Laniakea → Jaring Kosmik → Bola Horizon CMB Planck 93 miliar tc lengkap dengan penanda Posisi Kita.',
    tips: 'Klik penanda "Posisi Kita" di tengah ruang kosmik kapan saja untuk menyelam kembali ke Tata Surya.',
    tech: 'Three.js Powers-of-Ten Multi-Scale LOD · GLSL CMB & Cutaway Shaders',
  },
  {
    id: 'atlas',
    title: 'Atlas AR (Eksplorasi Bumi 3D)',
    subtitle: 'Tangan kiri khusus zoom naik/turun, tangan kanan khusus geser/putar Bumi & jalan 3D',
    icon: Globe2,
    control: 'Tangan Kiri (Khusus Zoom): cubit (🤏) lalu gerak ke atas untuk Zoom In dan ke bawah untuk Zoom Out. Tangan Kanan (Khusus Geser): cubit (🤏) atau kepal (✊) lalu geser untuk memutar Bumi & jalan 360°; lepas cubitan / buka tangan (✋) untuk berhenti agar tangan bebas balik.',
    visual: 'Bola Bumi 3D hingga level jalan (z = 19.5, sudut 3D otomatis) dengan 4 tema peta (Terrain, Satelit + Jalan, Streets, Dark Holo), Posisi Saya (GPS), dan pencarian kota.',
    combo: 'Kendali 2 Tangan Simultan: Tangan kiri melakukan Zoom In/Out sambil tangan kanan menggeser peta tanpa saling bentrok. Untuk pilih tombol Tema Globe di udara: arahkan jari ke tombol lalu cubit sekali.',
    tips: 'Saat geser berulang dengan tangan kanan: cubit/kepal → geser → lepas → tarik tangan balik → cubit/kepal lagi. Klik titik mana saja pada peta untuk melihat nama daerah.',
    tech: 'MapLibre GL 3D Globe · Dedicated Left-Zoom / Right-Pan Clutch · Reverse Geocoding',
  },
  {
    id: 'puppet',
    title: 'Robot AR (Fox-Bot Imut · 5 Tali)',
    subtitle: 'Kendalikan maskot rubah hoodie imut 3D lewat 5 tali jari berfisika + suara Bahasa Indonesia',
    icon: Bot,
    control: '0 Jari (Kepal): Peregangan · 1 Jari Telunjuk: Salto 360° (1x putaran) · 2 Jari (Peace): Halo Bolooo · 3 Jari (Kelingking terlipat): Lari + audio "Rodo Minggir Bolo" · 5 Jari Terbuka: Mode Ngegas (F*ck You). Setiap aksi berjalan satu kali lalu kembali siap.',
    visual: 'Maskot 3D Fox-Hoodie chibi biru langit–putih mutiara berwajah putih bersih (tanpa kotak hitam), pipi merona, ekspresi tinta hitam lucu, telinga lavender empuk, lencana ombak dada, ekor besar zig-zag, dan 5 tali marionette lembut.',
    tips: 'Atur tombol Sensitivitas (Cepat / Normal / Stabil) di pojok kiri bawah jika perlu menyesuaikan kecepatan respon jari. Semua aksi juga bisa diklik langsung lewat dock bawah.',
    tech: 'Three.js Cute Toy PBR · Ekspresi Canvas · MediaPipe 5 Tali · Web Audio & Suara Indonesia',
  },
  {
    id: 'odyssey',
    title: 'Odyssey (Dalam Pengembangan)',
    subtitle: 'Mode ini sedang dikunci sementara untuk tahap penyempurnaan',
    icon: Sparkles,
    control: 'Saat ini hanya pratinjau objek 3D di halaman utama yang tersedia. Akses ke mode sinema sedang dikunci.',
    visual: 'Sinema interaktif 7 bab bertema perjalanan semesta yang sedang dalam pengembangan.',
    tips: 'Nantikan pembaruan berikutnya — sementara ini silakan eksplorasi Aurora AR, Tata Surya, dan Photobooth.',
    tech: 'Status: Dalam Pengembangan',
  },
  {
    id: 'photobooth',
    title: 'Photobooth 4-Cut',
    subtitle: '1 tema studio · 3 efek · bingkai Hearts',
    icon: Camera,
    control: 'Pilih efek Calm, Soft, atau Warm, atur timer (3 / 5 / 10 detik), lalu tekan tombol shutter untuk mengambil 4 foto.',
    visual: 'Empat foto tersusun rapi dalam strip vertikal 4-cut dengan bingkai Hearts. Kamu bisa mengulang foto tertentu atau mengunduh PNG.',
    tips: 'Gunakan tombol Cermin untuk membalik pratinjau selfie dan tombol Salin untuk menyalin langsung ke clipboard.',
    tech: 'Canvas 2D · Tanpa deteksi wajah/tangan · Ekspor PNG',
  },
]

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid sm:grid-cols-[8rem_1fr] gap-x-6 gap-y-1 py-4 border-t border-white/10">
      <dt className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/35 pt-0.5">{label}</dt>
      <dd className="text-[14px] leading-relaxed text-white/75">{children}</dd>
    </div>
  )
}

export function GestureGuideModal({ trigger }: GestureGuideModalProps) {
  const [activeId, setActiveId] = useState<string>(MODE_GUIDES[0].id)
  const current = MODE_GUIDES.find((g) => g.id === activeId) ?? MODE_GUIDES[0]
  const CurrentIcon = current.icon

  return (
    <Dialog>
      <DialogTrigger>
        {trigger || (
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-sm text-white/80 hover:bg-white hover:text-black transition-colors">
            Panduan
          </span>
        )}
      </DialogTrigger>

      <DialogContent className="w-[94vw] max-w-3xl sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/12 bg-[#07090e]/97 backdrop-blur-2xl text-white shadow-[0_30px_120px_rgba(0,0,0,0.7)] p-0">
        <DialogHeader className="px-7 sm:px-10 pt-8 pb-6 space-y-0">
          <div className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/35">Panduan</div>
          <DialogTitle className="mt-3 text-3xl sm:text-4xl font-extralight tracking-[-0.03em] text-white">
            Enam dunia, <span className="text-white/35">ringan &amp; interaktif.</span>
          </DialogTitle>
          <DialogDescription className="mt-3 max-w-lg text-sm text-white/45">
            Pindah mode kapan saja lewat menu di pojok kiri atas.
          </DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-[13.5rem_1fr] border-t border-white/10">
          <nav aria-label="Daftar mode" className="md:border-r border-white/10 p-3 sm:p-4 flex md:flex-col gap-1 overflow-x-auto">
            {MODE_GUIDES.map((g, i) => {
              const selected = g.id === current.id
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveId(g.id)}
                  aria-pressed={selected}
                  className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-left transition-colors ${
                    selected ? 'bg-white/[0.08] text-white' : 'text-white/45 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span className={`font-mono text-[10px] tabular-nums ${selected ? 'text-white' : 'text-white/30'}`}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm">{g.title.split(' (')[0]}</span>
                </button>
              )
            })}
          </nav>

          <div className="p-6 sm:p-9">
            <div className="flex items-center gap-5">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.03]">
                <CurrentIcon className="size-7 text-white stroke-[1.6]" />
              </div>
              <div>
                <h3 className="text-2xl font-light tracking-tight text-white">{current.title}</h3>
                <p className="text-sm text-white/45">{current.subtitle}</p>
              </div>
            </div>

            <dl className="mt-7">
              <Field label="Kontrol">{current.control}</Field>
              <Field label="Visual">{current.visual}</Field>
              {current.combo && <Field label="2 Tangan">{current.combo}</Field>}
              <Field label="Tips">{current.tips}</Field>
              <Field label="Teknis">
                <span className="font-mono text-[12px] text-white/50">{current.tech}</span>
              </Field>
            </dl>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export interface SolarQuiz {
  question: string
  options: [string, string, string]
  correctIndex: 0 | 1 | 2
  explanation: string
}

export interface InteriorLayer {
  name: string
  range: string
  detail: string
  /** Hex color used both in the 3D cross-section shader and UI layer legend */
  color: string
  /** Normalized outer radius of this shell (0.0 .. 1.0, ordered outer -> inner) */
  rOuter: number
  /** Optional subtle animated molten/plasma convection in 3D cutaway */
  molten?: boolean
}

export type LessonGroup = 'planet' | 'minor' | 'cosmic'

export interface SolarLesson {
  id: string
  order: string
  name: string
  group: LessonGroup
  category:
    | 'Bintang Deret Utama (G2V)'
    | 'Planet Terestrial'
    | 'Raksasa Gas'
    | 'Raksasa Es'
    | 'Satelit Alami'
    | 'Planet Katai & Sabuk'
    | 'Benda Kecil Es (Komet)'
    | 'Lubang Hitam Supermasif'
    | 'Lingkungan Antorbintang Lokal'
    | 'Galaksi Spiral Berpalang (SBbc)'
    | 'Gugus Galaksi Lokal'
    | 'Supergugus Galaksi'
    | 'Struktur Skala Besar Kosmik'
    | 'Horizon Kosmologi (FLRW)'
  accent: string
  /** Optional logarithmic cosmic zoom octave (1.6 .. 6.5) when focusing macro-scale levels */
  cosmicZoomLevel?: number
  summary: string
  stats: {
    diameter: string
    distance: string
    orbit: string
    temp: string
    moons: string
  }
  bars: {
    size: number
    distance: number
    speed: number
  }
  /** 3–4 verified interior cross-section layers (outer -> inner) */
  interior: InteriorLayer[]
  /** Mode of 3D cutaway visualization */
  cutawayKind: 'sphere' | 'blackhole' | 'structure'
  points: string[]
  reference: string
  quiz: SolarQuiz
}

export const SOLAR_LESSONS: SolarLesson[] = [
  {
    id: 'Matahari',
    order: '00',
    name: 'Matahari',
    group: 'planet',
    category: 'Bintang Deret Utama (G2V)',
    accent: '#ffb03a',
    summary:
      'Bintang deret utama kelas spektrum G2V yang menjadi pusat gravitasi dan sumber energi utama Tata Surya.',
    stats: {
      diameter: '1.392.700 km',
      distance: 'Pusat (0 SA)',
      orbit: '±230 jt thn (Galaksi)',
      temp: '~5.500 °C (fotosfer)',
      moons: '8 Planet',
    },
    bars: { size: 100, distance: 4, speed: 95 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Fotosfer & Zona Konvektif',
        range: '0,70–1,00 R☉ (~200.000 km)',
        detail: 'Sel plasma konvektif (granulasi) yang mengangkut energi panas ke permukaan tampak (~5.500 °C).',
        color: '#f97316',
        rOuter: 1.0,
        molten: true,
      },
      {
        name: 'Zona Radiatif',
        range: '0,25–0,70 R☉ (~313.000 km)',
        detail: 'Foton sinar gama mengalami hamburan berulang sehingga butuh ~100.000 tahun untuk menembus keluar.',
        color: '#fbbf24',
        rOuter: 0.7,
        molten: true,
      },
      {
        name: 'Inti Fusi Termonuklir',
        range: '0,00–0,25 R☉ (~174.000 km)',
        detail: 'Plasma berdensitas ~150 g/cm³ pada suhu ~15 juta °C tempat fusi rantai proton–proton berlangsung.',
        color: '#fef9c3',
        rOuter: 0.26,
        molten: true,
      },
    ],
    points: [
      'Menyumbang sekitar 99,86% dari total massa Tata Surya (~1,989 × 10³⁰ kg), sehingga medan gravitasinya mendominasi dinamika orbit seluruh planet dan benda kecil.',
      'Energi dihasilkan melalui reaksi fusi nuklir rantai proton–proton di inti (~15 juta °C) yang mengubah hidrogen menjadi helium; radiasi cahayanya menempuh jarak 1 SA ke Bumi rata-rata dalam 8 menit 20 detik.',
      'Spektrum pancaran fotosfer mencakup seluruh panjang gelombang tampak sehingga secara intrinsik berwarna putih; rona kekuningan dari permukaan Bumi terjadi akibat hamburan Rayleigh cahaya biru di atmosfer.',
    ],
    reference: 'NASA NSSDCA Sun Fact Sheet · IAU',
    quiz: {
      question:
        'Berdasarkan spektrum radiasinya di luar atmosfer Bumi, apa warna intrinsik cahaya Matahari?',
      options: ['Kuning pekat', 'Putih', 'Jingga kemerahan'],
      correctIndex: 1,
      explanation:
        'Fotosfer Matahari memancarkan seluruh spektrum cahaya tampak secara relatif merata sehingga berwarna putih; warna kuning di permukaan Bumi disebabkan oleh hamburan Rayleigh di atmosfer.',
    },
  },
  {
    id: 'Merkurius',
    order: '01',
    name: 'Merkurius',
    group: 'planet',
    category: 'Planet Terestrial',
    accent: '#cbd5e1',
    summary:
      'Planet terestrial terkecil dan terdekat dari Matahari dengan eksosfer tipis serta inti logam yang sangat dominan.',
    stats: {
      diameter: '4.879 km',
      distance: '57,9 jt km (0,39 SA)',
      orbit: '87,97 hari',
      temp: '-180 s.d. 430 °C',
      moons: '0',
    },
    bars: { size: 12, distance: 12, speed: 100 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Silikat',
        range: 'Ketebalan ~35 km',
        detail: 'Batuan silikat miskin besi penuh kawah tumbukan dan tebing sesar naik (lobate scarps).',
        color: '#94a3b8',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Silikat Tipis',
        range: 'Kedalaman 35–400 km',
        detail: 'Lapisan mantel batuan padat yang jauh lebih tipis dibanding planet kebumian lainnya.',
        color: '#64748b',
        rOuter: 0.96,
      },
      {
        name: 'Inti Luar Besi-Sulfida Cair',
        range: 'Radius ~1.000–2.020 km',
        detail: 'Logam cair yang membangkitkan medan magnet lemah (~1% kekuatan medan magnet Bumi).',
        color: '#f59e0b',
        rOuter: 0.83,
        molten: true,
      },
      {
        name: 'Inti Dalam Besi Padat',
        range: 'Radius 0–1.000 km',
        detail: 'Inti besi-nikel padat raksasa; total inti logam mencakup ~85% jari-jari Merkurius.',
        color: '#fde68a',
        rOuter: 0.42,
      },
    ],
    points: [
      'Meskipun berjarak paling dekat dengan Matahari, Merkurius bukan planet terpanas karena hanya memiliki eksosfer tipis tanpa efek rumah kaca; suhu permukaannya turun hingga -180 °C pada sisi malam.',
      'Observasi radar dan instrumen wahana NASA MESSENGER mengonfirmasi endapan es air di dasar kawah kutub yang berada dalam bayangan permanen akibat kemiringan sumbu rotasi yang sangat kecil (0,034°).',
      'Inti besi-nikelnya mencakup ~85% radius planet; pendinginan dan pemadatan inti tersebut menyebabkan kontraksi radius hingga ~7 km yang membentuk tebing sesar naik (lobate scarps) secara global.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · Misi NASA MESSENGER',
    quiz: {
      question:
        'Mengapa Merkurius tidak menjadi planet terpanas di Tata Surya meskipun paling dekat dengan Matahari?',
      options: [
        'Albedonya memantulkan hampir seluruh radiasi Matahari',
        'Tidak memiliki atmosfer tebal untuk memerangkap panas melalui efek rumah kaca',
        'Periode revolusinya terlalu singkat untuk menyerap panas',
      ],
      correctIndex: 1,
      explanation:
        'Tanpa atmosfer tebal, energi panas cepat dilepaskan kembali ke ruang angkasa pada sisi malam. Suhu permukaan rata-rata tertinggi dimiliki oleh Venus (464 °C).',
    },
  },
  {
    id: 'Venus',
    order: '02',
    name: 'Venus',
    group: 'planet',
    category: 'Planet Terestrial',
    accent: '#f5cba7',
    summary:
      'Planet terestrial dengan efek rumah kaca ekstrem, tekanan permukaan tinggi, dan arah rotasi retrograde.',
    stats: {
      diameter: '12.104 km',
      distance: '108,2 jt km (0,72 SA)',
      orbit: '224,7 hari',
      temp: '464 °C (rata-rata)',
      moons: '0',
    },
    bars: { size: 22, distance: 20, speed: 78 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Basaltik',
        range: 'Ketebalan ~20–50 km',
        detail: 'Litosfer kaku tanpa subduksi lempeng tektonik aktif seperti di Bumi, didominasi dataran vulkanik.',
        color: '#d6a87c',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Silikat Berbatu',
        range: 'Kedalaman ~50–2.900 km',
        detail: 'Mantel batuan silikat panas yang menyalurkan aktivitas vulkanisme ke permukaan.',
        color: '#c2410c',
        rOuter: 0.96,
      },
      {
        name: 'Inti Besi-Nikel (Cair / Padat)',
        range: 'Radius ~3.100 km',
        detail: 'Rotasi Venus yang sangat lambat mencegah terbentuknya geodinamo magnetosfer global.',
        color: '#fbbf24',
        rOuter: 0.52,
        molten: true,
      },
    ],
    points: [
      'Atmosfernya tersusun atas ~96,5% karbon dioksida dengan lapisan awan asam sulfat (H₂SO₄), memicu efek rumah kaca tak terkendali dengan suhu rata-rata 464 °C dan tekanan permukaan ~92 bar.',
      'Venus mengalami rotasi retrograde (berlawanan arah revolusinya) dengan periode rotasi sideris 243 hari Bumi—lebih lama daripada periode revolusinya yang hanya 224,7 hari Bumi.',
      'Akibat kombinasi arah rotasi retrograde dan gerak orbitnya, Matahari tampak terbit dari barat dan terbenam di timur, dengan durasi satu hari matahari (solar day) sekitar 116,75 hari Bumi.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · Misi Magellan & ESA Venus Express',
    quiz: {
      question:
        'Bagaimana perbandingan periode rotasi sideris Venus terhadap periode revolusinya mengelilingi Matahari?',
      options: [
        'Periode revolusinya lebih lama dibandingkan periode rotasi siderisnya',
        'Periode rotasi siderisnya (243 hari Bumi) lebih lama daripada revolusinya (224,7 hari Bumi)',
        'Keduanya memiliki durasi yang identik karena terkunci pasang surut',
      ],
      correctIndex: 1,
      explanation:
        'Venus berotasi sangat lambat secara retrograde (243 hari Bumi untuk satu putaran sideris), melebihi waktu yang dibutuhkan untuk satu revolusi penuh (224,7 hari Bumi).',
    },
  },
  {
    id: 'Bumi',
    order: '03',
    name: 'Bumi',
    group: 'planet',
    category: 'Planet Terestrial',
    accent: '#38e8ff',
    summary:
      'Planet terestrial terpadat di Tata Surya dengan hidrosfer cair stabil, lempeng tektonik aktif, dan magnetosfer pelindung.',
    stats: {
      diameter: '12.756 km (ekuatorial)',
      distance: '149,6 jt km (1,00 SA)',
      orbit: '365,26 hari',
      temp: '15 °C (rata-rata)',
      moons: '1 (Bulan)',
    },
    bars: { size: 24, distance: 28, speed: 66 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Benua & Samudra',
        range: 'Ketebalan 5–70 km',
        detail: 'Litosfer terpecah menjadi lempeng tektonik aktif dengan kerak granit benua & basalt samudra.',
        color: '#38bdf8',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Silikat (Atas & Bawah)',
        range: 'Kedalaman 70–2.890 km',
        detail: 'Tersusun atas peridotit & bridgmanit yang berkonveksi lambat menggerakkan lempeng tektonik.',
        color: '#b45309',
        rOuter: 0.96,
      },
      {
        name: 'Inti Luar Cair (Fe–Ni)',
        range: 'Kedalaman 2.890–5.150 km',
        detail: 'Logam besi-nikel cair berkonveksi (~4.500 °C) yang menghasilkan geodinamo magnetosfer Bumi.',
        color: '#f97316',
        rOuter: 0.545,
        molten: true,
      },
      {
        name: 'Inti Dalam Padat',
        range: 'Radius 1.221 km (pusat)',
        detail: 'Kristal besi-nikel padat pada tekanan ~3,6 juta bar dan suhu ~5.400 °C.',
        color: '#fef08a',
        rOuter: 0.21,
      },
    ],
    points: [
      'Bumi berbentuk sferoid pepat (oblate spheroid) dengan diameter ekuatorial 12.756 km dan diameter kutub 12.714 km akibat gaya sentrifugal dari rotasi pada sumbunya.',
      'Kecepatan orbit rata-rata Bumi mengelilingi Matahari sebesar 29,78 km/detik (~107.200 km/jam), sedangkan medan magnet dari efek geodinamo inti luar cair melindungi atmosfer dari erosi angin surya.',
      'Pengukuran Lunar Laser Ranging membuktikan bahwa Bulan menjauh dari Bumi rata-rata 3,8 cm per tahun akibat transfer momentum sudut melalui gesekan pasang surut samudra.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · JPL Lunar Laser Ranging',
    quiz: {
      question:
        'Apa mekanisme fisika utama yang menyebabkan jarak rata-rata Bulan menjauh ~3,8 cm per tahun dari Bumi?',
      options: [
        'Tekanan radiasi Matahari yang mendorong permukaan Bulan',
        'Transfer momentum sudut akibat gaya dan gesekan pasang surut Bumi–Bulan',
        'Penurunan massa inti Bumi akibat peluruhan radioaktif',
      ],
      correctIndex: 1,
      explanation:
        'Tonjolan pasang surut samudra yang sedikit mendahului posisi Bulan memberikan torsi gravitasi yang memperlambat rotasi Bumi sekaligus memindahkan momentum sudut ke orbit Bulan.',
    },
  },
  {
    id: 'Bulan',
    order: '04',
    name: 'Bulan',
    group: 'minor',
    category: 'Satelit Alami',
    accent: '#e2e8f0',
    summary:
      'Satelit alami Bumi yang terkunci pasang surut, menstabilkan kemiringan sumbu rotasi Bumi dan iklim jangka panjang.',
    stats: {
      diameter: '3.474,8 km',
      distance: '384.400 km (dari Bumi)',
      orbit: '27,32 hari (sideris)',
      temp: '-173 s.d. 127 °C',
      moons: 'Induk: Bumi',
    },
    bars: { size: 9, distance: 29, speed: 65 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Anortosit & Regolit',
        range: 'Ketebalan ~34–43 km',
        detail: 'Kerak plagioklas anortosit; sisi jauh Bulan lebih tebal daripada sisi dekat yang kaya mare basalt.',
        color: '#cbd5e1',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Silikat Olivin-Piroksen',
        range: 'Kedalaman ~40–1.350 km',
        detail: 'Mantel batuan kaku tempat terjadinya gempa bulan dalam (deep moonquakes) akibat gaya pasang surut Bumi.',
        color: '#64748b',
        rOuter: 0.94,
      },
      {
        name: 'Inti Luar Besi Cair',
        range: 'Radius ~240–330 km',
        detail: 'Lapisan besi cair tipis yang terdeteksi dari seismometer Apollo dan gravimetri misi NASA GRAIL.',
        color: '#ea580c',
        rOuter: 0.22,
        molten: true,
      },
      {
        name: 'Inti Dalam Besi Padat',
        range: 'Radius ~0–240 km',
        detail: 'Inti besi padat kecil (~1–2% total massa Bulan, jauh lebih kecil dibanding proporsi inti Bumi).',
        color: '#fde68a',
        rOuter: 0.14,
      },
    ],
    points: [
      'Hipotesis tumbukan raksasa (Giant-Impact Hypothesis) yang didukung rasio isotop oksigen sampel Apollo menjelaskan bahwa Bulan terbentuk ~4,5 miliar tahun lalu dari puing tabrakan proto-Bumi dengan objek seukuran Mars (Theia).',
      'Bulan berada dalam penguncian pasang surut sinkron (periode rotasi = periode revolusi sideris 27,32 hari), sehingga selalu menghadapkan belahan yang sama ke arah Bumi.',
      'Instrumen LRO Diviner mengukur suhu hingga 27 K (-246 °C) di kawah bayangan permanen kutub selatan Bulan yang menyimpan cadangan es air purba.',
    ],
    reference: 'NASA NSSDCA Moon Fact Sheet · Misi Apollo, GRAIL & LRO',
    quiz: {
      question:
        'Mengapa pengamat di Bumi selalu melihat sisi permukaan Bulan yang sama sepanjang waktu?',
      options: [
        'Karena Bulan sama sekali tidak berotasi pada porosnya',
        'Karena Bulan mengalami penguncian pasang surut sehingga periode rotasinya sama dengan periode revolusi siderisnya',
        'Karena sumbu rotasi Bulan sejajar dengan garis pandang dari Bumi',
      ],
      correctIndex: 1,
      explanation:
        'Gaya pasang surut Bumi telah menyinkronkan periode rotasi Bulan dengan periode revolusi siderisnya (27,32 hari), fenomena yang disebut penguncian pasang surut (tidal locking).',
    },
  },
  {
    id: 'Mars',
    order: '05',
    name: 'Mars',
    group: 'planet',
    category: 'Planet Terestrial',
    accent: '#fb7185',
    summary:
      'Planet terestrial beratmosfer tipis kaya CO₂ dengan permukaan oksida besi dan bentang vulkanik raksasa.',
    stats: {
      diameter: '6.792 km',
      distance: '227,9 jt km (1,52 SA)',
      orbit: '687,0 hari',
      temp: '-65 °C (rata-rata)',
      moons: '2 (Phobos, Deimos)',
    },
    bars: { size: 16, distance: 38, speed: 54 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Basaltik Oksida Besi',
        range: 'Ketebalan 24–72 km',
        detail: 'Kerak tebal tanpa lempeng tektonik yang menopang beban gunung api raksasa Olympus Mons.',
        color: '#e11d48',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Silikat',
        range: 'Kedalaman ~50–1.560 km',
        detail: 'Mantel silikat kaya besi yang aktivitas konveksinya telah melemah drastis dibanding masa awal Mars.',
        color: '#9a3412',
        rOuter: 0.94,
      },
      {
        name: 'Inti Cair Fe–Ni–S',
        range: 'Radius ~1.830 km (InSight)',
        detail: 'Data seismik misi NASA InSight (2021–2023) mengonfirmasi inti logam cair sepenuhnya yang kaya sulfur & oksigen.',
        color: '#fb923c',
        rOuter: 0.53,
        molten: true,
      },
    ],
    points: [
      'Olympus Mons merupakan gunung berapi perisai tertinggi yang diketahui di Tata Surya, menjulang ~21,9 km di atas datum Mars (~2,5 kali ketinggian Gunung Everest di atas permukaan laut) dengan diameter dasar ~600 km.',
      'Percepatan gravitasi permukaan Mars sebesar 3,72 m/s² (~38% gravitasi Bumi), sementara tekanan atmosfer rata-ratanya kurang dari 1% tekanan permukaan laut Bumi.',
      'Observasi wahana penjelajah NASA (Spirit, Curiosity, Perseverance) mencatat cahaya senja kebiruan di sekitar Matahari akibat hamburan Mie maju oleh partikel debu halus atmosfer Mars.',
    ],
    reference: 'NASA NSSDCA · Misi Mars Science Laboratory & InSight',
    quiz: {
      question:
        'Mengapa pemandangan Matahari terbenam di Mars tampak berwarna kebiruan di sekitar cakrawala Matahari?',
      options: [
        'Kandungan gas oksigen dan nitrogen yang lebih pekat dibandingkan Bumi',
        'Hamburan Mie maju oleh partikel debu halus atmosfer Mars yang meneruskan cahaya biru ke arah pengamat',
        'Pemantulan langsung dari tudung es karbon dioksida di kutub selatan',
      ],
      correctIndex: 1,
      explanation:
        'Partikel debu mikroskopis Mars cenderung menghamburkan cahaya merah ke sudut lebar, sementara cahaya biru lebih banyak dihamburkan ke depan (forward scattering) di sekitar piringan Matahari.',
    },
  },
  {
    id: 'Sabuk Asteroid',
    order: '06',
    name: 'Sabuk Asteroid',
    group: 'minor',
    category: 'Planet Katai & Sabuk',
    accent: '#d6d3d1',
    summary:
      'Zona jutaan planetesimal batuan-logam antara Mars dan Jupiter yang didominasi planet katai Ceres.',
    stats: {
      diameter: 'Ceres: 939,4 km',
      distance: '2,1–3,3 SA (Utama)',
      orbit: '3,3–6,0 thn (Ceres 4,6 thn)',
      temp: '-108 s.d. -73 °C',
      moons: '>1,3 jt terdata',
    },
    bars: { size: 6, distance: 46, speed: 44 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Berdebu, Lempung & Garam (Ceres)',
        range: 'Ketebalan ~40 km',
        detail: 'Campuran es air, mineral lempung filosilika, dan kubah natrium karbonat cerah (Occator Crater).',
        color: '#a8a29e',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Es & Air Garam (Brine)',
        range: 'Kedalaman 40–100 km',
        detail: 'Misi NASA Dawn menemukan kantong air garam cair sisa (brine reservoir) yang memicu kriovulkanisme Ahuna Mons.',
        color: '#38bdf8',
        rOuter: 0.90,
      },
      {
        name: 'Inti Batuan Silikat Terhidrasi',
        range: 'Radius ~370 km',
        detail: 'Inti batuan kondrit berpori yang terhidrasi dari masa pembentukan awal Tata Surya.',
        color: '#57534e',
        rOuter: 0.72,
      },
    ],
    points: [
      'Total massa seluruh Sabuk Asteroid hanya sekitar 3% massa Bulan (~2,39 × 10²¹ kg), dan planet katai Ceres seorang diri menyumbang ~39% dari keseluruhan massa sabuk tersebut.',
      'Gangguan resonansi orbit gravitasi Jupiter menciptakan Celah Kirkwood (Kirkwood gaps) dan memicu kecepatan tumbukan tinggi sehingga planetesimal di wilayah ini gagal berakresi menjadi satu planet.',
      'Berbeda dengan penggambaran film fiksi ilmiah, ruang di Sabuk Asteroid sangat renggang dengan jarak rata-rata antar asteroid berdiameter >1 km mencapai ratusan ribu hingga jutaan kilometer.',
    ],
    reference: 'NASA JPL Small-Body Database · Misi NASA Dawn',
    quiz: {
      question:
        'Mengapa materi di Sabuk Asteroid gagal bergabung membentuk sebuah planet utuh pada masa awal Tata Surya?',
      options: [
        'Terlalu dekat dengan radiasi panas Matahari yang menguapkan silikat',
        'Perturbasi dan resonansi gravitasi kuat dari Jupiter meningkatkan kecepatan relatif sehingga tumbukan bersifat menghancurkan',
        'Merupakan sisa ledakan sebuah planet raksasa yang hancur oleh komet',
      ],
      correctIndex: 1,
      explanation:
        'Resonansi gravitasi Jupiter menguras sebagian besar massa awal sabuk dan mempercepat orbit sisa planetesimal sehingga tabrakan memecah batuan alih-alih menyatukannya.',
    },
  },
  {
    id: 'Jupiter',
    order: '07',
    name: 'Jupiter',
    group: 'planet',
    category: 'Raksasa Gas',
    accent: '#f59e0b',
    summary:
      'Planet terbesar di Tata Surya yang tersusun dominan hidrogen-helium dengan rotasi tercepat dan magnetosfer terkuat.',
    stats: {
      diameter: '142.984 km',
      distance: '778,5 jt km (5,20 SA)',
      orbit: '11,86 thn',
      temp: '-110 °C (pada 1 bar)',
      moons: '95 (IAU/JPL)',
    },
    bars: { size: 92, distance: 56, speed: 34 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Atmosfer & Hidrogen Molekuler Cair',
        range: '0,78–1,00 Rᴊ (~15.000 km)',
        detail: 'Awan amonia-hidrosulfida yang berangsur memadat menjadi fluida hidrogen molekuler tanpa permukaan padat.',
        color: '#d97706',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Hidrogen Metalik Cair',
        range: '0,20–0,78 Rᴊ (~41.000 km)',
        detail: 'Pada tekanan >2 juta bar, elektron hidrogen terlepas bebas seperti logam penghantar magnetosfer raksasa.',
        color: '#60a5fa',
        rOuter: 0.78,
        molten: true,
      },
      {
        name: 'Inti Terlarut (Fuzzy / Dilute Core)',
        range: '0,00–0,20+ Rᴊ (Data Juno)',
        detail: 'Gravimetri wahana NASA Juno mengungkapkan inti unsur berat yang tidak berbatas tegas melainkan tercampur ke mantel.',
        color: '#fef08a',
        rOuter: 0.24,
      },
    ],
    points: [
      'Massa Jupiter (~317,8 massa Bumi) melampaui 2,5 kali gabungan massa seluruh planet lain di Tata Surya, dengan atmosfer yang tersusun dominan atas hidrogen (~90%) dan helium (~10%).',
      'Periode rotasi sideris Jupiter hanya ~9 jam 55 menit—tercepat di antara seluruh planet—sehingga menghasilkan kepepatan kutub yang jelas dan sistem pita arus jet atmosfer yang stabil.',
      'Bintik Merah Besar (Great Red Spot) merupakan pusaran antisiklon bertekanan tinggi yang telah teramati secara kontinu sejak abad ke-19 dengan diameter ~16.000 km (melebihi diameter Bumi).',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Juno',
    quiz: {
      question:
        'Berapa perkiraan periode rotasi sideris Jupiter sebagai planet dengan putaran tercepat di Tata Surya?',
      options: ['Sekitar 9 jam 55 menit', 'Sekitar 24 jam 37 menit', 'Sekitar 58 jam 15 menit'],
      correctIndex: 0,
      explanation:
        'Meski berdiameter ekuatorial 142.984 km, Jupiter menyelesaikan satu rotasi penuh dalam ~9 jam 55 menit (Sistem III berdasarkan emisi radio magnetosfernya).',
    },
  },
  {
    id: 'Europa',
    order: '08',
    name: 'Europa',
    group: 'minor',
    category: 'Satelit Alami',
    accent: '#bae6fd',
    summary:
      'Satelit Galilean Jupiter berlapis es dengan samudra air cair global di bawah permukaannya yang dipanaskan pasang surut.',
    stats: {
      diameter: '3.121,6 km',
      distance: '670.900 km (dari Jupiter)',
      orbit: '3,55 hari (resonansi 1:2:4)',
      temp: '-160 °C (ekuator)',
      moons: 'Induk: Jupiter',
    },
    bars: { size: 8, distance: 57, speed: 34 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Es Air Retak (Lineae)',
        range: 'Ketebalan ~15–25 km',
        detail: 'Permukaan es air termuda dan terhalus di Tata Surya dengan sangat sedikit kawah tumbukan.',
        color: '#e0f2fe',
        rOuter: 1.0,
      },
      {
        name: 'Samudra Air Cair Asin Global',
        range: 'Kedalaman ~60–150 km',
        detail: 'Menyimpan sekitar dua kali lipat total volume air seluruh samudra Bumi di bawah lapisan es pelindung.',
        color: '#0284c7',
        rOuter: 0.94,
        molten: true,
      },
      {
        name: 'Mantel Batuan Silikat',
        range: 'Radius ~550–1.380 km',
        detail: 'Kontak langsung samudra dengan dasar batuan silikat berpotensi memicu ventilasi hidrotermal.',
        color: '#78716c',
        rOuter: 0.84,
      },
      {
        name: 'Inti Logam Besi-Nikel',
        range: 'Radius ~0–550 km',
        detail: 'Inti logam terdiferensiasi di pusat Europa.',
        color: '#fbbf24',
        rOuter: 0.36,
      },
    ],
    points: [
      'Resonansi orbit Laplace 1:2:4 antara Io, Europa, dan Ganymede mempertahankan eksentrisitas orbit Europa sehingga pemanasan lentur pasang surut (tidal flexing) mencegah samudra bawah esnya membeku.',
      'Magnetometer wahana NASA Galileo mendeteksi medan magnet terinduksi di Europa—bukti geofisika terkuat keberadaan lapisan air asin konduktif secara global di bawah cangkang esnya.',
      'Misi NASA Europa Clipper diluncurkan pada Oktober 2024 untuk memetakan ketebalan cangkang es, salinitas samudra, dan potensi kelayakhunian kimiawi Europa.',
    ],
    reference: 'NASA JPL · Misi Galileo, Juno & Europa Clipper',
    quiz: {
      question:
        'Apa sumber energi utama yang menjaga samudra di bawah kerak es Europa tetap cair meskipun jauh dari Matahari?',
      options: [
        'Efek rumah kaca atmosfer karbon dioksida yang tebal',
        'Pemanasan pasang surut (tidal heating) akibat tarikan gravitasi Jupiter dan resonansi orbit dengan Io serta Ganymede',
        'Pantulan panas inframerah dari cincin es Saturnus',
      ],
      correctIndex: 1,
      explanation:
        'Resonansi Laplace 1:2:4 menjaga orbit Europa sedikit elips, sehingga perubahan tarikan gravitasi Jupiter melenturkan interior Europa dan menghasilkan panas gesekan internal.',
    },
  },
  {
    id: 'Saturnus',
    order: '09',
    name: 'Saturnus',
    group: 'planet',
    category: 'Raksasa Gas',
    accent: '#fde047',
    summary:
      'Raksasa gas dengan sistem cincin es air paling luas serta densitas rata-rata terendah di antara seluruh planet.',
    stats: {
      diameter: '120.536 km',
      distance: '1,43 mlyr km (9,58 SA)',
      orbit: '29,45 thn',
      temp: '-140 °C (pada 1 bar)',
      moons: '274 (IAU 2025)',
    },
    bars: { size: 80, distance: 70, speed: 24 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Selubung Hidrogen & Helium Molekuler',
        range: '0,50–1,00 Rₛ (~30.000 km)',
        detail: 'Lapisan gas dan fluida hidrogen-helium berdensitas sangat rendah (rata-rata planet 0,687 g/cm³).',
        color: '#eab308',
        rOuter: 1.0,
      },
      {
        name: 'Hidrogen Metalik & Hujan Helium',
        range: '0,22–0,50 Rₛ (~17.000 km)',
        detail: 'Helium mengembun dan turun sebagai tetesan melalui hidrogen metalik cair, melepaskan panas internal.',
        color: '#38bdf8',
        rOuter: 0.52,
        molten: true,
      },
      {
        name: 'Inti Batuan-Es & Unsur Berat',
        range: '0,00–0,22 Rₛ (~9–22 M⊕)',
        detail: 'Seismologi cincin Saturnus (kronoseismologi Cassini) menunjukkan inti terbaur bergradasi luas.',
        color: '#fef08a',
        rOuter: 0.24,
      },
    ],
    points: [
      'Massa jenis rata-rata Saturnus hanya 0,687 g/cm³—satu-satunya planet di Tata Surya yang densitas rata-ratanya lebih rendah daripada air cair (1,00 g/cm³) karena dominasi hidrogen dan helium.',
      'Sistem cincin utamanya membentang hingga ~282.000 km dan tersusun lebih dari 90% partikel es air, namun ketebalan vertikal rata-ratanya hanya sekitar 10–100 meter (terukur oleh misi Cassini).',
      'Di lintang kutub utara terdapat arus jet atmosfer berbentuk heksagonal persisten berdiameter ~29.000 km yang ditemukan wahana Voyager (1981) dan dipetakan rinci oleh Cassini.',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Cassini–Huygens',
    quiz: {
      question:
        'Apa komposisi material dominan penyusun sistem cincin utama Saturnus berdasarkan pengamatan spektroskopi dan misi Cassini?',
      options: [
        'Partikel silikat padat dan fragmen logam besi',
        'Partikel es air (>90%) dengan sedikit campuran debu batuan',
        'Kristal amonia beku dan gas metana padat',
      ],
      correctIndex: 1,
      explanation:
        'Data spektroskopi dan wahana Cassini menunjukkan bahwa cincin utama Saturnus tersusun lebih dari 90% partikel es air murni berukuran mikrometer hingga beberapa meter.',
    },
  },
  {
    id: 'Titan',
    order: '10',
    name: 'Titan',
    group: 'minor',
    category: 'Satelit Alami',
    accent: '#fbbf24',
    summary:
      'Satelit terbesar Saturnus yang memiliki atmosfer nitrogen padat serta danau dan sungai hidrokarbon cair di permukaannya.',
    stats: {
      diameter: '5.149,5 km (>Merkurius)',
      distance: '1,22 jt km (dari Saturnus)',
      orbit: '15,95 hari',
      temp: '-179,2 °C (94 K)',
      moons: 'Induk: Saturnus',
    },
    bars: { size: 13, distance: 71, speed: 24 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Es Air & Laut Metana-Etana',
        range: 'Ketebalan ~50–100 km',
        detail: 'Kerak es air sekeras batu yang dialiri sungai serta laut metana/etana cair (Kraken & Ligeia Mare).',
        color: '#f59e0b',
        rOuter: 1.0,
      },
      {
        name: 'Samudra Air-Amonia Bawah Permukaan',
        range: 'Kedalaman ~100–300 km',
        detail: 'Pengukuran pasang surut Cassini membuktikan lapisan samudra air cair kaya amonia.',
        color: '#0ea5e9',
        rOuter: 0.92,
        molten: true,
      },
      {
        name: 'Selubung Es Tekanan Tinggi',
        range: 'Kedalaman ~300–500 km',
        detail: 'Fase kristal es berdensitas tinggi yang memisahkan samudra dari inti batuan.',
        color: '#93c5fd',
        rOuter: 0.78,
      },
      {
        name: 'Inti Silikat Terhidrasi',
        range: 'Radius ~2.000 km',
        detail: 'Inti batuan silikat berdensitas rendah yang terhidrasi air.',
        color: '#a8a29e',
        rOuter: 0.64,
      },
    ],
    points: [
      'Dengan diameter 5.149,5 km, Titan berukuran lebih besar daripada planet Merkurius (4.879 km) dan merupakan satu-satunya satelit di Tata Surya yang memiliki atmosfer tebal (~95% nitrogen, tekanan permukaan 1,45 bar).',
      'Wahana pendarat ESA Huygens (2005) dan radar Cassini memetakan siklus cuaca aktif seperti Bumi, tetapi menggunakan metana dan etana cair sebagai pengganti air pada suhu 94 K (-179 °C).',
      'NASA sedang menyiapkan misi rotorcraft nuklir Dragonfly untuk terbang dan meneliti kimia prebiotik di berbagai lokasi permukaan Titan.',
    ],
    reference: 'NASA/ESA/ASI Misi Cassini–Huygens · Misi NASA Dragonfly',
    quiz: {
      question:
        'Apa cairan utama yang membentuk hujan, sungai, dan danau stabil di permukaan dingin Titan (-179 °C)?',
      options: [
        'Air murni bertekanan tinggi',
        'Hidrokarbon cair berupa metana dan etana',
        'Logam merkuri dan belerang cair',
      ],
      correctIndex: 1,
      explanation:
        'Pada suhu 94 K (-179,2 °C) dan tekanan 1,45 bar, air membeku sekeras batuan dasar, sementara metana dan etana berada dekat titik tripelnya sehingga membentuk hujan, sungai, dan laut cair.',
    },
  },
  {
    id: 'Uranus',
    order: '11',
    name: 'Uranus',
    group: 'planet',
    category: 'Raksasa Es',
    accent: '#67e8f9',
    summary:
      'Raksasa es dengan kemiringan sumbu rotasi ekstrem 97,77° dan suhu tropopause terendah di Tata Surya.',
    stats: {
      diameter: '51.118 km',
      distance: '2,87 mlyr km (19,2 SA)',
      orbit: '84,0 thn',
      temp: '-195 °C (pada 1 bar)',
      moons: '28 (IAU/JPL)',
    },
    bars: { size: 46, distance: 80, speed: 16 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Atmosfer H₂, He & Metana (CH₄)',
        range: '0,80–1,00 Rᵤ (~5.000 km)',
        detail: 'Gas metana menyerap gelombang merah cahaya Matahari sehingga memantulkan rona biru-sian.',
        color: '#67e8f9',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Fluida "Es" Superionik',
        range: '0,20–0,80 Rᵤ (~15.000 km)',
        detail: 'Fluida panas bertekanan tinggi dari air (H₂O), amonia (NH₃), dan metana (CH₄) yang menghantarkan ion.',
        color: '#0284c7',
        rOuter: 0.80,
        molten: true,
      },
      {
        name: 'Inti Batuan Silikat-Besi',
        range: '0,00–0,20 Rᵤ (~0,5–1,5 M⊕)',
        detail: 'Inti padat kecil berbatu pada tekanan ~8 juta bar dan suhu ~5.000 K.',
        color: '#cbd5e1',
        rOuter: 0.22,
      },
    ],
    points: [
      'Kemiringan sumbu rotasi Uranus mencapai 97,77° terhadap bidang orbitnya, menyebabkan masing-masing kutub mengalami siklus musim ekstrem berupa ~21 tahun penyinaran kontinu dan ~21 tahun malam.',
      'Pengukuran Voyager 2 mencatat suhu minimum tropopause Uranus sebesar 49 K (-224 °C)—suhu atmosfer planet terendah yang pernah terukur di Tata Surya—berkaitan dengan fluks panas internalnya yang sangat rendah.',
      'Sebagian besar massanya (~80%) berada pada mantel fluida bertekanan tinggi dari air (H₂O), amonia (NH₃), dan metana (CH₄); serapan cahaya merah oleh metana atmosfer atas menghasilkan warna sian pucat.',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Voyager 2',
    quiz: {
      question:
        'Apa konsekuensi utama dari kemiringan sumbu rotasi Uranus sebesar 97,77° terhadap siklus musimnya?',
      options: [
        'Tidak terjadi pergantian musim sepanjang tahun orbitnya',
        'Setiap kutub mengalami sekitar 21 tahun siang kontinu diikuti 21 tahun malam dalam satu periode revolusi 84 tahun',
        'Rotasinya berhenti setiap kali melewati titik perihelion',
      ],
      correctIndex: 1,
      explanation:
        'Karena sumbu rotasinya hampir sejajar dengan bidang ekliptika, setiap kutub menghadap dan membelakangi Matahari masing-masing selama sekitar seperempat periode orbit 84 tahun (~21 tahun).',
    },
  },
  {
    id: 'Neptunus',
    order: '12',
    name: 'Neptunus',
    group: 'planet',
    category: 'Raksasa Es',
    accent: '#60a5fa',
    summary:
      'Planet terjauh di Tata Surya yang ditemukan melalui kalkulasi mekanika langit dengan angin atmosfer supersonik.',
    stats: {
      diameter: '49.528 km',
      distance: '4,50 mlyr km (30,07 SA)',
      orbit: '164,8 thn',
      temp: '-200 °C (pada 1 bar)',
      moons: '16 (IAU/JPL)',
    },
    bars: { size: 44, distance: 86, speed: 12 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Atmosfer H₂–He–Metana Supersonik',
        range: '0,80–1,00 Rₙ (~5.000 km)',
        detail: 'Lapisan awan metana & hidrogen sulfida dengan kecepatan angin mencapai ~2.100 km/jam.',
        color: '#3b82f6',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Es Superionik (H₂O–NH₃–CH₄)',
        range: '0,22–0,80 Rₙ (~14.000 km)',
        detail: 'Fluida air superionik dan dekomposisi hidrokarbon bertekanan ekstrem yang membangkitkan medan magnet miring.',
        color: '#1d4ed8',
        rOuter: 0.80,
        molten: true,
      },
      {
        name: 'Inti Batuan Silikat-Logam',
        range: '0,00–0,22 Rₙ (~1,2 M⊕)',
        detail: 'Inti batuan-besi padat bermassa setara ~1,2 massa Bumi.',
        color: '#e2e8f0',
        rOuter: 0.23,
      },
    ],
    points: [
      'Neptunus merupakan planet pertama yang diprediksi secara matematis melalui analisis perturbasi gravitasi orbit Uranus oleh Urbain Le Verrier dan John Couch Adams sebelum diamati secara optik oleh Johann Galle pada 23 September 1846.',
      'Kecepatan angin atmosfer Neptunus terukur hingga ~2.100 km/jam oleh Voyager 2—tertinggi di antara seluruh planet Tata Surya—yang digerakkan oleh fluks panas internal sebesar ~2,6 kali energi yang diterima dari Matahari.',
      'Triton, satelit terbesarnya, mengorbit secara retrograde (mengindikasikan asal-usul sebagai objek Sabuk Kuiper yang tertangkap gravitasi) dan memiliki aktivitas kriovulkanisme berupa semburan gas nitrogen.',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Voyager 2',
    quiz: {
      question:
        'Bagaimana proses penemuan Neptunus pada tahun 1846 yang membedakannya dari planet-planet sebelumnya?',
      options: [
        'Diprediksi lebih dahulu melalui kalkulasi matematis perturbasi gravitasi orbit Uranus sebelum diamati dengan teleskop',
        'Ditemukan secara tidak sengaja saat survei komet dengan mata telanjang',
        'Terdeteksi pertama kali melalui pencitraan wahana antariksa Voyager 2',
      ],
      correctIndex: 0,
      explanation:
        'Penyimpangan orbit Uranus dari prediksi hukum gravitasi Newton mendorong Urbain Le Verrier dan John Couch Adams menghitung posisi planet pengganggu, yang kemudian dikonfirmasi secara optik oleh Johann Galle.',
    },
  },
  {
    id: 'Pluto',
    order: '13',
    name: 'Pluto',
    group: 'minor',
    category: 'Planet Katai & Sabuk',
    accent: '#f3e8ff',
    summary:
      'Planet katai terbesar di Sabuk Kuiper dengan gletser es nitrogen aktif (Sputnik Planitia) dan sistem biner bersama Charon.',
    stats: {
      diameter: '2.376,6 km',
      distance: '5,91 mlyr km (39,48 SA)',
      orbit: '247,94 thn',
      temp: '-229 °C (44 K)',
      moons: '5 (Charon dkk.)',
    },
    bars: { size: 7, distance: 90, speed: 9 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Kerak Es Nitrogen, Metana & Air',
        range: 'Ketebalan ~10–30 km',
        detail: 'Pegunungan es air setinggi 3,5 km serta cekungan gletser es nitrogen berkonveksi di Tombaugh Regio.',
        color: '#e9d5ff',
        rOuter: 1.0,
      },
      {
        name: 'Mantel Es Air & Lapisan Samudra Kental',
        range: 'Kedalaman ~30–330 km',
        detail: 'Bukti rekahan tektonik ekstensional dari New Horizons mengindikasikan samudra air-amonia bawah es.',
        color: '#38bdf8',
        rOuter: 0.92,
      },
      {
        name: 'Inti Batuan Silikat Padat',
        range: 'Radius ~850 km (~70% diameter)',
        detail: 'Peluruhan radioaktif di inti batuan besar menyuplai panas internal bagi aktivitas geologi Pluto.',
        color: '#78716c',
        rOuter: 0.71,
      },
    ],
    points: [
      'Pada Sidang Umum IAU 2006 (Resolusi B5), Pluto diklasifikasikan sebagai planet katai (dwarf planet) karena belum membersihkan lingkungan sekitar orbitnya di Sabuk Kuiper—syarat ketiga definisi planet IAU.',
      'Terbang lintas wahana NASA New Horizons (Juli 2015) mengungkap bahwa Pluto masih aktif secara geologis, ditandai dataran es nitrogen tanpa kawah tumbukan di Sputnik Planitia (berusia permukaan <10 juta tahun).',
      'Rasio massa Charon terhadap Pluto mencapai ~12,2% sehingga pusat massa bersama (barycenter) keduanya berada di ruang hampa di luar permukaan Pluto, menjadikannya sistem planet katai ganda yang saling terkunci pasang surut.',
    ],
    reference: 'IAU Resolusi B5 (2006) · Misi NASA New Horizons',
    quiz: {
      question:
        'Kriteria definisi planet IAU tahun 2006 manakah yang tidak dipenuhi Pluto sehingga diklasifikasikan sebagai planet katai?',
      options: [
        'Mengorbit Matahari secara langsung',
        'Memiliki massa cukup untuk mencapai kesetimbangan hidrostatik (bentuk hampir bulat)',
        'Membersihkan lingkungan sekitar orbitnya dari objek-objek lain yang sebanding di Sabuk Kuiper',
      ],
      correctIndex: 2,
      explanation:
        'Pluto mengorbit Matahari dan berbentuk bulat hidrostatik, namun berbagi zona orbitnya dengan ribuan objek trans-Neptunus lain di Sabuk Kuiper dan terkunci dalam resonansi 2:3 dengan Neptunus.',
    },
  },
  {
    id: 'Sabuk Kuiper',
    order: '14',
    name: 'Sabuk Kuiper',
    group: 'minor',
    category: 'Planet Katai & Sabuk',
    accent: '#7dd3fc',
    summary:
      'Cakram luas objek es purba melampaui orbit Neptunus hingga batas Heliopause tempat angin surya bertemu ruang antarbintang.',
    stats: {
      diameter: 'Zona 30–50+ SA',
      distance: '4,5–7,5 mlyr km',
      orbit: '200–350 thn',
      temp: '-223 s.d. -233 °C',
      moons: 'Pluto, Eris, Makemake, Haumea',
    },
    bars: { size: 65, distance: 94, speed: 8 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Populasi Klasik (Cubewano, 42–48 SA)',
        range: 'Orbit hampir melingkar',
        detail: 'Planetesimal es purba berinklinasi rendah seperti Arrokoth (486958) yang dikunjungi New Horizons pada 2019.',
        color: '#38bdf8',
        rOuter: 1.0,
      },
      {
        name: 'Zona Resonansi (Plutino 2:3, ~39,4 SA)',
        range: 'Terkunci gravitasi Neptunus',
        detail: 'Objek yang menyelesaikan 2 orbit setiap 3 orbit Neptunus, mencegah tabrakan meski orbitnya berpotongan.',
        color: '#818cf8',
        rOuter: 0.75,
      },
      {
        name: 'Cakram Tersebar & Heliopause (~120 SA)',
        range: 'Batas gelembung angin surya',
        detail: 'Voyager 1 (121 SA, 2012) dan Voyager 2 (119 SA, 2018) menembus Heliopause menuju medium antarbintang.',
        color: '#c084fc',
        rOuter: 0.45,
      },
    ],
    points: [
      'Sabuk Kuiper membentang sekitar 20 kali lebih lebar dan puluhan kali lebih masif dibandingkan Sabuk Asteroid utama, tersusun atas objek volatil beku (es air, metana, dan amonia) sisa nebula matahari awal.',
      'Pada 1 Januari 2019, New Horizons memotret objek Sabuk Kuiper kontak-biner Arrokoth pada jarak 43,4 SA—objek terjauh yang pernah dijelajahi wahana antariksa dari dekat, membuktikan proses akresi lembut planetesimal.',
      'Lebih jauh di luar Sabuk Kuiper terdapat Heliopause (~120 SA), batas magnetosfer Matahari tempat tekanan angin surya tertahan oleh plasma medium antarbintang.',
    ],
    reference: 'NASA Solar System Exploration · Misi New Horizons & Voyager 1/2',
    quiz: {
      question:
        'Apa nama batas fisik pada jarak ~120 SA yang telah ditembus wahana Voyager 1 dan Voyager 2 untuk memasuki ruang antarbintang?',
      options: ['Batas Roche', 'Heliopause', 'Celah Cassini'],
      correctIndex: 1,
      explanation:
        'Heliopause adalah batas terluar heliosfer tempat tekanan angin surya seimbang dan tertahan oleh medium antarbintang; Voyager 1 melewatinya pada 2012 dan Voyager 2 pada 2018.',
    },
  },
  {
    id: 'Komet',
    order: '15',
    name: 'Komet',
    group: 'minor',
    category: 'Benda Kecil Es (Komet)',
    accent: '#93c5fd',
    summary:
      'Benda kecil berorbit elips sangat lonjong yang tersusun atas es volatil dan debu silikat purba dengan ekor anti-matahari.',
    stats: {
      diameter: 'Inti 1–50 km (Koma >10⁵ km)',
      distance: 'Orbit Elips (e ≈ 0,78)',
      orbit: 'Periode pendek / panjang',
      temp: '-220 s.d. >100 °C (perihelion)',
      moons: 'Sumber: Kuiper & Awan Oort',
    },
    bars: { size: 5, distance: 60, speed: 86 },
    cutawayKind: 'sphere',
    interior: [
      {
        name: 'Koma Gas & Mantel Debu Gelap',
        range: 'Albedo permukaan ~0,04–0,06',
        detail: 'Kerak debu organik sangat gelap seperti arang (diukur misi ESA Rosetta pada komet 67P).',
        color: '#60a5fa',
        rOuter: 1.0,
      },
      {
        name: 'Lapisan Sublimasi Es Volatil',
        range: 'Es H₂O, CO₂, CO & metanol',
        detail: 'Pemanasan Matahari mengubah es padat langsung menjadi semburan jet gas (sublimasi) tanpa fase cair.',
        color: '#bae6fd',
        rOuter: 0.86,
      },
      {
        name: 'Inti Berpori Purba (Rubble-Pile / Bi-lobate)',
        range: 'Densitas ~0,53 g/cm³',
        detail: 'Interior berpori >70% ruang kosong yang mengawetkan materi asli pembentukan Tata Surya 4,6 miliar tahun lalu.',
        color: '#475569',
        rOuter: 0.58,
      },
    ],
    points: [
      'Sesuai Hukum II Kepler (kekekalan momentum sudut), komet bergerak sangat cepat saat melintasi titik terdekat dari Matahari (perihelion) dan melambat drastis di titik terjauh (aphelion).',
      'Ekor komet TIDAK selalu berada di belakang arah geraknya, melainkan selalu menunjuk menjauhi Matahari: ekor ion biru terdorong lurus oleh angin surya bermuatan, sedangkan ekor debu melengkung oleh tekanan radiasi cahaya.',
      'Misi ESA Rosetta & pendarat Philae pada komet 67P/Churyumov–Gerasimenko menemukan molekul organik kompleks (termasuk asam amino glisin) serta rasio deuterium/hidrogen air yang berbeda dari samudra Bumi.',
    ],
    reference: 'ESA Misi Rosetta (67P) · NASA JPL Comet Fact Sheet',
    quiz: {
      question:
        'Ke arah manakah ekor ion sebuah komet menunjuk ketika komet tersebut sedang bergerak menjauhi Matahari setelah melewati perihelion?',
      options: [
        'Di belakang arah gerak komet (menghadap ke arah Matahari)',
        'Tetap menjauhi Matahari (mendahului arah gerak komet) karena dorongan angin surya',
        'Tegak lurus terhadap bidang ekliptika',
      ],
      correctIndex: 1,
      explanation:
        'Kecepatan angin surya (~400–700 km/detik) jauh melampaui kecepatan orbit komet, sehingga ekor ion selalu terdorong menjauhi Matahari—bahkan mendahului kepala komet saat komet bergerak menjauh dari Matahari.',
    },
  },
  {
    id: 'Sagittarius A*',
    order: '16',
    name: 'Sagittarius A*',
    group: 'cosmic',
    category: 'Lubang Hitam Supermasif',
    accent: '#fb923c',
    summary:
      'Lubang hitam supermasif ~4,3 juta massa Matahari di pusat dinamik Galaksi Bima Sakti yang dicitrakan Event Horizon Telescope.',
    stats: {
      diameter: 'Horizon ~25,4 jt km (2 Rₛ)',
      distance: '~26.670 thn cahaya',
      orbit: 'Pusat Galaksi Bima Sakti',
      temp: 'Cakram plasma ~10¹⁰ K',
      moons: 'Gugus Bintang-S (S2 dkk.)',
    },
    bars: { size: 96, distance: 99, speed: 99 },
    cutawayKind: 'blackhole',
    interior: [
      {
        name: 'ISCO — Orbit Stabil Terdalam (3 Rₛ)',
        range: 'Radius ~38,1 juta km',
        detail: 'Batas terdalam bagi materi cakram akresi untuk mengorbit secara stabil sebelum terjun spiral ke horizon.',
        color: '#f97316',
        rOuter: 1.0,
      },
      {
        name: 'Bola Foton / Photon Sphere (1,5 Rₛ)',
        range: 'Radius ~19,0 juta km',
        detail: 'Kelengkungan ruang-waktu sangat ekstrem sehingga foton cahaya dapat dibelokkan mengorbit melingkar.',
        color: '#fde68a',
        rOuter: 0.55,
      },
      {
        name: 'Horizon Peristiwa / Radius Schwarzschild (Rₛ)',
        range: 'Rₛ = 2GM/c² ≈ 12,7 juta km',
        detail: 'Batas kausal satu arah tempat kecepatan lepas melampaui laju cahaya vakum (c = 299.792 km/detik).',
        color: '#0f172a',
        rOuter: 0.36,
      },
    ],
    points: [
      'Pemantauan astrometri inframerah orbit bintang S2 selama lebih dari 25 tahun oleh teleskop VLT (ESO) dan Keck membuktikan massa objek kompak ~4,297 × 10⁶ massa Matahari—dianugerahi Hadiah Nobel Fisika 2020 (Reinhard Genzel & Andrea Ghez).',
      'Pada Mei 2022, kolaborasi Event Horizon Telescope (EHT) merilis citra interferometri radio gelombang milimeter (1,3 mm) langsung dari bayangan Sagittarius A* yang dikelilingi cincin emisi plasma relativistik.',
      'Berdasarkan solusi Schwarzschild Relativitas Umum Einstein, radius horizon peristiwa Sgr A* (~12,7 juta km) lebih kecil daripada seperempat jarak orbit Merkurius ke Matahari, disertai efek pergeseran merah gravitasi dan presesi Schwarzschild pada orbit bintang S2.',
    ],
    reference: 'Event Horizon Telescope Collaboration (2022) · ESO GRAVITY · Nobel Fisika 2020',
    quiz: {
      question:
        'Bukti observasional apakah yang pertama kali memastikan massa ~4,3 juta massa Matahari pada lubang hitam Sagittarius A* sebelum dicitrakan EHT?',
      options: [
        'Pengukuran langsung cahaya tampak yang dipancarkan dari dalam horizon peristiwa',
        'Pelacakan presisi orbit Keplerian dan relativistik gugus bintang dekat pusat galaksi (khususnya bintang S2) selama puluhan tahun',
        'Pantulan gelombang radar yang dikirim dari wahana Voyager 1',
      ],
      correctIndex: 1,
      explanation:
        'Bintang S2 mengorbit Sgr A* dengan periode ~16 tahun dan kecepatan perisenter ~7.650 km/detik (~2,55% kecepatan cahaya), memungkinkan perhitungan presisi massa pusat melalui mekanika orbit dan Relativitas Umum.',
    },
  },
  {
    id: 'Awan Oort & Alpha Centauri',
    order: '17',
    name: 'Awan Oort & Alpha Centauri',
    group: 'cosmic',
    category: 'Lingkungan Antorbintang Lokal',
    accent: '#93c5fd',
    cosmicZoomLevel: 1.6,
    summary:
      'Cangkang sferis triliunan inti komet es di batas gravitasi Matahari serta tetangga bintang terdekat sejauh 4–40 tahun cahaya.',
    stats: {
      diameter: 'Oort ~2–3,2 tc (~10⁵ SA)',
      distance: 'Proxima Centauri: 4,246 tc',
      orbit: 'Oort: jutaan tahun',
      temp: 'Ruang antarbintang ~3–10 K',
      moons: 'Alpha Cen A/B, Proxima, Sirius',
    },
    bars: { size: 74, distance: 96, speed: 18 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Tetangga Bintang Lokal (Radius 4–40 tc)',
        range: 'Proxima (4,24 tc) · Sirius (8,6 tc)',
        detail: 'Mencakup sistem tiga bintang Alpha Centauri, Bintang Barnard (5,96 tc), Sirius A/B, Tau Ceti, dan TRAPPIST-1.',
        color: '#fde68a',
        rOuter: 1.0,
      },
      {
        name: 'Awan Oort Luar Sferis (20.000–100.000 SA)',
        range: 'Batas Sphere of Influence Matahari',
        detail: 'Cangkang bola renggang inti es purba yang terikat sangat lemah oleh gravitasi Matahari; sumber komet periode panjang.',
        color: '#60a5fa',
        rOuter: 0.66,
      },
      {
        name: 'Awan Oort Dalam / Awan Hills (2.000–20.000 SA)',
        range: 'Cakram donat bagian dalam',
        detail: 'Cadangan planetesimal es berbentuk torus yang menyuplai kembali Awan Oort luar saat terganggu pasang surut galaksi.',
        color: '#38bdf8',
        rOuter: 0.34,
      },
    ],
    points: [
      'Diusulkan secara teoretis oleh astronom Belanda Jan Oort (1950), Awan Oort membentang hingga ~100.000 SA (~1,58 tahun cahaya)—hampir separuh jalan menuju bintang terdekat—sebagai batas dominasi gravitasi (bola Hill) Matahari.',
      'Sistem bintang terdekat dari Tata Surya adalah Alpha Centauri, terdiri atas pasangan bintang mirip Matahari (Alpha Centauri A kelas G2V dan B kelas K1V) serta katai merah Proxima Centauri pada jarak 4,2465 tahun cahaya (~40,17 triliun km).',
      'Observasi kecepatan radial ESO mengonfirmasi eksoplanet seukuran Bumi (Proxima Centauri b, massa minimum ~1,07 M⊕) yang mengorbit di dalam zona layak huni Proxima Centauri dengan periode 11,2 hari.',
    ],
    reference: 'Jan Oort (1950) · ESA Gaia DR3 · ESO Pale Red Dot (Anglada-Escudé dkk., 2016)',
    quiz: {
      question:
        'Bintang manakah yang saat ini berjarak fisik paling dekat dari Matahari dan Tata Surya kita?',
      options: [
        'Sirius A di rasi Canis Major (8,60 tahun cahaya)',
        'Proxima Centauri dalam sistem tiga bintang Alpha Centauri (4,246 tahun cahaya)',
        'Bintang Utara Polaris (433 tahun cahaya)',
      ],
      correctIndex: 1,
      explanation:
        'Proxima Centauri merupakan katai merah bermassa rendah yang terikat gravitasi dengan pasangan Alpha Centauri A/B dan berada pada jarak 4,2465 tahun cahaya—bintang terdekat dari Matahari.',
    },
  },
  {
    id: 'Bima Sakti',
    order: '18',
    name: 'Bima Sakti',
    group: 'cosmic',
    category: 'Galaksi Spiral Berpalang (SBbc)',
    accent: '#c4b5fd',
    cosmicZoomLevel: 2.65,
    summary:
      'Galaksi spiral berpalang berdiameter ~100.000 tahun cahaya tempat Tata Surya mengorbit di Lengan Orion.',
    stats: {
      diameter: '~100.000 thn cahaya',
      distance: 'Tata Surya di ~26.670 tc',
      orbit: '~225–250 jt thn (1 thn galaksi)',
      temp: '100–400 miliar bintang',
      moons: '>60 galaksi satelit (LMC/SMC)',
    },
    bars: { size: 84, distance: 97, speed: 92 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Halo Galaksi & Materi Gelap (Dark Matter Halo)',
        range: 'Radius >300.000 thn cahaya',
        detail: 'Selubung sferis gugus bola tua & materi gelap tak tampak yang menjaga kurva rotasi bintang luar tetap datar.',
        color: '#818cf8',
        rOuter: 1.0,
      },
      {
        name: 'Cakram Spiral & Lengan Orion (Lokasi Tata Surya)',
        range: 'Radius 10.000–50.000 tc',
        detail: 'Cakram tipis gas, debu antarbintang, serta bintang muda biru; Tata Surya berada di Lengan Lokal (Orion Spur).',
        color: '#38bdf8',
        rOuter: 0.68,
      },
      {
        name: 'Tonjolan Pusat Berpalang (Galactic Bar & Bulge)',
        range: 'Radius 0–10.000 tc (Inti Sgr A*)',
        detail: 'Struktur palang bintang tua kuning-merah padat yang mengelilingi lubang hitam supermasif Sagittarius A*.',
        color: '#fbbf24',
        rOuter: 0.25,
      },
    ],
    points: [
      'Astrometri tiga dimensi dari lebih dari 1,8 miliar bintang oleh satelit ESA Gaia memastikan bahwa Bima Sakti merupakan galaksi spiral berpalang (SBbc) dengan struktur cakram luar yang sedikit melengkung (warped disc).',
      'Tata Surya tidak berada di pusat galaksi, melainkan di cabang spiral Lengan Orion (~26.670 tahun cahaya dari pusat) dan bergerak mengitari pusat galaksi dengan kecepatan ~220–230 km/detik.',
      'Kurva rotasi Bima Sakti menunjukkan bahwa bintang-bintang di tepi luar cakram bergerak jauh lebih cepat daripada prediksi massa tampak saja, membuktikan keberadaan halo materi gelap (dark matter) bermassa ~10¹² massa Matahari.',
    ],
    reference: 'ESA Misi Gaia DR3 · NASA Astrophysics · ESO',
    quiz: {
      question:
        'Di bagian struktur Galaksi Bima Sakti manakah Tata Surya kita berada?',
      options: [
        'Tepat di dalam tonjolan pusat galaksi dekat Sagittarius A*',
        'Di Lengan Lokal (Lengan Orion) sekitar 26.000–27.000 tahun cahaya dari pusat galaksi',
        'Di luar cakram galaksi di dalam Awan Magellan Besar',
      ],
      correctIndex: 1,
      explanation:
        'Tata Surya mengorbit di Lengan Orion (antara Lengan Perseus dan Lengan Sagittarius) sekitar separuh perjalanan dari pusat galaksi menuju tepi cakram bintang.',
    },
  },
  {
    id: 'Grup Lokal & Andromeda',
    order: '19',
    name: 'Grup Lokal & Andromeda',
    group: 'cosmic',
    category: 'Gugus Galaksi Lokal',
    accent: '#a5b4fc',
    cosmicZoomLevel: 3.65,
    summary:
      'Kawanan >80 galaksi berdiameter ~10 juta tahun cahaya yang didominasi pasangan gravitasi Bima Sakti dan Andromeda (M31).',
    stats: {
      diameter: '~10 juta thn cahaya',
      distance: 'Andromeda: 2,54 juta tc',
      orbit: 'Penggabungan ~4,5 mlyr thn',
      temp: '~1 triliun bintang (M31)',
      moons: 'Bima Sakti, M31, M33, LMC, SMC',
    },
    bars: { size: 90, distance: 98, speed: 70 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Galaksi Triangulum (M33) & Katai Sferoidal',
        range: 'Bentang hingga ~5 juta tc',
        detail: 'Galaksi terbesar ketiga di Grup Lokal (~2,73 juta tc) beserta puluhan galaksi katai satelit.',
        color: '#818cf8',
        rOuter: 1.0,
      },
      {
        name: 'Sistem Andromeda (M31, M32, M110)',
        range: 'Jarak 2,54 juta tc (~778 kpc)',
        detail: 'Galaksi spiral terbesar di Grup Lokal (diameter ~152.000–220.000 tc) yang bergerak mendekati Bima Sakti.',
        color: '#fbbf24',
        rOuter: 0.65,
      },
      {
        name: 'Subgrup Bima Sakti & Awan Magellan (LMC/SMC)',
        range: 'Pusat Referensi Pengamat',
        detail: 'Bima Sakti dikelilingi galaksi satelit Awan Magellan Besar (~163.000 tc) dan Kecil (~206.000 tc).',
        color: '#38bdf8',
        rOuter: 0.32,
      },
    ],
    points: [
      'Grup Lokal mencakup lebih dari 80 galaksi yang terikat gravitasi dalam diameter ~10 juta tahun cahaya (~3 megaparsek), dengan pusat massa bersama terletak di ruang antargalaksi antara Bima Sakti dan Galaksi Andromeda (M31).',
      'Berbeda dengan mayoritas galaksi jauh yang mengalami pergeseran merah (redshift) akibat ekspansi semesta, Andromeda mengalami pergeseran biru (blueshift) karena tarikan gravitasi lokal mendekatkannya ke Bima Sakti dengan laju ~110 km/detik.',
      'Pengukuran gerak diri (proper motion) Teleskop Hubble menunjukkan bahwa Bima Sakti dan Andromeda akan berinteraksi dan melebur menjadi satu galaksi elips raksasa dalam ~4,5 miliar tahun, tanpa tabrakan fisik langsung antar bintang karena jarak antarbintang yang sangat renggang.',
    ],
    reference: 'NASA/ESA Hubble (van der Marel dkk., 2012) · ESA Gaia · NED Extragalactic Database',
    quiz: {
      question:
        'Mengapa cahaya Galaksi Andromeda (M31) menunjukkan pergeseran biru (blueshift) saat diamati dari Bumi, padahal alam semesta secara global sedang memuai?',
      options: [
        'Karena Andromeda berusia jauh lebih muda dan hanya berisi bintang biru raksasa',
        'Karena tarikan gravitasi bersama di dalam Grup Lokal mengatasi pemuaian ruang lokal sehingga Andromeda bergerak mendekati Bima Sakti (~110 km/detik)',
        'Karena cahaya Andromeda memantul dari Awan Oort',
      ],
      correctIndex: 1,
      explanation:
        'Pada skala lokal (<10 juta tahun cahaya), ikatan gravitasi antara Bima Sakti dan Andromeda lebih kuat daripada laju ekspansi Hubble sehingga kedua galaksi saling mendekat.',
    },
  },
  {
    id: 'Supergugus Laniakea',
    order: '20',
    name: 'Supergugus Laniakea',
    group: 'cosmic',
    category: 'Supergugus Galaksi',
    accent: '#fcd34d',
    cosmicZoomLevel: 4.65,
    summary:
      'Daerah aliran gravitasi raksasa selebar ~520 juta tahun cahaya berisi ~100.000 galaksi yang mengalir menuju Great Attractor.',
    stats: {
      diameter: '~520 juta thn cahaya',
      distance: 'Great Attractor: ~150–250 jt tc',
      orbit: 'Laju alir ~600 km/detik',
      temp: '~100.000 galaksi (~10¹⁷ M☉)',
      moons: 'Grup Lokal, Gugus Virgo, Hydra–Centaurus',
    },
    bars: { size: 94, distance: 99, speed: 82 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Batas Daerah Aliran Kosmik (Watershed Boundary)',
        range: 'Bentang ~160 megaparsek (520 jt tc)',
        detail: 'Garis batas tempat aliran kecepatan galaksi berpisah menuju supergugus tetangga Perseus–Pisces.',
        color: '#60a5fa',
        rOuter: 1.0,
      },
      {
        name: 'Cabang Gugus Virgo & Grup Lokal Kita',
        range: 'Gugus Virgo ~54 juta tc',
        detail: 'Grup Lokal berada di pinggiran filamen yang mengalir melewati Gugus Virgo menuju pusat Laniakea.',
        color: '#38bdf8',
        rOuter: 0.65,
      },
      {
        name: 'Lembah Gravitasi Pusat — The Great Attractor',
        range: 'Wilayah Gugus Norma & Centaurus',
        detail: 'Titik konvergensi lembah potensial gravitasi tempat puluhan ribu galaksi Laniakea bermuara.',
        color: '#fbbf24',
        rOuter: 0.28,
      },
    ],
    points: [
      'Dipetakan pertama kali pada tahun 2014 oleh R. Brent Tully, Hélène Courtois, Yehuda Hoffman, dan Daniel Pomarède (Nature) menggunakan katalog kecepatan pekuliar Cosmicflows-2 dari >8.000 galaksi; nama "Laniakea" berarti "surga yang tak terukur luasnya" dalam bahasa Hawaii.',
      'Laniakea didefinisikan berdasarkan batas aliran dinamik (gravitational watershed): seluruh ~100.000 galaksi di dalamnya mengalir mengikuti filamen gravitasi menuju lembah tarikan pusat di kawasan Gugus Norma yang dikenal sebagai The Great Attractor.',
      'Tidak seperti Grup Lokal yang terikat permanen, Laniakea tidak terikat gravitasi secara keseluruhan dalam jangka panjang; ekspansi dipercepat energi gelap (dark energy) kelak akan merenggangkan gugus-gugus penyusunnya.',
    ],
    reference: 'Tully, Courtois, Hoffman & Pomarède (Nature 513, 71–73, 2014) · Cosmicflows-4',
    quiz: {
      question:
        'Berdasarkan kriteria fisik apakah batas Supergugus Laniakea didefinisikan oleh tim astronom Brent Tully dkk. (2014)?',
      options: [
        'Dinding padat gas hidrogen yang mengurung cahaya di sekeliling supergugus',
        'Daerah aliran kecepatan pekuliar galaksi (gravitational watershed) yang garis arusnya memusat menuju lembah gravitasi Great Attractor',
        'Batas jangkauan maksimum sinyal radio teleskop Bumi',
      ],
      correctIndex: 1,
      explanation:
        'Dengan mengurangi laju pemuaian kosmik Hubble dari gerak tiap galaksi, peta aliran kecepatan pekuliar 3D menunjukkan wilayah "daerah aliran sungai gravitasi" tempat galaksi mengalir menuju pusat tarikan yang sama.',
    },
  },
  {
    id: 'Jaring Kosmik',
    order: '21',
    name: 'Jaring Kosmik',
    group: 'cosmic',
    category: 'Struktur Skala Besar Kosmik',
    accent: '#818cf8',
    cosmicZoomLevel: 5.65,
    summary:
      'Arsitektur skala raksasa alam semesta berupa jaringan filamen materi gelap dan miliaran galaksi yang mengitari rongga hampa kosmik.',
    stats: {
      diameter: 'Skala 2–10+ miliar tc',
      distance: 'Void rata-rata: 100–330 jt tc',
      orbit: 'Evolusi 13,8 miliar thn',
      temp: '~5% Baryon · ~27% Dark Matter',
      moons: 'Filamen, Simpul Supergugus & Cosmic Voids',
    },
    bars: { size: 97, distance: 100, speed: 88 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Rongga Hampa Kosmik (Cosmic Voids)',
        range: ' Mencakup ~80% volume semesta',
        detail: 'Ruang raksasa berdensitas sangat rendah (hanya <10% kerapatan rata-rata), contohnya Boötes Void (~330 juta tc).',
        color: '#1e293b',
        rOuter: 1.0,
      },
      {
        name: 'Filamen Galaksi & Perancah Materi Gelap',
        range: 'Panjang ratusan juta tc',
        detail: 'Jembatan silindris gas antargalaksi hangat-panas (WHIM) dan materi gelap dingin yang menghubungkan gugus galaksi.',
        color: '#6366f1',
        rOuter: 0.68,
      },
      {
        name: 'Simpul Supergugus Masif (Shapley, Sloan Great Wall)',
        range: 'Titik persilangan filamen',
        detail: 'Konsentrasi massa tertinggi tempat beberapa filamen bertemu, seperti Supergugus Shapley dan Tembok Besar Sloan.',
        color: '#fbbf24',
        rOuter: 0.30,
      },
    ],
    points: [
      'Survei pergeseran merah tiga dimensi jutaan galaksi (2dF, Sloan Digital Sky Survey / SDSS, DESI, dan teleskop antariksa ESA Euclid) membuktikan bahwa galaksi tidak tersebar acak, melainkan membentuk jaringan filamen bercabang yang menyerupai busa atau jaringan saraf.',
      'Kerangka dasar Jaring Kosmik dibentuk oleh gravitasi materi gelap dingin (Cold Dark Matter, ~26,8% kandungan energi semesta), yang menarik gas hidrogen-helium baryonik (~4,9%) ke sepanjang filamen untuk membentuk bintang dan galaksi.',
      'Di atas skala ~300–400 juta tahun cahaya (~100 megaparsek), jaringan filamen dan void ini tampak seragam ke segala arah—dikenal sebagai End of Greatness yang mengonfirmasi Prinsip Kosmologi (homogenitas dan isotropi skala besar).',
    ],
    reference: 'SDSS / DESI Collaboration · ESA Euclid Mission · Simulasi Kosmologi Millennium & IllustrisTNG',
    quiz: {
      question:
        'Komponen fisik apakah yang membentuk kerangka gravitasi utama Jaring Kosmik sehingga gas biasa tertarik berkumpul membentuk filamen galaksi?',
      options: [
        'Angin surya dari bintang-bintang deret utama',
        'Materi gelap dingin (Cold Dark Matter) yang tumbuh dari fluktuasi kepadatan awal alam semesta',
        'Medan magnet dari planet-planet raksasa gas',
      ],
      correctIndex: 1,
      explanation:
        'Materi gelap tidak berinteraksi dengan tekanan radiasi foton awal, sehingga lebih dahulu runtuh membentuk perancah filamen gravitasi yang kemudian menarik materi baryonik (gas biasa) setelah masa rekombinasi.',
    },
  },
  {
    id: 'Alam Semesta Teramati',
    order: '22',
    name: 'Alam Semesta Teramati',
    group: 'cosmic',
    category: 'Horizon Kosmologi (FLRW)',
    accent: '#38bdf8',
    cosmicZoomLevel: 6.5,
    summary:
      'Bola horizon kausal berdiameter ~93 miliar tahun cahaya yang dibatasi oleh cahaya tertua Radiasi Latar Gelombang Mikro Kosmik (CMB).',
    stats: {
      diameter: '~93,0 miliar thn cahaya',
      distance: 'Radius komoving ~46,5 mlyr tc',
      orbit: 'Usia: 13,787 ± 0,020 mlyr thn',
      temp: 'CMB: 2,72548 K (±10⁻⁵)',
      moons: '~2 triliun galaksi · ~68,3% Dark Energy',
    },
    bars: { size: 100, distance: 100, speed: 100 },
    cutawayKind: 'structure',
    interior: [
      {
        name: 'Permukaan Hamburan Terakhir CMB (z ≈ 1100)',
        range: '380.000 thn pasca-Big Bang',
        detail: 'Kulit bola radiasi termal 2,725 K yang dipetakan presisi oleh satelit COBE, WMAP, dan ESA Planck.',
        color: '#0ea5e9',
        rOuter: 1.0,
      },
      {
        name: 'Era Reionisasi & Galaksi Awal (JWST, z ≈ 6–14+)',
        range: 'Ratusan juta thn pertama',
        detail: 'Galaksi-galaksi generasi awal berjarak komoving >30 miliar tc yang cahayanya tergeser merah ke inframerah.',
        color: '#818cf8',
        rOuter: 0.72,
      },
      {
        name: 'Volume Jaring Kosmik & Pengamat di Pusat Horizon',
        range: 'Radius kausal 46,5 miliar tc',
        detail: 'Setiap pengamat berada di pusat bola horizon teramatinya sendiri karena batas kecepatan rambat cahaya di ruang yang memuai.',
        color: '#fbbf24',
        rOuter: 0.36,
      },
    ],
    points: [
      'Meskipun alam semesta berusia 13,787 miliar tahun (Planck 2018), diameter Alam Semesta Teramati mencapai ~93 miliar tahun cahaya (radius ~46,5 miliar tahun cahaya) karena ruang metrik itu sendiri terus memuai selama foton cahaya merambat menuju Bumi.',
      'Dinding optik terjauh yang membatasi bola ini adalah Radiasi Latar Belakang Gelombang Mikro Kosmik (CMB)—foton purba dari saat plasma hidrogen-helium mendingin di bawah ~3.000 K menjadi atom netral transparan ~380.000 tahun setelah Big Bang.',
      'Bola 93 miliar tahun cahaya ini BUKAN tepi fisik seluruh alam semesta, melainkan batas horizon kausal cahaya yang sempat tiba di Bumi; pengukuran kelengkungan spasial Planck (Ωₖ ≈ 0,0007 ± 0,0019) menunjukkan ruang semesta datar secara geometris dan membentang jauh melampaui horizon teramati.',
    ],
    reference: 'Planck Collaboration VI (A&A 641, A6, 2020) · NASA WMAP & JWST · Metrik Kosmologi FLRW',
    quiz: {
      question:
        'Mengapa radius Alam Semesta Teramati mencapai ~46,5 miliar tahun cahaya (diameter ~93 miliar tahun cahaya) padahal usia alam semesta baru ~13,8 miliar tahun?',
      options: [
        'Karena cahaya bergerak jauh melampaui laju cahaya vakum lokal saat menembus ruang hampa',
        'Karena ruang metrik alam semesta terus memuai selama 13,8 miliar tahun perjalanan cahaya tersebut menuju pengamat',
        'Karena cahaya memantul bolak-balik tiga kali di dinding tepi semesta',
      ],
      correctIndex: 1,
      explanation:
        'Dalam relativitas umum (metrik FLRW), titik sumber yang memancarkan foton CMB 13,8 miliar tahun lalu kini telah terbawa pemuaian ruang hingga berjarak komoving ~46,5 miliar tahun cahaya ke segala arah.',
    },
  },
]

export const SOLAR_LESSON_MAP: Record<string, SolarLesson> = Object.fromEntries(
  SOLAR_LESSONS.map((l) => [l.id, l])
)

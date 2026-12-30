export interface SolarQuiz {
  question: string
  options: [string, string, string]
  correctIndex: 0 | 1 | 2
  explanation: string
}

export interface SolarLesson {
  id: string
  order: string
  name: string
  category: 'Bintang Deret Utama (G2V)' | 'Planet Terestrial' | 'Raksasa Gas' | 'Raksasa Es'
  accent: string
  summary: string
  stats: {
    diameter: string
    distance: string
    orbit: string
    temp: string
    moons: string
  }
  bars: {
    size: number // 0..100 visual comparative bar
    distance: number
    speed: number
  }
  points: string[]
  reference: string
  quiz: SolarQuiz
}

export const SOLAR_LESSONS: SolarLesson[] = [
  {
    id: 'Matahari',
    order: '00',
    name: 'Matahari',
    category: 'Bintang Deret Utama (G2V)',
    accent: '#ffb03a',
    summary: 'Bintang deret utama kelas spektrum G2V yang menjadi pusat gravitasi dan sumber energi utama Tata Surya.',
    stats: {
      diameter: '1.392.700 km',
      distance: 'Pusat (0 SA)',
      orbit: '±230 jt thn (Galaksi)',
      temp: '~5.500 °C (fotosfer)',
      moons: '8 Planet',
    },
    bars: { size: 100, distance: 4, speed: 95 },
    points: [
      'Menyumbang sekitar 99,86% dari total massa Tata Surya (~1,989 × 10³⁰ kg), sehingga medan gravitasinya mendominasi dinamika orbit seluruh planet dan benda kecil.',
      'Energi dihasilkan melalui reaksi fusi nuklir rantai proton–proton di inti (~15 juta °C) yang mengubah hidrogen menjadi helium; radiasi cahayanya menempuh jarak 1 SA ke Bumi rata-rata dalam 8 menit 20 detik.',
      'Spektrum pancaran fotosfer mencakup seluruh panjang gelombang tampak sehingga secara intrinsik berwarna putih; rona kekuningan dari permukaan Bumi terjadi akibat hamburan Rayleigh cahaya biru di atmosfer.',
    ],
    reference: 'NASA NSSDCA Sun Fact Sheet · IAU',
    quiz: {
      question: 'Berdasarkan spektrum radiasinya di luar atmosfer Bumi, apa warna intrinsik cahaya Matahari?',
      options: ['Kuning pekat', 'Putih', 'Jingga kemerahan'],
      correctIndex: 1,
      explanation: 'Fotosfer Matahari memancarkan seluruh spektrum cahaya tampak secara relatif merata sehingga berwarna putih; warna kuning di permukaan Bumi disebabkan oleh hamburan Rayleigh di atmosfer.',
    },
  },
  {
    id: 'Merkurius',
    order: '01',
    name: 'Merkurius',
    category: 'Planet Terestrial',
    accent: '#cbd5e1',
    summary: 'Planet terestrial terkecil dan terdekat dari Matahari dengan eksosfer tipis serta inti logam yang sangat dominan.',
    stats: {
      diameter: '4.879 km',
      distance: '57,9 jt km (0,39 SA)',
      orbit: '87,97 hari',
      temp: '-180 s.d. 430 °C',
      moons: '0',
    },
    bars: { size: 12, distance: 12, speed: 100 },
    points: [
      'Meskipun berjarak paling dekat dengan Matahari, Merkurius bukan planet terpanas karena hanya memiliki eksosfer tipis tanpa efek rumah kaca; suhu permukaannya turun hingga -180 °C pada sisi malam.',
      'Observasi radar dan instrumen wahana NASA MESSENGER mengonfirmasi endapan es air di dasar kawah kutub yang berada dalam bayangan permanen akibat kemiringan sumbu rotasi yang sangat kecil (0,034°).',
      'Inti besi-nikelnya mencakup ~85% radius planet; pendinginan dan pemadatan inti tersebut menyebabkan kontraksi radius hingga ~7 km yang membentuk tebing sesar naik (lobate scarps) secara global.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · Misi NASA MESSENGER',
    quiz: {
      question: 'Mengapa Merkurius tidak menjadi planet terpanas di Tata Surya meskipun paling dekat dengan Matahari?',
      options: [
        'Albedonya memantulkan hampir seluruh radiasi Matahari',
        'Tidak memiliki atmosfer tebal untuk memerangkap panas melalui efek rumah kaca',
        'Periode revolusinya terlalu singkat untuk menyerap panas',
      ],
      correctIndex: 1,
      explanation: 'Tanpa atmosfer tebal, energi panas cepat dilepaskan kembali ke ruang angkasa pada sisi malam. Suhu permukaan rata-rata tertinggi dimiliki oleh Venus (464 °C).',
    },
  },
  {
    id: 'Venus',
    order: '02',
    name: 'Venus',
    category: 'Planet Terestrial',
    accent: '#f5cba7',
    summary: 'Planet terestrial dengan efek rumah kaca ekstrem, tekanan permukaan tinggi, dan arah rotasi retrograde.',
    stats: {
      diameter: '12.104 km',
      distance: '108,2 jt km (0,72 SA)',
      orbit: '224,7 hari',
      temp: '464 °C (rata-rata)',
      moons: '0',
    },
    bars: { size: 22, distance: 20, speed: 78 },
    points: [
      'Atmosfernya tersusun atas ~96,5% karbon dioksida dengan lapisan awan asam sulfat (H₂SO₄), memicu efek rumah kaca tak terkendali dengan suhu rata-rata 464 °C dan tekanan permukaan ~92 bar.',
      'Venus mengalami rotasi retrograde (berlawanan arah revolusinya) dengan periode rotasi sideris 243 hari Bumi—lebih lama daripada periode revolusinya yang hanya 224,7 hari Bumi.',
      'Akibat kombinasi arah rotasi retrograde dan gerak orbitnya, Matahari tampak terbit dari barat dan terbenam di timur, dengan durasi satu hari matahari (solar day) sekitar 116,75 hari Bumi.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · Misi Magellan & ESA Venus Express',
    quiz: {
      question: 'Bagaimana perbandingan periode rotasi sideris Venus terhadap periode revolusinya mengelilingi Matahari?',
      options: [
        'Periode revolusinya lebih lama dibandingkan periode rotasi siderisnya',
        'Periode rotasi siderisnya (243 hari Bumi) lebih lama daripada revolusinya (224,7 hari Bumi)',
        'Keduanya memiliki durasi yang identik karena terkunci pasang surut',
      ],
      correctIndex: 1,
      explanation: 'Venus berotasi sangat lambat secara retrograde (243 hari Bumi untuk satu putaran sideris), melebihi waktu yang dibutuhkan untuk satu revolusi penuh (224,7 hari Bumi).',
    },
  },
  {
    id: 'Bumi',
    order: '03',
    name: 'Bumi',
    category: 'Planet Terestrial',
    accent: '#38e8ff',
    summary: 'Planet terestrial terpadat di Tata Surya dengan hidrosfer cair stabil, lempeng tektonik aktif, dan magnetosfer pelindung.',
    stats: {
      diameter: '12.756 km (ekuatorial)',
      distance: '149,6 jt km (1,00 SA)',
      orbit: '365,26 hari',
      temp: '15 °C (rata-rata)',
      moons: '1 (Bulan)',
    },
    bars: { size: 24, distance: 28, speed: 66 },
    points: [
      'Bumi berbentuk sferoid pepat (oblate spheroid) dengan diameter ekuatorial 12.756 km dan diameter kutub 12.714 km akibat gaya sentrifugal dari rotasi pada sumbunya.',
      'Kecepatan orbit rata-rata Bumi mengelilingi Matahari sebesar 29,78 km/detik (~107.200 km/jam), sedangkan medan magnet dari efek geodinamo inti luar cair melindungi atmosfer dari erosi angin surya.',
      'Pengukuran Lunar Laser Ranging membuktikan bahwa Bulan menjauh dari Bumi rata-rata 3,8 cm per tahun akibat transfer momentum sudut melalui gesekan pasang surut samudra.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · JPL Lunar Laser Ranging',
    quiz: {
      question: 'Apa mekanisme fisika utama yang menyebabkan jarak rata-rata Bulan menjauh ~3,8 cm per tahun dari Bumi?',
      options: [
        'Tekanan radiasi Matahari yang mendorong permukaan Bulan',
        'Transfer momentum sudut akibat gaya dan gesekan pasang surut Bumi–Bulan',
        'Penurunan massa inti Bumi akibat peluruhan radioaktif',
      ],
      correctIndex: 1,
      explanation: 'Tonjolan pasang surut samudra yang sedikit mendahului posisi Bulan memberikan torsi gravitasi yang memperlambat rotasi Bumi sekaligus memindahkan momentum sudut ke orbit Bulan.',
    },
  },
  {
    id: 'Mars',
    order: '04',
    name: 'Mars',
    category: 'Planet Terestrial',
    accent: '#fb7185',
    summary: 'Planet terestrial beratmosfer tipis kaya CO₂ dengan permukaan oksida besi dan bentang vulkanik raksasa.',
    stats: {
      diameter: '6.792 km',
      distance: '227,9 jt km (1,52 SA)',
      orbit: '687,0 hari',
      temp: '-65 °C (rata-rata)',
      moons: '2 (Phobos, Deimos)',
    },
    bars: { size: 16, distance: 38, speed: 54 },
    points: [
      'Olympus Mons merupakan gunung berapi perisai tertinggi yang diketahui di Tata Surya, menjulang ~21,9 km di atas datum Mars (~2,5 kali ketinggian Gunung Everest di atas permukaan laut) dengan diameter dasar ~600 km.',
      'Percepatan gravitasi permukaan Mars sebesar 3,72 m/s² (~38% gravitasi Bumi), sementara tekanan atmosfer rata-ratanya kurang dari 1% tekanan permukaan laut Bumi.',
      'Observasi wahana penjelajah NASA (Spirit, Curiosity, Perseverance) mencatat cahaya senja kebiruan di sekitar Matahari akibat hamburan Mie maju oleh partikel debu halus atmosfer Mars.',
    ],
    reference: 'NASA NSSDCA Planetary Fact Sheet · Misi Mars Science Laboratory',
    quiz: {
      question: 'Mengapa pemandangan Matahari terbenam di Mars tampak berwarna kebiruan di sekitar cakrawala Matahari?',
      options: [
        'Kandungan gas oksigen dan nitrogen yang lebih pekat dibandingkan Bumi',
        'Hamburan Mie maju oleh partikel debu halus atmosfer Mars yang meneruskan cahaya biru ke arah pengamat',
        'Pemantulan langsung dari tudung es karbon dioksida di kutub selatan',
      ],
      correctIndex: 1,
      explanation: 'Partikel debu mikroskopis Mars cenderung menghamburkan cahaya merah ke sudut lebar, sementara cahaya biru lebih banyak dihamburkan ke depan (forward scattering) di sekitar piringan Matahari.',
    },
  },
  {
    id: 'Jupiter',
    order: '05',
    name: 'Jupiter',
    category: 'Raksasa Gas',
    accent: '#f59e0b',
    summary: 'Planet terbesar di Tata Surya yang tersusun dominan hidrogen-helium dengan rotasi tercepat dan magnetosfer terkuat.',
    stats: {
      diameter: '142.984 km',
      distance: '778,5 jt km (5,20 SA)',
      orbit: '11,86 thn',
      temp: '-110 °C (pada 1 bar)',
      moons: '115 (IAU/JPL)',
    },
    bars: { size: 92, distance: 56, speed: 34 },
    points: [
      'Massa Jupiter (~317,8 massa Bumi) melampaui 2,5 kali gabungan massa seluruh planet lain di Tata Surya, dengan atmosfer yang tersusun dominan atas hidrogen (~90%) dan helium (~10%).',
      'Periode rotasi sideris Jupiter hanya ~9 jam 55 menit—tercepat di antara seluruh planet—sehingga menghasilkan kepepatan kutub yang jelas dan sistem pita arus jet atmosfer yang stabil.',
      'Bintik Merah Besar (Great Red Spot) merupakan pusaran antisiklon bertekanan tinggi yang telah teramati secara kontinu sejak abad ke-19 dengan diameter ~16.000 km (melebihi diameter Bumi).',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Juno',
    quiz: {
      question: 'Berapa perkiraan periode rotasi sideris Jupiter sebagai planet dengan putaran tercepat di Tata Surya?',
      options: ['Sekitar 9 jam 55 menit', 'Sekitar 24 jam 37 menit', 'Sekitar 58 jam 15 menit'],
      correctIndex: 0,
      explanation: 'Meski berdiameter ekuatorial 142.984 km, Jupiter menyelesaikan satu rotasi penuh dalam ~9 jam 55 menit (Sistem III berdasarkan emisi radio magnetosfernya).',
    },
  },
  {
    id: 'Saturnus',
    order: '06',
    name: 'Saturnus',
    category: 'Raksasa Gas',
    accent: '#fde047',
    summary: 'Raksasa gas dengan sistem cincin es air paling luas serta densitas rata-rata terendah di antara seluruh planet.',
    stats: {
      diameter: '120.536 km',
      distance: '1,43 mlyr km (9,58 SA)',
      orbit: '29,45 thn',
      temp: '-140 °C (pada 1 bar)',
      moons: '293 (IAU/JPL)',
    },
    bars: { size: 80, distance: 70, speed: 24 },
    points: [
      'Massa jenis rata-rata Saturnus hanya 0,687 g/cm³—satu-satunya planet di Tata Surya yang densitas rata-ratanya lebih rendah daripada air cair (1,00 g/cm³) karena dominasi hidrogen dan helium.',
      'Sistem cincin utamanya membentang hingga ~282.000 km dan tersusun lebih dari 90% partikel es air, namun ketebalan vertikal rata-ratanya hanya sekitar 10–100 meter (terukur oleh misi Cassini).',
      'Di lintang kutub utara terdapat arus jet atmosfer berbentuk heksagonal persisten berdiameter ~29.000 km yang ditemukan wahana Voyager (1981) dan dipetakan rinci oleh Cassini.',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Cassini–Huygens',
    quiz: {
      question: 'Apa komposisi material dominan penyusun sistem cincin utama Saturnus berdasarkan pengamatan spektroskopi dan misi Cassini?',
      options: [
        'Partikel silikat padat dan fragmen logam besi',
        'Partikel es air (>90%) dengan sedikit campuran debu batuan',
        'Kristal amonia beku dan gas metana padat',
      ],
      correctIndex: 1,
      explanation: 'Data spektroskopi dan wahana Cassini menunjukkan bahwa cincin utama Saturnus tersusun lebih dari 90% partikel es air murni berukuran mikrometer hingga beberapa meter.',
    },
  },
  {
    id: 'Uranus',
    order: '07',
    name: 'Uranus',
    category: 'Raksasa Es',
    accent: '#67e8f9',
    summary: 'Raksasa es dengan kemiringan sumbu rotasi ekstrem 97,77° dan suhu tropopause terendah di Tata Surya.',
    stats: {
      diameter: '51.118 km',
      distance: '2,87 mlyr km (19,2 SA)',
      orbit: '84,0 thn',
      temp: '-195 °C (pada 1 bar)',
      moons: '29 (IAU/JPL)',
    },
    bars: { size: 46, distance: 84, speed: 16 },
    points: [
      'Kemiringan sumbu rotasi Uranus mencapai 97,77° terhadap bidang orbitnya, menyebabkan masing-masing kutub mengalami siklus musim ekstrem berupa ~21 tahun penyinaran kontinu dan ~21 tahun malam.',
      'Pengukuran Voyager 2 mencatat suhu minimum tropopause Uranus sebesar 49 K (-224 °C)—suhu atmosfer planet terendah yang pernah terukur di Tata Surya—berkaitan dengan fluks panas internalnya yang sangat rendah.',
      'Sebagian besar massanya berada pada mantel fluida bertekanan tinggi dari air (H₂O), amonia (NH₃), dan metana (CH₄); serapan cahaya merah oleh metana atmosfer atas menghasilkan warna sian pucat.',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Voyager 2',
    quiz: {
      question: 'Apa konsekuensi utama dari kemiringan sumbu rotasi Uranus sebesar 97,77° terhadap siklus musimnya?',
      options: [
        'Tidak terjadi pergantian musim sepanjang tahun orbitnya',
        'Setiap kutub mengalami sekitar 21 tahun siang kontinu diikuti 21 tahun malam dalam satu periode revolusi 84 tahun',
        'Rotasinya berhenti setiap kali melewati titik perihelion',
      ],
      correctIndex: 1,
      explanation: 'Karena sumbu rotasinya hampir sejajar dengan bidang ekliptika, setiap kutub menghadap dan membelakangi Matahari masing-masing selama sekitar seperempat periode orbit 84 tahun (~21 tahun).',
    },
  },
  {
    id: 'Neptunus',
    order: '08',
    name: 'Neptunus',
    category: 'Raksasa Es',
    accent: '#60a5fa',
    summary: 'Planet terjauh di Tata Surya yang ditemukan melalui kalkulasi mekanika langit dengan angin atmosfer supersonik.',
    stats: {
      diameter: '49.528 km',
      distance: '4,50 mlyr km (30,05 SA)',
      orbit: '164,8 thn',
      temp: '-200 °C (pada 1 bar)',
      moons: '16 (IAU/JPL)',
    },
    bars: { size: 44, distance: 100, speed: 12 },
    points: [
      'Neptunus merupakan planet pertama yang diprediksi secara matematis melalui analisis perturbasi gravitasi orbit Uranus oleh Urbain Le Verrier dan John Couch Adams sebelum diamati secara optik oleh Johann Galle pada 23 September 1846.',
      'Kecepatan angin atmosfer Neptunus terukur hingga ~2.100 km/jam oleh Voyager 2—tertinggi di antara seluruh planet Tata Surya—yang digerakkan oleh fluks panas internal sebesar ~2,6 kali energi yang diterima dari Matahari.',
      'Triton, satelit terbesarnya, mengorbit secara retrograde (mengindikasikan asal-usul sebagai objek Sabuk Kuiper yang tertangkap gravitasi) dan memiliki aktivitas kriovulkanisme berupa semburan gas nitrogen.',
    ],
    reference: 'NASA NSSDCA · NASA JPL Solar System Dynamics · Misi Voyager 2',
    quiz: {
      question: 'Bagaimana proses penemuan Neptunus pada tahun 1846 yang membedakannya dari planet-planet sebelumnya?',
      options: [
        'Diprediksi lebih dahulu melalui kalkulasi matematis perturbasi gravitasi orbit Uranus sebelum diamati dengan teleskop',
        'Ditemukan secara tidak sengaja saat survei komet dengan mata telanjang',
        'Terdeteksi pertama kali melalui pencitraan wahana antariksa Voyager 2',
      ],
      correctIndex: 0,
      explanation: 'Penyimpangan orbit Uranus dari prediksi hukum gravitasi Newton mendorong Urbain Le Verrier dan John Couch Adams menghitung posisi planet pengganggu, yang kemudian dikonfirmasi secara optik oleh Johann Galle.',
    },
  },
]

export const SOLAR_LESSON_MAP: Record<string, SolarLesson> = Object.fromEntries(
  SOLAR_LESSONS.map((l) => [l.id, l])
)

/**
 * Kurikulum Lengkap Belajar PLC (15 Modul: Fondasi Nol → Basic → Menengah)
 * Konteks: Process Plant Pertambangan (PT Amman Mineral — Crushing, Grinding/Mill, Flotation, Sump Pump)
 * Gaya Bahasa: Jelas bagi pemula awam, sekaligus memperkenalkan istilah standar profesional di lapangan/CCR.
 * Token alamat {{IN:n}}, {{OUT:n}}, {{MEM:n}}, {{TMR:n}}, {{CNT:n}}, {{AI:n}}, {{AO:n}}, {{W:n}}, {{TP:s}}
 * otomatis berubah mengikuti Merek PLC aktif.
 */

export const CURRICULUM_MODULES = [
  /* ========================================================================
     TAHAP 1 · FONDASI NOL (Fisik Panel, Listrik & Data Terkecil)
     ======================================================================== */
  {
    id: 'f1',
    stage: 'Fondasi',
    level: 'Fondasi',
    duration: '10 mnt',
    title: 'Mengenal PLC, Isi Panel & Siklus Kerja (Scan Cycle)',
    summary: 'Apa sebenarnya benda bernama PLC itu, apa saja isi lemari panel di pabrik, dan bagaimana cara CPU berpikir setiap milidetik.',
    trySim: { view: 'ladder-sim', scenario: 'dol', label: 'Lihat Siklus Scan di Ladder Simulator' },
    vocab: [
      { term: 'PLC (Programmable Logic Controller)', plain: 'Komputer industri tahan banting', desc: 'Pengendali otomatis pengganti ratusan relay kabel di pabrik yang tahan panas, debu, dan getaran.' },
      { term: 'Scan Cycle (Scan Time)', plain: 'Satu putaran baca–pikir–bertindak', desc: 'Siklus berulang super cepat (biasanya 1–20 milidetik): baca input → jalankan program → perbarui output.' },
      { term: 'Interposing Relay', plain: 'Relay perantara pelindung PLC', desc: 'Relay kecil di panel yang memisahkan kartu output PLC (24 VDC arus kecil) dari kontaktor motor besar.' },
    ],
    bodyHtml: `
      <p>Bayangkan dulu sebelum ada PLC: untuk mengatur satu konveyor dan pompa saja, teknisi harus merangkai puluhan <strong>relay fisik</strong> dengan ratusan kabel di dalam lemari besi. Kalau aturan kerjanya mau diubah sedikit saja, teknisi harus membongkar kabel berjam-jam. <strong>PLC</strong> hadir menggantikan tumpukan kabel logika itu menjadi <strong>program di dalam memori komputer industri</strong>.</p>
      <p>Saat kamu membuka pintu <strong>Panel Kontrol PLC (Marshalling / PLC Cabinet)</strong> di lapangan nanti, kamu akan melihat urutan perangkat dari atas ke bawah seperti ini:</p>
      <ul>
        <li><strong>MCB &amp; Power Supply (PSU 24 VDC)</strong>: Mengubah listrik AC 220V menjadi tegangan aman <strong>24 Volt DC</strong> untuk menghidupkan PLC dan sensor lapangan.</li>
        <li><strong>CPU (Central Processing Unit)</strong>: Otak tempat program disimpan, lengkap dengan lampu indikator <code>RUN</code> (hijau), <code>STOP</code> (kuning), dan <code>ERR/FAULT</code> (merah) serta port kabel Ethernet.</li>
        <li><strong>Modul / Kartu I/O (Input/Output)</strong>: Pintu masuk sinyal dari sensor lapangan dan pintu keluar perintah ke peralatan pabrik.</li>
        <li><strong>Terminal Block &amp; Interposing Relay</strong>: Barisan penjepit kabel bernomor rapi agar kartu PLC yang mahal tidak rusak langsung bila ada korsleting dari motor/kontaktor di ruang <strong>MCC (Motor Control Center)</strong>.</li>
      </ul>
      <p><strong>Hal paling mendasar yang wajib dipahami:</strong> PLC tidak membaca semua baris program secara bersamaan, melainkan berputar terus-menerus dalam <strong>Scan Cycle</strong> (siklus pembacaan):</p>
      <ol>
        <li><strong>Input Scan</strong>: Memotret semua kondisi sensor/tombol saat ini dan menyimpannya ke tabel memori input.</li>
        <li><strong>Program Execution</strong>: Mengevaluasi logika program <strong>dari kiri ke kanan, lalu dari baris (rung) paling atas ke paling bawah</strong>.</li>
        <li><strong>Output Update</strong>: Mengirim hasil akhir tabel output ke terminal fisik secara serentak.</li>
        <li><strong>Housekeeping &amp; Watchdog</strong>: Mengecek kesehatan CPU dan komunikasi HMI. Jika program macet melebihi batas waktu (<em>Watchdog Timeout</em>), PLC otomatis berhenti aman (<em>Fault</em>).</li>
      </ol>
    `,
    refs: ['iec61131', 'siemens', 'rockwell', 'mitsubishi'],
    rungs: [
      {
        number: '000',
        comment: 'Baris dievaluasi dari KIRI ke KANAN: Input {{IN:0}} mengendalikan Output {{OUT:0}}',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Sensor_OK', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Relay_Out', active: true },
        ],
      },
    ],
    stCode: `// Dalam 1 Scan Cycle (mis. setiap 5 milidetik):
// 1. CPU menyalin tegangan terminal fisik ke memori {{IN:0}}
// 2. CPU menjalankan baris kode ini dari atas ke bawah:
{{OUT:0}} := {{IN:0}};
// 3. Di ujung siklus, nilai {{OUT:0}} dikirim ke kartu output fisik.`,
    fbdText: `[ 1. BACA INPUT ] ---> [ 2. JALANKAN LOGIKA ] ---> [ 3. TULIS OUTPUT ] ---> [ 4. CEK WATCHDOG ]
       ^                                                                             |
       +-------------------------- Ulangi tiap 1 - 20 ms ----------------------------+`,
    quiz: {
      question: 'Bagaimana urutan arah pembacaan logika program di dalam satu siklus kerja (Scan Cycle) PLC?',
      options: [
        'Acak tergantung tombol mana yang ditekan lebih keras oleh operator',
        'Dari kiri ke kanan pada setiap rung, dan berurutan dari atas ke bawah, lalu memperbarui output di akhir siklus',
        'Dari bawah ke atas setiap 10 detik sekali',
      ],
      answer: 1,
      explanation: 'PLC selalu mengevaluasi logika secara deterministik (pasti): kiri ke kanan, atas ke bawah, dalam hitungan milidetik. Ini sebabnya urutan baris (rung) sangat menentukan hasil akhir!',
    },
  },

  {
    id: 'f2',
    stage: 'Fondasi',
    level: 'Fondasi',
    duration: '12 mnt',
    title: 'Listrik Panel 24 VDC, Dry/Wet Contact & Sensor PNP/NPN',
    summary: 'Memahami istilah kabel paling dasar saat memegang multimeter: 24 VDC, kontak kering, serta beda sensor PNP (Sourcing) dan NPN (Sinking).',
    vocab: [
      { term: 'Dry Contact (Volt-Free)', plain: 'Kontak kering / sakelar murni', desc: 'Kontak sakelar atau relay yang tidak membawa listrik sendiri; tegangan 24 VDC dipasok dari panel PLC.' },
      { term: 'PNP (Sourcing)', plain: 'Mengeluarkan sinyal positif (+24V)', desc: 'Saat sensor mendeteksi benda, kabel sinyal mengeluarkan +24V menuju terminal input PLC. Paling umum di industri modern.' },
      { term: 'NPN (Sinking)', plain: 'Menarik sinyal ke negatif (0V)', desc: 'Saat sensor aktif, kabel sinyal menyambungkan input PLC ke 0V (GND). Sering ditemui pada mesin pabrikan Jepang/Asia.' },
    ],
    bodyHtml: `
      <p>Sebelum menyentuh laptop pemrograman, seorang PLC Engineer di lapangan pasti akan sering ditanya oleh tim elektrik/instrumen: <em>"Mas, sinyal dari panel sebelah ini minta <strong>Dry Contact</strong> atau <strong>Wet Contact</strong>? Kartu input kita <strong>Sinking</strong> atau <strong>Sourcing</strong>?"</em> Mari kita bedah dari nol:</p>
      <ul>
        <li><strong>Kenapa 24 VDC adalah standar emas industri?</strong> Tegangan 24 Volt DC cukup aman jika tidak sengaja tersentuh tangan (berbeda dengan 220 VAC yang berbahaya), tidak mudah memicu percikan api besar, dan punya batas jelas: sekitar <strong>15–24 VDC dibaca sebagai logika <code>1</code> (ON)</strong>, sedangkan <strong>0–5 VDC dibaca sebagai <code>0</code> (OFF)</strong>.</li>
        <li><strong>Dry Contact (Kontak Kering) vs Wet Contact (Kontak Basah/Bertegangan)</strong>:
          <ul>
            <li><em>Dry Contact</em> ibarat sakelar lampu biasa yang belum disambung ke baterai—hanya menyambung atau memutus dua kabel. Tegangan <code>+24V</code> berasal dari panel PLC kita sendiri. Ini cara paling aman untuk menghubungkan dua panel berbeda agar sumber listriknya tidak bentrok!</li>
            <li><em>Wet Contact</em> artinya kabel yang datang ke panel kita <strong>sudah membawa tegangan listrik</strong> dari perangkat pengirim.</li>
          </ul>
        </li>
        <li><strong>Sensor 3-Kabel: PNP vs NPN</strong> (contoh: sensor jarak <em>proximity</em> pendeteksi putaran konveyor):
          <ul>
            <li>Kabel <strong>Cokelat (Brown)</strong> = <code>+24V</code>, <strong>Biru (Blue)</strong> = <code>0V (マイナス/Common)</code>, dan <strong>Hitam (Black)</strong> = Kabel Sinyal ke PLC.</li>
            <li>Jika sensornya <strong>PNP (Sourcing)</strong>: saat mendeteksi besi, kabel Hitam mengeluarkan <strong><code>+24V</code></strong>. Maka terminal <code>COM</code> pada kartu input PLC harus dihubungkan ke <strong><code>0V</code></strong> agar arus bisa mengalir lengkap.</li>
            <li>Jika sensornya <strong>NPN (Sinking)</strong>: saat aktif, kabel Hitam terhubung ke <strong><code>0V</code></strong>. Maka terminal <code>COM</code> kartu input PLC harus dihubungkan ke <strong><code>+24V</code></strong> (sering ditemui pada sistem Mitsubishi/Omron tipe lama).</li>
          </ul>
        </li>
      </ul>
      <div class="callout">
        <strong>Trik Cepat Mengingat di Lapangan:</strong> <strong>P</strong>NP mengeluarkan <strong>P</strong>ositif (<code>+24V</code>) ke kabel sinyal, sedangkan <strong>N</strong>PN menyambungkan kabel sinyal ke <strong>N</strong>egatif (<code>0V</code>).
      </div>
    `,
    refs: ['mitsubishi', 'siemens', 'omron'],
    rungs: [
      {
        number: '000',
        comment: 'Setelah sinyal fisik 24 VDC masuk ke kartu input, PLC membacanya sebagai bit 1',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Prox_PNP_24V', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Speed_OK', active: true },
        ],
      },
    ],
    stCode: `// Di dalam program, PLC tidak peduli apakah sensor fisik PNP atau NPN—
// selama wiring terminal COM benar, sensor aktif tetap terbaca TRUE (1):
IF {{IN:0}} THEN
    {{OUT:0}} := TRUE; // Putaran pulley konveyor terdeteksi
END_IF;`,
    fbdText: `Sensor PNP (3-Kabel):
  Cokelat (+24V) ───► PSU +24V
  Biru    (0V)   ───► PSU 0V
  Hitam   (Out)  ───► Terminal PLC {{IN:0}}   (Terminal COM kartu DI disambung ke 0V)`,
    quiz: {
      question: 'Ketika kita ingin mengambil sinyal status Run dari panel vendor lain tanpa mencampur sumber tegangan listrik kedua panel, jenis sinyal apa yang paling aman diminta?',
      options: [
        'Tegangan langsung 380 VAC 3-fasa ke kartu PLC',
        'Dry Contact (kontak kering / bebas tegangan) lewat kontak bantu relay sehingga 24 VDC tetap dipasok dari panel PLC kita sendiri',
        'Kabel tanpa koneksi common sama sekali',
      ],
      answer: 1,
      explanation: 'Dry contact (volt-free contact) mengisolasi sumber daya kedua panel. Panel pengirim cukup menutup kontak relay, sedangkan tegangan 24 VDC berasal dari power supply panel PLC penerima.',
    },
  },

  {
    id: 'f3',
    stage: 'Fondasi',
    level: 'Fondasi',
    duration: '14 mnt',
    title: 'Bit, Byte, Word, Bilangan Oktal & Tipe Data PLC',
    summary: 'Mengerti ukuran kotak memori PLC (BOOL, INT, DINT, REAL) dan alasan kenapa alamat Mitsubishi melompat dari X7 langsung ke X10.',
    vocab: [
      { term: 'BOOL (Boolean / Bit)', plain: 'Kotak data terkecil (0 atau 1)', desc: 'Hanya punya dua nilai: FALSE (0 / OFF) atau TRUE (1 / ON). Dipakai untuk tombol, lampu, dan status alarm.' },
      { term: 'INT vs DINT', plain: 'Angka bulat 16-bit vs 32-bit', desc: 'INT hanya muat sampai 32.767. Kalau menghitung total produksi ribuan ton, wajib pakai DINT (sampai 2 miliar) agar tidak meluap (overflow)!' },
      { term: 'REAL / FLOAT', plain: 'Angka desimal berkoma (32-bit)', desc: 'Dipakai untuk angka presisi seperti Level = 64.75 %, pH = 10.4, atau tekanan = 4.25 bar.' },
    ],
    bodyHtml: `
      <p>Semua informasi di dalam PLC disimpan di dalam "laci-laci memori" dengan ukuran berbeda. Memilih ukuran laci yang salah adalah salah satu sumber bug paling klasik di pabrik!</p>
      <ul>
        <li><strong>1 Bit (<code>BOOL</code>)</strong>: Satuan terkecil, hanya berisi <code>0</code> atau <code>1</code> (contoh: <code>{{IN:0}}</code>, <code>{{OUT:0}}</code>, <code>{{MEM:0}}</code>).</li>
        <li><strong>1 Byte = 8 Bit</strong>: Kumpulan 8 bit dari bit ke-0 sampai bit ke-7. Itulah sebabnya di <strong>Siemens</strong>, setelah <code>I0.7</code> alamat berikutnya bukan <code>I0.8</code>, melainkan ganti byte baru menjadi <strong><code>I1.0</code></strong>!</li>
        <li><strong>1 Word = 16 Bit (<code>INT</code> / <code>WORD</code>)</strong>: Contohnya register <code>{{W:0}}</code>. Jika dipakai menyimpan angka bulat bertanda (<code>INT</code>), rentangnya hanya <strong><code>-32.768</code> sampai <code>+32.767</code></strong>.
          <br/><em>Bahaya nyata di lapangan:</em> Jika sebuah penghitung produksi disimpan di <code>INT</code> dan nilainya melewati <code>32.767</code>, angkanya tiba-tiba berubah menjadi negatif <code>-32.768</code> (disebut <strong>Integer Overflow</strong>)!</li>
        <li><strong>Double Word = 32 Bit (<code>DINT</code> &amp; <code>REAL</code>)</strong>: Memakai gabungan 2 register 16-bit berurutan. <code>DINT</code> untuk angka bulat raksasa, sedangkan <code>REAL</code> (<em>Floating Point</em>) wajib dipakai untuk semua perhitungan yang memiliki <strong>angka koma/pecahan</strong> seperti rumus scaling 4–20 mA dan PID.</li>
      </ul>
      <div class="callout callout-warn">
        <strong>Kenapa di Mitsubishi habis <code>X7</code> langsung <code>X10</code>?</strong> Karena PLC Mitsubishi seri FX menggunakan sistem bilangan <strong>Oktal (Basis 8: angka 0 sampai 7 saja)</strong> untuk terminal fisik X dan Y! Jadi tidak pernah ada alamat <code>X8</code> atau <code>X9</code>. Sementara Omron memakai 16-bit per kanal (<code>0.00</code> sampai <code>0.15</code>). Coba ganti dropdown <strong>Merek PLC</strong> di kanan atas untuk membuktikannya!
      </div>
    `,
    refs: ['iec61131', 'mitsubishi', 'siemens', 'omron'],
    rungs: [
      {
        number: '000',
        comment: 'Bit tunggal ({{IN:0}}) memicu penyalinan angka bulat ke Register Word ({{W:10}})',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Set_Speed', active: true },
          { type: 'MOV', addr: '{{W:10}}', sub: '1500 → RPM', active: true },
        ],
      },
    ],
    stCode: `// Memilih Tipe Data yang Tepat di Structured Text:
Pump_Running  : BOOL := TRUE;       // 1-bit: hanya ON / OFF
Motor_RPM     : INT  := 1485;       // 16-bit bulat (-32768..32767)
Total_Ore_Kg  : DINT := 1254000;    // 32-bit bulat besar (aman dari overflow!)
Tank_Level_Pct: REAL := 67.45;      // 32-bit desimal berkoma`,
    fbdText: `Ukuran Memori PLC:
[ Bit (1) ] x 8  = [ Byte (8-bit: 0..7) ]
[ Byte    ] x 2  = [ Word / INT (16-bit: -32.768 s/d 32.767) ]
[ Word    ] x 2  = [ Double Word / DINT / REAL (32-bit: angka besar & koma) ]`,
    quiz: {
      question: 'Jika kamu membuat variabel untuk mencatat total tonase bijih tahunan yang bisa mencapai 5.000.000 ton dengan ketelitian koma (mis. 5120450.5 ton), tipe data mana yang harus dipakai?',
      options: [
        'BOOL (1-bit)',
        'INT 16-bit karena paling hemat memori',
        'REAL / LREAL (Floating Point) atau DINT (untuk angka bulat besar) karena INT 16-bit akan mengalami overflow di atas 32.767',
      ],
      answer: 2,
      explanation: 'Tipe INT 16-bit maksimum hanya menyimpan angka 32.767 dan tidak memiliki angka di belakang koma. Untuk angka jutaan atau perhitungan desimal, wajib menggunakan 32-bit/64-bit (DINT / REAL / LREAL).',
    },
  },

  {
    id: 'm1',
    stage: 'Fondasi',
    level: 'Fondasi',
    duration: '12 mnt',
    title: 'Sinyal Pabrik (DI/DO, AI/AO), Kode P&ID & Addressing',
    summary: 'Membedakan 4 jenis sinyal I/O lapangan, membaca kode instrumen di gambar P&ID tambang (LT, PT, FV, ZSO), dan peta alamat 5 merek PLC.',
    trySim: { view: 'reference', label: 'Buka Tabel Perbandingan 5 Merek PLC' },
    vocab: [
      { term: 'DI & DO (Digital I/O)', plain: 'Masukan & keluaran ON/OFF', desc: 'Sinyal dua kondisi saja (0 atau 1), seperti sakelar tombol tekan, status trip, atau perintah nyala lampu/kontaktor.' },
      { term: 'AI & AO (Analog I/O)', plain: 'Masukan & keluaran rentang nilai', desc: 'Sinyal yang nilainya bervariasi halus (4–20 mA / 0–10 V), seperti tinggi air 0–100% atau bukaan valve 0–100%.' },
      { term: 'Tag P&ID (Standar ISA)', plain: 'Kode nama resmi alat di pabrik', desc: 'Contoh: LT = Level Transmitter, PT = Pressure Transmitter, FIT = Flow Indicator Transmitter, FV = Flow Control Valve.' },
    ],
    bodyHtml: `
      <p>Di area <strong>process plant</strong> (pabrik pengolahan bijih tembaga &amp; emas), semua kabel yang masuk dan keluar dari PLC selalu dikelompokkan menjadi <strong>4 jenis sinyal utama</strong>:</p>
      <ul>
        <li><strong>DI (Digital Input)</strong>: Sinyal laporan ON/OFF dari lapangan ke PLC. Contoh: tombol Start/Stop, <em>limit switch</em> (sakelar batas bukaan katup <code>ZSO/ZSC</code>), <em>level switch</em> <code>LSHH</code>, status <em>overload</em>, dan <em>Emergency Stop</em>.</li>
        <li><strong>DO (Digital Output)</strong>: Perintah ON/OFF dari PLC ke lapangan. Contoh: menyalakan kontaktor motor pompa <code>PP-201</code>, sirine peringatan, lampu indikator, atau <em>solenoid valve</em> (katup buka-tutup listrik).</li>
        <li><strong>AI (Analog Input)</strong>: Sinyal pengukuran kontinu (umumnya arus <strong>4–20 mA</strong>) dari instrumen ke PLC. Contoh: <code>LT-201</code> (<em>Level Transmitter</em> tangki), <code>FIT-201</code> (<em>Flow Transmitter</em> debit lumpur), <code>PT-101</code> (tekanan pipa), atau <code>IT</code> (arus ampere motor).</li>
        <li><strong>AO (Analog Output)</strong>: Sinyal pengaturan kontinu (4–20 mA) dari PLC ke aktuator proporsional. Contoh: mengatur bukaan <em>control valve</em> <code>FV-201</code> sebesar <code>62.5%</code> atau mengatur kecepatan <em>VFD</em> pompa sebesar <code>43.0 Hz</code>.</li>
      </ul>
      <div class="callout">
        <strong>Kenapa industri memakai 4–20 mA, bukan 0–20 mA?</strong> Angka <strong>4 mA disebut "Live Zero" (titik nol hidup)</strong>, artinya saat tangki kosong <code>0%</code>, sensor tetap mengirim arus <code>4 mA</code>. Jika kabel sensor putus digigit tikus atau mati listrik, arus jatuh ke <code>0 mA</code>—sehingga PLC langsung tahu itu <strong>kerusakan kabel (Wire Break)</strong>, bukan tangki kosong!
      </div>
    `,
    refs: ['iec61131', 'namur', 'siemens', 'mitsubishi', 'omron', 'schneider', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Contoh 1 Digital Input ({{IN:0}}) menyalakan 1 Digital Output ({{OUT:0}})',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'PB_Test_DI' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Lamp_Ready_DO' },
        ],
      },
    ],
    stCode: `// Structured Text (IEC 61131-3)
// 1. Digital Input mengendalikan Digital Output
{{OUT:0}} := {{IN:0}};

// 2. Membaca Analog Input (LT-201) dan mengirim ke Analog Output (FV-201)
Raw_Level_LT201 := {{AI:0}};
{{AO:0}}        := Valve_Cmd_Raw;`,
    fbdText: `Kode P&ID yang Sering Kamu Temui di Lapangan:
• LT / LIT  = Level Transmitter (AI)      • LSHH / LSLL = Level Switch High-High / Low-Low (DI)
• PT / PIT  = Pressure Transmitter (AI)   • ZSO / ZSC   = Valve Limit Switch Open / Closed (DI)
• FT / FIT  = Flow Transmitter (AI)       • FV / LV     = Flow / Level Control Valve (AO)
• PP / CV   = Pump / Conveyor             • VFD / VSD   = Variable Frequency Drive (DI/DO/AI/AO)`,
    quiz: {
      question: 'Di gambar P&ID pabrik, kamu melihat instrumen berkode LT-201 terhubung ke sinyal 4–20 mA dan LSHH-201 berupa sakelar pelampung batas atas. Masuk ke kartu PLC jenis apa keduanya?',
      options: [
        'Keduanya masuk ke Digital Output (DO)',
        'LT-201 masuk ke kartu Analog Input (AI), sedangkan LSHH-201 masuk ke kartu Digital Input (DI)',
        'LT-201 masuk ke Digital Input (DI), sedangkan LSHH-201 masuk ke Analog Output (AO)',
      ],
      answer: 1,
      explanation: 'LT-201 (Level Transmitter 4–20 mA) mengirim nilai ketinggian kontinu ke Analog Input (AI), sedangkan LSHH-201 (Level Switch High-High) hanya mengirim sinyal biner ON/OFF ke Digital Input (DI).',
    },
  },

  /* ========================================================================
     TAHAP 2 · PEMROGRAMAN DASAR (Logika Ladder & Komponen Wajib)
     ======================================================================== */
  {
    id: 'm2a',
    stage: 'Basic',
    level: 'Basic',
    duration: '12 mnt',
    title: 'Membaca Kontak NO/NC, Koil & Logika Dasar (AND, OR, NOT)',
    summary: 'Rahasia paling penting agar tidak pernah terbalik membaca simbol | | (NO) dan |/| (NC), serta cara merangkai syarat Seri (AND) dan Paralel (OR).',
    trySim: { view: 'ladder-sim', scenario: 'dol', label: 'Uji Seri/Paralel di Sandbox Simulator' },
    vocab: [
      { term: 'NO Contact | | (XIC)', plain: 'Lanjut jika bit bernilai 1', desc: 'Di Rockwell disebut Examine If Closed (XIC): meneruskan aliran daya ke kanan HANYA JIKA bit memorinya bernilai 1 (TRUE).' },
      { term: 'NC Contact |/| (XIO)', plain: 'Lanjut jika bit bernilai 0', desc: 'Di Rockwell disebut Examine If Open (XIO): meneruskan aliran daya ketika bit memorinya bernilai 0, dan justru MEMUTUS saat bit bernilai 1.' },
      { term: 'Coil ( ) (OTE)', plain: 'Penentu nilai output', desc: 'Jika aliran listrik sampai ke koil, bit alamat tersebut ditulis menjadi 1 (ON); jika tidak sampai, ditulis menjadi 0 (OFF).' },
    ],
    bodyHtml: `
      <p>Kesalahan nomor satu pemula saat belajar <strong>Ladder Diagram (Diagram Tangga)</strong> adalah menganggap simbol <code>| |</code> dan <code>|/|</code> di layar laptop sama dengan tombol fisik. Padahal, anggaplah setiap kontak di layar sebagai <strong>pertanyaan pemeriksaan ke kotak memori PLC</strong>:</p>
      <ul>
        <li><strong>Kontak NO <code>| |</code> (Normally Open / XIC)</strong> bertanya: <em>"Apakah bit memori ini sedang bernilai <code>1</code>?"</em> Jika YA (<code>1</code>), arus hijau lanjut mengalir. Jika TIDAK (<code>0</code>), arus berhenti.</li>
        <li><strong>Kontak NC <code>|/|</code> (Normally Closed / XIO)</strong> adalah pembalik (<strong>NOT</strong>). Ia bertanya: <em>"Apakah bit memori ini sedang bernilai <code>0</code>?"</em> Saat bit masih <code>0</code>, kontak NC justru <strong>menyambung arus</strong>! Begitu bit berubah jadi <code>1</code>, kontak NC <strong>terbuka (memutus arus)</strong>.</li>
      </ul>
      <p>Dari dua simbol sederhana ini, semua logika keputusan pabrik dibangun dengan tiga susunan dasar:</p>
      <ul>
        <li><strong>Susunan SERI = Logika <code>AND</code> (DAN)</strong>: Kontak dipasang berjejer ke samping. Koil hanya menyala jika <strong>Kontak A DAN Kontak B</strong> keduanya meloloskan arus (mis. <em>Tekanan Oli OK</em> DAN <em>Valve Sudah Buka</em>).</li>
        <li><strong>Susunan PARALEL (Branch) = Logika <code>OR</code> (ATAU)</strong>: Kontak dipasang bercabang atas-bawah. Koil menyala jika <strong>Tombol Panel Lokal ATAU Tombol HMI Ruang Kontrol</strong> ditekan.</li>
        <li><strong>Kontak NC = Logika <code>NOT</code> (BUKAN / TIDAK)</strong>: Contoh: Pompa boleh jalan jika <strong>TIDAK sedang Overload</strong> (<code>NOT {{IN:3}}</code>).</li>
      </ul>
    `,
    refs: ['iec61131', 'rockwell', 'siemens', 'mitsubishi'],
    rungs: [
      {
        number: '000',
        comment: 'Gabungan OR (Tombol Lokal ATAU HMI) lalu AND dengan NOT Fault ({{IN:3}})',
        power: true,
        elements: [
          {
            type: 'BRANCH',
            activeTop: true,
            activeBottom: false,
            activeOut: true,
            top: [{ type: 'NO', addr: '{{IN:0}}', label: 'Start_Lokal', active: true }],
            bottom: [{ type: 'NO', addr: '{{MEM:0}}', label: 'Start_HMI', active: false }],
          },
          { type: 'NC', addr: '{{IN:3}}', label: 'Fault_Alarm', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Motor_Cmd', active: true },
        ],
      },
    ],
    stCode: `// Perhatikan betapa jelasnya hubungan Ladder dengan kalimat logika ST:
// Cabang paralel = OR, jejer ke kanan = AND, kontak NC = NOT
{{OUT:0}} := ({{IN:0}} OR {{MEM:0}}) AND NOT {{IN:3}};`,
    fbdText: `{{IN:0}}  (Start_Lokal) ──┐
                          ├──[ OR  ]──┐
{{MEM:0}} (Start_HMI)   ──┘           ├──[ AND ]──► ( {{OUT:0}} Motor_Cmd )
{{IN:3}}  (Fault_Alarm) ────[ NOT ]───┘`,
    quiz: {
      question: 'Jika alamat memori {{IN:3}} (Fault_Alarm) saat ini bernilai 0 (tidak ada kerusakan), apa yang dilakukan oleh kontak NC |/| beralamat {{IN:3}} pada rung di atas?',
      options: [
        'Memutus aliran arus karena nilainya 0',
        'Meneruskan aliran arus (kondisi TRUE/hijau), dan baru akan memutus arus jika {{IN:3}} berubah menjadi 1',
        'Mengubah nilai input fisik menjadi 24 VDC',
      ],
      answer: 1,
      explanation: 'Kontak NC (Examine If Open) bernilai TRUE saat bit yang diperiksanya bernilai 0. Jadi selama Fault = 0, jalur aman tersambung; begitu Fault = 1, kontak NC membuka dan mematikan motor.',
    },
  },

  {
    id: 'm2',
    stage: 'Basic',
    level: 'Basic',
    duration: '12 mnt',
    title: 'Tombol Momentary, Rangkaian Seal-In & Fail-Safe E-Stop',
    summary: 'Rangkaian wajib setiap PLC engineer: mengunci motor dengan tombol tekan-balik serta alasan kenapa E-Stop wajib di-wiring NC.',
    trySim: { view: 'ladder-sim', scenario: 'dol', label: 'Praktikkan DOL Seal-In di Simulator' },
    vocab: [
      { term: 'Momentary Pushbutton', plain: 'Tombol tekan balik pegas', desc: 'Hanya menyambung selama ditekan jari, otomatis lepas kembali saat jari diangkat (contoh: PB Start hijau & PB Stop merah).' },
      { term: 'Seal-In (Self-Holding)', plain: 'Pengunci arus lewat kontak sendiri', desc: 'Memasang kontak NO milik output motor secara paralel di bawah tombol Start agar motor tetap hidup setelah tombol dilepas.' },
      { term: 'Fail-Safe Wiring', plain: 'Kabel putus = Mesin berhenti aman', desc: 'Tombol Stop & E-Stop dipasang NC di panel sehingga normalnya selalu mengirim +24V (1). Jika ditekan atau kabelnya putus, sinyal jadi 0 dan mesin mati.' },
    ],
    bodyHtml: `
      <p>Di panel lapangan, tombol <strong>Start</strong> hampir selalu berupa tombol <em>momentary</em> (ada pegasnya—begitu jari dilepas, sinyal kembali <code>0</code>), bukan sakelar lampu rumah yang mengunci fisik. Mengapa? Agar bila listrik pabrik padam lalu menyala lagi, ribuan motor besar <strong>tidak langsung menyala serentak sendiri</strong> yang bisa membahayakan pekerja!</p>
      <p>Supaya motor tetap menyala setelah jari melepas tombol Start, kita memakai teknik <strong>Seal-In (Self-Holding / Pengunci Otomatis)</strong>:</p>
      <ul>
        <li><strong>Detik tombol Start ditekan</strong>: Arus mengalir lewat <code>{{IN:0}} (PB_Start)</code> → melewati Stop &amp; E-Stop → menyalakan koil <code>{{OUT:0}} (PP201_Run)</code>.</li>
        <li><strong>Detik koil menyala</strong>: Kontak bantu <code>{{OUT:0}}</code> di cabang bawah ikut menutup!</li>
        <li><strong>Detik jari dilepas dari Start</strong>: Jalur atas terputus, tetapi arus tetap mengalir lancar lewat jalur bawah (<em>seal-in</em>).</li>
        <li><strong>Detik tombol Stop atau E-Stop ditekan</strong>: Jalur seri terputus → koil <code>{{OUT:0}}</code> mati → pengunci bawah ikut terbuka kembali.</li>
      </ul>
      <div class="callout callout-warn">
        <strong>Aturan Emas Keselamatan Industri (Wajib Hafal!):</strong><br/>
        Secara fisik di panel, tombol <strong>Stop</strong> dan <strong>Emergency Stop</strong> wajib di-<em>wiring</em> pada kontak <strong>Normally Closed (NC)</strong>. Artinya, saat kondisi normal/aman, kabel tersebut terus mengalirkan <code>+24 VDC</code> (PLC membaca <code>1</code>). Karena saat aman nilainya sudah <code>1</code>, maka <strong>di dalam program Ladder kita WAJIB memakai kontak <code>NO | |</code></strong>! Bila tombol ditekan <em>atau kabelnya putus digigit tikus</em>, tegangan hilang (<code>0</code>), kontak NO di program terbuka, dan mesin langsung berhenti aman (<em>Fail-Safe</em>).
      </div>
    `,
    refs: ['iec61131', 'rockwell', 'mitsubishi', 'siemens'],
    rungs: [
      {
        number: '000',
        comment: 'DOL Motor Starter Standar Pabrik — Seal-In + Stop/E-Stop Fail-Safe',
        power: false,
        elements: [
          {
            type: 'BRANCH',
            top: [{ type: 'NO', addr: '{{IN:0}}', label: 'PB_Start' }],
            bottom: [{ type: 'NO', addr: '{{OUT:0}}', label: 'Seal_In' }],
          },
          { type: 'NO', addr: '{{IN:1}}', label: 'PB_Stop(NC)' },
          { type: 'NO', addr: '{{IN:2}}', label: 'EStop(NC)' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'PP201_Run' },
        ],
      },
    ],
    stCode: `// Rangkaian Seal-In Start/Stop dalam Structured Text
// Ingat: {{IN:1}} (Stop) dan {{IN:2}} (E-Stop) bernilai TRUE (1) saat kondisi normal/aman
{{OUT:0}} := ({{IN:0}} OR {{OUT:0}}) AND {{IN:1}} AND {{IN:2}};`,
    fbdText: `          +-------+
{{IN:0}} -->|  OR   |       +-------+
{{OUT:0}} ->|       |------>|  AND  |---> ( {{OUT:0}} PP201_Run )
          +-------+  +--->|       |
            {{IN:1}} |    |       |
            {{IN:2}} +--->|       |
                          +-------+`,
    quiz: {
      question: 'Apa bahayanya jika seorang teknisi memasang kabel tombol E-Stop pada kontak fisik NO (normal = 0V, ditekan = 24V) lalu memakai kontak NC di program PLC?',
      options: [
        'Tidak ada bahaya sama sekali, sama saja',
        'Jika kabel E-Stop putus atau kendor di lapangan, PLC tetap membaca 0V (dianggap aman), sehingga saat darurat tombol E-Stop ditekan mesin TIDAK BISA DIMATIKAN!',
        'Lampu panel akan menyala terlalu terang',
      ],
      answer: 1,
      explanation: 'Itulah alasan seluruh standar keselamatan mesin mewajibkan E-Stop di-wiring NC (fail-safe). Jika kabel putus pada wiring NO, tombol darurat kehilangan kemampuannya menghentikan mesin!',
    },
  },

  {
    id: 'm2b',
    stage: 'Basic',
    level: 'Basic',
    duration: '12 mnt',
    title: 'Latching (SET/RST), Memori Retentive & Larangan Double Coil',
    summary: 'Kapan memakai pasangan kunci SET & RST dibanding Seal-In, apa itu memori tahan mati lampu, dan kenapa satu koil pantang ditulis dua kali.',
    trySim: { view: 'ladder-editor', label: 'Coba Template Latch SET/RST di Editor Manual' },
    vocab: [
      { term: 'SET / RST (OTL / OTU)', plain: 'Kunci ON & Buka Kunci OFF', desc: 'SET mengunci bit menjadi 1 walaupun arus pemicu sudah hilang; bit tersebut baru kembali 0 ketika instruksi RST dieksekusi.' },
      { term: 'Retentive Memory', plain: 'Memori yang tidak lupa saat mati listrik', desc: 'Area memori ber-baterai/non-volatile yang tetap mengingat nilai terakhir saat PLC dimatikan dan dinyalakan kembali.' },
      { term: 'Double Coil Syndrome', plain: 'Bug koil ganda yang saling menimpa', desc: 'Kesalahan menulis dua COIL biasa ( ) dengan alamat sama di dua rung berbeda; hanya rung paling bawah yang menang!' },
    ],
    bodyHtml: `
      <p>Selain teknik <em>Seal-In</em> di modul sebelumnya, PLC menyediakan sepasang instruksi pengunci khusus: <strong><code>SET</code> (Latch / OTL)</strong> dan <strong><code>RST</code> (Reset / Unlatch / OTU)</strong>.</p>
      <ul>
        <li><strong>Cara Kerja <code>SET</code> &amp; <code>RST</code></strong>: Berbeda dengan koil biasa <code>( )</code> yang langsung mati begitu arus di depannya hilang, koil <code>(S)</code> hanya butuh <strong>sekali kedipan arus</strong> untuk mengunci bit menjadi <code>1</code> selamanya—sampai ada rung lain yang mengalirkan arus ke koil <code>(R)</code> pada alamat yang sama.</li>
        <li><strong>Kapan pakai Seal-In vs SET/RST?</strong>
          <ul>
            <li>Untuk <strong>output motor/pompa langsung</strong>: para engineer senior di plant lebih menyukai <strong>Seal-In satu rung</strong> karena semua syarat hidup dan matinya terlihat utuh di satu tempat, serta dijamin otomatis OFF (<code>0</code>) saat PLC baru menyala habis mati listrik.</li>
            <li>Untuk <strong>pengunci Fault/Alarm</strong> (mis. <em>"Tadi malam jam 02:15 pompa trip karena vibrasi tinggi, tahan pesan alarmnya sampai operator menekan tombol Acknowledge/Reset"</em>) atau penanda tahapan proses: pasangan <strong><code>SET</code> / <code>RST</code></strong> sangat cocok!</li>
          </ul>
        </li>
        <li><strong>Memori Retentive (Latched/Backed-up)</strong>: Sebagian alamat memori PLC bersifat <em>retentive</em> (nilainya tidak hilang saat mati listrik, seperti jumlah totalizer produksi atau setting parameter HMI). Pastikan motor tidak memakai bit retentive agar tidak menyala mengejutkan saat listrik pulih!</li>
      </ul>
      <div class="callout callout-warn">
        <strong>Pantangan Keras — Double Coil Syndrome:</strong> Jangan pernah menaruh dua koil biasa <code>( )</code> dengan alamat yang sama (mis. <code>{{OUT:0}}</code> di Rung 1 dan <code>{{OUT:0}}</code> lagi di Rung 2). Karena PLC mengeksekusi dari atas ke bawah baru mengirim ke terminal fisik di akhir <em>scan</em>, <strong>Rung 2 akan selalu menimpa Rung 1</strong>! (Catatan: Pasangan satu <code>SET</code> dan satu <code>RST</code> untuk alamat yang sama <em>diperbolehkan</em> karena keduanya memang dibuat berpasangan).
      </div>
    `,
    refs: ['iec61131', 'mitsubishi', 'siemens', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Sensor Vibrasi Tinggi mengunci (SET) bit Alarm Trip walaupun getaran sudah berhenti',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:4}}', label: 'Vib_High_Sw' },
          { type: 'SET', addr: '{{OUT:3}}', label: 'ALM_Vib_Latch' },
        ],
      },
      {
        number: '001',
        comment: 'Operator hanya bisa me-reset (RST) alarm JIKA vibrasi sudah normal kembali',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:5}}', label: 'PB_Alm_Reset' },
          { type: 'NC', addr: '{{IN:4}}', label: 'Vib_Normal' },
          { type: 'RST', addr: '{{OUT:3}}', label: 'ALM_Vib_Latch' },
        ],
      },
    ],
    stCode: `// Pola Latching SET / RST (Dominan Reset / Aman) di Structured Text:
IF {{IN:4}} THEN
    {{OUT:3}} := TRUE;   // SET: Kunci alarm saat vibrasi tinggi
ELSIF {{IN:5}} AND NOT {{IN:4}} THEN
    {{OUT:3}} := FALSE;  // RST: Buka kunci saat tombol Reset ditekan & kondisi aman
END_IF;`,
    fbdText: `                     +----------+
{{IN:4}} (Vib_High) ─► S     Q  ├──► ( {{OUT:3}} ALM_Vib_Latch )
                     |   SR     |
{{IN:5}} & !{{IN:4}} ► R1       |    (R1 = Reset memiliki prioritas aman)
                     +----------+`,
    quiz: {
      question: 'Mengapa untuk menggerakkan kontaktor motor pompa secara langsung, engineer umumnya lebih memilih rangkaian Seal-In satu rung dibandingkan menebar banyak instruksi SET di berbagai halaman program?',
      options: [
        'Karena instruksi SET tidak bisa digunakan pada PLC modern',
        'Karena dengan Seal-In semua syarat hidup/mati motor terkumpul jelas di satu rung dan motor otomatis kembali ke posisi aman (OFF) saat daya PLC dipulihkan',
        'Karena Seal-In tidak membutuhkan tombol Stop',
      ],
      answer: 1,
      explanation: 'Menebar banyak SET/RST di berbagai bagian program menyulitkan pencarian bug (troubleshooting) di lapangan dan berisiko menahan status ON jika berada di area memori retentive.',
    },
  },

  {
    id: 'm3',
    stage: 'Basic',
    level: 'Basic',
    duration: '15 mnt',
    title: 'Pewaktu (TON, TOF) & Deteksi Tepi Sinyal (Rising Edge / One-Shot)',
    summary: 'Mengatur jeda sirine konveyor dengan Timer serta memahami pulsa 1-siklus (One-Shot) agar perintah tidak tereksekusi ribuan kali per detik.',
    trySim: { view: 'ladder-sim', scenario: 'ton', label: 'Jalankan Timer Sirine Konveyor (TON)' },
    vocab: [
      { term: 'TON (Timer On-Delay)', plain: 'Pewaktu tunda nyala', desc: 'Menghitung waktu selama input ON terus-menerus; outputnya baru menyala setelah waktu mencapai target (Preset).' },
      { term: 'TOF (Timer Off-Delay)', plain: 'Pewaktu tunda mati', desc: 'Output langsung ON bersama input, dan tetap bertahan ON selama beberapa detik setelah input dimatikan.' },
      { term: 'Rising Edge |P| (One-Shot / ONS)', plain: 'Deteksi momen perubahan 0 → 1', desc: 'Hanya menghasilkan sinyal TRUE selama 1 kali putaran scan (beberapa milidetik) tepat saat tombol pertama kali ditekan.' },
    ],
    bodyHtml: `
      <p>Di tambang dan pabrik pengolahan, hampir tidak ada peralatan besar yang menyala tanpa pengaturan waktu. Tiga komponen waktu dan pulsa yang wajib kamu kuasai adalah:</p>
      <ul>
        <li><strong>TON (Timer On-Delay / Tunda Nyala)</strong>:
          <ul>
            <li><em>Contoh nyata:</em> Saat ruang kontrol menekan Start Konveyor <code>CV-101</code>, konveyor dilarang langsung bergerak! Sirine dan lampu strobo menyala dulu selama <strong>5 detik</strong> (<code>PT = {{TP:5}}</code>) agar kru di lapangan menjauh dari belt. Setelah 5 detik penuh, output <code>Done/Q</code> aktif dan konveyor berjalan.</li>
            <li><em>Catatan penting:</em> Jika sinyal input terputus di detik ke-3, hitungan <code>TON</code> langsung gugur kembali ke <code>0</code>!</li>
          </ul>
        </li>
        <li><strong>TOF (Timer Off-Delay / Tunda Mati)</strong>:
          <ul>
            <li><em>Contoh nyata:</em> Setelah motor <em>crusher</em> atau <em>ball mill</em> berhenti, pompa oli pelumas (<em>lube oil pump</em>) atau kipas pendingin tetap dibiarkan menyala selama 30 detik sebelum akhirnya ikut mati.</li>
          </ul>
        </li>
        <li><strong>Rising Edge <code>|P|</code> (One-Shot / Positif Transisi / <code>PLS</code> / <code>ONS</code>)</strong> — <em>Hal kecil yang sering menjebak pemula!</em>
          <ul>
            <li>Bayangkan manusia menekan tombol selama <code>0,5 detik</code> saja. Bagi manusia itu sebentar, tapi bagi CPU PLC dengan waktu scan <code>5 ms</code>, tombol itu terbaca <code>TRUE</code> selama <strong>100 kali siklus berturut-turut</strong>!</li>
            <li>Kalau kamu menulis perintah <code>Jumlah_Truk := Jumlah_Truk + 1</code> tanpa <em>Rising Edge</em>, sekali tekan tombol angkanya langsung melonjak <code>+100</code>! Dengan kontak <code>|P|</code> (<em>One-Shot</em>), PLC hanya meloloskan arus <strong>1 kali tepat pada transisi naik <code>0 → 1</code></strong>.</li>
          </ul>
        </li>
      </ul>
    `,
    refs: ['iec61131', 'mitsubishi', 'omron', 'siemens', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Start Request menahan Timer On-Delay 5 detik (sirine bunyi selama menunggu)',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:0}}', label: 'Start_Req' },
          { type: 'TON', addr: '{{TMR:0}}', sub: 'PT={{TP:5}}' },
        ],
      },
      {
        number: '001',
        comment: 'Setelah 5 detik tercapai, konveyor jalan; Rung 002 contoh kontak Rising Edge |P|',
        power: false,
        elements: [
          { type: 'POS', addr: '{{IN:4}}', label: 'Pulse_Sensor' },
          { type: 'COIL', addr: '{{MEM:3}}', label: 'OneShot_1Scan' },
        ],
      },
    ],
    stCode: `// 1. Timer On-Delay (TON) untuk jeda sirine start konveyor
{{TMR:0}}(IN := {{MEM:0}}, PT := T#5s);
Horn_Sirine := {{MEM:0}} AND NOT {{TMR:0}}.Q; // Bunyi hanya selama masa hitung
{{OUT:0}}   := {{TMR:0}}.Q;                   // Konveyor jalan setelah 5 detik

// 2. Deteksi Tepi Naik (Rising Edge / R_TRIG)
IF {{IN:4}} AND NOT Prev_Sensor THEN
    Batch_Count := Batch_Count + 1; // Dijamin hanya bertambah +1 per kejadian!
END_IF;
Prev_Sensor := {{IN:4}};`,
    fbdText: `{{MEM:0}} (Start_Req) ──► [ TON {{TMR:0}} | PT: {{TP:5}} ] ── Q ──► ( {{OUT:0}} CV101_Run )

{{IN:4}}  (Sensor)    ──► [ R_TRIG (Rising Edge 0→1) ] ──── Q ──► ( {{MEM:3}} Pulsa_1_Scan )`,
    quiz: {
      question: 'Seorang engineer membuat tombol penambah kecepatan +5 Hz setiap kali tombol ditekan. Tanpa instruksi Rising Edge (One-Shot), begitu operator menekan tombol setengah detik saja kecepatan langsung mentok 50 Hz. Mengapa?',
      options: [
        'Karena tombol fisik mengalami korsleting',
        'Karena selama 0,5 detik tombol ditekan, PLC melakukan puluhan hingga ratusan scan cycle dan menjumlahkan +5 Hz di setiap siklusnya',
        'Karena PLC tidak bisa melakukan penjumlahan angka bulat',
      ],
      answer: 1,
      explanation: 'Tanpa Rising Edge (R_TRIG / ONS / |P|), instruksi matematika dieksekusi terus di setiap siklus scan selama tombol masih bernilai TRUE. Kontak |P| membatasinya hanya 1 siklus per tekanan.',
    },
  },

  {
    id: 'm3b',
    stage: 'Basic',
    level: 'Basic',
    duration: '13 mnt',
    title: 'Counter (CTU), Pemindah Data (MOV) & Komparator (>, <, =)',
    summary: 'Menghitung siklus produksi dengan Counter, menyalin angka preset dengan MOV, dan mengambil keputusan memakai perbandingan nilai.',
    trySim: { view: 'ladder-sim', scenario: 'counter', label: 'Uji Counter Batch (CTU) di Simulator' },
    vocab: [
      { term: 'CTU (Count Up)', plain: 'Penghitung naik per kejadian', desc: 'Menambah nilai hitungan (CV/ACC) sebesar +1 setiap kali inputnya mengalami transisi OFF ke ON, dan menyalakan output saat mencapai target (PV/PRE).' },
      { term: 'MOV (Move)', plain: 'Menyalin nilai angka ke register', desc: 'Menyalin angka atau isi suatu register ke register tujuan (mis. mengubah target kecepatan VFD dari 30 Hz ke 50 Hz).' },
      { term: 'Comparator (CMP: >=, <=, =)', plain: 'Pembanding dua angka', desc: 'Mengecek apakah suatu nilai lebih besar, lebih kecil, atau sama dengan batas tertentu (mis. Level >= 90%).' },
    ],
    bodyHtml: `
      <p>Setelah lancar mengolah bit <code>0</code> dan <code>1</code>, langkah berikutnya adalah mengolah <strong>angka di dalam register</strong> menggunakan tiga instruksi yang paling sering dipakai sehari-hari:</p>
      <ul>
        <li><strong>Counter (<code>CTU</code> — Count Up &amp; <code>CTD</code> — Count Down)</strong>:
          <ul>
            <li>Berbeda dengan Timer yang menghitung waktu, <code>CTU</code> menghitung <strong>berapa kali sinyal berubah dari <code>0 → 1</code></strong> (sudah memiliki deteksi tepi naik bawaan di dalamnya!).</li>
            <li><em>Contoh lapangan:</em> Menghitung <code>5 kali</code> siklus penuangan <em>skip/bucket</em> bijih ke <em>hopper</em> sebelum menyalakan penyemprot air (<em>dust suppression</em>), atau menghitung berapa kali motor mengalami <em>trip</em> dalam satu jam. Wajib dilengkapi sinyal <strong>Reset</strong> untuk mengembalikan hitungan ke <code>0</code>.</li>
          </ul>
        </li>
        <li><strong>Instruksi <code>MOV</code> (Move / Salin Nilai)</strong>:
          <ul>
            <li>Meskipun namanya <em>Move</em> (pindah), sebenarnya ia bekerja seperti <em>Copy-Paste</em>: menyalin nilai sumber ke alamat tujuan.</li>
            <li><em>Contoh lapangan:</em> Saat level tangki normal, salin angka <code>35</code> (%) ke kecepatan pompa; saat level tinggi, salin angka <code>85</code> (%) ke kecepatan pompa!</li>
          </ul>
        </li>
        <li><strong>Komparator (<code>></code>, <code>>=</code>, <code><</code>, <code><=</code>, <code>=</code>, <code><></code>)</strong>:
          <ul>
            <li>Bekerja tepat seperti kontak NO di sisi kiri rung: jika hasil perbandingannya <strong>BENAR</strong> (mis. <code>Level_TK201 >= 80</code>), maka arus hijau diteruskan ke koil di sebelah kanannya.</li>
          </ul>
        </li>
      </ul>
    `,
    refs: ['iec61131', 'siemens', 'mitsubishi', 'omron', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Setiap sensor mendeteksi 1 truk/batch, Counter {{CNT:0}} bertambah sampai target 5',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:4}}', label: 'Dump_Sensor' },
          { type: 'CTU', addr: '{{CNT:0}}', sub: 'PV = 5 Batch' },
        ],
      },
      {
        number: '001',
        comment: 'Komparator: Jika nilai register Level ({{W:10}}) >= 85, salin kecepatan tinggi ke VFD',
        power: true,
        elements: [
          { type: 'CMP', addr: '{{W:10}} >= 85', sub: 'Level High?', active: true },
          { type: 'MOV', addr: '{{AO:0}}', sub: '85% → VFD', active: true },
        ],
      },
    ],
    stCode: `// 1. Counter Up (CTU) dengan Reset di {{IN:5}}
{{CNT:0}}(CU := {{IN:4}}, R := {{IN:5}}, PV := 5);
Batch_Full_Lamp := {{CNT:0}}.Q;

// 2. Komparator + MOV (Penugasan nilai berdasarkan batas level)
IF {{W:10}} >= 85 THEN
    {{AO:0}} := 85;  // Kecepatan pompa tinggi (85%)
ELSE
    {{AO:0}} := 45;  // Kecepatan pompa standar (45%)
END_IF;`,
    fbdText: `{{IN:4}} (Sensor) ──► CU   [ CTU {{CNT:0}} ] ── Q  ──► ( Batch_Full_Lamp )
{{IN:5}} (Reset)  ──► R    [ PV := 5       ] ── CV ──► Jumlah_Saat_Ini

[ {{W:10}} ] ──► [ CMP >= 85 ] ── EN ──► [ MOV 85 → {{AO:0}} ]`,
    quiz: {
      question: 'Apa perbedaan utama perilaku Counter (CTU) dibandingkan Timer (TON) saat sinyal inputnya berhenti di tengah jalan sebelum mencapai target Preset?',
      options: [
        'CTU juga langsung mereset hitungannya kembali ke 0 seperti TON',
        'CTU menyimpan/mempertahankan angka hitungan terakhirnya dan lanjut menghitung saat pulsa berikutnya datang, sampai tombol Reset diaktifkan',
        'CTU hanya bisa menghitung mundur',
      ],
      answer: 1,
      explanation: 'TON langsung reset ke 0 jika sinyal inputnya terputus, sedangkan Counter (CTU) memang bertugas mengingat akumulasi kejadian (pulsa) sampai input Reset (R) diberi sinyal TRUE.',
    },
  },

  {
    id: 'm4',
    stage: 'Basic',
    level: 'Basic',
    duration: '15 mnt',
    title: 'Standar Motor Pabrik: Local/Remote, Permissive, Interlock & Feedback',
    summary: 'Memahami arsitektur blok kontrol motor nyata di PT Amman Mineral: sakelar panel LCS, ruang kontrol CCR, izin start, trip, dan deteksi gagal jalan.',
    trySim: { view: 'plant-sim', label: 'Uji Mode Auto/Manual & Interlock di Process Plant' },
    vocab: [
      { term: 'LCS (Local Control Station) vs CCR', plain: 'Panel dekat motor vs Ruang Kontrol Pusat', desc: 'Sakelar Local/Off/Remote di sebelah motor menentukan apakah motor dikendalikan teknisi di lapangan atau operator SCADA di CCR.' },
      { term: 'Permissive vs Interlock', plain: 'Izin sebelum start vs Pengaman pemutus', desc: 'Permissive dicek saat mau start; Interlock/Safety Trip terus diawasi setiap milidetik dan langsung mematikan motor jika dilanggar.' },
      { term: 'Run Feedback & Fail-to-Start', plain: 'Bukti kontaktor benar-benar masuk', desc: 'Jika PLC sudah mengirim perintah jalan (Run Cmd = 1) selama 3 detik tapi kontak bantu MCC (Run FB) tetap 0, PLC membunyikan alarm Fail-to-Start!' },
    ],
    bodyHtml: `
      <p>Di buku kuliah, menyalakan motor cukup dengan 1 tombol Start dan 1 tombol Stop. Namun di <strong>process plant pertambangan sesungguhnya</strong>, setiap motor pompa (mis. <code>PP-201</code>) atau konveyor selalu dikendalikan oleh satu <strong>Blok Standar Motor (Motor Control Block)</strong> yang rapi dan seragam:</p>
      <ol>
        <li><strong>Pemilihan Tempat Kendali (<code>Local / Off / Remote</code>)</strong>: Di dekat motor lapangan ada kotak tombol bernama <strong>LCS (Local Control Station)</strong>. Hanya bila sakelarnya diputar ke posisi <strong>REMOTE</strong>, ruang kontrol pusat (<strong>CCR / Central Control Room</strong>) bisa menyalakan motor lewat layar HMI/SCADA.</li>
        <li><strong>Pemilihan Mode di HMI (<code>Manual vs Auto</code>)</strong>:
          <ul>
            <li>Mode <strong>MANUAL (Hand)</strong>: Operator CCR menekan tombol Start/Stop di layar komputer.</li>
            <li>Mode <strong>AUTO</strong>: Program PLC yang otomatis menyalakan/mematikan pompa mengikuti ketinggian level <em>sump tank</em> atau urutan proses.</li>
          </ul>
        </li>
        <li><strong>Permissive (Syarat Izin Start) &amp; Interlock (Pengaman Pemutus)</strong>:
          <ul>
            <li><em>Permissive</em>: Syarat awal sebelum motor boleh berputar (mis. <em>suction valve</em> terbuka penuh <code>ZSO = 1</code>).</li>
            <li><em>Safety / Process Interlock</em>: Pengaman wajib yang selalu memutus perintah jalan kapan pun terjadi bahaya—baik di mode Auto maupun Manual! Contoh: <em>E-Stop</em>, <em>Motor Overload</em>, <em>Pull Cord</em>, atau level <em>Low-Low</em> (mencegah pompa <strong>dry-run</strong> / berputar kering tanpa lumpur yang merusak <em>mechanical seal</em>).</li>
          </ul>
        </li>
        <li><strong>Pengawasan <code>Run Feedback</code> (Deteksi <em>Fail-to-Start</em>)</strong>: PLC mengirim output <code>{{OUT:0}} (Run_Cmd)</code> ke kontaktor di ruang MCC. Kontaktor tersebut mengirim balik 1 kabel sinyal konfirmasi <code>{{IN:4}} (Run_FB)</code> ke PLC. Jika <code>Run_Cmd = 1</code> tapi dalam <strong>3 detik</strong> <code>Run_FB</code> masih <code>0</code> (mis. MCB di ruang MCC ternyata masih turun/trip!), PLC langsung mencabut perintah jalan dan memunculkan alarm <strong>"Fail to Start / Discrepancy Fault"</strong>!</li>
      </ol>
    `,
    refs: ['iec61131', 'rockwell', 'siemens', 'schneider'],
    rungs: [
      {
        number: '000',
        comment: 'Ringkasan Interlock OK (E-Stop aman, tidak Overload, tidak Low-Low, tidak Fault)',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:2}}', label: 'EStop_OK', active: true },
          { type: 'NC', addr: '{{IN:3}}', label: 'Overload', active: true },
          { type: 'NC', addr: '{{MEM:5}}', label: 'Level_LL', active: true },
          { type: 'COIL', addr: '{{MEM:1}}', label: 'ILK_OK', active: true },
        ],
      },
      {
        number: '001',
        comment: 'Deteksi Fail-to-Start: Perintah jalan sudah ON tapi Feedback MCC tidak masuk > 3 dtk',
        power: false,
        elements: [
          { type: 'NO', addr: '{{OUT:0}}', label: 'PP201_Cmd' },
          { type: 'NC', addr: '{{IN:4}}', label: 'PP201_RunFB' },
          { type: 'TON', addr: '{{TMR:0}}', sub: 'PT={{TP:3}}' },
        ],
      },
    ],
    stCode: `// Standar Blok Kontrol Motor Industri (Ringkas & Mudah Di-troubleshoot)
ILK_OK := {{IN:2}} AND NOT {{IN:3}} AND NOT {{MEM:5}} AND NOT Fault_FailToStart;

// Pemilihan perintah dari mode AUTO atau MANUAL (saat selector = REMOTE)
IF Selector_Remote THEN
    Run_Req := (Mode_Auto AND Auto_Demand) OR (NOT Mode_Auto AND HMI_Manual_Cmd);
ELSE
    Run_Req := Local_PB_Start;
END_IF;

{{OUT:0}} := Run_Req AND ILK_OK;

// Watchdog Fail-to-Start (3 detik tanpa feedback kontaktor MCC)
{{TMR:0}}(IN := {{OUT:0}} AND NOT {{IN:4}}, PT := T#3s);
IF {{TMR:0}}.Q THEN Fault_FailToStart := TRUE; END_IF;`,
    fbdText: `[ EStop_OK ] & [ !Overload ] & [ !Level_LL ] & [ !FailToStart ] ──► {{MEM:1}} (ILK_OK)
[ Mode Auto / Manual / Local ] ──► [ AND dengan ILK_OK ] ─────────► {{OUT:0}} (PP201_Cmd)
[ {{OUT:0}} Cmd=1 ] & [ {{IN:4}} FB=0 ] ──► [ TON 3 dtk ] ────────► Fault_FailToStart`,
    quiz: {
      question: 'Operator di ruang kontrol (CCR) menekan tombol Start pompa PP-201 di layar HMI. Pompa tampak menyala 3 detik di layar lalu tiba-tiba muncul alarm "Fail to Start". Apa penyebab lapangan yang paling masuk akal?',
      options: [
        'Layar monitor komputer operator kurang terang',
        'PLC sudah mengirim perintah Run_Cmd, tetapi kontaktor di ruang MCC tidak menutup (mis. breaker MCC masih OFF/di-LOTO atau sakelar lapangan masih di posisi LOCAL) sehingga sinyal Run_Feedback tidak pernah kembali ke PLC',
        'Tangki sedang berada pada level 50%',
      ],
      answer: 1,
      explanation: 'Alarm Fail-to-Start (Command/Feedback Discrepancy) terjadi ketika output PLC sudah ON tetapi sinyal kontak bantu kontaktor (Run Feedback) tidak diterima dalam batas waktu toleransi (2–5 detik).',
    },
  },

  {
    id: 'm4b',
    stage: 'Basic',
    level: 'Dasar–Menengah',
    duration: '14 mnt',
    title: 'Permissive vs Interlock vs Trip (Pengaman & Syarat Start Plant)',
    summary: 'Memahami perbedaan tegas antara syarat boleh start (Permissive), syarat tetap jalan (Process Interlock), dan pengaman darurat terkunci (Safety Trip).',
    vocab: [
      { term: 'Permissive (Start Permissive)', plain: 'Syarat boleh menyala di awal', desc: 'Kondisi yang HANYA dicek saat tombol Start ditekan. Begitu motor sudah jalan, jika Permissive berubah jadi FALSE, motor tetap jalan (tidak ikut mati).' },
      { term: 'Process Interlock', plain: 'Syarat wajib selama mesin jalan', desc: 'Kondisi yang dipantau terus-menerus selama mesin beroperasi. Jika hilang sedetik saja saat jalan, mesin langsung berhenti otomatis.' },
      { term: 'Trip / Latching Fault', plain: 'Gangguan terkunci butuh Reset', desc: 'Pengaman bahaya (Overload, E-Stop, Bearing Temp HH) yang mematikan mesin dan mengunci status fault hingga operator menekan tombol Reset setelah perbaikan.' },
      { term: 'First-Out Alarm', plain: 'Pencatat penyebab pertama trip', desc: 'Logika PLC yang menangkap interlock mana yang jatuh PERTAMA KALI saat efek domino mematikan 5 mesin sekaligus.' },
    ],
    visualCaption: 'Perbandingan jalur logika Permissive (hanya di cabang Start) vs Process Interlock & Trip (seri di jalur utama koil).',
    trySim: { view: 'ladder-sim', scenario: 'permissive', label: 'Coba Simulasi Permissive vs Interlock' },
    bodyHtml: `
      <p>Di lingkungan kerja <em>process plant</em> (seperti Crusher, Grinding Mill, hingga Flotation), tiga istilah yang paling sering muncul di rapat operasi dan <em>Cause &amp; Effect Matrix</em> adalah <strong>Permissive</strong>, <strong>Interlock</strong>, dan <strong>Trip</strong>. Pemula sering mencampuradukkannya, padahal salah menempatkan kontak bisa membuat mesin berhenti padahal tidak seharusnya — atau malah tetap jalan saat berbahaya!</p>
      <div class="table-wrap" style="margin:12px 0;">
        <table class="data-table">
          <thead><tr><th>Kategori</th><th>Kapan Dicek?</th><th>Jika Hilang Saat Mesin Jalan</th><th>Contoh di Process Plant</th></tr></thead>
          <tbody>
            <tr><td><strong>Permissive</strong></td><td>Hanya saat <strong>Start</strong></td><td>Mesin <strong>TETAP JALAN</strong> (tidak stop)</td><td>Level Sump &gt; 40% saat start pompa, Selector di Auto, Discharge valve tidak macet</td></tr>
            <tr><td><strong>Process Interlock</strong></td><td>Terus-menerus (Start &amp; Run)</td><td>Mesin <strong>LANGSUNG STOP</strong> (bisa start lagi saat kondisi normal)</td><td>Conveyor hilir CV-102 harus Running, Tekanan Lube Oil OK, Seal Water Flow OK</td></tr>
            <tr><td><strong>Safety / Equipment Trip</strong></td><td>Terus-menerus (Latched)</td><td>Mesin <strong>STOP &amp; TERKUNCI</strong> (wajib tekan Reset)</td><td>E-Stop, Pull-Cord Conveyor, Thermal Overload, Bearing Temperature HH, Chute Plugged</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Rahasia Posisi di Ladder Diagram</h3>
      <ul>
        <li><strong>Permissive</strong> diletakkan <strong>seri dengan tombol START</strong> (di cabang atas), sehingga setelah kontak <em>Seal-In</em> mengunci di cabang bawah, hilangnya Permissive tidak memutus arus ke koil motor!</li>
        <li><strong>Process Interlock &amp; Trip</strong> diletakkan <strong>seri di jalur utama setelah cabang Seal-In</strong>, sehingga kapan pun sinyal itu putus, koil motor langsung kehilangan arus.</li>
      </ul>
    `,
    refs: ['iec61131', 'namur'],
    rungs: [
      {
        number: '000',
        comment: 'Permissive hanya di cabang Start; Interlock & Trip di jalur utama',
        power: true,
        elements: [
          {
            type: 'BRANCH',
            activeTop: false,
            activeBottom: true,
            activeOut: true,
            top: [
              { type: 'NO', addr: '{{IN:0}}', label: 'PB_Start', active: false },
              { type: 'NO', addr: '{{MEM:1}}', label: 'Permissive', active: false },
            ],
            bottom: [{ type: 'NO', addr: '{{OUT:0}}', label: 'Motor_Seal', active: true }],
          },
          { type: 'NO', addr: '{{IN:1}}', label: 'Proc_ILK', active: true },
          { type: 'NC', addr: '{{MEM:2}}', label: 'Trip_Latch', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Pump_Run', active: true },
        ],
      },
    ],
    stCode: `// Permissive (mis. Level Sump > 40%) hanya dibutuhkan saat perintah START
Start_Valid := {{IN:0}} AND Permissive_OK;

// Interlock proses (mis. Seal Water OK) & Trip (Latched) harus sehat terus
Trip_Latch := (Trip_Latch OR Overload_Fault OR NOT EStop_OK) AND NOT Reset_PB;

{{OUT:0}} := (Start_Valid OR {{OUT:0}}) AND Process_ILK_OK AND NOT Trip_Latch;`,
    fbdText: `[ PB_Start ] & [ Permissive_OK ] ──┐
                                   ├─( OR )──► [ AND Process_ILK ] ──► [ AND !Trip_Latch ] ──► {{OUT:0}}
[ {{OUT:0}} Seal_In ] ─────────────┘`,
    quiz: {
      question: 'Sebuah pompa slurry memiliki syarat: Level tangki minimal 40% agar boleh start, dan tekanan air pendingin seal (Seal Water) harus selalu ada selama pompa berputar. Bagaimana penempatan logikanya yang benar?',
      options: [
        'Keduanya dijadikan Permissive saja agar pompa tidak sering mati',
        'Level ≥ 40% sebagai Start Permissive (cabang Start), sedangkan Seal Water OK sebagai Process Interlock (jalur utama) agar pompa langsung berhenti jika air seal habis',
        'Keduanya dijadikan tombol manual operator',
      ],
      answer: 1,
      explanation: 'Saat pompa sudah jalan, level tangki memang akan turun di bawah 40% (tujuan memompa!), sehingga Level ≥ 40% hanya Permissive Start. Sebaliknya, jika Seal Water mati saat pompa berputar, mechanical seal akan terbakar dalam hitungan detik sehingga wajib jadi Process Interlock!',
    },
  },

  /* ========================================================================
     TAHAP 3 · KONTROL PROSES MENENGAH (Siap Kerja di Process Plant)
     ======================================================================== */
  {
    id: 'm5',
    stage: 'Menengah',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Bahasa IEC 61131-3: Structured Text (ST), FBD & Hysteresis',
    summary: 'Memilih bahasa yang paling efisien (LD vs ST vs FBD), menghitung totalizer aliran, dan mencegah alarm berkedip dengan Hysteresis.',
    vocab: [
      { term: 'IEC 61131-3', plain: 'Standar internasional bahasa PLC', desc: 'Aturan global yang menyatukan bahasa Ladder (LD), Structured Text (ST), Function Block (FBD), dan SFC lintas merek PLC.' },
      { term: 'Hysteresis / Deadband', plain: 'Jarak jeda batas nyala dan mati', desc: 'Contoh: pompa menyala saat tangki penuh 85%, tapi baru berhenti setelah tangki terkuras turun ke 35% (tidak mati di 84.9%).' },
      { term: 'Chattering', plain: 'Gejala kontak nyala-mati bergetar cepat', desc: 'Kerusakan kontaktor akibat sinyal analog beriak tepat di satu angka batas tanpa hysteresis.' },
    ],
    bodyHtml: `
      <p>Saat naik ke level menengah, kamu akan menemukan bahwa program pabrik modern jarang hanya memakai satu bahasa saja. Standar <strong>IEC 61131-3</strong> mengizinkan kita memadukan kekuatan tiap bahasa di dalam satu proyek PLC:</p>
      <ul>
        <li><strong>Ladder Diagram (LD)</strong>: Terbaik untuk logika <em>interlock</em>, <em>permissive</em>, dan sinyal biner ON/OFF karena teknisi shift malam bisa langsung melihat bagian mana yang tidak berwarna hijau saat <em>troubleshooting</em>.</li>
        <li><strong>Structured Text (ST)</strong>: Mirip bahasa Pascal/C/Python industri. Jauh lebih bersih dan cepat untuk <strong>rumus matematika, konversi satuan, perulangan (<code>FOR</code>), pencatatan rata-rata, dan akumulator volume (<code>Totalizer</code>)</strong>. Bayangkan betapa rumitnya membuat rumus panjang dengan kotak-kotak di Ladder, padahal di ST cukup 2 baris!</li>
        <li><strong>Function Block Diagram (FBD)</strong>: Terbaik untuk aliran sinyal proses kontinu seperti blok <strong>PID, seleksi sinyal analog, dan blok motor standar</strong>.</li>
      </ul>
      <p><strong>Teknik Wajib Lapangan — Hysteresis (Deadband):</strong> Permukaan lumpur/air di dalam <em>sump tank</em> selalu berombak. Kalau kamu menulis <code>IF Level >= 90.0 THEN Alarm := TRUE ELSE Alarm := FALSE</code>, maka saat level beriak <code>89.9% ↔ 90.1%</code>, sirine dan kontaktor akan menyala-mati puluhan kali semenit (<strong>Chattering</strong>) hingga terbakar! Solusinya: nyalakan di <code>90%</code>, dan baru matikan setelah benar-benar turun di bawah <code>80%</code>.</p>
    `,
    refs: ['iec61131', 'siemens', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Hysteresis di Ladder: Aktif di >=90% ({{MEM:2}}), bertahan lewat seal-in sampai turun <=80% ({{MEM:3}})',
        power: false,
        elements: [
          {
            type: 'BRANCH',
            top: [{ type: 'NO', addr: '{{MEM:2}}', label: 'Lvl>=90%' }],
            bottom: [{ type: 'NO', addr: '{{OUT:3}}', label: 'Hold_Alm' }],
          },
          { type: 'NC', addr: '{{MEM:3}}', label: 'Lvl<=80%' },
          { type: 'COIL', addr: '{{OUT:3}}', label: 'ALM_HH' },
        ],
      },
    ],
    stCode: `// 1. Logika Hysteresis 10% (Anti-Chattering) yang sangat bersih di ST:
IF TankLevel_Pct >= 90.0 THEN
    {{OUT:3}} := TRUE;        // Aktif saat menyentuh batas atas 90%
ELSIF TankLevel_Pct <= 80.0 THEN
    {{OUT:3}} := FALSE;       // Baru padam setelah turun aman ke 80%
END_IF;

// 2. Perhitungan Totalizer Volume Slurry (dijalankan setiap pulsa 1 detik)
// Flow_m3h dalam m3/jam dibagi 3600 detik = tambahan m3 per detik
IF Pulse_1s AND (Flow_m3h > 0.5) THEN
    Total_Slurry_m3 := Total_Slurry_m3 + (Flow_m3h / 3600.0);
END_IF;`,
    fbdText: `[ TankLevel_Pct ] ──► [ CMP >= 90.0 ] ──► S  [ SR Latch ] ──► {{OUT:3}} (ALM_HH)
[ TankLevel_Pct ] ──► [ CMP <= 80.0 ] ──► R1 [          ]

Tips Totalizer: Selalu pasang "Low-Flow Cutoff" (mis. Flow > 0.5 m3/h)
agar noise kecil saat pipa kosong tidak ikut terjumlahkan semalaman!`,
    quiz: {
      question: 'Mengapa pada perhitungan Totalizer aliran pipa (Flow Totalizer) selalu dipasang syarat batas bawah kecil (Low-Flow Cutoff, mis. Flow > 0.5 m³/jam)?',
      options: [
        'Supaya pipa tidak bisa mengalirkan air lambat',
        'Agar noise/getaran kecil sensor saat pompa mati (mis. terbaca 0.03 m³/jam) tidak terus dijumlahkan semalaman menjadi angka produksi palsu',
        'Untuk memperkecil ukuran memori PLC',
      ],
      answer: 1,
      explanation: 'Sensor analog di dunia nyata jarang tepat 0.000 saat aliran berhenti (bisa goyang di 0.02–0.05). Low-flow cutoff mencegah angka melayang (zero drift) terakumulasi ke dalam total produksi.',
    },
  },

  {
    id: 'm6',
    stage: 'Menengah',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Sequence Control & State Machine (Konveyor Seri & Duty/Standby)',
    summary: 'Mengatur langkah kerja berurutan (Step 0, 10, 20) agar bijih tidak tumpah di chute serta pergantian otomatis pompa utama ke cadangan.',
    trySim: { view: 'ladder-sim', scenario: 'conveyor', label: 'Uji Urutan Konveyor & Duty/Standby di Simulator' },
    vocab: [
      { term: 'State Machine (Step Sequence)', plain: 'Mesin langkah bertahap', desc: 'Teknik membagi proses kompleks menjadi langkah bernomor (Step 0: Diam, Step 10: Bunyi Sirine, Step 20: Jalan Hilir, Step 30: Jalan Hulu).' },
      { term: 'Downstream vs Upstream', plain: 'Hilir (ujung tujuan) vs Hulu (sumber)', desc: 'Saat START nyalakan dari Hilir ke Hulu; saat STOP matikan dari Hulu ke Hilir agar jalur bersih dari sisa bijih.' },
      { term: 'Duty / Standby (Lead / Lag)', plain: 'Pompa Utama / Pompa Cadangan Siaga', desc: 'Satu pompa bekerja normal (Duty) dan satu pompa siaga (Standby) yang langsung menyala otomatis bila pompa utama trip.' },
    ],
    bodyHtml: `
      <p>Bayangkan jalur pengangkut bijih dari <em>Crusher</em> menuju <em>SAG Mill</em> yang terdiri dari <strong>Conveyor Hulu (CV-101)</strong> yang menumpahkan batu bijih ke atas <strong>Conveyor Hilir (CV-102)</strong>:</p>
      <ul>
        <li><strong>Aturan Startup (Hilir → Hulu)</strong>: Nyalakan <strong>CV-102 (hilir) lebih dulu</strong>! Tunggu sampai <code>CV102_RunFB</code> benar-benar masuk dan kecepatannya stabil, baru nyalakan <strong>CV-101 (hulu)</strong>. Kalau terbalik, batu dari CV-101 akan menumpuk di atas CV-102 yang masih diam!</li>
        <li><strong>Aturan Shutdown Normal (Hulu → Hilir + Purge Delay)</strong>: Hentikan umpan <strong>CV-101 lebih dulu</strong>, sementara biarkan CV-102 tetap berputar selama beberapa detik/menit (<em>purge time</em> / waktu pengosongan) sampai semua sisa batu di atas belt habis masuk ke <em>stockpile/mill</em>, barulah matikan CV-102.</li>
        <li><strong>Aturan Trip Darurat</strong>: Bila CV-102 di hilir mendadak <em>trip</em> (mati karena gangguan), maka CV-101 di hulu <strong>wajib berhenti detik itu juga</strong> agar corong penghubung (<em>transfer chute</em>) tidak tertimbun puluhan ton batu!</li>
      </ul>
      <p>Untuk memprogram proses bertahap seperti ini tanpa pusing dengan puluhan bit pengunci yang tumpang-tindih, engineer profesional memakai pola <strong>State Machine dengan Variabel Angka <code>Step</code> kelipatan 10 (<code>0, 10, 20, 30</code>)</strong>. Mengapa kelipatan 10, bukan <code>1, 2, 3</code>? Supaya kalau bulan depan bos meminta tambahan langkah di tengah-tengah (mis. <em>"Tolong selipkan buka spray air sebelum CV-101 jalan"</em>), kamu tinggal memakai <code>Step 15</code> tanpa perlu mengubah seluruh nomor di bawahnya!</p>
    `,
    refs: ['iec61131', 'rockwell', 'mitsubishi', 'siemens'],
    rungs: [
      {
        number: '000',
        comment: 'CV-102 (Hilir) berjalan lebih dahulu saat Sequence Start aktif',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Seq_Start' },
          { type: 'NO', addr: '{{IN:2}}', label: 'EStop_OK' },
          { type: 'COIL', addr: '{{OUT:1}}', label: 'CV102_Hilir' },
        ],
      },
      {
        number: '001',
        comment: 'CV-101 (Hulu) dikunci interlock: hanya boleh jalan jika Feedback CV-102 aktif!',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Seq_Start' },
          { type: 'NO', addr: '{{IN:4}}', label: 'CV102_RunFB' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Hulu' },
        ],
      },
    ],
    stCode: `// Pola State Machine Profesional (Kelipatan 10)
IF NOT {{IN:2}} THEN Step_Seq := 0; END_IF; // E-Stop memaksa kembali ke Step 0

CASE Step_Seq OF
  0:  // IDLE — Semua berhenti
      {{OUT:0}} := FALSE; {{OUT:1}} := FALSE;
      IF {{IN:0}} AND {{IN:2}} THEN Step_Seq := 10; END_IF;

  10: // START HILIR (CV-102)
      {{OUT:1}} := TRUE;
      IF {{IN:4}} THEN Step_Seq := 20; END_IF; // Lanjut setelah CV-102 konfirmasi jalan

  20: // RUNNING PENUH (CV-102 + CV-101)
      {{OUT:1}} := TRUE; {{OUT:0}} := TRUE;
      IF NOT {{IN:4}} THEN Step_Seq := 0;      // Proteksi: Hilir trip -> semua stop!
      ELSIF Stop_Cmd THEN Step_Seq := 30;      // Masuk tahap pengosongan (Purge)
      END_IF;

  30: // PURGE SHUTDOWN — Matikan hulu, biarkan hilir bersih 10 detik
      {{OUT:0}} := FALSE; {{OUT:1}} := TRUE;
      IF Purge_Timer_Done THEN Step_Seq := 0; END_IF;
END_CASE;`,
    fbdText: `[STEP 0: IDLE] ──(Start)──► [STEP 10: Run Hilir CV-102] ──(CV102_FB=1)──► [STEP 20: Run Hulu CV-101]
      ▲                                                                              │
      └──────────────(Tunggu 10 dtk)── [STEP 30: Purge Stop CV-101 dulu] ◄──(Stop)───┘`,
    quiz: {
      question: 'Mengapa programmer PLC berpengalaman memberi nomor langkah State Machine dengan kelipatan 10 (0, 10, 20, 30) alih-alih berurutan rapat (0, 1, 2, 3)?',
      options: [
        'Karena PLC tidak bisa menyimpan angka ganjil',
        'Agar mudah menyisipkan langkah baru di masa depan (mis. Step 15) tanpa harus merombak ulang penomoran seluruh langkah berikutnya dan tampilan teks HMI',
        'Agar waktu scan menjadi 10 kali lebih cepat',
      ],
      answer: 1,
      explanation: 'Di lapangan, modifikasi proses sangat sering terjadi saat commissioning. Memberi ruang nomor (10, 20, 30) memudahkan penyisipan langkah baru (12, 15) tanpa merusak mapping indikator status di SCADA/HMI.',
    },
  },

  {
    id: 'm6b',
    stage: 'Menengah',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Auto Sequence Start–Stop Bertahap & Purge Timer di Plant',
    summary: 'Merancang urutan start otomatis dari Hilir ke Hulu (Downstream → Upstream), urutan Normal Stop terbalik dengan waktu pengosongan (Purge), serta penanganan Step Timeout.',
    vocab: [
      { term: 'Start Sequence (Hilir → Hulu)', plain: 'Urutan nyala dari belakang ke depan', desc: 'Alat paling akhir (mis. Conveyor CV-102) dinyalakan lebih dulu, baru diikuti alat sebelumnya (CV-101) dan paling akhir Feeder bijih.' },
      { term: 'Normal Stop & Purge Timer', plain: 'Matikan bertahap + waktu kosongkan belt', desc: 'Feeder dimatikan lebih dulu, lalu conveyor tetap jalan selama waktu Purge (mis. 15–60 dtk) agar seluruh bijih habis keluar sebelum belt berhenti.' },
      { term: 'Step Timeout Alarm', plain: 'Alarm langkah macet terlalu lama', desc: 'Timer pengawas tiap langkah sequence: jika Step 20 tidak menerima feedback dalam 10 detik, sequence otomatis abort agar tidak menggantung selamanya.' },
      { term: 'Hold / Resume Sequence', plain: 'Jeda dan lanjutkan urutan', desc: 'Mode berhenti sementara saat syarat proses belum siap tanpa harus membatalkan seluruh proses dari nol.' },
    ],
    visualCaption: 'Alur 6 langkah Auto Sequence Process Plant: Pre-Start Horn → Hilir → Hulu → Feeder → Normal Stop Purge → Idle.',
    trySim: { view: 'ladder-sim', scenario: 'sequence', label: 'Coba Simulasi Auto Sequence 3-Tahap' },
    bodyHtml: `
      <p>Saat operator menekan satu tombol <strong>"AUTO START PLANT"</strong> di ruang kontrol (CCR), puluhan motor tidak boleh menyala bersamaan (bisa membuat trafo/MCC jatuh karena lonjakan arus start, sekaligus membuat bijih menumpuk di chute!). Di sinilah <strong>Auto Sequence</strong> bekerja.</p>
      <h3>Aturan Emas Urutan Process Plant</h3>
      <ol>
        <li><strong>Pre-Start Warning (Step 10):</strong> Bunyikan sirine/klakson lapangan selama 5–10 detik agar pekerja menjauh dari area belt/mesin yang akan bergerak.</li>
        <li><strong>Start Hilir → Hulu (Step 20 → 30 → 40):</strong> Nyalakan <code>CV-102 (Hilir)</code> → tunggu <em>Run Feedback</em> + jeda stabil 3 dtk → nyalakan <code>CV-101 (Hulu)</code> → tunggu stabil → baru buka <code>Feeder</code> umpan bijih.</li>
        <li><strong>Normal Stop Hulu → Hilir (Step 50 → 60):</strong> Saat operator tekan <em>Normal Stop</em>, matikan <code>Feeder</code> dulu → tunggu <strong>Purge Timer</strong> hingga belt kosong → matikan <code>CV-101</code> → tunggu belt hilir kosong → matikan <code>CV-102</code>.</li>
        <li><strong>Emergency Stop (Langsung Step 0):</strong> Berbeda dengan Normal Stop, jika E-Stop ditekan atau Chute Plugged, seluruh motor berhenti seketika tanpa menunggu Purge.</li>
      </ol>
      <div class="callout callout-warn">
        <strong>Tips Senior Engineer:</strong> Selalu pasang <strong>Step Timeout</strong> di setiap langkah transisi. Jika valve gagal buka atau motor gagal memberikan feedback dalam 10 detik, batalkan sequence dan tampilkan pesan jelas di HMI: <em>"Sequence Aborted at Step 20: CV-102 No Feedback"</em>.
      </div>
    `,
    refs: ['iec61131', 'isa88'],
    rungs: [
      {
        number: '000',
        comment: 'Contoh Step 20: Nyalakan Hilir CV-102 dan lanjut ke Step 30 setelah stabil',
        power: true,
        elements: [
          { type: 'CMP', addr: '{{W:10}} == 20', label: 'Step_20', active: true },
          { type: 'COIL', addr: '{{OUT:1}}', label: 'CV102_Run', active: true },
        ],
      },
      {
        number: '001',
        comment: 'Step 30: Jalankan Hulu CV-101 hanya jika Hilir sehat',
        power: true,
        elements: [
          { type: 'CMP', addr: '{{W:10}} >= 30', label: 'Step_30+', active: true },
          { type: 'NO', addr: '{{IN:4}}', label: 'CV102_FB', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Run', active: true },
        ],
      },
    ],
    stCode: `// Auto Sequence Start (Hilir -> Hulu) & Normal Stop (Hulu -> Hilir + Purge)
IF NOT EStop_OK THEN Step := 0; END_IF;

CASE Step OF
  0:  // IDLE
      Horn := FALSE; CV102 := FALSE; CV101 := FALSE; Feeder := FALSE;
      IF Start_Seq_PB AND All_Permissives_OK THEN Step := 10; END_IF;

  10: // PRE-START WARNING SIRINE (3 dtk)
      Horn := TRUE;
      IF T_Horn.Q THEN Horn := FALSE; Step := 20; END_IF;

  20: // START HILIR (CV-102)
      CV102 := TRUE;
      IF CV102_FB AND T_Step20.Q THEN Step := 30; END_IF;

  30: // START HULU (CV-101)
      CV102 := TRUE; CV101 := TRUE;
      IF CV101_FB AND T_Step30.Q THEN Step := 40; END_IF;

  40: // RUNNING PENUH (+ FEEDER)
      CV102 := TRUE; CV101 := TRUE; Feeder := TRUE;
      IF Normal_Stop_PB THEN Step := 50; END_IF;

  50: // NORMAL STOP — PURGE (Matikan Feeder & Hulu, biarkan Hilir bersih)
      Feeder := FALSE; CV101 := FALSE; CV102 := TRUE;
      IF T_Purge.Q THEN Step := 0; END_IF;
END_CASE;`,
    fbdText: `[0: IDLE] ─(Start)─► [10: Sirine] ─(3s)─► [20: CV-102] ─(FB+3s)─► [30: CV-101] ─► [40: Feeder]
    ▲                                                                                   │
    └───────────────────────(Purge 5s)──────── [50: Stop Feeder/CV-101] ◄──(Normal Stop)┘`,
    quiz: {
      question: 'Mengapa pada Normal Stop sistem conveyor pertambangan kita mematikan Feeder terlebih dahulu dan membiarkan conveyor berjalan selama Purge Timer sebelum berhenti?',
      options: [
        'Supaya konsumsi listrik motor lebih banyak',
        'Agar seluruh bijih di atas belt sempat terkosongkan terlebih dahulu sehingga tidak terjadi penumpukan berat (over-torque / chute plug) saat conveyor dinyalakan kembali nanti',
        'Karena motor conveyor tidak bisa dimatikan langsung oleh PLC',
      ],
      answer: 1,
      explanation: 'Menyalakan kembali conveyor yang berhenti dalam kondisi penuh muatan bijih membutuhkan torsi start sangat besar (rawan trip overload/putus belt). Purge Timer memastikan jalur bersih sebelum berhenti normal.',
    },
  },

  {
    id: 'm7',
    stage: 'Menengah',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Analog 4–20 mA, Scaling Linier, Filter Sinyal & NAMUR NE43',
    summary: 'Mengubah angka mentah ADC kartu analog menjadi satuan teknik (%, bar, m³/h), meredam sinyal bergoyang, dan mendeteksi sensor rusak.',
    trySim: { view: 'analog-pid', label: 'Buka Kalkulator Scaling 4–20 mA & Loop Check' },
    vocab: [
      { term: 'ADC Raw Count', plain: 'Angka mentah pembacaan kartu analog', desc: 'Kartu AI mengubah 4–20 mA menjadi angka digital bulat, mis. 0–27648 (Siemens), 0–4000 (Mitsubishi/Omron), atau 4000–20000 (AB).' },
      { term: 'NAMUR NE43', plain: 'Standar deteksi kabel putus/korslet', desc: 'Aturan batas sinyal sehat 3.8–20.5 mA. Jika arus < 3.6 mA atau > 21.0 mA, sinyal dinyatakan BAD/FAULT.' },
      { term: 'Signal Filtering (Damping)', plain: 'Penghalus sinyal yang goyang/berisik', desc: 'Rumus rata-rata bergerak agar tampilan angka debit/level di layar HMI tenang dan tidak membingungkan operator.' },
    ],
    bodyHtml: `
      <p>Saat transmitter level <code>LT-201</code> mengukur ketinggian lumpur di tangki <code>0 – 5,0 meter</code>, ia mengirim sinyal arus listrik <strong><code>4,00 – 20,00 mA</code></strong> melewati sepasang kabel ke kartu Analog Input PLC. Di dalam kartu tersebut, chip <em>ADC (Analog-to-Digital Converter)</em> menerjemahkannya menjadi <strong>Angka Mentah (Raw Value)</strong> sesuai merek PLC-nya (mis. di Siemens <code>0 – 27648</code>, di Mitsubishi/Omron <code>0 – 4000</code>, di Schneider <code>0 – 10000</code>).</p>
      <p>Tugas kita di program PLC adalah mengubah angka mentah itu menjadi satuan yang dimengerti manusia (<strong>Engineering Unit</strong>, mis. <code>0.0 – 100.0 %</code> atau <code>0.0 – 5.0 m</code>) memakai <strong>Rumus Scaling Linier</strong>:</p>
      <div class="callout mono">
        Fraksi_Normal = (Raw_Aktual − Raw_Min) / (Raw_Max − Raw_Min)<br/>
        Nilai_Teknik  = Eng_Min + (Fraksi_Normal × (Eng_Max − Eng_Min))
      </div>
      <p><strong>Tiga Pengaman Wajib pada Setiap Blok Analog Industri:</strong></p>
      <ul>
        <li><strong>1. Deteksi Kerusakan Sensor (NAMUR NE43)</strong>: Cek apakah arus jatuh di bawah <code>3.6 mA</code> (<em>Wire Break</em> / kabel putus) atau di atas <code>21.0 mA</code> (<em>Short Circuit / Over-range</em>). Jika terjadi, nyalakan bit <code>PV_Bad_Quality</code>, bunyikan alarm instrumen, dan <strong>keluarkan PID dari mode AUTO</strong>!</li>
        <li><strong>2. Clamping (Pembatasan Ujung)</strong>: Saat sensor sehat berada di <code>3.95 mA</code> (sedikit di bawah <code>4.00 mA</code>), rumus matematika menghasilkan <code>-0.3%</code>. Batasi tampilan antara <code>0.0%</code> hingga <code>100.0%</code> agar tidak aneh di layar HMI.</li>
        <li><strong>3. Low-Pass Filter (Peredam Riak)</strong>: Lumpur yang jatuh dari konveyor membuat bacaan sensor bergoyang cepat. Gunakan filter halus: <code>PV_Halus := (0.85 <em> PV_Halus) + (0.15 </em> PV_Baru)</code>.</li>
      </ul>
    `,
    refs: ['namur', 'siemens', 'rockwell', 'schneider', 'mitsubishi'],
    rungs: [
      {
        number: '000',
        comment: 'Jika sinyal analog terdeteksi rusak (< 3.6 mA), nyalakan Alarm & blokir mode Auto',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:6}}', label: 'AI_WireBreak' },
          { type: 'COIL', addr: '{{OUT:4}}', label: 'ALM_LT201_Bad' },
        ],
      },
    ],
    stCode: `// Blok Analog Input Standar Industri (Scaling + NAMUR Fault + Filter)
Raw_In := INT_TO_REAL({{AI:0}});

// 1. Cek kesehatan sinyal (contoh batas bawah Wire Break)
IF Raw_In < Raw_Fault_Low THEN
    {{OUT:4}}    := TRUE;   // Alarm Sensor Bad Quality
    PV_Valid     := FALSE;
ELSE
    {{OUT:4}}    := FALSE;
    PV_Valid     := TRUE;
    // 2. Normalisasi & Scaling ke 0.0 .. 100.0 %
    Norm         := (Raw_In - Raw_Min) / (Raw_Max - Raw_Min);
    Raw_Pct      := LIMIT(0.0, Norm * 100.0, 100.0); // Clamping 0..100%
    // 3. Filter peredam gelombang (First-Order Lag)
    Level_Smooth := (0.85 * Level_Smooth) + (0.15 * Raw_Pct);
END_IF;`,
    fbdText: `[ {{AI:0}} Raw ] ─┬─► [ < Fault_Limit ] ─────────────────────────► ( {{OUT:4}} ALM_LT201_Bad )
                  └─► [ NORM_X & SCALE_X ] ─► [ LIMIT 0..100 ] ─► [ FILTER ] ─► Level_Smooth`,
    quiz: {
      question: 'Pada PLC Siemens (rentang 4–20 mA = Raw 0 s/d 27648), seorang teknisi mengukur arus kabel transmitter LT-201 dengan multimeter dan terbaca 12,00 mA. Berapa nilai Raw PLC dan Persentase level yang benar?',
      options: [
        'Raw = 0 dan Level = 0%',
        'Raw = 13824 dan Level = 50,0% (karena 12 mA tepat berada di tengah-tengah antara 4 mA dan 20 mA)',
        'Raw = 27648 dan Level = 100%',
      ],
      answer: 1,
      explanation: 'Rentang arus 4–20 mA memiliki lebar (span) 16 mA. Arus 12 mA berarti (12 − 4) / 16 = 8 / 16 = 50,0%. Maka nilai Raw di Siemens adalah 50% × 27648 = 13824.',
    },
  },

  {
    id: 'm7b',
    stage: 'Menengah',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Kontrol Loop Tertutup (PID), Aksi Direct/Reverse & Bumpless',
    summary: 'Memahami cara kerja PV, SP, CV, tuning Kp-Ki-Kd di lapangan, arah kerja pengurasan tangki, dan perpindahan mulus Manual-Auto.',
    trySim: { view: 'analog-pid', label: 'Eksperimen Tuning Kp, Ki, Kd di Lab PID' },
    vocab: [
      { term: 'PV, SP, CV & Error', plain: 'Aktual, Target, Perintah & Selisih', desc: 'PV = bacaan sensor sekarang, SP = target yang diinginkan operator, Error = selisihnya, CV = perintah bukaan valve/kecepatan VFD (0–100%).' },
      { term: 'Direct vs Reverse Acting', plain: 'Searah vs Berlawanan arah', desc: 'Pengurasan sump tank memakai Direct Acting (PV naik melebihi SP → kecepatan pompa CV ikut NAIK). Pengisian tandon memakai Reverse Acting.' },
      { term: 'Bumpless Transfer & Anti-Windup', plain: 'Pindah Manual↔Auto tanpa hentakan', desc: 'Menyamakan nilai awal PID dengan posisi valve manual terakhir agar saat dipindah ke AUTO, valve tidak menyentak kaget.' },
    ],
    bodyHtml: `
      <p>Jika kontrol ON/OFF biasa ibarat menyetir mobil hanya dengan injak gas mentok atau lepas gas total, maka <strong>PID (Proportional–Integral–Derivative)</strong> ibarat pengemudi halus yang mengatur bukaan gas secukupnya agar kecepatan mobil anteng tepat di angka target!</p>
      <ul>
        <li><strong>P — Proportional (<code>Kp</code> / Penguatan Saat Ini)</strong>: Semakin jauh selisih (<em>Error</em>) antara level aktual (<code>PV</code>) dan target (<code>SP</code>), semakin besar bukaan valve/VFD (<code>CV</code>). <em>Kelemahan P saja:</em> hampir selalu menyisakan sedikit selisih menetap (<em>steady-state error</em>), dan jika <code>Kp</code> terlalu besar sistem akan mengayun naik-turun (<em>oscillation/hunting</em>).</li>
        <li><strong>I — Integral (<code>Ki</code> / Pengingat Selisih Masa Lalu)</strong>: Selama masih ada sisa selisih sekecil apa pun, bagian <code>I</code> terus menambah/mengurangi bukaan valve perlahan-lahan sampai <strong><code>PV</code> menempel persis di <code>SP</code></strong>! <em>Waspada:</em> Jika valve sudah buka <code>100%</code> tapi level belum turun juga, matikan penjumlahan <code>I</code> (disebut <strong>Anti-Reset Windup</strong>) agar tidak kebablasan!</li>
        <li><strong>D — Derivative (<code>Kd</code> / Pengerem Perubahan Mendadak)</strong>: Melihat kecepatan laju perubahan. Pada aliran <em>slurry</em> (lumpur tambang) dan level tangki yang beriak banyak <em>noise</em>, <strong><code>Kd</code> biasanya diisi <code>0</code> (cukup kontrol <code>PI</code> saja)</strong> karena <code>D</code> sangat sensitif terhadap riak sinyal sehingga membuat valve bergetar cepat!</li>
      </ul>
      <div class="callout callout-green">
        <strong>Ilmu Penting Ruang Kontrol (CCR) — Direct Acting vs Reverse Acting:</strong><br/>
        • <strong>Pompa Pembuang Sump Tank (<code>TK-201</code>)</strong>: Jika level tangki (<code>PV</code>) <strong>NAIK</strong> melewati target, kecepatan pompa (<code>CV</code>) harus ikut <strong>NAIK</strong> agar tangki tidak meluap → ini disebut <strong>Direct Acting</strong>.<br/>
        • <strong>Valve Pengisi Air/Pemanas</strong>: Jika level/suhu (<code>PV</code>) <strong>NAIK</strong> melewati target, bukaan valve (<code>CV</code>) harus <strong>TURUN/MENUTUP</strong> → ini disebut <strong>Reverse Acting</strong>. Jangan sampai terbalik saat <em>commissioning</em>!
      </div>
    `,
    refs: ['iec61131', 'rockwell', 'siemens', 'namur'],
    rungs: [
      {
        number: '000',
        comment: 'Blok PID hanya dijalankan di mode AUTO jika sinyal sensor sehat (PV_Valid)',
        power: true,
        elements: [
          { type: 'NO', addr: '{{MEM:0}}', label: 'PID_AutoReq', active: true },
          { type: 'NC', addr: '{{OUT:4}}', label: 'No_SensorErr', active: true },
          { type: 'COIL', addr: '{{MEM:4}}', label: 'PID_InAuto', active: true },
        ],
      },
    ],
    stCode: `// Prinsip Kerja Kontroler PI dengan Bumpless Transfer & Anti-Windup
IF NOT {{MEM:4}} THEN
    // Mode MANUAL: Operator mengatur CV langsung, Integral mengikuti CV manual (Bumpless!)
    CV_Out     := HMI_Manual_Valve_Pct;
    Integral_I := CV_Out;
ELSE
    // Mode AUTO (Direct Acting untuk Pompa Sump: PV naik -> CV naik)
    Err        := Level_PV - Level_SP;
    Integral_I := LIMIT(0.0, Integral_I + (Ki * Err * dt), 100.0); // Anti-Windup 0..100%
    CV_Out     := LIMIT(0.0, (Kp * Err) + Integral_I, 100.0);
END_IF;`,
    fbdText: `Level_PV (Sensor) ──► PV   [  PID_COMPACT / PIDE  ]
Level_SP (Target) ──► SP   [  Kp=1.8, Ki=0.45, Kd=0] ── CV (0..100%) ──► {{AO:0}} (VFD/Valve)
HMI_Manual_Pct    ──► MAN  [  Auto := {{MEM:4}}    ]`,
    quiz: {
      question: 'Mengapa pada loop kontrol aliran slurry (lumpur) atau level sump tank di pabrik tambang, parameter Derivative (Kd) hampir selalu disetel ke 0 (menggunakan kontrol PI saja)?',
      options: [
        'Karena PLC tidak sanggup menghitung perkalian',
        'Karena sinyal aliran/level berombak memiliki riak (noise), dan aksi Derivative (Kd) akan memperbesar riak tersebut menjadi gerakan valve/VFD yang menyentak-nyentak liar',
        'Karena nilai Kd membuat tangki berubah warna',
      ],
      answer: 1,
      explanation: 'Derivative menghitung kemiringan perubahan sesaat (dPV/dt). Riak gelombang kecil pada permukaan tangki memiliki perubahan sesaat yang tajam sehingga memicu guncangan aktuator jika Kd diaktifkan.',
    },
  },

  {
    id: 'm8',
    stage: 'Menengah',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Komunikasi Industri (Modbus, PROFINET, EtherNet/IP) & SOP LOTO',
    summary: 'Peta jaringan komunikasi pabrik modern, deteksi putus komunikasi (Heartbeat), serta prosedur kerja aman PLC engineer di lapangan.',
    trySim: { view: 'comms', label: 'Coba Modbus Frame Explorer & Cek Subnet IP' },
    vocab: [
      { term: 'Heartbeat / Comm Watchdog', plain: 'Detak pulsa bukti koneksi hidup', desc: 'Bit atau angka yang terus berubah setiap detik antar dua PLC/VFD; jika angkanya berhenti berubah > 3 detik, berarti kabel jaringan putus!' },
      { term: 'Force I/O', plain: 'Memaksa nilai bit mengabaikan sinyal asli', desc: 'Fitur darurat/tes di PLC untuk mengunci paksa suatu input/output. Wajib dicatat dan dicabut kembali setelah perbaikan selesai!' },
      { term: 'LOTO (Lockout–Tagout)', plain: 'Gembok & label isolasi energi', desc: 'Prosedur wajib menggembok breaker listrik MCC sebelum orang bekerja di mesin—PLC TIDAK BOLEH dijadikan satu-satunya pengaman pengganti gembok fisik!' },
    ],
    bodyHtml: `
      <p>Di pabrik skala besar, satu motor VFD tidak lagi dihubungkan dengan belasan kabel terpisah, melainkan cukup <strong>satu kabel jaringan komunikasi</strong> yang membawa data perintah Start, referensi kecepatan Hz, pembacaan arus Ampere, torsi, hingga kode kerusakan! Protokol yang wajib kamu kenali:</p>
      <ul>
        <li><strong>TCP/IP &amp; Subnetting</strong>: Fondasi Ethernet pabrik. Sebelum laptop bisa <em>Go Online</em> ke PLC, alamat IP laptop wajib satu <em>subnet</em> tapi tidak boleh kembar dengan perangkat mana pun di jaringan!</li>
        <li><strong>Modbus TCP (Port 502) &amp; Modbus RTU (RS-485)</strong>: "Bahasa persatuan" lintas merek untuk membaca Power Meter, VFD, timbangan belt (<em>belt scale</em>), dan analyzer.</li>
        <li><strong>PROFINET (Siemens) &amp; EtherNet/IP (Allen-Bradley / Omron)</strong>: Protokol <em>real-time</em> berkecepatan tinggi untuk Remote I/O dan penggerak VFD utama pabrik.</li>
        <li><strong>OPC UA (Port 4840)</strong>: Jembatan aman terenkripsi dari PLC/DCS menuju komputer SCADA, <em>Process Historian</em> (penyimpan grafik tahunan), dan laporan manajemen.</li>
      </ul>
      <div class="callout callout-warn">
        <strong>4 Kebiasaan Emas PLC Engineer Profesional di Tambang:</strong><br/>
        1. <strong>Backup Sebelum Sentuh</strong>: Selalu simpan salinan program aktual (<em>upload/backup</em>) sebelum melakukan <em>Online Edit</em> sekecil apa pun.<br/>
        2. <strong>Pasang Heartbeat Komunikasi</strong>: Jangan biarkan VFD jalan terus dengan kecepatan terakhir jika kabel Ethernet ke PLC tiba-tiba putus!<br/>
        3. <strong>Disiplin Force I/O</strong>: Memasang <em>Force</em> pada sinyal <em>interlock</em> tanpa izin supervisor adalah pelanggaran keselamatan berat. Selalu bersihkan <em>Force</em> setelah perbaikan instrumen selesai.<br/>
        4. <strong>Hormati LOTO (Lockout–Tagout)</strong>: Jangan pernah berkata <em>"Tenang Pak, sudah saya kunci OFF dari program laptop"</em> kepada mekanik yang masuk ke dalam <em>crusher</em>—breaker listrik fisik di MCC <strong>wajib digembok LOTO</strong>!
      </div>
    `,
    refs: ['modbus', 'profinet', 'odva', 'opcua'],
    rungs: [
      {
        number: '000',
        comment: 'Watchdog Heartbeat: Jika pulsa komunikasi berhenti berubah > 3 detik, nyalakan Comm Fault',
        power: false,
        elements: [
          { type: 'NC', addr: '{{MEM:7}}', label: 'Heartbeat_Chg' },
          { type: 'TON', addr: '{{TMR:1}}', sub: 'PT={{TP:3}}' },
        ],
      },
      {
        number: '001',
        comment: 'Timer Watchdog habis -> Aktifkan alarm putus komunikasi & hentikan VFD secara aman',
        power: false,
        elements: [
          { type: 'NO', addr: '{{TMR:1}}', label: 'Comm_Timeout' },
          { type: 'COIL', addr: '{{OUT:5}}', label: 'ALM_CommLost' },
        ],
      },
    ],
    stCode: `// Deteksi Putus Komunikasi (Heartbeat Monitoring) antar PLC <-> VFD/Remote PLC
Heartbeat_Changed := (Remote_Heartbeat_Counter <> Last_Counter);
Last_Counter      := Remote_Heartbeat_Counter;

// Jika angka counter dari seberang tidak berubah selama 3 detik -> Koneksi Putus!
{{TMR:1}}(IN := NOT Heartbeat_Changed, PT := T#3s);
{{OUT:5}} := {{TMR:1}}.Q; // Aktifkan Alarm Comm Lost & masuk mode Fail-Safe`,
    fbdText: `[ VFD / Power Meter ] ◄──(Modbus TCP :502 / EtherNet/IP / PROFINET)──► [ PLC ]
                                                                          │
                                                                   (OPC UA :4840)
                                                                          ▼
                                                                [ SCADA / Historian ]`,
    quiz: {
      question: 'Seorang mekanik hendak memperbaiki impeller di dalam pompa slurry PP-201 dan meminta kamu mematikan pompa dari laptop PLC saja agar cepat. Apa tindakan yang BENAR sesuai standar keselamatan tambang?',
      options: [
        'Menekan Force OFF di program PLC lalu menyuruh mekanik langsung membongkar pompa',
        'Menolak mengandalkan software PLC semata dan mewajibkan isolasi energi fisik di ruang MCC dengan pemasangan gembok LOTO (Lockout–Tagout) resmi sebelum pekerjaan dimulai',
        'Mencabut kabel jaringan HMI saja',
      ],
      answer: 1,
      explanation: 'Software PLC atau Force I/O TIDAK PERNAH boleh menggantikan isolasi energi fisik (LOTO). Kegagalan modul output atau salah klik online dapat memutar motor dan membahayakan nyawa pekerja.',
    },
  },

  {
    id: 'm9',
    stage: 'Menengah',
    level: 'Menengah · Siap Site',
    duration: '16 mnt',
    title: 'Ekosistem Plant Tambang: ABB, Allen-Bradley & Yokogawa (PLC vs DCS)',
    summary: 'Mengenal 3 platform paling dominan di process plant tambang besar — perbedaan PLC, DCS, dan SIS, serta cara cepat beradaptasi dengan Studio 5000, ABB 800xA/AC500, dan Yokogawa CENTUM VP/FA-M3.',
    vocab: [
      { term: 'PLC vs DCS', plain: 'Kontroler mesin cepat vs Sistem kontrol pabrik terpadu', desc: 'PLC fokus pada kecepatan logika diskrit & interlock mesin/skid; DCS menyatukan ribuan loop PID, faceplate HMI, alarm, dan historian dalam satu database terpusat.' },
      { term: 'SIS (Safety Instrumented System)', plain: 'Kontroler keselamatan darurat independen', desc: 'Sistem pengaman tersertifikasi SIL (mis. AB GuardLogix, ABB AC 800M HI, Yokogawa ProSafe-RS) yang terpisah dari kontroler produksi.' },
      { term: 'AOI / Control Module / Function Block', plain: 'Template blok standar motor & valve', desc: 'Cetakan blok logika yang dipakai berulang agar 100 motor/valve memiliki perilaku interlock, alarm, dan tampilan HMI yang seragam.' },
      { term: 'Online Edit vs Download', plain: 'Ubah logika tanpa matikan plant vs Hentikan CPU', desc: 'Di pabrik berjalan 24/7, perubahan kecil dilakukan lewat Online Edit (tanpa stop produksi), bukan Full Download yang mematikan semua output!' },
    ],
    visualCaption: 'Perbandingan arsitektur & ekosistem 3 platform utama process plant tambang: Allen-Bradley (Rockwell), ABB, dan Yokogawa.',
    trySim: { view: 'reference', label: 'Buka Tabel Perbandingan 7 Platform PLC/DCS' },
    bodyHtml: `
      <p>Di process plant tambang skala besar (seperti PT Amman Mineral, Freeport, atau smelter nikel/tembaga), sangat jarang hanya ada satu merek kontroler. Biasanya <strong>Crusher / Conveyor / Skid Vendor</strong> memakai <strong>Allen-Bradley (Rockwell)</strong> atau <strong>ABB AC500</strong>, sedangkan area <strong>Mill, Flotation, Thickener, hingga Smelter</strong> dikendalikan oleh <strong>DCS ABB System 800xA (AC 800M)</strong> atau <strong>Yokogawa CENTUM VP</strong>.</p>
      <div class="table-wrap" style="margin:12px 0;">
        <table class="data-table">
          <thead><tr><th>Platform</th><th>Seri Utama</th><th>Software IDE</th><th>Gaya Alamat / Blok</th><th>Jaringan Andalan</th></tr></thead>
          <tbody>
            <tr><td><strong>Allen-Bradley (AB)</strong></td><td>ControlLogix / CompactLogix / GuardLogix</td><td>Studio 5000 (RSLogix 5000)</td><td>Tag-Based (<code>Local:1:I.Data.0</code>, <code>AOI</code>)</td><td>EtherNet/IP (CIP), DLR Ring</td></tr>
            <tr><td><strong>ABB</strong></td><td>AC500 (PLC) · AC 800M / 800xA (DCS)</td><td>Automation Builder · Control Builder M</td><td>IEC <code>%IX/%QX/%MW</code> · Control Module (FBD/ST)</td><td>PROFINET, PROFIBUS DP, Modbus TCP, MMS</td></tr>
            <tr><td><strong>Yokogawa</strong></td><td>FA-M3 / STARDOM (PLC) · CENTUM VP (DCS) · ProSafe-RS (SIS)</td><td>WideField3 · CENTUM VP Engineering</td><td><code>X00001 / Y00001 / I00001 / D0001</code> · Blok <code>PID/PVI</code></td><td>Vnet/IP (1 Gbps), Modbus TCP, HART, FF</td></tr>
          </tbody>
        </table>
      </div>
      <h3>Tips Hari Pertama Engineer di Site</h3>
      <ol>
        <li><strong>Jangan panik melihat beda software:</strong> Logika dasarnya 100% sama (NO/NC, Seal-In, Permissive, Interlock, Timer, 4–20 mA, PID). Yang berbeda hanya cara menamai alamat dan letak menunya.</li>
        <li><strong>Waspada sebelum klik Download:</strong> Selalu pastikan kamu sedang melakukan <em>Upload</em> (ambil program dari PLC ke laptop) atau <em>Go Online</em> (monitoring saja), BUKAN <em>Download</em> yang bisa menimpa program pabrik atau memutus operasi!</li>
        <li><strong>Pelajari Standar Blok Perusahaan:</strong> Di plant besar, motor/valve tidak ditulis manual dari nol — melainkan memakai <strong>AOI</strong> (AB), <strong>Control Module / Process Portal</strong> (ABB 800xA), atau <strong>Function Block</strong> (Yokogawa CENTUM).</li>
      </ol>
    `,
    refs: ['rockwell', 'abb', 'yokogawa', 'iec61131'],
    rungs: [
      {
        number: '000',
        comment: 'Logika standar motor yang sama persis — coba ganti Merek PLC di kanan atas (AB / ABB / Yokogawa)!',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Start_Cmd', active: true },
          { type: 'NO', addr: '{{IN:1}}', label: 'Perm_OK', active: true },
          { type: 'NO', addr: '{{IN:2}}', label: 'ILK_OK', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Motor_Run', active: true },
        ],
      },
    ],
    stCode: `// Prinsip IEC 61131-3 lintas ABB (AC500/800M), Allen-Bradley (Studio 5000), & Yokogawa
// Ganti dropdown Merek PLC di kanan atas untuk melihat konversi alamat otomatis:
// Input Start : {{IN:0}}
// Input ILK   : {{IN:2}}
// Output Cmd  : {{OUT:0}}
// Analog AI   : {{AI:0}}

IF {{IN:0}} AND {{IN:1}} AND {{IN:2}} THEN
    {{OUT:0}} := TRUE;
ELSIF NOT {{IN:2}} THEN
    {{OUT:0}} := FALSE;
END_IF;`,
    fbdText: `[ {{IN:0}} Start ] ──┐
[ {{IN:1}} Perm  ] ──┼──( Standard Motor Block: AOI / Control Module / FB )──► {{OUT:0}} (Run_Cmd)
[ {{IN:2}} ILK   ] ──┘                                                   └──► Faceplate HMI CCR`,
    quiz: {
      question: 'Kamu baru pertama kali diminta membuka program PLC Allen-Bradley / ABB / Yokogawa yang sedang aktif menjalankan pabrik 24/7 hanya untuk mengecek penyebab alarm. Menu apa yang HARUS kamu pilih di laptop engineering?',
      options: [
        'Full Download ke CPU agar program di laptop masuk ke PLC',
        'Go Online / Upload (monitoring saja tanpa mengubah atau menghentikan CPU)',
        'Ubah sakelar kunci CPU ke posisi STOP lalu format memori',
      ],
      answer: 1,
      explanation: 'Aturan emas engineer lapangan: saat inspeksi/troubleshooting di plant yang sedang beroperasi, selalu lakukan Go Online / Upload terlebih dahulu. Jangan pernah melakukan Full Download tanpa izin Change Management dan jadwal shutdown!',
    },
  },

  {
    id: 'd1',
    stage: 'Menengah',
    level: 'Menengah · DCS',
    duration: '18 mnt',
    title: 'Arsitektur DCS Process Plant (ABB 800xA, Yokogawa CENTUM VP & PlantPAx)',
    summary: 'Memahami struktur resmi Distributed Control System (DCS): Controller redundan, Operator/Engineering Station, jaringan kontrol redundan, serta blok fungsi standar (PVI/PID/ST16, Control Module, dan P_Motor/P_PIDE).',
    vocab: [
      { term: 'FCS / AC 800M (Controller DCS)', plain: 'Otak kontroler DCS yang terdistribusi & redundan', desc: 'Di Yokogawa CENTUM VP disebut FCS (Field Control Station), di ABB 800xA disebut AC 800M, dan di Rockwell PlantPAx memakai ControlLogix — umumnya dipasang berpasangan (Dual Redundant CPU + Dual PSU) agar plant tidak mati bila satu CPU rusak.' },
      { term: 'HIS / Operator Workplace', plain: 'Komputer layar kendali operator di CCR', desc: 'Human Interface Station (Yokogawa) / 800xA Operator Workplace (ABB) / FactoryTalk View SE (PlantPAx): layar tempat operator memantau grafik proses, faceplate, tren, dan alarm.' },
      { term: 'Faceplate & Standard Function Block', plain: 'Panel kendali seragam per alat & blok logika baku', desc: 'Dalam DCS, setiap pompa/valve/PID dibuat dari blok standar (mis. PVI/PID/MLD/ST16 di CENTUM VP, Control Module di ABB 800xA, atau P_Motor/P_VSD/P_PIDE di PlantPAx) yang otomatis terhubung ke faceplate operator yang konsisten.' },
      { term: 'Redundancy (Hot Standby)', plain: 'Cadangan aktif otomatis tanpa jeda', desc: 'Arsitektur ganda pada CPU, power supply, dan jaringan kontrol (mis. Vnet/IP dual bus atau Ring DLR/RNRP) sehingga kegagalan 1 komponen langsung dialihkan ke cadangan tanpa mematikan produksi.' },
    ],
    visualCaption: 'Arsitektur tipikal DCS Process Plant dengan redundansi penuh: Operator Station (HIS/Workplace) ↔ Jaringan Kontrol Redundan ↔ Controller Dual CPU ↔ Remote I/O.',
    trySim: { view: 'plant-sim', label: 'Coba Operasi Faceplate & Trend di Simulasi Plant' },
    bodyHtml: `
      <p>Pada <em>process plant</em> pertambangan yang beroperasi terus-menerus 24 jam sehari, <strong>DCS (Distributed Control System)</strong> dirancang untuk ketersediaan sangat tinggi (<em>high availability</em>) dan pengelolaan ribuan loop kontrol analog/PID secara terpadu. Berbeda dengan PLC berdiri sendiri yang HMI-nya sering dibuat terpisah, pada DCS database tag, logika kontrol, faceplate HMI, alarm, dan historian menyatu dalam satu ekosistem.</p>
      <h3>Pemetaan Istilah &amp; Blok Resmi pada 3 Platform DCS Utama</h3>
      <div class="table-wrap" style="margin:12px 0;">
        <table class="data-table">
          <thead><tr><th>Komponen DCS</th><th>Yokogawa CENTUM VP<br/><span style="font-weight:400;font-size:11px;">(GS 33J15C10-01EN)</span></th><th>ABB System 800xA<br/><span style="font-weight:400;font-size:11px;">(3BSE035980)</span></th><th>Rockwell PlantPAx<br/><span style="font-weight:400;font-size:11px;">(SYSLIB-RM006 / RM045)</span></th></tr></thead>
          <tbody>
            <tr><td><strong>Controller</strong></td><td>FCS (Field Control Station, mis. AFV30/AFV40)</td><td>AC 800M Controller</td><td>ControlLogix Process Controller</td></tr>
            <tr><td><strong>Operator HMI</strong></td><td>HIS (Human Interface Station)</td><td>800xA Operator Workplace</td><td>FactoryTalk View SE</td></tr>
            <tr><td><strong>Engineering IDE</strong></td><td>CENTUM VP / AD Suite</td><td>Control Builder M</td><td>Studio 5000 Logix Designer</td></tr>
            <tr><td><strong>Remote I/O</strong></td><td>FIO / N-IO</td><td>S800 I/O (ModuleBus / PROFIBUS / PROFINET)</td><td>1756 / FLEX 5000 I/O (EtherNet/IP)</td></tr>
            <tr><td><strong>Blok Standar Resmi</strong></td><td><code>PVI</code> (Indikator), <code>PID</code>, <code>MLD</code> (Manual Loader), <code>RATIO</code>, <code>ST16</code> (Sequence Table)</td><td>Control Module &amp; Function Block (IEC 61131-3 FBD/ST)</td><td><code>P_Motor</code>, <code>P_VSD</code>, <code>P_Perm</code>, <code>P_PIDE</code> / <code>PPID</code></td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout callout-green">
        <strong>Kenapa Blok Standar DCS Itu Penting?</strong> Mengacu pada spesifikasi resmi (seperti <code>P_Motor</code> di PlantPAx atau Control Module di ABB 800xA), satu blok standar sudah membawa paket lengkap: mode operasi (<em>Operator / Program / Maintenance / Hand</em>), <em>Permissive</em>, <em>Interlock</em>, deteksi <em>Fail-to-Start / Fail-to-Stop</em>, simulasi pengujian, dan alarm — sehingga engineer tidak perlu menulis ulang ratusan baris ladder untuk setiap motor!
      </div>
    `,
    refs: ['yokogawa_centum', 'abb800xa', 'plantpax', 'iec61131'],
    rungs: [
      {
        number: '000',
        comment: 'Ilustrasi konsep blok standar motor DCS: Permissive + Interlock + Feedback masuk ke 1 blok',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Start_Perm', active: true },
          { type: 'NO', addr: '{{IN:2}}', label: 'Interlock', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Motor_Out', active: true },
        ],
      },
    ],
    stCode: `// Konsep Pemanggilan Blok Standar DCS (mis. PlantPAx P_Motor / ABB Control Module)
// Satu blok menyatukan perintah, Permissive, Interlock, Feedback, & Alarm ke Faceplate HMI:
PP201_Motor(
    Inp_RunFdbk  := {{IN:4}},       // Kontak bantu kontaktor dari MCC
    Inp_PermOK   := Level_GE_40,    // Start Permissive (hanya cek saat Start)
    Inp_IntlkOK  := SealWater_OK AND EStop_OK, // Process Interlock (cek terus)
    PCmd_Start   := Seq_Start_PP201,
    Out_Run      => {{OUT:0}}       // Output ke koil kontaktor / VFD
);`,
    fbdText: `[ PVI / AI Scale ] ──► PV ──► [ PID / P_PIDE Block ] ──► CV (4–20 mA) ──► [ Control Valve ]
                                 ▲          │
                         SP / Mode (MAN/AUT/CAS) ◄──► [ Faceplate HIS / 800xA / FTView ]`,
    quiz: {
      question: 'Menurut spesifikasi resmi Yokogawa CENTUM VP (GS 33J15C10-01EN), apa fungsi blok PVI, PID, dan ST16 di dalam Field Control Station (FCS)?',
      options: [
        'Ketiganya hanya untuk mengatur kecerahan layar monitor',
        'PVI = Indikator nilai proses (Process Variable Indicator), PID = Blok pengendali loop tertutup, dan ST16 = Sequence Table Block untuk kontrol urutan berbasis aturan',
        'PVI = kabel jaringan, PID = power supply, ST16 = sekering panel',
      ],
      answer: 1,
      explanation: 'Sesuai dokumen resmi Yokogawa GS 33J15C10-01EN, FCS CENTUM VP menyediakan blok fungsi standar seperti PVI (indikator), PID (pengendali), MLD (manual loader), dan ST16/ST16E (Sequence Table) yang langsung terintegrasi ke faceplate HIS.',
    },
  },

  {
    id: 'd2',
    stage: 'Menengah',
    level: 'Menengah · Standar DCS & Safety',
    duration: '16 mnt',
    title: 'High-Performance HMI (ISA-101), Alarm (IEC 62682) & SIS (IEC 61511)',
    summary: 'Menguasai 3 standar internasional wajib engineer DCS/PLC di process plant: desain layar operator ISA-101, manajemen alarm ISA-18.2 / IEC 62682, serta pemisahan BPCS vs SIS menurut IEC 61511.',
    vocab: [
      { term: 'ISA-101 (IEC 63303)', plain: 'Standar tampilan HMI berkinerja tinggi', desc: 'Mengatur layar operator agar tenang (latar abu-abu lembut saat normal) dan memakai warna cerah HANYA untuk kondisi abnormal/alarm, dengan hirarki 4 level tampilan.' },
      { term: 'ISA-18.2 / IEC 62682', plain: 'Standar manajemen alarm industri proses', desc: 'Menjamin setiap alarm relevan, punya tindakan jelas bagi operator, terprioritas, dan mencegah Alarm Flood (banjir alarm saat plant trip).' },
      { term: 'Alarm Shelving & Rationalization', plain: 'Tunda alarm sementara terkendali & Penyaringan alarm', desc: 'Rationalization = menyaring agar hanya alarm penting yang masuk sistem; Shelving = menunda alarm berisik sementara waktu (tercatat & otomatis kembali aktif) saat perbaikan.' },
      { term: 'BPCS vs SIS (IEC 61511)', plain: 'Sistem kontrol produksi vs Sistem pengaman darurat independen', desc: 'BPCS (DCS/PLC) mengendalikan produksi harian; SIS (ProSafe-RS, AC 800M High Integrity, GuardLogix) berdiri terpisah untuk membawa proses ke kondisi aman (Safe State) saat bahaya.' },
    ],
    visualCaption: 'Tiga pilar standar operasi process plant: Hirarki HMI 4-Level (ISA-101), Target Alarm Sehat (IEC 62682), dan Pemisahan BPCS vs SIS (IEC 61511).',
    trySim: { view: 'plant-sim', label: 'Uji Alarm ACK & Log SOE di Simulasi Plant' },
    bodyHtml: `
      <p>Menjadi engineer PLC/DCS yang andal tidak cukup hanya bisa menulis logika — kamu juga wajib memahami <strong>3 standar internasional</strong> yang menjadi acuan audit di hampir semua tambang dan pabrik proses modern:</p>
      <h3>1. High-Performance HMI — ANSI/ISA-101.01 (IEC 63303)</h3>
      <ul>
        <li><strong>Disiplin Warna:</strong> Saat semua mesin berjalan normal, layar HMI modern dibuat <strong>abu-abu/netral yang tenang</strong> (bukan penuh warna hijau/merah menyala atau animasi 3D berlebihan). Warna cerah (merah/kuning/oranye) <strong>dikhususkan hanya untuk kondisi abnormal atau alarm</strong> agar mata operator langsung tertuju ke masalah dalam hitungan detik.</li>
        <li><strong>Hirarki 4 Level Tampilan:</strong> <code>Level 1</code> (Plant Overview / KPI) → <code>Level 2</code> (Unit Control / Area Proses) → <code>Level 3</code> (Detail Peralatan &amp; Faceplate) → <code>Level 4</code> (Diagnostik / Interlock / I/O).</li>
      </ul>
      <h3>2. Alarm Management — IEC 62682:2022 (ANSI/ISA-18.2)</h3>
      <ul>
        <li>Setiap alarm harus <strong>Relevan</strong> (butuh tindakan nyata operator, bukan sekadar informasi status biasa), <strong>Tepat Waktu</strong>, dan memiliki <strong>Prioritas</strong> jelas berdasarkan dampak dan waktu respons.</li>
        <li>Acuan beban alarm sehat pada operasi normal (<em>steady-state</em>): rata-rata <strong>~1 alarm per 10 menit per operator</strong>, dan hindari <strong>Alarm Flood</strong> (&gt;10 alarm dalam 10 menit) yang membuat operator kewalahan saat terjadi gangguan besar.</li>
      </ul>
      <h3>3. Functional Safety &amp; SIS — IEC 61511-1:2016</h3>
      <ul>
        <li>Standar <strong>IEC 61511</strong> (penerapan IEC 61508 untuk industri proses) mewajibkan <strong>SIS (Safety Instrumented System)</strong> yang menangani fungsi pengaman kritis (<strong>SIF</strong> dengan tingkat <strong>SIL 1–3</strong>) bersifat <strong>independen</strong> dari <strong>BPCS</strong> (DCS/PLC produksi).</li>
        <li>Contoh perangkat SIS tersertifikasi di lapangan: <strong>Yokogawa ProSafe-RS</strong>, <strong>ABB AC 800M High Integrity</strong>, dan <strong>Allen-Bradley GuardLogix</strong>. Sensor safety, logic solver SIS, dan final element (shutdown valve) dipisah agar kegagalan pada DCS produksi tidak melumpuhkan sistem darurat!</li>
      </ul>
    `,
    refs: ['isa101', 'isa182', 'iec61511', 'yokogawa_centum', 'abb800xa'],
    rungs: [
      {
        number: '000',
        comment: 'Konsep Alarm Rationalization: tambahkan On-Delay (deadband waktu) agar sinyal berkedip tidak memicu Alarm Flood',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:3}}', label: 'Raw_HiHi', active: true },
          { type: 'TON', addr: '{{TMR:0}}', sub: 'Debounce 2s', active: true },
          { type: 'COIL', addr: '{{OUT:1}}', label: 'ALM_HiHi', active: true },
        ],
      },
    ],
    stCode: `// Contoh Alarm Debounce & Prioritas (prinsip IEC 62682 / ISA-18.2)
// Cegah Chattering Alarm dengan timer tunda 2 detik sebelum tampil ke HMI:
T_AlmDebounce(IN := (Tank_Level_PV >= 90.0), PT := T#2s);
IF T_AlmDebounce.Q THEN
    ALM_Level_HH := TRUE;
ELSIF Tank_Level_PV <= 85.0 THEN // Hysteresis 5% sebelum alarm pulih (RTN)
    ALM_Level_HH := FALSE;
END_IF;`,
    fbdText: `[ Level PV ≥ 90% ] ──► [ TON Debounce 2s ] ──► [ Alarm Prioritas HIGH (Merah di ISA-101 HMI) ]
[ Sensor Safety Independen ] ──► [ SIS (ProSafe-RS / AC800M HI / GuardLogix) ] ──► [ Shutdown Valve ]`,
    quiz: {
      question: 'Mengapa menurut standar IEC 61511, Safety Instrumented System (SIS seperti ProSafe-RS / AC 800M HI / GuardLogix) dipisahkan dari sistem kontrol produksi harian (BPCS / DCS)?',
      options: [
        'Supaya jumlah kabinet di ruang kontrol terlihat lebih banyak',
        'Agar kegagalan pada DCS/PLC produksi tidak ikut melumpuhkan fungsi pengaman darurat sehingga proses tetap bisa dibawa ke kondisi aman (Safe State)',
        'Karena DCS tidak bisa membaca sinyal 4–20 mA',
      ],
      answer: 1,
      explanation: 'IEC 61511-1 mensyaratkan independensi antara lapisan kontrol normal (BPCS) dan lapisan proteksi keselamatan (SIS) agar tidak ada titik kegagalan tunggal (single point of failure) yang melumpuhkan kontrol sekaligus pengaman darurat.',
    },
  },
];



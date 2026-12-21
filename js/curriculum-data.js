/**
 * Kurikulum Belajar PLC (Basic → Menengah)
 * Konteks: Process Plant Pertambangan (PT Amman Mineral — Crushing, Grinding, Flotation, Slurry Pump)
 * Semua alamat memakai token {{IN:n}}, {{OUT:n}}, {{MEM:n}}, {{TMR:n}}, {{CNT:n}}, {{AI:n}}, {{TP:s}}
 * yang otomatis dikonversi ke format vendor aktif (Mitsubishi, Siemens, Omron, Schneider, Allen-Bradley).
 */

export const CURRICULUM_MODULES = [
  {
    id: 'm1',
    level: 'Basic',
    duration: '10 mnt',
    title: 'Sinyal DI/DO, AI/AO & Addressing',
    summary: 'Memahami jenis sinyal lapangan di process plant serta cara penamaan alamat PLC sesuai merek.',
    bodyHtml: `
      <p>Di area <strong>process plant</strong> (pabrik pengolahan bijih) seperti tambang tembaga &amp; emas, PLC berperan sebagai otak yang membaca ratusan sinyal dari sensor lapangan dan mengirim perintah ke <strong>aktuator</strong> (penggerak seperti motor, pompa, atau katup/valve). Sinyal tersebut terbagi menjadi dua kategori besar:</p>
      <ul>
        <li><strong>DI (Digital Input)</strong>: Sinyal biner ON/OFF (24 VDC), contoh: tombol Start/Stop, <em>limit switch</em> (sakelar batas posisi), <em>level switch</em> HH/LL, status <em>motor overload</em> (beban lebih), dan <em>Emergency Stop</em>.</li>
        <li><strong>DO (Digital Output)</strong>: Perintah ON/OFF ke koil relay/kontaktor, lampu indikator, sirine peringatan, atau <em>solenoid valve</em> (katup listrik).</li>
        <li><strong>AI (Analog Input)</strong>: Sinyal kontinu (berubah halus, umumnya <strong>4–20 mA</strong>), contoh: sensor level <em>sump tank</em> (tangki penampung lumpur), <em>flow meter slurry</em> (pengukur debit aliran), tekanan pipa, dan arus motor (ampere).</li>
        <li><strong>AO (Analog Output)</strong>: Sinyal perintah kontinu ke <em>control valve</em> (bukaan katup 0–100%) atau pengaturan kecepatan <em>VFD/VSD</em> (pengatur frekuensi/kecepatan motor).</li>
      </ul>
      <div class="callout">
        <strong>Tips Multi-PLC:</strong> Coba ganti pilihan <strong>Platform PLC</strong> di pojok kanan atas! Perhatikan bagaimana alamat input <code>{{IN:0}}</code> dan output <code>{{OUT:0}}</code> berubah otomatis mengikuti konvensi merek yang kamu pilih.
      </div>
    `,
    refs: ['iec61131', 'siemens', 'mitsubishi', 'omron', 'schneider', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Contoh paling dasar: 1 Input menyalakan 1 Output (Lampu Indikator)',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'PB_Test' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'Lampu_Ready' },
        ],
      },
    ],
    stCode: `// Structured Text (IEC 61131-3)
// Membaca sinyal digital input ke output
{{OUT:0}} := {{IN:0}};

// Contoh penugasan nilai analog mentah ke variabel
Raw_Level := {{AI:0}};`,
    fbdText: `Blok Dasar Logika:
[ {{IN:0}} (PB_Test) ] ---> [ MOVE / BUF ] ---> ( {{OUT:0}} Lampu_Ready )

Catatan: Pada sinyal 4–20 mA, nilai 4 mA = 0% (bukan 0 mA!).
Jika kabel sensor putus, arus jatuh ke 0 mA sehingga PLC langsung mendeteksi FAULT.`,
    quiz: {
      question: 'Mengapa sensor industri seperti level sump tank lebih sering memakai 4–20 mA daripada 0–20 mA?',
      options: [
        'Agar kabel sensor tidak perlu grounding',
        'Karena 4 mA menjadi "live zero" (titik nol aktif) sehingga 0 mA bisa dibedakan sebagai kabel putus (wire break)',
        'Karena tegangan 4 mA sama dengan 24 VDC',
      ],
      answer: 1,
      explanation: 'Dengan "live zero" di 4 mA, kondisi normal terendah tetap mengalirkan arus 4 mA. Jika terbaca 0 mA (atau < 3.6 mA), PLC langsung tahu terjadi putus kabel atau kehilangan daya sensor.',
    },
  },
  {
    id: 'm2',
    level: 'Basic',
    duration: '12 mnt',
    title: 'Ladder Diagram: Seal-In Start/Stop',
    summary: 'Rangkaian wajib pertama setiap PLC engineer: menyalakan motor dengan tombol momentary.',
    bodyHtml: `
      <p>Tombol <strong>Start</strong> di panel kontrol lapangan adalah tombol <em>momentary</em> (tombol tekan yang langsung kembali sendiri saat dilepas). Jika kita langsung menghubungkan tombol Start ke koil motor, motor hanya menyala selama jari menekan tombol.</p>
      <p>Solusinya adalah rangkaian <strong>Seal-In</strong> (pengunci otomatis menggunakan kontak bantu output): kita memasang kontak NO milik alamat output motor <code>{{OUT:0}}</code> secara <strong>paralel (OR)</strong> dengan tombol Start <code>{{IN:0}}</code>.</p>
      <ul>
        <li>Saat <strong>Start</strong> ditekan: arus mengalir melewati tombol Start → koil <code>{{OUT:0}}</code> aktif → kontak bantu <code>{{OUT:0}}</code> menutup dan "mengunci" aliran arus.</li>
        <li>Saat <strong>Start</strong> dilepas: motor tetap jalan melalui jalur bawah (seal-in).</li>
        <li>Saat <strong>Stop</strong> <code>{{IN:1}}</code> atau <strong>Overload</strong> <code>{{IN:2}}</code> terbuka: jalur terputus dan motor berhenti dengan aman.</li>
      </ul>
      <div class="callout callout-warn">
        <strong>Aturan Emas E-Stop &amp; Stop:</strong> Secara fisik di panel, tombol Stop/E-Stop selalu di-<em>wire</em> <strong>Normally Closed (NC)</strong> agar <strong>fail-safe</strong> (gagal dalam kondisi aman). Karena saat normal sinyalnya sudah bernilai <code>1</code> (TRUE), maka di program ladder kita menggunakan kontak <strong>NO</strong> (Examine If Closed / XIC)!
      </div>
    `,
    refs: ['iec61131', 'rockwell', 'mitsubishi', 'siemens'],
    rungs: [
      {
        number: '000',
        comment: 'DOL Motor Starter — Seal-In (Start/Stop + E-Stop fail-safe)',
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
// Asumsi: {{IN:1}} (Stop) dan {{IN:2}} (E-Stop) bernilai TRUE saat normal (fail-safe)
{{OUT:0}} := ({{IN:0}} OR {{OUT:0}}) AND {{IN:1}} AND {{IN:2}};`,
    fbdText: `          +-------+
{{IN:0}} -->|  OR   |       +-------+
{{OUT:0}} ->|       |------>|  AND  |---> ( {{OUT:0}} PP201_Run )
          +-------+  +--->|       |
            {{IN:1}} |    |       |
            {{IN:2}} +--->|       |
                          +-------+`,
    quiz: {
      question: 'Jika tombol E-Stop di panel di-wiring NC (normal = 24 VDC / TRUE), mengapa di ladder sebaiknya pakai kontak NO?',
      options: [
        'Supaya ketika kabel E-Stop putus (sinyal jadi 0), rangkaian otomatis putus dan motor berhenti aman',
        'Karena kontak NC tidak bisa digunakan di sisi kiri rung',
        'Supaya motor tetap menyala walaupun E-Stop ditekan',
      ],
      answer: 0,
      explanation: 'Prinsip fail-safe (gagal dalam kondisi aman): saat kondisi normal, sinyal fisik = 1 sehingga kontak NO tertutup (meneruskan daya). Jika E-Stop ditekan ATAU kabelnya putus di lapangan, sinyal jatuh ke 0 dan motor langsung mati.',
    },
  },
  {
    id: 'm3',
    level: 'Basic',
    duration: '15 mnt',
    title: 'Timer (TON/TOF), Counter & Latch',
    summary: 'Mengatur jeda start konveyor dengan sirine peringatan, menghitung batch, dan memakai SET/RST.',
    bodyHtml: `
      <p>Di area crushing dan conveying, mesin tidak boleh langsung berputar seketika saat tombol Start ditekan—biasanya ada <strong>warning horn (sirine peringatan) selama 5 detik</strong> terlebih dahulu agar operator di sekitar belt menjauh.</p>
      <ul>
        <li><strong>TON (Timer On-Delay)</strong>: Pewaktu tunda nyala. Mulai menghitung saat input TRUE; output <code>DN/Q</code> baru aktif setelah waktu mencapai Preset (mis. <code>{{TP:5}}</code>).</li>
        <li><strong>TOF (Timer Off-Delay)</strong>: Pewaktu tunda mati. Output langsung aktif saat input TRUE, dan tetap aktif selama waktu preset setelah input berubah menjadi FALSE (mis. kipas pendingin).</li>
        <li><strong>CTU (Count Up)</strong>: Penghitung naik jumlah pulsa transisi OFF → ON (mis. menghitung jumlah <em>dump truck</em> atau siklus pompa).</li>
        <li><strong>SET / RST (Latching / Rangkaian Pengunci)</strong>: Menahan nilai bit menjadi <code>1</code> meskipun syarat pemicunya sudah hilang, sampai ada instruksi <code>RST</code> (<em>unlatch</em> / pembuka kunci). Gunakan hati-hati agar tidak lupa kondisi reset!</li>
      </ul>
    `,
    refs: ['iec61131', 'mitsubishi', 'omron', 'siemens'],
    rungs: [
      {
        number: '000',
        comment: 'Start Request menyalakan sirine & mulai menghitung Timer 5 detik',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:0}}', label: 'Start_Req' },
          { type: 'TON', addr: '{{TMR:0}}', sub: 'PT={{TP:5}}' },
        ],
      },
      {
        number: '001',
        comment: 'Setelah Timer selesai, konveyor CV-101 baru diizinkan jalan',
        power: false,
        elements: [
          { type: 'NO', addr: '{{TMR:0}}', label: 'Delay_Done' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Run' },
        ],
      },
    ],
    stCode: `// Timer On-Delay (TON) untuk jeda start konveyor
{{TMR:0}}(IN := {{MEM:0}}, PT := T#5s);

// Sirine menyala selama masa tunggu sebelum konveyor jalan
Horn_Warn := {{MEM:0}} AND NOT {{TMR:0}}.Q;

// Konveyor jalan setelah 5 detik
{{OUT:0}} := {{TMR:0}}.Q;`,
    fbdText: `{{MEM:0}} (Start_Req) ---> [ TON {{TMR:0}} | PT: {{TP:5}} ] -- Q --> ( {{OUT:0}} CV101_Run )

Catatan: Pastikan {{MEM:0}} (Start_Req) ditahan (seal-in/latch)
selama timer menghitung, jika putus di tengah jalan TON akan reset ke 0.`,
    quiz: {
      question: 'Apa yang terjadi pada Timer TON jika inputnya hanya menyala 2 detik lalu mati (padahal preset-nya 5 detik)?',
      options: [
        'Timer tetap lanjut menghitung sampai 5 detik di latar belakang',
        'Timer langsung berhenti dan nilai hitungan kembali ke 0 (reset), output tidak pernah aktif',
        'Output langsung aktif pada detik ke-2',
      ],
      answer: 1,
      explanation: 'TON (Non-retentive On-Delay Timer) membutuhkan input TRUE secara kontinu sampai mencapai Preset. Jika input hilang sebelum tercapai, akumulator reset ke 0.',
    },
  },
  {
    id: 'm4',
    level: 'Basic',
    duration: '12 mnt',
    title: 'Permissive, Interlock & Proteksi Motor',
    summary: 'Membedakan syarat sebelum start (permissive) dan syarat yang mematikan saat running (interlock).',
    bodyHtml: `
      <p>Dalam logika kontrol pabrik tambang, hampir setiap pompa, crusher, dan konveyor punya dua lapis pengaman utama:</p>
      <ul>
        <li><strong>Permissive (Syarat Izin Start)</strong>: Kondisi yang harus terpenuhi <em>sebelum</em> peralatan boleh dinyalakan. Contoh: Mode tidak sedang Maintenance, <em>discharge valve</em> (katup pembuangan) sudah terbuka, atau tekanan oli pelumas sudah OK.</li>
        <li><strong>Interlock (Pengaman Otomatis Saat Jalan)</strong>: Kondisi keselamatan yang akan langsung <em>trip</em> (memutus/mematikan) peralatan baik saat start maupun saat sedang berjalan. Contoh: <em>Emergency Stop</em>, <em>Pull Cord Switch</em> (tali darurat sepanjang konveyor), <em>Motor Overload</em>, atau level <em>sump tank</em> terlalu rendah (<em>Low-Low</em>) agar pompa slurry tidak rusak karena <strong>dry-run</strong> (pompa berputar tanpa cairan).</li>
      </ul>
      <div class="callout">
        <strong>Best Practice Lapangan:</strong> Gabungkan semua syarat <em>interlock</em> ke dalam satu internal bit seperti <code>{{MEM:1}} (PP201_Interlock_OK)</code>. Ini membuat program jauh lebih rapi dan operator HMI bisa melihat alasan pasti kenapa pompa gagal start.
      </div>
    `,
    refs: ['iec61131', 'rockwell', 'schneider'],
    rungs: [
      {
        number: '000',
        comment: 'Ringkasan Interlock OK sebelum mengizinkan pompa slurry jalan',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:2}}', label: 'EStop_OK' },
          { type: 'NC', addr: '{{IN:3}}', label: 'Overload' },
          { type: 'NC', addr: '{{MEM:5}}', label: 'Level_LL' },
          { type: 'COIL', addr: '{{MEM:1}}', label: 'ILK_OK' },
        ],
      },
      {
        number: '001',
        comment: 'Perintah Start pompa hanya berjalan jika ILK_OK bernilai TRUE',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:0}}', label: 'Run_Cmd' },
          { type: 'NO', addr: '{{MEM:1}}', label: 'ILK_OK' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'PP201_Run' },
        ],
      },
    ],
    stCode: `// Evaluasi Interlock terpisah agar mudah di-troubleshoot
{{MEM:1}} := {{IN:2}}             // E-Stop normal (NC wiring)
          AND NOT {{IN:3}}        // Tidak sedang overload
          AND NOT {{MEM:5}};      // Level sump tidak Low-Low

// Eksekusi perintah motor pompa
{{OUT:0}} := {{MEM:0}} AND {{MEM:1}};`,
    fbdText: `{{IN:2}} (EStop_OK) ----+
NOT {{IN:3}} (No OL) ---| AND |---> {{MEM:1}} (ILK_OK) --+
NOT {{MEM:5}} (No LL) --+                                 | AND |---> {{OUT:0}} (PP201_Run)
                                       {{MEM:0}} (Cmd) ---+`,
    quiz: {
      question: 'Mengapa pompa slurry di sump tank wajib di-interlock dengan sensor level Low-Low (LL)?',
      options: [
        'Untuk menghemat pemakaian air proses',
        'Untuk mencegah pompa berjalan kering (dry-run) yang bisa merusak mechanical seal & impeller',
        'Supaya tangki tidak pernah penuh',
      ],
      answer: 1,
      explanation: 'Pompa slurry mengandalkan cairan untuk pendinginan dan pelumasan seal. Jika tangki kosong (LL) dan pompa tetap menyala, pompa akan mengalami kavitasi dan kerusakan berat.',
    },
  },
  {
    id: 'm5',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Transisi ke Structured Text (ST)',
    summary: 'Kapan memakai Ladder Diagram, kapan Structured Text lebih cepat dan bersih.',
    bodyHtml: `
      <p>Pada level menengah, seorang PLC engineer tidak hanya mengandalkan Ladder Diagram. Standar <strong>IEC 61131-3</strong> menyediakan beberapa bahasa yang saling melengkapi:</p>
      <ul>
        <li><strong>Ladder Diagram (LD)</strong>: Sangat cocok untuk logika diskrit (ON/OFF), <em>interlock</em> (pengaman otomatis), dan <em>troubleshooting</em> cepat di lapangan oleh tim teknisi listrik/instrument.</li>
        <li><strong>Structured Text (ST)</strong>: Bahasa berbasis teks, unggul untuk perhitungan matematika, <em>scaling</em> analog (konversi satuan), pemrosesan array, logika <code>IF / ELSIF / CASE</code>, dan <em>state machine</em> (urutan langkah kerja).</li>
        <li><strong>Function Block Diagram (FBD)</strong>: Diagram blok aliran, favorit untuk kontrol proses kontinu seperti <em>PID loop</em>, filter sinyal, dan blok kontrol motor standar (mis. AOI / <em>Add-On Instruction</em> di Allen-Bradley).</li>
      </ul>
      <div class="callout">
        Di plant besar seperti PT Amman Mineral, sering kali <strong>interlock &amp; permisif</strong> dibuat dengan LD atau FBD agar mudah dibaca secara visual, sedangkan <strong>kalkulasi neraca massa, totalizer (penghitung akumulasi total aliran), dan sequencing</strong> ditulis memakai ST.
      </div>
    `,
    refs: ['iec61131', 'siemens', 'rockwell'],
    rungs: [
      {
        number: '000',
        comment: 'Contoh kondisi alarm High-High dengan Ladder (komparator dianalogikan)',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:2}}', label: 'Lvl>=90%' },
          { type: 'COIL', addr: '{{OUT:3}}', label: 'ALM_HH' },
        ],
      },
    ],
    stCode: `// Structured Text sangat ringkas untuk logika bertingkat (hysteresis/range)
IF TankLevel_Pct >= 90.0 THEN
    {{OUT:3}} := TRUE;        // Alarm High-High aktif
    Feed_CV101_Stop := TRUE;  // Hentikan konveyor pengumpan
ELSIF TankLevel_Pct <= 80.0 THEN
    {{OUT:3}} := FALSE;       // Reset otomatis setelah turun (hysteresis 10%)
END_IF;

// Hitung laju aliran total (totalizer sederhana per 1 detik)
IF Pulse_1s THEN
    Total_Slurry_m3 := Total_Slurry_m3 + (Flow_m3h / 3600.0);
END_IF;`,
    fbdText: `[ TankLevel_Pct ] --> [ CMP >= 90.0 ] --(SET)--> [ SR Latch ] --> {{OUT:3}} (ALM_HH)
[ TankLevel_Pct ] --> [ CMP <= 80.0 ] --(RST)--> [          ]

Hysteresis (jeda batas 90% ON, 80% OFF) mencegah alarm berkedip-kedip
(chattering) ketika level air bergelombang di sekitar angka 90%.`,
    quiz: {
      question: 'Apa tujuan utama memakai nilai hysteresis (jeda batas atas–bawah, mis. alarm ON di 90%, OFF di 80%)?',
      options: [
        'Mempercepat waktu scan PLC',
        'Mencegah output atau alarm berkedip ON-OFF terus menerus (chattering) di sekitar ambang batas',
        'Mengurangi jumlah kartu I/O yang dibutuhkan',
      ],
      answer: 1,
      explanation: 'Sinyal analog di lapangan selalu memiliki noise (gangguan kecil) atau riak permukaan cairan. Tanpa hysteresis/deadband, alarm dan pompa akan menyala-mati berulang kali setiap detik.',
    },
  },
  {
    id: 'm6',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Sequence Control & State Machine',
    summary: 'Mengatur urutan startup dan shutdown seri konveyor agar tidak terjadi penumpukan bijih (spill).',
    bodyHtml: `
      <p>Bayangkan dua konveyor seri: <strong>Conveyor 1 (CV-101)</strong> menumpahkan bijih ke atas <strong>Conveyor 2 (CV-102)</strong> yang menuju ke dalam <em>mill</em> (mesin penggiling).</p>
      <ul>
        <li><strong>Urutan STARTUP (Hilir → Hulu)</strong>: Nyalakan <strong>CV-102 dulu</strong>! Setelah CV-102 terkonfirmasi jalan (<code>Run_Feedback</code> / sinyal konfirmasi dari kontaktor), baru nyalakan CV-101. Tujuannya agar bijih yang turun dari CV-101 langsung terbawa pergi.</li>
        <li><strong>Urutan SHUTDOWN (Hulu → Hilir)</strong>: Matikan <strong>CV-101 dulu</strong>! Tunggu beberapa detik (<strong>purge delay</strong> / jeda pengosongan sisa material) sampai seluruh material di CV-102 habis, baru matikan CV-102.</li>
        <li><strong>Jika CV-102 Trip</strong>: CV-101 <strong>WAJIB langsung berhenti seketika</strong> untuk mencegah <em>chute plugging</em> (corong tersumbat) dan tumpahan bijih.</li>
      </ul>
    `,
    refs: ['iec61131', 'rockwell', 'mitsubishi'],
    rungs: [
      {
        number: '000',
        comment: 'CV-102 (Hilir) berjalan lebih dahulu',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Seq_Start' },
          { type: 'NO', addr: '{{IN:2}}', label: 'EStop_OK' },
          { type: 'COIL', addr: '{{OUT:1}}', label: 'CV102_Run' },
        ],
      },
      {
        number: '001',
        comment: 'CV-101 (Hulu) hanya boleh jalan jika CV-102 sudah Run Feedback',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Seq_Start' },
          { type: 'NO', addr: '{{IN:4}}', label: 'CV102_FB' },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Run' },
        ],
      },
    ],
    stCode: `// State Machine sederhana dengan CASE
CASE Step_Seq OF
  0: // IDLE
    {{OUT:0}} := FALSE;
    {{OUT:1}} := FALSE;
    IF {{IN:0}} AND {{IN:2}} THEN Step_Seq := 10; END_IF;

  10: // START HILIR (CV-102)
    {{OUT:1}} := TRUE;
    IF {{IN:4}} THEN Step_Seq := 20; END_IF; // Tunggu feedback CV-102

  20: // START HULU (CV-101)
    {{OUT:0}} := TRUE;
    IF NOT {{IN:4}} THEN Step_Seq := 0; END_IF; // Trip proteksi!
END_CASE;`,
    fbdText: `Urutan Startup (Hilir ke Hulu):
[STEP 0: IDLE] --> [STEP 10: Run CV-102] --(CV-102 FB OK)--> [STEP 20: Run CV-101]

Gunakan Step Integer (0, 10, 20, 30) agar mudah menyisipkan
langkah tambahan di masa depan (mis. Step 15: Tunggu Sirine 5 detik).`,
    quiz: {
      question: 'Jika Conveyor 1 menumpahkan bijih ke Conveyor 2, mana urutan yang BENAR saat startup?',
      options: [
        'Start Conveyor 1 dulu, lalu tunggu 10 detik baru Start Conveyor 2',
        'Start Conveyor 2 (hilir) dulu, pastikan feedback jalan, baru Start Conveyor 1 (hulu)',
        'Harus memakai kontaktor yang sama tanpa feedback',
      ],
      answer: 1,
      explanation: 'Menyalakan konveyor hilir (CV-102) terlebih dahulu memastikan jalur pembuangan sudah siap menerima material sehingga tidak terjadi tumpahan di transfer chute.',
    },
  },
  {
    id: 'm7',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Analog Scaling (4–20 mA) & Dasar PID',
    summary: 'Mengonversi nilai mentah kartu analog menjadi persen/bar/flow dan memahami peran Kp, Ki, Kd.',
    bodyHtml: `
      <p>PLC tidak membaca satuan "meter" atau "liter per detik" secara langsung. Kartu analog mengubah arus <strong>4–20 mA</strong> menjadi angka mentah (<em>raw count</em>), misalnya di platform ini: <code>0–4000</code>, <code>0–27648</code>, atau <code>4000–20000</code> (cek Lab 4–20 mA!).</p>
      <p>Rumus dasar <strong>scaling linier</strong> (konversi angka mentah ke satuan teknik):</p>
      <div class="callout mono">
        Eng = Eng_Min + ((Raw − Raw_Min) / (Raw_Max − Raw_Min)) × (Eng_Max − Eng_Min)
      </div>
      <p>Setelah nilai proses (<strong>PV</strong> / <em>Process Variable</em> = pembacaan sensor saat ini) diperoleh, kita membandingkannya dengan target (<strong>SP</strong> / <em>Setpoint</em>) menggunakan kontroler <strong>PID</strong> untuk mengatur bukaan valve atau kecepatan pompa (<strong>CV</strong> / <em>Control Variable</em>):</p>
      <ul>
        <li><strong>P (Proportional / Kp)</strong>: Respon langsung sebanding dengan besar error (<code>SP − PV</code>). Jika terlalu besar, sistem berosilasi (naik-turun).</li>
        <li><strong>I (Integral / Ki)</strong>: Menghilangkan <strong>steady-state error</strong> (selisih menetap dari target) dengan mengakumulasi error dari waktu ke waktu.</li>
        <li><strong>D (Derivative / Kd)</strong>: Meredam laju perubahan error agar tidak terlalu <strong>overshoot</strong> (melewati target sebelum kembali stabil).</li>
      </ul>
    `,
    refs: ['namur', 'siemens', 'rockwell', 'schneider'],
    rungs: [
      {
        number: '000',
        comment: 'Deteksi Wire Break (kabel sensor putus) sebelum dipakai di blok PID',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:6}}', label: 'AI_Bad(<3.6mA)' },
          { type: 'COIL', addr: '{{OUT:4}}', label: 'ALM_Sensor' },
        ],
      },
    ],
    stCode: `// Normalisasi & Scaling sinyal level sump tank (0.0 - 100.0 %)
Norm := (INT_TO_REAL({{AI:0}}) - Raw_Min) / (Raw_Max - Raw_Min);
Level_Pct := Norm * 100.0;

// Deteksi NAMUR NE43 Wire Break (sekitar < 3.6 mA)
IF {{AI:0}} < Raw_Fault_Low THEN
    {{OUT:4}} := TRUE;        // Aktifkan alarm sensor rusak
    PID_Auto_Mode := FALSE;   // Paksa PID ke Manual agar pompa aman
END_IF;`,
    fbdText: `[ {{AI:0}} Raw ] --> [ SCALE ] -- Level_Pct (PV) --> [ PID_CTRL ] --> {{AO:0}} (VFD Speed %)
                                    Setpoint (SP) --> [          ]

Coba langsung di menu "Lab 4–20 mA & PID" untuk menggeser nilai Kp, Ki, Kd
dan melihat bentuk kurva respon level sump tank secara visual!`,
    quiz: {
      question: 'Pada kontrol PID, parameter mana yang paling berperan menghilangkan selisih menetap (steady-state error)?',
      options: [
        'Proportional (Kp) saja',
        'Integral (Ki)',
        'Derivative (Kd)',
      ],
      answer: 1,
      explanation: 'Kontrol P saja umumnya menyisakan offset (steady-state error). Bagian Integral (I) mengakumulasi error yang tersisa hingga PV benar-benar menyentuh SP.',
    },
  },
  {
    id: 'm8',
    level: 'Menengah',
    duration: '15 mnt',
    title: 'Komunikasi Industri & Jaringan Plant',
    summary: 'Dasar TCP/IP, Modbus TCP/RTU, PROFINET, EtherNet/IP, OPC UA, dan HART di area process plant.',
    bodyHtml: `
      <p>Di process plant modern, PLC tidak bekerja sendirian. Ia bertukar data terus-menerus dengan <strong>Remote I/O</strong> (modul input/output jarak jauh), <strong>VFD/Inverter</strong> (pengatur kecepatan motor), <strong>Power Meter</strong> (alat ukur listrik), HMI, dan SCADA Server menggunakan protokol komunikasi industri:</p>
      <ul>
        <li><strong>TCP/IP (Ethernet)</strong>: Fondasi utama jaringan plant. Pastikan IP address laptop dan PLC berada di <em>subnet</em> (kelompok jaringan) yang sama saat commissioning/troubleshooting.</li>
        <li><strong>Modbus TCP (Port 502) &amp; RTU (RS-485)</strong>: Protokol terbuka paling populer untuk membaca data power meter, VFD, dan integrasi antar PLC beda merek.</li>
        <li><strong>PROFINET</strong>: Standar real-time utama di ekosistem <strong>Siemens</strong> (memakai <em>Device Name</em> + file <em>GSDML</em> / deskripsi perangkat).</li>
        <li><strong>EtherNet/IP (CIP)</strong>: Sangat dominan pada <strong>Allen-Bradley/Rockwell</strong> &amp; Omron NX di tambang besar (file <em>EDS</em>, port TCP 44818 / UDP 2222).</li>
        <li><strong>OPC UA (Port 4840)</strong>: Standar aman dan terenkripsi untuk mengirim data dari PLC/DCS ke SCADA, Historian (pencatat tren produksi), dan dashboard produksi.</li>
        <li><strong>HART &amp; CC-Link</strong>: HART menumpangkan diagnostik digital di atas loop 4–20 mA; CC-Link umum di ekosistem Mitsubishi.</li>
      </ul>
      <div class="callout">
        <strong>Praktik Langsung:</strong> Buka menu <strong>Komunikasi Industri</strong> di sidebar untuk mencoba <em>Modbus TCP Frame Explorer</em> dan <em>Cek Subnet IP (Laptop ↔ PLC)</em>.
      </div>
    `,
    refs: ['modbus', 'profinet', 'odva', 'opcua'],
    rungs: [
      {
        number: '000',
        comment: 'Deteksi timeout komunikasi (Comm_Fault) agar plant tetap fail-safe',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:7}}', label: 'Comm_Timeout' },
          { type: 'COIL', addr: '{{OUT:5}}', label: 'ALM_CommLost' },
        ],
      },
    ],
    stCode: `// Contoh penanganan status komunikasi Modbus TCP / Fieldbus
IF NOT Comm_Heartbeat_OK THEN
    {{TMR:1}}(IN := TRUE, PT := T#3s);
ELSE
    {{TMR:1}}(IN := FALSE);
END_IF;

// Jika koneksi putus > 3 detik, aktifkan alarm komunikasi
{{OUT:5}} := {{TMR:1}}.Q;`,
    fbdText: `[ VFD / Power Meter ] <--(Modbus TCP :502 / EtherNet/IP / PROFINET)--> [ PLC ]
                                                                           |
                                                                    (OPC UA :4840)
                                                                           v
                                                                 [ SCADA / Historian ]`,
    quiz: {
      question: 'Port TCP standar yang digunakan oleh Modbus TCP dan OPC UA secara berurutan adalah...',
      options: [
        'Port 80 dan Port 443',
        'Port 502 (Modbus TCP) dan Port 4840 (OPC UA)',
        'Port 22 dan Port 21',
      ],
      answer: 1,
      explanation: 'Modbus TCP selalu menggunakan port 502 secara default, sedangkan OPC UA menggunakan port 4840. Mengetahui port ini sangat berguna saat memeriksa firewall jaringan OT.',
    },
  },
];

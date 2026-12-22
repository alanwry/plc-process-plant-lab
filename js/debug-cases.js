/**
 * 7 Studi Kasus Troubleshooting / Debugging PLC Lapangan ("Cari Bug-nya!")
 * Menggunakan token alamat multi-vendor {{IN:n}}, {{OUT:n}}, {{MEM:n}}, {{TMR:n}}, {{W:n}}, dll.
 */

export const DEBUG_CASES = [
  {
    id: 'dbg1',
    title: 'Kasus 1: Double Coil Syndrome (Koil Kembar Saling Menimpa)',
    area: 'Sump Tank Pump PP-201',
    difficulty: 'Basic',
    symptom: 'Operator CCR melapor: "Pompa PP-201 bisa menyala saat tombol MANUAL ditekan, tapi meskipun mode AUTO aktif dan tangki sudah penuh, pompa tetap tidak mau jalan sama sekali!"',
    rungs: [
      {
        number: '000',
        comment: 'Mode Auto memicu koil PP201_Run',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'Auto_Cmd', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'PP201_Run', active: false },
        ],
      },
      {
        number: '001',
        comment: 'Mode Manual menulis lagi ke alamat koil yang sama!',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:1}}', label: 'Man_Cmd', active: false },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'PP201_Run', active: false },
        ],
      },
    ],
    options: [
      'Kartu Digital Output PLC rusak sehingga {{OUT:0}} tidak mengeluarkan 24 VDC.',
      'Terjadi Double Coil Syndrome: Rung 001 bernilai FALSE dan menimpa hasil Rung 000 sebelum dikirim ke output fisik.',
      'Kontak {{IN:0}} seharusnya diubah menjadi NC.',
    ],
    answer: 1,
    explanation: 'PLC mengeksekusi program dari atas ke bawah baru memperbarui output di ujung scan cycle. Rung 000 sempat mengisi {{OUT:0}} = 1, tetapi milidetik berikutnya Rung 001 menimpanya kembali menjadi {{OUT:0}} = 0! Solusi: gabungkan Auto dan Manual memakai cabang paralel (OR) menuju SATU koil {{OUT:0}} saja.',
  },
  {
    id: 'dbg2',
    title: 'Kasus 2: E-Stop Terbalik (Melanggar Prinsip Fail-Safe)',
    area: 'Crusher Feed Conveyor CV-101',
    difficulty: 'Basic',
    symptom: 'Setelah pemasangan panel baru (tombol E-Stop di-wiring standar NC = +24 VDC saat aman), konveyor justru TIDAK mau jalan saat kondisi normal, dan malah berputar saat tombol E-Stop ditekan!',
    rungs: [
      {
        number: '000',
        comment: 'Rung konveyor dengan kontak E-Stop yang terbalik',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'PB_Start', active: true },
          { type: 'NC', addr: '{{IN:2}}', label: 'EStop(NC)', active: false },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Run', active: false },
        ],
      },
    ],
    options: [
      'Kontak {{IN:2}} di program Ladder seharusnya NO | | (Examine If Closed), bukan NC |/|.',
      'Kabel fisik tombol E-Stop seharusnya dicabut agar tetap 0V.',
      'Harus ditambah Timer TOF di belakang koil.',
    ],
    answer: 0,
    explanation: 'Karena E-Stop di-wiring NC di panel, saat kondisi aman terminal PLC menerima +24V (bit {{IN:2}} = 1). Memasang kontak NC di program justru MEMBUKA jalur saat bit = 1! Gunakan kontak NO | | di Ladder agar arus tersambung saat aman dan langsung putus jika E-Stop ditekan atau kabelnya putus.',
  },
  {
    id: 'dbg3',
    title: 'Kasus 3: Latch (SET) Tanpa Pasangan Pembuka Kunci (RST)',
    area: 'Alarm High-High Sump Tank',
    difficulty: 'Basic',
    symptom: 'Tadi pagi level tangki sempat menyentuh 92% sehingga sirine Alarm HH menyala. Sekarang level sudah turun aman ke 45%, operator menekan tombol Alarm Reset berkali-kali, tapi alarm tetap terkunci ON!',
    rungs: [
      {
        number: '000',
        comment: 'Kondisi HH mengunci bit alarm menggunakan SET',
        power: false,
        elements: [
          { type: 'NO', addr: '{{MEM:2}}', label: 'Level>=90%', active: false },
          { type: 'SET', addr: '{{OUT:3}}', label: 'ALM_HH', active: true },
        ],
      },
      {
        number: '001',
        comment: 'Rung tombol Reset salah alamat dan tidak memakai instruksi RST!',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:5}}', label: 'PB_Reset', active: true },
          { type: 'COIL', addr: '{{MEM:9}}', label: 'Reset_Lamp', active: true },
        ],
      },
    ],
    options: [
      'Alamat {{MEM:2}} harus diganti menjadi Timer.',
      'Bit {{OUT:3}} dikunci oleh instruksi SET, tetapi belum ada instruksi RST (Unlatch) beralamat {{OUT:3}} yang dipicu tombol Reset.',
      'PLC harus dimatikan setiap kali alarm berbunyi.',
    ],
    answer: 1,
    explanation: 'Instruksi SET menahan nilai bit tetap 1 meskipun syarat pemicunya sudah kembali 0. Wajib selalu ada pasangan instruksi RST pada alamat {{OUT:3}} (dengan syarat tambahan kondisi bahaya {{MEM:2}} sudah tidak aktif).',
  },
  {
    id: 'dbg4',
    title: 'Kasus 4: Lupa One-Shot (Rising Edge) pada Penjumlahan Truk',
    area: 'Ore Receiving Hopper Counter',
    difficulty: 'Basic',
    symptom: 'Satu dump truck menuang bijih dan melewati sensor proximity selama 0,5 detik saja, tetapi angka jumlah ritase truk di layar HMI langsung melonjak dari 0 menjadi 98 truk!',
    rungs: [
      {
        number: '000',
        comment: 'Kontak NO biasa langsung memicu penjumlahan ADD +1 di setiap scan cycle!',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:4}}', label: 'Prox_Truck', active: true },
          { type: 'ADD', addr: '{{W:10}}', sub: '{{W:10}} + 1', active: true },
        ],
      },
    ],
    options: [
      'Sensor proximity rusak karena mendeteksi bayangan.',
      'Instruksi ADD dijalankan memakai kontak NO biasa tanpa deteksi tepi naik (Rising Edge |P| / One-Shot), sehingga +1 dieksekusi berulang ratusan kali selama 0,5 detik.',
      'Register {{W:10}} harus diganti menjadi koil lampu.',
    ],
    answer: 1,
    explanation: 'Dengan scan time sekitar 5 milidetik, sinyal sensor berdurasi 0,5 detik akan bernilai TRUE selama ~100 siklus scan berturut-turut! Ganti kontak NO dengan kontak Rising Edge |P| (One-Shot / PLS / ONS) atau gunakan blok Counter CTU yang sudah memiliki deteksi tepi bawaan.',
  },
  {
    id: 'dbg5',
    title: 'Kasus 5: Urutan Shutdown Konveyor Seri Terbalik',
    area: 'Transfer Chute CV-101 (Hulu) → CV-102 (Hilir)',
    difficulty: 'Menengah',
    symptom: 'Setiap kali operator menekan Stop untuk akhir shift, corong transfer (chute) menuju CV-102 selalu tertimbun tumpahan bijih basah hingga macet!',
    rungs: [
      {
        number: '000',
        comment: 'CV-102 (Hilir) langsung mati detik itu juga saat Stop ditekan',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:1}}', label: 'Run_Enable', active: false },
          { type: 'COIL', addr: '{{OUT:1}}', label: 'CV102_Hilir', active: false },
        ],
      },
      {
        number: '001',
        comment: 'CV-101 (Hulu) malah diberi tunda mati (TOF) 15 detik!',
        power: true,
        elements: [
          { type: 'TOF', addr: '{{TMR:0}}', sub: 'PT={{TP:15}}', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Hulu', active: true },
        ],
      },
    ],
    options: [
      'Urutan shutdown terbalik: CV-101 (hulu) wajib berhenti duluan, sedangkan CV-102 (hilir) yang seharusnya diberi jeda tunda mati (purge delay) untuk mengosongkan sisa bijih.',
      'Timer TOF pada CV-101 harus diperpanjang menjadi 2 menit.',
      'Kedua konveyor harus dilepas pengamannya.',
    ],
    answer: 0,
    explanation: 'Aturan baku material handling: START dari Hilir ke Hulu, dan STOP dari Hulu ke Hilir! Hentikan pengumpan CV-101 terlebih dahulu, dan biarkan CV-102 berputar beberapa detik (purge) agar belt dan chute bersih dari sisa bijih.',
  },
  {
    id: 'dbg6',
    title: 'Kasus 6: Kabel Sensor 4–20 mA Putus Tanpa Proteksi NAMUR',
    area: 'PID Level Control Sump TK-201',
    difficulty: 'Menengah',
    symptom: 'Kabel transmitter level LT-201 putus tergesek vibrasi pipa sehingga arus jatuh ke 0,0 mA. Bukannya memunculkan alarm sensor rusak, PID tetap jalan di mode AUTO dan mengira tangki kosong 0% hingga akhirnya tangki meluap penuh!',
    rungs: [
      {
        number: '000',
        comment: 'Mode Auto PID aktif terus tanpa memeriksa kesehatan sinyal analog',
        power: true,
        elements: [
          { type: 'NO', addr: '{{MEM:0}}', label: 'Auto_Mode', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'PID_Enable', active: true },
        ],
      },
    ],
    options: [
      'Program belum memeriksa batas kerusakan sinyal analog (< 3.6 mA sesuai NAMUR NE43) untuk membatalkan mode AUTO PID dan membunyikan alarm Sensor Fault.',
      'Sinyal 0 mA memang standar untuk level 100%.',
      'Nilai Kp pada PID terlalu kecil.',
    ],
    answer: 0,
    explanation: 'Keunggulan utama sinyal 4–20 mA adalah Live Zero di 4 mA. Jika arus < 3.6 mA, PLC wajib menyalakan bit Bad PV / Wire Break, mematikan mode AUTO PID, dan menempatkan sistem ke kondisi aman.',
  },
  {
    id: 'dbg7',
    title: 'Kasus 7: Alarm "Fail-to-Start" Sehabis Maintenance Pompa',
    area: 'MCC & Local Control Station (LCS) PP-202',
    difficulty: 'Menengah',
    symptom: 'Tim mekanik baru selesai servis pompa PP-202 dan sudah melepas LOTO. Saat operator CCR klik Start di komputer SCADA, output PLC menyala 3 detik lalu langsung mati disertai alarm "PP-202 Fail to Start"!',
    rungs: [
      {
        number: '000',
        comment: 'Output perintah jalan {{OUT:1}} sudah aktif, tapi Run Feedback {{IN:4}} tetap 0 sampai 3 detik!',
        power: true,
        elements: [
          { type: 'NO', addr: '{{OUT:1}}', label: 'PP202_Cmd', active: true },
          { type: 'NC', addr: '{{IN:4}}', label: 'PP202_RunFB', active: true },
          { type: 'TON', addr: '{{TMR:0}}', sub: '3.0s = TRIP!', active: true },
        ],
      },
    ],
    options: [
      'Program PLC tiba-tiba terhapus sendiri.',
      'Kontaktor di MCC tidak menarik (Run Feedback {{IN:4}} tetap 0) — penyebab paling sering di lapangan adalah sakelar panel lokal (LCS) di dekat pompa lupa dikembalikan dari posisi LOCAL/OFF ke posisi REMOTE!',
      'Sensor level tangki harus diganti baru.',
    ],
    answer: 1,
    explanation: 'Kasus ini terjadi hampir setiap minggu di pabrik nyata! Saat PLC mengirim Run_Cmd tetapi dalam 3 detik sinyal Run_Feedback dari kontak bantu kontaktor MCC tidak masuk, logika watchdog memicu Fail-to-Start. Cek posisi selector switch Local/Remote di LCS lapangan dan status breaker kontrol di bucket MCC.',
  },
];

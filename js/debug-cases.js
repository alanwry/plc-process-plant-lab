/**
 * 5 Studi Kasus Troubleshooting / Debugging PLC Lapangan ("Cari Bug-nya!")
 * Menggunakan token alamat multi-vendor {{IN:n}}, {{OUT:n}}, {{MEM:n}}, dll.
 */

export const DEBUG_CASES = [
  {
    id: 'dbg1',
    title: 'Kasus 1: Double Coil Syndrome',
    area: 'Sump Tank Pump PP-201',
    difficulty: 'Basic',
    symptom: 'Operator melapor: "Pompa PP-201 bisa menyala saat mode MANUAL ditekan, tapi meskipun mode AUTO aktif dan tangki penuh, pompa tetap tidak mau jalan!"',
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
      'PLC rusak sehingga output {{OUT:0}} tidak mau mengirim 24 VDC.',
      'Terjadi Double Coil Syndrome: Rung 001 menimpa hasil Rung 000 di akhir scan cycle.',
      'Kontak {{IN:0}} seharusnya diubah menjadi NC.',
    ],
    answer: 1,
    explanation: 'PLC mengeksekusi program dari atas ke bawah. Rung 000 memang menyalakan {{OUT:0}} = TRUE, tetapi sesaat kemudian Rung 001 bernilai FALSE dan langsung menimpa {{OUT:0}} = FALSE sebelum sinyal dikirim ke modul output! Solusinya: gabungkan kedua cabang menjadi satu rung paralel (OR) dengan SATU koil output saja.',
  },
  {
    id: 'dbg2',
    title: 'Kasus 2: E-Stop Terbalik (Tidak Fail-Safe)',
    area: 'Crusher Feed Conveyor CV-101',
    difficulty: 'Basic',
    symptom: 'Saat teknisi mengganti tombol E-Stop (wiring standar NC = 24 VDC saat normal), konveyor justru TIDAK mau jalan saat kondisi aman, dan malah menyala saat tombol E-Stop ditekan!',
    rungs: [
      {
        number: '000',
        comment: 'Rung konveyor dengan logika E-Stop yang keliru',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:0}}', label: 'PB_Start', active: true },
          { type: 'NC', addr: '{{IN:2}}', label: 'EStop(NC)', active: false },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Run', active: false },
        ],
      },
    ],
    options: [
      'Kontak {{IN:2}} di program seharusnya NO (Examine If Closed), bukan NC.',
      'Kabel tombol E-Stop harus dibiarkan putus saat normal.',
      'Harus ditambah Timer TOF di belakang koil.',
    ],
    answer: 0,
    explanation: 'Karena E-Stop di-wiring NC di panel, saat kondisi aman PLC membaca sinyal 1 (TRUE). Jika di program dipakai kontak NC, ia justru MEMBUKA jalur arus ketika aman, dan menutup ketika ditekan (bahaya!). Ubah kontak {{IN:2}} menjadi NO agar mengikuti prinsip fail-safe.',
  },
  {
    id: 'dbg3',
    title: 'Kasus 3: Latch Tanpa Kondisi Reset',
    area: 'Alarm High-High Sump Tank',
    difficulty: 'Basic',
    symptom: 'Setelah level tangki sempat menyentuh 92%, alarm HH menyala. Kini level sudah turun normal ke 45%, operator menekan tombol Alarm Reset berkali-kali, tapi sirine & lampu alarm tetap terkunci ON!',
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
        comment: 'Rung reset lupa memakai instruksi RST!',
        power: true,
        elements: [
          { type: 'NO', addr: '{{IN:5}}', label: 'PB_Reset', active: true },
          { type: 'COIL', addr: '{{MEM:9}}', label: 'Reset_Lamp', active: true },
        ],
      },
    ],
    options: [
      'Alamat {{MEM:2}} harus diganti menjadi Timer.',
      'Bit {{OUT:3}} dikunci oleh instruksi SET tetapi tidak ada instruksi RST (Unlatch) yang dipicu oleh {{IN:5}}.',
      'Tombol Reset seharusnya dipakai di cabang paralel dengan {{MEM:2}}.',
    ],
    answer: 1,
    explanation: 'Instruksi SET mempertahankan nilai 1 bahkan ketika input pemicunya sudah kembali 0. Harus selalu ada pasangan instruksi RST pada alamat {{OUT:3}} yang dipicu oleh tombol Reset (serta pastikan kondisi bahaya {{MEM:2}} sudah tidak aktif).',
  },
  {
    id: 'dbg4',
    title: 'Kasus 4: Konveyor Mati dengan Urutan Terbalik',
    area: 'Transfer Chute CV-101 → CV-102',
    difficulty: 'Menengah',
    symptom: 'Setiap kali supervisor menekan tombol Stop saat shutdown shift, transfer chute menuju CV-102 selalu penuh sesak dengan tumpahan bijih basah (chute spill)!',
    rungs: [
      {
        number: '000',
        comment: 'CV-102 (Hilir) langsung berhenti saat Stop ditekan',
        power: false,
        elements: [
          { type: 'NO', addr: '{{IN:1}}', label: 'Run_Enable', active: false },
          { type: 'COIL', addr: '{{OUT:1}}', label: 'CV102_Run', active: false },
        ],
      },
      {
        number: '001',
        comment: 'CV-101 (Hulu) masih berjalan selama 15 detik setelah Stop!',
        power: true,
        elements: [
          { type: 'TOF', addr: '{{TMR:0}}', sub: 'PT={{TP:15}}', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'CV101_Run', active: true },
        ],
      },
    ],
    options: [
      'Urutan shutdown terbalik: CV-101 (hulu) harus mati dulu, lalu CV-102 (hilir) diberi delay purge sebelum mati.',
      'Timer TOF pada CV-101 harus diperpanjang menjadi 60 detik.',
      'Kedua konveyor harus dihubungkan tanpa tombol Stop.',
    ],
    answer: 0,
    explanation: 'Saat shutdown, material di atas CV-102 harus dikosongkan dulu. Karena itu, matikan CV-101 (hulu) seketika, dan pasang Timer Off-Delay (TOF) pada CV-102 (hilir) agar sempat membuang sisa bijih sebelum berhenti.',
  },
  {
    id: 'dbg5',
    title: 'Kasus 5: Sensor 4–20 mA Putus Tapi Pompa Jalan Terus',
    area: 'PID Level Control TK-201',
    difficulty: 'Menengah',
    symptom: 'Kabel sensor level ultrasonik TK-201 putus digigit tikus. Nilai arus turun ke 0 mA. Bukannya alarm aktif dan pompa berhenti aman, kontroler PID justru mengira level = 0% lalu menutup valve/memicu aksi ekstrem tanpa alarm!',
    rungs: [
      {
        number: '000',
        comment: 'Scaling langsung dipakai tanpa validasi sinyal wire break',
        power: true,
        elements: [
          { type: 'NO', addr: '{{MEM:0}}', label: 'Auto_Mode', active: true },
          { type: 'COIL', addr: '{{OUT:0}}', label: 'PID_Enable', active: true },
        ],
      },
    ],
    options: [
      'Program tidak memiliki logika deteksi sinyal rusak (< 3.6 mA / under-range) untuk mematikan Auto Mode PID dan membunyikan alarm.',
      'Sinyal 0 mA adalah tanda tangki sedang penuh 100%.',
      'Harus mengganti sensor 4–20 mA dengan tombol push button.',
    ],
    answer: 0,
    explanation: 'Sesuai standar industri NAMUR NE43, arus di bawah 3.6 mA (atau di atas 21 mA) menandakan kesalahan sensor/kabel putus. Program PLC wajib memeriksa batas ini terlebih dahulu untuk menonaktifkan mode AUTO PID, memicu alarm Bad PV, dan menempatkan pompa/valve ke posisi aman (safe state).',
  },
];

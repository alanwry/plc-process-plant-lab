/**
 * Sumber Referensi Teknis Resmi & Glosarium Lengkap Istilah Lapangan ↔ Bahasa Awam
 * Seluruh tautan mengarah ke dokumentasi resmi vendor/organisasi standar industri.
 */

export const OFFICIAL_REFERENCES = [
  {
    id: 'iec61131',
    title: 'IEC 61131-3 — Standar Bahasa Pemrograman PLC',
    org: 'PLCopen',
    category: 'Standar Umum',
    desc: 'Standar internasional untuk 5 bahasa pemrograman PLC (LD, FBD, ST, IL, SFC), tipe data, timer/counter, dan blok fungsi.',
    url: 'https://plcopen.org/iec-61131-1',
  },
  {
    id: 'siemens',
    title: 'SIMATIC S7-1200 / S7-1500 & TIA Portal Documentation',
    org: 'Siemens',
    category: 'Vendor PLC',
    desc: 'Panduan resmi addressing I/Q/M/DB, kartu analog 0–27648, instruksi IEC Timer/Counter, dan konfigurasi PROFINET.',
    url: 'https://support.industry.siemens.com/',
  },
  {
    id: 'mitsubishi',
    title: 'MELSEC FX5U / iQ-R & GX Works3 Manuals',
    org: 'Mitsubishi Electric',
    category: 'Vendor PLC',
    desc: 'Referensi resmi addressing oktal X/Y, relay internal M, register data D, timer T, dan jaringan CC-Link.',
    url: 'https://www.mitsubishielectric.com/fa/products/cnt/plc/',
  },
  {
    id: 'omron',
    title: 'SYSMAC CP/CJ/NX & CX-Programmer / Sysmac Studio',
    org: 'OMRON Industrial Automation',
    category: 'Vendor PLC',
    desc: 'Dokumentasi area memori CIO (0.xx / 100.xx), Work Area (W), Data Memory (D), serta EtherNet/IP dan FINS.',
    url: 'https://www.ia.omron.com/products/category/automation-systems/programmable-controllers/',
  },
  {
    id: 'schneider',
    title: 'Modicon M221 / M241 / M580 & EcoStruxure',
    org: 'Schneider Electric',
    category: 'Vendor PLC',
    desc: 'Panduan pengalamatan IEC %I, %Q, %M, %MW, konfigurasi analog 0–10000, dan integrasi Modbus TCP.',
    url: 'https://www.se.com/ww/en/work/products/industrial-automation-control/',
  },
  {
    id: 'rockwell',
    title: 'ControlLogix / CompactLogix & Studio 5000 Docs',
    org: 'Rockwell Automation (Allen-Bradley)',
    category: 'Vendor PLC',
    desc: 'Standar Tag-Based Addressing, konfigurasi modul I/O lokal/remote, EtherNet/IP (CIP), dan blok PID/AOI.',
    url: 'https://literature.rockwellautomation.com/',
  },
  {
    id: 'abb',
    title: 'ABB AC500 (Automation Builder) & System 800xA (AC 800M)',
    org: 'ABB Process Automation',
    category: 'Vendor PLC',
    desc: 'Dokumentasi resmi PLC ABB AC500 berbasis CODESYS (%IX/%QX/%MW), modul S500/S800 I/O, serta DCS System 800xA dan Control Builder M.',
    url: 'https://new.abb.com/plc/programmable-logic-controllers-plcs',
  },
  {
    id: 'yokogawa',
    title: 'Yokogawa FA-M3, STARDOM & CENTUM VP DCS Manuals',
    org: 'Yokogawa Electric Corporation',
    category: 'Vendor PLC',
    desc: 'Panduan resmi PLC FA-M3 (WideField3, X/Y/I/D), DCS CENTUM VP (Vnet/IP, N-IO, PID/SEBOL), dan SIS ProSafe-RS.',
    url: 'https://www.yokogawa.com/solutions/products-and-services/control/',
  },
  {
    id: 'modbus',
    title: 'Modbus Application Protocol & TCP Specification',
    org: 'Modbus Organization',
    category: 'Komunikasi',
    desc: 'Spesifikasi resmi protokol terbuka Modbus RTU & TCP (port 502), struktur MBAP Header, Function Code, dan area register.',
    url: 'https://modbus.org/specs.php',
  },
  {
    id: 'profinet',
    title: 'PROFINET System Description & Technical Docs',
    org: 'PROFIBUS & PROFINET International (PI)',
    category: 'Komunikasi',
    desc: 'Penjelasan arsitektur IO-Controller, IO-Device, penamaan perangkat, dan file GSDML pada jaringan industri.',
    url: 'https://www.profinet.com/',
  },
  {
    id: 'odva',
    title: 'EtherNet/IP (CIP) Network Specification',
    org: 'ODVA',
    category: 'Komunikasi',
    desc: 'Referensi resmi komunikasi Implicit/Explicit, file EDS, dan topologi DLR (Device Level Ring).',
    url: 'https://www.odva.org/technology-standards/key-technologies/ethernet-ip/',
  },
  {
    id: 'opcua',
    title: 'OPC UA (IEC 62541) Overview & Specification',
    org: 'OPC Foundation',
    category: 'Komunikasi',
    desc: 'Standar integrasi data aman antara PLC/DCS dengan SCADA, Historian, dan sistem MES (port 4840).',
    url: 'https://opcfoundation.org/about/opc-technologies/opc-ua/',
  },
  {
    id: 'namur',
    title: 'NAMUR NE43 — Standar Diagnostik Sinyal 4–20 mA',
    org: 'NAMUR / Emerson Fieldbus Guide',
    category: 'Instrumentasi',
    desc: 'Acuan batas arus standar industri: < 3.6 mA (under-range/wire break), 3.8–20.5 mA (normal), dan > 21.0 mA (over-range).',
    url: 'https://www.namur.net/en/',
  },
];

export const GLOSSARY_TERMS = [
  // Panel & Listrik
  { category: 'Panel & Listrik', term: 'Dry Contact (Volt-Free)', plain: 'Kontak kering / sakelar bebas tegangan', desc: 'Kontak relay atau sakelar murni yang tidak membawa sumber listrik sendiri; tegangan 24 VDC berasal dari panel PLC penerima.' },
  { category: 'Panel & Listrik', term: 'Wet Contact', plain: 'Kontak basah / kabel sudah bertegangan', desc: 'Sinyal kabel yang datang ke panel dengan membawa tegangan listrik langsung dari panel pengirim.' },
  { category: 'Panel & Listrik', term: 'PNP (Sourcing)', plain: 'Sensor pengirim sinyal positif (+24V)', desc: 'Saat mendeteksi objek, kabel output sensor mengeluarkan +24 VDC ke input PLC (terminal COM kartu DI dihubungkan ke 0V).' },
  { category: 'Panel & Listrik', term: 'NPN (Sinking)', plain: 'Sensor penarik sinyal ke negatif (0V)', desc: 'Saat aktif, kabel output sensor menyambungkan input PLC ke 0V/GND (terminal COM kartu DI dihubungkan ke +24V).' },
  { category: 'Panel & Listrik', term: 'Interposing Relay', plain: 'Relay perantara pelindung kartu PLC', desc: 'Relay kecil di dalam panel untuk mengisolasi output PLC (arus kecil 24 VDC) sebelum menggerakkan kontaktor besar atau beban 220 VAC.' },
  { category: 'Panel & Listrik', term: 'MCC (Motor Control Center)', plain: 'Ruang panel daya motor listrik pabrik', desc: 'Ruangan khusus berisi deretan lemari breaker, kontaktor, overload relay, dan VFD penggerak seluruh motor pabrik.' },
  { category: 'Panel & Listrik', term: 'VFD / VSD (Inverter)', plain: 'Pengatur kecepatan putaran motor', desc: 'Variable Frequency Drive: perangkat daya pengubah frekuensi listrik (0–50/60 Hz) agar kecepatan pompa atau konveyor bisa diatur halus.' },
  { category: 'Panel & Listrik', term: 'Live Zero (4–20 mA)', plain: 'Titik nol aktif di 4 mA (bukan 0 mA)', desc: 'Desain sinyal instrumen di mana kondisi 0% tetap berarus 4 mA, sehingga arus 0 mA langsung dikenali sebagai kabel putus.' },

  // Logika PLC
  { category: 'Logika PLC', term: 'Scan Cycle (Scan Time)', plain: 'Satu putaran baca–pikir–tulis CPU', desc: 'Urutan kerja berulang PLC setiap beberapa milidetik: baca input → evaluasi program kiri-ke-kanan atas-ke-bawah → update output.' },
  { category: 'Logika PLC', term: 'Normally Open (NO / XIC)', plain: 'Kontak lanjut jika bit bernilai 1', desc: 'Simbol | | di Ladder: meneruskan aliran daya ketika bit memorinya bernilai 1 (TRUE).' },
  { category: 'Logika PLC', term: 'Normally Closed (NC / XIO)', plain: 'Kontak lanjut jika bit bernilai 0', desc: 'Simbol |/| di Ladder: meneruskan aliran daya saat bit memorinya 0, dan memutus aliran saat bit berubah jadi 1.' },
  { category: 'Logika PLC', term: 'Momentary Pushbutton', plain: 'Tombol tekan balik pegas', desc: 'Tombol panel yang hanya aktif selama ditekan jari dan kembali ke posisi awal begitu dilepas.' },
  { category: 'Logika PLC', term: 'Seal-In (Self-Holding)', plain: 'Pengunci otomatis dengan kontak output', desc: 'Cabang paralel kontak NO milik output motor di bawah tombol Start agar motor tetap jalan setelah tombol Start dilepas.' },
  { category: 'Logika PLC', term: 'Latching (SET / RST)', plain: 'Rangkaian pengunci & pembuka kunci', desc: 'SET mengunci bit tetap ON walaupun pemicunya hilang; RST mengembalikannya ke OFF saat kondisi reset terpenuhi.' },
  { category: 'Logika PLC', term: 'Rising Edge |P| (One-Shot / ONS)', plain: 'Pulsa 1 siklus saat transisi 0 → 1', desc: 'Hanya aktif selama 1 kali putaran scan tepat saat sinyal berubah dari OFF ke ON; wajib untuk penjumlahan dan pemicu tunggal.' },
  { category: 'Logika PLC', term: 'Retentive Memory', plain: 'Memori tahan mati listrik', desc: 'Register/bit yang tetap menyimpan nilai terakhirnya walaupun listrik PLC dimatikan.' },
  { category: 'Logika PLC', term: 'Integer Overflow', plain: 'Angka meluap melebihi batas tipe data', desc: 'Bug ketika nilai variabel INT 16-bit melewati +32.767 lalu berubah mendadak menjadi negatif -32.768. Cegah dengan tipe DINT/REAL.' },
  { category: 'Logika PLC', term: 'Double Coil Syndrome', plain: 'Alamat koil biasa ditulis dua kali', desc: 'Kesalahan menaruh dua koil ( ) beralamat sama di rung berbeda; rung paling bawah selalu menimpa hasil rung di atasnya.' },

  // Kontrol Proses
  { category: 'Kontrol Proses', term: 'Permissive', plain: 'Syarat izin sebelum mesin boleh start', desc: 'Daftar syarat aman yang harus hijau sebelum peralatan diizinkan menyala (mis. oli pelumas siap & valve buka).' },
  { category: 'Kontrol Proses', term: 'Interlock / Trip', plain: 'Pengaman pemutus otomatis saat bahaya', desc: 'Kondisi proteksi yang langsung mematikan mesin seketika saat terjadi gangguan (E-Stop, Overload, Chute Plug, Level LL).' },
  { category: 'Kontrol Proses', term: 'Fail-Safe', plain: 'Gagal dalam keadaan paling aman', desc: 'Prinsip desain agar bila kabel putus atau sumber listrik hilang, peralatan otomatis berhenti ke posisi aman.' },
  { category: 'Kontrol Proses', term: 'Dry-Run Protection', plain: 'Proteksi pompa berputar tanpa cairan', desc: 'Interlock Level Low-Low (LL) yang mematikan pompa slurry sebelum tangki habis kering agar seal & impeller tidak hancur.' },
  { category: 'Kontrol Proses', term: 'Wire Break (NAMUR NE43)', plain: 'Deteksi kabel sensor analog putus', desc: 'Kondisi arus sensor jatuh di bawah 3.6 mA yang menandakan putus kabel atau kegagalan transmitter.' },
  { category: 'Kontrol Proses', term: 'Hysteresis / Deadband', plain: 'Jarak jeda batas nyala dan batas mati', desc: 'Selisih ambang ON dan OFF (mis. alarm ON di 90%, baru OFF di 80%) untuk mencegah kontak berkedip liar (chattering).' },
  { category: 'Kontrol Proses', term: 'Chattering', plain: 'Kontak/alarm berkedip ON-OFF cepat', desc: 'Gejala relay menyala-mati beruntun akibat gelombang sinyal analog di sekitar titik batas tanpa hysteresis.' },
  { category: 'Kontrol Proses', term: 'PV, SP & CV (PID)', plain: 'Nilai Aktual, Target & Bukaan Output', desc: 'Process Variable (bacaan sensor), Setpoint (target operator), dan Control Variable (perintah 0–100% ke valve/VFD).' },
  { category: 'Kontrol Proses', term: 'Overshoot & Steady-State Error', plain: 'Kelewat target & Selisih akhir menetap', desc: 'Overshoot = respon melampaui target; Steady-State Error = sisa selisih yang tidak hilang jika parameter Integral (Ki) bernilai 0.' },
  { category: 'Kontrol Proses', term: 'Bumpless Transfer', plain: 'Pindah Manual ↔ Auto tanpa hentakan', desc: 'Menyelaraskan nilai internal PID dengan posisi valve manual saat ini agar valve tidak melonjak kaget ketika di-AUTO-kan.' },
  { category: 'Kontrol Proses', term: 'Purge Delay', plain: 'Waktu pengosongan sisa bijih di belt', desc: 'Jeda waktu membiarkan konveyor hilir tetap jalan sebentar setelah konveyor hulu berhenti agar tidak ada sisa material tertinggal.' },
  { category: 'Kontrol Proses', term: 'Totalizer', plain: 'Penghitung akumulasi total volume/tonase', desc: 'Penjumlahan laju aliran tiap detik untuk mencatat total produksi harian atau per shift.' },

  // Operasi Lapangan
  { category: 'Operasi Lapangan', term: 'CCR vs LCS', plain: 'Ruang Kontrol Pusat vs Panel Tombol Lokal', desc: 'CCR (Central Control Room) = ruang operator layar SCADA; LCS (Local Control Station) = kotak tombol Start/Stop & selector di samping motor.' },
  { category: 'Operasi Lapangan', term: 'Run Feedback & Fail-to-Start', plain: 'Konfirmasi jalan & Alarm gagal start', desc: 'Jika PLC memberi perintah Run tetapi kontak bantu kontaktor MCC tidak memberi kabar balik dalam ~3 detik, muncul alarm Fail-to-Start.' },
  { category: 'Operasi Lapangan', term: 'Duty / Standby (Lead / Lag)', plain: 'Pompa Utama / Pompa Cadangan Siaga', desc: 'Konfigurasi dua pompa di mana pompa Standby langsung menyala otomatis mengambil alih tugas saat pompa Duty mengalami trip.' },
  { category: 'Operasi Lapangan', term: 'Force I/O', plain: 'Kunci paksa nilai input/output di CPU', desc: 'Fitur debugging darurat untuk memaksa bit bernilai 1 atau 0. Wajib dicatat di buku log shift dan dicabut setelah perbaikan selesai.' },
  { category: 'Operasi Lapangan', term: 'Loop Check (FAT / SAT)', plain: 'Uji kesesuaian kabel ujung-ke-ujung', desc: 'Pengujian satu per satu titik sensor lapangan sampai tampil benar di layar SCADA sebelum pabrik dijalankan (commissioning).' },
  { category: 'Operasi Lapangan', term: 'Heartbeat / Comm Watchdog', plain: 'Pulsa pengawas kesehatan jaringan', desc: 'Angka/bit yang terus berdenyut antar PLC dan perangkat jaringan untuk mendeteksi seketika jika kabel Ethernet/Modbus terputus.' },
  { category: 'Operasi Lapangan', term: 'LOTO (Lockout–Tagout)', plain: 'Gembok & label isolasi sumber energi', desc: 'SOP keselamatan mutlak menggembok breaker daya fisik di MCC sebelum personel menyentuh mesin—tidak boleh hanya mengandalkan stop dari PLC.' },
  { category: 'Operasi Lapangan', term: 'PLC vs DCS', plain: 'Kontroler mesin cepat vs Sistem kontrol pabrik terpadu', desc: 'PLC (mis. Allen-Bradley ControlLogix, ABB AC500, Yokogawa FA-M3) unggul untuk logika cepat/interlock mesin; DCS (mis. ABB System 800xA, Yokogawa CENTUM VP) menyatukan ribuan loop analog/PID, alarm, dan faceplate HMI dalam satu database terpusat.' },
  { category: 'Operasi Lapangan', term: 'SIS (Safety Instrumented System)', plain: 'Sistem pengaman darurat independen (SIL)', desc: 'Kontroler keselamatan khusus terpisah dari PLC/DCS produksi (seperti Yokogawa ProSafe-RS, ABB AC 800M HI, atau AB GuardLogix) untuk mematikan proses berbahaya secara pasti (Emergency Shutdown / ESD).' },
  { category: 'Operasi Lapangan', term: 'AOI / Control Module / Function Block', plain: 'Cetakan blok logika siap pakai berulang', desc: 'Di Allen-Bradley disebut AOI (Add-On Instruction), di ABB 800xA disebut Control Module, di Yokogawa CENTUM disebut Function Block — dipakai agar 100 motor/valve memiliki standar logika & faceplate HMI yang seragam.' },
  { category: 'Operasi Lapangan', term: 'ABB System 800xA & S800 I/O', plain: 'Platform DCS & Remote I/O andalan ABB', desc: 'DCS ABB berbasis controller AC 800M yang diprogram dengan Control Builder M dan terhubung ke kartu S800 I/O lewat PROFIBUS/PROFINET.' },
  { category: 'Operasi Lapangan', term: 'Yokogawa CENTUM VP & Vnet/IP', plain: 'Platform DCS & jaringan kontrol real-time Yokogawa', desc: 'DCS Yokogawa yang sangat andal di process plant/smelter dengan jaringan kontrol deterministik Vnet/IP (1 Gbps redundan) dan modul pintar N-IO.' },
];

export function getReferencesByIds(ids = []) {
  return ids
    .map((id) => OFFICIAL_REFERENCES.find((r) => r.id === id))
    .filter(Boolean);
}

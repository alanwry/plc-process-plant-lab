/**
 * Sumber Referensi Teknis Resmi & Glosarium Istilah Industri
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
  { term: 'Latching / SET-RST', plain: 'Rangkaian pengunci', desc: 'Menahan sinyal output tetap ON walaupun tombol pemicu sudah dilepas, sampai ada perintah reset (RST) untuk mematikannya.' },
  { term: 'Seal-In (Self-Holding)', plain: 'Pengunci otomatis dengan kontak output', desc: 'Teknik paralel kontak NO milik output itu sendiri dengan tombol Start agar motor tetap menyala saat tombol Start dilepas.' },
  { term: 'Momentary Switch', plain: 'Tombol tekan balik otomatis', desc: 'Tombol yang hanya aktif selama ditekan jari dan langsung kembali ke posisi semula saat dilepas.' },
  { term: 'Normally Open (NO)', plain: 'Kontak normal terbuka', desc: 'Dalam kondisi tidak aktif, aliran arus terputus. Arus mengalir saat kondisinya bernilai TRUE (1).' },
  { term: 'Normally Closed (NC)', plain: 'Kontak normal tertutup', desc: 'Dalam kondisi tidak aktif, aliran arus tersambung. Arus terputus saat kondisinya bernilai TRUE (1).' },
  { term: 'Permissive', plain: 'Syarat izin sebelum start', desc: 'Kondisi yang wajib terpenuhi sebelum mesin boleh dinyalakan (mis. katup pembuangan sudah terbuka).' },
  { term: 'Interlock', plain: 'Pengaman otomatis (mematikan saat bahaya)', desc: 'Syarat keselamatan yang langsung menghentikan mesin jika terjadi kondisi tidak aman saat start maupun sedang jalan.' },
  { term: 'Fail-Safe', plain: 'Gagal dalam kondisi aman', desc: 'Prinsip desain agar bila kabel putus atau daya hilang, sistem otomatis berhenti ke kondisi paling aman (contoh: E-Stop di-wiring NC).' },
  { term: 'Dry-Run', plain: 'Pompa berputar tanpa cairan', desc: 'Kondisi berbahaya saat pompa slurry menyala padahal tangki kosong sehingga merusak seal dan impeller.' },
  { term: 'Wire Break', plain: 'Kabel sensor putus', desc: 'Terputusnya jalur kabel sinyal sensor 4–20 mA yang menyebabkan arus terbaca 0 mA (< 3.6 mA).' },
  { term: 'Hysteresis / Deadband', plain: 'Jeda batas atas–bawah', desc: 'Selisih antara titik ON dan OFF (mis. alarm ON di 90%, OFF di 80%) supaya output tidak berkedip cepat.' },
  { term: 'Chattering', plain: 'Kedip ON-OFF berulang cepat', desc: 'Masalah relay/alarm menyala dan mati terus-menerus karena tidak ada hysteresis pada sinyal ber-noise.' },
  { term: 'Overshoot', plain: 'Melewati target', desc: 'Respon kontrol yang sempat naik terlalu tinggi melampaui Setpoint sebelum akhirnya turun dan stabil.' },
  { term: 'Steady-State Error', plain: 'Selisih menetap dari target', desc: 'Sisa perbedaan antara nilai aktual (PV) dan target (SP) ketika sistem sudah stabil (umum terjadi bila Ki = 0).' },
  { term: 'Purge Delay', plain: 'Jeda pengosongan material', desc: 'Waktu tunggu saat shutdown konveyor agar sisa bijih di konveyor hilir habis sebelum konveyor tersebut dimatikan.' },
  { term: 'Double Coil Syndrome', plain: 'Alamat output ditulis dua kali', desc: 'Bug umum pemula saat 1 alamat output dipakai di dua rung berbeda; rung bawah akan selalu menimpa hasil rung atas.' },
  { term: 'Scan Cycle', plain: 'Siklus pembacaan PLC', desc: 'Urutan kerja berulang PLC: baca semua input → eksekusi program dari atas ke bawah → perbarui semua output.' },
  { term: 'Totalizer', plain: 'Penghitung akumulasi total', desc: 'Variabel yang terus menjumlahkan laju aliran (mis. m³/jam) dari waktu ke waktu untuk mendapat total volume produksi.' },
];

export function getReferencesByIds(ids = []) {
  return ids
    .map((id) => OFFICIAL_REFERENCES.find((r) => r.id === id))
    .filter(Boolean);
}

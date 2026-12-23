/**
 * Lab Komunikasi Industri Lengkap
 * Mencakup: Modbus (RTU & TCP), TCP/IP, Industrial Ethernet (EtherNet/IP),
 * PROFINET, PROFIBUS (DP/PA), OPC UA, dan HART.
 * Dilengkapi: Visualisasi Topologi Jaringan Interaktif (SVG + simulasi kabel putus),
 * Modbus TCP & RTU (CRC-16) Frame Explorer, dan Checker Subnet IP Laptop <-> PLC.
 */

import { getVendor } from './plc-vendors.js';

const PROTOCOLS = [
  {
    id: 'modbus',
    short: 'Modbus',
    name: 'Modbus (RTU RS-485 & TCP/IP)',
    layer: 'Application Layer (Layer 7) · Terbuka / Universal',
    media: 'RS-485 Twisted Pair (RTU) · Ethernet Cat6 (TCP)',
    speed: 'RTU: 9.6–115.2 kbps · TCP: 100 Mbps – 1 Gbps',
    topology: 'Bus / Daisy-Chain (RTU) · Star / Ring (TCP)',
    port: 'TCP Port 502 (TCP) · Serial RS-485 (RTU)',
    arch: 'Master–Slave (RTU) / Client–Server (TCP)',
    vendors: ['schneider', 'mitsubishi', 'omron', 'siemens', 'allen_bradley', 'abb', 'yokogawa'],
    usage: 'Protokol lintas-merek paling populer di process plant untuk membaca Power Meter, VFD/Inverter, Soft Starter, Temperature Controller, dan integrasi antar PLC beda merek.',
    basics: [
      '4 area memori klasik: <strong>0x Coils</strong> (DO, Read/Write), <strong>1x Discrete Inputs</strong> (DI, Read-Only), <strong>3x Input Registers</strong> (AI 16-bit, Read-Only), dan <strong>4x Holding Registers</strong> (16-bit, Read/Write).',
      'Function Code wajib hafal: <code>FC01</code> baca Coil, <code>FC02</code> baca DI, <code>FC03</code> baca Holding Reg, <code>FC04</code> baca Input Reg, <code>FC06</code> tulis 1 Reg, <code>FC16</code> tulis banyak Reg.',
      '<strong>Modbus RTU</strong> berjalan di kabel 2-urat RS-485 (<code>D+/A</code> dan <code>D-/B</code>) dengan cek error <strong>CRC-16</strong>. Maksimal ~32 perangkat per segmen tanpa repeater.',
      '<strong>Modbus TCP</strong> membungkus frame Modbus ke dalam paket Ethernet TCP/IP dengan header <strong>MBAP (7 byte)</strong> tanpa CRC (sudah ditangani TCP/Ethernet).',
    ],
    keyPoints: [
      'Hati-hati <strong>Offset-1</strong>: alamat <code>40001</code> di manual alat sering harus diisi sebagai offset <code>0</code> di PLC/software scanner.',
      'Untuk data 32-bit (FLOAT/DINT) yang memakai 2 register, periksa urutan <strong>Byte/Word Swap (Big-Endian vs Little-Endian)</strong> jika angkanya terbaca aneh.',
      'Di RS-485: samakan Baudrate (mis. 9600/19200), Parity (Even/None), Stop Bit, jangan sampai polaritas A/B terbalik, dan pasang <strong>resistor terminasi 120 Ω</strong> di kedua ujung kabel.',
    ],
  },
  {
    id: 'tcpip',
    short: 'TCP/IP',
    name: 'TCP/IP (Dasar Jaringan & Pengalamatan IP)',
    layer: 'Network & Transport Layer (OSI Layer 3 & 4)',
    media: 'Berjalan di atas Ethernet (Tembaga Cat6 / Fiber Optic)',
    speed: 'Mengikuti media Ethernet (100 Mbps / 1 Gbps / 10 Gbps)',
    topology: 'Star, Tree, Ring (via Managed Switch & Router)',
    port: 'TCP (reliabel, handshake) · UDP (cepat, tanpa handshake)',
    arch: 'Peer-to-Peer / Client–Server',
    vendors: ['mitsubishi', 'siemens', 'omron', 'schneider', 'allen_bradley', 'abb', 'yokogawa'],
    usage: 'Fondasi pengalamatan logis (IP Address, Subnet Mask, Gateway) agar laptop engineering, PLC, HMI, SCADA, dan server Historian bisa saling menemukan.',
    basics: [
      '<strong>IPv4 Address</strong> terdiri dari 4 angka (0–255), contoh <code>192.168.10.10</code>. Digabung dengan <strong>Subnet Mask</strong> (mis. <code>255.255.255.0</code> atau <code>/24</code>) untuk menentukan bagian <em>Network ID</em> dan <em>Host ID</em>.',
      '<strong>TCP (Transmission Control Protocol)</strong> memastikan data sampai utuh berurutan (3-way handshake). Dipakai Modbus TCP, OPC UA, dan download program.',
      '<strong>UDP (User Datagram Protocol)</strong> mengirim data super cepat tanpa menunggu balasan. Dipakai untuk data I/O real-time (EtherNet/IP Implicit I/O).',
      '<strong>Default Gateway</strong> adalah alamat router yang dibutuhkan hanya jika PLC harus berbicara ke subnet/VLAN lain.',
    ],
    keyPoints: [
      'Langkah 1 saat tidak bisa online ke PLC: pastikan IP laptop <strong>satu subnet</strong> dan <strong>tidak duplikat</strong> dengan IP PLC.',
      'Gunakan perintah <code>ping 192.168.x.x</code> dan <code>arp -a</code> di Command Prompt untuk mengecek koneksi fisik dan alamat MAC.',
      'Di tambang & process plant modern, jaringan <strong>OT (Control)</strong> dipisah dengan VLAN/Firewall dari jaringan <strong>IT (Kantor)</strong> demi keamanan siber.',
    ],
  },
  {
    id: 'ethernet',
    short: 'Ethernet',
    name: 'Industrial Ethernet & EtherNet/IP (IEEE 802.3)',
    layer: 'Physical & Data Link (Layer 1–2) + CIP (Layer 7)',
    media: 'Kabel Shielded Cat6/Cat6A (RJ45/M12) · Fiber Optic Single/Multi-Mode',
    speed: '100 Mbps (Fast Ethernet) · 1 Gbps (Gigabit)',
    topology: 'Star, Line, DLR (Device Level Ring), PRP/HSR',
    port: 'EtherNet/IP: TCP 44818 (Explicit) · UDP 2222 (I/O)',
    arch: 'Producer–Consumer / Scanner–Adapter',
    vendors: ['allen_bradley', 'omron', 'schneider', 'mitsubishi', 'siemens', 'abb', 'yokogawa'],
    usage: 'Tulang punggung fisik jaringan pabrik modern. Versi protokol <strong>EtherNet/IP</strong> sangat dominan di tambang besar (Rockwell/Allen-Bradley & Omron) untuk Remote I/O dan VFD.',
    basics: [
      '<strong>Industrial Ethernet vs Ethernet Kantor:</strong> versi industri memakai konektor kokoh (M12/RJ45 logam), kabel berpelindung (<em>shielded</em> tahan noise VFD), suhu kerja -40°C s.d. +75°C, dan power 24 VDC redundan pada switch.',
      '<strong>Managed Switch</strong> di panel PLC mendukung fitur <em>IGMP Snooping</em> (mencegah banjir paket multicast), VLAN, Port Mirroring (untuk analisis Wireshark), dan protokol Ring.',
      '<strong>EtherNet/IP</strong> memakai protokol CIP dengan file <strong>EDS (Electronic Data Sheet)</strong> untuk mengenali perangkat baru.',
      'Jarak maksimal kabel tembaga Ethernet adalah <strong>100 meter</strong>. Lebih dari 100 m (antar gedung Crusher–Mill–Control Room) wajib pakai <strong>Fiber Optic</strong>.',
    ],
    keyPoints: [
      'Selalu gunakan <strong>Fiber Optic</strong> untuk jalur luar ruangan/antar MCC demi isolasi petir dan bebas interferensi kabel tegangan tinggi (MV/HV).',
      'Topologi <strong>DLR (Device Level Ring)</strong> menjaga I/O tetap jalan (< 3 ms recovery) walau satu kabel Ethernet putus atau satu port rusak.',
      'Jangan mencolokkan kabel melingkar (loop) pada <em>Unmanaged Switch</em> — itu akan menyebabkan <em>Broadcast Storm</em> yang melumpuhkan seluruh jaringan PLC!',
    ],
  },
  {
    id: 'profinet',
    short: 'PROFINET',
    name: 'PROFINET (Process Field Net)',
    layer: 'Real-Time Industrial Ethernet (Layer 2 Direct + TCP/IP)',
    media: 'Kabel Industrial Ethernet Hijau (Cat5e/Cat6, RJ45 / M12)',
    speed: '100 Mbps / 1 Gbps (siklus I/O 1 ms – 10 ms)',
    topology: 'Star, Line (Daisy-Chain 2-Port), MRP Ring',
    port: 'EtherType 0x8892 (Real-Time) · UDP 34964',
    arch: 'IO-Controller (PLC) ↔ IO-Device (Remote I/O, VFD)',
    vendors: ['siemens', 'abb'],
    usage: 'Standar utama ekosistem Siemens (S7-1200/S7-1500) untuk komunikasi super cepat ke Remote I/O ET200SP/MP, VFD Sinamics, HMI Comfort, dan instrumen pintar.',
    basics: [
      'PROFINET melewati lapisan TCP/IP untuk data I/O siklis (langsung di Layer 2 Ethernet) sehingga sangat deterministik dan cepat (<strong>PROFINET RT</strong> & <strong>IRT</strong> untuk motion).',
      'Setiap perangkat dikenali lewat <strong>PROFINET Device Name</strong> (nama unik, bukan hanya IP!). Saat boot, PLC (IO-Controller) otomatis memberi IP ke perangkat berdasarkan Device Name-nya.',
      'Untuk menambahkan perangkat merek lain (mis. Flowmeter Endress+Hauser atau VFD ABB), engineer harus mengimpor file deskripsi <strong>GSDML</strong> (format XML) ke TIA Portal.',
      'Mendukung fitur <strong>Simple Device Replacement</strong> (ganti modul rusak tanpa laptop jika topologi LLDP dikonfigurasi) dan <strong>MRP (Media Redundancy Protocol)</strong> untuk ring.',
    ],
    keyPoints: [
      'Kesalahan paling umum di lapangan: <strong>IP sudah benar, tapi Device Name berbeda 1 huruf saja</strong> → lampu BF (Bus Fault) tetap berkedip merah!',
      'Gunakan fitur <em>Assign Device Name / Flash LED</em> di TIA Portal atau software PRONETA untuk memastikan perangkat fisik yang benar.',
      'Kabel PROFINET standar berwarna <strong>hijau</strong> dengan 4 urat (2 pasang) berpelindung foil + braided shield.',
    ],
  },
  {
    id: 'profibus',
    short: 'PROFIBUS',
    name: 'PROFIBUS (DP & PA)',
    layer: 'Fieldbus Serial Klasik (Layer 1, 2 & 7)',
    media: 'DP: Kabel Ungu RS-485 (DB9) · PA: Kabel Biru 2-Kabel (MBP)',
    speed: 'DP: 9.6 kbps – 12 Mbps · PA: 31.25 kbps',
    topology: 'Bus / Linear (DP) · Trunk & Spur (PA)',
    port: 'Alamat Node 0–126 (Master biasanya 2, Slave 3–125)',
    arch: 'Master–Slave (Token Passing antar Master)',
    vendors: ['siemens', 'abb', 'schneider'],
    usage: 'Fieldbus legendaris yang masih sangat banyak beroperasi di process plant eksisting untuk MCC cerdas (Simocode), Remote I/O ET200M, VFD, dan instrumen area berbahaya (PROFIBUS PA).',
    basics: [
      '<strong>PROFIBUS DP (Decentralized Peripherals):</strong> memakai kabel ungu RS-485 dengan konektor 9-pin (DB9). Kecepatan berbanding terbalik dengan jarak: 12 Mbps maks 100 m, 1.5 Mbps maks 200 m, 187.5 kbps maks 1000 m.',
      '<strong>PROFIBUS PA (Process Automation):</strong> memakai kabel biru yang membawa <strong>daya + data sekaligus</strong> (mirip 4–20 mA), aman untuk area mudah meledak (<em>Intrinsically Safe / Ex</em>), dihubungkan ke DP via <em>DP/PA Coupler</em>.',
      'Setiap slave memiliki <strong>Node Address (1–125)</strong> yang diset lewat DIP switch/rotary switch fisik atau software, dan membutuhkan file <strong>GSD</strong>.',
      'Konektor PROFIBUS DP memiliki saklar <strong>Terminator ON/OFF</strong>: wajib <strong>ON hanya di perangkat paling awal dan paling akhir</strong>, serta <strong>OFF di semua perangkat tengah</strong>.',
    ],
    keyPoints: [
      'Jika saklar terminator di tengah tidak sengaja tergeser ke ON, semua slave di belakangnya akan langsung putus (Bus Fault)!',
      'Saat memasang konektor DB9: kabel masuk ke panah <code>IN (A1/B1)</code> dan kabel lanjut ke panah <code>OUT (A2/B2)</code>. Kabel ujung wajib masuk ke <code>IN</code> agar terminator bekerja.',
      'Periksa <em>shield grounding</em> dan hindari menarik kabel ungu sejajar berdempetan dengan kabel power motor VFD.',
    ],
  },
  {
    id: 'opcua',
    short: 'OPC UA',
    name: 'OPC UA (Open Platform Communications Unified Architecture)',
    layer: 'OT ↔ IT / SCADA / Historian / Cloud (Layer 7)',
    media: 'Ethernet (TCP/IP)',
    speed: 'Bergantung jaringan Ethernet & polling/subscription (100 ms – beberapa detik)',
    topology: 'Star / Client–Server / PubSub (Purdue Level 2 → 4)',
    port: 'TCP Port 4840 (default)',
    arch: 'Server (PLC/Kepware) ↔ Client (SCADA/MES/Historian)',
    vendors: ['siemens', 'allen_bradley', 'omron', 'schneider', 'mitsubishi', 'abb', 'yokogawa'],
    usage: 'Standar modern independen platform untuk menyalurkan data produksi, alarm, tren historian (PI/Ignition), dan analitik KPI dari PLC/DCS ke level manajemen tanpa ketergantungan Windows DCOM (berbeda dari OPC Classic).',
    basics: [
      '<strong>Multi-Platform & Terbuka:</strong> berjalan di Windows, Linux, maupun langsung tertanam di CPU PLC modern (seperti Siemens S7-1500, Omron NX, Schneider M262).',
      '<strong>Keamanan Bawaan (Security by Design):</strong> mendukung enkripsi TLS, autentikasi username/password, dan pertukaran <strong>sertifikat digital X.509</strong> (Client & Server harus saling <em>Trust</em>).',
      '<strong>Information Modeling:</strong> data tidak berupa angka register mentah seperti Modbus (40001), melainkan struktur objek hierarkis (mis. <code>Plant.Crusher1.Motor.Current_A</code>) lengkap dengan satuan dan tipe data.',
      '<strong>Subscription / Report by Exception:</strong> Client cukup berlangganan tag; Server hanya mengirim saat nilai berubah, sehingga menghemat bandwidth jaringan.',
    ],
    keyPoints: [
      'Masalah paling sering saat setup pertama: koneksi ditolak karena <strong>sertifikat Client belum di-Trust</strong> di sisi OPC UA Server, atau jam (NTP) PLC & Server beda jauh.',
      'Pastikan firewall membuka <strong>TCP Port 4840</strong> (atau port custom yang dikonfigurasi).',
      'Cocok untuk monitoring, SCADA, dan Historian — <strong>jangan dipakai untuk safety interlock super cepat (&lt;10 ms)</strong>.',
    ],
  },
  {
    id: 'hart',
    short: 'HART',
    name: 'HART (Highway Addressable Remote Transducer)',
    layer: 'Hybrid Analog 4–20 mA + Digital FSK (Field Level)',
    media: 'Kabel Twisted Pair Shielded 4–20 mA (2-Kabel) · WirelessHART',
    speed: '1200 bps (digital) + real-time kontinyu (analog 4–20 mA)',
    topology: 'Point-to-Point (1 instrumen = 1 loop) · Multidrop (jarang)',
    port: 'Modulasi FSK Bell 202 (1200 Hz = bit 1 · 2200 Hz = bit 0)',
    arch: 'Master (AI Card / HART Communicator) ↔ Slave (Transmitter)',
    vendors: ['mitsubishi', 'siemens', 'allen_bradley', 'schneider', 'omron', 'abb', 'yokogawa'],
    usage: 'Standar wajib instrumen process plant (Level, Pressure, Flow, Temperature Transmitter & Smart Valve Positioner) untuk membaca diagnostik dan kalibrasi tanpa memutus sinyal 4–20 mA.',
    basics: [
      '<strong>Sinyal Tumpangan (Superimposed):</strong> sinyal digital AC kecil (±0.5 mA) berfrekuensi 1200/2200 Hz ditumpangkan di atas arus DC 4–20 mA. Karena nilai rata-rata gelombang AC = 0, sinyal analog 4–20 mA tidak terganggu!',
      '<strong>Syarat Wajib 250 Ω:</strong> loop harus memiliki hambatan total minimal <strong>250 Ω</strong> (biasanya 250–600 Ω) agar tegangan sinyal FSK cukup terbaca oleh HART Communicator / AI Card.',
      '<strong>Multi-Variabel:</strong> lewat 1 pasang kabel saja, selain PV (4–20 mA), PLC/AMS bisa membaca SV (mis. suhu sensor), TV (totalizer), dan kode kesehatan instrumen (<em>Device Status</em>).',
      '<strong>File DD / EDD / FDI:</strong> diperlukan oleh communicator atau Asset Management System (AMS) agar menu parameter transmitter terbaca lengkap.',
    ],
    keyPoints: [
      'Jika HART Communicator gagal mendeteksi transmitter padahal arus 4–20 mA normal: cek apakah ada <strong>resistor 250 Ω seri di loop</strong> dan pastikan kabel tidak terlalu panjang/kapasitansi tinggi.',
      'Sangat membantu troubleshooting lapangan: Anda bisa membedakan apakah masalah ada di <em>proses mekanis</em>, <em>sensor tersumbat</em>, atau <em>scaling AI PLC</em> dengan melakukan <strong>Loop Test (Force mA)</strong> dari transmitter.',
      'Juga tersedia varian <strong>WirelessHART (IEEE 802.15.4 mesh)</strong> untuk titik monitoring jauh di area tailing/stockpile yang sulit ditarik kabel.',
    ],
  },
];

const TOPOLOGIES = [
  {
    id: 'star',
    name: '1. Star (Bintang)',
    protocols: 'Industrial Ethernet, Modbus TCP, PROFINET, EtherNet/IP, OPC UA',
    pros: 'Satu kabel ke perangkat putus tidak mengganggu perangkat lain; mudah dicari gangguannya lewat LED port switch.',
    cons: 'Jika Managed Switch pusat mati atau kehilangan power 24 VDC, seluruh perangkat di switch tersebut putus (butuh dual PSU switch).',
    cableBreakDesc: 'Kabel ke VFD-02 putus → hanya VFD-02 yang kehilangan komunikasi. PLC, HMI, dan Remote I/O lain tetap beroperasi normal.',
  },
  {
    id: 'bus',
    name: '2. Bus / Daisy-Chain (Linear)',
    protocols: 'Modbus RTU (RS-485), PROFIBUS DP',
    pros: 'Hemat kabel di jalur panjang (mis. sepanjang conveyor atau baris MCC); tidak butuh switch Ethernet.',
    cons: 'Jika kabel utama terputus di tengah atau terminator salah posisi, seluruh perangkat di belakang titik putus langsung offline!',
    cableBreakDesc: 'Kabel putus di antara Slave #2 dan #3 → Slave #3 dan #4 langsung offline (Bus Fault) dan impedansi terminasi rusak.',
  },
  {
    id: 'ring',
    name: '3. Ring Redundan (MRP / DLR)',
    protocols: 'PROFINET (MRP), EtherNet/IP (DLR), Industrial Ethernet (RSTP)',
    pros: 'Ketersediaan tinggi (High Availability): jika 1 kabel putus, ring manager membuka jalur cadangan dalam < 3–200 ms tanpa mematikan plant!',
    cons: 'Harus memakai switch/perangkat yang mendukung protokol Ring (MRP/DLR) dan konfigurasi 1 Ring Manager.',
    cableBreakDesc: 'Kabel antara Node 2 dan Node 3 putus → Ring Manager langsung mengalihkan arus data memutar ke arah sebaliknya. Semua node TETAP HIDUP (hanya muncul alarm diagnostik)!',
  },
  {
    id: 'tree',
    name: '4. Tree / Hierarki (Purdue Model)',
    protocols: 'Gabungan Lengkap: HART/PROFIBUS (L0–1) → PROFINET/EIP (L1–2) → OPC UA (L2–4)',
    pros: 'Standar arsitektur tambang besar (PT Amman Mineral, dll.): memisahkan beban trafik real-time kontrol dari jaringan SCADA dan IT kantor.',
    cons: 'Perlu desain VLAN, Firewall (DMZ), dan dokumentasi IP/Switch yang disiplin.',
    cableBreakDesc: 'Jika link Firewall ke IT/Historian putus, proses produksi di PLC (Level 1) dan HMI lokal (Level 2) tetap aman beroperasi 100%.',
  },
  {
    id: 'hart_loop',
    name: '5. Point-to-Point 4–20 mA + HART',
    protocols: 'Analog 4–20 mA + HART Digital FSK',
    pros: 'Sangat andal, 1 instrumen = 1 jalur independen; teknisi bisa colok HART Communicator paralel tanpa menghentikan loop.',
    cons: 'Butuh 1 pasang kabel per instrumen (banyak kabel jika tidak pakai Remote I/O) dan wajib hambatan loop ≥ 250 Ω.',
    cableBreakDesc: 'Kabel loop putus → arus jatuh ke 0 mA (< 3.6 mA NAMUR NE43) → PLC langsung mendeteksi Wire Break Fault.',
  },
];

const state = {
  activeProto: 'modbus',
  activeTopo: 'ring',
  topoFault: false,
  // Modbus builder
  mbMode: 'tcp', // 'tcp' | 'rtu'
  mbUnit: 1,
  mbFc: 3, // 1, 2, 3, 4, 6, 16
  mbStart: 100,
  mbQtyOrVal: 4,
  // Subnet checker
  plcIp: '192.168.10.10',
  laptopIp: '192.168.10.50',
  mask: '255.255.255.0',
};

function toHex(n, pad = 2) {
  return (n & (pad === 4 ? 0xffff : 0xff)).toString(16).toUpperCase().padStart(pad, '0');
}

function modbusCrc16(bytes) {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) {
      if (crc & 0x0001) {
        crc = (crc >>> 1) ^ 0xa001;
      } else {
        crc >>>= 1;
      }
    }
  }
  // Modbus RTU sends CRC Low Byte first, then High Byte
  return [crc & 0xff, (crc >>> 8) & 0xff];
}

function buildModbusFrame() {
  const txId = 0x0001;
  const protoId = 0x0000;
  let pduBytes = [];
  let desc = '';

  const startHi = (state.mbStart >> 8) & 0xff;
  const startLo = state.mbStart & 0xff;
  const valHi = (state.mbQtyOrVal >> 8) & 0xff;
  const valLo = state.mbQtyOrVal & 0xff;

  if (state.mbFc === 1) {
    pduBytes = [0x01, startHi, startLo, valHi, valLo];
    desc = `Membaca ${state.mbQtyOrVal} Coil (0x) mulai offset ${state.mbStart} (referensi 0${String(state.mbStart + 1).padStart(4, '0')}).`;
  } else if (state.mbFc === 2) {
    pduBytes = [0x02, startHi, startLo, valHi, valLo];
    desc = `Membaca ${state.mbQtyOrVal} Discrete Input (1x) mulai offset ${state.mbStart} (referensi 1${String(state.mbStart + 1).padStart(4, '0')}).`;
  } else if (state.mbFc === 3) {
    pduBytes = [0x03, startHi, startLo, valHi, valLo];
    desc = `Membaca ${state.mbQtyOrVal} Holding Register (4x) mulai offset ${state.mbStart} (referensi ${40001 + state.mbStart}).`;
  } else if (state.mbFc === 4) {
    pduBytes = [0x04, startHi, startLo, valHi, valLo];
    desc = `Membaca ${state.mbQtyOrVal} Input Register (3x) mulai offset ${state.mbStart} (referensi ${30001 + state.mbStart}).`;
  } else if (state.mbFc === 6) {
    pduBytes = [0x06, startHi, startLo, valHi, valLo];
    desc = `Menulis nilai ${state.mbQtyOrVal} ke 1 Holding Register di offset ${state.mbStart} (referensi ${40001 + state.mbStart}).`;
  } else {
    pduBytes = [0x10, startHi, startLo, 0x00, 0x01, 0x02, valHi, valLo];
    desc = `Menulis 1 nilai (${state.mbQtyOrVal}) memakai FC16 Write Multiple Registers ke offset ${state.mbStart} (${40001 + state.mbStart}).`;
  }

  const lengthField = 1 + pduBytes.length;
  const mbap = [
    toHex(txId, 4).slice(0, 2), toHex(txId, 4).slice(2),
    toHex(protoId, 4).slice(0, 2), toHex(protoId, 4).slice(2),
    toHex(lengthField, 4).slice(0, 2), toHex(lengthField, 4).slice(2),
    toHex(state.mbUnit),
  ];
  const pdu = pduBytes.map((b) => toHex(b));

  const rtuCore = [state.mbUnit & 0xff, ...pduBytes];
  const crc = modbusCrc16(rtuCore).map((b) => toHex(b));

  return { mbap, pdu, rtuAddr: toHex(state.mbUnit), crc, desc };
}

function renderTopologySVG(topoId, fault) {
  const ok = '#16a34a';
  const blue = '#0b5c8e';
  const red = '#dc2626';
  const muted = '#94a3b8';
  const warn = '#d97706';

  if (topoId === 'star') {
    return `
      <svg viewBox="0 0 680 210" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">TOPOLOGI STAR — MANAGED INDUSTRIAL SWITCH SEBAGAI PUSAT</text>
        <!-- Lines -->
        <line x1="340" y1="98" x2="115" y2="58" stroke="${ok}" stroke-width="2.6"/>
        <line x1="340" y1="98" x2="115" y2="162" stroke="${ok}" stroke-width="2.6"/>
        <line x1="340" y1="98" x2="565" y2="58" stroke="${ok}" stroke-width="2.6"/>
        <line x1="340" y1="98" x2="565" y2="162" stroke="${fault ? red : ok}" stroke-width="2.6" ${fault ? 'stroke-dasharray="6 4"' : ''}/>
        ${fault ? `<text x="455" y="128" text-anchor="middle" font-size="11" font-weight="800" fill="${red}">✕ KABEL PUTUS</text>` : ''}

        <!-- Center Switch -->
        <rect x="268" y="74" width="144" height="48" rx="8" fill="#e0f2fe" stroke="${blue}" stroke-width="2"/>
        <text x="340" y="95" text-anchor="middle" font-size="11" font-weight="700" fill="${blue}">Managed Switch</text>
        <text x="340" y="111" text-anchor="middle" font-size="9.5" fill="#475569">24 VDC Dual PSU</text>

        <!-- Nodes -->
        <rect x="35" y="38" width="120" height="40" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="95" y="56" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">PLC Utama</text>
        <text x="95" y="70" text-anchor="middle" font-size="9" fill="#166534">192.168.10.10 (OK)</text>

        <rect x="35" y="142" width="120" height="40" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="95" y="160" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">HMI Panel</text>
        <text x="95" y="174" text-anchor="middle" font-size="9" fill="#166534">192.168.10.20 (OK)</text>

        <rect x="525" y="38" width="120" height="40" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="585" y="56" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">Remote I/O</text>
        <text x="585" y="70" text-anchor="middle" font-size="9" fill="#166534">192.168.10.30 (OK)</text>

        <rect x="525" y="142" width="120" height="40" rx="6" fill="${fault ? '#fee2e2' : '#dcfce7'}" stroke="${fault ? red : ok}" stroke-width="1.6"/>
        <text x="585" y="160" text-anchor="middle" font-size="10.5" font-weight="700" fill="${fault ? '#991b1b' : '#14532d'}">VFD-02 Slurry</text>
        <text x="585" y="174" text-anchor="middle" font-size="9" fill="${fault ? red : '#166534'}">${fault ? 'OFFLINE (Putus)' : '192.168.10.40 (OK)'}</text>
      </svg>`;
  }

  if (topoId === 'bus') {
    return `
      <svg viewBox="0 0 680 210" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">TOPOLOGI BUS / DAISY-CHAIN — RS-485 (MODBUS RTU / PROFIBUS DP)</text>
        <!-- Trunk -->
        <line x1="58" y1="92" x2="360" y2="92" stroke="#7c3aed" stroke-width="3.2"/>
        <line x1="360" y1="92" x2="622" y2="92" stroke="${fault ? red : '#7c3aed'}" stroke-width="3.2" ${fault ? 'stroke-dasharray="6 5"' : ''}/>
        ${fault ? `<text x="380" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="${red}">✕ KABEL PUTUS</text>` : ''}

        <!-- Terminators -->
        <rect x="20" y="76" width="38" height="32" rx="4" fill="#fef3c7" stroke="${warn}" stroke-width="1.6"/>
        <text x="39" y="90" text-anchor="middle" font-size="8.5" font-weight="700" fill="#92400e">TERM</text>
        <text x="39" y="102" text-anchor="middle" font-size="8.5" font-weight="700" fill="#92400e">ON</text>

        <rect x="622" y="76" width="38" height="32" rx="4" fill="#fef3c7" stroke="${warn}" stroke-width="1.6"/>
        <text x="641" y="90" text-anchor="middle" font-size="8.5" font-weight="700" fill="#92400e">TERM</text>
        <text x="641" y="102" text-anchor="middle" font-size="8.5" font-weight="700" fill="#92400e">ON</text>

        <!-- Devices -->
        ${[
          { x: 90, title: 'PLC Master', sub: 'Addr #1 (OK)', dead: false },
          { x: 230, title: 'VFD-1', sub: 'Addr #2 (OK)', dead: false },
          { x: 420, title: 'Power Meter', sub: fault ? 'Addr #3 (LOST)' : 'Addr #3 (OK)', dead: fault },
          { x: 545, title: 'VFD-2', sub: fault ? 'Addr #4 (LOST)' : 'Addr #4 (OK)', dead: fault },
        ].map((n) => `
          <line x1="${n.x}" y1="92" x2="${n.x}" y2="124" stroke="${n.dead ? red : '#7c3aed'}" stroke-width="2.2"/>
          <rect x="${n.x - 52}" y="124" width="104" height="48" rx="6" fill="${n.dead ? '#fee2e2' : '#dcfce7'}" stroke="${n.dead ? red : ok}" stroke-width="1.6"/>
          <text x="${n.x}" y="144" text-anchor="middle" font-size="10" font-weight="700" fill="${n.dead ? '#991b1b' : '#14532d'}">${n.title}</text>
          <text x="${n.x}" y="160" text-anchor="middle" font-size="9" fill="${n.dead ? red : '#166534'}">${n.sub}</text>
        `).join('')}

        <text x="340" y="196" text-anchor="middle" font-size="9.5" fill="#475569">Kabel 2-urat A(+)/B(−) + Shield · Resistor terminasi 120 Ω (Modbus) / Saklar ON (PROFIBUS) hanya di 2 ujung!</text>
      </svg>`;
  }

  if (topoId === 'ring') {
    return `
      <svg viewBox="0 0 680 215" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">TOPOLOGI RING REDUNDAN (MRP PROFINET / DLR ETHERNET/IP)</text>
        <!-- Ring paths -->
        <path d="M 155 62 L 525 62" stroke="${ok}" stroke-width="3"/>
        <path d="M 525 62 L 570 112 L 525 162" fill="none" stroke="${fault ? red : ok}" stroke-width="3" ${fault ? 'stroke-dasharray="6 4"' : ''}/>
        <path d="M 525 162 L 155 162" stroke="${fault ? ok : muted}" stroke-width="3" ${fault ? '' : 'stroke-dasharray="5 5"'}/>
        <path d="M 155 162 L 110 112 L 155 62" fill="none" stroke="${ok}" stroke-width="3"/>

        ${fault
          ? `<text x="598" y="116" text-anchor="middle" font-size="10" font-weight="800" fill="${red}">✕ PUTUS</text>
             <text x="340" y="203" text-anchor="middle" font-size="10" font-weight="700" fill="${ok}">✓ JALUR CADANGAN AKTIF OTOMATIS (&lt; 10 ms) — SEMUA NODE TETAP JALAN!</text>`
          : `<text x="340" y="203" text-anchor="middle" font-size="10" fill="#475569">Normal: Jalur bawah di-block oleh Ring Manager (cegah loop). Coba klik "Simulasi 1 Kabel Putus"!</text>`}

        <!-- Nodes -->
        <rect x="95" y="42" width="120" height="40" rx="6" fill="#dbeafe" stroke="${blue}" stroke-width="2"/>
        <text x="155" y="59" text-anchor="middle" font-size="10" font-weight="700" fill="${blue}">PLC / Ring Mgr</text>
        <text x="155" y="73" text-anchor="middle" font-size="9" fill="#1e40af">${fault ? 'Mode: Bypass OK' : 'Mode: Normal'}</text>

        <rect x="465" y="42" width="120" height="40" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="525" y="59" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">RIO-01 Crusher</text>
        <text x="525" y="73" text-anchor="middle" font-size="9" fill="#166534">Online (OK)</text>

        <rect x="465" y="142" width="120" height="40" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="525" y="159" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">RIO-02 Ball Mill</text>
        <text x="525" y="173" text-anchor="middle" font-size="9" fill="#166534">${fault ? 'Online via Backup' : 'Online (OK)'}</text>

        <rect x="95" y="142" width="120" height="40" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="155" y="159" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">VFD Slurry Pump</text>
        <text x="155" y="173" text-anchor="middle" font-size="9" fill="#166534">Online (OK)</text>
      </svg>`;
  }

  if (topoId === 'tree') {
    return `
      <svg viewBox="0 0 680 220" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">
        <text x="340" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">ARSITEKTUR TREE / PURDUE MODEL (PROCESS PLANT PERTAMBANGAN)</text>
        <!-- Level 3/4 -->
        <rect x="215" y="28" width="250" height="32" rx="6" fill="${fault ? '#fee2e2' : '#f3e8ff'}" stroke="${fault ? red : '#7c3aed'}" stroke-width="1.6"/>
        <text x="340" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="${fault ? '#991b1b' : '#5b21b6'}">Level 3–4: Historian / MES / ERP (OPC UA)</text>
        <!-- Firewall link -->
        <line x1="340" y1="60" x2="340" y2="86" stroke="${fault ? red : '#7c3aed'}" stroke-width="2.4" ${fault ? 'stroke-dasharray="5 4"' : ''}/>
        <text x="415" y="77" font-size="9" font-weight="700" fill="${fault ? red : '#64748b'}">${fault ? '✕ Firewall/IT Putus' : 'DMZ Firewall (TCP 4840)'}</text>
        <!-- Level 2 -->
        <rect x="175" y="86" width="330" height="34" rx="6" fill="#dbeafe" stroke="${blue}" stroke-width="1.6"/>
        <text x="340" y="107" text-anchor="middle" font-size="10" font-weight="700" fill="${blue}">Level 2: SCADA Control Room &amp; HMI (Ethernet / OPC UA)</text>
        <!-- Level 1 -->
        <line x1="250" y1="120" x2="170" y2="144" stroke="${ok}" stroke-width="2.2"/>
        <line x1="430" y1="120" x2="510" y2="144" stroke="${ok}" stroke-width="2.2"/>
        <rect x="65" y="144" width="210" height="32" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="170" y="164" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">Level 1: PLC Crusher (PROFINET/EIP)</text>
        <rect x="405" y="144" width="210" height="32" rx="6" fill="#dcfce7" stroke="${ok}" stroke-width="1.6"/>
        <text x="510" y="164" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">Level 1: PLC Mill (Modbus/PROFIBUS)</text>
        <!-- Level 0 -->
        <text x="340" y="202" text-anchor="middle" font-size="9.5" font-weight="600" fill="#475569">Level 0 (Lapangan): Sensor 24 VDC · Transmitter 4–20 mA + HART · VFD · Control Valve (Tetap Aman 100%!)</text>
      </svg>`;
  }

  // hart_loop
  return `
    <svg viewBox="0 0 680 200" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">
      <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">TOPOLOGI POINT-TO-POINT 4–20 mA + HART (SUPERIMPOSED FSK)</text>
      <!-- PSU + AI Card -->
      <rect x="36" y="54" width="145" height="90" rx="8" fill="#eef2ff" stroke="${blue}" stroke-width="1.8"/>
      <text x="108" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="${blue}">PLC AI Card</text>
      <text x="108" y="96" text-anchor="middle" font-size="9.5" fill="#475569">+24 VDC &amp; AI 4–20 mA</text>
      <rect x="64" y="110" width="88" height="22" rx="4" fill="#fef3c7" stroke="${warn}"/>
      <text x="108" y="125" text-anchor="middle" font-size="9" font-weight="700" fill="#92400e">R Loop ≥ 250 Ω</text>

      <!-- Wires -->
      <line x1="181" y1="76" x2="485" y2="76" stroke="${fault ? red : '#dc2626'}" stroke-width="2.6" ${fault ? 'stroke-dasharray="6 4"' : ''}/>
      <line x1="181" y1="126" x2="485" y2="126" stroke="${blue}" stroke-width="2.6"/>

      ${fault
        ? `<text x="330" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="${red}">✕ KABEL PUTUS → 0 mA (NAMUR FAULT)</text>`
        : `<text x="330" y="64" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">DC 4–20 mA (PV) + AC FSK 1200/2200 Hz (Digital HART)</text>`}

      <!-- HART Communicator tapped in parallel -->
      <line x1="310" y1="76" x2="310" y2="152" stroke="#7c3aed" stroke-width="1.8"/>
      <line x1="355" y1="126" x2="355" y2="152" stroke="#7c3aed" stroke-width="1.8"/>
      <rect x="262" y="152" width="142" height="32" rx="6" fill="#f3e8ff" stroke="#7c3aed" stroke-width="1.6"/>
      <text x="333" y="172" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5b21b6">HART Communicator (Paralel)</text>

      <!-- Transmitter -->
      <rect x="485" y="54" width="158" height="90" rx="8" fill="${fault ? '#fee2e2' : '#dcfce7'}" stroke="${fault ? red : ok}" stroke-width="1.8"/>
      <text x="564" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="${fault ? '#991b1b' : '#14532d'}">Smart Transmitter</text>
      <text x="564" y="98" text-anchor="middle" font-size="9.5" fill="#475569">Level / Flow / Pressure</text>
      <text x="564" y="118" text-anchor="middle" font-size="9" font-weight="700" fill="${fault ? red : ok}">${fault ? 'Loop Open (0 mA)' : 'PV + Diagnostik OK'}</text>
    </svg>`;
}

function parseIp(ipStr) {
  const parts = String(ipStr).trim().split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return null;
  return parts;
}
function ipToInt(p) {
  return ((p[0] << 24) >>> 0) + ((p[1] << 16) >>> 0) + ((p[2] << 8) >>> 0) + (p[3] >>> 0);
}
function intToIp(n) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function checkSubnet() {
  const a = parseIp(state.plcIp);
  const b = parseIp(state.laptopIp);
  const m = parseIp(state.mask);
  if (!a || !b || !m) {
    return { valid: false, msg: 'Format IP atau Subnet Mask tidak valid (gunakan format xxx.xxx.xxx.xxx).' };
  }
  const ai = ipToInt(a);
  const bi = ipToInt(b);
  const mi = ipToInt(m);
  const netA = (ai & mi) >>> 0;
  const netB = (bi & mi) >>> 0;
  const bcast = (netA | (~mi >>> 0)) >>> 0;
  return {
    valid: true,
    same: netA === netB,
    duplicate: ai === bi,
    netA: intToIp(netA),
    netB: intToIp(netB),
    bcast: intToIp(bcast),
  };
}

export function mountCommsLab(container, vendorId) {
  const v = getVendor(vendorId);
  const active = PROTOCOLS.find((p) => p.id === state.activeProto) || PROTOCOLS[0];
  const activeTopo = TOPOLOGIES.find((t) => t.id === state.activeTopo) || TOPOLOGIES[0];

  const protoMap = {
    mitsubishi: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (Holding Reg)`,
    siemens: `Register Modbus ↔ ${v.shortName}: DB1.DBW0 / ${v.addr.word(50)}`,
    omron: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (Data Memory)`,
    schneider: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (offset 100)`,
    allen_bradley: `Register Modbus ↔ ${v.shortName}: INT Array Tag (mis. MB_Data[0])`,
    abb: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (AC500) / MBConnect (AC 800M)`,
    yokogawa: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (FA-M3) / Modul ALE111·ALR121 (CENTUM VP)`,
  };

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Komunikasi Industri &amp; Topologi Jaringan Plant</h1>
        <p>Panduan lengkap protokol yang dipakai di process plant untuk <strong>${v.name}</strong>: <strong>Modbus, TCP/IP, Ethernet, PROFINET, PROFIBUS, OPC UA, dan HART</strong> — dari dasar teori, topologi fisik, hingga alat uji lapangan.</p>
      </div>
      <span class="tag tag-blue">Vendor Aktif: ${v.shortName}</span>
    </div>

    <!-- Section 1: 7 Industrial Protocols -->
    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">1. Peta 7 Protokol Utama Industri</div>
          <div class="surface-subtitle">Klik salah satu protokol untuk mempelajari konsep dasar, media, kecepatan, topologi, dan troubleshooting-nya.</div>
        </div>
      </div>

      <div class="pill-tabs" style="margin-bottom:16px;">
        ${PROTOCOLS.map((p) => {
          const isMatch = p.vendors.includes(v.id) && ['profinet', 'ethernet', 'profibus'].includes(p.id);
          return `<button class="pill-tab ${p.id === active.id ? 'active' : ''}" data-proto="${p.id}">
            ${p.short}${isMatch ? ' ★' : ''}
          </button>`;
        }).join('')}
      </div>

      <div style="margin-bottom:12px;">
        <h3 style="font-size:19px;margin-bottom:6px;">${active.name}</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="tag tag-slate">${active.layer}</span>
          <span class="tag tag-blue mono">${active.port}</span>
          <span class="tag tag-green">${active.arch}</span>
        </div>
        <p style="margin-bottom:12px;">${active.usage}</p>
        <div class="grid-3" style="margin-bottom:14px;">
          <div class="metric-card"><div class="m-label">Media Fisik</div><div class="m-value" style="font-size:12.5px;line-height:1.4;">${active.media}</div></div>
          <div class="metric-card"><div class="m-label">Kecepatan Data</div><div class="m-value" style="font-size:12.5px;line-height:1.4;">${active.speed}</div></div>
          <div class="metric-card"><div class="m-label">Topologi Umum</div><div class="m-value" style="font-size:12.5px;line-height:1.4;">${active.topology}</div></div>
        </div>
      </div>

      <div class="grid-2" style="align-items:start;">
        <div class="callout callout-green" style="margin:0;">
          <strong>Konsep Dasar yang Wajib Diketahui:</strong>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6;">
            ${active.basics.map((pt) => `<li style="margin-bottom:5px;">${pt}</li>`).join('')}
          </ul>
        </div>
        <div class="callout callout-warn" style="margin:0;">
          <strong>Tips Troubleshooting Lapangan:</strong>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6;">
            ${active.keyPoints.map((pt) => `<li style="margin-bottom:5px;">${pt}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="table-wrap" style="margin-top:16px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Protokol</th>
              <th>Media &amp; Kecepatan</th>
              <th>Topologi</th>
              <th>Port / Standar</th>
              <th>Fungsi Utama di Process Plant</th>
            </tr>
          </thead>
          <tbody>
            ${PROTOCOLS.map((p) => `
              <tr class="${p.id === active.id ? 'active-vendor-row' : ''}" style="cursor:pointer;" data-proto="${p.id}">
                <td><strong>${p.short}</strong></td>
                <td style="font-size:12px;">${p.media}<br/><span style="color:var(--ink-muted);">${p.speed}</span></td>
                <td style="font-size:12px;">${p.topology}</td>
                <td class="mono" style="font-size:11.5px;">${p.port}</td>
                <td style="font-size:12px;">${p.usage}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Section 2: Interactive Topology Explorer -->
    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">2. Laboratorium Topologi Jaringan Industri (Interaktif)</div>
          <div class="surface-subtitle">Pilih topologi jaringan, lalu uji tombol <strong>Simulasi Kabel Putus</strong> untuk melihat perbedaan ketahanan tiap arsitektur.</div>
        </div>
        <button class="btn btn-sm ${state.topoFault ? 'btn-danger' : 'btn-warning'}" id="btnTopoFault">
          ${state.topoFault ? '✓ Sambung Kembali Kabel' : '⚡ Simulasi 1 Kabel Putus'}
        </button>
      </div>

      <div class="pill-tabs" style="margin-bottom:14px;">
        ${TOPOLOGIES.map((t) => `<button class="pill-tab ${t.id === activeTopo.id ? 'active' : ''}" data-topo="${t.id}">${t.name}</button>`).join('')}
      </div>

      <div id="topoSvgHost">${renderTopologySVG(activeTopo.id, state.topoFault)}</div>

      <div class="grid-3" style="margin-top:14px;">
        <div class="callout callout-green" style="margin:0;font-size:12.5px;">
          <strong>Kelebihan:</strong><br/>${activeTopo.pros}
        </div>
        <div class="callout callout-warn" style="margin:0;font-size:12.5px;">
          <strong>Kelemahan / Catatan:</strong><br/>${activeTopo.cons}
        </div>
        <div class="callout" style="margin:0;font-size:12.5px;">
          <strong>Jika 1 Kabel Putus:</strong><br/>${activeTopo.cableBreakDesc}
        </div>
      </div>
    </div>

    <!-- Section 3 & 4: Modbus Frame Explorer + Subnet Checker -->
    <div class="grid-2" style="margin-top:16px;align-items:start;">
      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">3. Modbus TCP &amp; RTU Frame Explorer</div>
            <div class="surface-subtitle">${protoMap[v.id]}</div>
          </div>
          <div class="seg-group">
            <button class="seg-btn ${state.mbMode === 'tcp' ? 'active' : ''}" data-mb-mode="tcp">TCP (MBAP)</button>
            <button class="seg-btn ${state.mbMode === 'rtu' ? 'active' : ''}" data-mb-mode="rtu">RTU (CRC-16)</button>
          </div>
        </div>

        <div class="grid-2" style="gap:10px;margin-bottom:12px;">
          <div>
            <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Function Code (FC)</label>
            <select id="mbFcSel" class="num-input">
              <option value="1" ${state.mbFc === 1 ? 'selected' : ''}>FC01 Read Coils (0x)</option>
              <option value="2" ${state.mbFc === 2 ? 'selected' : ''}>FC02 Read Discrete Inputs (1x)</option>
              <option value="3" ${state.mbFc === 3 ? 'selected' : ''}>FC03 Read Holding Reg (4x)</option>
              <option value="4" ${state.mbFc === 4 ? 'selected' : ''}>FC04 Read Input Reg (3x)</option>
              <option value="6" ${state.mbFc === 6 ? 'selected' : ''}>FC06 Write Single Reg</option>
              <option value="16" ${state.mbFc === 16 ? 'selected' : ''}>FC16 Write Multiple Reg</option>
            </select>
          </div>
          <div>
            <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Unit / Slave ID (1–247)</label>
            <input type="number" id="mbUnitIn" class="num-input" min="1" max="247" value="${state.mbUnit}" />
          </div>
          <div>
            <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Start Offset (0–65535)</label>
            <input type="number" id="mbStartIn" class="num-input" min="0" max="65535" value="${state.mbStart}" />
          </div>
          <div>
            <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)" id="mbQtyLabel">${[1,2,3,4].includes(state.mbFc) ? 'Jumlah Register' : 'Nilai Tulis (INT)'}</label>
            <input type="number" id="mbQtyIn" class="num-input" min="0" max="65535" value="${state.mbQtyOrVal}" />
          </div>
        </div>

        <div id="mbFrameOut"></div>
      </div>

      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">4. Cek Subnet IP (Laptop ↔ PLC)</div>
            <div class="surface-subtitle">Cek cepat sebelum <em>go online</em> di lapangan agar tidak gagal ping.</div>
          </div>
        </div>

        <div class="slider-row">
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">IP Address PLC</label>
          <input type="text" id="plcIpIn" class="num-input" value="${state.plcIp}" />
        </div>
        <div class="slider-row">
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">IP Address Laptop Engineering</label>
          <input type="text" id="laptopIpIn" class="num-input" value="${state.laptopIp}" />
        </div>
        <div class="slider-row">
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Subnet Mask</label>
          <select id="maskIn" class="num-input">
            <option value="255.255.255.0" ${state.mask === '255.255.255.0' ? 'selected' : ''}>255.255.255.0 (/24 — paling umum)</option>
            <option value="255.255.0.0" ${state.mask === '255.255.0.0' ? 'selected' : ''}>255.255.0.0 (/16 — plant besar)</option>
            <option value="255.255.255.128" ${state.mask === '255.255.255.128' ? 'selected' : ''}>255.255.255.128 (/25 — 126 host)</option>
          </select>
        </div>

        <div id="subnetOut"></div>
      </div>
    </div>
  `;

  function updateModbus() {
    const { mbap, pdu, rtuAddr, crc, desc } = buildModbusFrame();
    container.querySelector('#mbQtyLabel').textContent =
      [1, 2, 3, 4].includes(state.mbFc) ? 'Jumlah Register / Bit' : 'Nilai Tulis (INT)';
    const frameText = state.mbMode === 'tcp'
      ? `MBAP Header (7 byte): ${mbap.join(' ')}\nPDU Payload (${pdu.length} byte): ${pdu.join(' ')}\nFull TCP Hex        : ${[...mbap, ...pdu].join(' ')}`
      : `Slave Address (1B)  : ${rtuAddr}\nPDU Payload (${pdu.length} byte): ${pdu.join(' ')}\nCRC-16 Lo/Hi (2B)   : ${crc.join(' ')}\nFull RTU Hex        : ${[rtuAddr, ...pdu, ...crc].join(' ')}`;
    container.querySelector('#mbFrameOut').innerHTML = `
      <div class="code-block" style="font-size:12px;line-height:1.8;">${frameText}</div>
      <div class="callout" style="margin:10px 0 0;font-size:12.5px;">${desc}</div>
    `;
  }

  function updateSubnet() {
    const res = checkSubnet();
    const out = container.querySelector('#subnetOut');
    if (!res.valid) {
      out.innerHTML = `<div class="quiz-feedback err">${res.msg}</div>`;
      return;
    }
    if (res.duplicate) {
      out.innerHTML = `<div class="quiz-feedback err"><strong>Konflik IP!</strong> Laptop dan PLC memakai IP yang sama persis. Ubah IP laptop ke alamat lain di jaringan <code>${res.netA}</code>.</div>`;
      return;
    }
    if (res.same) {
      out.innerHTML = `<div class="quiz-feedback ok"><strong>Satu Subnet — Bisa Terhubung!</strong><br/>Network ID: <code>${res.netA}</code> · Broadcast: <code>${res.bcast}</code>. Silakan coba <code>ping ${state.plcIp}</code>.</div>`;
    } else {
      out.innerHTML = `<div class="quiz-feedback err"><strong>Beda Subnet — Tidak Bisa Langsung Ping!</strong><br/>PLC ada di jaringan <code>${res.netA}</code>, sedangkan laptop di <code>${res.netB}</code>. Samakan network laptop terlebih dahulu (kecuali melewati router/gateway).</div>`;
    }
  }

  container.querySelectorAll('[data-proto]').forEach((el) => {
    el.addEventListener('click', () => {
      state.activeProto = el.dataset.proto;
      mountCommsLab(container, vendorId);
    });
  });

  container.querySelectorAll('[data-topo]').forEach((el) => {
    el.addEventListener('click', () => {
      state.activeTopo = el.dataset.topo;
      state.topoFault = false;
      mountCommsLab(container, vendorId);
    });
  });

  container.querySelector('#btnTopoFault').addEventListener('click', () => {
    state.topoFault = !state.topoFault;
    mountCommsLab(container, vendorId);
  });

  container.querySelectorAll('[data-mb-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      state.mbMode = el.dataset.mbMode;
      mountCommsLab(container, vendorId);
    });
  });

  container.querySelector('#mbFcSel').addEventListener('change', (e) => {
    state.mbFc = Number(e.target.value);
    updateModbus();
  });
  container.querySelector('#mbUnitIn').addEventListener('input', (e) => {
    state.mbUnit = Math.max(1, Math.min(247, Number(e.target.value) || 1));
    updateModbus();
  });
  container.querySelector('#mbStartIn').addEventListener('input', (e) => {
    state.mbStart = Math.max(0, Math.min(65535, Number(e.target.value) || 0));
    updateModbus();
  });
  container.querySelector('#mbQtyIn').addEventListener('input', (e) => {
    state.mbQtyOrVal = Math.max(0, Math.min(65535, Number(e.target.value) || 0));
    updateModbus();
  });

  container.querySelector('#plcIpIn').addEventListener('input', (e) => {
    state.plcIp = e.target.value;
    updateSubnet();
  });
  container.querySelector('#laptopIpIn').addEventListener('input', (e) => {
    state.laptopIp = e.target.value;
    updateSubnet();
  });
  container.querySelector('#maskIn').addEventListener('change', (e) => {
    state.mask = e.target.value;
    updateSubnet();
  });

  updateModbus();
  updateSubnet();
}

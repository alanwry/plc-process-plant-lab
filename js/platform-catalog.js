/**
 * Katalog Resmi Info Platform & Daftar Seri PLC/DCS Terkini (7 Platform)
 * Dilengkapi ilustrasi hardware panel depan SVG, daftar seri aktif & legacy hingga 2026,
 * spesifikasi singkat terverifikasi, pilihan IDE, serta lokasi penggunaan di industri.
 */

import { getIdeChoices } from './ide-profiles.js';

const PLATFORM_CATALOG = [
  {
    id: 'allen_bradley',
    name: 'Allen-Bradley (Rockwell Automation)',
    origin: 'Amerika Serikat',
    featuredModel: 'ControlLogix 5580 / 5590 (1756 Chassis)',
    color: '#b91c1c',
    accentBg: '#fee2e2',
    summary: 'Sangat dominan di industri tambang besar (seperti PT Amman Mineral, Freeport), minyak & gas, serta manufaktur Amerika. Terkenal dengan arsitektur Tag-Based dan jaringan EtherNet/IP (CIP).',
    ladderStyle: 'Kontak ] [ (XIC) & ]/[ (XIO), One-Shot [ONS], Latch (L) / Unlatch (U), Blok Timer/Counter dengan pin EN & DN.',
    series: [
      { name: 'Micro800 (2080: Micro810 / 820 / 850 / 870)', tier: 'Mikro / Compact', spec: 'I/O tertanam hingga 304 DI/DO (Micro870), slot plug-in, Ethernet & Modbus TCP/RTU.', ide: 'Connected Components Workbench (CCW)', use: 'Mesin tunggal kecil, pompa utilitas, panel lokal/skid sederhana.' },
      { name: 'CompactLogix 5380 (5069-L3x)', tier: 'Menengah (DIN Rail)', spec: 'Memori 0.6–10 MB (+ varian Safety SIL3), hingga 31 modul I/O lokal 5069, Dual Gigabit Ethernet (DLR), hingga 180 node EtherNet/IP.', ide: 'Studio 5000 Logix Designer', use: 'Skid proses, crusher/conveyor menengah, mesin pengemasan & water treatment.' },
      { name: 'CompactLogix 5480 (5069-L4x)', tier: 'Menengah + Edge PC', spec: 'Berbasis 5380 dengan host Windows IoT Enterprise terintegrasi di unit yang sama.', ide: 'Studio 5000 Logix Designer', use: 'Mesin pintar dengan analitik lokal/visi industri & edge computing.' },
      { name: 'ControlLogix 5580 (1756-L8xE)', tier: 'Besar / Modular Chassis', spec: 'Memori 3–40 MB, port 1 Gb Ethernet tertanam (hingga 300 node), mendukung Redundancy & banyak modul jaringan dalam 1 rak 1756.', ide: 'Studio 5000 Logix Designer', use: 'Process plant tambang besar, lini produksi pabrik, DCS PlantPAx.' },
      { name: 'ControlLogix 5590 (1756-L9x)', tier: 'Flagship Terbaru (Gen L9)', spec: 'Performa ~2x 5580, memori 2–80 MB + memori safety terintegrasi, 2 port Ethernet tertanam, hingga 600 node EtherNet/IP & 512 motion axes.', ide: 'Studio 5000 (v38+)', use: 'Plant berskala sangat besar, migrasi modern & integrasi control + safety.' },
      { name: 'GuardLogix 5380 / 5580', tier: 'Safety PLC (SIL3 / PLe)', spec: 'Varian keselamatan fungsional terintegrasi untuk fungsi Emergency Shutdown & Safety Interlock.', ide: 'Studio 5000 Logix Designer', use: 'Sistem keselamatan mesin, conveyor safety pull-cord, dan area berbahaya.' },
      { name: 'SLC 500 / MicroLogix (Legacy)', tier: 'Legacy / Plant Lama', spec: 'File-based addressing (I:0/0, B3:0/0, T4:0). Sudah banyak dalam tahap migrasi ke CompactLogix/ControlLogix.', ide: 'RSLogix 500', use: 'Panel lama di pabrik eksisting yang masih beroperasi.' },
    ],
  },
  {
    id: 'abb',
    name: 'ABB (AC500 PLC & System 800xA DCS)',
    origin: 'Swiss / Swedia',
    featuredModel: 'ABB AC500 V3 & AC 800M (S800 I/O)',
    color: '#0b5c8e',
    accentBg: '#e6f2fa',
    summary: 'Sangat kuat di sektor pertambangan, smelter, kelistrikan (substation/MCC), semen, dan pulp & paper. Menggabungkan PLC modular AC500 dan platform DCS kelas dunia System 800xA.',
    ladderStyle: 'Standar IEC 61131-3 (%IX/%QX/%MW), kontak | | / |/| / |P|, koil ( ) / (S) / (R), blok IEC (IN/Q) & Control Module FBD/ST.',
    series: [
      { name: 'AC500-eCo V3', tier: 'Compact Ekonomis', spec: 'Kelas Basic/Standard/Pro, I/O & Ethernet/Modbus TCP terintegrasi, ekspansi S500-eCo I/O.', ide: 'ABB Automation Builder (CODESYS)', use: 'Mesin kecil–menengah, pompa booster, panel utilitas & HVAC.' },
      { name: 'AC500 V3 (PM56xx / PM585 / PM595)', tier: 'Modular Menengah–Besar', spec: 'Modular fleksibel dengan S500 I/O, HTML5 web server, PROFINET, PROFIBUS DP, Modbus TCP, OPC UA, dan EtherCAT.', ide: 'ABB Automation Builder', use: 'Conveyor tambang, crane/hoist, water treatment, dan otomasi infrastruktur.' },
      { name: 'AC500-XC (Extreme Conditions)', tier: 'Rugged / Lingkungan Ekstrem', spec: 'Lapisan pelindung khusus tahan debu, kelembapan, getaran tinggi, gas korosif, dan suhu ekstrem (-40°C s.d. +70°C).', ide: 'ABB Automation Builder', use: 'Tambang terbuka, area smelter berdebu, crane pelabuhan, dan energi surya/angin.' },
      { name: 'AC500-S (Safety PLC)', tier: 'Safety PLC (SIL3 / PLe)', spec: 'CPU & modul I/O S500-S tersertifikasi SIL 3 / PL e yang terintegrasi langsung dengan rak AC500 standar.', ide: 'ABB Automation Builder', use: 'Interlock keselamatan crane, conveyor, dan mesin proses berisiko tinggi.' },
      { name: 'AC 800M & System 800xA (DCS)', tier: 'DCS Plant & Electrical (ICSS)', spec: 'Controller redundan (PM86x/PM891), S800 I/O, hingga 12 fieldbus langsung (PROFIBUS/PROFINET/HART/FF/OPC UA) + varian High Integrity SIL3.', ide: 'Control Builder M (System 800xA)', use: 'Kendali utama process plant tambang (Mill, Flotation, Smelter) & integrasi gardu listrik.' },
    ],
  },
  {
    id: 'yokogawa',
    name: 'Yokogawa (FA-M3, STARDOM & CENTUM VP)',
    origin: 'Jepang',
    featuredModel: 'Yokogawa CENTUM VP FCS & FA-M3V',
    color: '#b45309',
    accentBg: '#fef3c7',
    summary: 'Raja keandalan di industri proses (pertambangan, smelter, migas, petrokimia, pembangkit listrik). Terkenal dengan DCS CENTUM VP (redundansi sangat tinggi) dan SIS ProSafe-RS.',
    ladderStyle: 'FA-M3 WideField3: alamat 5 digit (X00001/Y00001/I00001), kontak |↑|, blok [TMR]/[CNT]. CENTUM VP: Control Drawing PVI/PID/ST16.',
    series: [
      { name: 'FA-M3 / FA-M3V (F3SP7x)', tier: 'Modular PLC Kecepatan Tinggi', spec: 'Range-free controller kecepatan scan ultra cepat, alamat 5 digit (X/Y/I/D), dukungan multi-CPU dalam 1 rak, Modbus TCP/FL-net.', ide: 'WideField3', use: 'Otomasi mesin presisi, skid proses, dan panel kontrol cepat.' },
      { name: 'STARDOM FCN-500 / FCN-RTU / FCJ', tier: 'Autonomous Controller / RTU', spec: 'Mendukung 5 bahasa IEC 61131-3, memori ECC, konsumsi daya rendah (FCN-RTU), Modbus Master/Slave simultan, HART, PROFIBUS, FF.', ide: 'Logic Designer (STARDOM)', use: 'Stasiun pompa jauh, pipa transmisi, sumur migas, dan water distribution.' },
      { name: 'CENTUM VP (FCS AFV30 / AFV40)', tier: 'DCS Flagship Process Plant', spec: 'Pair & Spare Dual-Redundant CPU, jaringan Vnet/IP (1 Gbps redundan), modul pintar N-IO/FIO, blok standar PVI/PID/MLD/ST16.', ide: 'CENTUM VP / AD Suite', use: 'Kontrol pusat smelter, refinery, mineral processing, dan pembangkit.' },
      { name: 'ProSafe-RS / ProSafe-RS Lite', tier: 'SIS / ESD (SIL3)', spec: 'Arsitektur dual-microprocessor tersertifikasi SIL 3 (IEC 61511), terintegrasi mulus dengan layar HIS CENTUM VP via Vnet/IP.', ide: 'AD Suite / ProSafe-RS Workbench', use: 'Emergency Shutdown (ESD), Fire & Gas (F&G), dan proteksi reaktor/furnace.' },
    ],
  },
  {
    id: 'siemens',
    name: 'Siemens SIMATIC',
    origin: 'Jerman',
    featuredModel: 'SIMATIC S7-1500 (CPU 1515-2 PN)',
    color: '#0f766e',
    accentBg: '#ccfbf1',
    summary: 'Paling luas digunakan secara global di manufaktur, proses, dan infrastruktur Eropa/Asia. Semua ekosistem PLC, HMI, dan VFD terpadu dalam TIA Portal dengan PROFINET.',
    ladderStyle: 'TIA Portal: kontak | | / |/| / |P|, koil ( ) / (S) / (R), blok IEC ber-header biru dengan pin IN/PT/Q/ET.',
    series: [
      { name: 'LOGO! (8.3 / 8.4)', tier: 'Smart Logic Module', spec: '8–24 I/O, layar LCD kecil, Ethernet/Modbus TCP & cloud MQTT.', ide: 'LOGO! Soft Comfort', use: 'Panel pompa sederhana, kontrol lampu gedung, utilitas ringan.' },
      { name: 'SIMATIC S7-1200 & S7-1200 G2', tier: 'Compact PLC Modern', spec: 'PROFINET tertanam, AI 0–27648, varian Fail-Safe (F), generasi G2 membawa performa & motion lebih tinggi.', ide: 'TIA Portal (STEP 7 Basic/Pro)', use: 'Mesin OEM, panel utilitas pabrik, water treatment & conveyor kecil.' },
      { name: 'SIMATIC ET 200SP CPU', tier: 'Distributed Compact CPU', spec: 'Ukuran super ringkas dalam form-factor Remote I/O ET 200SP dengan kemampuan CPU S7-1500.', ide: 'TIA Portal', use: 'Panel kontrol sempit dan arsitektur kontrol terdistribusi.' },
      { name: 'SIMATIC S7-1500 & S7-1500F/R/H', tier: 'Modular Flagship', spec: 'Layar diagnostik di depan CPU, PROFINET IRT, OPC UA server bawaan, tersedia varian Redundant (R/H) & Fail-Safe (F).', ide: 'TIA Portal (STEP 7 Pro)', use: 'Lini manufaktur besar, process plant, dan aplikasi ketersediaan tinggi.' },
      { name: 'SIMATIC S7-300 / S7-400 (Legacy)', tier: 'Legacy / PCS 7 DCS', spec: 'Workhorse legendaris berbasis PROFIBUS/PROFINET; S7-400H masih banyak dipakai pada DCS SIMATIC PCS 7.', ide: 'SIMATIC Manager STEP 7 v5.x', use: 'Pabrik eksisting, petrokimia, dan sistem PCS 7.' },
    ],
  },
  {
    id: 'mitsubishi',
    name: 'Mitsubishi Electric MELSEC',
    origin: 'Jepang',
    featuredModel: 'MELSEC iQ-F (FX5U) & iQ-R',
    color: '#dc2626',
    accentBg: '#fee2e2',
    summary: 'Sangat dominan di pabrik manufaktur, otomotif, dan mesin OEM di Asia/Indonesia. Terkenal dengan addressing oktal X/Y pada seri FX dan kecepatan eksekusi tinggi.',
    ladderStyle: 'GX Developer/Works2: |↑| (LDP), ( Y0 ), [SET Y0]/[RST Y0], Timer ( T0 K50 ). GX Works3 mendukung juga blok IEC.',
    series: [
      { name: 'MELSEC-F FX3U / FX3G (Legacy)', tier: 'Micro / Compact Klasik', spec: 'Addressing oktal X/Y, sangat andal & banyak populasinya di pabrik lama.', ide: 'GX Works2 / GX Developer', use: 'Mesin produksi lama, konveyor paket, dan panel mesin standar.' },
      { name: 'MELSEC iQ-F (FX5U / FX5UC / FX5UJ)', tier: 'Compact Modern', spec: 'Ethernet (Modbus TCP/SLMP), RS-485, dan 2ch AI / 1ch AO sudah tertanam bawaan di CPU; kecepatan tinggi.', ide: 'GX Works3', use: 'Mesin kemasan, panel pompa/kompresor, dan otomasi menengah.' },
      { name: 'MELSEC-Q (Legacy Modular)', tier: 'Modular Klasik', spec: 'Sistem rak modular multi-CPU dengan CC-Link; banyak dipakai di lini otomotif.', ide: 'GX Works2', use: 'Lini perakitan otomotif & pabrik eksisting.' },
      { name: 'MELSEC iQ-R (R04CPU – R120CPU)', tier: 'Modular Flagship', spec: 'Arsitektur bus super cepat, mendukung CC-Link IE TSN, OPC UA, proses redundan (Process CPU), dan Safety CPU.', ide: 'GX Works3', use: 'Pabrik besar, lini otomotif modern, dan process plant berkecepatan tinggi.' },
    ],
  },
  {
    id: 'omron',
    name: 'Omron SYSMAC',
    origin: 'Jepang',
    featuredModel: 'SYSMAC NX102 / NJ501',
    color: '#1d4ed8',
    accentBg: '#dbeafe',
    summary: 'Unggul di kontrol mesin presisi, motion/robotika tersinkronisasi lewat EtherCAT, dan kemudahan pemrograman terpadu di Sysmac Studio.',
    ladderStyle: 'CX-Programmer: koil bundar, |↑|, kotak [TIM 0000 #50] & [RSET]. Sysmac Studio: blok IEC 61131-3 modern.',
    series: [
      { name: 'CP1E / CP1H / CP2E', tier: 'Micro / Compact', spec: 'I/O tertanam, port Ethernet (CP2E), pemrograman alamat CIO 0.00 / 100.00.', ide: 'CX-Programmer', use: 'Mesin kecil mandiri, konveyor sederhana, dan aplikasi edukasi.' },
      { name: 'CJ2M / CJ2H (Legacy Modular)', tier: 'Modular Klasik', spec: 'Desain tanpa backplane (rackless), mendukung EtherNet/IP & DeviceNet.', ide: 'CX-Programmer', use: 'Mesin manufaktur eksisting & panel pabrik menengah.' },
      { name: 'SYSMAC NX1P2 / NX102', tier: 'Compact Machine Controller', spec: 'Dual port EtherNet/IP + EtherCAT bawaan, OPC UA server tertanam, dukungan DB SQL langsung.', ide: 'Sysmac Studio', use: 'Mesin pengemasan cepat, lini makanan/minuman, dan integrasi IIoT.' },
      { name: 'SYSMAC NJ501 / NX701', tier: 'Flagship Motion & Robotics', spec: 'Sinkronisasi hingga 256 axis servo & robotika dalam siklus mikrodetik via EtherCAT.', ide: 'Sysmac Studio', use: 'Lini robotika, semikonduktor, dan manufaktur kecepatan ultra tinggi.' },
    ],
  },
  {
    id: 'schneider',
    name: 'Schneider Electric Modicon',
    origin: 'Prancis',
    featuredModel: 'Modicon M580 ePAC & M241',
    color: '#15803d',
    accentBg: '#dcfce7',
    summary: 'Pencipta protokol Modbus dan pelopor PLC pertama di dunia (Modicon 084). Sangat kuat di pengolahan air (WTP/WWTP), energi, migas, dan infrastruktur tambang.',
    ladderStyle: 'Standar IEC 61131-3 (%I0.0 / %Q0.0 / %MW), kontak | | / |/| / |P|, koil ( ) / (S) / (R), dan blok IEC (READ_VAR / TON).',
    series: [
      { name: 'Modicon M221', tier: 'Micro PLC', spec: 'Kompak, port Ethernet (Modbus TCP) & serial tertanam, 2 AI bawaan, software gratis.', ide: 'EcoStruxure Machine Expert - Basic', use: 'Panel pompa utilitas, mesin sederhana, dan sistem bangunan.' },
      { name: 'Modicon M241 / M251 / M262', tier: 'Machine & IIoT Controller', spec: 'Berbasis CODESYS, dual Ethernet, Modbus TCP IOScanner, OPC UA, dan MQTT/Cloud (M262).', ide: 'EcoStruxure Machine Expert', use: 'Skid proses, mesin industri, dan panel monitoring energi.' },
      { name: 'Modicon M340', tier: 'Mid-Range PAC', spec: 'Modular tangguh tanpa baterai, native Modbus TCP/CANopen/EtherNet/IP.', ide: 'EcoStruxure Control Expert (Unity Pro)', use: 'Water treatment plant, pompa distribusi, dan infrastruktur.' },
      { name: 'Modicon M580 ePAC (dan M580 Safety)', tier: 'Flagship Ethernet PAC', spec: 'Backplane berbasis Ethernet murni, Hot-Standby Redundancy, cybersecurity tertanam (Achilles/IEC 62443), varian Safety SIL3.', ide: 'EcoStruxure Control Expert', use: 'Process plant besar, tambang, migas, dan pengolahan air skala kota.' },
    ],
  },
];

let activeCatalogId = 'allen_bradley';

function renderHardwareSVG(p) {
  const accent = p.color;
  return `
    <svg viewBox="0 0 640 175" style="width:100%;height:auto;display:block;background:#f8fafc;border:1px solid var(--border-subtle);border-radius:8px;">
      <!-- DIN Rail / Chassis Backplane -->
      <rect x="20" y="72" width="600" height="32" rx="3" fill="#cbd5e1" stroke="#94a3b8" />
      <rect x="28" y="24" width="584" height="128" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2" />

      <!-- Slot 0: Power Supply -->
      <rect x="38" y="34" width="84" height="108" rx="4" fill="#334155" stroke="#475569" />
      <rect x="38" y="34" width="84" height="14" rx="3" fill="${accent}" />
      <text x="80" y="44" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">PSU 24VDC</text>
      <circle cx="54" cy="64" r="4" fill="#22c55e" />
      <text x="64" y="67" font-size="8" fill="#cbd5e1">PWR OK</text>
      <rect x="50" y="90" width="60" height="38" rx="3" fill="#0f172a" stroke="#64748b" />
      <text x="80" y="106" text-anchor="middle" font-family="monospace" font-size="8" fill="#f8fafc">+24V  0V</text>
      <text x="80" y="120" text-anchor="middle" font-family="monospace" font-size="8" fill="#94a3b8">L1  N  PE</text>

      <!-- Slot 1: CPU Module -->
      <rect x="128" y="34" width="150" height="108" rx="4" fill="#475569" stroke="#64748b" />
      <rect x="128" y="34" width="150" height="16" rx="3" fill="${accent}" />
      <text x="203" y="45" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${p.name.split(' ')[0].toUpperCase()} CPU</text>
      <!-- Status LEDs -->
      <circle cx="144" cy="64" r="3.5" fill="#22c55e" /><text x="152" y="67" font-size="7.5" fill="#f8fafc">RUN</text>
      <circle cx="182" cy="64" r="3.5" fill="#64748b" /><text x="190" y="67" font-size="7.5" fill="#cbd5e1">ERR</text>
      <circle cx="222" cy="64" r="3.5" fill="#22c55e" /><text x="230" y="67" font-size="7.5" fill="#f8fafc">I/O</text>
      <circle cx="254" cy="64" r="3.5" fill="#38bdf8" /><text x="261" y="67" font-size="7.5" fill="#f8fafc">NET</text>
      <!-- Mini Display / Keyswitch -->
      <rect x="140" y="76" width="126" height="24" rx="3" fill="#0f172a" stroke="#38bdf8" stroke-width="1" />
      <text x="203" y="91" text-anchor="middle" font-family="monospace" font-size="8.5" font-weight="700" fill="#4ade80">RUN · 192.168.10.10</text>
      <!-- Ethernet Ports -->
      <rect x="142" y="108" width="28" height="22" rx="2" fill="#0f172a" stroke="#94a3b8" />
      <text x="156" y="122" text-anchor="middle" font-size="7" fill="#cbd5e1">ETH1</text>
      <rect x="176" y="108" width="28" height="22" rx="2" fill="#0f172a" stroke="#94a3b8" />
      <text x="190" y="122" text-anchor="middle" font-size="7" fill="#cbd5e1">ETH2</text>
      <rect x="212" y="108" width="54" height="22" rx="2" fill="#1e293b" stroke="#94a3b8" />
      <text x="239" y="122" text-anchor="middle" font-size="7" fill="#facc15">RUN/REM</text>

      <!-- Slot 2..5: I/O & Comm Modules -->
      ${[
        { x: 286, title: 'DI 16ch', sub: '24 VDC', led: '#22c55e' },
        { x: 366, title: 'DO 16ch', sub: 'Relay/Tr', led: '#22c55e' },
        { x: 446, title: 'AI 8ch', sub: '4–20 mA', led: '#38bdf8' },
        { x: 526, title: 'COMM', sub: 'Fieldbus', led: '#facc15' },
      ].map((m) => `
        <rect x="${m.x}" y="34" width="74" height="108" rx="4" fill="#334155" stroke="#475569" />
        <rect x="${m.x}" y="34" width="74" height="14" rx="3" fill="#0f172a" />
        <text x="${m.x + 37}" y="44" text-anchor="middle" font-size="8" font-weight="700" fill="#f8fafc">${m.title}</text>
        <text x="${m.x + 37}" y="60" text-anchor="middle" font-size="7.5" fill="#cbd5e1">${m.sub}</text>
        ${[0, 1, 2, 3].map((r) => `
          <circle cx="${m.x + 20}" cy="${74 + r * 14}" r="3" fill="${r < 2 ? m.led : '#64748b'}" />
          <circle cx="${m.x + 54}" cy="${74 + r * 14}" r="3" fill="${r === 0 ? m.led : '#64748b'}" />
        `).join('')}
        <rect x="${m.x + 10}" y="124" width="54" height="12" rx="2" fill="#1e293b" />
        <text x="${m.x + 37}" y="133" text-anchor="middle" font-size="6.8" fill="#94a3b8">Terminal</text>
      `).join('')}

      <text x="320" y="166" text-anchor="middle" font-size="9.5" font-weight="700" fill="#475569">Ilustrasi Arsitektur Rak/Modul: ${p.featuredModel}</text>
    </svg>
  `;
}

export function mountPlatformCatalog(container, currentVendorId, onPickVendor) {
  if (PLATFORM_CATALOG.some((p) => p.id === currentVendorId) && !container.dataset.userPicked) {
    activeCatalogId = currentVendorId;
  }
  const active = PLATFORM_CATALOG.find((p) => p.id === activeCatalogId) || PLATFORM_CATALOG[0];
  const ides = getIdeChoices(active.id);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Info Platform &amp; Katalog Seri PLC / DCS</h1>
        <p>Mengenal bentuk fisik rak/CPU, daftar seri aktif hingga generasi terbaru (2025/2026) &amp; seri legacy, spesifikasi singkat, pilihan software IDE, dan tempat penggunaannya di industri.</p>
      </div>
      <button class="btn btn-sm btn-primary" id="btnActivateCatalogVendor">
        ${active.id === currentVendorId ? '✓ Platform Sedang Aktif' : `Aktifkan ${active.name.split(' ')[0]} di Seluruh Web`}
      </button>
    </div>

    <div class="surface">
      <div class="pill-tabs" style="margin-bottom:16px;">
        ${PLATFORM_CATALOG.map((p) => `
          <button class="pill-tab ${p.id === active.id ? 'active' : ''}" data-cat-id="${p.id}">
            ${p.name.split(' ')[0]}${p.id === currentVendorId ? ' ★' : ''}
          </button>
        `).join('')}
      </div>

      <div class="grid-2" style="align-items:start;gap:16px;margin-bottom:16px;">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <h2 style="margin:0;font-size:20px;">${active.name}</h2>
            <span class="tag tag-slate">${active.origin}</span>
          </div>
          <p style="font-size:13.5px;margin-bottom:10px;">${active.summary}</p>
          <div class="callout" style="margin:0 0 10px;font-size:12.5px;">
            <strong>Ciri Khas Simbol Ladder Asli:</strong><br/>${active.ladderStyle}
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--ink-muted);margin-bottom:6px;">Pilihan Software IDE Resmi:</div>
            <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6;">
              ${ides.map((i) => `<li><strong>${i.label}:</strong> ${i.note}</li>`).join('')}
            </ul>
          </div>
        </div>
        <div>
          ${renderHardwareSVG(active)}
        </div>
      </div>

      <div class="section-label">Daftar Seri ${active.name} (Aktif Terkini &amp; Legacy di Lapangan)</div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama Seri</th>
              <th>Kelas / Bentuk</th>
              <th>Spesifikasi Singkat</th>
              <th>Software IDE</th>
              <th>Tempat Penggunaan di Industri</th>
            </tr>
          </thead>
          <tbody>
            ${active.series.map((s) => `
              <tr>
                <td><strong>${s.name}</strong></td>
                <td><span class="tag tag-blue" style="white-space:nowrap;">${s.tier}</span></td>
                <td style="font-size:12.5px;">${s.spec}</td>
                <td class="mono" style="font-size:11.5px;">${s.ide}</td>
                <td style="font-size:12.5px;">${s.use}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-cat-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCatalogId = btn.dataset.catId;
      container.dataset.userPicked = '1';
      mountPlatformCatalog(container, currentVendorId, onPickVendor);
    });
  });

  container.querySelector('#btnActivateCatalogVendor').addEventListener('click', () => {
    if (typeof onPickVendor === 'function') onPickVendor(active.id);
  });
}

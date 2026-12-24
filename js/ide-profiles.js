/**
 * Profil Struktur Menu & Baris Setingan IDE Asli per Platform PLC/DCS
 * Mengacu pada struktur resmi: Studio 5000 (AB), Automation Builder / Control Builder M (ABB),
 * WideField3 / CENTUM VP (Yokogawa), TIA Portal (Siemens), GX Works3 (Mitsubishi),
 * Sysmac Studio (Omron), dan EcoStruxure Machine Expert (Schneider).
 */

export const IDE_PROFILES = {
  allen_bradley: {
    ideName: 'Studio 5000 Logix Designer',
    commReadBlock: 'MSG_RD',
    commWriteBlock: 'MSG_WR',
    defaultProtocol: 'EtherNet/IP (CIP) / Modbus TCP AOI',
    defaultPort: 44818,
    onlineMenu: 'Communications → Who Active → Go Online / Upload',
    tree: [
      { id: 'cpu', label: 'Controller Properties (1756-L8x / 5069)', desc: 'Atur Nama Controller, Slot CPU, Revision Firmware, dan IP Modul Ethernet (1756-EN2T).' },
      { id: 'io', label: 'I/O Configuration (Backplane & Ethernet)', desc: 'Tambahkan modul DI (1756-IB16), DO (1756-OB16), AI (1756-IF8), dan VFD PowerFlex via file EDS.' },
      { id: 'comm', label: 'Ethernet / MSG & Produced-Consumed', desc: 'Konfigurasi alamat IP, Subnet Mask, serta jalur Path instruksi MSG (mis. 1, 2, 2, 192.168.10.40) atau Modbus TCP Client AOI.' },
      { id: 'prog', label: 'Tasks → MainTask → MainProgram → MainRoutine', desc: 'Tempat menulis Ladder Diagram (RLL), Function Block (FBD), Structured Text (ST), dan memanggil AOI (mis. P_Motor).' },
      { id: 'online', label: 'Who Active → Go Online / Monitor Tags', desc: 'Pilih driver FactoryTalk Linx / RSLinx, klik controller, lalu klik Go Online (jangan klik Download saat plant jalan!).' },
    ],
  },
  abb: {
    ideName: 'ABB Automation Builder (AC500) / Control Builder M (800xA)',
    commReadBlock: 'ETH_MOD_RD',
    commWriteBlock: 'ETH_MOD_WR',
    defaultProtocol: 'Modbus TCP / PROFINET / PROFIBUS DP',
    defaultPort: 502,
    onlineMenu: 'Online → Login (Alt+F8) · Control Builder M: Online Analysis',
    tree: [
      { id: 'cpu', label: 'PLC_AC500 (PM5xx) / AC 800M (PM8xx)', desc: 'Atur parameter CPU, siklus Task (Cyclic 20–100 ms), dan memori retentive.' },
      { id: 'io', label: 'Onboard_IO / S500_IO (atau S800 I/O)', desc: 'Mapping kanal fisik ke alamat %IX0.0, %QX0.0, %IW0 (0–27648) atau variabel Control Module di 800xA.' },
      { id: 'comm', label: 'ETH1 → IP Config / Modbus_TCP / PROFINET', desc: 'Set IP Address & Subnet pada port ETH1, aktifkan Modbus TCP Client/Server (Port 502) atau import GSDML untuk PROFINET.' },
      { id: 'prog', label: 'Application → PLC_PRG (LD / FBD / ST)', desc: 'Edit blok program standar IEC 61131-3 berbasis CODESYS (AC500) atau Control Module (Control Builder M).' },
      { id: 'online', label: 'Online → Login (Monitor) / Boot Application', desc: 'Login untuk memantau aliran daya real-time. Untuk simpan permanen di AC500, buat Boot Application setelah uji.' },
    ],
  },
  yokogawa: {
    ideName: 'Yokogawa WideField3 (FA-M3) / CENTUM VP',
    commReadBlock: 'MB_RD',
    commWriteBlock: 'MB_WR',
    defaultProtocol: 'Modbus TCP (Port 502) / Vnet/IP',
    defaultPort: 502,
    onlineMenu: 'Online → Connect → Monitor Mode (FA-M3) · FCS Test (CENTUM)',
    tree: [
      { id: 'cpu', label: 'Configuration → Slot 01 CPU (F3SP7x)', desc: 'Atur konfigurasi rack, scan watchdog, dan alokasi register D / internal relay I.' },
      { id: 'io', label: 'I/O Module Table (Slot 03 DI / Slot 04 DO / AI)', desc: 'Penomoran otomatis 5 digit mengikuti nomor Slot: mis. X00001, Y00001, dan register analog D0100.' },
      { id: 'comm', label: 'Ethernet Module (F3LE01 / ALE111 CENTUM)', desc: 'Set IP Address, Subnet Mask, Port 502 (Modbus TCP), dan tabel pemetaan register tujuan (Holding Register 4xxxx).' },
      { id: 'prog', label: 'Blocks → Main Ladder / Tag Name Definition', desc: 'Tulis Ladder Diagram dengan nama tag (Common Tag) agar mudah dibaca tim maintenance di lapangan.' },
      { id: 'online', label: 'Online → Connect & Monitor (Read from CPU)', desc: 'Sambungkan lewat Ethernet/USB lalu pilih Monitor untuk melihat status bit menyala tanpa mengubah program CPU.' },
    ],
  },
  siemens: {
    ideName: 'Siemens TIA Portal (STEP 7)',
    commReadBlock: 'MB_CLIENT',
    commWriteBlock: 'MB_WRITE',
    defaultProtocol: 'PROFINET IO / Modbus TCP (MB_CLIENT)',
    defaultPort: 502,
    onlineMenu: 'Online → Go online → Monitoring on/off (Ikon Kacamata)',
    tree: [
      { id: 'cpu', label: 'Device configuration → CPU S7-1200 / S7-1500', desc: 'Atur Startup mode, System & Clock Memory bits (mis. Clock_1Hz untuk polling komunikasi!).' },
      { id: 'io', label: 'Device view → Modul DI/DO/AI & PLC Tags', desc: 'Cek alamat byte/bit (I0.0, Q0.0, IW64) dan beri nama simbolik pada Default tag table.' },
      { id: 'comm', label: 'PROFINET Interface [X1] → IP & Device Name', desc: 'Set IP Address, Subnet Mask, PROFINET Device Name (wajib persis!), dan blok MB_CLIENT (Port 502) untuk Modbus TCP.' },
      { id: 'prog', label: 'Program blocks → Main [OB1] / FB / DB', desc: 'Susun rangkaian di OB1 atau pisahkan per mesin dalam Function Block (FB) dengan Instance Data Block (DB).' },
      { id: 'online', label: 'Go online → Monitor all / Watch and force tables', desc: 'Aktifkan ikon Kacamata untuk melihat garis hijau real-time, dan pakai Watch Table untuk memantau nilai analog.' },
    ],
  },
  mitsubishi: {
    ideName: 'Mitsubishi GX Works3 (MELSEC FX5U / iQ-R)',
    commReadBlock: 'MODBUS_RD',
    commWriteBlock: 'MODBUS_WR',
    defaultProtocol: 'Modbus/TCP / SLMP / CC-Link IE',
    defaultPort: 502,
    onlineMenu: 'Online → Monitor → Start Monitoring (F3)',
    tree: [
      { id: 'cpu', label: 'Parameter → CPU Parameter', desc: 'Atur Watchdog Timer, area memori Latch (Retentive), dan pengaturan operasi CPU.' },
      { id: 'io', label: 'Module Configuration & Global Label', desc: 'Cek urutan alamat oktal X0–X7, X10–X17 dan Y0–Y7, serta buat Global Label untuk nama tag.' },
      { id: 'comm', label: 'Module Parameter → Ethernet Port (Modbus/TCP)', desc: 'Atur IP Address, Subnet Mask, aktifkan Simple PLC Communication atau Modbus/TCP Connection (Port 502).' },
      { id: 'prog', label: 'Program → Scan → Main (Ladder / ST)', desc: 'Tulis ladder program; tekan F4 (Convert/Rebuild) setiap selesai mengedit rung sebelum simulasi/tulis.' },
      { id: 'online', label: 'Online → Read from PLC / Start Monitoring (F3)', desc: 'Selalu Read from PLC dulu untuk backup sebelum mengedit. Gunakan Device/Buffer Memory Batch Monitor untuk cek D-Register.' },
    ],
  },
  omron: {
    ideName: 'Omron Sysmac Studio / CX-Programmer',
    commReadBlock: 'NX_MB_RD',
    commWriteBlock: 'NX_MB_WR',
    defaultProtocol: 'EtherNet/IP / Modbus TCP / FINS',
    defaultPort: 502,
    onlineMenu: 'Controller → Online (Ctrl+W) → Monitor',
    tree: [
      { id: 'cpu', label: 'Configurations and Setup → Controller Setup', desc: 'Atur Primary Periodic Task (mis. 4 ms / 10 ms) dan perilaku Startup.' },
      { id: 'io', label: 'I/O Map (CIO 0.00 / 100.00 / EtherCAT)', desc: 'Petakan terminal fisik I/O ke variabel global agar program lebih rapi dan mudah di-debug.' },
      { id: 'comm', label: 'Built-in EtherNet/IP Port Settings', desc: 'Set IP Address, Subnet Mask, Tag Data Links (EtherNet/IP), atau Socket Services untuk Modbus TCP (Port 502).' },
      { id: 'prog', label: 'Programming → POUs → Programs → Section0', desc: 'Tulis Ladder/ST pada POU; gunakan Global Variables untuk data lintas section.' },
      { id: 'online', label: 'Controller → Online (Ctrl+W) & Watch Tab Page', desc: 'Masuk mode Online untuk memantau arus hijau dan cek nilai register D di Watch Tab.' },
    ],
  },
  schneider: {
    ideName: 'Schneider EcoStruxure Machine Expert / Control Expert',
    commReadBlock: 'READ_VAR',
    commWriteBlock: 'WRITE_VAR',
    defaultProtocol: 'Modbus TCP (IOScanner / READ_VAR)',
    defaultPort: 502,
    onlineMenu: 'Online → Login (Alt+F8) / Animation Table',
    tree: [
      { id: 'cpu', label: 'Devices Tree → MyController (M221/M241/M580)', desc: 'Atur Mast Task (Cyclic), konfigurasi memori %M/%MW, dan keamanan akses controller.' },
      { id: 'io', label: 'Embedded_IO → I/O Mapping (%I0.0 / %Q0.0)', desc: 'Mapping kanal fisik DI/DO/AI ke alamat IEC (%I, %Q, %IW) beserta filter input debounce.' },
      { id: 'comm', label: 'Ethernet_1 → IP Config & Modbus TCP IOScanner', desc: 'Atur IP/Subnet, tambahkan perangkat Modbus TCP (VFD Altivar / Power Meter) di IOScanner atau pakai blok READ_VAR/WRITE_VAR.' },
      { id: 'prog', label: 'Application → POU (Ladder / FBD / ST)', desc: 'Susun rung Ladder di POU dan panggil dari Mast Task.' },
      { id: 'online', label: 'Online → Login & Animation Table', desc: 'Login untuk monitoring real-time dan pakai Animation Table untuk membaca/memaksa nilai register %MW.' },
    ],
  },
};

export const IDE_CHOICES = {
  mitsubishi: [
    { id: 'gxworks3', label: 'GX Works3 (FX5U / iQ-R)', note: 'IDE modern Mitsubishi mendukung Structured Ladder & FBD/LD, Built-in Ethernet, dan Global Label.' },
    { id: 'gxworks2', label: 'GX Works2 (FX3U / Q / L)', note: 'IDE klasik sangat populer di pabrik; simbol Timer/Counter berbentuk kurung lebar ( T0 K50 ) dan [SET]/[RST].' },
    { id: 'gxdev', label: 'GX Developer (Legacy FX / A)', note: 'IDE generasi lawas untuk mesin lama; tampilan ladder sederhana berbasis instruksi kurung & kotak.' },
  ],
  siemens: [
    { id: 'tiaportal', label: 'TIA Portal (S7-1200 / S7-1500)', note: 'Totally Integrated Automation: satu software untuk PLC, HMI WinCC, dan VFD Sinamics; blok IEC ber-header biru.' },
    { id: 'step7', label: 'SIMATIC Manager STEP 7 v5.x (S7-300/400)', note: 'IDE klasik yang masih banyak dipakai di plant eksisting & sistem DCS PCS 7.' },
  ],
  allen_bradley: [
    { id: 'studio5000', label: 'Studio 5000 Logix Designer (5580/5590/5380)', note: 'IDE utama ControlLogix & CompactLogix modern; simbol ] [ , ]/[ , (L)/(U) , [ONS] , dan blok Timer EN/DN.' },
    { id: 'rslogix5000', label: 'RSLogix 5000 (Legacy ControlLogix v20)', note: 'Versi sebelum berganti nama menjadi Studio 5000; antarmuka & simbol ladder hampir identik.' },
    { id: 'rslogix500', label: 'RSLogix 500 (SLC 500 / MicroLogix)', note: 'Untuk PLC lawas SLC 500 / MicroLogix; memakai file-based addressing (I:0/0, O:0/0, B3:0/0, T4:0).' },
    { id: 'ccw', label: 'Connected Components Workbench / CCW (Micro800)', note: 'Software gratis Rockwell khusus seri Micro810/820/850/870 (gaya IEC 61131-3).' },
  ],
  abb: [
    { id: 'autobuilder', label: 'ABB Automation Builder (AC500 · CODESYS)', note: 'IDE PLC AC500/eCo/XC/S berbasis CODESYS IEC 61131-3 (%IX/%QX/%MW).' },
    { id: 'cbm', label: 'Control Builder M (System 800xA · AC 800M)', note: 'IDE DCS ABB System 800xA untuk controller AC 800M & S800 I/O (berbasis Control Module & FBD/ST).' },
  ],
  yokogawa: [
    { id: 'widefield3', label: 'WideField3 (FA-M3 / FA-M3V PLC)', note: 'IDE khusus PLC Yokogawa FA-M3 dengan alamat 5 digit (X00001/Y00001/I00001) dan blok [TMR]/[CNT].' },
    { id: 'centumvp', label: 'CENTUM VP Engineering / AD Suite (DCS)', note: 'Engineering suite DCS CENTUM VP (FCS, Control Drawing PVI/PID/ST16, HIS Graphics).' },
    { id: 'logicdesigner', label: 'Logic Designer (STARDOM FCN / FCJ)', note: 'IDE berbasis IEC 61131-3 untuk Autonomous Controller STARDOM FCN-500 / FCN-RTU.' },
  ],
  omron: [
    { id: 'sysmac', label: 'Sysmac Studio (NX / NJ Series)', note: 'IDE terpadu modern Omron untuk mesin cepat (EtherCAT + EtherNet/IP) dengan blok IEC 61131-3.' },
    { id: 'cxp', label: 'CX-Programmer (CP1 / CJ2 / CS1)', note: 'IDE klasik Omron; memakai koil bundar, [TIM 0000 #50], [CNT], dan [SET]/[RSET].' },
  ],
  schneider: [
    { id: 'machine_expert', label: 'EcoStruxure Machine Expert (M241/M251/M262)', note: 'IDE berbasis CODESYS untuk PLC mesin & IIoT Schneider (Modbus TCP, OPC UA).' },
    { id: 'control_expert', label: 'EcoStruxure Control Expert / Unity Pro (M340/M580)', note: 'IDE kelas proses & tambang untuk PAC Modicon M340 & M580 ePAC.' },
    { id: 'machine_basic', label: 'EcoStruxure Machine Expert - Basic (M221)', note: 'Software ringan & gratis khusus PLC mikro Modicon M221.' },
  ],
};

export function getIdeChoices(vendorId) {
  return IDE_CHOICES[vendorId] || IDE_CHOICES.mitsubishi;
}

export function getIdeProfile(vendorId) {
  return IDE_PROFILES[vendorId] || IDE_PROFILES.mitsubishi;
}

export function sameSubnet24(ip1, ip2, mask = '255.255.255.0') {
  const parse = (s) => {
    const p = String(s || '').trim().split('.').map(Number);
    if (p.length !== 4 || p.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return null;
    return ((p[0] << 24) >>> 0) + ((p[1] << 16) >>> 0) + ((p[2] << 8) >>> 0) + (p[3] >>> 0);
  };
  const a = parse(ip1);
  const b = parse(ip2);
  const m = parse(mask);
  if (a === null || b === null || m === null) return { valid: false, ok: false, reason: 'Format IP tidak valid' };
  if (a === b) return { valid: true, ok: false, reason: 'Konflik IP (IP PLC = IP Target!)' };
  const same = ((a & m) >>> 0) === ((b & m) >>> 0);
  return { valid: true, ok: same, reason: same ? 'Satu Subnet (Terhubung)' : 'Beda Subnet (Timeout!)' };
}

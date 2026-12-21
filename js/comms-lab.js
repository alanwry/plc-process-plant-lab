/**
 * Lab Komunikasi Industri (TCP/IP, Modbus TCP/RTU, PROFINET, EtherNet/IP, OPC UA, HART, CC-Link)
 * Dilengkapi Modbus TCP Frame Builder & Checker Subnet IP Laptop ↔ PLC.
 */

import { getVendor } from './plc-vendors.js';

const PROTOCOLS = [
  {
    id: 'tcpip',
    name: 'TCP/IP & Industrial Ethernet',
    layer: 'Fondasi Jaringan (Layer 3/4)',
    media: 'Kabel Cat6 / Fiber Optic (Ring Topology)',
    port: 'Dasar semua protokol Ethernet',
    vendors: ['mitsubishi', 'siemens', 'omron', 'schneider', 'allen_bradley'],
    usage: 'Menghubungkan PLC, HMI, SCADA Server, Switch Managed, dan laptop engineering dalam satu jaringan plant.',
    keyPoints: [
      'Pastikan IP laptop berada pada satu subnet yang sama dengan PLC (mis. PLC 192.168.10.10/24 → Laptop 192.168.10.50/24).',
      'Gunakan perintah ping & arp -a di Command Prompt sebagai langkah pertama troubleshooting koneksi.',
      'Di process plant besar, jaringan OT (kontrol) dipisah dengan VLAN/firewall dari jaringan IT kantor demi keamanan.',
    ],
  },
  {
    id: 'modbus',
    name: 'Modbus TCP & RTU (RS-485)',
    layer: 'Terbuka / Universal',
    media: 'Ethernet (TCP) atau Twisted Pair RS-485 (RTU)',
    port: 'TCP Port 502',
    vendors: ['schneider', 'mitsubishi', 'omron', 'siemens', 'allen_bradley'],
    usage: 'Paling sering dipakai untuk membaca Power Meter, VFD/Inverter, Sensor Suhu, dan integrasi antar PLC beda merek.',
    keyPoints: [
      '4 area memori klasik: 0x Coils (DO), 1x Discrete Inputs (DI), 3x Input Registers (AI), 4x Holding Registers (Read/Write 16-bit).',
      'Untuk RS-485 (Modbus RTU): samakan Baudrate (mis. 9600/19200), Parity (Even/None), Stop Bit, dan pasang resistor terminasi 120 Ω di ujung kabel.',
      'Hati-hati offset alamat: alamat 40001 di dokumentasi sering ditulis sebagai index 0 di request frame.',
    ],
  },
  {
    id: 'profinet',
    name: 'PROFINET (dan PROFIBUS)',
    layer: 'Real-Time Industrial Ethernet',
    media: 'Ethernet (RJ45 / M12 Hijau)',
    port: 'UDP/RT + TCP (EtherType 0x8892)',
    vendors: ['siemens'],
    usage: 'Standar utama ekosistem Siemens S7-1200/S7-1500 untuk komunikasi cepat ke Remote I/O ET200, VFD Sinamics, dan HMI.',
    keyPoints: [
      'PROFINET membutuhkan "Device Name" yang persis sama dengan konfigurasi TIA Portal (bukan hanya IP address!).',
      'File GSDML wajib di-import jika menghubungkan perangkat pihak ketiga (mis. flowmeter atau valve positioner).',
      'PROFIBUS DP adalah pendahulunya (serial RS-485 ungu) yang masih banyak ditemui di plant lama.',
    ],
  },
  {
    id: 'ethernetip',
    name: 'EtherNet/IP (CIP)',
    layer: 'Real-Time Industrial Ethernet',
    media: 'Ethernet (Cat6 / Fiber Optic)',
    port: 'TCP 44818 (Explicit) · UDP 2222 (I/O)',
    vendors: ['allen_bradley', 'omron', 'schneider'],
    usage: 'Sangat dominan di tambang besar (Rockwell ControlLogix/CompactLogix & Omron NX) untuk I/O cepat, VFD PowerFlex, dan SCADA.',
    keyPoints: [
      'Menggunakan file EDS (Electronic Data Sheet) agar PLC mengenali parameter perangkat baru.',
      'Membedakan Implicit Messaging (data I/O siklis super cepat via UDP 2222) dan Explicit Messaging (baca/tulis parameter sesuai permintaan).',
      'Cocok untuk topologi DLR (Device Level Ring) agar sistem tetap jalan jika satu kabel Ethernet putus.',
    ],
  },
  {
    id: 'opcua',
    name: 'OPC UA',
    layer: 'OT ↔ IT / SCADA / Historian',
    media: 'Ethernet (TCP/IP)',
    port: 'TCP Port 4840',
    vendors: ['siemens', 'allen_bradley', 'omron', 'schneider', 'mitsubishi'],
    usage: 'Menghubungkan PLC/DCS ke SCADA, Historian (pencatatan tren produksi), dashboard KPI, dan sistem MES secara aman.',
    keyPoints: [
      'Tidak seperti protokol klasik, OPC UA memiliki enkripsi bawaan dan autentikasi sertifikat.',
      'Struktur tag bersifat hierarkis dan mudah di-browse langsung dari klien SCADA/Ignition/Kepware.',
      'Lebih cocok untuk pertukaran data monitoring/historian daripada kontrol interlock super cepat (<10 ms).',
    ],
  },
  {
    id: 'hart',
    name: 'HART & CC-Link',
    layer: 'Instrumen Lapangan & Vendor',
    media: 'Kabel 4–20 mA (HART) / Kabel Khusus (CC-Link)',
    port: 'Analog superimposed / Fieldbus',
    vendors: ['mitsubishi', 'siemens', 'allen_bradley', 'schneider', 'omron'],
    usage: 'HART menumpangkan data digital diagnostik di atas kabel 4–20 mA transmitter. CC-Link umum dipakai pada PLC Mitsubishi.',
    keyPoints: [
      'Dengan HART communicator, teknisi instrumen bisa melihat range sensor, suhu elektronik, dan kode error tanpa memutus loop 4–20 mA.',
      'CC-Link IE Field/Basic dipakai Mitsubishi untuk menghubungkan Remote I/O dan servo dengan latensi rendah.',
      'Di area process plant, HART sangat membantu membedakan antara error mekanis dan error transmitter.',
    ],
  },
];

const state = {
  activeProto: 'tcpip',
  // Modbus builder
  mbUnit: 1,
  mbFc: 3, // 1=Read Coils, 3=Read Holding Reg, 6=Write Single Reg, 16=Write Multi Reg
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

function buildModbusTcpFrame() {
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
    desc = `Membaca ${state.mbQtyOrVal} Coil (0x) mulai alamat offset ${state.mbStart} (referensi 0${String(state.mbStart + 1).padStart(4, '0')}).`;
  } else if (state.mbFc === 3) {
    pduBytes = [0x03, startHi, startLo, valHi, valLo];
    desc = `Membaca ${state.mbQtyOrVal} Holding Register (4x) mulai offset ${state.mbStart} (referensi ${40001 + state.mbStart}).`;
  } else if (state.mbFc === 6) {
    pduBytes = [0x06, startHi, startLo, valHi, valLo];
    desc = `Menulis nilai ${state.mbQtyOrVal} ke 1 Holding Register di offset ${state.mbStart} (referensi ${40001 + state.mbStart}).`;
  } else {
    pduBytes = [0x10, startHi, startLo, 0x00, 0x01, 0x02, valHi, valLo];
    desc = `Menulis 1 nilai (${state.mbQtyOrVal}) memakai FC16 Write Multiple Registers ke offset ${state.mbStart} (${40001 + state.mbStart}).`;
  }

  const lengthField = 1 + pduBytes.length; // Unit ID + PDU
  const mbap = [
    toHex(txId, 4).slice(0, 2), toHex(txId, 4).slice(2),
    toHex(protoId, 4).slice(0, 2), toHex(protoId, 4).slice(2),
    toHex(lengthField, 4).slice(0, 2), toHex(lengthField, 4).slice(2),
    toHex(state.mbUnit),
  ];
  const pdu = pduBytes.map((b) => toHex(b));
  return { mbap, pdu, desc };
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
  const same = netA === netB;
  const duplicate = ai === bi;
  return {
    valid: true,
    same,
    duplicate,
    netA: intToIp(netA),
    netB: intToIp(netB),
    bcast: intToIp(bcast),
  };
}

export function mountCommsLab(container, vendorId) {
  const v = getVendor(vendorId);
  const active = PROTOCOLS.find((p) => p.id === state.activeProto) || PROTOCOLS[0];

  const protoMap = {
    mitsubishi: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (Holding Reg)`,
    siemens: `Register Modbus ↔ ${v.shortName}: DB1.DBW0 / ${v.addr.word(50)}`,
    omron: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (Data Memory)`,
    schneider: `Register Modbus ↔ ${v.shortName}: ${v.addr.word(100)} (offset 100)`,
    allen_bradley: `Register Modbus ↔ ${v.shortName}: INT Array Tag (mis. MB_Data[0])`,
  };

  container.innerHTML = `
    <div class="page-header">
      <h1>Komunikasi Industri &amp; Jaringan Plant</h1>
      <p>Memahami protokol yang paling sering menghubungkan PLC <strong>${v.name}</strong> dengan Remote I/O, VFD, power meter, HMI, dan SCADA di area <em>process plant</em>.</p>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">1. Peta Protokol Utama</div>
          <div class="surface-subtitle">Klik salah satu protokol untuk melihat fungsi lapangan dan tips troubleshooting-nya.</div>
        </div>
        <span class="tag tag-blue">Vendor Aktif: ${v.shortName}</span>
      </div>

      <div class="pill-tabs" style="margin-bottom:16px;">
        ${PROTOCOLS.map((p) => {
          const isMatch = p.vendors.includes(v.id) && p.id !== 'tcpip' && p.id !== 'opcua' && p.id !== 'hart';
          return `<button class="pill-tab ${p.id === active.id ? 'active' : ''}" data-proto="${p.id}">
            ${p.name.split(' ')[0]}${isMatch ? ' ★' : ''}
          </button>`;
        }).join('')}
      </div>

      <div class="grid-2">
        <div>
          <h3 style="font-size:18px;margin-bottom:4px;">${active.name}</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="tag tag-slate">${active.layer}</span>
            <span class="tag tag-blue mono">${active.port}</span>
          </div>
          <p style="margin-bottom:10px;">${active.usage}</p>
          <div style="font-size:12.5px;color:var(--ink-muted);"><strong>Media fisik:</strong> ${active.media}</div>
        </div>
        <div class="callout" style="margin:0;">
          <strong>Catatan Lapangan:</strong>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;">
            ${active.keyPoints.map((pt) => `<li style="margin-bottom:5px;">${pt}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="table-wrap" style="margin-top:16px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Protokol</th>
              <th>Port / Standar</th>
              <th>Media</th>
              <th>Penggunaan Umum di Process Plant</th>
            </tr>
          </thead>
          <tbody>
            ${PROTOCOLS.map((p) => `
              <tr class="${p.id === active.id ? 'active-vendor-row' : ''}" style="cursor:pointer;" data-proto="${p.id}">
                <td><strong>${p.name}</strong></td>
                <td class="mono" style="font-size:12px;">${p.port}</td>
                <td style="font-size:12px;">${p.media}</td>
                <td style="font-size:12px;">${p.usage}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2" style="margin-top:16px;align-items:start;">
      <!-- Modbus TCP Frame Builder -->
      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">2. Modbus TCP Frame Explorer</div>
            <div class="surface-subtitle">${protoMap[v.id]}</div>
          </div>
        </div>

        <div class="grid-2" style="gap:10px;margin-bottom:12px;">
          <div>
            <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Function Code (FC)</label>
            <select id="mbFcSel" class="num-input">
              <option value="1" ${state.mbFc === 1 ? 'selected' : ''}>FC01 — Read Coils (0x)</option>
              <option value="3" ${state.mbFc === 3 ? 'selected' : ''}>FC03 — Read Holding Reg (4x)</option>
              <option value="6" ${state.mbFc === 6 ? 'selected' : ''}>FC06 — Write Single Reg</option>
              <option value="16" ${state.mbFc === 16 ? 'selected' : ''}>FC16 — Write Multi Reg</option>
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
            <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)" id="mbQtyLabel">${state.mbFc === 1 || state.mbFc === 3 ? 'Jumlah Register' : 'Nilai Tulis (INT)'}</label>
            <input type="number" id="mbQtyIn" class="num-input" min="0" max="65535" value="${state.mbQtyOrVal}" />
          </div>
        </div>

        <div id="mbFrameOut"></div>
      </div>

      <!-- Subnet & IP Checker -->
      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">3. Cek Subnet IP (Laptop ↔ PLC)</div>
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
            <option value="255.255.255.0" ${state.mask === '255.255.255.0' ? 'selected' : ''}>255.255.255.0 (/24)</option>
            <option value="255.255.0.0" ${state.mask === '255.255.0.0' ? 'selected' : ''}>255.255.0.0 (/16)</option>
            <option value="255.255.255.128" ${state.mask === '255.255.255.128' ? 'selected' : ''}>255.255.255.128 (/25)</option>
          </select>
        </div>

        <div id="subnetOut"></div>
      </div>
    </div>
  `;

  function updateModbus() {
    const { mbap, pdu, desc } = buildModbusTcpFrame();
    container.querySelector('#mbQtyLabel').textContent =
      state.mbFc === 1 || state.mbFc === 3 ? 'Jumlah Register / Coil' : 'Nilai Tulis (INT)';
    container.querySelector('#mbFrameOut').innerHTML = `
      <div class="code-block" style="font-size:12px;line-height:1.8;">MBAP Header (7 byte): ${mbap.join(' ')}
PDU Payload (${pdu.length} byte): ${pdu.join(' ')}</div>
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

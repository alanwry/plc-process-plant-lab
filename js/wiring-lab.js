/**
 * Lab Wiring: Ladder <-> Kabel Asli di Panel
 * Menjelaskan hubungan simbol kontak/koil di ladder dengan wiring fisik alat lapangan
 * (NO/NC, E-Stop, Overload, Limit switch, Proximity PNP/NPN, kontaktor, lampu, solenoid).
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG } from './ladder-renderer.js';

const RED = '#dc2626';
const BLUE = '#2563eb';
const GREY = '#94a3b8';

const INPUT_DEVICES = {
  start: {
    kind: 'switch', name: 'Tombol START (Pushbutton NO)', phys: 'NO', awam: 'Tombol hijau: ditekan baru nyambung',
    terms: '13 – 14', actLabel: 'Tekan', tag: 'PB_Start', recLadder: 'NO',
    tip: 'Dari luar tombol tampak "terbuka" saat tidak ditekan. Ditekan → kontak menutup → arus mengalir ke input PLC → bit = 1.',
    broken: 'Kabel putus: tombol tidak pernah bisa menyalakan. Aman, mesin tidak bisa jalan sendiri.',
  },
  stop: {
    kind: 'switch', name: 'Tombol STOP (Pushbutton NC)', phys: 'NC', awam: 'Tombol merah: normalnya nyambung, ditekan baru putus',
    terms: '11 – 12', actLabel: 'Tekan', tag: 'PB_Stop', recLadder: 'NO',
    tip: 'Kontak fisik NC → saat idle ada arus → bit = 1. Di ladder dipakai kontak NO (XIC) supaya "bit 1 = kondisi sehat". Ditekan atau kabel putus → bit 0 → mesin berhenti.',
    broken: 'Kabel putus = sama seperti STOP ditekan, mesin berhenti. Inilah yang disebut fail-safe.',
  },
  estop: {
    kind: 'switch', name: 'Emergency Stop (NC, kunci mekanis)', phys: 'NC', awam: 'Jamur merah darurat: ditekan lalu terkunci, harus diputar untuk reset',
    terms: '11 – 12 (dan 21 – 22 untuk kanal ke-2)', actLabel: 'Tekan', tag: 'ESTOP', recLadder: 'NO',
    tip: 'Selalu NC. Pada sistem safety sungguhan E-Stop memakai 2 kanal dan safety relay (bukan hanya input PLC biasa), tetapi prinsip NC fail-safe sama.',
    broken: 'Kabel putus = dianggap E-Stop ditekan. Mesin tidak bisa dihidupkan sampai kabel diperbaiki, ini disengaja.',
  },
  overload: {
    kind: 'switch', name: 'Thermal Overload Relay (kontak bantu 95–96 NC)', phys: 'NC', awam: 'Pengaman panas motor: bila motor kepanasan/arus berlebih, kontak 95–96 terbuka',
    terms: '95 – 96 (NC) dan 97 – 98 (NO)', actLabel: 'Trip (overload)', tag: 'OL_Motor', recLadder: 'NO',
    tip: 'Pakai 95–96 (NC) agar kabel putus pun terdeteksi sebagai trip. Kontak 97–98 (NO) biasanya dipakai untuk lampu/alarm trip.',
    broken: 'Kabel putus dianggap overload trip, mesin berhenti dan operator tahu ada masalah.',
  },
  limit: {
    kind: 'switch', name: 'Limit Switch / Level Float (NO)', phys: 'NO', awam: 'Saklar posisi: tertekan oleh benda/pelampung baru nyambung',
    terms: '13 – 14 (NO) atau 11 – 12 (NC)', actLabel: 'Tertekan', tag: 'LS_Chute', recLadder: 'NO',
    tip: 'Pilih NO atau NC sesuai kebutuhan keselamatan: sensor "high-high level" biasanya NC agar putus kabel = alarm.',
    broken: 'Kabel putus terbaca "tidak aktif". Untuk sinyal penting ganti memakai kontak NC.',
  },
  prox: {
    kind: 'prox', name: 'Proximity Sensor 3 kabel (induktif)', phys: 'NO', awam: 'Sensor logam tanpa sentuh: deteksi besi saat dekat',
    terms: 'Coklat (+24V), Biru (0V), Hitam (sinyal)', actLabel: 'Ada logam', tag: 'PX_Roller', recLadder: 'NO',
    tip: 'Jenis PNP mengeluarkan +24V di kabel hitam saat mendeteksi. NPN menarik kabel hitam ke 0V. Pilih mode COM input yang cocok.',
    broken: 'Kabel hitam putus = sensor "buta". Cek LED di badan sensor dulu untuk memisahkan masalah sensor vs kabel.',
  },
};

const OUTPUT_DEVICES = {
  contactor: {
    name: 'Kontaktor Motor (koil A1–A2)', awam: 'Relay besar: koil dialiri listrik → kontak utama menutup → motor jalan',
    terms: 'A1 – A2 (koil), 1/L1 – 2/T1, 3/L2 – 4/T2, 5/L3 – 6/T3 (kontak utama), 13–14 (NO bantu)',
    tip: 'Output PLC hanya menyalakan koil (daya kecil). Daya motor lewat kontak utama kontaktor. Jangan menyambung motor langsung ke output PLC.',
  },
  lamp: {
    name: 'Lampu Indikator Panel', awam: 'Lampu hijau RUN / merah TRIP di pintu panel',
    terms: 'X1 – X2',
    tip: 'Lampu LED 24V bisa langsung ke output transistor. Lampu 220V butuh output relay atau relay interposing.',
  },
  solenoid: {
    name: 'Solenoid Valve (koil)', awam: 'Katup yang dibuka pakai magnet listrik',
    terms: 'Koil 1 – 2 (konektor DIN 43650)',
    tip: 'Beban induktif DC wajib memakai dioda flyback (atau varistor untuk AC) agar kontak output PLC tidak cepat rusak.',
  },
};

const VENDOR_TERMS = {
  mitsubishi: { inCom: 'S/S', outCom: 'COM1', inLabel: 'Terminal S/S (common input)', note: 'Pada Mitsubishi FX, istilah "sink/source" kebalikan dari vendor lain. Jangan hafal namanya, ikuti gambar: kabel S/S ke 0V atau +24V sesuai kebutuhan sensor.' },
  siemens: { inCom: '1M', outCom: '1L / L+', inLabel: 'Terminal 1M (common input)', note: 'Siemens S7-1200 DI: 1M ke 0V (M) untuk sensor PNP, atau ke +24V untuk sensor NPN. Cek manual tipe modul.' },
  omron: { inCom: 'COM', outCom: 'COM', inLabel: 'Terminal COM input', note: 'Omron: banyak tipe input DC bisa dipilih polaritas COM-nya. Lihat label di CPU/modul.' },
  schneider: { inCom: 'COM0', outCom: 'COM0 (out)', inLabel: 'Terminal COM0 input', note: 'Schneider Modicon M221/M241: pilih COM sesuai sink/source modul. Lihat diagram di sisi unit.' },
  allen_bradley: { inCom: 'COM', outCom: 'VAC/VDC', inLabel: 'Terminal COM input', note: 'Allen-Bradley Micro800/CompactLogix/ControlLogix: modul DC input sinking (1756-IB16) atau sourcing; cocokkan sensor PNP/NPN dengan katalog modul.' },
  abb: { inCom: 'ZP / M', outCom: 'UP / L+', inLabel: 'Terminal ZP/M (common input)', note: 'ABB AC500 (S500 I/O) & AC 800M (S800 I/O): terminal UP = +24VDC, ZP = 0VDC. Kartu DI standar (mis. DI810/DI524) menerima sinyal +24V (PNP) dengan ZP ke 0V.' },
  yokogawa: { inCom: 'COM', outCom: 'COM', inLabel: 'Terminal COM input', note: 'Yokogawa FA-M3 & CENTUM VP (N-IO/FIO): banyak modul DI DC bersifat bi-directional (bisa sink/source tergantung polaritas COM). Cek wiring diagram kartu di kabinet.' },
};

const state = {
  tab: 'input',
  device: 'stop',
  actuated: false,
  mode: 'A', // A: COM ke 0V (feed dari +24V) / B: COM ke +24V (feed dari 0V)
  proxType: 'PNP',
  broken: false,
  ladderType: 'NO',
  outDevice: 'contactor',
  outOn: false,
  outVolt: '24VDC',
  // Panel mini
  pStartDown: false,
  pStopDown: false,
  pEstop: false,
  pOl: false,
  pStopBroken: false,
  pMotor: false,
};

let rootEl = null;
let vendorId = 'mitsubishi';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ============================================================
   Logika bit
   ============================================================ */
function inputPhysics() {
  const d = INPUT_DEVICES[state.device];
  let closed;
  let warn = '';
  if (d.kind === 'prox') {
    const matched = (state.proxType === 'PNP' && state.mode === 'A') || (state.proxType === 'NPN' && state.mode === 'B');
    closed = state.actuated && matched;
    if (!matched) {
      warn = `Sensor ${state.proxType} tidak cocok dengan mode COM yang dipilih: PLC tidak akan pernah membaca sinyal. Ganti ke Mode ${state.proxType === 'PNP' ? 'A' : 'B'}.`;
    }
  } else if (d.phys === 'NO') {
    closed = state.actuated;
  } else {
    closed = !state.actuated;
  }
  if (state.broken) closed = false;
  return { d, closed, bit: closed ? 1 : 0, warn };
}

/* ============================================================
   SVG: wiring input
   ============================================================ */
function wire(x1, y1, x2, y2, color, live, w = 3) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${live ? color : GREY}" stroke-width="${w}" stroke-linecap="round" ${live ? '' : 'stroke-dasharray="1 0"'} />`;
}

function renderInputWiringSVG(vt, p) {
  const { d, closed } = p;
  const A = state.mode === 'A';
  const feedY = A ? 55 : 165;
  const comY = A ? 165 : 55;
  const feedColor = A ? RED : BLUE;
  const comColor = A ? BLUE : RED;
  const addr = getVendor(vendorId).addr.input(0);
  let s = `<svg viewBox="0 0 720 230" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">`;

  // Rails
  s += `<text x="28" y="${55 - 9}" font-size="10.5" font-weight="700" fill="${RED}">+24 VDC</text>`;
  s += `<text x="28" y="${165 + 18}" font-size="10.5" font-weight="700" fill="${BLUE}">0 V</text>`;
  const railEnd1 = comY === 55 ? 470 : (d.kind === 'prox' ? 250 : 200);
  const railEnd0 = comY === 165 ? 470 : (d.kind === 'prox' ? 250 : 200);
  s += wire(28, 55, railEnd1, 55, RED, true, 3);
  s += wire(28, 165, railEnd0, 165, BLUE, true, 3);

  // PLC box
  s += `<rect x="470" y="25" width="225" height="170" rx="8" fill="#eef2ff" stroke="#475569" stroke-width="1.6" />`;
  s += `<text x="582" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">PLC · Modul Input DC</text>`;
  s += `<circle cx="470" cy="110" r="5" fill="#fff" stroke="#334155" stroke-width="2" />`;
  s += `<text x="482" y="104" font-size="10.5" font-weight="700" fill="#0b5c8e" font-family="monospace">${esc(addr)}</text>`;
  s += `<circle cx="470" cy="${comY}" r="5" fill="#fff" stroke="#334155" stroke-width="2" />`;
  s += `<text x="482" y="${comY === 55 ? 74 : 150}" font-size="10" font-weight="600" fill="#475569">${esc(vt.inCom)} → ${A ? '0 V' : '+24 V'}</text>`;

  // LED di PLC
  s += `<circle cx="640" cy="110" r="9" fill="${p.bit ? '#22c55e' : '#e2e8f0'}" stroke="#334155" />`;
  s += `<text x="640" y="136" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">LED ${esc(addr)}</text>`;
  s += `<text x="582" y="170" text-anchor="middle" font-size="12" font-weight="700" fill="${p.bit ? '#15803d' : '#64748b'}" font-family="monospace">Bit ${esc(addr)} = ${p.bit}</text>`;

  if (d.kind === 'prox') {
    const detected = state.actuated;
    s += `<rect x="250" y="38" width="115" height="140" rx="10" fill="#e0f2fe" stroke="#0369a1" stroke-width="2" />`;
    s += `<text x="307" y="62" text-anchor="middle" font-size="11" font-weight="700" fill="#075985">PROX ${state.proxType}</text>`;
    s += `<circle cx="307" cy="82" r="7" fill="${detected ? '#facc15' : '#e2e8f0'}" stroke="#0369a1" />`;
    s += `<text x="307" y="104" text-anchor="middle" font-size="9" fill="#075985">LED sensor</text>`;
    s += `<text x="258" y="${59}" font-size="9" font-weight="700" fill="#7c2d12">COKLAT</text>`;
    s += `<text x="258" y="${169}" font-size="9" font-weight="700" fill="#1d4ed8">BIRU</text>`;
    s += `<text x="258" y="${114}" font-size="9" font-weight="700" fill="#111827">HITAM</text>`;
    // wires brown & blue
    s += wire(28, 55, 250, 55, '#7c2d12', true, 2);
    s += wire(28, 165, 250, 165, BLUE, true, 2);
    // black output
    const outLevelColor = state.proxType === 'PNP' ? RED : BLUE;
    s += wire(365, 110, 470, 110, outLevelColor, detected, 3);
    s += `<text x="418" y="100" text-anchor="middle" font-size="9.5" fill="#475569">${detected ? (state.proxType === 'PNP' ? '+24V' : '0V') : 'melayang'}</text>`;
    s += `<text x="150" y="40" text-anchor="middle" font-size="10" fill="#64748b">Sensor menerima daya dari panel</text>`;
    if (state.broken) {
      s += `<text x="418" y="130" text-anchor="middle" font-size="16" font-weight="800" fill="#dc2626">✕</text>`;
    }
  } else {
    // feed rail -> down/up to device -> X
    s += wire(200, feedY, 200, 110, feedColor, true, 3);
    s += wire(200, 110, 258, 110, feedColor, true, 3);
    // contact points
    s += `<circle cx="258" cy="110" r="4" fill="#334155" /><circle cx="342" cy="110" r="4" fill="#334155" />`;
    // blade
    if (closed || (state.broken && false)) {
      s += `<line x1="258" y1="110" x2="342" y2="110" stroke="${feedColor}" stroke-width="4" stroke-linecap="round" />`;
    } else {
      s += `<line x1="258" y1="110" x2="332" y2="86" stroke="#334155" stroke-width="3.5" stroke-linecap="round" />`;
    }
    if (d.phys === 'NC') {
      s += `<line x1="322" y1="84" x2="338" y2="118" stroke="#334155" stroke-width="2" />`;
    }
    // plunger
    const py = state.actuated ? 72 : 60;
    s += `<rect x="290" y="${py - 14}" width="20" height="14" rx="3" fill="${d.phys === 'NC' ? '#ef4444' : '#22c55e'}" stroke="#334155" />`;
    s += `<line x1="300" y1="${py}" x2="300" y2="${py + 12}" stroke="#334155" stroke-width="2" />`;
    s += `<text x="300" y="38" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">${esc(d.phys)} · ${state.actuated ? d.actLabel.toUpperCase() : 'idle'}</text>`;
    s += `<text x="300" y="142" text-anchor="middle" font-size="9.5" fill="#64748b">terminal ${esc(d.terms.split('(')[0].trim())}</text>`;
    // out to PLC
    s += wire(342, 110, 470, 110, feedColor, closed, 3);
    if (state.broken) {
      s += `<line x1="394" y1="98" x2="414" y2="122" stroke="#dc2626" stroke-width="3" /><line x1="414" y1="98" x2="394" y2="122" stroke="#dc2626" stroke-width="3" />`;
      s += `<text x="404" y="140" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">kabel putus</text>`;
    }
    // COM return
    s += wire(470, comY, 470, comY, comColor, true, 3);
  }
  s += `</svg>`;
  return s;
}

/* ============================================================
   SVG: wiring output
   ============================================================ */
function renderOutputWiringSVG(vt) {
  const v = getVendor(vendorId);
  const addr = v.addr.output(0);
  const on = state.outOn;
  const dc = state.outVolt === '24VDC';
  const supply = dc ? '+24 VDC' : '220 VAC (L)';
  const ret = dc ? '0 V' : 'Netral (N)';
  const sc = RED;
  const rc = dc ? BLUE : '#0f172a';
  let s = `<svg viewBox="0 0 720 230" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:8px;">`;
  s += `<text x="700" y="42" text-anchor="end" font-size="10.5" font-weight="700" fill="${sc}">${supply}</text>`;
  s += `<text x="700" y="190" text-anchor="end" font-size="10.5" font-weight="700" fill="${rc}">${ret}</text>`;
  s += wire(430, 55, 700, 55, sc, true, 3);
  s += wire(430, 165, 700, 165, rc, true, 3);

  // PLC
  s += `<rect x="30" y="25" width="215" height="170" rx="8" fill="#eef2ff" stroke="#475569" stroke-width="1.6" />`;
  s += `<text x="137" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">PLC · Modul Output</text>`;
  s += `<circle cx="245" cy="55" r="5" fill="#fff" stroke="#334155" stroke-width="2" />`;
  s += `<text x="232" y="74" text-anchor="end" font-size="10" font-weight="600" fill="#475569">${esc(vt.outCom)}</text>`;
  s += `<circle cx="245" cy="110" r="5" fill="#fff" stroke="#334155" stroke-width="2" />`;
  s += `<text x="232" y="104" text-anchor="end" font-size="10.5" font-weight="700" fill="#0b5c8e" font-family="monospace">${esc(addr)}</text>`;
  // internal contact (relay)
  s += `<circle cx="150" cy="55" r="4" fill="#334155" /><circle cx="150" cy="110" r="4" fill="#334155" />`;
  s += wire(150, 55, 245, 55, sc, true, 2.5);
  if (on) {
    s += `<line x1="150" y1="55" x2="150" y2="110" stroke="${sc}" stroke-width="3.5" />`;
  } else {
    s += `<line x1="150" y1="55" x2="170" y2="84" stroke="#334155" stroke-width="3" />`;
  }
  s += `<text x="100" y="150" text-anchor="middle" font-size="10" fill="#475569">kontak internal</text>`;
  s += `<text x="100" y="166" text-anchor="middle" font-size="10" fill="#475569">output relay/transistor</text>`;
  s += `<text x="137" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="${on ? '#15803d' : '#64748b'}" font-family="monospace">Bit ${esc(addr)} = ${on ? 1 : 0}</text>`;

  // dari COM ke supply
  s += wire(245, 55, 430, 55, sc, true, 3);
  // dari output ke beban
  s += wire(245, 110, 320, 110, sc, on, 3);
  // beban
  const o = OUTPUT_DEVICES[state.outDevice];
  if (state.outDevice === 'lamp') {
    s += `<circle cx="375" cy="110" r="26" fill="${on ? '#fde047' : '#f1f5f9'}" stroke="#334155" stroke-width="2" />`;
    if (on) s += `<circle cx="375" cy="110" r="36" fill="#fde047" fill-opacity="0.35" />`;
    s += `<line x1="360" y1="95" x2="390" y2="125" stroke="#334155" /><line x1="390" y1="95" x2="360" y2="125" stroke="#334155" />`;
    s += `<text x="375" y="156" text-anchor="middle" font-size="10" fill="#475569">Lampu X1–X2</text>`;
  } else {
    s += `<rect x="320" y="85" width="110" height="50" rx="6" fill="${on ? '#dcfce7' : '#f1f5f9'}" stroke="${on ? '#16a34a' : '#334155'}" stroke-width="2" />`;
    s += `<text x="375" y="106" text-anchor="middle" font-size="10.5" font-weight="700" fill="#334155">${state.outDevice === 'contactor' ? 'KOIL A1–A2' : 'KOIL SOLENOID'}</text>`;
    s += `<text x="375" y="123" text-anchor="middle" font-size="10" fill="${on ? '#15803d' : '#64748b'}">${on ? 'ter-energize' : 'mati'}</text>`;
  }
  s += wire(430, 110, 450, 110, sc, on, 3);
  s += wire(450, 110, 450, 165, rc, on, 3);
  s += wire(375 + (state.outDevice === 'lamp' ? 26 : 55), 110, 450, 110, sc, on, 3);
  // return
  s += wire(450, 110, 450, 165, on ? rc : GREY, on, 3);

  // hasil
  if (state.outDevice === 'contactor') {
    s += `<rect x="480" y="78" width="130" height="54" rx="6" fill="#fff" stroke="#94a3b8" />`;
    s += `<text x="545" y="96" text-anchor="middle" font-size="9.5" fill="#475569">Kontak utama 1-2/3-4/5-6</text>`;
    s += `<text x="545" y="112" text-anchor="middle" font-size="10.5" font-weight="700" fill="${on ? '#15803d' : '#64748b'}">${on ? 'MENUTUP' : 'TERBUKA'}</text>`;
    s += `<circle cx="655" cy="105" r="22" fill="${on ? '#bbf7d0' : '#f1f5f9'}" stroke="#334155" stroke-width="2" /><text x="655" y="110" text-anchor="middle" font-size="14" font-weight="800" fill="#334155">M</text>`;
    s += `<text x="655" y="140" text-anchor="middle" font-size="10" font-weight="700" fill="${on ? '#15803d' : '#64748b'}">${on ? 'Motor jalan' : 'Motor diam'}</text>`;
    s += `<line x1="610" y1="105" x2="633" y2="105" stroke="${on ? RED : GREY}" stroke-width="3" />`;
  } else if (state.outDevice === 'solenoid') {
    s += `<text x="560" y="108" text-anchor="middle" font-size="11" font-weight="700" fill="${on ? '#15803d' : '#64748b'}">Valve ${on ? 'TERBUKA' : 'TERTUTUP'}</text>`;
  }
  s += `<text x="375" y="40" text-anchor="middle" font-size="10" fill="#64748b">${esc(o.name)}</text>`;
  s += `</svg>`;
  return s;
}

/* ============================================================
   Ladder rung kecil
   ============================================================ */
function ladderForInput(p) {
  const v = getVendor(vendorId);
  const type = state.ladderType;
  const contactOn = type === 'NO' ? p.bit === 1 : p.bit === 0;
  return renderLadderSVG([
    {
      number: '001',
      comment: `${p.d.tag}: kontak ${type === 'NO' ? 'NO (XIC)' : 'NC (XIO)'} dari bit ${v.addr.input(0)}`,
      leftRailOn: true,
      power: contactOn,
      elements: [
        { type, addr: v.addr.input(0), label: p.d.tag, active: contactOn },
        { type: 'COIL', addr: v.addr.output(0), label: 'Output', active: contactOn, wireActive: contactOn },
      ],
    },
  ]);
}

function ladderForOutput() {
  const v = getVendor(vendorId);
  const on = state.outOn;
  return renderLadderSVG([
    {
      number: '001',
      comment: 'Saat rung TRUE, koil di ladder = bit output 1 = kontak output PLC menutup',
      leftRailOn: true,
      power: on,
      elements: [
        { type: 'NO', addr: v.addr.mem(0), label: 'Perintah_Run', active: on },
        { type: 'COIL', addr: v.addr.output(0), label: OUTPUT_DEVICES[state.outDevice].name.split(' (')[0], active: on, wireActive: on },
      ],
    },
  ]);
}

/* ============================================================
   Panel mini: Start-Stop-EStop-Overload
   ============================================================ */
function panelBits() {
  return {
    start: state.pStartDown ? 1 : 0,
    stop: state.pStopDown || state.pStopBroken ? 0 : 1,
    estop: state.pEstop ? 0 : 1,
    ol: state.pOl ? 0 : 1,
  };
}

function scanPanel() {
  const b = panelBits();
  for (let i = 0; i < 2; i++) {
    state.pMotor = !!(((b.start || state.pMotor) && b.stop && b.estop && b.ol));
  }
}

function panelLadder() {
  const v = getVendor(vendorId);
  const b = panelBits();
  const m = state.pMotor;
  const orOut = b.start || m;
  const a1 = orOut && b.stop;
  const a2 = a1 && b.estop;
  const a3 = a2 && b.ol;
  return renderLadderSVG([
    {
      number: '001',
      comment: 'Start-Stop + seal-in: semua kontak NO (bit 1 = sehat)',
      leftRailOn: true,
      power: a3,
      elements: [
        {
          type: 'BRANCH',
          activeTop: !!b.start,
          activeBottom: m,
          activeOut: orOut,
          top: [{ type: 'NO', addr: v.addr.input(0), label: 'PB_Start', active: !!b.start }],
          bottom: [{ type: 'NO', addr: v.addr.output(0), label: 'Motor_Run', active: m }],
        },
        { type: 'NO', addr: v.addr.input(1), label: 'PB_Stop', active: a1 },
        { type: 'NO', addr: v.addr.input(2), label: 'ESTOP', active: a2 },
        { type: 'NO', addr: v.addr.input(3), label: 'OL_Motor', active: a3 },
        { type: 'COIL', addr: v.addr.output(0), label: 'Motor_Run', active: a3, wireActive: a3 },
      ],
    },
  ]);
}

function panelTableHtml() {
  const v = getVendor(vendorId);
  const b = panelBits();
  const rows = [
    ['PB_Start', 'NO', state.pStartDown ? 'Ditekan' : 'Lepas', v.addr.input(0), b.start, 'NO'],
    ['PB_Stop', 'NC', state.pStopBroken ? 'Kabel putus' : state.pStopDown ? 'Ditekan' : 'Lepas', v.addr.input(1), b.stop, 'NO'],
    ['E-Stop', 'NC', state.pEstop ? 'Ditekan (terkunci)' : 'Normal', v.addr.input(2), b.estop, 'NO'],
    ['Overload 95–96', 'NC', state.pOl ? 'TRIP' : 'Normal', v.addr.input(3), b.ol, 'NO'],
  ];
  return `
    <table class="data-table">
      <thead><tr><th>Alat</th><th>Kontak fisik</th><th>Kondisi</th><th>Input PLC</th><th>Bit</th><th>Kontak di ladder</th></tr></thead>
      <tbody>
        ${rows.map((r) => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td class="mono">${r[3]}</td><td><span class="tag ${r[4] ? 'tag-green' : 'tag-slate'} mono">${r[4]}</span></td><td>${r[5]} (XIC)</td></tr>`).join('')}
      </tbody>
    </table>`;
}

/* ============================================================
   Render halaman
   ============================================================ */
function renderTabContent() {
  const vt = VENDOR_TERMS[vendorId] || VENDOR_TERMS.mitsubishi;
  if (state.tab === 'input') {
    const p = inputPhysics();
    const d = p.d;
    const recommended = state.ladderType === d.recLadder;
    return `
      <div class="pill-tabs" style="margin-bottom:12px;">
        ${Object.entries(INPUT_DEVICES).map(([k, x]) => `<button class="pill-tab ${k === state.device ? 'active' : ''}" data-dev="${k}">${esc(x.name.split(' (')[0])}</button>`).join('')}
      </div>
      <div style="display:grid;gap:18px;">
        <div>
          <div class="surface-subtitle" style="margin-bottom:6px;"><strong>Wiring fisik di panel</strong></div>
          ${renderInputWiringSVG(vt, p)}
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button class="btn btn-primary btn-sm" id="wlAct">${state.actuated ? 'Lepas' : esc(d.actLabel)}: ${esc(d.name.split(' (')[0])}</button>
            <button class="btn btn-secondary btn-sm" id="wlBroken">${state.broken ? 'Sambung kembali kabel' : 'Putuskan kabel'}</button>
            <button class="btn btn-secondary btn-sm" id="wlMode">Mode COM: ${state.mode === 'A' ? 'A (COM→0V)' : 'B (COM→+24V)'}</button>
            ${d.kind === 'prox' ? `<button class="btn btn-secondary btn-sm" id="wlProx">Sensor: ${state.proxType}</button>` : ''}
          </div>
          ${p.warn ? `<div class="callout callout-warn" style="margin-top:10px;">${esc(p.warn)}</div>` : ''}
        </div>
        <div>
          <div class="surface-subtitle" style="margin-bottom:6px;"><strong>Di program ladder</strong></div>
          <div style="overflow-x:auto;">${ladderForInput(p)}</div>
          <div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap;align-items:center;">
            <span style="font-size:12.5px;color:var(--text-secondary);">Pilih simbol kontak di ladder:</span>
            <button class="btn btn-sm ${state.ladderType === 'NO' ? 'btn-primary' : 'btn-secondary'}" data-lt="NO">NO ─┤ ├─ (XIC)</button>
            <button class="btn btn-sm ${state.ladderType === 'NC' ? 'btn-primary' : 'btn-secondary'}" data-lt="NC">NC ─┤/├─ (XIO)</button>
          </div>
          <div class="callout ${recommended ? 'callout-green' : 'callout-warn'}">
            ${recommended
              ? `<strong>Pilihan standar.</strong> Kontak fisik ${d.phys} → ladder pakai ${d.recLadder === 'NO' ? 'NO (XIC)' : 'NC (XIO)'}.`
              : `<strong>Hati-hati:</strong> ini bukan pola umum. Lihat penjelasan di bawah sebelum dipakai.`}
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-top:14px;">
        <div class="surface" style="margin:0;">
          <div class="surface-title" style="font-size:15px;">${esc(d.name)}</div>
          <p style="margin:6px 0;"><em>${esc(d.awam)}</em></p>
          <div class="tag tag-blue" style="margin-bottom:8px;white-space:normal;height:auto;line-height:1.4;">Terminal: ${esc(d.terms)}</div>
          <p>${esc(d.tip)}</p>
        </div>
        <div class="surface" style="margin:0;">
          <div class="surface-title" style="font-size:15px;">Kalau kabel putus?</div>
          <p style="margin:6px 0;">${esc(d.broken)}</p>
          <div class="surface-title" style="font-size:15px;margin-top:10px;">Catatan common ${esc(vt.inCom)}</div>
          <p style="margin:6px 0;">${esc(vt.note)}</p>
        </div>
      </div>
    `;
  }

  if (state.tab === 'output') {
    const o = OUTPUT_DEVICES[state.outDevice];
    return `
      <div class="pill-tabs" style="margin-bottom:12px;">
        ${Object.entries(OUTPUT_DEVICES).map(([k, x]) => `<button class="pill-tab ${k === state.outDevice ? 'active' : ''}" data-odev="${k}">${esc(x.name.split(' (')[0])}</button>`).join('')}
      </div>
      <div style="display:grid;gap:18px;">
        <div>
          <div class="surface-subtitle" style="margin-bottom:6px;"><strong>Wiring fisik beban</strong></div>
          ${renderOutputWiringSVG(vt)}
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button class="btn btn-primary btn-sm" id="wlOut">${state.outOn ? 'Matikan output' : 'Nyalakan output'}</button>
            <button class="btn btn-secondary btn-sm" id="wlVolt">Tegangan beban: ${state.outVolt === '24VDC' ? '24 VDC' : '220 VAC'}</button>
          </div>
        </div>
        <div>
          <div class="surface-subtitle" style="margin-bottom:6px;"><strong>Di program ladder</strong></div>
          <div style="overflow-x:auto;">${ladderForOutput()}</div>
          <div class="surface" style="margin:12px 0 0;">
            <div class="surface-title" style="font-size:15px;">${esc(o.name)}</div>
            <p style="margin:6px 0;"><em>${esc(o.awam)}</em></p>
            <div class="tag tag-blue" style="margin-bottom:8px;white-space:normal;height:auto;line-height:1.4;">Terminal: ${esc(o.terms)}</div>
            <p>${esc(o.tip)}</p>
          </div>
        </div>
      </div>
    `;
  }

  // panel
  return `
    <p style="margin-bottom:10px;">Ini rangkaian kontrol motor yang paling sering ada di panel plant. Tekan tombol-tombol di bawah, lalu lihat bagaimana kondisi <strong>fisik alat</strong> berubah menjadi <strong>bit input</strong> dan menggerakkan <strong>ladder</strong>.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
      <button class="btn btn-success btn-sm" id="pbStart">Tahan: START</button>
      <button class="btn btn-danger btn-sm" id="pbStop">Tahan: STOP</button>
      <button class="btn btn-secondary btn-sm" id="pbEstop">${state.pEstop ? 'Reset E-Stop (putar)' : 'Tekan E-Stop'}</button>
      <button class="btn btn-secondary btn-sm" id="pbOl">${state.pOl ? 'Reset Overload' : 'Simulasi Overload TRIP'}</button>
      <button class="btn btn-secondary btn-sm" id="pbBreak">${state.pStopBroken ? 'Sambung kabel STOP' : 'Putuskan kabel STOP'}</button>
    </div>
    <div style="display:grid;gap:18px;">
      <div>
        <div style="overflow-x:auto;">${panelLadder()}</div>
        <div style="margin-top:10px;" class="callout ${state.pMotor ? 'callout-green' : 'callout-warn'}">
          <strong>Kontaktor ${esc(getVendor(vendorId).addr.output(0))}:</strong> ${state.pMotor ? 'ENERGIZE, motor berjalan.' : 'Mati, motor berhenti.'}
          ${state.pStopBroken && !state.pMotor ? ' Kabel STOP putus → bit 0 → mesin tidak bisa start (fail-safe).' : ''}
        </div>
      </div>
      <div>${panelTableHtml()}</div>
    </div>
  `;
}

function referenceSection() {
  return `
    <div class="surface">
      <div class="surface-header"><div>
        <div class="surface-title">Kamus Terminal &amp; Kode Warna di Lapangan</div>
        <div class="surface-subtitle">Angka kecil di alat yang sering membuat bingung pemula.</div>
      </div></div>
      <div style="overflow-x:auto;">
      <table class="data-table">
        <thead><tr><th>Alat</th><th>Terminal</th><th>Artinya</th></tr></thead>
        <tbody>
          <tr><td>Kontaktor</td><td class="mono">A1 – A2</td><td>Koil (A1 = fasa/+, A2 = netral/0V)</td></tr>
          <tr><td>Kontaktor</td><td class="mono">1/L1, 3/L2, 5/L3 → 2/T1, 4/T2, 6/T3</td><td>Kontak utama daya (masuk dari MCCB, keluar ke motor)</td></tr>
          <tr><td>Kontak bantu</td><td class="mono">13–14 (NO) · 21–22 (NC)</td><td>Digit pertama = urutan kontak, digit kedua: 1-2 = NC, 3-4 = NO</td></tr>
          <tr><td>Thermal Overload</td><td class="mono">95–96 (NC) · 97–98 (NO)</td><td>Kontak bantu trip. 95–96 dipasang seri dengan koil / ke input PLC</td></tr>
          <tr><td>Tombol/pushbutton</td><td class="mono">11–12 (NC) · 13–14 (NO)</td><td>Satu blok kontak per terminal pasang</td></tr>
          <tr><td>Sensor 3 kabel</td><td class="mono">Coklat / Biru / Hitam</td><td>+24V / 0V / sinyal (kabel putih/abu biasanya sinyal ke-2)</td></tr>
          <tr><td>Transmitter 4–20 mA</td><td class="mono">+ / −</td><td>Loop-powered 2 kabel: +24V ke +, − ke input analog (lihat Lab 4–20 mA)</td></tr>
          <tr><td>Kabel kontrol DC</td><td class="mono">Merah/Putih = +24V · Biru = 0V</td><td>Standar umum panel, selalu cek gambar wiring (loop drawing) proyek Anda</td></tr>
        </tbody>
      </table></div>
    </div>

    <div class="surface">
      <div class="surface-header"><div>
        <div class="surface-title">Aturan Emas Wiring ↔ Ladder</div>
      </div></div>
      <ol style="padding-left:20px;line-height:1.75;">
        <li><strong>Simbol kontak di ladder bukan kontak fisik.</strong> Kontak NO/NC di ladder hanya membaca bit (0/1). Bit dihasilkan oleh listrik yang masuk ke terminal input.</li>
        <li><strong>Tombol STOP, E-Stop, Overload dan sinyal pengaman selalu dipasang NC (fisik)</strong> supaya kabel putus, sensor rusak atau lepas terminal membuat mesin berhenti (fail-safe).</li>
        <li>Karena alat NC menghasilkan bit 1 saat sehat, di ladder dipakai kontak <strong>NO (XIC)</strong>. Jangan terbalik: ini kesalahan nomor satu pemula.</li>
        <li>Tombol START dan sensor posisi/level umumnya NO fisik + NO di ladder.</li>
        <li>Output PLC hanya <strong>menyalakan koil/lampu</strong>. Daya besar (motor) tetap lewat kontaktor dan pengaman (MCCB/MCB).</li>
        <li>Selalu cek <strong>LED indikator input/output di PLC</strong> dan <strong>multimeter</strong> sebelum menyalahkan program.</li>
        <li>Hindari pemakaian satu common untuk tegangan berbeda (24VDC dan 220VAC dalam satu group COM output).</li>
      </ol>
    </div>

    <div class="surface">
      <div class="surface-header"><div><div class="surface-title">Urutan Cek Saat Input Tidak Terbaca</div></div></div>
      <ol style="padding-left:20px;line-height:1.75;">
        <li>Lihat LED input di PLC. Menyala = listrik sampai, masalah ada di program/alamat. Mati = lanjut ke langkah 2.</li>
        <li>Ukur tegangan di terminal input terhadap COM. Harus sekitar 24 VDC saat alat aktif.</li>
        <li>Ukur di terminal alat (sebelum/sesudah kontak) untuk mencari titik kabel putus.</li>
        <li>Untuk sensor 3 kabel: cek LED sensor, jenis PNP/NPN dan mode COM input.</li>
        <li>Cek sekering/MCB 24 VDC dan kondisi power supply.</li>
      </ol>
    </div>
  `;
}

function draw() {
  const v = getVendor(vendorId);
  rootEl.innerHTML = `
    <div class="page-header">
      <h1>Lab Wiring: Ladder ↔ Kabel Asli</h1>
      <p>Setiap kontak dan koil di ladder berhubungan dengan <strong>kabel dan alat nyata di panel</strong>. Di sini Anda melihat keduanya berdampingan untuk PLC <strong>${esc(v.name)}</strong>. Alamat mengikuti vendor yang dipilih.</p>
    </div>
    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">Hubungkan Simbol dengan Alat Asli</div>
          <div class="surface-subtitle">Pilih jenis, lalu coba tekan alat, putuskan kabel, atau ganti jenis kontak.</div>
        </div>
        <span class="tag tag-blue">Vendor: ${esc(v.shortName)}</span>
      </div>
      <div class="pill-tabs" style="margin-bottom:14px;">
        <button class="pill-tab ${state.tab === 'input' ? 'active' : ''}" data-tab="input">1. Alat Input → PLC</button>
        <button class="pill-tab ${state.tab === 'output' ? 'active' : ''}" data-tab="output">2. PLC → Beban Output</button>
        <button class="pill-tab ${state.tab === 'panel' ? 'active' : ''}" data-tab="panel">3. Panel Start–Stop Lengkap</button>
      </div>
      <div id="wlBody">${renderTabContent()}</div>
    </div>
    ${referenceSection()}
  `;
  bind();
}

function refreshBody() {
  const body = rootEl.querySelector('#wlBody');
  if (!body) return;
  body.innerHTML = renderTabContent();
  bindBody();
}

function bind() {
  rootEl.querySelectorAll('[data-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      state.tab = b.dataset.tab;
      draw();
    });
  });
  bindBody();
}

function bindBody() {
  const q = (s) => rootEl.querySelector(s);
  rootEl.querySelectorAll('[data-dev]').forEach((b) => b.addEventListener('click', () => {
    state.device = b.dataset.dev;
    state.actuated = false;
    state.broken = false;
    state.ladderType = INPUT_DEVICES[state.device].recLadder;
    refreshBody();
  }));
  rootEl.querySelectorAll('[data-lt]').forEach((b) => b.addEventListener('click', () => { state.ladderType = b.dataset.lt; refreshBody(); }));
  q('#wlAct')?.addEventListener('click', () => { state.actuated = !state.actuated; refreshBody(); });
  q('#wlBroken')?.addEventListener('click', () => { state.broken = !state.broken; refreshBody(); });
  q('#wlMode')?.addEventListener('click', () => { state.mode = state.mode === 'A' ? 'B' : 'A'; refreshBody(); });
  q('#wlProx')?.addEventListener('click', () => { state.proxType = state.proxType === 'PNP' ? 'NPN' : 'PNP'; refreshBody(); });

  rootEl.querySelectorAll('[data-odev]').forEach((b) => b.addEventListener('click', () => { state.outDevice = b.dataset.odev; refreshBody(); }));
  q('#wlOut')?.addEventListener('click', () => { state.outOn = !state.outOn; refreshBody(); });
  q('#wlVolt')?.addEventListener('click', () => { state.outVolt = state.outVolt === '24VDC' ? '220VAC' : '24VDC'; refreshBody(); });

  const hold = (sel, key) => {
    const el = q(sel);
    if (!el) return;
    const down = (e) => { e.preventDefault(); state[key] = true; scanPanel(); refreshBody(); };
    const up = () => { if (state[key]) { state[key] = false; scanPanel(); refreshBody(); } };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up, { once: true });
    el.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { state[key] = true; scanPanel(); refreshBody(); setTimeout(() => { state[key] = false; scanPanel(); refreshBody(); }, 350); } });
  };
  hold('#pbStart', 'pStartDown');
  hold('#pbStop', 'pStopDown');
  q('#pbEstop')?.addEventListener('click', () => { state.pEstop = !state.pEstop; scanPanel(); refreshBody(); });
  q('#pbOl')?.addEventListener('click', () => { state.pOl = !state.pOl; scanPanel(); refreshBody(); });
  q('#pbBreak')?.addEventListener('click', () => { state.pStopBroken = !state.pStopBroken; scanPanel(); refreshBody(); });
}

export function mountWiringLab(container, vId) {
  rootEl = container;
  vendorId = vId;
  draw();
}

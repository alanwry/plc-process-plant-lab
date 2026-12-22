/**
 * Editor Ladder Diagram Manual Interaktif (Gambar Sendiri + Misi Latihan Otomatis + Auto ST)
 * Mendukung alamat dinamis 5 merek PLC, kontak NO / NC / POS (Rising Edge),
 * Branch paralel (OR / Seal-In), COIL, SET, RST, TON (5s), TOF (5s), dan CTU (5x),
 * urutan rung Naik/Turun/Duplikat, Impor/Ekspor JSON, dan Penilai Misi Otomatis.
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG } from './ladder-renderer.js';

const EDITOR_STORAGE = 'plc_manual_ladder_v2';

const INPUT_SLOTS = [
  { key: 'IN:0', label: 'PB Start' },
  { key: 'IN:1', label: 'PB Stop (NC)' },
  { key: 'IN:2', label: 'E-Stop (NC)' },
  { key: 'IN:3', label: 'Overload' },
  { key: 'IN:4', label: 'Sensor A' },
  { key: 'IN:5', label: 'PB Reset / B' },
];

const BIT_SLOTS = [
  ...INPUT_SLOTS,
  { key: 'OUT:0', label: 'Motor 1' },
  { key: 'OUT:1', label: 'Motor 2' },
  { key: 'OUT:2', label: 'Lampu' },
  { key: 'OUT:3', label: 'Alarm' },
  { key: 'MEM:0', label: 'Flag M0' },
  { key: 'MEM:1', label: 'Flag M1' },
  { key: 'TMR:0', label: 'Timer T0' },
  { key: 'CNT:0', label: 'Counter C0' },
];

const OUT_SLOTS = [
  { key: 'OUT:0', label: 'Motor 1' },
  { key: 'OUT:1', label: 'Motor 2' },
  { key: 'OUT:2', label: 'Lampu' },
  { key: 'OUT:3', label: 'Alarm' },
  { key: 'MEM:0', label: 'Flag M0' },
  { key: 'MEM:1', label: 'Flag M1' },
  { key: 'TMR:0', label: 'Timer T0 (5s)' },
  { key: 'CNT:0', label: 'Counter C0 (5x)' },
];

const TEMPLATES = {
  seal_in: [
    {
      comment: 'DOL Motor Starter dengan Seal-In (pengunci otomatis)',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: true, branchAddr: 'OUT:0',
      c2Type: 'NO', c2Addr: 'IN:1',
      c3Type: 'NO', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  latch: [
    {
      comment: 'Sensor A mengunci (SET / latching) Alarm',
      c1Type: 'NO', c1Addr: 'IN:4',
      branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'SET', outAddr: 'OUT:3',
    },
    {
      comment: 'PB Reset membuka kunci (RST / unlatch) Alarm saat Sensor A normal',
      c1Type: 'NO', c1Addr: 'IN:5',
      branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NC', c2Addr: 'IN:4',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'RST', outAddr: 'OUT:3',
    },
  ],
  ton_delay: [
    {
      comment: 'Start mengunci permintaan jalan (Flag M0)',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: true, branchAddr: 'MEM:0',
      c2Type: 'NO', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'MEM:0',
    },
    {
      comment: 'Timer menghitung 5 detik sebelum Motor 1 jalan',
      c1Type: 'NO', c1Addr: 'MEM:0',
      branchEnable: false, branchAddr: 'MEM:0',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'TON', outAddr: 'TMR:0',
    },
    {
      comment: 'Setelah 5 detik selesai, Motor 1 menyala',
      c1Type: 'NO', c1Addr: 'TMR:0',
      branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  empty: [
    {
      comment: 'Rung baru — silakan susun kontak dan output di bawah',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
};

const MISSIONS = [
  {
    id: 'free',
    title: 'Mode Bebas (Eksplorasi)',
    desc: 'Bebas merangkai dan menguji logika apa saja hingga 8 rung.',
  },
  {
    id: 'm_motor_safe',
    title: 'Misi 1: Pengunci Motor + Proteksi Overload',
    desc: 'Buat Motor 1 (OUT:0) menyala terkunci (Seal-In) saat PB Start (IN:0) ditekan sesaat, dan WAJIB mati jika PB Stop NC (IN:1) menjadi 0 ATAU Overload (IN:3) aktif menjadi 1.',
    verify: (runSimStep) => {
      const b = { 'IN:0': false, 'IN:1': true, 'IN:2': true, 'IN:3': false, 'IN:4': false, 'IN:5': false };
      runSimStep(b, true); // init
      if (b['OUT:0']) return { ok: false, msg: 'Motor 1 tidak boleh langsung menyala sebelum PB Start ditekan.' };
      b['IN:0'] = true; runSimStep(b);
      if (!b['OUT:0']) return { ok: false, msg: 'Saat PB Start = 1 (Stop=1, Overload=0), Motor 1 belum menyala.' };
      b['IN:0'] = false; runSimStep(b);
      if (!b['OUT:0']) return { ok: false, msg: 'Saat PB Start dilepas kembali ke 0, Motor 1 ikut mati! Tambahkan Branch Paralel (Seal-In) dengan alamat Motor 1.' };
      b['IN:3'] = true; runSimStep(b);
      if (b['OUT:0']) return { ok: false, msg: 'Bahaya! Saat Overload (IN:3) = 1, Motor 1 masih tetap jalan. Pasang kontak NC pada Overload.' };
      b['IN:3'] = false; b['IN:0'] = true; runSimStep(b); b['IN:0'] = false; b['IN:1'] = false; runSimStep(b);
      if (b['OUT:0']) return { ok: false, msg: 'Saat PB Stop (NC) ditekan (menjadi 0), Motor 1 tidak berhenti!' };
      return { ok: true, msg: 'Luar biasa! Rangkaian DOL Seal-In lengkap dengan proteksi Stop (NC) & Overload berhasil lulus semua uji keselamatan.' };
    },
  },
  {
    id: 'm_alarm_latch',
    title: 'Misi 2: Pengunci Alarm (SET/RST) Dominan Aman',
    desc: 'Kunci Alarm (OUT:3) menjadi ON saat Sensor A (IN:4) aktif sesaat. Alarm hanya boleh di-reset oleh PB Reset (IN:5) JIKA Sensor A sudah kembali aman (0)!',
    verify: (runSimStep) => {
      const b = { 'IN:0': false, 'IN:1': true, 'IN:2': true, 'IN:3': false, 'IN:4': false, 'IN:5': false };
      runSimStep(b, true);
      b['IN:4'] = true; runSimStep(b);
      if (!b['OUT:3']) return { ok: false, msg: 'Saat Sensor A = 1, Alarm (OUT:3) belum menyala.' };
      b['IN:4'] = false; runSimStep(b);
      if (!b['OUT:3']) return { ok: false, msg: 'Saat Sensor A kembali 0, Alarm ikut padam! Gunakan SET atau Seal-In untuk mengunci alarm.' };
      b['IN:4'] = true; b['IN:5'] = true; runSimStep(b);
      if (!b['OUT:3']) return { ok: false, msg: 'Saat Sensor A MASIH bahaya (1) dan Reset ditekan, Alarm tidak boleh padam dulu! Tambahkan syarat NC Sensor A pada rung Reset.' };
      b['IN:4'] = false; b['IN:5'] = true; runSimStep(b);
      if (b['OUT:3']) return { ok: false, msg: 'Saat Sensor A sudah aman (0) dan PB Reset (IN:5) ditekan, Alarm belum mau padam (RST).' };
      return { ok: true, msg: 'Sempurna! Logika Alarm Latch & Reset Aman (standar ISA-18.2) kamu bekerja tepat sasaran.' };
    },
  },
  {
    id: 'm_interlock_2m',
    title: 'Misi 3: Saling Kunci (Interlock) Dua Motor',
    desc: 'PB Start (IN:0) menyalakan Motor 1 (OUT:0) dan Sensor A (IN:4) menyalakan Motor 2 (OUT:1), tetapi keduanya TIDAK BOLEH menyala bersamaan (gunakan kontak NC silang)!',
    verify: (runSimStep) => {
      const b = { 'IN:0': true, 'IN:1': true, 'IN:2': true, 'IN:3': false, 'IN:4': false, 'IN:5': false };
      runSimStep(b, true);
      if (!b['OUT:0'] || b['OUT:1']) return { ok: false, msg: 'Saat IN:0 = 1 saja, Motor 1 (OUT:0) harus ON dan Motor 2 harus OFF.' };
      b['IN:0'] = false; b['IN:4'] = true; runSimStep(b, true);
      if (!b['OUT:1'] || b['OUT:0']) return { ok: false, msg: 'Saat IN:4 = 1 saja, Motor 2 (OUT:1) harus ON dan Motor 1 harus OFF.' };
      b['IN:0'] = true; b['IN:4'] = false; runSimStep(b, true);
      b['IN:4'] = true; runSimStep(b);
      if (b['OUT:0'] && b['OUT:1']) return { ok: false, msg: 'Korsleting! Saat IN:0 dan IN:4 ditekan bersamaan, kedua motor menyala serentak. Pasang kontak NC Motor 2 di rung Motor 1 dan NC Motor 1 di rung Motor 2.' };
      return { ok: true, msg: 'Mantap! Cross-Interlock (pengunci silang) berhasil mencegah Motor 1 dan Motor 2 aktif bersamaan.' };
    },
  },
];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadSavedRungs() {
  try {
    const raw = localStorage.getItem(EDITOR_STORAGE);
    if (!raw) return clone(TEMPLATES.seal_in);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : clone(TEMPLATES.seal_in);
  } catch {
    return clone(TEMPLATES.seal_in);
  }
}

const edState = {
  missionId: 'free',
  missionResult: null,
  rungs: loadSavedRungs(),
  bits: {
    'IN:0': false,
    'IN:1': true,
    'IN:2': true,
    'IN:3': false,
    'IN:4': false,
    'IN:5': false,
    'OUT:0': false,
    'OUT:1': false,
    'OUT:2': false,
    'OUT:3': false,
    'MEM:0': false,
    'MEM:1': false,
    'TMR:0': false,
    'CNT:0': false,
  },
  prevBits: {},
  tmrAcc: 0,
  tofAcc: 0,
  tmrPreset: 5.0,
  cntVal: 0,
  cntPreset: 5,
  prevCntIn: false,
  lastTick: Date.now(),
  selectedRung: 0,
};

let loopHandle = null;
let mountHost = null;
let activeVendorId = 'mitsubishi';

export function stopLadderEditor() {
  if (loopHandle) {
    clearInterval(loopHandle);
    loopHandle = null;
  }
}

function saveRungs() {
  try {
    localStorage.setItem(EDITOR_STORAGE, JSON.stringify(edState.rungs));
  } catch {
    // ignore storage errors
  }
}

function fmtAddr(key, v) {
  const [kind, numStr] = key.split(':');
  const n = Number(numStr);
  if (kind === 'IN') return v.addr.input(n);
  if (kind === 'OUT') return v.addr.output(n);
  if (kind === 'MEM') return v.addr.mem(n);
  if (kind === 'TMR') return v.addr.timer(n);
  if (kind === 'CNT') return v.addr.counter(n);
  return key;
}

function evalContactOnMap(type, key, bitsMap, prevMap, trackEdge) {
  if (type === 'NONE') return true;
  const val = Boolean(bitsMap[key]);
  if (type === 'NO') return val;
  if (type === 'NC') return !val;
  if (type === 'POS') {
    const prev = Boolean(prevMap[key]);
    return trackEdge ? (val && !prev) : val;
  }
  return val;
}

function scanOnce(dt, trackEdge = false) {
  const v = getVendor(activeVendorId);
  const renderedRungs = [];
  let tonActive = false;
  let tofActive = false;

  if (edState.bits['IN:5']) {
    edState.cntVal = 0;
    edState.bits['CNT:0'] = false;
  }

  edState.rungs.forEach((r, idx) => {
    const c1 = evalContactOnMap(r.c1Type, r.c1Addr, edState.bits, edState.prevBits, trackEdge);
    const br = r.branchEnable ? Boolean(edState.bits[r.branchAddr]) : false;
    const afterC1 = r.branchEnable ? (c1 || br) : c1;
    const afterC2 = afterC1 && evalContactOnMap(r.c2Type, r.c2Addr, edState.bits, edState.prevBits, trackEdge);
    const afterC3 = afterC2 && evalContactOnMap(r.c3Type, r.c3Addr, edState.bits, edState.prevBits, trackEdge);

    if (r.outType === 'COIL') {
      edState.bits[r.outAddr] = afterC3;
    } else if (r.outType === 'SET') {
      if (afterC3) edState.bits[r.outAddr] = true;
    } else if (r.outType === 'RST') {
      if (afterC3) {
        edState.bits[r.outAddr] = false;
        if (r.outAddr === 'CNT:0') edState.cntVal = 0;
      }
    } else if (r.outType === 'TON') {
      tonActive = true;
      if (afterC3) edState.tmrAcc = Math.min(edState.tmrPreset, edState.tmrAcc + dt);
      else edState.tmrAcc = 0;
      edState.bits['TMR:0'] = edState.tmrAcc >= edState.tmrPreset;
    } else if (r.outType === 'TOF') {
      tofActive = true;
      if (afterC3) {
        edState.tofAcc = edState.tmrPreset;
        edState.bits['TMR:0'] = true;
      } else {
        edState.tofAcc = Math.max(0, edState.tofAcc - dt);
        edState.bits['TMR:0'] = edState.tofAcc > 0;
      }
    } else if (r.outType === 'CTU') {
      if (trackEdge && afterC3 && !edState.prevCntIn) {
        edState.cntVal = Math.min(99, edState.cntVal + 1);
      }
      if (trackEdge) edState.prevCntIn = afterC3;
      edState.bits['CNT:0'] = edState.cntVal >= edState.cntPreset;
    }

    const elements = [];
    if (r.branchEnable) {
      elements.push({
        type: 'BRANCH',
        activeTop: c1,
        activeBottom: br,
        activeOut: afterC1,
        top: [{ type: r.c1Type === 'NONE' ? 'NO' : r.c1Type, addr: fmtAddr(r.c1Addr, v), active: c1 }],
        bottom: [{ type: 'NO', addr: fmtAddr(r.branchAddr, v), label: 'Seal/OR', active: br }],
      });
    } else if (r.c1Type !== 'NONE') {
      elements.push({ type: r.c1Type, addr: fmtAddr(r.c1Addr, v), active: c1 });
    }
    if (r.c2Type !== 'NONE') {
      elements.push({ type: r.c2Type, addr: fmtAddr(r.c2Addr, v), active: afterC2 });
    }
    if (r.c3Type !== 'NONE') {
      elements.push({ type: r.c3Type, addr: fmtAddr(r.c3Addr, v), active: afterC3 });
    }

    if (r.outType === 'TON') {
      elements.push({
        type: 'TON',
        addr: fmtAddr('TMR:0', v),
        sub: `${edState.tmrAcc.toFixed(1)}s / ${v.timerPresetText(edState.tmrPreset)}`,
        active: edState.bits['TMR:0'],
        wireActive: afterC3,
      });
    } else if (r.outType === 'TOF') {
      elements.push({
        type: 'TOF',
        addr: fmtAddr('TMR:0', v),
        sub: `${edState.tofAcc.toFixed(1)}s / ${v.timerPresetText(edState.tmrPreset)}`,
        active: edState.bits['TMR:0'],
        wireActive: afterC3,
      });
    } else if (r.outType === 'CTU') {
      elements.push({
        type: 'CTU',
        addr: fmtAddr('CNT:0', v),
        sub: `CV=${edState.cntVal} / PV=${edState.cntPreset}`,
        active: edState.bits['CNT:0'],
        wireActive: afterC3,
      });
    } else {
      elements.push({
        type: r.outType,
        addr: fmtAddr(r.outAddr, v),
        active: r.outType === 'COIL' ? afterC3 : Boolean(edState.bits[r.outAddr]),
        wireActive: afterC3,
      });
    }

    renderedRungs.push({
      number: String(idx).padStart(3, '0'),
      comment: r.comment || `Rung ${idx + 1}`,
      leftRailOn: true,
      power: afterC3,
      elements,
    });
  });

  if (!tonActive && !tofActive) {
    edState.tmrAcc = 0;
    edState.tofAcc = 0;
    edState.bits['TMR:0'] = false;
  }

  if (trackEdge) {
    edState.prevBits = { ...edState.bits };
  }

  return renderedRungs;
}

function runHeadlessMissionCheck(mission) {
  let prev = {};
  const runSimStep = (bitsObj, resetOutputs = false) => {
    if (resetOutputs) {
      ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'MEM:1', 'TMR:0', 'CNT:0'].forEach((k) => { bitsObj[k] = false; });
      prev = { ...bitsObj };
    }
    // Run 2 scan passes so seal-ins / internal flags settle cleanly
    for (let pass = 0; pass < 2; pass++) {
      edState.rungs.forEach((r) => {
        const c1 = evalContactOnMap(r.c1Type, r.c1Addr, bitsObj, prev, pass === 0);
        const br = r.branchEnable ? Boolean(bitsObj[r.branchAddr]) : false;
        const a1 = r.branchEnable ? (c1 || br) : c1;
        const a2 = a1 && evalContactOnMap(r.c2Type, r.c2Addr, bitsObj, prev, pass === 0);
        const a3 = a2 && evalContactOnMap(r.c3Type, r.c3Addr, bitsObj, prev, pass === 0);
        if (r.outType === 'COIL') bitsObj[r.outAddr] = a3;
        else if (r.outType === 'SET' && a3) bitsObj[r.outAddr] = true;
        else if (r.outType === 'RST' && a3) bitsObj[r.outAddr] = false;
      });
      prev = { ...bitsObj };
    }
  };
  return mission.verify(runSimStep);
}

function generateSTCode(v) {
  return edState.rungs.map((r, idx) => {
    const parts = [];
    const fmtC = (t, a) => (t === 'NO' ? fmtAddr(a, v) : t === 'NC' ? `NOT ${fmtAddr(a, v)}` : t === 'POS' ? `R_TRIG(${fmtAddr(a, v)})` : '');
    const c1Expr = fmtC(r.c1Type, r.c1Addr);
    if (r.branchEnable) {
      parts.push(`(${c1Expr || 'TRUE'} OR ${fmtAddr(r.branchAddr, v)})`);
    } else if (c1Expr) {
      parts.push(c1Expr);
    }
    if (r.c2Type !== 'NONE') parts.push(fmtC(r.c2Type, r.c2Addr));
    if (r.c3Type !== 'NONE') parts.push(fmtC(r.c3Type, r.c3Addr));
    const cond = parts.length ? parts.join(' AND ') : 'TRUE';
    const out = fmtAddr(r.outAddr, v);
    const cmt = r.comment ? `// Rung ${idx}: ${r.comment}\n` : '';
    if (r.outType === 'COIL') return `${cmt}${out} := ${cond};`;
    if (r.outType === 'SET') return `${cmt}IF ${cond} THEN ${out} := TRUE; END_IF;`;
    if (r.outType === 'RST') return `${cmt}IF ${cond} THEN ${out} := FALSE; END_IF;`;
    if (r.outType === 'TOF') return `${cmt}${fmtAddr('TMR:0', v)}_TOF(IN := ${cond}, PT := T#${edState.tmrPreset}s);`;
    if (r.outType === 'CTU') return `${cmt}${fmtAddr('CNT:0', v)}(CU := ${cond}, R := ${fmtAddr('IN:5', v)}, PV := ${edState.cntPreset});`;
    return `${cmt}${fmtAddr('TMR:0', v)}(IN := ${cond}, PT := T#${edState.tmrPreset}s);`;
  }).join('\n\n');
}

function renderLiveArea() {
  if (!mountHost) return;
  const v = getVendor(activeVendorId);
  const rungs = scanOnce(0, false);
  const svgHost = mountHost.querySelector('#edSvgHost');
  if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);

  // Detect Double Coil warning
  const seenCoils = {};
  const dupes = [];
  edState.rungs.forEach((r) => {
    if (r.outType === 'COIL') {
      if (seenCoils[r.outAddr]) dupes.push(fmtAddr(r.outAddr, v));
      seenCoils[r.outAddr] = true;
    }
  });
  const warnHost = mountHost.querySelector('#edWarningHost');
  if (warnHost) {
    warnHost.innerHTML = dupes.length
      ? `<div class="callout callout-warn" style="margin:10px 0 0;"><strong>Peringatan Double Coil Syndrome:</strong> Output <code>${[...new Set(dupes)].join(', ')}</code> dipakai pada lebih dari satu koil biasa <code>( )</code>. Rung terbawah akan selalu menimpa hasil rung di atasnya!</div>`
      : '';
  }

  const outHost = mountHost.querySelector('#edOutputLamps');
  if (outHost) {
    outHost.innerHTML = ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'TMR:0', 'CNT:0'].map((k) => {
      const on = Boolean(edState.bits[k]);
      return `<span class="tag ${on ? 'tag-green' : 'tag-slate'} mono">${fmtAddr(k, v)}: ${on ? 'ON' : 'OFF'}</span>`;
    }).join('');
  }

  const stHost = mountHost.querySelector('#edStHost');
  if (stHost) stHost.textContent = generateSTCode(v);
}

export function mountLadderEditor(container, vendorId) {
  stopLadderEditor();
  mountHost = container;
  activeVendorId = vendorId;
  const v = getVendor(vendorId);
  if (edState.selectedRung >= edState.rungs.length) edState.selectedRung = 0;

  const opts = (list, selected) =>
    list.map((it) => `<option value="${it.key}" ${it.key === selected ? 'selected' : ''}>${fmtAddr(it.key, v)} (${it.label})</option>`).join('');

  const typeOpts = (sel, allowNone = true) => `
    ${allowNone ? `<option value="NONE" ${sel === 'NONE' ? 'selected' : ''}>— (Kosong)</option>` : ''}
    <option value="NO" ${sel === 'NO' ? 'selected' : ''}>NO | | (Normal Terbuka)</option>
    <option value="NC" ${sel === 'NC' ? 'selected' : ''}>NC |/| (Normal Tertutup)</option>
    <option value="POS" ${sel === 'POS' ? 'selected' : ''}>POS |P| (Rising Edge 0→1)</option>
  `;

  const r = edState.rungs[edState.selectedRung];
  const curMission = MISSIONS.find((m) => m.id === edState.missionId) || MISSIONS[0];

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Editor Ladder Diagram Manual</h1>
        <p>Gambar sendiri logika PLC hingga 8 rung, geser urutan eksekusi <em>scan</em>, uji dengan tantangan otomatis, dan lihat terjemahan langsung ke <strong>Structured Text (ST)</strong>.</p>
      </div>
      <span class="tag tag-blue">Notasi: ${v.shortName}</span>
    </div>

    <!-- Interactive Practice Missions -->
    <div class="mission-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:12.5px;color:var(--accent);">Misi Latihan:</strong>
          <select id="edMissionSel" class="num-input" style="width:auto;font-family:var(--font-sans);font-weight:600;padding:4px 8px;">
            ${MISSIONS.map((m) => `<option value="${m.id}" ${m.id === curMission.id ? 'selected' : ''}>${m.title}</option>`).join('')}
          </select>
        </div>
        ${curMission.verify ? `<button class="btn btn-sm btn-success" id="edVerifyMissionBtn">✓ Uji Rangkaian Misi</button>` : ''}
      </div>
      <p style="font-size:13px;margin-top:6px;">${curMission.desc}</p>
      ${edState.missionResult ? `<div class="quiz-feedback ${edState.missionResult.ok ? 'ok' : 'err'}" style="margin-top:8px;"><strong>${edState.missionResult.ok ? 'LULUS UJI!' : 'Belum Lulus:'}</strong> ${edState.missionResult.msg}</div>` : ''}
    </div>

    <div class="surface">
      <div class="surface-header">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:12px;font-weight:700;color:var(--ink-muted);">Template:</span>
          <button class="btn btn-sm btn-secondary" data-tpl="seal_in">DOL Seal-In</button>
          <button class="btn btn-sm btn-secondary" data-tpl="latch">Latch SET/RST</button>
          <button class="btn btn-sm btn-secondary" data-tpl="ton_delay">Timer TON (5s)</button>
          <button class="btn btn-sm btn-secondary" data-tpl="empty">Kosong</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-primary" id="edAddRung">+ Rung Baru</button>
          <button class="btn btn-sm btn-secondary" id="edDupRung" title="Gandakan rung terpilih">Duplikat</button>
          <button class="btn btn-sm btn-secondary" id="edImportBtn">Impor JSON</button>
          <button class="btn btn-sm btn-secondary" id="edExportBtn">Ekspor JSON</button>
          <input type="file" id="edImportFile" accept="application/json" hidden />
        </div>
      </div>

      <div class="ladder-frame" id="edSvgHost"></div>
      <div id="edWarningHost"></div>

      <div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <span style="font-size:12px;font-weight:700;color:var(--ink-muted);margin-right:4px;">Status Memori:</span>
        <div id="edOutputLamps" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:16px;align-items:start;">
      <!-- Rung Inspector / Editor Controls -->
      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">Edit Rung ${String(edState.selectedRung).padStart(3, '0')}</div>
            <div class="surface-subtitle">Urutan atas-ke-bawah menentukan urutan eksekusi CPU PLC.</div>
          </div>
          <div style="display:flex;gap:5px;">
            <button class="btn btn-xs btn-secondary" id="edMoveUp" ${edState.selectedRung === 0 ? 'disabled' : ''} title="Geser rung ke atas">↑ Naik</button>
            <button class="btn btn-xs btn-secondary" id="edMoveDown" ${edState.selectedRung >= edState.rungs.length - 1 ? 'disabled' : ''} title="Geser rung ke bawah">↓ Turun</button>
            <button class="btn btn-xs btn-danger" id="edDelRung" ${edState.rungs.length <= 1 ? 'disabled' : ''}>Hapus</button>
          </div>
        </div>

        <div class="pill-tabs" style="margin-bottom:12px;">
          ${edState.rungs.map((_, idx) => `<button class="pill-tab ${idx === edState.selectedRung ? 'active' : ''}" data-sel-rung="${idx}">Rung ${String(idx).padStart(3, '0')}</button>`).join('')}
        </div>

        <div class="slider-row">
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Komentar / Penjelasan Rung</label>
          <input type="text" class="num-input" style="font-family:var(--font-sans)" id="edComment" value="${String(r.comment || '').replace(/"/g, '&quot;')}" />
        </div>

        <div class="grid-2" style="gap:10px;margin-bottom:10px;">
          <div class="sandbox-slot">
            <label>Kontak 1</label>
            <select id="edC1Type">${typeOpts(r.c1Type, false)}</select>
            <select id="edC1Addr">${opts(BIT_SLOTS, r.c1Addr)}</select>
          </div>
          <div class="sandbox-slot">
            <label>Branch Paralel (OR / Seal-In)</label>
            <select id="edBranchOn">
              <option value="0" ${!r.branchEnable ? 'selected' : ''}>Tidak Aktif</option>
              <option value="1" ${r.branchEnable ? 'selected' : ''}>Aktif (OR / Pengunci)</option>
            </select>
            <select id="edBranchAddr" ${!r.branchEnable ? 'disabled' : ''}>${opts(BIT_SLOTS, r.branchAddr)}</select>
          </div>
          <div class="sandbox-slot">
            <label>Kontak 2 (Seri / AND)</label>
            <select id="edC2Type">${typeOpts(r.c2Type, true)}</select>
            <select id="edC2Addr" ${r.c2Type === 'NONE' ? 'disabled' : ''}>${opts(BIT_SLOTS, r.c2Addr)}</select>
          </div>
          <div class="sandbox-slot">
            <label>Kontak 3 (Seri / AND)</label>
            <select id="edC3Type">${typeOpts(r.c3Type, true)}</select>
            <select id="edC3Addr" ${r.c3Type === 'NONE' ? 'disabled' : ''}>${opts(BIT_SLOTS, r.c3Addr)}</select>
          </div>
        </div>

        <div class="sandbox-slot">
          <label>Instruksi Output (Kanan)</label>
          <div class="grid-2" style="gap:8px;">
            <select id="edOutType">
              <option value="COIL" ${r.outType === 'COIL' ? 'selected' : ''}>COIL ( ) — Output Biasa</option>
              <option value="SET" ${r.outType === 'SET' ? 'selected' : ''}>SET (S) — Latch / Kunci ON</option>
              <option value="RST" ${r.outType === 'RST' ? 'selected' : ''}>RST (R) — Unlatch / Reset</option>
              <option value="TON" ${r.outType === 'TON' ? 'selected' : ''}>TON — Tunda Nyala 5 dtk</option>
              <option value="TOF" ${r.outType === 'TOF' ? 'selected' : ''}>TOF — Tunda Mati 5 dtk</option>
              <option value="CTU" ${r.outType === 'CTU' ? 'selected' : ''}>CTU — Counter 5x</option>
            </select>
            <select id="edOutAddr" ${r.outType === 'TON' || r.outType === 'TOF' || r.outType === 'CTU' ? 'disabled' : ''}>
              ${opts(OUT_SLOTS, r.outType === 'TON' || r.outType === 'TOF' ? 'TMR:0' : r.outType === 'CTU' ? 'CNT:0' : r.outAddr)}
            </select>
          </div>
        </div>
      </div>

      <!-- Virtual Inputs + Auto ST Preview -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="surface" style="margin:0;">
          <div class="surface-title" style="margin-bottom:4px;">Sakelar Input Virtual</div>
          <div class="surface-subtitle" style="margin-bottom:10px;">Klik untuk mengubah sinyal input dan menguji hasil gambarmu.</div>
          <div class="sim-controls-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
            ${INPUT_SLOTS.map((it) => {
              const on = Boolean(edState.bits[it.key]);
              const isFault = it.key === 'IN:3';
              return `
                <button class="io-switch ${on ? (isFault ? 'trip' : 'on') : ''}" data-ed-in="${it.key}">
                  <div class="io-switch-top">
                    <span class="io-switch-addr">${fmtAddr(it.key, v)}</span>
                    <span class="io-led"></span>
                  </div>
                  <div class="io-switch-name">${it.label}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="surface" style="margin:0;">
          <div class="surface-title" style="margin-bottom:4px;">Terjemahan Otomatis → Structured Text (ST)</div>
          <div class="surface-subtitle" style="margin-bottom:8px;">Melihat kesetaraan langsung antara diagram tangga dan bahasa teks IEC 61131-3.</div>
          <pre class="code-block" id="edStHost" style="font-size:12px;"></pre>
        </div>
      </div>
    </div>
  `;

  // Mission handlers
  container.querySelector('#edMissionSel').addEventListener('change', (e) => {
    edState.missionId = e.target.value;
    edState.missionResult = null;
    mountLadderEditor(container, vendorId);
  });

  const verifyBtn = container.querySelector('#edVerifyMissionBtn');
  if (verifyBtn && curMission.verify) {
    verifyBtn.addEventListener('click', () => {
      edState.missionResult = runHeadlessMissionCheck(curMission);
      mountLadderEditor(container, vendorId);
    });
  }

  // Template buttons
  container.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      edState.rungs = clone(TEMPLATES[btn.dataset.tpl]);
      edState.selectedRung = 0;
      edState.tmrAcc = 0;
      edState.tofAcc = 0;
      edState.cntVal = 0;
      edState.missionResult = null;
      saveRungs();
      mountLadderEditor(container, vendorId);
    });
  });

  // Rung management: Add, Duplicate, Move Up/Down, Delete
  container.querySelector('#edAddRung').addEventListener('click', () => {
    if (edState.rungs.length >= 8) return;
    edState.rungs.push(clone(TEMPLATES.empty[0]));
    edState.selectedRung = edState.rungs.length - 1;
    saveRungs();
    mountLadderEditor(container, vendorId);
  });

  container.querySelector('#edDupRung').addEventListener('click', () => {
    if (edState.rungs.length >= 8) return;
    const copy = clone(edState.rungs[edState.selectedRung]);
    edState.rungs.splice(edState.selectedRung + 1, 0, copy);
    edState.selectedRung += 1;
    saveRungs();
    mountLadderEditor(container, vendorId);
  });

  container.querySelector('#edMoveUp').addEventListener('click', () => {
    const i = edState.selectedRung;
    if (i <= 0) return;
    [edState.rungs[i - 1], edState.rungs[i]] = [edState.rungs[i], edState.rungs[i - 1]];
    edState.selectedRung = i - 1;
    saveRungs();
    mountLadderEditor(container, vendorId);
  });

  container.querySelector('#edMoveDown').addEventListener('click', () => {
    const i = edState.selectedRung;
    if (i >= edState.rungs.length - 1) return;
    [edState.rungs[i + 1], edState.rungs[i]] = [edState.rungs[i], edState.rungs[i + 1]];
    edState.selectedRung = i + 1;
    saveRungs();
    mountLadderEditor(container, vendorId);
  });

  container.querySelector('#edDelRung').addEventListener('click', () => {
    if (edState.rungs.length <= 1) return;
    edState.rungs.splice(edState.selectedRung, 1);
    edState.selectedRung = Math.max(0, edState.selectedRung - 1);
    saveRungs();
    mountLadderEditor(container, vendorId);
  });

  // Export & Import JSON
  container.querySelector('#edExportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ vendor: v.id, rungs: edState.rungs }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ladder-${v.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  const importInput = container.querySelector('#edImportFile');
  container.querySelector('#edImportBtn').addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : parsed.rungs;
        if (Array.isArray(list) && list.length > 0) {
          edState.rungs = list.slice(0, 8);
          edState.selectedRung = 0;
          saveRungs();
          mountLadderEditor(container, vendorId);
        }
      } catch {
        alert('File JSON tidak valid.');
      }
    };
    reader.readAsText(file);
  });

  // Select rung tab
  container.querySelectorAll('[data-sel-rung]').forEach((btn) => {
    btn.addEventListener('click', () => {
      edState.selectedRung = Number(btn.dataset.selRung);
      mountLadderEditor(container, vendorId);
    });
  });

  // Form controls
  const bind = (id, fn, rerender = false) => {
    const el = container.querySelector(id);
    if (!el) return;
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', (e) => {
      fn(e.target.value);
      edState.missionResult = null;
      saveRungs();
      if (rerender) mountLadderEditor(container, vendorId);
      else renderLiveArea();
    });
  };
  bind('#edComment', (val) => { r.comment = val; });
  bind('#edC1Type', (val) => { r.c1Type = val; });
  bind('#edC1Addr', (val) => { r.c1Addr = val; });
  bind('#edBranchOn', (val) => { r.branchEnable = val === '1'; }, true);
  bind('#edBranchAddr', (val) => { r.branchAddr = val; });
  bind('#edC2Type', (val) => { r.c2Type = val; }, true);
  bind('#edC2Addr', (val) => { r.c2Addr = val; });
  bind('#edC3Type', (val) => { r.c3Type = val; }, true);
  bind('#edC3Addr', (val) => { r.c3Type = val === 'NONE' ? 'NONE' : r.c3Type; r.c3Addr = val; });
  bind('#edOutType', (val) => {
    r.outType = val;
    if (val === 'TON' || val === 'TOF') r.outAddr = 'TMR:0';
    else if (val === 'CTU') r.outAddr = 'CNT:0';
    else if (r.outAddr === 'TMR:0' || r.outAddr === 'CNT:0') r.outAddr = 'OUT:0';
  }, true);
  bind('#edOutAddr', (val) => { r.outAddr = val; });

  // Virtual input switches
  container.querySelectorAll('[data-ed-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.edIn;
      edState.bits[k] = !edState.bits[k];
      btn.classList.toggle('on', edState.bits[k] && k !== 'IN:3');
      btn.classList.toggle('trip', edState.bits[k] && k === 'IN:3');
      renderLiveArea();
    });
  });

  // Real-time scan cycle
  edState.lastTick = Date.now();
  edState.prevBits = { ...edState.bits };
  renderLiveArea();
  loopHandle = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.2, (now - edState.lastTick) / 1000);
    edState.lastTick = now;
    const rungs = scanOnce(dt, true);
    const svgHost = mountHost?.querySelector('#edSvgHost');
    if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);
    const outHost = mountHost?.querySelector('#edOutputLamps');
    if (outHost) {
      outHost.innerHTML = ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'TMR:0', 'CNT:0'].map((k) => {
        const on = Boolean(edState.bits[k]);
        return `<span class="tag ${on ? 'tag-green' : 'tag-slate'} mono">${fmtAddr(k, v)}: ${on ? 'ON' : 'OFF'}</span>`;
      }).join('');
    }
  }, 120);
}

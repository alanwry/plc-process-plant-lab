/**
 * Editor Ladder Diagram Manual Interaktif + Simulasi Menu & Setting IDE Asli per Platform
 * Mendukung 7 platform PLC/DCS, Project Tree & Baris Setingan IDE (CPU, I/O, Komunikasi TCP/Modbus,
 * Program, Online), 9 template siap pakai, blok komunikasi langsung di Ladder (COMM_RD / COMM_WR),
 * kontak NO/NC/POS, branch paralel OR, COIL/SET/RST/TON/TOF/TP/CTU/CTD, 4 misi otomatis, dan Auto ST.
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG, setLadderRenderStyle } from './ladder-renderer.js';
import { getIdeProfile, getIdeChoices, sameSubnet24 } from './ide-profiles.js';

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
  { key: 'MEM:1', label: 'Comm_OK' },
  { key: 'TMR:0', label: 'Timer T0' },
  { key: 'CNT:0', label: 'Counter C0' },
];

const OUT_SLOTS = [
  { key: 'OUT:0', label: 'Motor 1' },
  { key: 'OUT:1', label: 'Motor 2' },
  { key: 'OUT:2', label: 'Lampu' },
  { key: 'OUT:3', label: 'Alarm' },
  { key: 'MEM:0', label: 'Flag M0' },
  { key: 'MEM:1', label: 'Comm_OK' },
  { key: 'TMR:0', label: 'Timer T0 (5s)' },
  { key: 'CNT:0', label: 'Counter C0 (5x)' },
];

const TEMPLATES = {
  seal_in: [
    {
      comment: 'DOL Motor Starter dengan Seal-In (pengunci otomatis)',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: true, branchAddr: 'OUT:0',
      c2Type: 'NO', c2Addr: 'IN:1', c3Type: 'NO', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  latch: [
    {
      comment: 'Sensor A mengunci (SET / latching) Alarm',
      c1Type: 'NO', c1Addr: 'IN:4', branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'SET', outAddr: 'OUT:3',
    },
    {
      comment: 'PB Reset membuka kunci (RST) Alarm hanya saat Sensor A sudah aman',
      c1Type: 'NO', c1Addr: 'IN:5', branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NC', c2Addr: 'IN:4', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'RST', outAddr: 'OUT:3',
    },
  ],
  ton_delay: [
    {
      comment: 'Start mengunci permintaan jalan (Flag M0)',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: true, branchAddr: 'MEM:0',
      c2Type: 'NO', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'MEM:0',
    },
    {
      comment: 'Timer TON menghitung 5 detik sebelum Motor 1 jalan',
      c1Type: 'NO', c1Addr: 'MEM:0', branchEnable: false, branchAddr: 'MEM:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'TON', outAddr: 'TMR:0',
    },
    {
      comment: 'Setelah 5 detik selesai, Motor 1 menyala',
      c1Type: 'NO', c1Addr: 'TMR:0', branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  tof_tp: [
    {
      comment: 'Timer Pulse (TP): sentuh PB Start sesaat → Lampu menyala tepat 5 detik',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: false, branchAddr: 'TMR:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'TP', outAddr: 'TMR:0',
    },
    {
      comment: 'Output mengikuti status pulsa Timer T0',
      c1Type: 'NO', c1Addr: 'TMR:0', branchEnable: false, branchAddr: 'OUT:2',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:2',
    },
  ],
  ctu_ctd: [
    {
      comment: 'CTU: Tiap pulsa Sensor A menaikkan hitungan (+1) hingga Preset 5',
      c1Type: 'POS', c1Addr: 'IN:4', branchEnable: false, branchAddr: 'CNT:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'CTU', outAddr: 'CNT:0',
    },
    {
      comment: 'CTD: Tiap pulsa PB Start menurunkan hitungan (−1)',
      c1Type: 'POS', c1Addr: 'IN:0', branchEnable: false, branchAddr: 'CNT:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'CTD', outAddr: 'CNT:0',
    },
    {
      comment: 'Nyalakan Lampu Penuh saat Counter mencapai target (5)',
      c1Type: 'NO', c1Addr: 'CNT:0', branchEnable: false, branchAddr: 'OUT:2',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:2',
    },
  ],
  permissive: [
    {
      comment: 'Permissive (Sensor A) hanya di syarat Start; E-Stop & Overload di jalur utama',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: true, branchAddr: 'OUT:0',
      c2Type: 'NO', c2Addr: 'IN:2', c3Type: 'NC', c3Addr: 'IN:3',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  comm_modbus: [
    {
      comment: 'Aktifkan Polling Baca VFD via TCP/Modbus saat PB Start=1 & E-Stop Sehat (1)',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: false, branchAddr: 'MEM:1',
      c2Type: 'NO', c2Addr: 'IN:2', c3Type: 'NONE', c3Addr: 'IN:1',
      outType: 'COMM_RD', outAddr: 'MEM:1',
    },
    {
      comment: 'Indikator Lampu menyala hijau jika Komunikasi TCP/Modbus berhasil (DONE)',
      c1Type: 'NO', c1Addr: 'MEM:1', branchEnable: false, branchAddr: 'OUT:2',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:2',
    },
    {
      comment: 'Alarm menyala jika permintaan aktif tapi komunikasi GAGAL (beda subnet / putus)',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NC', c2Addr: 'MEM:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:3',
    },
  ],
  comm_write: [
    {
      comment: 'Kirim Perintah Run/Speed ke VFD via TCP/Modbus (COMM_WR) saat aman',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: true, branchAddr: 'OUT:0',
      c2Type: 'NO', c2Addr: 'IN:1', c3Type: 'NO', c3Addr: 'IN:2',
      outType: 'COMM_WR', outAddr: 'MEM:1',
    },
    {
      comment: 'Konfirmasi Motor 1 aktif jika pengiriman perintah komunikasi berhasil',
      c1Type: 'NO', c1Addr: 'MEM:1', branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  empty: [
    {
      comment: 'Rung baru — silakan susun kontak dan output di bawah',
      c1Type: 'NO', c1Addr: 'IN:0', branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1', c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
};

const MISSIONS = [
  {
    id: 'free',
    title: 'Mode Bebas (Eksplorasi + Setting IDE)',
    desc: 'Bebas merangkai hingga 8 rung termasuk blok komunikasi TCP/Modbus, dan eksplorasi struktur menu IDE asli tiap merek PLC.',
  },
  {
    id: 'm_motor_safe',
    title: 'Misi 1: Pengunci Motor + Proteksi Overload',
    desc: 'Buat Motor 1 (OUT:0) menyala terkunci (Seal-In) saat PB Start (IN:0) ditekan sesaat, dan WAJIB mati jika PB Stop NC (IN:1) menjadi 0 ATAU Overload (IN:3) aktif menjadi 1.',
    verify: (runSimStep) => {
      const b = { 'IN:0': false, 'IN:1': true, 'IN:2': true, 'IN:3': false, 'IN:4': false, 'IN:5': false };
      runSimStep(b, true);
      if (b['OUT:0']) return { ok: false, msg: 'Motor 1 tidak boleh langsung menyala sebelum PB Start ditekan.' };
      b['IN:0'] = true; runSimStep(b);
      if (!b['OUT:0']) return { ok: false, msg: 'Saat PB Start = 1 (Stop=1, Overload=0), Motor 1 belum menyala.' };
      b['IN:0'] = false; runSimStep(b);
      if (!b['OUT:0']) return { ok: false, msg: 'Saat PB Start dilepas kembali ke 0, Motor 1 ikut mati! Tambahkan Branch Paralel (Seal-In) dengan alamat Motor 1.' };
      b['IN:3'] = true; runSimStep(b);
      if (b['OUT:0']) return { ok: false, msg: 'Bahaya! Saat Overload (IN:3) = 1, Motor 1 masih tetap jalan. Pasang kontak NC pada Overload.' };
      b['IN:3'] = false; b['IN:0'] = true; runSimStep(b); b['IN:0'] = false; b['IN:1'] = false; runSimStep(b);
      if (b['OUT:0']) return { ok: false, msg: 'Saat PB Stop (NC) ditekan (menjadi 0), Motor 1 tidak berhenti!' };
      return { ok: true, msg: 'Luar biasa! Rangkaian DOL Seal-In lengkap dengan proteksi Stop (NC) & Overload lulus semua uji keselamatan.' };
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
      return { ok: true, msg: 'Sempurna! Logika Alarm Latch & Reset Aman (standar ISA-18.2) bekerja tepat sasaran.' };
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
      if (b['OUT:0'] && b['OUT:1']) return { ok: false, msg: 'Korsleting! Saat IN:0 dan IN:4 aktif bersamaan, kedua motor menyala serentak. Pasang kontak NC silang.' };
      return { ok: true, msg: 'Mantap! Cross-Interlock (pengunci silang) berhasil mencegah Motor 1 dan Motor 2 aktif bersamaan.' };
    },
  },
  {
    id: 'm_comm_tcp',
    title: 'Misi 4: Baca VFD via Komunikasi TCP/Modbus',
    desc: 'Gunakan blok COMM_RD (Baca TCP/Modbus) yang dipicu oleh PB Start (IN:0) & E-Stop NC (IN:2), lalu pastikan IP PLC & IP Target di Panel Setting IDE berada di satu subnet yang sama dan kabel terhubung!',
    verify: (runSimStep) => {
      const net = checkCommHealth();
      if (!net.ok) return { ok: false, msg: `Setting komunikasi di Panel IDE belum sehat: ${net.reason}. Samakan subnet IP PLC & Target dan pastikan kabel LAN tersambung!` };
      const hasComm = edState.rungs.some((r) => r.outType === 'COMM_RD' || r.outType === 'COMM_WR');
      if (!hasComm) return { ok: false, msg: 'Belum ada blok komunikasi (COMM_RD / COMM_WR) pada rung Ladder Anda.' };
      const b = { 'IN:0': false, 'IN:1': true, 'IN:2': true, 'IN:3': false, 'IN:4': false, 'IN:5': false };
      runSimStep(b, true);
      if (b['MEM:1']) return { ok: false, msg: 'Komunikasi tidak boleh aktif sebelum PB Start (IN:0) ditekan.' };
      b['IN:0'] = true; runSimStep(b);
      if (!b['MEM:1']) return { ok: false, msg: 'Saat PB Start=1 & E-Stop=1, blok COMM_RD belum menghasilkan status DONE (MEM:1).' };
      b['IN:2'] = false; runSimStep(b);
      if (b['MEM:1']) return { ok: false, msg: 'Saat E-Stop ditekan (0), blok komunikasi harus berhenti (tambahkan kontak NO E-Stop).' };
      return { ok: true, msg: 'Hebat! Setting IP/Subnet IDE cocok dan blok komunikasi TCP/Modbus di Ladder berjalan aman.' };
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
    'IN:0': false, 'IN:1': true, 'IN:2': true, 'IN:3': false, 'IN:4': false, 'IN:5': false,
    'OUT:0': false, 'OUT:1': false, 'OUT:2': false, 'OUT:3': false,
    'MEM:0': false, 'MEM:1': false, 'TMR:0': false, 'CNT:0': false,
  },
  prevBits: {},
  tmrAcc: 0,
  tofAcc: 0,
  tpAcc: 0,
  tpQ: false,
  tpPrevIn: false,
  tmrPreset: 5.0,
  cntVal: 0,
  cntPreset: 5,
  prevCntUp: false,
  prevCntDn: false,
  lastTick: Date.now(),
  selectedRung: 0,

  // IDE Project Tree & Live Communication Settings
  ideNode: 'comm', // 'cpu' | 'io' | 'comm' | 'prog' | 'online'
  commProto: 'Modbus TCP',
  plcIp: '192.168.10.10',
  subnet: '255.255.255.0',
  targetIp: '192.168.10.40',
  port: 502,
  unitId: 1,
  regAddr: '40101',
  cableCut: false,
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
  } catch { /* ignore */ }
}

function checkCommHealth() {
  if (edState.cableCut) return { ok: false, reason: 'Kabel LAN Putus (No Link)' };
  return sameSubnet24(edState.plcIp, edState.targetIp, edState.subnet);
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
  const ide = getIdeProfile(activeVendorId);
  const net = checkCommHealth();
  const renderedRungs = [];
  let timerUsed = false;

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
      timerUsed = true;
      if (afterC3) edState.tmrAcc = Math.min(edState.tmrPreset, edState.tmrAcc + dt);
      else edState.tmrAcc = 0;
      edState.bits['TMR:0'] = edState.tmrAcc >= edState.tmrPreset;
    } else if (r.outType === 'TOF') {
      timerUsed = true;
      if (afterC3) {
        edState.tofAcc = edState.tmrPreset;
        edState.bits['TMR:0'] = true;
      } else {
        edState.tofAcc = Math.max(0, edState.tofAcc - dt);
        edState.bits['TMR:0'] = edState.tofAcc > 0;
      }
    } else if (r.outType === 'TP') {
      timerUsed = true;
      if (afterC3 && !edState.tpPrevIn && !edState.tpQ) {
        edState.tpQ = true;
        edState.tpAcc = 0;
      }
      if (edState.tpQ) {
        edState.tpAcc = Math.min(edState.tmrPreset, edState.tpAcc + dt);
        if (edState.tpAcc >= edState.tmrPreset) {
          edState.tpQ = false;
          edState.tpAcc = 0;
        }
      }
      if (trackEdge) edState.tpPrevIn = afterC3;
      edState.bits['TMR:0'] = edState.tpQ;
    } else if (r.outType === 'CTU') {
      if (trackEdge && afterC3 && !edState.prevCntUp) {
        edState.cntVal = Math.min(99, edState.cntVal + 1);
      }
      if (trackEdge) edState.prevCntUp = afterC3;
      edState.bits['CNT:0'] = edState.cntVal >= edState.cntPreset;
    } else if (r.outType === 'CTD') {
      if (trackEdge && afterC3 && !edState.prevCntDn) {
        edState.cntVal = Math.max(0, edState.cntVal - 1);
      }
      if (trackEdge) edState.prevCntDn = afterC3;
      edState.bits['CNT:0'] = edState.cntVal >= edState.cntPreset;
    } else if (r.outType === 'COMM_RD' || r.outType === 'COMM_WR') {
      edState.bits['MEM:1'] = afterC3 && net.ok;
    }

    const elements = [];
    if (r.branchEnable) {
      elements.push({
        type: 'BRANCH', activeTop: c1, activeBottom: br, activeOut: afterC1,
        top: [{ type: r.c1Type === 'NONE' ? 'NO' : r.c1Type, addr: fmtAddr(r.c1Addr, v), active: c1 }],
        bottom: [{ type: 'NO', addr: fmtAddr(r.branchAddr, v), label: 'Seal/OR', active: br }],
      });
    } else if (r.c1Type !== 'NONE') {
      elements.push({ type: r.c1Type, addr: fmtAddr(r.c1Addr, v), active: c1 });
    }
    if (r.c2Type !== 'NONE') elements.push({ type: r.c2Type, addr: fmtAddr(r.c2Addr, v), active: afterC2 });
    if (r.c3Type !== 'NONE') elements.push({ type: r.c3Type, addr: fmtAddr(r.c3Addr, v), active: afterC3 });

    if (r.outType === 'TON') {
      elements.push({ type: 'TON', addr: fmtAddr('TMR:0', v), sub: `${edState.tmrAcc.toFixed(1)}s / ${v.timerPresetText(edState.tmrPreset)}`, active: edState.bits['TMR:0'], wireActive: afterC3 });
    } else if (r.outType === 'TOF') {
      elements.push({ type: 'TOF', addr: fmtAddr('TMR:0', v), sub: `${edState.tofAcc.toFixed(1)}s / ${v.timerPresetText(edState.tmrPreset)}`, active: edState.bits['TMR:0'], wireActive: afterC3 });
    } else if (r.outType === 'TP') {
      elements.push({ type: 'TP', addr: fmtAddr('TMR:0', v), sub: `${edState.tpAcc.toFixed(1)}s / ${v.timerPresetText(edState.tmrPreset)}`, active: edState.bits['TMR:0'], wireActive: afterC3 });
    } else if (r.outType === 'CTU' || r.outType === 'CTD') {
      elements.push({ type: r.outType, addr: fmtAddr('CNT:0', v), sub: `CV=${edState.cntVal} / PV=${edState.cntPreset}`, active: edState.bits['CNT:0'], wireActive: afterC3 });
    } else if (r.outType === 'COMM_RD' || r.outType === 'COMM_WR') {
      const blkType = r.outType === 'COMM_RD' ? ide.commReadBlock : ide.commWriteBlock;
      const statusSub = !afterC3 ? `${edState.regAddr} (Idle)` : net.ok ? `DONE · ${edState.regAddr}` : 'ERR: Timeout!';
      elements.push({ type: blkType, addr: `${edState.targetIp}:${edState.port}`, sub: statusSub, active: afterC3 && net.ok, wireActive: afterC3 });
    } else {
      elements.push({
        type: r.outType, addr: fmtAddr(r.outAddr, v),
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

  if (!timerUsed) {
    edState.tmrAcc = 0;
    edState.tofAcc = 0;
    edState.tpAcc = 0;
    edState.tpQ = false;
    edState.bits['TMR:0'] = false;
  }
  if (trackEdge) edState.prevBits = { ...edState.bits };
  return renderedRungs;
}

function runHeadlessMissionCheck(mission) {
  let prev = {};
  const net = checkCommHealth();
  const runSimStep = (bitsObj, resetOutputs = false) => {
    if (resetOutputs) {
      ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'MEM:1', 'TMR:0', 'CNT:0'].forEach((k) => { bitsObj[k] = false; });
      prev = { ...bitsObj };
    }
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
        else if (r.outType === 'COMM_RD' || r.outType === 'COMM_WR') bitsObj['MEM:1'] = a3 && net.ok;
      });
      prev = { ...bitsObj };
    }
  };
  return mission.verify(runSimStep);
}

function generateSTCode(v) {
  const ide = getIdeProfile(activeVendorId);
  return edState.rungs.map((r, idx) => {
    const parts = [];
    const fmtC = (t, a) => (t === 'NO' ? fmtAddr(a, v) : t === 'NC' ? `NOT ${fmtAddr(a, v)}` : t === 'POS' ? `R_TRIG(${fmtAddr(a, v)})` : '');
    const c1Expr = fmtC(r.c1Type, r.c1Addr);
    if (r.branchEnable) parts.push(`(${c1Expr || 'TRUE'} OR ${fmtAddr(r.branchAddr, v)})`);
    else if (c1Expr) parts.push(c1Expr);
    if (r.c2Type !== 'NONE') parts.push(fmtC(r.c2Type, r.c2Addr));
    if (r.c3Type !== 'NONE') parts.push(fmtC(r.c3Type, r.c3Addr));
    const cond = parts.length ? parts.join(' AND ') : 'TRUE';
    const out = fmtAddr(r.outAddr, v);
    const cmt = r.comment ? `// Rung ${idx}: ${r.comment}\n` : '';
    if (r.outType === 'COIL') return `${cmt}${out} := ${cond};`;
    if (r.outType === 'SET') return `${cmt}IF ${cond} THEN ${out} := TRUE; END_IF;`;
    if (r.outType === 'RST') return `${cmt}IF ${cond} THEN ${out} := FALSE; END_IF;`;
    if (r.outType === 'TOF') return `${cmt}${fmtAddr('TMR:0', v)}_TOF(IN := ${cond}, PT := T#${edState.tmrPreset}s);`;
    if (r.outType === 'TP') return `${cmt}${fmtAddr('TMR:0', v)}_TP(IN := ${cond}, PT := T#${edState.tmrPreset}s);`;
    if (r.outType === 'CTU') return `${cmt}${fmtAddr('CNT:0', v)}(CU := ${cond}, R := ${fmtAddr('IN:5', v)}, PV := ${edState.cntPreset});`;
    if (r.outType === 'CTD') return `${cmt}${fmtAddr('CNT:0', v)}(CD := ${cond}, PV := ${edState.cntPreset});`;
    if (r.outType === 'COMM_RD' || r.outType === 'COMM_WR') {
      const fn = r.outType === 'COMM_RD' ? ide.commReadBlock : ide.commWriteBlock;
      return `${cmt}${fn}(REQ := ${cond}, IP := '${edState.targetIp}', PORT := ${edState.port}, UNIT := ${edState.unitId}, REG := ${edState.regAddr}, DONE => ${fmtAddr('MEM:1', v)});`;
    }
    return `${cmt}${fmtAddr('TMR:0', v)}(IN := ${cond}, PT := T#${edState.tmrPreset}s);`;
  }).join('\n\n');
}

function renderIdePanel(v) {
  const ide = getIdeProfile(v.id);
  const choices = getIdeChoices(v.id);
  if (!choices.some((c) => c.id === edState.ideVariant)) {
    edState.ideVariant = choices[0].id;
  }
  const activeChoice = choices.find((c) => c.id === edState.ideVariant) || choices[0];
  setLadderRenderStyle(v.id, activeChoice.id);
  const activeNode = ide.tree.find((t) => t.id === edState.ideNode) || ide.tree[2];
  const net = checkCommHealth();

  let rightBody = '';
  if (activeNode.id === 'comm') {
    rightBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <span class="tag ${net.ok ? 'tag-green' : 'tag-red'}">${net.ok ? '✓ ' + net.reason : '✕ ' + net.reason}</span>
        <button class="btn btn-xs ${edState.cableCut ? 'btn-danger' : 'btn-secondary'}" id="ideCutCable">${edState.cableCut ? 'Sambung Kabel LAN' : '⚡ Putuskan Kabel LAN'}</button>
      </div>
      <div class="grid-3" style="gap:8px;">
        <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">IP Address PLC</label><input class="num-input" id="idePlcIp" value="${edState.plcIp}" /></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">Subnet Mask</label><input class="num-input" id="ideSubnet" value="${edState.subnet}" /></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">IP Target (VFD/PLC)</label><input class="num-input" id="ideTargetIp" value="${edState.targetIp}" /></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">Protokol</label>
          <select class="num-input" id="ideProto">
            ${['Modbus TCP', 'EtherNet/IP (CIP)', 'PROFINET IO', 'OPC UA'].map((p) => `<option value="${p}" ${edState.commProto === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">Port / Unit ID</label><input type="number" class="num-input" id="idePort" value="${edState.port}" /></div>
        <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">Register / Tag Tujuan</label><input class="num-input" id="ideReg" value="${edState.regAddr}" /></div>
      </div>
      <div style="font-size:11.5px;color:var(--ink-muted);margin-top:8px;">Tip: Ubah IP Target ke subnet lain (mis. <code>192.168.20.40</code>) lalu lihat blok <code>${ide.commReadBlock}</code> di Ladder langsung berubah menjadi <strong>ERR: Timeout!</strong></div>
    `;
  } else if (activeNode.id === 'io') {
    rightBody = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Tipe Modul</th><th>Alamat ${v.shortName}</th><th>Contoh Tag Lapangan</th></tr></thead>
          <tbody>
            <tr><td>Digital Input (DI 24V)</td><td class="mono">${v.addr.input(0)} .. ${v.addr.input(5)}</td><td>PB_Start, PB_Stop(NC), EStop(NC), Overload</td></tr>
            <tr><td>Digital Output (DO)</td><td class="mono">${v.addr.output(0)} .. ${v.addr.output(3)}</td><td>Motor1_Cmd, Motor2_Cmd, Lampu, Alarm</td></tr>
            <tr><td>Analog Input (4–20 mA)</td><td class="mono">${v.addr.analogIn(0)} (${v.rawLabel})</td><td>LT201_Level_PV</td></tr>
            <tr><td>Memori Internal / Comm</td><td class="mono">${v.addr.mem(0)}, ${v.addr.mem(1)}</td><td>Flag_M0, Comm_OK</td></tr>
          </tbody>
        </table>
      </div>
    `;
  } else {
    rightBody = `
      <div class="callout" style="margin:0;font-size:12.5px;">
        <strong>${activeNode.label}</strong>
        <p style="margin:6px 0 6px;">${activeNode.desc}</p>
        <div style="font-size:12px;color:var(--ink-muted);"><strong>Jalur Menu Online Asli:</strong> <code>${ide.onlineMenu}</code></div>
      </div>
    `;
  }

  return `
    <div class="surface" style="border-left:4px solid var(--accent);">
      <div class="surface-header" style="margin-bottom:10px;gap:10px;">
        <div>
          <div class="surface-title">Software IDE &amp; Baris Setingan: ${activeChoice.label}</div>
          <div class="surface-subtitle">${activeChoice.note}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">Pilih IDE:</label>
          <select id="ideVariantSel" class="num-input" style="width:auto;font-family:var(--font-sans);font-weight:600;padding:4px 8px;">
            ${choices.map((c) => `<option value="${c.id}" ${c.id === activeChoice.id ? 'selected' : ''}>${c.label}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-2" style="grid-template-columns:minmax(220px,0.9fr) minmax(0,1.6fr);gap:14px;align-items:start;">
        <div style="display:flex;flex-direction:column;gap:4px;background:#f8fafc;padding:8px;border:1px solid var(--border-subtle);border-radius:8px;">
          <div style="font-size:11px;font-weight:700;color:var(--ink-muted);padding:2px 6px;text-transform:uppercase;">Project Tree (${v.shortName})</div>
          ${ide.tree.map((node, i) => `
            <button class="btn btn-xs ${node.id === activeNode.id ? 'btn-primary' : 'btn-secondary'}" style="justify-content:flex-start;text-align:left;white-space:normal;height:auto;padding:6px 8px;" data-ide-node="${node.id}">
              ${i + 1}. ${node.label}
            </button>
          `).join('')}
        </div>
        <div id="ideRightPane">${rightBody}</div>
      </div>
    </div>
  `;
}

function renderLiveArea() {
  if (!mountHost) return;
  const v = getVendor(activeVendorId);
  const rungs = scanOnce(0, false);
  const svgHost = mountHost.querySelector('#edSvgHost');
  if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);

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
      ? `<div class="callout callout-warn" style="margin:10px 0 0;"><strong>Peringatan Double Coil Syndrome:</strong> Output <code>${[...new Set(dupes)].join(', ')}</code> dipakai pada lebih dari satu koil biasa <code>( )</code>. Rung terbawah menimpa hasil rung atas!</div>`
      : '';
  }

  const outHost = mountHost.querySelector('#edOutputLamps');
  if (outHost) {
    outHost.innerHTML = ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'MEM:1', 'TMR:0', 'CNT:0'].map((k) => {
      const on = Boolean(edState.bits[k]);
      return `<span class="tag ${on ? 'tag-green' : 'tag-slate'} mono">${fmtAddr(k, v)}${k === 'MEM:1' ? '(Comm)' : ''}: ${on ? 'ON' : 'OFF'}</span>`;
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
  const ide = getIdeProfile(vendorId);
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
  const lockAddr = ['TON', 'TOF', 'TP', 'CTU', 'CTD', 'COMM_RD', 'COMM_WR'].includes(r.outType);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Editor Ladder Diagram Manual &amp; Simulasi IDE</h1>
        <p>Belajar menu &amp; baris setingan mirip software asli <strong>${ide.ideName}</strong>, rangkai hingga 8 rung (termasuk blok komunikasi TCP/Modbus), uji 4 misi otomatis, dan lihat konversi <strong>Structured Text</strong>.</p>
      </div>
      <span class="tag tag-blue">Notasi: ${v.shortName}</span>
    </div>

    ${renderIdePanel(v)}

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
      <div class="surface-header" style="flex-direction:column;align-items:stretch;gap:10px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:12px;font-weight:700;color:var(--ink-muted);">Template (9):</span>
          <button class="btn btn-xs btn-secondary" data-tpl="seal_in">DOL Seal-In</button>
          <button class="btn btn-xs btn-secondary" data-tpl="latch">Latch SET/RST</button>
          <button class="btn btn-xs btn-secondary" data-tpl="ton_delay">Timer TON</button>
          <button class="btn btn-xs btn-secondary" data-tpl="tof_tp">Timer TP Pulse</button>
          <button class="btn btn-xs btn-secondary" data-tpl="ctu_ctd">Counter CTU/CTD</button>
          <button class="btn btn-xs btn-secondary" data-tpl="permissive">Permissive/ILK</button>
          <button class="btn btn-xs btn-primary" data-tpl="comm_modbus">📡 Baca TCP/Modbus</button>
          <button class="btn btn-xs btn-primary" data-tpl="comm_write">📡 Tulis VFD TCP</button>
          <button class="btn btn-xs btn-secondary" data-tpl="empty">Kosong</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-primary" id="edAddRung">+ Rung Baru</button>
          <button class="btn btn-sm btn-secondary" id="edDupRung">Duplikat</button>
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
      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">Edit Rung ${String(edState.selectedRung).padStart(3, '0')}</div>
            <div class="surface-subtitle">Urutan atas-ke-bawah menentukan urutan eksekusi CPU PLC.</div>
          </div>
          <div style="display:flex;gap:5px;">
            <button class="btn btn-xs btn-secondary" id="edMoveUp" ${edState.selectedRung === 0 ? 'disabled' : ''}>↑ Naik</button>
            <button class="btn btn-xs btn-secondary" id="edMoveDown" ${edState.selectedRung >= edState.rungs.length - 1 ? 'disabled' : ''}>↓ Turun</button>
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
              <option value="TP" ${r.outType === 'TP' ? 'selected' : ''}>TP — Pulse Timer 5 dtk</option>
              <option value="CTU" ${r.outType === 'CTU' ? 'selected' : ''}>CTU — Counter Naik (+1)</option>
              <option value="CTD" ${r.outType === 'CTD' ? 'selected' : ''}>CTD — Counter Turun (−1)</option>
              <option value="COMM_RD" ${r.outType === 'COMM_RD' ? 'selected' : ''}>${ide.commReadBlock} — Baca TCP/Modbus</option>
              <option value="COMM_WR" ${r.outType === 'COMM_WR' ? 'selected' : ''}>${ide.commWriteBlock} — Tulis TCP/Modbus</option>
            </select>
            <select id="edOutAddr" ${lockAddr ? 'disabled' : ''}>
              ${opts(OUT_SLOTS, ['TON', 'TOF', 'TP'].includes(r.outType) ? 'TMR:0' : ['CTU', 'CTD'].includes(r.outType) ? 'CNT:0' : ['COMM_RD', 'COMM_WR'].includes(r.outType) ? 'MEM:1' : r.outAddr)}
            </select>
          </div>
        </div>
      </div>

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

  // IDE Project Tree & Comm Config bindings
  container.querySelector('#ideVariantSel')?.addEventListener('change', (e) => {
    edState.ideVariant = e.target.value;
    setLadderRenderStyle(vendorId, edState.ideVariant);
    mountLadderEditor(container, vendorId);
  });
  container.querySelectorAll('[data-ide-node]').forEach((btn) => {
    btn.addEventListener('click', () => { edState.ideNode = btn.dataset.ideNode; mountLadderEditor(container, vendorId); });
  });
  container.querySelector('#ideCutCable')?.addEventListener('click', () => { edState.cableCut = !edState.cableCut; mountLadderEditor(container, vendorId); });
  container.querySelector('#idePlcIp')?.addEventListener('change', (e) => { edState.plcIp = e.target.value; mountLadderEditor(container, vendorId); });
  container.querySelector('#ideSubnet')?.addEventListener('change', (e) => { edState.subnet = e.target.value; mountLadderEditor(container, vendorId); });
  container.querySelector('#ideTargetIp')?.addEventListener('change', (e) => { edState.targetIp = e.target.value; mountLadderEditor(container, vendorId); });
  container.querySelector('#ideProto')?.addEventListener('change', (e) => {
    edState.commProto = e.target.value;
    edState.port = e.target.value.includes('EtherNet/IP') ? 44818 : e.target.value.includes('OPC') ? 4840 : 502;
    mountLadderEditor(container, vendorId);
  });
  container.querySelector('#idePort')?.addEventListener('change', (e) => { edState.port = Number(e.target.value) || 502; renderLiveArea(); });
  container.querySelector('#ideReg')?.addEventListener('change', (e) => { edState.regAddr = e.target.value || '40101'; renderLiveArea(); });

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
      edState.tmrAcc = 0; edState.tofAcc = 0; edState.tpAcc = 0; edState.tpQ = false; edState.cntVal = 0;
      edState.missionResult = null;
      if (btn.dataset.tpl === 'comm_modbus' || btn.dataset.tpl === 'comm_write') edState.ideNode = 'comm';
      saveRungs();
      mountLadderEditor(container, vendorId);
    });
  });

  // Rung management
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
    edState.selectedRung -= 1;
    saveRungs();
    mountLadderEditor(container, vendorId);
  });
  container.querySelector('#edMoveDown').addEventListener('click', () => {
    const i = edState.selectedRung;
    if (i >= edState.rungs.length - 1) return;
    [edState.rungs[i + 1], edState.rungs[i]] = [edState.rungs[i], edState.rungs[i + 1]];
    edState.selectedRung += 1;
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

  // JSON Export / Import
  container.querySelector('#edExportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(edState.rungs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ladder-${v.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
  const fileIn = container.querySelector('#edImportFile');
  container.querySelector('#edImportBtn').addEventListener('click', () => fileIn.click());
  fileIn.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.length <= 8) {
          edState.rungs = parsed;
          edState.selectedRung = 0;
          saveRungs();
          mountLadderEditor(container, vendorId);
        }
      } catch { /* ignore invalid json */ }
    };
    reader.readAsText(f);
  });

  container.querySelectorAll('[data-sel-rung]').forEach((btn) => {
    btn.addEventListener('click', () => { edState.selectedRung = Number(btn.dataset.selRung); mountLadderEditor(container, vendorId); });
  });

  const bindField = (id, field, transform = (x) => x, remount = false) => {
    const el = container.querySelector(id);
    if (!el) return;
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', (e) => {
      edState.rungs[edState.selectedRung][field] = transform(e.target.value);
      saveRungs();
      if (remount) mountLadderEditor(container, vendorId);
      else renderLiveArea();
    });
  };
  bindField('#edComment', 'comment', (x) => x, false);
  bindField('#edC1Type', 'c1Type', (x) => x, false);
  bindField('#edC1Addr', 'c1Addr', (x) => x, false);
  bindField('#edBranchOn', 'branchEnable', (x) => x === '1', true);
  bindField('#edBranchAddr', 'branchAddr', (x) => x, false);
  bindField('#edC2Type', 'c2Type', (x) => x, true);
  bindField('#edC2Addr', 'c2Addr', (x) => x, false);
  bindField('#edC3Type', 'c3Type', (x) => x, true);
  bindField('#edC3Addr', 'c3Addr', (x) => x, false);
  bindField('#edOutType', 'outType', (x) => x, true);
  bindField('#edOutAddr', 'outAddr', (x) => x, false);

  container.querySelectorAll('[data-ed-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.edIn;
      edState.bits[k] = !edState.bits[k];
      const isFault = k === 'IN:3';
      btn.classList.toggle('on', edState.bits[k] && !isFault);
      btn.classList.toggle('trip', edState.bits[k] && isFault);
      scanOnce(0, true);
      renderLiveArea();
    });
  });

  edState.lastTick = Date.now();
  renderLiveArea();
  loopHandle = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.4, (now - edState.lastTick) / 1000);
    edState.lastTick = now;
    scanOnce(dt, true);
    renderLiveArea();
  }, 100);
}

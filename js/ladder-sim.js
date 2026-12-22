/**
 * Interactive Ladder Logic Simulator + CPU Scan Controls + Force I/O + Timing Analyzer + Sandbox
 * Menjalankan simulasi scan-cycle real-time di browser dengan alamat multi-PLC.
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG } from './ladder-renderer.js';

const simState = {
  scenario: 'dol',
  cpuMode: 'RUN', // 'RUN' | 'STOP'
  scanMs: 100,    // 100 (normal) | 600 (slow-mo belajar)
  switchMode: 'toggle', // 'toggle' | 'momentary'
  scanCount: 0,

  // Raw field input values
  in0: false, // Start PB / Auto Cmd / Pulse / Fwd PB
  in1: true,  // Stop PB (NC fail-safe = 1 saat normal)
  in2: true,  // E-Stop (NC fail-safe = 1 saat normal)
  in3: false, // Overload / Fault
  in4: false, // CV-102 Feedback / Dump Sensor / Rev PB
  in5: false, // Counter Reset PB

  // Force map: null | true | false
  forces: {
    in0: null,
    in1: null,
    in2: null,
    in3: null,
    in4: null,
    in5: null,
  },

  // Internal / Outputs
  seal: false,
  tmrAcc: 0,
  tmrPreset: 5.0,
  hornOn: false,
  cntVal: 0,
  cntPreset: 5,
  prevCountIn: false,
  out0: false,
  out1: false,

  // Waveform history (max 44 samples)
  waveHistory: [],

  // Sandbox
  sbA_type: 'NO',
  sbA_val: false,
  sbB_type: 'NC',
  sbB_val: false,
  sbLogic: 'AND',
};

let timerHandle = null;
let lastTick = Date.now();
let currentMount = null;
let currentVendorId = 'mitsubishi';

export function setLadderSimScenario(scenarioId) {
  const allowed = ['dol', 'ton', 'duty', 'conveyor', 'counter', 'fwdrev'];
  if (allowed.includes(scenarioId)) {
    simState.scenario = scenarioId;
    resetScenarioInternals();
  }
}

function resetScenarioInternals() {
  simState.in0 = false;
  simState.in1 = true;
  simState.in2 = true;
  simState.in3 = false;
  simState.in4 = false;
  simState.in5 = false;
  simState.seal = false;
  simState.tmrAcc = 0;
  simState.hornOn = false;
  simState.cntVal = 0;
  simState.prevCountIn = false;
  simState.out0 = false;
  simState.out1 = false;
  simState.waveHistory = [];
}

export function stopLadderSim() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function readInput(key) {
  if (simState.forces[key] !== null && simState.forces[key] !== undefined) {
    return simState.forces[key];
  }
  return Boolean(simState[key]);
}

function isForced(key) {
  return simState.forces[key] !== null && simState.forces[key] !== undefined;
}

function recordWaveform() {
  const i0 = readInput('in0') ? 1 : 0;
  const iAux = simState.scenario === 'counter'
    ? (readInput('in4') ? 1 : 0)
    : simState.scenario === 'fwdrev'
      ? (readInput('in4') ? 1 : 0)
      : (readInput('in1') && readInput('in2') && !readInput('in3') ? 1 : 0);
  const o0 = simState.out0 ? 1 : 0;
  const o1 = (simState.scenario === 'ton' ? simState.hornOn : simState.out1) ? 1 : 0;

  simState.waveHistory.push({ i0, iAux, o0, o1 });
  if (simState.waveHistory.length > 48) {
    simState.waveHistory.shift();
  }
}

function stepLogic(dt) {
  const x0 = readInput('in0');
  const x1 = readInput('in1');
  const x2 = readInput('in2');
  const x3 = readInput('in3');
  const x4 = readInput('in4');
  const x5 = readInput('in5');

  simState.scanCount += 1;

  if (simState.scenario === 'dol') {
    const startOrSeal = x0 || simState.out0;
    simState.out0 = startOrSeal && x1 && x2 && !x3;
    simState.out1 = false;
  } else if (simState.scenario === 'ton') {
    if (x0 && x1 && x2) {
      simState.seal = true;
    }
    if (!x1 || !x2) {
      simState.seal = false;
    }
    if (simState.seal) {
      simState.tmrAcc = Math.min(simState.tmrPreset, simState.tmrAcc + dt);
    } else {
      simState.tmrAcc = 0;
    }
    const done = simState.tmrAcc >= simState.tmrPreset;
    simState.hornOn = simState.seal && !done;
    simState.out0 = done;
  } else if (simState.scenario === 'duty') {
    const runReq = x0 && x2;
    simState.out0 = runReq && !x3; // Duty PP-201
    simState.out1 = runReq && x3;  // Standby PP-202 takeover
  } else if (simState.scenario === 'conveyor') {
    const runOk = x0 && x1 && x2;
    simState.out1 = runOk; // Hilir CV-102
    simState.out0 = runOk && x4; // Hulu CV-101 menunggu feedback hilir
  } else if (simState.scenario === 'counter') {
    // CTU Rising-edge detection on x4, reset on x5
    if (x5) {
      simState.cntVal = 0;
    } else if (x4 && !simState.prevCountIn) {
      simState.cntVal = Math.min(99, simState.cntVal + 1);
    }
    simState.prevCountIn = x4;
    simState.out0 = simState.cntVal >= simState.cntPreset && x2;
  } else if (simState.scenario === 'fwdrev') {
    // Motorized Valve Forward (Buka) vs Reverse (Tutup) with cross NC interlock
    const safe = x1 && x2 && !x3;
    const nextFwd = (x0 || simState.out0) && safe && !simState.out1;
    const nextRev = (x4 || simState.out1) && safe && !nextFwd;
    simState.out0 = nextFwd;
    simState.out1 = nextRev;
  }

  recordWaveform();
}

function buildScenarioRungs(v) {
  const aIn = v.addr.input;
  const aOut = v.addr.output;
  const aMem = v.addr.mem;
  const aTmr = v.addr.timer;
  const aCnt = v.addr.counter;

  const x0 = readInput('in0');
  const x1 = readInput('in1');
  const x2 = readInput('in2');
  const x3 = readInput('in3');
  const x4 = readInput('in4');
  const x5 = readInput('in5');

  if (simState.scenario === 'dol') {
    const topOn = x0;
    const botOn = simState.out0;
    const branchOut = topOn || botOn;
    const afterStop = branchOut && x1;
    const afterEstop = afterStop && x2;
    const coilOn = afterEstop && !x3;
    return [
      {
        number: '000',
        comment: 'DOL Motor Starter — Seal-In (Stop & E-Stop fail-safe NC)',
        leftRailOn: simState.cpuMode === 'RUN',
        power: coilOn,
        elements: [
          {
            type: 'BRANCH',
            activeTop: topOn,
            activeBottom: botOn,
            activeOut: branchOut,
            top: [{ type: 'NO', addr: aIn(0), label: 'PB_Start', active: topOn, forced: isForced('in0') }],
            bottom: [{ type: 'NO', addr: aOut(0), label: 'Seal_In', active: botOn }],
          },
          { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: afterStop, forced: isForced('in1') },
          { type: 'NO', addr: aIn(2), label: 'EStop(NC)', active: afterEstop, forced: isForced('in2') },
          { type: 'NC', addr: aIn(3), label: 'Overload', active: coilOn, forced: isForced('in3') },
          { type: 'COIL', addr: aOut(0), label: 'Motor_Run', active: simState.out0, wireActive: coilOn },
        ],
      },
    ];
  }

  if (simState.scenario === 'ton') {
    const done = simState.tmrAcc >= simState.tmrPreset;
    return [
      {
        number: '000',
        comment: 'Start Request dikunci (Seal-In) untuk menyalakan sirine & Timer 5 detik',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.seal,
        elements: [
          {
            type: 'BRANCH',
            activeTop: x0,
            activeBottom: simState.seal,
            activeOut: x0 || simState.seal,
            top: [{ type: 'NO', addr: aIn(0), label: 'PB_Start', active: x0, forced: isForced('in0') }],
            bottom: [{ type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal }],
          },
          { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: (x0 || simState.seal) && x1, forced: isForced('in1') },
          { type: 'NO', addr: aIn(2), label: 'EStop(NC)', active: simState.seal, forced: isForced('in2') },
          { type: 'COIL', addr: aMem(0), label: 'Run_Req', active: simState.seal, wireActive: simState.seal },
        ],
      },
      {
        number: '001',
        comment: `Timer On-Delay (${simState.tmrAcc.toFixed(1)}s / ${simState.tmrPreset.toFixed(1)}s)`,
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.seal,
        elements: [
          { type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal },
          { type: 'TON', addr: aTmr(0), sub: `${simState.tmrAcc.toFixed(1)}s / ${v.timerPresetText(simState.tmrPreset)}`, active: simState.seal, wireActive: simState.seal },
        ],
      },
      {
        number: '002',
        comment: 'Setelah 5 detik sirine selesai, konveyor CV-101 baru berjalan',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.out0,
        elements: [
          { type: 'NO', addr: aTmr(0), label: 'Delay_Done', active: done },
          { type: 'COIL', addr: aOut(0), label: 'CV101_Run', active: simState.out0, wireActive: done },
        ],
      },
    ];
  }

  if (simState.scenario === 'duty') {
    const runReq = x0 && x2;
    return [
      {
        number: '000',
        comment: 'Pompa Utama (Duty) PP-201 berjalan selama tidak Overload',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.out0,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Auto_Req', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: runReq, forced: isForced('in2') },
          { type: 'NC', addr: aIn(3), label: 'PP201_OL', active: runReq && !x3, forced: isForced('in3') },
          { type: 'COIL', addr: aOut(0), label: 'PP201_Duty', active: simState.out0, wireActive: runReq && !x3 },
        ],
      },
      {
        number: '001',
        comment: 'Pompa Cadangan (Standby) PP-202 otomatis ambil alih saat PP-201 Trip!',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.out1,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Auto_Req', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: runReq, forced: isForced('in2') },
          { type: 'NO', addr: aIn(3), label: 'PP201_OL', active: runReq && x3, forced: isForced('in3') },
          { type: 'COIL', addr: aOut(1), label: 'PP202_Stby', active: simState.out1, wireActive: runReq && x3 },
        ],
      },
    ];
  }

  if (simState.scenario === 'conveyor') {
    const runOk = x0 && x1 && x2;
    return [
      {
        number: '000',
        comment: 'CV-102 (Hilir) wajib dinyalakan lebih dahulu',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.out1,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Seq_Start', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(1), label: 'Stop_OK', active: x0 && x1, forced: isForced('in1') },
          { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: runOk, forced: isForced('in2') },
          { type: 'COIL', addr: aOut(1), label: 'CV102_Run', active: simState.out1, wireActive: runOk },
        ],
      },
      {
        number: '001',
        comment: 'CV-101 (Hulu) dikunci: hanya jalan jika CV-102 Run Feedback = ON',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.out0,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Seq_Start', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(4), label: 'CV102_FB', active: x0 && x4 && simState.out1, forced: isForced('in4') },
          { type: 'COIL', addr: aOut(0), label: 'CV101_Run', active: simState.out0, wireActive: simState.out0 },
        ],
      },
    ];
  }

  if (simState.scenario === 'counter') {
    const done = simState.cntVal >= simState.cntPreset;
    return [
      {
        number: '000',
        comment: 'Sensor Dump Bijih menghitung naik (CTU) setiap pulsa 0→1 sampai 5 batch',
        leftRailOn: simState.cpuMode === 'RUN',
        power: x4,
        elements: [
          { type: 'POS', addr: aIn(4), label: 'Dump_Pulse', active: x4, forced: isForced('in4') },
          { type: 'CTU', addr: aCnt(0), sub: `CV=${simState.cntVal} / PV=${simState.cntPreset}`, active: done, wireActive: x4 },
        ],
      },
      {
        number: '001',
        comment: 'Setelah 5 batch tercapai, aktifkan Water Spray Dust Suppression',
        leftRailOn: simState.cpuMode === 'RUN',
        power: simState.out0,
        elements: [
          { type: 'NO', addr: aCnt(0), label: 'Batch_Done', active: done },
          { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: done && x2, forced: isForced('in2') },
          { type: 'COIL', addr: aOut(0), label: 'Spray_Valve', active: simState.out0, wireActive: done && x2 },
        ],
      },
      {
        number: '002',
        comment: 'Tombol Reset mengembalikan nilai Counter ke 0',
        leftRailOn: simState.cpuMode === 'RUN',
        power: x5,
        elements: [
          { type: 'NO', addr: aIn(5), label: 'PB_ResetCnt', active: x5, forced: isForced('in5') },
          { type: 'RST', addr: aCnt(0), label: 'Reset_CV=0', active: x5, wireActive: x5 },
        ],
      },
    ];
  }

  // Scenario 6: Forward - Reverse Motorized Gate Valve with Cross-NC Interlock
  const safe = x1 && x2 && !x3;
  const fBranch = x0 || simState.out0;
  const fLine = fBranch && safe && !simState.out1;
  const rBranch = x4 || simState.out1;
  const rLine = rBranch && safe && !simState.out0;
  return [
    {
      number: '000',
      comment: 'Buka Gate Valve (Forward) — Dikunci silang NC oleh Reverse agar tidak korsleting fasa',
      leftRailOn: simState.cpuMode === 'RUN',
      power: simState.out0,
      elements: [
        {
          type: 'BRANCH',
          activeTop: x0,
          activeBottom: simState.out0,
          activeOut: fBranch,
          top: [{ type: 'NO', addr: aIn(0), label: 'PB_Open', active: x0, forced: isForced('in0') }],
          bottom: [{ type: 'NO', addr: aOut(0), label: 'Seal_Fwd', active: simState.out0 }],
        },
        { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: fBranch && x1, forced: isForced('in1') },
        { type: 'NC', addr: aOut(1), label: 'Lock_NoRev', active: fLine },
        { type: 'COIL', addr: aOut(0), label: 'Cont_OPEN', active: simState.out0, wireActive: fLine },
      ],
    },
    {
      number: '001',
      comment: 'Tutup Gate Valve (Reverse) — Dikunci silang NC oleh Forward ( harus tekan Stop dulu! )',
      leftRailOn: simState.cpuMode === 'RUN',
      power: simState.out1,
      elements: [
        {
          type: 'BRANCH',
          activeTop: x4,
          activeBottom: simState.out1,
          activeOut: rBranch,
          top: [{ type: 'NO', addr: aIn(4), label: 'PB_Close', active: x4, forced: isForced('in4') }],
          bottom: [{ type: 'NO', addr: aOut(1), label: 'Seal_Rev', active: simState.out1 }],
        },
        { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: rBranch && x1, forced: isForced('in1') },
        { type: 'NC', addr: aOut(0), label: 'Lock_NoFwd', active: rLine },
        { type: 'COIL', addr: aOut(1), label: 'Cont_CLOSE', active: simState.out1, wireActive: rLine },
      ],
    },
  ];
}

function renderWaveformSVG(v) {
  const hist = simState.waveHistory;
  const W = 680;
  const H = 122;
  const padL = 104;
  const padR = 14;
  const plotW = W - padL - padR;
  const maxN = 48;

  const chs = [
    { key: 'i0', label: v.addr.input(0), color: '#0b5c8e', yLow: 30, yHigh: 16 },
    { key: 'iAux', label: simState.scenario === 'counter' || simState.scenario === 'fwdrev' ? v.addr.input(4) : 'Safety_OK', color: '#64748b', yLow: 58, yHigh: 44 },
    { key: 'o0', label: v.addr.output(0), color: '#16a34a', yLow: 86, yHigh: 72 },
    { key: 'o1', label: simState.scenario === 'ton' ? 'Sirine' : v.addr.output(1), color: '#b45309', yLow: 114, yHigh: 100 },
  ];

  const stepX = plotW / maxN;
  const paths = chs.map((ch) => {
    let pts = '';
    hist.forEach((sample, idx) => {
      const x = padL + idx * stepX;
      const y = sample[ch.key] ? ch.yHigh : ch.yLow;
      if (idx === 0) {
        pts += `M ${x.toFixed(1)} ${y}`;
      } else {
        const prevY = hist[idx - 1][ch.key] ? ch.yHigh : ch.yLow;
        if (prevY !== y) pts += ` L ${x.toFixed(1)} ${prevY}`;
        pts += ` L ${x.toFixed(1)} ${y}`;
      }
    });
    return `
      <line x1="${padL}" y1="${ch.yLow}" x2="${W - padR}" y2="${ch.yLow}" stroke="#e2e8f0" stroke-width="1"/>
      <text x="${padL - 8}" y="${ch.yLow - 2}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${ch.color}">${ch.label}</text>
      ${pts ? `<path d="${pts}" fill="none" stroke="${ch.color}" stroke-width="2" />` : ''}
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:6px;">
      ${paths}
    </svg>
  `;
}

function evalContact(type, val) {
  return type === 'NO' ? val : !val;
}

function buildSandboxRung(v) {
  const aOn = evalContact(simState.sbA_type, simState.sbA_val);
  const bOn = evalContact(simState.sbB_type, simState.sbB_val);
  const outOn = simState.sbLogic === 'AND' ? (aOn && bOn) : (aOn || bOn);

  if (simState.sbLogic === 'AND') {
    return [
      {
        number: 'SBX',
        comment: 'Sandbox Seri (AND): Kedua kontak harus TRUE agar koil aktif',
        leftRailOn: true,
        power: outOn,
        elements: [
          { type: simState.sbA_type, addr: v.addr.input(6), label: 'Input_A', active: aOn },
          { type: simState.sbB_type, addr: v.addr.input(7), label: 'Input_B', active: aOn && bOn },
          { type: 'COIL', addr: v.addr.output(5), label: 'Out_Test', active: outOn, wireActive: outOn },
        ],
      },
    ];
  }

  return [
    {
      number: 'SBX',
      comment: 'Sandbox Paralel (OR): Salah satu kontak TRUE membuat koil aktif',
      leftRailOn: true,
      power: outOn,
      elements: [
        {
          type: 'BRANCH',
          activeTop: aOn,
          activeBottom: bOn,
          activeOut: outOn,
          top: [{ type: simState.sbA_type, addr: v.addr.input(6), label: 'Input_A', active: aOn }],
          bottom: [{ type: simState.sbB_type, addr: v.addr.input(7), label: 'Input_B', active: bOn }],
        },
        { type: 'COIL', addr: v.addr.output(5), label: 'Out_Test', active: outOn, wireActive: outOn },
      ],
    },
  ];
}

function getScenarioSwitchDefs(v) {
  const list = [
    {
      key: 'in0',
      addr: v.addr.input(0),
      name: simState.scenario === 'duty' ? 'Auto Request' : simState.scenario === 'fwdrev' ? 'PB Open (Forward)' : 'PB Start / Run',
      normalVal: false,
      momentaryCapable: simState.scenario !== 'duty' && simState.scenario !== 'conveyor',
      isFault: false,
    },
    {
      key: 'in1',
      addr: v.addr.input(1),
      name: 'PB Stop (Wiring NC)',
      normalVal: true,
      momentaryCapable: true,
      isFault: false,
    },
    {
      key: 'in2',
      addr: v.addr.input(2),
      name: 'E-Stop (Selector NC)',
      normalVal: true,
      momentaryCapable: false,
      isFault: false,
    },
  ];

  if (simState.scenario === 'dol' || simState.scenario === 'duty' || simState.scenario === 'fwdrev') {
    list.push({
      key: 'in3',
      addr: v.addr.input(3),
      name: 'Overload Trip Relay',
      normalVal: false,
      momentaryCapable: false,
      isFault: true,
    });
  }
  if (simState.scenario === 'conveyor') {
    list.push({
      key: 'in4',
      addr: v.addr.input(4),
      name: 'CV-102 Run Feedback',
      normalVal: false,
      momentaryCapable: false,
      isFault: false,
    });
  }
  if (simState.scenario === 'counter') {
    list.push({
      key: 'in4',
      addr: v.addr.input(4),
      name: 'Sensor Dump Pulsa',
      normalVal: false,
      momentaryCapable: true,
      isFault: false,
    });
    list.push({
      key: 'in5',
      addr: v.addr.input(5),
      name: 'PB Reset Counter',
      normalVal: false,
      momentaryCapable: true,
      isFault: false,
    });
  }
  if (simState.scenario === 'fwdrev') {
    list.push({
      key: 'in4',
      addr: v.addr.input(4),
      name: 'PB Close (Reverse)',
      normalVal: false,
      momentaryCapable: true,
      isFault: false,
    });
  }
  return list;
}

function renderDynamicParts() {
  if (!currentMount) return;
  const v = getVendor(currentVendorId);
  const rungs = buildScenarioRungs(v);

  const svgHost = currentMount.querySelector('#simLadderHost');
  if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);

  const scanEl = currentMount.querySelector('#simScanCounter');
  if (scanEl) scanEl.textContent = `Scan #${simState.scanCount}`;

  const activeForces = Object.entries(simState.forces).filter(([, val]) => val !== null);
  const forceBanner = currentMount.querySelector('#simForceBanner');
  if (forceBanner) {
    forceBanner.innerHTML = activeForces.length
      ? `<span class="tag tag-amber">⚠ FORCE AKTIF (${activeForces.length} kanal) — Nilai fisik diabaikan CPU</span>`
      : '';
  }

  const statusHost = currentMount.querySelector('#simOutputStatus');
  if (statusHost) {
    let html = `<span class="tag ${simState.out0 ? 'tag-green' : 'tag-slate'} mono">${v.addr.output(0)}: ${simState.out0 ? 'ON (1)' : 'OFF (0)'}</span>`;
    if (simState.scenario === 'ton') {
      html += `<span class="tag ${simState.hornOn ? 'tag-amber' : 'tag-slate'}">Sirine: ${simState.hornOn ? 'BUNYI!' : 'MATI'}</span>`;
      html += `<span class="tag tag-blue mono">${simState.tmrAcc.toFixed(1)}s / ${simState.tmrPreset.toFixed(1)}s</span>`;
    } else if (simState.scenario === 'duty' || simState.scenario === 'conveyor' || simState.scenario === 'fwdrev') {
      html += `<span class="tag ${simState.out1 ? 'tag-green' : 'tag-slate'} mono">${v.addr.output(1)}: ${simState.out1 ? 'ON (1)' : 'OFF (0)'}</span>`;
    } else if (simState.scenario === 'counter') {
      html += `<span class="tag tag-blue mono">${v.addr.counter(0)}: ${simState.cntVal} / ${simState.cntPreset}</span>`;
    }
    statusHost.innerHTML = html;
  }

  // Update switch visual states cleanly
  getScenarioSwitchDefs(v).forEach((def) => {
    const card = currentMount.querySelector(`[data-sw-card="${def.key}"]`);
    if (!card) return;
    const eff = readInput(def.key);
    const forced = isForced(def.key);
    card.classList.toggle('on', eff && !def.isFault);
    card.classList.toggle('trip', eff && def.isFault);
    card.classList.toggle('forced', forced);
    const valSpan = card.querySelector('.sw-state-val');
    if (valSpan) {
      valSpan.textContent = forced
        ? `FRC=${eff ? '1' : '0'}`
        : `Fisik=${simState[def.key] ? '1' : '0'}`;
    }
  });

  const waveHost = currentMount.querySelector('#simWaveformHost');
  if (waveHost) waveHost.innerHTML = renderWaveformSVG(v);

  const sbxHost = currentMount.querySelector('#sandboxLadderHost');
  if (sbxHost) sbxHost.innerHTML = renderLadderSVG(buildSandboxRung(v));
}

function startScanInterval() {
  stopLadderSim();
  lastTick = Date.now();
  timerHandle = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.65, (now - lastTick) / 1000);
    lastTick = now;
    if (simState.cpuMode === 'RUN') {
      stepLogic(dt);
      renderDynamicParts();
    }
  }, simState.scanMs);
}

export function mountLadderSim(container, vendorId) {
  stopLadderSim();
  currentMount = container;
  currentVendorId = vendorId;
  const v = getVendor(vendorId);

  const scenarios = [
    { id: 'dol', label: '1. DOL Seal-In' },
    { id: 'ton', label: '2. Timer Sirine (TON)' },
    { id: 'duty', label: '3. Duty/Standby Pump' },
    { id: 'conveyor', label: '4. Conveyor Interlock' },
    { id: 'counter', label: '5. Counter Batch (CTU)' },
    { id: 'fwdrev', label: '6. Forward–Reverse Valve' },
  ];

  const switchDefs = getScenarioSwitchDefs(v);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Ladder Logic Simulator</h1>
        <p>Uji eksekusi <em>Scan Cycle</em> PLC secara langsung: atur mode CPU (<code>RUN</code> / <code>STOP</code> / <code>+1 Scan</code>), coba fitur <strong>Force I/O</strong>, tombol <em>Momentary</em> panel, dan amati grafik gelombang waktunya.</p>
      </div>
      <span class="tag tag-blue">Platform: ${v.name}</span>
    </div>

    <div class="surface">
      <!-- CPU Control Bar -->
      <div class="cpu-bar">
        <div class="cpu-bar-group">
          <span class="cpu-led ${simState.cpuMode === 'RUN' ? 'run' : 'stop'}"></span>
          <strong style="font-size:12.5px;">CPU:</strong>
          <div class="seg-group">
            <button class="seg-btn ${simState.cpuMode === 'RUN' ? 'active-run' : ''}" data-cpu-mode="RUN" id="btnCpuRun">RUN</button>
            <button class="seg-btn ${simState.cpuMode === 'STOP' ? 'active-stop' : ''}" data-cpu-mode="STOP" id="btnCpuStop">STOP</button>
          </div>
          <button class="btn btn-xs btn-secondary" id="btnSingleScan" ${simState.cpuMode === 'RUN' ? 'disabled' : ''} title="Jalankan tepat 1 putaran siklus scan">+1 Scan</button>
          <span class="mono" style="font-size:11.5px;color:var(--ink-muted);" id="simScanCounter">Scan #${simState.scanCount}</span>
        </div>

        <div class="cpu-bar-group">
          <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">Kecepatan:</span>
          <div class="seg-group">
            <button class="seg-btn ${simState.scanMs === 100 ? 'active' : ''}" data-scan-ms="100">Normal (100ms)</button>
            <button class="seg-btn ${simState.scanMs === 600 ? 'active' : ''}" data-scan-ms="600">Lambat (600ms)</button>
          </div>

          <span style="font-size:12px;color:var(--ink-muted);font-weight:600;margin-left:4px;">Tombol PB:</span>
          <div class="seg-group" title="Toggle = klik sekali mengunci; Momentary = aktif hanya selama tombol ditahan mouse/jari">
            <button class="seg-btn ${simState.switchMode === 'toggle' ? 'active' : ''}" data-sw-mode="toggle">Klik Kunci</button>
            <button class="seg-btn ${simState.switchMode === 'momentary' ? 'active' : ''}" data-sw-mode="momentary">Tekan-Lepas (Asli)</button>
          </div>
        </div>
      </div>

      <div class="surface-header">
        <div class="pill-tabs" id="simScenarioTabs">
          ${scenarios.map((s) => `<button class="pill-tab ${simState.scenario === s.id ? 'active' : ''}" data-scenario="${s.id}">${s.label}</button>`).join('')}
        </div>
        <div id="simOutputStatus" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"></div>
      </div>

      <div id="simForceBanner" style="margin-bottom:8px;"></div>
      <div class="ladder-frame" id="simLadderHost"></div>

      <!-- Field Input Panel with Force Controls -->
      <div style="margin-top:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <div class="section-label" style="margin:0;">Panel Sakelar Lapangan &amp; Force Table (${simState.switchMode === 'momentary' ? 'Mode Tombol Tekan-Lepas Pegas' : 'Mode Klik Toggle'})</div>
          <button class="btn btn-xs btn-secondary" id="btnClearForces">Bersihkan Semua Force</button>
        </div>

        <div class="sim-controls-grid" id="simSwitchGrid">
          ${switchDefs.map((def) => {
            const eff = readInput(def.key);
            const forced = isForced(def.key);
            const subHint = simState.switchMode === 'momentary' && def.momentaryCapable
              ? 'Tahan tombol mouse/jari'
              : def.normalVal ? 'Normal = 1 (NC Fail-Safe)' : 'Klik untuk ubah 0/1';
            return `
              <div class="io-switch-card ${eff ? (def.isFault ? 'trip' : 'on') : ''} ${forced ? 'forced' : ''}" data-sw-card="${def.key}">
                <div class="io-switch-top">
                  <span class="io-switch-addr">${def.addr}</span>
                  <span class="mono sw-state-val" style="font-size:10.5px;color:var(--ink-muted);">${forced ? `FRC=${eff ? '1' : '0'}` : `Fisik=${simState[def.key] ? '1' : '0'}`}</span>
                  <span class="io-led"></span>
                </div>
                <div class="io-switch-name">${def.name}</div>
                <div class="io-switch-type">${subHint}</div>
                <div class="io-switch-actions">
                  <button class="btn btn-xs btn-secondary" style="flex:1;" data-act-input="${def.key}" data-momentary="${def.momentaryCapable ? '1' : '0'}" data-normal="${def.normalVal ? '1' : '0'}">
                    ${simState.switchMode === 'momentary' && def.momentaryCapable ? 'Tekan PB' : 'Ubah Sakelar'}
                  </button>
                  <button class="btn btn-xs ${forced ? 'btn-warning' : 'btn-secondary'}" data-cycle-force="${def.key}" title="Siklus Force: Tanpa Force → Force 1 → Force 0">
                    FRC
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Real-Time Digital Waveform Logic Analyzer -->
      <div style="margin-top:16px;">
        <div class="section-label">Logic Analyzer / Grafik Gelombang Waktu Real-Time</div>
        <div id="simWaveformHost"></div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">Sandbox Logika Cepat (AND / OR + NO / NC)</div>
          <div class="surface-subtitle">Eksperimen cepat menyusun seri vs paralel untuk membuktikan tabel kebenaran kontak NO dan NC.</div>
        </div>
      </div>

      <div class="sandbox-row">
        <div class="sandbox-slot">
          <label>Topologi</label>
          <select id="sbLogicSel">
            <option value="AND" ${simState.sbLogic === 'AND' ? 'selected' : ''}>Seri (AND)</option>
            <option value="OR" ${simState.sbLogic === 'OR' ? 'selected' : ''}>Paralel (OR)</option>
          </select>
        </div>
        <div class="sandbox-slot">
          <label>Kontak A (${v.addr.input(6)})</label>
          <select id="sbAType">
            <option value="NO" ${simState.sbA_type === 'NO' ? 'selected' : ''}>NO | | (Normal Terbuka)</option>
            <option value="NC" ${simState.sbA_type === 'NC' ? 'selected' : ''}>NC |/| (Normal Tertutup)</option>
          </select>
        </div>
        <button class="btn btn-sm ${simState.sbA_val ? 'btn-success' : 'btn-secondary'}" id="sbAToggle">
          ${v.addr.input(6)} = ${simState.sbA_val ? '1 (TRUE)' : '0 (FALSE)'}
        </button>

        <div class="sandbox-slot">
          <label>Kontak B (${v.addr.input(7)})</label>
          <select id="sbBType">
            <option value="NO" ${simState.sbB_type === 'NO' ? 'selected' : ''}>NO | | (Normal Terbuka)</option>
            <option value="NC" ${simState.sbB_type === 'NC' ? 'selected' : ''}>NC |/| (Normal Tertutup)</option>
          </select>
        </div>
        <button class="btn btn-sm ${simState.sbB_val ? 'btn-success' : 'btn-secondary'}" id="sbBToggle">
          ${v.addr.input(7)} = ${simState.sbB_val ? '1 (TRUE)' : '0 (FALSE)'}
        </button>
      </div>

      <div class="ladder-frame" id="sandboxLadderHost"></div>
    </div>
  `;

  // CPU mode controls
  container.querySelectorAll('[data-cpu-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      simState.cpuMode = btn.dataset.cpuMode;
      mountLadderSim(container, currentVendorId);
    });
  });

  container.querySelector('#btnSingleScan').addEventListener('click', () => {
    stepLogic(simState.scanMs / 1000);
    renderDynamicParts();
  });

  container.querySelectorAll('[data-scan-ms]').forEach((btn) => {
    btn.addEventListener('click', () => {
      simState.scanMs = Number(btn.dataset.scanMs);
      mountLadderSim(container, currentVendorId);
    });
  });

  container.querySelectorAll('[data-sw-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      simState.switchMode = btn.dataset.swMode;
      resetScenarioInternals();
      mountLadderSim(container, currentVendorId);
    });
  });

  // Scenario tabs
  container.querySelectorAll('[data-scenario]').forEach((btn) => {
    btn.addEventListener('click', () => {
      simState.scenario = btn.dataset.scenario;
      resetScenarioInternals();
      mountLadderSim(container, currentVendorId);
    });
  });

  // Field switch buttons (Toggle vs Momentary Pushbutton)
  container.querySelectorAll('[data-act-input]').forEach((btn) => {
    const k = btn.dataset.actInput;
    const isMom = simState.switchMode === 'momentary' && btn.dataset.momentary === '1';
    const normalVal = btn.dataset.normal === '1';

    if (isMom) {
      const press = (e) => {
        e.preventDefault();
        simState[k] = !normalVal;
        if (simState.cpuMode === 'RUN') stepLogic(0);
        renderDynamicParts();
      };
      const release = () => {
        if (simState[k] !== normalVal) {
          simState[k] = normalVal;
          if (simState.cpuMode === 'RUN') stepLogic(0);
          renderDynamicParts();
        }
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    } else {
      btn.addEventListener('click', () => {
        simState[k] = !simState[k];
        if (simState.cpuMode === 'RUN') stepLogic(0);
        renderDynamicParts();
      });
    }
  });

  // Force I/O cycle: null -> true -> false -> null
  container.querySelectorAll('[data-cycle-force]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.cycleForce;
      const cur = simState.forces[k];
      simState.forces[k] = cur === null ? true : cur === true ? false : null;
      btn.className = `btn btn-xs ${simState.forces[k] !== null ? 'btn-warning' : 'btn-secondary'}`;
      if (simState.cpuMode === 'RUN') stepLogic(0);
      renderDynamicParts();
    });
  });

  container.querySelector('#btnClearForces').addEventListener('click', () => {
    Object.keys(simState.forces).forEach((k) => { simState.forces[k] = null; });
    mountLadderSim(container, currentVendorId);
  });

  // Sandbox controls
  container.querySelector('#sbLogicSel').addEventListener('change', (e) => {
    simState.sbLogic = e.target.value;
    renderDynamicParts();
  });
  container.querySelector('#sbAType').addEventListener('change', (e) => {
    simState.sbA_type = e.target.value;
    renderDynamicParts();
  });
  container.querySelector('#sbBType').addEventListener('change', (e) => {
    simState.sbB_type = e.target.value;
    renderDynamicParts();
  });
  container.querySelector('#sbAToggle').addEventListener('click', (e) => {
    simState.sbA_val = !simState.sbA_val;
    e.currentTarget.className = `btn btn-sm ${simState.sbA_val ? 'btn-success' : 'btn-secondary'}`;
    e.currentTarget.textContent = `${v.addr.input(6)} = ${simState.sbA_val ? '1 (TRUE)' : '0 (FALSE)'}`;
    renderDynamicParts();
  });
  container.querySelector('#sbBToggle').addEventListener('click', (e) => {
    simState.sbB_val = !simState.sbB_val;
    e.currentTarget.className = `btn btn-sm ${simState.sbB_val ? 'btn-success' : 'btn-secondary'}`;
    e.currentTarget.textContent = `${v.addr.input(7)} = ${simState.sbB_val ? '1 (TRUE)' : '0 (FALSE)'}`;
    renderDynamicParts();
  });

  if (simState.waveHistory.length === 0) {
    recordWaveform();
  }
  renderDynamicParts();
  startScanInterval();
}

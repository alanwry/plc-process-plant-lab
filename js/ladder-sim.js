/**
 * Interactive Ladder Logic Simulator Lengkap
 * Mendukung 11 skenario: DOL, TON Sirine, Komparasi TON/TOF/TP, Counter CTU & CTD,
 * Sensor PNP vs NPN, Kontrol VFD/Inverter, Permissive vs Interlock vs Trip,
 * Auto Sequence 3-Tahap + Purge, Duty/Standby Pump, Conveyor Interlock, Forward–Reverse Valve.
 * Lengkap dengan CPU RUN/STOP/+1 Scan, Force I/O, Momentary PB, Logic Analyzer, dan Sandbox.
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG, setLadderRenderStyle } from './ladder-renderer.js';
import { getIdeProfile, getIdeChoices, sameSubnet24 } from './ide-profiles.js';

const simState = {
  scenario: 'dol',
  cpuMode: 'RUN', // 'RUN' | 'STOP'
  scanMs: 100,    // 100 | 600
  switchMode: 'toggle', // 'toggle' | 'momentary'
  scanCount: 0,

  // Raw field inputs
  in0: false,
  in1: true,
  in2: true,
  in3: false,
  in4: false,
  in5: false,

  // Force map: null | true | false
  forces: { in0: null, in1: null, in2: null, in3: null, in4: null, in5: null },

  // Shared / Scenario internals
  seal: false,
  tmrAcc: 0,
  tmrPreset: 5.0,
  hornOn: false,

  // Timers comparison (TON / TOF / TP)
  tonAcc: 0,
  tonQ: false,
  tofAcc: 0,
  tofQ: false,
  tpAcc: 0,
  tpQ: false,
  tpPrevIn: false,
  timerCompPreset: 3.0,

  // CTU / CTD
  cntVal: 0,
  cntPreset: 5,
  prevUpIn: false,
  prevDnIn: false,

  // PNP / NPN wiring mode
  plcComMode: '0V', // '0V' (cocok PNP) | '24V' (cocok NPN)

  // VFD
  vfdRefHz: 35,
  vfdActHz: 0,
  vfdRun: false,
  vfdRev: false,
  vfdFaultLatch: false,

  // Permissive vs Interlock vs Trip
  tripLatch: false,

  // Sequence 3-stage
  seqStep: 0, // 0=Idle, 10=Sirine, 20=CV102, 30=CV101, 40=Feeder, 50=Purge
  seqTmr: 0,

  // Scenario 12: Comm TCP/Modbus in Ladder
  commPlcIp: '192.168.10.10',
  commTargetIp: '192.168.10.40',
  commPort: 502,
  commReg: '40101',
  commPollAcc: 0,
  commPacketCnt: 0,
  commOk: false,
  commErr: false,

  // Scenario 13: Heartbeat & Watchdog
  hbPulseAcc: 0,
  hbBit: false,
  hbWatchdogAcc: 0,
  hbAlarm: false,

  // Scenario 14: Analog 4-20 mA + Hysteresis + NAMUR Wire Break
  analogMa: 12.0,
  analogWireBreak: false,

  // Outputs
  out0: false,
  out1: false,
  out2: false,

  // Waveform history (max 48 samples)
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
  const alias = scenarioId === 'counter' ? 'ctuctd' : scenarioId;
  const allowed = [
    'dol', 'ton', 'timers', 'ctuctd', 'pnpnpn', 'vfd',
    'permissive', 'sequence', 'duty', 'conveyor', 'fwdrev',
    'comm_tcp', 'comm_hb', 'analog_cmp',
  ];
  if (allowed.includes(alias)) {
    simState.scenario = alias;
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

  if (simState.scenario === 'timers' || simState.scenario === 'ctuctd' || simState.scenario === 'pnpnpn') {
    simState.in1 = false;
  }
  if (simState.scenario === 'permissive') {
    simState.in1 = true; // Permissive Level >= 40%
    simState.in2 = true; // Process Interlock Seal Water OK
  }

  simState.seal = false;
  simState.tmrAcc = 0;
  simState.hornOn = false;

  simState.tonAcc = 0;
  simState.tonQ = false;
  simState.tofAcc = 0;
  simState.tofQ = false;
  simState.tpAcc = 0;
  simState.tpQ = false;
  simState.tpPrevIn = false;

  simState.cntVal = 0;
  simState.prevUpIn = false;
  simState.prevDnIn = false;

  simState.vfdActHz = 0;
  simState.vfdRun = false;
  simState.vfdRev = false;
  simState.vfdFaultLatch = false;

  simState.tripLatch = false;
  simState.seqStep = 0;
  simState.seqTmr = 0;

  simState.out0 = false;
  simState.out1 = false;
  simState.out2 = false;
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
  const s = simState.scenario;
  let c0 = readInput('in0') ? 1 : 0;
  let c1 = (readInput('in1') && readInput('in2') && !readInput('in3')) ? 1 : 0;
  let c2 = simState.out0 ? 1 : 0;
  let c3 = simState.out1 ? 1 : 0;

  if (s === 'timers') {
    c0 = readInput('in0') ? 1 : 0;
    c1 = simState.tonQ ? 1 : 0;
    c2 = simState.tofQ ? 1 : 0;
    c3 = simState.tpQ ? 1 : 0;
  } else if (s === 'ton') {
    c3 = simState.hornOn ? 1 : 0;
  } else if (s === 'ctuctd') {
    c0 = readInput('in0') ? 1 : 0;
    c1 = readInput('in4') ? 1 : 0;
    c2 = simState.out0 ? 1 : 0;
    c3 = simState.out1 ? 1 : 0;
  } else if (s === 'pnpnpn') {
    c0 = readInput('in0') ? 1 : 0;
    c1 = readInput('in4') ? 1 : 0;
    c2 = simState.out0 ? 1 : 0;
    c3 = simState.out1 ? 1 : 0;
  } else if (s === 'vfd') {
    c0 = simState.vfdRun ? 1 : 0;
    c1 = simState.vfdRev ? 1 : 0;
    c2 = simState.vfdActHz > 0.5 ? 1 : 0;
    c3 = simState.vfdFaultLatch ? 1 : 0;
  } else if (s === 'sequence') {
    c0 = simState.hornOn ? 1 : 0;
    c1 = simState.out1 ? 1 : 0; // CV102
    c2 = simState.out0 ? 1 : 0; // CV101
    c3 = simState.out2 ? 1 : 0; // Feeder
  } else if (s === 'fwdrev') {
    c1 = readInput('in4') ? 1 : 0;
  }

  simState.waveHistory.push({ c0, c1, c2, c3 });
  if (simState.waveHistory.length > 48) simState.waveHistory.shift();
}

function stepLogic(dt) {
  const x0 = readInput('in0');
  const x1 = readInput('in1');
  const x2 = readInput('in2');
  const x3 = readInput('in3');
  const x4 = readInput('in4');
  const x5 = readInput('in5');

  simState.scanCount += 1;
  const s = simState.scenario;

  if (s === 'dol') {
    simState.out0 = (x0 || simState.out0) && x1 && x2 && !x3;
    simState.out1 = false;
  } else if (s === 'ton') {
    if (x0 && x1 && x2) simState.seal = true;
    if (!x1 || !x2) simState.seal = false;
    simState.tmrAcc = simState.seal ? Math.min(simState.tmrPreset, simState.tmrAcc + dt) : 0;
    const done = simState.tmrAcc >= simState.tmrPreset;
    simState.hornOn = simState.seal && !done;
    simState.out0 = done;
  } else if (s === 'timers') {
    const pt = simState.timerCompPreset;
    // TON: On-Delay
    if (x0) {
      simState.tonAcc = Math.min(pt, simState.tonAcc + dt);
      simState.tonQ = simState.tonAcc >= pt;
    } else {
      simState.tonAcc = 0;
      simState.tonQ = false;
    }
    // TOF: Off-Delay
    if (x0) {
      simState.tofQ = true;
      simState.tofAcc = 0;
    } else if (simState.tofQ) {
      simState.tofAcc = Math.min(pt, simState.tofAcc + dt);
      if (simState.tofAcc >= pt) simState.tofQ = false;
    }
    // TP: Pulse Timer (non-retriggerable fixed pulse on rising edge)
    if (x0 && !simState.tpPrevIn && !simState.tpQ) {
      simState.tpQ = true;
      simState.tpAcc = 0;
    }
    if (simState.tpQ) {
      simState.tpAcc = Math.min(pt, simState.tpAcc + dt);
      if (simState.tpAcc >= pt) {
        simState.tpQ = false;
        simState.tpAcc = 0;
      }
    }
    simState.tpPrevIn = x0;
    simState.out0 = simState.tonQ;
    simState.out1 = simState.tofQ;
    simState.out2 = simState.tpQ;
  } else if (s === 'ctuctd') {
    if (x5) {
      simState.cntVal = 0; // Reset
    } else if (x3) {
      simState.cntVal = simState.cntPreset; // Load Preset (LD)
    } else {
      if (x0 && !simState.prevUpIn) simState.cntVal = Math.min(99, simState.cntVal + 1);
      if (x4 && !simState.prevDnIn) simState.cntVal = Math.max(0, simState.cntVal - 1);
    }
    simState.prevUpIn = x0;
    simState.prevDnIn = x4;
    simState.out0 = simState.cntVal >= simState.cntPreset; // QU (Penuh / Target tercapai)
    simState.out1 = simState.cntVal <= 0;                  // QD (Kosong / 0)
  } else if (s === 'pnpnpn') {
    // Sensor PNP (x0) hanya terbaca PLC jika COM = 0V; Sensor NPN (x4) hanya terbaca jika COM = 24V
    const pnpBit = x0 && simState.plcComMode === '0V';
    const npnBit = x4 && simState.plcComMode === '24V';
    simState.out0 = pnpBit;
    simState.out1 = npnBit;
  } else if (s === 'vfd') {
    if (x3) simState.vfdFaultLatch = true;
    if (x5 && !x3) simState.vfdFaultLatch = false;
    const healthy = x1 && x2 && !simState.vfdFaultLatch;
    simState.vfdRun = (x0 || simState.vfdRun) && healthy;
    simState.vfdRev = x4 && simState.vfdRun;
    const targetHz = simState.vfdRun ? simState.vfdRefHz : 0;
    const rampRate = 18; // Hz per second
    if (simState.vfdActHz < targetHz) {
      simState.vfdActHz = Math.min(targetHz, simState.vfdActHz + rampRate * dt);
    } else if (simState.vfdActHz > targetHz) {
      simState.vfdActHz = Math.max(targetHz, simState.vfdActHz - rampRate * dt);
    }
    simState.out0 = simState.vfdRun;
    simState.out1 = simState.vfdRev;
  } else if (s === 'permissive') {
    // x0=Start PB, x1=Permissive (Level >=40%), x2=Process Interlock (Seal Water), x3=Overload Trip, x5=Reset Trip
    if (x3) simState.tripLatch = true;
    if (x5 && !x3) simState.tripLatch = false;
    const startValid = x0 && x1;
    simState.out0 = (startValid || simState.out0) && x2 && !simState.tripLatch;
    simState.out1 = simState.tripLatch;
  } else if (s === 'sequence') {
    // x0=Start Seq, x1=Normal Stop (NC: 0=tekan stop), x2=E-Stop (NC: 0=darurat)
    if (!x2) {
      simState.seqStep = 0;
      simState.seqTmr = 0;
    } else if (simState.seqStep === 0) {
      if (x0 && x1) { simState.seqStep = 10; simState.seqTmr = 0; }
    } else if (simState.seqStep === 10) {
      simState.seqTmr += dt;
      if (!x1) { simState.seqStep = 0; simState.seqTmr = 0; }
      else if (simState.seqTmr >= 2.5) { simState.seqStep = 20; simState.seqTmr = 0; }
    } else if (simState.seqStep === 20) {
      simState.seqTmr += dt;
      if (!x1) { simState.seqStep = 50; simState.seqTmr = 0; }
      else if (simState.seqTmr >= 2.5) { simState.seqStep = 30; simState.seqTmr = 0; }
    } else if (simState.seqStep === 30) {
      simState.seqTmr += dt;
      if (!x1) { simState.seqStep = 50; simState.seqTmr = 0; }
      else if (simState.seqTmr >= 2.5) { simState.seqStep = 40; simState.seqTmr = 0; }
    } else if (simState.seqStep === 40) {
      if (!x1) { simState.seqStep = 50; simState.seqTmr = 0; }
    } else if (simState.seqStep === 50) {
      simState.seqTmr += dt;
      if (simState.seqTmr >= 4.0) { simState.seqStep = 0; simState.seqTmr = 0; }
    }
    simState.hornOn = simState.seqStep === 10;
    simState.out1 = [20, 30, 40, 50].includes(simState.seqStep); // CV-102 Hilir
    simState.out0 = [30, 40].includes(simState.seqStep);          // CV-101 Hulu
    simState.out2 = simState.seqStep === 40;                      // Feeder
  } else if (s === 'duty') {
    const runReq = x0 && x2;
    simState.out0 = runReq && !x3;
    simState.out1 = runReq && x3;
  } else if (s === 'conveyor') {
    const runOk = x0 && x1 && x2;
    simState.out1 = runOk;
    simState.out0 = runOk && x4;
  } else if (s === 'fwdrev') {
    const safe = x1 && x2 && !x3;
    const nextFwd = (x0 || simState.out0) && safe && !simState.out1;
    const nextRev = (x4 || simState.out1) && safe && !nextFwd;
    simState.out0 = nextFwd;
    simState.out1 = nextRev;
  } else if (s === 'comm_tcp') {
    // x0=Enable Polling, x3=Simulasi Kabel Putus
    const net = sameSubnet24(simState.commPlcIp, simState.commTargetIp, '255.255.255.0');
    const linkOk = net.ok && !x3;
    if (x0) {
      simState.commPollAcc += dt;
      if (simState.commPollAcc >= 1.5) {
        simState.commPollAcc = 0;
        if (linkOk) simState.commPacketCnt += 1;
      }
      simState.commOk = linkOk;
      simState.commErr = !linkOk;
    } else {
      simState.commPollAcc = 0;
      simState.commOk = false;
      simState.commErr = false;
    }
    simState.out0 = simState.commOk;
    simState.out1 = simState.commErr;
  } else if (s === 'comm_hb') {
    // x0=Run Command, x3=Simulasi Link Jaringan Putus
    if (!x3) {
      simState.hbPulseAcc += dt;
      if (simState.hbPulseAcc >= 0.8) {
        simState.hbPulseAcc = 0;
        simState.hbBit = !simState.hbBit;
        simState.hbWatchdogAcc = 0;
      }
      simState.hbAlarm = false;
    } else {
      simState.hbWatchdogAcc = Math.min(3.0, simState.hbWatchdogAcc + dt);
      if (simState.hbWatchdogAcc >= 3.0) simState.hbAlarm = true;
    }
    simState.out0 = x0 && !simState.hbAlarm; // Fail-safe OFF jika comm lost > 3s
    simState.out1 = simState.hbAlarm;
  } else if (s === 'analog_cmp') {
    // Analog 4-20 mA -> % level + Hysteresis Start >= 80%, Stop <= 30% + Wire Break < 3.6 mA
    const wb = simState.analogMa < 3.6;
    simState.analogWireBreak = wb;
    const pct = Math.max(0, Math.min(100, ((simState.analogMa - 4) / 16) * 100));
    if (wb || !x2) {
      simState.out0 = false;
    } else if (pct >= 80) {
      simState.out0 = true;
    } else if (pct <= 30) {
      simState.out0 = false;
    }
    simState.out1 = wb;
  }

  recordWaveform();
}

function buildScenarioRungs(v) {
  const aIn = v.addr.input;
  const aOut = v.addr.output;
  const aMem = v.addr.mem;
  const aTmr = v.addr.timer;
  const aCnt = v.addr.counter;
  const run = simState.cpuMode === 'RUN';

  const x0 = readInput('in0');
  const x1 = readInput('in1');
  const x2 = readInput('in2');
  const x3 = readInput('in3');
  const x4 = readInput('in4');
  const x5 = readInput('in5');
  const s = simState.scenario;

  if (s === 'dol') {
    const branchOut = x0 || simState.out0;
    const a1 = branchOut && x1;
    const a2 = a1 && x2;
    const coilOn = a2 && !x3;
    return [{
      number: '000',
      comment: 'DOL Motor Starter — Seal-In (Stop & E-Stop fail-safe NC)',
      leftRailOn: run,
      power: coilOn,
      elements: [
        {
          type: 'BRANCH', activeTop: x0, activeBottom: simState.out0, activeOut: branchOut,
          top: [{ type: 'NO', addr: aIn(0), label: 'PB_Start', active: x0, forced: isForced('in0') }],
          bottom: [{ type: 'NO', addr: aOut(0), label: 'Seal_In', active: simState.out0 }],
        },
        { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: a1, forced: isForced('in1') },
        { type: 'NO', addr: aIn(2), label: 'EStop(NC)', active: a2, forced: isForced('in2') },
        { type: 'NC', addr: aIn(3), label: 'Overload', active: coilOn, forced: isForced('in3') },
        { type: 'COIL', addr: aOut(0), label: 'Motor_Run', active: simState.out0, wireActive: coilOn },
      ],
    }];
  }

  if (s === 'ton') {
    const done = simState.tmrAcc >= simState.tmrPreset;
    return [
      {
        number: '000',
        comment: 'Start Request dikunci (Seal-In) untuk menyalakan sirine & Timer 5 dtk',
        leftRailOn: run, power: simState.seal,
        elements: [
          {
            type: 'BRANCH', activeTop: x0, activeBottom: simState.seal, activeOut: x0 || simState.seal,
            top: [{ type: 'NO', addr: aIn(0), label: 'PB_Start', active: x0, forced: isForced('in0') }],
            bottom: [{ type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal }],
          },
          { type: 'NO', addr: aIn(1), label: 'PB_Stop', active: (x0 || simState.seal) && x1, forced: isForced('in1') },
          { type: 'NO', addr: aIn(2), label: 'EStop', active: simState.seal, forced: isForced('in2') },
          { type: 'COIL', addr: aMem(0), label: 'Run_Req', active: simState.seal, wireActive: simState.seal },
        ],
      },
      {
        number: '001',
        comment: `Timer On-Delay (${simState.tmrAcc.toFixed(1)}s / ${simState.tmrPreset.toFixed(1)}s)`,
        leftRailOn: run, power: done,
        elements: [
          { type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal },
          { type: 'TON', addr: aTmr(0), sub: `${simState.tmrAcc.toFixed(1)}s / 5.0s`, active: done },
          { type: 'COIL', addr: aOut(0), label: 'Motor_Run', active: simState.out0, wireActive: done },
        ],
      },
      {
        number: '002',
        comment: 'Sirine Peringatan menyala selama jeda 5 detik sebelum motor jalan',
        leftRailOn: run, power: simState.hornOn,
        elements: [
          { type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal },
          { type: 'NC', addr: aOut(0), label: 'Motor_Run', active: simState.hornOn },
          { type: 'COIL', addr: aOut(1), label: 'Sirine', active: simState.hornOn, wireActive: simState.hornOn },
        ],
      },
    ];
  }

  if (s === 'timers') {
    const pt = simState.timerCompPreset.toFixed(1);
    return [
      {
        number: '000',
        comment: 'TON (On-Delay): Tunda NYALA 3 dtk selama input ditahan ON',
        leftRailOn: run, power: simState.tonQ,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Trigger_IN', active: x0, forced: isForced('in0') },
          { type: 'TON', addr: aTmr(0), sub: `${simState.tonAcc.toFixed(1)}s / ${pt}s`, active: simState.tonQ },
          { type: 'COIL', addr: aOut(0), label: 'Out_TON', active: simState.tonQ, wireActive: simState.tonQ },
        ],
      },
      {
        number: '001',
        comment: 'TOF (Off-Delay): Langsung NYALA, tunda MATI 3 dtk setelah input dilepas',
        leftRailOn: run, power: simState.tofQ,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Trigger_IN', active: x0, forced: isForced('in0') },
          { type: 'TOF', addr: aTmr(1), sub: `${simState.tofAcc.toFixed(1)}s / ${pt}s`, active: simState.tofQ },
          { type: 'COIL', addr: aOut(1), label: 'Out_TOF', active: simState.tofQ, wireActive: simState.tofQ },
        ],
      },
      {
        number: '002',
        comment: 'TP (Pulse Timer): Nyala TEPAT 3 dtk pada sisi naik, walau input cepat dilepas',
        leftRailOn: run, power: simState.tpQ,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Trigger_IN', active: x0, forced: isForced('in0') },
          { type: 'TP', addr: aTmr(2), sub: `${simState.tpAcc.toFixed(1)}s / ${pt}s`, active: simState.tpQ },
          { type: 'COIL', addr: aOut(2), label: 'Out_TP', active: simState.tpQ, wireActive: simState.tpQ },
        ],
      },
    ];
  }

  if (s === 'ctuctd') {
    return [
      {
        number: '000',
        comment: `CTU (Count Up): Tiap pulsa masuk menaikkan isi (${simState.cntVal}/${simState.cntPreset})`,
        leftRailOn: run, power: simState.out0,
        elements: [
          { type: 'POS', addr: aIn(0), label: 'Sensor_In', active: x0, forced: isForced('in0') },
          { type: 'CTU', addr: aCnt(0), sub: `CV=${simState.cntVal} PV=${simState.cntPreset}`, active: simState.out0 },
          { type: 'COIL', addr: aOut(0), label: 'Hopper_Full', active: simState.out0, wireActive: simState.out0 },
        ],
      },
      {
        number: '001',
        comment: `CTD (Count Down): Tiap pulsa keluar menurunkan isi hingga 0 (Kosong)`,
        leftRailOn: run, power: simState.out1,
        elements: [
          { type: 'POS', addr: aIn(4), label: 'Sensor_Out', active: x4, forced: isForced('in4') },
          { type: 'CTD', addr: aCnt(0), sub: `CV=${simState.cntVal} LD=${x3 ? '1' : '0'}`, active: simState.out1 },
          { type: 'COIL', addr: aOut(1), label: 'Hopper_Empty', active: simState.out1, wireActive: simState.out1 },
        ],
      },
      {
        number: '002',
        comment: 'Reset Counter ke 0 (R) atau Load ke nilai Preset (LD)',
        leftRailOn: run, power: x5,
        elements: [
          { type: 'NO', addr: aIn(5), label: 'PB_Reset', active: x5, forced: isForced('in5') },
          { type: 'RST', addr: aCnt(0), label: 'Rst_Count', active: x5, wireActive: x5 },
        ],
      },
    ];
  }

  if (s === 'pnpnpn') {
    const pnpRead = x0 && simState.plcComMode === '0V';
    const npnRead = x4 && simState.plcComMode === '24V';
    return [
      {
        number: '000',
        comment: `Sensor PNP (Out +24V) → butuh PLC COM ke 0V (saat ini COM = ${simState.plcComMode})`,
        leftRailOn: run, power: pnpRead,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Prox_PNP', active: pnpRead, forced: isForced('in0') },
          { type: 'COIL', addr: aOut(0), label: 'Lamp_PNP', active: simState.out0, wireActive: pnpRead },
        ],
      },
      {
        number: '001',
        comment: `Sensor NPN (Out 0V) → butuh PLC COM ke +24V (saat ini COM = ${simState.plcComMode})`,
        leftRailOn: run, power: npnRead,
        elements: [
          { type: 'NO', addr: aIn(4), label: 'Prox_NPN', active: npnRead, forced: isForced('in4') },
          { type: 'COIL', addr: aOut(1), label: 'Lamp_NPN', active: simState.out1, wireActive: npnRead },
        ],
      },
    ];
  }

  if (s === 'vfd') {
    const healthy = x1 && x2 && !simState.vfdFaultLatch;
    return [
      {
        number: '000',
        comment: 'VFD Fault Latch & Reset — Fault mengunci hingga tombol Reset ditekan',
        leftRailOn: run, power: simState.vfdFaultLatch,
        elements: [
          {
            type: 'BRANCH', activeTop: x3, activeBottom: simState.vfdFaultLatch, activeOut: x3 || simState.vfdFaultLatch,
            top: [{ type: 'NO', addr: aIn(3), label: 'VFD_Fault', active: x3, forced: isForced('in3') }],
            bottom: [{ type: 'NO', addr: aMem(2), label: 'Fault_Lat', active: simState.vfdFaultLatch }],
          },
          { type: 'NC', addr: aIn(5), label: 'PB_Reset', active: !x5, forced: isForced('in5') },
          { type: 'COIL', addr: aMem(2), label: 'Fault_Lat', active: simState.vfdFaultLatch, wireActive: simState.vfdFaultLatch },
        ],
      },
      {
        number: '001',
        comment: `Perintah Run VFD + Speed Ref ${simState.vfdRefHz} Hz (Aktual: ${simState.vfdActHz.toFixed(1)} Hz)`,
        leftRailOn: run, power: simState.vfdRun,
        elements: [
          {
            type: 'BRANCH', activeTop: x0, activeBottom: simState.vfdRun, activeOut: x0 || simState.vfdRun,
            top: [{ type: 'NO', addr: aIn(0), label: 'VFD_Start', active: x0, forced: isForced('in0') }],
            bottom: [{ type: 'NO', addr: aOut(0), label: 'VFD_Run', active: simState.vfdRun }],
          },
          { type: 'NO', addr: aIn(1), label: 'VFD_Stop', active: (x0 || simState.vfdRun) && x1, forced: isForced('in1') },
          { type: 'NC', addr: aMem(2), label: 'Fault_Lat', active: healthy },
          { type: 'VFD', addr: v.addr.analogOut(0), sub: `${simState.vfdActHz.toFixed(1)} / ${simState.vfdRefHz} Hz`, active: simState.vfdRun },
          { type: 'COIL', addr: aOut(0), label: 'VFD_Run', active: simState.vfdRun, wireActive: simState.vfdRun },
        ],
      },
      {
        number: '002',
        comment: 'Pemilihan Arah Putaran Reverse (aktif jika VFD Running + Selector Reverse ON)',
        leftRailOn: run, power: simState.vfdRev,
        elements: [
          { type: 'NO', addr: aOut(0), label: 'VFD_Run', active: simState.vfdRun },
          { type: 'NO', addr: aIn(4), label: 'Sel_Rev', active: simState.vfdRev, forced: isForced('in4') },
          { type: 'COIL', addr: aOut(1), label: 'VFD_Rev', active: simState.vfdRev, wireActive: simState.vfdRev },
        ],
      },
    ];
  }

  if (s === 'permissive') {
    const startValid = x0 && x1;
    const branchOut = startValid || simState.out0;
    const afterIlk = branchOut && x2;
    const coilOn = afterIlk && !simState.tripLatch;
    return [
      {
        number: '000',
        comment: 'Trip Latch: Overload mengunci fault hingga PB Reset ditekan',
        leftRailOn: run, power: simState.tripLatch,
        elements: [
          {
            type: 'BRANCH', activeTop: x3, activeBottom: simState.tripLatch, activeOut: x3 || simState.tripLatch,
            top: [{ type: 'NO', addr: aIn(3), label: 'Overload', active: x3, forced: isForced('in3') }],
            bottom: [{ type: 'NO', addr: aMem(2), label: 'Trip_Lat', active: simState.tripLatch }],
          },
          { type: 'NC', addr: aIn(5), label: 'PB_Reset', active: !x5, forced: isForced('in5') },
          { type: 'COIL', addr: aMem(2), label: 'Trip_Lat', active: simState.tripLatch, wireActive: simState.tripLatch },
        ],
      },
      {
        number: '001',
        comment: 'Permissive (cabang Start) vs Process Interlock & Trip (jalur utama)',
        leftRailOn: run, power: coilOn,
        elements: [
          {
            type: 'BRANCH', activeTop: startValid, activeBottom: simState.out0, activeOut: branchOut,
            top: [
              { type: 'NO', addr: aIn(0), label: 'PB_Start', active: x0, forced: isForced('in0') },
              { type: 'NO', addr: aIn(1), label: 'Perm_Lvl40', active: startValid, forced: isForced('in1') },
            ],
            bottom: [{ type: 'NO', addr: aOut(0), label: 'Pump_Seal', active: simState.out0 }],
          },
          { type: 'NO', addr: aIn(2), label: 'ILK_SealWtr', active: afterIlk, forced: isForced('in2') },
          { type: 'NC', addr: aMem(2), label: 'Trip_Lat', active: coilOn },
          { type: 'COIL', addr: aOut(0), label: 'Pump_Run', active: simState.out0, wireActive: coilOn },
        ],
      },
    ];
  }

  if (s === 'sequence') {
    const st = simState.seqStep;
    return [
      {
        number: '000',
        comment: `Step 10: Sirine Pre-Start (${st === 10 ? simState.seqTmr.toFixed(1) + 's / 2.5s' : 'Siap'})`,
        leftRailOn: run, power: simState.hornOn,
        elements: [
          { type: 'CMP', addr: `${v.addr.word(10)} == 10`, sub: `Now: ${st}`, active: simState.hornOn },
          { type: 'COIL', addr: aMem(1), label: 'Horn_Warn', active: simState.hornOn, wireActive: simState.hornOn },
        ],
      },
      {
        number: '001',
        comment: 'Step 20–50: Jalankan CV-102 Hilir lebih dulu & matikan paling akhir (Purge)',
        leftRailOn: run, power: simState.out1,
        elements: [
          { type: 'CMP', addr: `${v.addr.word(10)} >= 20`, sub: `Now: ${st}`, active: simState.out1 },
          { type: 'NO', addr: aIn(2), label: 'EStop(NC)', active: x2 && simState.out1, forced: isForced('in2') },
          { type: 'COIL', addr: aOut(1), label: 'CV102_Hilir', active: simState.out1, wireActive: simState.out1 },
        ],
      },
      {
        number: '002',
        comment: 'Step 30–40: Jalankan CV-101 Hulu setelah Hilir stabil',
        leftRailOn: run, power: simState.out0,
        elements: [
          { type: 'CMP', addr: `${v.addr.word(10)} == 30/40`, sub: `Now: ${st}`, active: simState.out0 },
          { type: 'NO', addr: aOut(1), label: 'CV102_OK', active: simState.out0 },
          { type: 'COIL', addr: aOut(0), label: 'CV101_Hulu', active: simState.out0, wireActive: simState.out0 },
        ],
      },
      {
        number: '003',
        comment: 'Step 40: Buka Feeder bijih (saat Normal Stop langsung mati dulu untuk Purge!)',
        leftRailOn: run, power: simState.out2,
        elements: [
          { type: 'CMP', addr: `${v.addr.word(10)} == 40`, sub: `Now: ${st}`, active: simState.out2 },
          { type: 'COIL', addr: aOut(2), label: 'Feeder_Run', active: simState.out2, wireActive: simState.out2 },
        ],
      },
    ];
  }

  if (s === 'duty') {
    const req = x0 && x2;
    return [
      {
        number: '000', comment: 'Pompa Utama (Duty PP-201) aktif saat diminta dan tidak trip',
        leftRailOn: run, power: simState.out0,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Auto_Req', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(2), label: 'EStop', active: req, forced: isForced('in2') },
          { type: 'NC', addr: aIn(3), label: 'PP201_Trip', active: simState.out0, forced: isForced('in3') },
          { type: 'COIL', addr: aOut(0), label: 'PP201_Duty', active: simState.out0, wireActive: simState.out0 },
        ],
      },
      {
        number: '001', comment: 'Auto-Changeover: Standby PP-202 mengambil alih otomatis saat PP-201 Trip',
        leftRailOn: run, power: simState.out1,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Auto_Req', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(2), label: 'EStop', active: req, forced: isForced('in2') },
          { type: 'NO', addr: aIn(3), label: 'PP201_Trip', active: simState.out1, forced: isForced('in3') },
          { type: 'COIL', addr: aOut(1), label: 'PP202_Stby', active: simState.out1, wireActive: simState.out1 },
        ],
      },
    ];
  }

  if (s === 'conveyor') {
    const runOk = x0 && x1 && x2;
    return [
      {
        number: '000', comment: 'Tahap 1 — Jalankan Conveyor Hilir (CV-102) terlebih dahulu',
        leftRailOn: run, power: simState.out1,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Seq_Start', active: x0, forced: isForced('in0') },
          { type: 'NO', addr: aIn(1), label: 'PB_Stop', active: x0 && x1, forced: isForced('in1') },
          { type: 'NO', addr: aIn(2), label: 'EStop', active: runOk, forced: isForced('in2') },
          { type: 'COIL', addr: aOut(1), label: 'CV102_Hilir', active: simState.out1, wireActive: simState.out1 },
        ],
      },
      {
        number: '001', comment: 'Tahap 2 — Conveyor Hulu (CV-101) baru boleh jalan jika Feedback Hilir aktif',
        leftRailOn: run, power: simState.out0,
        elements: [
          { type: 'NO', addr: aOut(1), label: 'CV102_Cmd', active: simState.out1 },
          { type: 'NO', addr: aIn(4), label: 'CV102_FB', active: simState.out0, forced: isForced('in4') },
          { type: 'COIL', addr: aOut(0), label: 'CV101_Hulu', active: simState.out0, wireActive: simState.out0 },
        ],
      },
    ];
  }

  if (s === 'comm_tcp') {
    const ide = getIdeProfile(v.id);
    return [
      {
        number: '000',
        comment: `Blok Komunikasi ${ide.commReadBlock} (TCP/Modbus) baca VFD ${simState.commTargetIp}:${simState.commPort} Reg ${simState.commReg}`,
        leftRailOn: run, power: simState.commOk,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Poll_En', active: x0, forced: isForced('in0') },
          { type: ide.commReadBlock, addr: `${simState.commTargetIp}:${simState.commPort}`, sub: simState.commOk ? `OK · Pkt#${simState.commPacketCnt}` : simState.commErr ? 'ERR: Timeout!' : 'Idle', active: simState.commOk },
          { type: 'COIL', addr: aOut(0), label: 'Comm_OK', active: simState.out0, wireActive: simState.commOk },
        ],
      },
      {
        number: '001',
        comment: 'Alarm Putus Komunikasi / Beda Subnet aktif jika polling gagal',
        leftRailOn: run, power: simState.commErr,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Poll_En', active: x0, forced: isForced('in0') },
          { type: 'NC', addr: aOut(0), label: 'Comm_OK', active: simState.commErr },
          { type: 'COIL', addr: aOut(1), label: 'ALM_CommErr', active: simState.out1, wireActive: simState.commErr },
        ],
      },
    ];
  }

  if (s === 'comm_hb') {
    return [
      {
        number: '000',
        comment: `Watchdog Heartbeat: jika bit detak diam selama 3.0 detik → ALM_CommLost (${simState.hbWatchdogAcc.toFixed(1)}s / 3.0s)`,
        leftRailOn: run, power: simState.hbAlarm,
        elements: [
          { type: 'NO', addr: aIn(3), label: 'Link_Lost', active: x3, forced: isForced('in3') },
          { type: 'TON', addr: aTmr(0), sub: `${simState.hbWatchdogAcc.toFixed(1)}s / 3.0s`, active: simState.hbAlarm },
          { type: 'COIL', addr: aOut(1), label: 'ALM_CommLost', active: simState.out1, wireActive: simState.hbAlarm },
        ],
      },
      {
        number: '001',
        comment: 'Proteksi Fail-Safe: motor otomatis berhenti jika Watchdog Komunikasi trip',
        leftRailOn: run, power: simState.out0,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Remote_Run', active: x0, forced: isForced('in0') },
          { type: 'NC', addr: aOut(1), label: 'ALM_CommLost', active: simState.out0 },
          { type: 'COIL', addr: aOut(0), label: 'Motor_Safe', active: simState.out0, wireActive: simState.out0 },
        ],
      },
    ];
  }

  if (s === 'analog_cmp') {
    const pct = Math.max(0, Math.min(100, ((simState.analogMa - 4) / 16) * 100));
    return [
      {
        number: '000',
        comment: `Hysteresis Level Sump (${pct.toFixed(0)}% / ${simState.analogMa.toFixed(1)} mA): Start ≥ 80%, Stop ≤ 30%`,
        leftRailOn: run, power: simState.out0,
        elements: [
          {
            type: 'BRANCH', activeTop: pct >= 80 && !simState.analogWireBreak, activeBottom: simState.out0, activeOut: (pct >= 80 && !simState.analogWireBreak) || simState.out0,
            top: [{ type: 'NO', addr: 'CMP ≥ 80%', label: 'Lvl_High', active: pct >= 80 && !simState.analogWireBreak }],
            bottom: [{ type: 'NO', addr: aOut(0), label: 'Seal_Pump', active: simState.out0 }],
          },
          { type: 'NO', addr: 'CMP > 30%', label: 'Not_Low', active: pct > 30 && !simState.analogWireBreak },
          { type: 'NC', addr: aOut(1), label: 'Wire_Break', active: !simState.analogWireBreak && simState.out0 },
          { type: 'COIL', addr: aOut(0), label: 'Pump_Auto', active: simState.out0, wireActive: simState.out0 },
        ],
      },
      {
        number: '001',
        comment: 'Diagnostik NAMUR NE43: Arus < 3.6 mA langsung aktifkan Alarm Wire Break & matikan pompa',
        leftRailOn: run, power: simState.analogWireBreak,
        elements: [
          { type: 'CMP', addr: `${v.addr.analogIn(0)} < 3.6mA`, sub: `${simState.analogMa.toFixed(1)} mA`, active: simState.analogWireBreak },
          { type: 'COIL', addr: aOut(1), label: 'ALM_WireBrk', active: simState.out1, wireActive: simState.analogWireBreak },
        ],
      },
    ];
  }

  // fwdrev
  const safe = x1 && x2 && !x3;
  return [
    {
      number: '000', comment: 'Buka Valve (Forward) — dikunci silang (NC) oleh Close agar tidak korslet',
      leftRailOn: run, power: simState.out0,
      elements: [
        {
          type: 'BRANCH', activeTop: x0, activeBottom: simState.out0, activeOut: x0 || simState.out0,
          top: [{ type: 'NO', addr: aIn(0), label: 'PB_Open', active: x0, forced: isForced('in0') }],
          bottom: [{ type: 'NO', addr: aOut(0), label: 'Seal_Open', active: simState.out0 }],
        },
        { type: 'NO', addr: aIn(1), label: 'Stop(NC)', active: (x0 || simState.out0) && x1, forced: isForced('in1') },
        { type: 'NC', addr: aOut(1), label: 'ILK_Close', active: simState.out0 },
        { type: 'COIL', addr: aOut(0), label: 'Valve_Open', active: simState.out0, wireActive: simState.out0 },
      ],
    },
    {
      number: '001', comment: 'Tutup Valve (Reverse) — dikunci silang (NC) oleh Open',
      leftRailOn: run, power: simState.out1,
      elements: [
        {
          type: 'BRANCH', activeTop: x4, activeBottom: simState.out1, activeOut: x4 || simState.out1,
          top: [{ type: 'NO', addr: aIn(4), label: 'PB_Close', active: x4, forced: isForced('in4') }],
          bottom: [{ type: 'NO', addr: aOut(1), label: 'Seal_Close', active: simState.out1 }],
        },
        { type: 'NO', addr: aIn(1), label: 'Stop(NC)', active: (x4 || simState.out1) && x1, forced: isForced('in1') },
        { type: 'NC', addr: aOut(0), label: 'ILK_Open', active: simState.out1 && safe },
        { type: 'COIL', addr: aOut(1), label: 'Valve_Close', active: simState.out1, wireActive: simState.out1 },
      ],
    },
  ];
}

function renderWaveformSVG(v) {
  const hist = simState.waveHistory;
  const s = simState.scenario;
  let chLabels = [
    { key: 'c0', label: `${v.addr.input(0)} Start`, color: '#0b5c8e' },
    { key: 'c1', label: 'Safety OK', color: '#475569' },
    { key: 'c2', label: `${v.addr.output(0)} Out0`, color: '#16a34a' },
    { key: 'c3', label: s === 'ton' ? 'Sirine' : `${v.addr.output(1)} Out1`, color: '#d97706' },
  ];
  if (s === 'timers') {
    chLabels = [
      { key: 'c0', label: `${v.addr.input(0)} IN`, color: '#0b5c8e' },
      { key: 'c1', label: 'TON (On-Dly)', color: '#16a34a' },
      { key: 'c2', label: 'TOF (Off-Dly)', color: '#d97706' },
      { key: 'c3', label: 'TP (Pulse)', color: '#7c3aed' },
    ];
  } else if (s === 'ctuctd') {
    chLabels = [
      { key: 'c0', label: 'Pulsa UP', color: '#0b5c8e' },
      { key: 'c1', label: 'Pulsa DOWN', color: '#475569' },
      { key: 'c2', label: 'QU (Full)', color: '#16a34a' },
      { key: 'c3', label: 'QD (Empty)', color: '#d97706' },
    ];
  } else if (s === 'pnpnpn') {
    chLabels = [
      { key: 'c0', label: 'Sensor PNP', color: '#0b5c8e' },
      { key: 'c1', label: 'Sensor NPN', color: '#475569' },
      { key: 'c2', label: 'PLC Bit PNP', color: '#16a34a' },
      { key: 'c3', label: 'PLC Bit NPN', color: '#d97706' },
    ];
  } else if (s === 'vfd') {
    chLabels = [
      { key: 'c0', label: 'VFD Run', color: '#0b5c8e' },
      { key: 'c1', label: 'Reverse', color: '#7c3aed' },
      { key: 'c2', label: 'Motor >0Hz', color: '#16a34a' },
      { key: 'c3', label: 'Fault', color: '#dc2626' },
    ];
  } else if (s === 'sequence') {
    chLabels = [
      { key: 'c0', label: 'Sirine', color: '#d97706' },
      { key: 'c1', label: 'CV102 Hilir', color: '#16a34a' },
      { key: 'c2', label: 'CV101 Hulu', color: '#0b5c8e' },
      { key: 'c3', label: 'Feeder', color: '#7c3aed' },
    ];
  }

  const W = 680;
  const H = 136;
  const labelW = 104;
  const plotW = W - labelW - 14;
  const rowH = 30;
  const n = Math.max(hist.length, 2);

  const paths = chLabels.map((ch, rIdx) => {
    const yHigh = 14 + rIdx * rowH;
    const yLow = yHigh + 16;
    let d = '';
    hist.forEach((pt, idx) => {
      const x = labelW + (idx / 47) * plotW;
      const y = pt[ch.key] ? yHigh : yLow;
      if (idx === 0) {
        d = `M ${x.toFixed(1)} ${y}`;
      } else {
        const prevY = hist[idx - 1][ch.key] ? yHigh : yLow;
        if (prevY !== y) d += ` L ${x.toFixed(1)} ${prevY}`;
        d += ` L ${x.toFixed(1)} ${y}`;
      }
    });
    return `
      <text x="8" y="${yLow - 3}" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="${ch.color}">${ch.label}</text>
      <line x1="${labelW}" y1="${yLow}" x2="${W - 10}" y2="${yLow}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 3" />
      ${n > 1 ? `<path d="${d}" fill="none" stroke="${ch.color}" stroke-width="2" />` : ''}
    `;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:6px;">${paths}</svg>`;
}

function evalContact(type, val) {
  return type === 'NO' ? val : !val;
}

function buildSandboxRung(v) {
  const aOn = evalContact(simState.sbA_type, simState.sbA_val);
  const bOn = evalContact(simState.sbB_type, simState.sbB_val);
  const outOn = simState.sbLogic === 'AND' ? (aOn && bOn) : (aOn || bOn);

  if (simState.sbLogic === 'AND') {
    return [{
      number: 'SBX',
      comment: 'Sandbox Seri (AND): Kedua kontak harus TRUE agar koil aktif',
      leftRailOn: true, power: outOn,
      elements: [
        { type: simState.sbA_type, addr: v.addr.input(6), label: 'Input_A', active: aOn },
        { type: simState.sbB_type, addr: v.addr.input(7), label: 'Input_B', active: aOn && bOn },
        { type: 'COIL', addr: v.addr.output(5), label: 'Out_Test', active: outOn, wireActive: outOn },
      ],
    }];
  }
  return [{
    number: 'SBX',
    comment: 'Sandbox Paralel (OR): Salah satu kontak TRUE membuat koil aktif',
    leftRailOn: true, power: outOn,
    elements: [
      {
        type: 'BRANCH', activeTop: aOn, activeBottom: bOn, activeOut: outOn,
        top: [{ type: simState.sbA_type, addr: v.addr.input(6), label: 'Input_A', active: aOn }],
        bottom: [{ type: simState.sbB_type, addr: v.addr.input(7), label: 'Input_B', active: bOn }],
      },
      { type: 'COIL', addr: v.addr.output(5), label: 'Out_Test', active: outOn, wireActive: outOn },
    ],
  }];
}

function getScenarioSwitchDefs(v) {
  const s = simState.scenario;
  if (s === 'timers') {
    return [{ key: 'in0', addr: v.addr.input(0), name: 'Trigger Timer (IN)', normalVal: false, momentaryCapable: true, isFault: false }];
  }
  if (s === 'ctuctd') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'Pulsa Naik (CTU +1)', normalVal: false, momentaryCapable: true, isFault: false },
      { key: 'in4', addr: v.addr.input(4), name: 'Pulsa Turun (CTD −1)', normalVal: false, momentaryCapable: true, isFault: false },
      { key: 'in3', addr: v.addr.input(3), name: 'Load Preset (LD → 5)', normalVal: false, momentaryCapable: true, isFault: false },
      { key: 'in5', addr: v.addr.input(5), name: 'Reset Counter (R → 0)', normalVal: false, momentaryCapable: true, isFault: false },
    ];
  }
  if (s === 'pnpnpn') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'Proximity PNP (+24V Out)', normalVal: false, momentaryCapable: false, isFault: false },
      { key: 'in4', addr: v.addr.input(4), name: 'Proximity NPN (0V Out)', normalVal: false, momentaryCapable: false, isFault: false },
    ];
  }
  if (s === 'vfd') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'VFD Start PB', normalVal: false, momentaryCapable: true, isFault: false },
      { key: 'in1', addr: v.addr.input(1), name: 'VFD Stop PB (NC)', normalVal: true, momentaryCapable: true, isFault: false },
      { key: 'in2', addr: v.addr.input(2), name: 'E-Stop (NC)', normalVal: true, momentaryCapable: false, isFault: false },
      { key: 'in4', addr: v.addr.input(4), name: 'Selector Reverse', normalVal: false, momentaryCapable: false, isFault: false },
      { key: 'in3', addr: v.addr.input(3), name: 'Simulasi VFD Fault', normalVal: false, momentaryCapable: false, isFault: true },
      { key: 'in5', addr: v.addr.input(5), name: 'PB Reset VFD Fault', normalVal: false, momentaryCapable: true, isFault: false },
    ];
  }
  if (s === 'permissive') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'PB Start Pompa', normalVal: false, momentaryCapable: true, isFault: false },
      { key: 'in1', addr: v.addr.input(1), name: 'Permissive: Level ≥ 40%', normalVal: true, momentaryCapable: false, isFault: false },
      { key: 'in2', addr: v.addr.input(2), name: 'Interlock: Seal Water OK', normalVal: true, momentaryCapable: false, isFault: false },
      { key: 'in3', addr: v.addr.input(3), name: 'Trip: Overload Fault', normalVal: false, momentaryCapable: false, isFault: true },
      { key: 'in5', addr: v.addr.input(5), name: 'PB Reset Trip Latch', normalVal: false, momentaryCapable: true, isFault: false },
    ];
  }
  if (s === 'sequence') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'PB Auto Start Sequence', normalVal: false, momentaryCapable: true, isFault: false },
      { key: 'in1', addr: v.addr.input(1), name: 'PB Normal Stop / Purge (NC)', normalVal: true, momentaryCapable: true, isFault: false },
      { key: 'in2', addr: v.addr.input(2), name: 'E-Stop Darurat (NC)', normalVal: true, momentaryCapable: false, isFault: false },
    ];
  }
  if (s === 'comm_tcp') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'Enable Polling TCP/Modbus', normalVal: false, momentaryCapable: false, isFault: false },
      { key: 'in3', addr: v.addr.input(3), name: 'Simulasi Kabel LAN Putus', normalVal: false, momentaryCapable: false, isFault: true },
    ];
  }
  if (s === 'comm_hb') {
    return [
      { key: 'in0', addr: v.addr.input(0), name: 'Perintah Run Remote', normalVal: false, momentaryCapable: false, isFault: false },
      { key: 'in3', addr: v.addr.input(3), name: 'Simulasi Link Jaringan Putus', normalVal: false, momentaryCapable: false, isFault: true },
    ];
  }
  if (s === 'analog_cmp') {
    return [
      { key: 'in2', addr: v.addr.input(2), name: 'E-Stop (NC Fail-Safe)', normalVal: true, momentaryCapable: false, isFault: false },
    ];
  }

  const list = [
    {
      key: 'in0', addr: v.addr.input(0),
      name: s === 'duty' ? 'Auto Request' : s === 'fwdrev' ? 'PB Open (Forward)' : 'PB Start / Run',
      normalVal: false, momentaryCapable: s !== 'duty' && s !== 'conveyor', isFault: false,
    },
    { key: 'in1', addr: v.addr.input(1), name: 'PB Stop (Wiring NC)', normalVal: true, momentaryCapable: true, isFault: false },
    { key: 'in2', addr: v.addr.input(2), name: 'E-Stop (Selector NC)', normalVal: true, momentaryCapable: false, isFault: false },
  ];
  if (s === 'dol' || s === 'duty' || s === 'fwdrev') {
    list.push({ key: 'in3', addr: v.addr.input(3), name: 'Overload Trip Relay', normalVal: false, momentaryCapable: false, isFault: true });
  }
  if (s === 'conveyor') {
    list.push({ key: 'in4', addr: v.addr.input(4), name: 'CV-102 Run Feedback', normalVal: false, momentaryCapable: false, isFault: false });
  }
  if (s === 'fwdrev') {
    list.push({ key: 'in4', addr: v.addr.input(4), name: 'PB Close (Reverse)', normalVal: false, momentaryCapable: true, isFault: false });
  }
  return list;
}

const SCENARIO_GUIDES = {
  dol: 'Klik PB Start sekali lalu matikan lagi → perhatikan kontak Seal_In mengunci motor tetap jalan. Putuskan PB Stop atau E-Stop (ubah jadi 0) untuk mematikan motor (fail-safe NC).',
  ton: 'Aktifkan PB Start → Sirine langsung berbunyi selama 5 detik (Timer TON menghitung). Setelah 5 detik selesai, sirine mati dan Motor_Run baru menyala.',
  timers: 'Nyalakan Trigger Timer (IN) lalu tunggu 4 detik, kemudian matikan lagi → amati Grafik Gelombang di bawah: TON tunda nyala, TOF tunda mati, TP nyala tepat 3 detik pada sisi naik!',
  ctuctd: 'Klik Pulsa Naik (CTU) berulang hingga 5x → Hopper_Full (QU) menyala. Lalu klik Pulsa Turun (CTD) hingga 0 → Hopper_Empty (QD) menyala. Coba juga tombol Load Preset (LD) & Reset (R).',
  pnpnpn: 'Ubah mode COM di bawah antara "COM → 0V" dan "COM → +24V", lalu nyalakan Sensor PNP & NPN → lihat langsung bahwa sensor yang salah polaritas COM tidak akan terbaca PLC!',
  vfd: 'Klik VFD Start PB, lalu geser slider Frekuensi (10–50 Hz) dan lihat Hz & RPM naik bertahap (ramp). Coba aktifkan Selector Reverse, lalu uji Simulasi VFD Fault dan PB Reset.',
  permissive: '1) Klik PB Start saat Permissive = 1 → Pompa jalan. 2) Matikan Permissive Level ≥ 40% → Pompa TETAP JALAN! 3) Matikan Interlock Seal Water → Pompa LANGSUNG STOP! 4) Coba Trip Overload → terkunci sampai PB Reset ditekan.',
  sequence: 'Klik PB Auto Start Sequence → tonton urutan otomatis: Step 10 Sirine (2.5 dtk) → Step 20 CV-102 Hilir → Step 30 CV-101 Hulu → Step 40 Feeder. Klik Normal Stop (ubah jadi 0) untuk melihat Purge Stop (Feeder & Hulu mati dulu, Hilir bersih 4 dtk)!',
  duty: 'Nyalakan Auto Request → Pompa Duty (PP-201) menyala. Sekarang nyalakan Overload Trip PP-201 → lihat Pompa Standby (PP-202) langsung mengambil alih otomatis!',
  conveyor: 'Nyalakan Seq_Start → hanya CV-102 Hilir yang jalan. Baru setelah CV-102 Run Feedback = 1, CV-101 Hulu diizinkan menyala. Jika Hilir mati, Hulu ikut mati seketika.',
  fwdrev: 'Nyalakan PB Open (Forward) → Valve_Open menyala. Coba tekan PB Close (Reverse) saat masih Open → tertahan oleh NC Interlock Silang! Tekan Stop dulu baru bisa Reverse.',
  comm_tcp: 'Nyalakan Enable Polling → blok komunikasi membaca VFD tiap 1.5 detik (Pkt# naik). Coba ubah IP Target ke subnet beda (mis. 192.168.20.40) atau aktifkan Simulasi Kabel Putus → ALM_CommErr langsung menyala!',
  comm_hb: 'Nyalakan Perintah Run Remote → motor berjalan aman selama Heartbeat berdenyut. Aktifkan Simulasi Link Jaringan Putus selama 3 detik → Watchdog Timer memicu ALM_CommLost & mematikan motor (Fail-Safe)!',
  analog_cmp: 'Geser slider 4–20 mA naik sampai ≥ 80% (≥16.8 mA) → Pompa menyala! Turunkan ke 50% → pompa TETAP jalan (Hysteresis). Baru mati saat ≤ 30% (≤8.8 mA). Geser ke < 3.6 mA → Alarm Wire Break NAMUR NE43!',
};

function renderExtraPanel(v) {
  const s = simState.scenario;
  const guideHtml = SCENARIO_GUIDES[s]
    ? `<div class="callout" style="margin:0 0 10px;font-size:12.5px;"><strong>Cara Uji Skenario Ini:</strong> ${SCENARIO_GUIDES[s]}</div>`
    : '';
  if (s === 'comm_tcp') {
    const net = sameSubnet24(simState.commPlcIp, simState.commTargetIp, '255.255.255.0');
    return `${guideHtml}
      <div class="surface" style="margin:0 0 12px;padding:12px 14px;background:#f8fafc;">
        <div class="grid-3" style="gap:8px;align-items:end;">
          <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">IP PLC (${v.shortName})</label><input class="num-input" id="simCommPlcIp" value="${simState.commPlcIp}" /></div>
          <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">IP Target VFD/Remote</label><input class="num-input" id="simCommTargetIp" value="${simState.commTargetIp}" /></div>
          <div><label style="font-size:11px;font-weight:700;color:var(--ink-muted)">Status Subnet</label><div><span class="tag ${net.ok ? 'tag-green' : 'tag-red'}">${net.reason}</span></div></div>
        </div>
      </div>
    `;
  }
  if (s === 'analog_cmp') {
    const pct = Math.max(0, Math.min(100, ((simState.analogMa - 4) / 16) * 100));
    const raw = Math.round(v.rawMin + ((simState.analogMa - 4) / 16) * (v.rawMax - v.rawMin));
    return `${guideHtml}
      <div class="surface" style="margin:0 0 12px;padding:12px 14px;background:#f8fafc;">
        <div class="slider-row" style="margin:0;">
          <div class="slider-label">
            <span>Sensor Level 4–20 mA (${v.addr.analogIn(0)} · Raw=${raw})</span>
            <span class="mono" id="simAnalogLbl">${simState.analogMa.toFixed(1)} mA (${pct.toFixed(0)}%)</span>
          </div>
          <input type="range" id="simAnalogSlider" min="0" max="21" step="0.2" value="${simState.analogMa}" />
        </div>
      </div>
    `;
  }
  if (s === 'pnpnpn') {
    return `${guideHtml}
      <div class="callout ${simState.plcComMode === '0V' ? 'callout-green' : 'callout-warn'}" style="margin:0 0 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong>Mode Wiring Terminal Common (COM) Kartu Input PLC ${v.shortName}:</strong>
            <div style="font-size:12.5px;margin-top:4px;">
              ${simState.plcComMode === '0V'
                ? 'Saat ini <strong>COM terhubung ke 0V</strong> → Kartu input menerima arus +24V dari <strong>Sensor PNP</strong>. Sensor NPN tidak akan terbaca!'
                : 'Saat ini <strong>COM terhubung ke +24V</strong> → Kartu input menerima tarikan 0V dari <strong>Sensor NPN</strong>. Sensor PNP tidak akan terbaca!'}
            </div>
          </div>
          <div class="seg-group">
            <button class="seg-btn ${simState.plcComMode === '0V' ? 'active' : ''}" data-com-mode="0V">COM → 0V (Cocok PNP)</button>
            <button class="seg-btn ${simState.plcComMode === '24V' ? 'active' : ''}" data-com-mode="24V">COM → +24V (Cocok NPN)</button>
          </div>
        </div>
      </div>
    `;
  }
  if (s === 'vfd') {
    const rpm = Math.round((simState.vfdActHz / 50) * 1480);
    const ma = (4 + (simState.vfdRefHz / 50) * 16).toFixed(1);
    return `${guideHtml}
      <div class="surface" style="margin:0 0 12px;padding:12px 14px;background:#f8fafc;">
        <div class="grid-2" style="align-items:center;">
          <div class="slider-row" style="margin:0;">
            <div class="slider-label">
              <span>Referensi Frekuensi VFD (${v.addr.analogOut(0)} · ${ma} mA)</span>
              <span class="mono" id="vfdRefLabel">${simState.vfdRefHz} Hz</span>
            </div>
            <input type="range" id="vfdRefSlider" min="10" max="50" step="1" value="${simState.vfdRefHz}" />
          </div>
          <div class="metric-row-4" style="margin:0;grid-template-columns:repeat(3,1fr);">
            <div class="metric-card"><div class="m-label">Frekuensi Aktual</div><div class="m-value mono" id="vfdActHzVal">${simState.vfdActHz.toFixed(1)} Hz</div></div>
            <div class="metric-card"><div class="m-label">Putaran Motor</div><div class="m-value mono" id="vfdRpmVal">${rpm} RPM</div></div>
            <div class="metric-card"><div class="m-label">Arah &amp; Status</div><div class="m-value" style="font-size:12px;" id="vfdDirVal">${simState.vfdFaultLatch ? 'FAULT!' : simState.vfdRun ? (simState.vfdRev ? 'REVERSE' : 'FORWARD') : 'STOP'}</div></div>
          </div>
        </div>
      </div>
    `;
  }
  if (s === 'sequence') {
    const stepLabels = {
      0: 'STEP 0 · IDLE (Semua Berhenti)',
      10: 'STEP 10 · SIRINE PRE-START (2.5 dtk)',
      20: 'STEP 20 · START CV-102 HILIR',
      30: 'STEP 30 · START CV-101 HULU',
      40: 'STEP 40 · RUNNING PENUH (+ FEEDER)',
      50: 'STEP 50 · NORMAL STOP PURGE (Kosongkan Belt 4 dtk)',
    };
    return `${guideHtml}
      <div class="callout ${simState.seqStep === 40 ? 'callout-green' : simState.seqStep === 50 ? 'callout-warn' : ''}" style="margin:0 0 12px;" id="seqBanner">
        <strong>Status Sequence (${v.addr.word(10)}):</strong> ${stepLabels[simState.seqStep]}
      </div>
    `;
  }
  return guideHtml;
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
    const s = simState.scenario;
    let html = '';
    if (s === 'timers') {
      html += `<span class="tag ${simState.tonQ ? 'tag-green' : 'tag-slate'} mono">TON: ${simState.tonQ ? '1' : '0'} (${simState.tonAcc.toFixed(1)}s)</span>`;
      html += `<span class="tag ${simState.tofQ ? 'tag-amber' : 'tag-slate'} mono">TOF: ${simState.tofQ ? '1' : '0'} (${simState.tofAcc.toFixed(1)}s)</span>`;
      html += `<span class="tag ${simState.tpQ ? 'tag-blue' : 'tag-slate'} mono">TP: ${simState.tpQ ? '1' : '0'} (${simState.tpAcc.toFixed(1)}s)</span>`;
    } else if (s === 'ctuctd') {
      html += `<span class="tag tag-blue mono">${v.addr.counter(0)}: ${simState.cntVal} / ${simState.cntPreset}</span>`;
      html += `<span class="tag ${simState.out0 ? 'tag-green' : 'tag-slate'}">Full (QU): ${simState.out0 ? 'YA' : 'TIDAK'}</span>`;
      html += `<span class="tag ${simState.out1 ? 'tag-amber' : 'tag-slate'}">Empty (QD): ${simState.out1 ? 'YA' : 'TIDAK'}</span>`;
    } else if (s === 'vfd') {
      html += `<span class="tag ${simState.vfdFaultLatch ? 'tag-red' : simState.vfdRun ? 'tag-green' : 'tag-slate'} mono">${simState.vfdFaultLatch ? 'FAULT' : simState.vfdRun ? 'RUN' : 'STOP'} · ${simState.vfdActHz.toFixed(1)} Hz</span>`;
    } else if (s === 'sequence') {
      html += `<span class="tag tag-blue mono">Step ${simState.seqStep}</span>`;
      html += `<span class="tag ${simState.out1 ? 'tag-green' : 'tag-slate'}">CV102</span>`;
      html += `<span class="tag ${simState.out0 ? 'tag-green' : 'tag-slate'}">CV101</span>`;
      html += `<span class="tag ${simState.out2 ? 'tag-green' : 'tag-slate'}">Feeder</span>`;
    } else {
      html += `<span class="tag ${simState.out0 ? 'tag-green' : 'tag-slate'} mono">${v.addr.output(0)}: ${simState.out0 ? 'ON (1)' : 'OFF (0)'}</span>`;
      if (s === 'ton') {
        html += `<span class="tag ${simState.hornOn ? 'tag-amber' : 'tag-slate'}">Sirine: ${simState.hornOn ? 'BUNYI!' : 'MATI'}</span>`;
        html += `<span class="tag tag-blue mono">${simState.tmrAcc.toFixed(1)}s / ${simState.tmrPreset.toFixed(1)}s</span>`;
      } else if (['duty', 'conveyor', 'fwdrev', 'pnpnpn', 'permissive'].includes(s)) {
        html += `<span class="tag ${simState.out1 ? (s === 'permissive' ? 'tag-red' : 'tag-green') : 'tag-slate'} mono">${s === 'permissive' ? 'Trip Latch' : v.addr.output(1)}: ${simState.out1 ? 'ON (1)' : 'OFF (0)'}</span>`;
      }
    }
    statusHost.innerHTML = html;
  }

  // Live VFD & Sequence dynamic numbers without full remount
  if (simState.scenario === 'vfd') {
    const hzEl = currentMount.querySelector('#vfdActHzVal');
    const rpmEl = currentMount.querySelector('#vfdRpmVal');
    const dirEl = currentMount.querySelector('#vfdDirVal');
    if (hzEl) hzEl.textContent = `${simState.vfdActHz.toFixed(1)} Hz`;
    if (rpmEl) rpmEl.textContent = `${Math.round((simState.vfdActHz / 50) * 1480)} RPM`;
    if (dirEl) dirEl.textContent = simState.vfdFaultLatch ? 'FAULT!' : simState.vfdRun ? (simState.vfdRev ? 'REVERSE' : 'FORWARD') : 'STOP';
  }
  if (simState.scenario === 'sequence') {
    const banner = currentMount.querySelector('#seqBanner');
    if (banner) {
      const stepLabels = {
        0: 'STEP 0 · IDLE (Semua Berhenti)',
        10: `STEP 10 · SIRINE PRE-START (${simState.seqTmr.toFixed(1)}s / 2.5s)`,
        20: `STEP 20 · START CV-102 HILIR (${simState.seqTmr.toFixed(1)}s / 2.5s)`,
        30: `STEP 30 · START CV-101 HULU (${simState.seqTmr.toFixed(1)}s / 2.5s)`,
        40: 'STEP 40 · RUNNING PENUH (+ FEEDER)',
        50: `STEP 50 · NORMAL STOP PURGE (${simState.seqTmr.toFixed(1)}s / 4.0s)`,
      };
      banner.innerHTML = `<strong>Status Sequence (${v.addr.word(10)}):</strong> ${stepLabels[simState.seqStep]}`;
    }
  }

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
      valSpan.textContent = forced ? `FRC=${eff ? '1' : '0'}` : `Fisik=${simState[def.key] ? '1' : '0'}`;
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
    { id: 'timers', label: '3. TON / TOF / TP' },
    { id: 'ctuctd', label: '4. Counter CTU & CTD' },
    { id: 'pnpnpn', label: '5. Sensor PNP vs NPN' },
    { id: 'vfd', label: '6. Kontrol VFD / Inverter' },
    { id: 'permissive', label: '7. Permissive & Interlock' },
    { id: 'sequence', label: '8. Auto Sequence + Purge' },
    { id: 'duty', label: '9. Duty/Standby Pump' },
    { id: 'conveyor', label: '10. Conveyor Interlock' },
    { id: 'fwdrev', label: '11. Forward–Reverse' },
    { id: 'comm_tcp', label: '12. Komunikasi TCP/Modbus' },
    { id: 'comm_hb', label: '13. Heartbeat Watchdog' },
    { id: 'analog_cmp', label: '14. Analog 4–20 mA + CMP' },
  ];

  const ideChoices = getIdeChoices(vendorId);
  if (!ideChoices.some((c) => c.id === simState.ideVariant)) {
    simState.ideVariant = ideChoices[0].id;
  }
  setLadderRenderStyle(vendorId, simState.ideVariant);

  const switchDefs = getScenarioSwitchDefs(v);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Ladder Logic Simulator Lengkap (14 Skenario)</h1>
        <p>Uji langsung <strong>TON/TOF/TP</strong>, <strong>CTU/CTD</strong>, <strong>PNP/NPN</strong>, <strong>VFD</strong>, <strong>Permissive &amp; Interlock</strong>, <strong>Auto Sequence</strong>, hingga <strong>Komunikasi TCP/Modbus &amp; Analog 4–20 mA</strong>.</p>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">IDE:</label>
        <select id="simIdeSel" class="num-input" style="width:auto;font-family:var(--font-sans);font-weight:600;padding:4px 8px;">
          ${ideChoices.map((c) => `<option value="${c.id}" ${c.id === simState.ideVariant ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="surface">
      <div class="cpu-bar">
        <div class="cpu-bar-group">
          <span class="cpu-led ${simState.cpuMode === 'RUN' ? 'run' : 'stop'}"></span>
          <strong style="font-size:12.5px;">CPU:</strong>
          <div class="seg-group">
            <button class="seg-btn ${simState.cpuMode === 'RUN' ? 'active-run' : ''}" data-cpu-mode="RUN" id="btnCpuRun">RUN</button>
            <button class="seg-btn ${simState.cpuMode === 'STOP' ? 'active-stop' : ''}" data-cpu-mode="STOP" id="btnCpuStop">STOP</button>
          </div>
          <button class="btn btn-xs btn-secondary" id="btnSingleScan" ${simState.cpuMode === 'RUN' ? 'disabled' : ''}>+1 Scan</button>
          <span class="mono" style="font-size:11.5px;color:var(--ink-muted);" id="simScanCounter">Scan #${simState.scanCount}</span>
        </div>

        <div class="cpu-bar-group">
          <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">Kecepatan:</span>
          <div class="seg-group">
            <button class="seg-btn ${simState.scanMs === 100 ? 'active' : ''}" data-scan-ms="100">Normal</button>
            <button class="seg-btn ${simState.scanMs === 600 ? 'active' : ''}" data-scan-ms="600">Lambat</button>
          </div>

          <span style="font-size:12px;color:var(--ink-muted);font-weight:600;margin-left:4px;">Tombol PB:</span>
          <div class="seg-group">
            <button class="seg-btn ${simState.switchMode === 'toggle' ? 'active' : ''}" data-sw-mode="toggle">Klik Kunci</button>
            <button class="seg-btn ${simState.switchMode === 'momentary' ? 'active' : ''}" data-sw-mode="momentary">Tekan-Lepas</button>
          </div>
        </div>
      </div>

      <div class="surface-header" style="flex-direction:column;align-items:flex-start;gap:10px;">
        <div class="pill-tabs" id="simScenarioTabs">
          ${scenarios.map((s) => `<button class="pill-tab ${simState.scenario === s.id ? 'active' : ''}" data-scenario="${s.id}">${s.label}</button>`).join('')}
        </div>
        <div id="simOutputStatus" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"></div>
      </div>

      <div id="simForceBanner" style="margin-bottom:8px;"></div>
      <div id="simExtraPanel">${renderExtraPanel(v)}</div>
      <div class="ladder-frame" id="simLadderHost"></div>

      <div style="margin-top:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <div class="section-label" style="margin:0;">Panel Sakelar Lapangan &amp; Force Table (${simState.switchMode === 'momentary' ? 'Mode Tekan-Lepas Pegas' : 'Mode Klik Toggle'})</div>
          <button class="btn btn-xs btn-secondary" id="btnClearForces">Bersihkan Semua Force</button>
        </div>

        <div class="sim-controls-grid" id="simSwitchGrid">
          ${switchDefs.map((def) => {
            const eff = readInput(def.key);
            const forced = isForced(def.key);
            const subHint = simState.switchMode === 'momentary' && def.momentaryCapable
              ? 'Tahan tombol mouse/jari'
              : def.normalVal ? 'Normal = 1 (NC / Sehat)' : 'Klik untuk ubah 0/1';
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
                  <button class="btn btn-xs ${forced ? 'btn-warning' : 'btn-secondary'}" data-cycle-force="${def.key}" title="Siklus Force: Off → Force 1 → Force 0">FRC</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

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

  // Bind controls
  container.querySelector('#simIdeSel')?.addEventListener('change', (e) => {
    simState.ideVariant = e.target.value;
    setLadderRenderStyle(currentVendorId, simState.ideVariant);
    renderDynamicParts();
  });
  container.querySelectorAll('[data-cpu-mode]').forEach((btn) => {
    btn.addEventListener('click', () => { simState.cpuMode = btn.dataset.cpuMode; mountLadderSim(container, currentVendorId); });
  });
  container.querySelector('#btnSingleScan').addEventListener('click', () => { stepLogic(simState.scanMs / 1000); renderDynamicParts(); });
  container.querySelectorAll('[data-scan-ms]').forEach((btn) => {
    btn.addEventListener('click', () => { simState.scanMs = Number(btn.dataset.scanMs); mountLadderSim(container, currentVendorId); });
  });
  container.querySelectorAll('[data-sw-mode]').forEach((btn) => {
    btn.addEventListener('click', () => { simState.switchMode = btn.dataset.swMode; resetScenarioInternals(); mountLadderSim(container, currentVendorId); });
  });
  container.querySelectorAll('[data-scenario]').forEach((btn) => {
    btn.addEventListener('click', () => { simState.scenario = btn.dataset.scenario; resetScenarioInternals(); mountLadderSim(container, currentVendorId); });
  });

  // Extra panel bindings (PNP/NPN COM mode & VFD Hz slider)
  container.querySelectorAll('[data-com-mode]').forEach((btn) => {
    btn.addEventListener('click', () => { simState.plcComMode = btn.dataset.comMode; mountLadderSim(container, currentVendorId); });
  });
  const vfdSlider = container.querySelector('#vfdRefSlider');
  if (vfdSlider) {
    vfdSlider.addEventListener('input', (e) => {
      simState.vfdRefHz = Number(e.target.value);
      const lbl = container.querySelector('#vfdRefLabel');
      if (lbl) lbl.textContent = `${simState.vfdRefHz} Hz`;
      renderDynamicParts();
    });
  }
  container.querySelector('#simCommPlcIp')?.addEventListener('change', (e) => {
    simState.commPlcIp = e.target.value;
    mountLadderSim(container, currentVendorId);
  });
  container.querySelector('#simCommTargetIp')?.addEventListener('change', (e) => {
    simState.commTargetIp = e.target.value;
    mountLadderSim(container, currentVendorId);
  });
  container.querySelector('#simAnalogSlider')?.addEventListener('input', (e) => {
    simState.analogMa = Number(e.target.value);
    const pct = Math.max(0, Math.min(100, ((simState.analogMa - 4) / 16) * 100));
    const lbl = container.querySelector('#simAnalogLbl');
    if (lbl) lbl.textContent = `${simState.analogMa.toFixed(1)} mA (${pct.toFixed(0)}%)`;
    if (simState.cpuMode === 'RUN') stepLogic(0);
    renderDynamicParts();
  });

  container.querySelectorAll('[data-act-input]').forEach((btn) => {
    const k = btn.dataset.actInput;
    const isMom = simState.switchMode === 'momentary' && btn.dataset.momentary === '1';
    const normalVal = btn.dataset.normal === '1';
    if (isMom) {
      const press = (e) => { e.preventDefault(); simState[k] = !normalVal; if (simState.cpuMode === 'RUN') stepLogic(0); renderDynamicParts(); };
      const release = () => { if (simState[k] !== normalVal) { simState[k] = normalVal; if (simState.cpuMode === 'RUN') stepLogic(0); renderDynamicParts(); } };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    } else {
      btn.addEventListener('click', () => { simState[k] = !simState[k]; if (simState.cpuMode === 'RUN') stepLogic(0); renderDynamicParts(); });
    }
  });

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

  container.querySelector('#sbLogicSel').addEventListener('change', (e) => { simState.sbLogic = e.target.value; renderDynamicParts(); });
  container.querySelector('#sbAType').addEventListener('change', (e) => { simState.sbA_type = e.target.value; renderDynamicParts(); });
  container.querySelector('#sbBType').addEventListener('change', (e) => { simState.sbB_type = e.target.value; renderDynamicParts(); });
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

  if (simState.waveHistory.length === 0) recordWaveform();
  renderDynamicParts();
  startScanInterval();
}

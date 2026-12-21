/**
 * Interactive Ladder Logic Simulator + Mini Sandbox Builder
 * Menjalankan simulasi scan-cycle real-time di browser dengan alamat multi-PLC.
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG } from './ladder-renderer.js';

const simState = {
  scenario: 'dol',
  // Shared I/O state
  in0: false, // Start PB / Auto Cmd
  in1: true,  // Stop PB (NC fail-safe = 1 saat normal)
  in2: true,  // E-Stop (NC fail-safe = 1 saat normal)
  in3: false, // Pump 1 / Motor Overload Fault
  in4: false, // CV-102 Run Feedback / Sensor
  // Internal / Outputs
  seal: false,
  tmrAcc: 0,
  tmrPreset: 5.0,
  hornOn: false,
  out0: false,
  out1: false,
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

export function stopLadderSim() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function stepLogic(dt) {
  if (simState.scenario === 'dol') {
    const startOrSeal = simState.in0 || simState.out0;
    simState.out0 = startOrSeal && simState.in1 && simState.in2 && !simState.in3;
  } else if (simState.scenario === 'ton') {
    if (simState.in0 && simState.in2) {
      simState.seal = true;
    }
    if (!simState.in1 || !simState.in2) {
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
    // Auto Duty/Standby Slurry Pump
    const runReq = simState.in0 && simState.in2;
    simState.out0 = runReq && !simState.in3; // Duty Pump PP-201
    simState.out1 = runReq && simState.in3;  // Standby Pump PP-202 auto-takeover if PP-201 OL
  } else if (simState.scenario === 'conveyor') {
    // Conveyor Interlock: CV-102 (Hilir) -> CV-101 (Hulu)
    const runOk = simState.in0 && simState.in1 && simState.in2;
    simState.out1 = runOk; // Hilir
    simState.out0 = runOk && simState.in4; // Hulu hanya jalan jika CV-102 Feedback ON
  }
}

function buildScenarioRungs(v) {
  const aIn = v.addr.input;
  const aOut = v.addr.output;
  const aMem = v.addr.mem;
  const aTmr = v.addr.timer;

  if (simState.scenario === 'dol') {
    const topOn = simState.in0;
    const botOn = simState.out0;
    const branchOut = topOn || botOn;
    const afterStop = branchOut && simState.in1;
    const afterEstop = afterStop && simState.in2;
    const coilOn = afterEstop && !simState.in3;
    return [
      {
        number: '000',
        comment: 'DOL Motor Starter — Seal-In (Stop & E-Stop fail-safe NC)',
        leftRailOn: true,
        power: coilOn,
        elements: [
          {
            type: 'BRANCH',
            activeTop: topOn,
            activeBottom: botOn,
            activeOut: branchOut,
            top: [{ type: 'NO', addr: aIn(0), label: 'PB_Start', active: topOn }],
            bottom: [{ type: 'NO', addr: aOut(0), label: 'Seal_In', active: botOn }],
          },
          { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: afterStop },
          { type: 'NO', addr: aIn(2), label: 'EStop(NC)', active: afterEstop },
          { type: 'NC', addr: aIn(3), label: 'Overload', active: coilOn },
          { type: 'COIL', addr: aOut(0), label: 'Motor_Run', active: coilOn, wireActive: coilOn },
        ],
      },
    ];
  }

  if (simState.scenario === 'ton') {
    const done = simState.tmrAcc >= simState.tmrPreset;
    return [
      {
        number: '000',
        comment: 'Start Request dikunci (Seal-In) untuk menjalankan Timer 5 detik',
        leftRailOn: true,
        power: simState.seal,
        elements: [
          {
            type: 'BRANCH',
            activeTop: simState.in0,
            activeBottom: simState.seal,
            activeOut: simState.in0 || simState.seal,
            top: [{ type: 'NO', addr: aIn(0), label: 'PB_Start', active: simState.in0 }],
            bottom: [{ type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal }],
          },
          { type: 'NO', addr: aIn(1), label: 'PB_Stop(NC)', active: simState.seal },
          { type: 'NO', addr: aIn(2), label: 'EStop(NC)', active: simState.seal },
          { type: 'COIL', addr: aMem(0), label: 'Run_Req', active: simState.seal, wireActive: simState.seal },
        ],
      },
      {
        number: '001',
        comment: `Timer On-Delay (${simState.tmrAcc.toFixed(1)}s / ${simState.tmrPreset.toFixed(1)}s)`,
        leftRailOn: true,
        power: simState.seal,
        elements: [
          { type: 'NO', addr: aMem(0), label: 'Run_Req', active: simState.seal },
          { type: 'TON', addr: aTmr(0), sub: `${simState.tmrAcc.toFixed(1)}s / ${v.timerPresetText(simState.tmrPreset)}`, active: simState.seal, wireActive: simState.seal },
        ],
      },
      {
        number: '002',
        comment: 'Sirine peringatan menyala selama countdown, lalu konveyor berjalan',
        leftRailOn: true,
        power: simState.out0,
        elements: [
          { type: 'NO', addr: aTmr(0), label: 'Delay_Done', active: done },
          { type: 'COIL', addr: aOut(0), label: 'CV101_Run', active: simState.out0, wireActive: done },
        ],
      },
    ];
  }

  if (simState.scenario === 'duty') {
    const runReq = simState.in0 && simState.in2;
    return [
      {
        number: '000',
        comment: 'Pompa Utama (Duty) PP-201 berjalan selama tidak Overload',
        leftRailOn: true,
        power: simState.out0,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Auto_Req', active: simState.in0 },
          { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: runReq },
          { type: 'NC', addr: aIn(3), label: 'PP201_OL', active: simState.out0 },
          { type: 'COIL', addr: aOut(0), label: 'PP201_Duty', active: simState.out0, wireActive: simState.out0 },
        ],
      },
      {
        number: '001',
        comment: 'Pompa Cadangan (Standby) PP-202 otomatis ambil alih saat PP-201 Trip!',
        leftRailOn: true,
        power: simState.out1,
        elements: [
          { type: 'NO', addr: aIn(0), label: 'Auto_Req', active: simState.in0 },
          { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: runReq },
          { type: 'NO', addr: aIn(3), label: 'PP201_OL', active: simState.out1 },
          { type: 'COIL', addr: aOut(1), label: 'PP202_Stby', active: simState.out1, wireActive: simState.out1 },
        ],
      },
    ];
  }

  // conveyor interlock
  const runOk = simState.in0 && simState.in1 && simState.in2;
  return [
    {
      number: '000',
      comment: 'CV-102 (Hilir) dinyalakan lebih dahulu',
      leftRailOn: true,
      power: simState.out1,
      elements: [
        { type: 'NO', addr: aIn(0), label: 'Seq_Start', active: simState.in0 },
        { type: 'NO', addr: aIn(1), label: 'Stop_OK', active: simState.in0 && simState.in1 },
        { type: 'NO', addr: aIn(2), label: 'EStop_OK', active: runOk },
        { type: 'COIL', addr: aOut(1), label: 'CV102_Run', active: simState.out1, wireActive: runOk },
      ],
    },
    {
      number: '001',
      comment: 'CV-101 (Hulu) hanya jalan jika CV-102 Run Feedback = ON',
      leftRailOn: true,
      power: simState.out0,
      elements: [
        { type: 'NO', addr: aIn(0), label: 'Seq_Start', active: simState.in0 },
        { type: 'NO', addr: aIn(4), label: 'CV102_FB', active: simState.in4 && simState.in0 },
        { type: 'COIL', addr: aOut(0), label: 'CV101_Run', active: simState.out0, wireActive: simState.out0 },
      ],
    },
  ];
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

function renderDynamicParts() {
  if (!currentMount) return;
  const v = getVendor(currentVendorId);
  const rungs = buildScenarioRungs(v);

  const svgHost = currentMount.querySelector('#simLadderHost');
  if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);

  const statusHost = currentMount.querySelector('#simOutputStatus');
  if (statusHost) {
    let html = `<span class="tag ${simState.out0 ? 'tag-green' : 'tag-slate'}">${v.addr.output(0)}: ${simState.out0 ? 'ON (1)' : 'OFF (0)'}</span>`;
    if (simState.scenario === 'ton') {
      html += `<span class="tag ${simState.hornOn ? 'tag-amber' : 'tag-slate'}">Sirine: ${simState.hornOn ? 'BUNYI!' : 'MATI'}</span>`;
      html += `<span class="tag tag-blue mono">${simState.tmrAcc.toFixed(1)}s / ${simState.tmrPreset.toFixed(1)}s</span>`;
    } else if (simState.scenario === 'duty' || simState.scenario === 'conveyor') {
      html += `<span class="tag ${simState.out1 ? 'tag-green' : 'tag-slate'}">${v.addr.output(1)}: ${simState.out1 ? 'ON (1)' : 'OFF (0)'}</span>`;
    }
    statusHost.innerHTML = html;
  }

  const sbxHost = currentMount.querySelector('#sandboxLadderHost');
  if (sbxHost) sbxHost.innerHTML = renderLadderSVG(buildSandboxRung(v));
}

export function mountLadderSim(container, vendorId) {
  stopLadderSim();
  currentMount = container;
  currentVendorId = vendorId;
  const v = getVendor(vendorId);

  const scenarios = [
    { id: 'dol', label: '1. DOL Seal-In' },
    { id: 'ton', label: '2. Timer Start Delay (TON)' },
    { id: 'duty', label: '3. Duty/Standby Pump' },
    { id: 'conveyor', label: '4. Conveyor Interlock' },
  ];

  const getControlsHtml = () => {
    const sw = (key, addr, name, sub, isOn, isFault = false) => `
      <button class="io-switch ${isOn ? (isFault ? 'trip' : 'on') : ''}" data-toggle="${key}">
        <div class="io-switch-top">
          <span class="io-switch-addr">${addr}</span>
          <span class="io-led"></span>
        </div>
        <div class="io-switch-name">${name}</div>
        <div class="io-switch-type">${sub}</div>
      </button>
    `;
    const items = [
      sw('in0', v.addr.input(0), simState.scenario === 'duty' ? 'Auto Request' : 'PB Start / Run', 'Tekan untuk toggle', simState.in0),
      sw('in1', v.addr.input(1), 'PB Stop (NC)', 'Normal = ON (fail-safe)', simState.in1),
      sw('in2', v.addr.input(2), 'E-Stop (NC)', 'Normal = ON (fail-safe)', simState.in2),
    ];
    if (simState.scenario === 'dol' || simState.scenario === 'duty') {
      items.push(sw('in3', v.addr.input(3), 'Motor Overload (Trip)', 'ON = Sedang Trip', simState.in3, true));
    }
    if (simState.scenario === 'conveyor') {
      items.push(sw('in4', v.addr.input(4), 'CV-102 Run Feedback', 'Konfirmasi hilir jalan', simState.in4));
    }
    return items.join('');
  };

  container.innerHTML = `
    <div class="page-header">
      <h1>Ladder Logic Simulator</h1>
      <p>Uji langsung aliran logika PLC secara <em>real-time</em>. Garis <strong style="color:#15803d">hijau</strong> menandakan ada aliran arus (TRUE). Alamat otomatis menggunakan standar <strong>${v.name}</strong>.</p>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div class="pill-tabs" id="simScenarioTabs">
          ${scenarios.map((s) => `<button class="pill-tab ${simState.scenario === s.id ? 'active' : ''}" data-scenario="${s.id}">${s.label}</button>`).join('')}
        </div>
        <div id="simOutputStatus" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"></div>
      </div>

      <div class="ladder-frame" id="simLadderHost"></div>

      <div style="margin-top:16px;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--ink-muted);margin-bottom:8px;">Panel Sakelar Input Virtual (Klik untuk mengubah kondisi)</div>
        <div class="sim-controls-grid" id="simSwitchGrid">${getControlsHtml()}</div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">Sandbox Logika Cepat (AND / OR + NO / NC)</div>
          <div class="surface-subtitle">Ubah tipe kontak dan topologi seri/paralel untuk melihat efek langsung pada koil output.</div>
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
            <option value="NO" ${simState.sbA_type === 'NO' ? 'selected' : ''}>NO (Normally Open)</option>
            <option value="NC" ${simState.sbA_type === 'NC' ? 'selected' : ''}>NC (Normally Closed)</option>
          </select>
        </div>
        <button class="btn btn-sm ${simState.sbA_val ? 'btn-success' : 'btn-secondary'}" id="sbAToggle">
          ${v.addr.input(6)} = ${simState.sbA_val ? '1 (TRUE)' : '0 (FALSE)'}
        </button>

        <div class="sandbox-slot">
          <label>Kontak B (${v.addr.input(7)})</label>
          <select id="sbBType">
            <option value="NO" ${simState.sbB_type === 'NO' ? 'selected' : ''}>NO (Normally Open)</option>
            <option value="NC" ${simState.sbB_type === 'NC' ? 'selected' : ''}>NC (Normally Closed)</option>
          </select>
        </div>
        <button class="btn btn-sm ${simState.sbB_val ? 'btn-success' : 'btn-secondary'}" id="sbBToggle">
          ${v.addr.input(7)} = ${simState.sbB_val ? '1 (TRUE)' : '0 (FALSE)'}
        </button>
      </div>

      <div class="ladder-frame" id="sandboxLadderHost"></div>
    </div>
  `;

  // Bind scenario tabs
  container.querySelectorAll('[data-scenario]').forEach((btn) => {
    btn.addEventListener('click', () => {
      simState.scenario = btn.dataset.scenario;
      simState.tmrAcc = 0;
      simState.seal = false;
      simState.out0 = false;
      simState.out1 = false;
      mountLadderSim(container, currentVendorId);
    });
  });

  // Bind input switches
  container.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.toggle;
      simState[k] = !simState[k];
      btn.classList.toggle('on', simState[k] && k !== 'in3');
      btn.classList.toggle('trip', simState[k] && k === 'in3');
      stepLogic(0);
      renderDynamicParts();
    });
  });

  // Bind sandbox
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

  // Start real-time scan cycle loop
  lastTick = Date.now();
  stepLogic(0);
  renderDynamicParts();
  timerHandle = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.2, (now - lastTick) / 1000);
    lastTick = now;
    stepLogic(dt);
    renderDynamicParts();
  }, 100);
}

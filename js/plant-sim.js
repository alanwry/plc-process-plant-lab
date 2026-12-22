/**
 * Simulasi Mini Process Plant Pertambangan (Konteks Concentrator PT Amman Mineral)
 * Alur: Hopper/Crusher -> Conveyor CV-101 -> Sump Tank TK-201 -> Slurry Pump PP-201/PP-202 -> FV-201 -> Flotation
 * Fitur: Mode AUTO/MANUAL (Bumpless), Lead/Standby Selector, Fault Injection, Live Trend Chart, Totalizer, & SCADA Event Log.
 */

import { getVendor } from './plc-vendors.js';

const plant = {
  autoMode: true,
  running: true,
  leadPump: 1, // 1 = PP-201 Duty, 2 = PP-202 Duty
  estop: false,
  pump1Fault: false,
  chutePlug: false,
  wireBreak: false,

  level: 52.0, // %
  setpoint: 55, // %
  feedRate: 48, // %

  // Manual operator commands
  manCv101: true,
  manPp201: true,
  manPp202: false,
  manValvePct: 50,

  // Actual equipment state
  cv101On: true,
  pp201On: true,
  pp202On: false,
  valvePct: 50,
  piIntegral: 50,

  // Process KPIs
  inflowM3h: 120,
  outflowM3h: 120,
  totalSlurryM3: 142.5,

  // Alarm ack & SOE event log
  alarmUnacked: false,
  prevFaultKey: '',
  trend: [],
  events: [],
};

let loopId = null;
let mountEl = null;
let vendorIdRef = 'mitsubishi';

function nowTimeStr() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function pushEvent(tag, msg) {
  plant.events.unshift({ time: nowTimeStr(), tag, msg });
  if (plant.events.length > 24) plant.events.pop();
}

if (plant.events.length === 0) {
  pushEvent('INFO', 'Sistem SCADA Sump Tank TK-201 siap beroperasi (Mode AUTO).');
}

export function stopPlantSim() {
  if (loopId) {
    clearInterval(loopId);
    loopId = null;
  }
}

function tickPlant() {
  const dt = 0.15; // 150ms

  // Safety & Process Interlocks
  const lowLowDryRun = !plant.wireBreak && plant.level <= 14.0;
  const highHighLevel = !plant.wireBreak && plant.level >= 90.0;

  if (plant.estop) {
    plant.cv101On = false;
    plant.pp201On = false;
    plant.pp202On = false;
    plant.valvePct = 0;
  } else if (!plant.running) {
    plant.cv101On = false;
    plant.pp201On = false;
    plant.pp202On = false;
  } else if (plant.autoMode) {
    if (plant.wireBreak) {
      // NAMUR NE43 Bad PV -> Fail-safe stop feed & pumps
      plant.cv101On = false;
      plant.pp201On = false;
      plant.pp202On = false;
    } else {
      plant.cv101On = !highHighLevel && !plant.chutePlug;
      const allowPump = !lowLowDryRun;

      if (plant.leadPump === 1) {
        plant.pp201On = allowPump && !plant.pump1Fault;
        plant.pp202On = allowPump && plant.pump1Fault; // Auto Standby Takeover
      } else {
        plant.pp202On = allowPump;
        plant.pp201On = false;
      }

      // Direct-Acting PI Level Control (Level naik -> Valve/Flow naik)
      const err = plant.level - plant.setpoint;
      plant.piIntegral = Math.max(0, Math.min(100, plant.piIntegral + err * 0.35 * dt));
      plant.valvePct = Math.max(0, Math.min(100, Math.round(plant.piIntegral + err * 1.8)));
      // Keep manual shadow synced for bumpless transfer!
      plant.manValvePct = plant.valvePct;
      plant.manCv101 = plant.cv101On;
      plant.manPp201 = plant.pp201On;
      plant.manPp202 = plant.pp202On;
    }
  } else {
    // MANUAL MODE: Operator commands apply, BUT hard safety interlocks still protect equipment!
    plant.cv101On = plant.manCv101 && !plant.chutePlug && !highHighLevel;
    plant.pp201On = plant.manPp201 && !plant.pump1Fault && !lowLowDryRun;
    plant.pp202On = plant.manPp202 && !lowLowDryRun;
    plant.valvePct = plant.manValvePct;
    plant.piIntegral = plant.manValvePct; // Bumpless tracking
  }

  // Mass balance tank dynamics
  const inflowStep = plant.cv101On ? plant.feedRate * 0.044 : 0;
  const activePumpCount = (plant.pp201On ? 1 : 0) + (plant.pp202On ? 1 : 0);
  const pumpFactor = activePumpCount === 2 ? 1.35 : activePumpCount === 1 ? 1.0 : 0;
  const outflowStep = pumpFactor * (plant.valvePct / 100) * 3.7;

  plant.level = Math.max(0, Math.min(100, plant.level + inflowStep - outflowStep));

  // Engineering flow rates & totalizer
  plant.inflowM3h = plant.cv101On ? Math.round(plant.feedRate * 3.6) : 0;
  plant.outflowM3h = Math.round(pumpFactor * (plant.valvePct / 100) * 310);
  if (plant.outflowM3h > 1) {
    plant.totalSlurryM3 += (plant.outflowM3h / 3600) * dt;
  }

  // Record trend sample
  plant.trend.push({
    pv: plant.wireBreak ? 0 : plant.level,
    sp: plant.setpoint,
    cv: plant.valvePct,
  });
  if (plant.trend.length > 64) plant.trend.shift();

  // Detect new alarm transitions for unack flashing & event log
  const faultKey = [
    plant.estop ? 'ES' : '',
    plant.wireBreak ? 'WB' : '',
    plant.pump1Fault ? 'OL' : '',
    plant.chutePlug ? 'CP' : '',
    highHighLevel ? 'HH' : '',
    lowLowDryRun ? 'LL' : '',
  ].filter(Boolean).join(',');

  if (faultKey !== plant.prevFaultKey) {
    if (faultKey.length > plant.prevFaultKey.length) {
      plant.alarmUnacked = true;
    }
    if (highHighLevel && !plant.prevFaultKey.includes('HH')) {
      pushEvent('ALM-HH', 'Level TK-201 ≥ 90% — Interlock menghentikan umpan CV-101.');
    }
    if (lowLowDryRun && !plant.prevFaultKey.includes('LL')) {
      pushEvent('ALM-LL', 'Level TK-201 ≤ 14% — Proteksi Anti Dry-Run mematikan pompa slurry.');
    }
    plant.prevFaultKey = faultKey;
  }
}

function calcAnalogMa() {
  if (plant.wireBreak) return 0.0;
  return 4 + (plant.level / 100) * 16;
}

function renderTrendSVG() {
  const W = 680;
  const H = 132;
  const padL = 36;
  const padR = 12;
  const padT = 12;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxN = 64;

  const xOf = (i) => padL + (i / Math.max(1, maxN - 1)) * plotW;
  const yOf = (val) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const pvPts = plant.trend.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.pv).toFixed(1)}`).join(' ');
  const spPts = plant.trend.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.sp).toFixed(1)}`).join(' ');
  const cvPts = plant.trend.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.cv).toFixed(1)}`).join(' ');

  const grids = [0, 50, 100].map((g) => `
    <line x1="${padL}" y1="${yOf(g)}" x2="${W - padR}" y2="${yOf(g)}" stroke="#e2e8f0" stroke-width="1"/>
    <text x="${padL - 6}" y="${yOf(g) + 3}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9" fill="#64748b">${g}%</text>
  `).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:6px;">
      ${grids}
      ${spPts ? `<polyline fill="none" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5 3" points="${spPts}" />` : ''}
      ${cvPts ? `<polyline fill="none" stroke="#16a34a" stroke-width="1.6" stroke-opacity="0.75" points="${cvPts}" />` : ''}
      ${pvPts ? `<polyline fill="none" stroke="#0b5c8e" stroke-width="2.4" points="${pvPts}" />` : ''}
      <text x="${padL + 6}" y="${H - 4}" font-size="9.5" font-weight="700" fill="#0b5c8e">▬ PV Level (%)</text>
      <text x="${padL + 104}" y="${H - 4}" font-size="9.5" font-weight="700" fill="#b45309">╌ SP Target (%)</text>
      <text x="${padL + 206}" y="${H - 4}" font-size="9.5" font-weight="700" fill="#15803d">▬ Bukaan Valve CV (%)</text>
    </svg>
  `;
}

function renderPlantFrame() {
  if (!mountEl) return;
  const v = getVendor(vendorIdRef);
  const ma = calcAnalogMa();
  const rawCount = plant.wireBreak
    ? 0
    : Math.round(v.rawMin + ((ma - 4) / 16) * (v.rawMax - v.rawMin));

  const almHH = !plant.wireBreak && plant.level >= 90;
  const almH = !plant.wireBreak && plant.level >= 78 && plant.level < 90;
  const almLL = !plant.wireBreak && plant.level <= 14;
  const liquidH = Math.round((plant.level / 100) * 116);
  const liquidY = 232 - liquidH;

  const svgHost = mountEl.querySelector('#plantSvgHost');
  if (svgHost) {
    svgHost.innerHTML = `
      <svg class="plant-svg" viewBox="0 0 790 290" xmlns="http://www.w3.org/2000/svg">
        <!-- Crusher / Hopper -->
        <polygon points="35,45 125,45 105,98 55,98" fill="#cbd5e1" stroke="#334155" stroke-width="2" />
        <text x="80" y="34" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">HOPPER / CRUSHER</text>
        <text x="80" y="75" text-anchor="middle" font-size="10" fill="#334155">Ore Feed</text>

        ${plant.cv101On ? `<line x1="80" y1="98" x2="80" y2="122" stroke="#78350f" stroke-width="5" stroke-dasharray="4 4" class="belt-running" />` : ''}

        <!-- Conveyor CV-101 -->
        <rect x="65" y="122" width="215" height="22" rx="11" fill="${plant.chutePlug ? '#fee2e2' : '#e2e8f0'}" stroke="${plant.chutePlug ? '#b91c1c' : '#334155'}" stroke-width="2" />
        <line x1="80" y1="133" x2="265" y2="133" stroke="${plant.cv101On ? '#16a34a' : '#64748b'}" stroke-width="3" stroke-dasharray="8 6" class="${plant.cv101On ? 'belt-running' : ''}" />
        <circle cx="78" cy="133" r="6" fill="#475569" />
        <circle cx="266" cy="133" r="6" fill="#475569" />
        <text x="172" y="113" text-anchor="middle" font-size="10.8" font-weight="700" fill="${plant.chutePlug ? '#b91c1c' : plant.cv101On ? '#15803d' : '#64748b'}">CV-101 (${plant.chutePlug ? 'CHUTE PLUG!' : plant.cv101On ? 'RUN' : 'STOP'})</text>
        <text x="172" y="160" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#475569">In: ${plant.inflowM3h} m³/j</text>

        <!-- Chute into tank -->
        <path d="M 278 134 L 312 134 L 312 160" fill="none" stroke="${plant.chutePlug ? '#b91c1c' : '#334155'}" stroke-width="6" />
        ${plant.cv101On ? `<line x1="312" y1="142" x2="312" y2="178" stroke="#78350f" stroke-width="4" stroke-dasharray="4 4" class="belt-running" />` : ''}

        <!-- Sump Tank TK-201 -->
        <rect x="295" y="114" width="135" height="120" rx="6" fill="#f8fafc" stroke="#334155" stroke-width="2.5" />
        <rect x="298" y="${liquidY}" width="129" height="${liquidH}" rx="3" fill="${almHH ? '#ef4444' : almLL ? '#f59e0b' : '#0ea5e9'}" fill-opacity="0.65" />
        <line x1="295" y1="126" x2="430" y2="126" stroke="#b91c1c" stroke-width="1" stroke-dasharray="3 3" />
        <text x="438" y="129" font-size="9.5" fill="#b91c1c" font-weight="700">HH 90%</text>
        <line x1="295" y1="216" x2="430" y2="216" stroke="#b45309" stroke-width="1" stroke-dasharray="3 3" />
        <text x="438" y="210" font-size="9.5" fill="#b45309" font-weight="700">LL 14%</text>
        <line x1="292" y1="${232 - (plant.setpoint / 100) * 116}" x2="433" y2="${232 - (plant.setpoint / 100) * 116}" stroke="#0b5c8e" stroke-width="1.8" />
        <text x="362" y="104" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">SUMP TK-201</text>
        <text x="362" y="182" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="18" font-weight="700" fill="#0f172a">${plant.wireBreak ? 'ERR' : plant.level.toFixed(1) + '%'}</text>
        <text x="362" y="256" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#0b5c8e">${v.addr.analogIn(0)} · ${ma.toFixed(2)} mA</text>

        <!-- Pipe from tank to pumps -->
        <path d="M 430 220 L 495 220" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="8" />
        <path d="M 495 162 L 495 232" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="6" />
        <path d="M 495 165 L 520 165" fill="none" stroke="${plant.pp201On ? '#0284c7' : '#64748b'}" stroke-width="6" />
        <path d="M 495 228 L 520 228" fill="none" stroke="${plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="6" />

        <!-- Pump PP-201 -->
        <g>
          <circle cx="545" cy="165" r="22" fill="${plant.pump1Fault ? '#fee2e2' : plant.pp201On ? '#dcfce7' : '#e2e8f0'}" stroke="${plant.pump1Fault ? '#b91c1c' : plant.pp201On ? '#15803d' : '#334155'}" stroke-width="2.5" />
          <g class="${plant.pp201On ? 'pump-spinning' : ''}">
            <line x1="533" y1="165" x2="557" y2="165" stroke="#0f172a" stroke-width="2.5" />
            <line x1="545" y1="153" x2="545" y2="177" stroke="#0f172a" stroke-width="2.5" />
          </g>
          <text x="545" y="136" text-anchor="middle" font-size="10.2" font-weight="700" fill="${plant.pump1Fault ? '#b91c1c' : '#0f172a'}">PP-201 ${plant.leadPump === 1 ? '[DUTY]' : '[STBY]'} (${plant.pump1Fault ? 'TRIP' : plant.pp201On ? 'RUN' : 'OFF'})</text>
        </g>

        <!-- Pump PP-202 -->
        <g>
          <circle cx="545" cy="228" r="22" fill="${plant.pp202On ? '#dcfce7' : '#e2e8f0'}" stroke="${plant.pp202On ? '#15803d' : '#334155'}" stroke-width="2.5" />
          <g class="${plant.pp202On ? 'pump-spinning' : ''}">
            <line x1="533" y1="228" x2="557" y2="228" stroke="#0f172a" stroke-width="2.5" />
            <line x1="545" y1="216" x2="545" y2="240" stroke="#0f172a" stroke-width="2.5" />
          </g>
          <text x="545" y="264" text-anchor="middle" font-size="10.2" font-weight="700" fill="#0f172a">PP-202 ${plant.leadPump === 2 ? '[DUTY]' : '[STBY]'} (${plant.pp202On ? 'RUN' : 'OFF'})</text>
        </g>

        <!-- Discharge Header + Valve FV-201 -->
        <path d="M 567 165 L 605 165 L 605 228 L 567 228" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="6" />
        <path d="M 605 196 L 758 196" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="8" />
        <polygon points="652,182 672,196 652,210" fill="#fff" stroke="#0b5c8e" stroke-width="2" />
        <polygon points="692,182 672,196 692,210" fill="#fff" stroke="#0b5c8e" stroke-width="2" />
        <text x="672" y="172" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">FV-201: ${plant.valvePct}%</text>
        <text x="672" y="227" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#0f766e">Out: ${plant.outflowM3h} m³/j</text>
        <text x="735" y="182" text-anchor="middle" font-size="9.5" font-weight="700" fill="#475569">TO FLOTATION</text>
      </svg>
    `;
  }

  // Alarms + ACK
  const alarmHost = mountEl.querySelector('#plantAlarmStrip');
  if (alarmHost) {
    const pulseCls = plant.alarmUnacked ? 'alarm-unack' : '';
    const badges = [];
    if (plant.estop) badges.push(`<span class="alarm-badge crit ${pulseCls}">TRIP: E-STOP AKTIF</span>`);
    if (plant.wireBreak) badges.push(`<span class="alarm-badge crit ${pulseCls}">FAULT: LT-201 WIRE BREAK (&lt;3.6 mA)</span>`);
    if (plant.chutePlug) badges.push(`<span class="alarm-badge crit ${pulseCls}">TRIP: LSH-101 CHUTE PLUGGED</span>`);
    if (plant.pump1Fault) badges.push(`<span class="alarm-badge warn ${pulseCls}">TRIP: PP-201 OVERLOAD (STBY AKTIF)</span>`);
    if (almHH) badges.push(`<span class="alarm-badge crit ${pulseCls}">ALM HH: LEVEL ≥ 90%</span>`);
    else if (almH) badges.push(`<span class="alarm-badge warn">ALM H: LEVEL TINGGI</span>`);
    if (almLL) badges.push(`<span class="alarm-badge warn ${pulseCls}">ALM LL: LEVEL ≤ 14% (ANTI DRY-RUN)</span>`);
    if (badges.length === 0) badges.push('<span class="alarm-badge ok">PLANT NORMAL · TIDAK ADA ALARM AKTIF</span>');
    alarmHost.innerHTML = badges.join('');
  }

  const ackBtn = mountEl.querySelector('#btnAckAlarm');
  if (ackBtn) {
    ackBtn.disabled = !plant.alarmUnacked;
    ackBtn.className = `btn btn-xs ${plant.alarmUnacked ? 'btn-warning' : 'btn-secondary'}`;
  }

  // KPIs & Trend
  const totalEl = mountEl.querySelector('#plantTotalizerVal');
  if (totalEl) totalEl.textContent = `${plant.totalSlurryM3.toFixed(1)} m³`;

  const trendHost = mountEl.querySelector('#plantTrendHost');
  if (trendHost) trendHost.innerHTML = renderTrendSVG();

  // Live I/O Watch Table
  const watchHost = mountEl.querySelector('#plantWatchBody');
  if (watchHost) {
    const rows = [
      [v.addr.input(0), 'Plant_Run_Permit', plant.running ? '1' : '0', plant.running ? 'tag-green' : 'tag-slate'],
      [v.addr.input(2), 'EStop_OK (NC)', !plant.estop ? '1' : '0', !plant.estop ? 'tag-green' : 'tag-red'],
      [v.addr.input(3), 'PP201_Overload', plant.pump1Fault ? '1' : '0', plant.pump1Fault ? 'tag-red' : 'tag-slate'],
      [v.addr.input(5), 'LSH101_ChutePlug', plant.chutePlug ? '1' : '0', plant.chutePlug ? 'tag-red' : 'tag-slate'],
      [v.addr.output(0), 'CV101_Feed_Run', plant.cv101On ? '1' : '0', plant.cv101On ? 'tag-green' : 'tag-slate'],
      [v.addr.output(1), 'PP201_Pump_Run', plant.pp201On ? '1' : '0', plant.pp201On ? 'tag-green' : 'tag-slate'],
      [v.addr.output(2), 'PP202_Pump_Run', plant.pp202On ? '1' : '0', plant.pp202On ? 'tag-green' : 'tag-slate'],
      [v.addr.analogIn(0), 'LT201_Level_Raw', String(rawCount), plant.wireBreak ? 'tag-red' : 'tag-blue'],
      [v.addr.analogOut(0), 'FV201_Valve_AO', `${plant.valvePct}%`, 'tag-teal'],
    ];
    watchHost.innerHTML = rows.map(([addr, tag, val, cls]) => `
      <tr>
        <td class="mono" style="font-weight:700;color:var(--accent)">${addr}</td>
        <td>${tag}</td>
        <td><span class="tag ${cls} mono">${val}</span></td>
      </tr>
    `).join('');
  }

  // Event log
  const logHost = mountEl.querySelector('#plantEventLog');
  if (logHost) {
    logHost.innerHTML = plant.events.map((ev) => `
      <div class="event-log-row">
        <span class="event-log-time">${ev.time}</span>
        <strong style="color:${ev.tag.includes('TRIP') || ev.tag.includes('FAULT') || ev.tag.includes('HH') ? '#fca5a5' : ev.tag.includes('ACK') || ev.tag.includes('WARN') || ev.tag.includes('LL') ? '#fcd34d' : '#7dd3fc'}">[${ev.tag}]</strong>
        <span>${ev.msg}</span>
      </div>
    `).join('');
  }
}

export function mountPlantSim(container, vendorId) {
  stopPlantSim();
  mountEl = container;
  vendorIdRef = vendorId;
  const v = getVendor(vendorId);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Simulasi Process Plant (HMI Ruang Kontrol CCR)</h1>
        <p>Area <em>Concentrator</em>: konveyor <strong>CV-101</strong> mengumpan bijih ke <strong>Sump Tank TK-201</strong>, dipompa oleh paket <em>Duty/Standby</em> <strong>PP-201 &amp; PP-202</strong> melewati <em>control valve</em> <strong>FV-201</strong> menuju sel flotasi.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <span class="tag tag-teal mono">Totalizer: <strong id="plantTotalizerVal">${plant.totalSlurryM3.toFixed(1)} m³</strong></span>
      </div>
    </div>

    <div class="plant-layout">
      <div class="surface">
        <div class="surface-header">
          <div>
            <div class="surface-title">Layar Operasi P&amp;ID — Mode ${plant.autoMode ? 'AUTO (PI + Interlock)' : 'MANUAL (Operator Hand)'}</div>
            <div class="surface-subtitle">Perpindahan AUTO ↔ MANUAL dilengkapi <em>Bumpless Transfer</em> (tanpa hentakan bukaan valve).</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-sm ${plant.running ? 'btn-success' : 'btn-secondary'}" id="btnPlantRun">
              ${plant.running ? 'System: RUN' : 'System: STOP'}
            </button>
            <button class="btn btn-sm ${plant.autoMode ? 'btn-primary' : 'btn-warning'}" id="btnPlantMode">
              Mode: ${plant.autoMode ? 'AUTO' : 'MANUAL'}
            </button>
            <button class="btn btn-sm btn-secondary" id="btnLeadSwap" title="Tukar pompa utama (Duty/Lead) dan cadangan (Standby)">
              Duty: PP-20${plant.leadPump}
            </button>
          </div>
        </div>

        <div class="plant-canvas-wrap" id="plantSvgHost"></div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <div class="alarm-strip" id="plantAlarmStrip" style="margin-top:0;"></div>
          <button class="btn btn-xs btn-secondary" id="btnAckAlarm">✓ ACK Alarm</button>
        </div>

        ${!plant.autoMode ? `
          <div class="faceplate-box">
            <div class="section-label" style="color:var(--warn-amber);">Faceplate Kendali Manual Operator (Safety Interlock Tetap Aktif!)</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <button class="btn btn-sm ${plant.manCv101 ? 'btn-success' : 'btn-secondary'}" id="btnManCv">CV-101: ${plant.manCv101 ? 'ON' : 'OFF'}</button>
              <button class="btn btn-sm ${plant.manPp201 ? 'btn-success' : 'btn-secondary'}" id="btnManP1">PP-201: ${plant.manPp201 ? 'ON' : 'OFF'}</button>
              <button class="btn btn-sm ${plant.manPp202 ? 'btn-success' : 'btn-secondary'}" id="btnManP2">PP-202: ${plant.manPp202 ? 'ON' : 'OFF'}</button>
            </div>
            <div class="slider-row" style="margin-bottom:0;">
              <div class="slider-label"><span>Bukaan Manual Valve FV-201</span><span class="mono" id="manValveVal">${plant.manValvePct}%</span></div>
              <input type="range" id="manValveSlider" min="0" max="100" value="${plant.manValvePct}" />
            </div>
          </div>
        ` : ''}

        <div style="margin-top:16px;" class="grid-2">
          <div class="slider-row">
            <div class="slider-label"><span>Setpoint Level TK-201 (SP)</span><span class="mono" id="spVal">${plant.setpoint}%</span></div>
            <input type="range" id="plantSpSlider" min="25" max="85" value="${plant.setpoint}" />
          </div>
          <div class="slider-row">
            <div class="slider-label"><span>Umpan Bijih Crusher (Ore Feed)</span><span class="mono" id="feedVal">${plant.feedRate}%</span></div>
            <input type="range" id="plantFeedSlider" min="10" max="95" value="${plant.feedRate}" />
          </div>
        </div>

        <!-- Live Strip-Chart Trend Recorder -->
        <div style="margin-top:4px;">
          <div class="section-label">Perekam Tren Real-Time (Level PV vs Setpoint SP vs Bukaan Valve CV)</div>
          <div id="plantTrendHost"></div>
        </div>

        <!-- Fault Injection -->
        <div style="border-top:1px solid var(--border-subtle);padding-top:14px;margin-top:14px;">
          <div class="section-label">Simulasi Gangguan Lapangan (Fault Injection)</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm ${plant.pump1Fault ? 'btn-danger' : 'btn-secondary'}" id="btnFaultPump">
              ${plant.pump1Fault ? 'Reset Overload PP-201' : 'Trip Overload PP-201'}
            </button>
            <button class="btn btn-sm ${plant.chutePlug ? 'btn-danger' : 'btn-secondary'}" id="btnFaultChute">
              ${plant.chutePlug ? 'Bersihkan Chute Plug' : 'Chute Tersumbat (LSH)'}
            </button>
            <button class="btn btn-sm ${plant.wireBreak ? 'btn-danger' : 'btn-secondary'}" id="btnFaultWire">
              ${plant.wireBreak ? 'Sambung Kabel LT-201' : 'Putus Kabel LT-201 (0mA)'}
            </button>
            <button class="btn btn-sm ${plant.estop ? 'btn-danger' : 'btn-warning'}" id="btnEstop">
              ${plant.estop ? 'Tarik E-Stop (Normal)' : 'Tekan E-Stop!'}
            </button>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="surface" style="margin:0;">
          <div class="surface-header" style="margin-bottom:10px;">
            <div>
              <div class="surface-title">Watch Table I/O (${v.shortName})</div>
              <div class="surface-subtitle">Alamat real-time di dalam memori PLC.</div>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table watch-table">
              <thead>
                <tr>
                  <th>Alamat</th>
                  <th>Tag Lapangan</th>
                  <th>Nilai</th>
                </tr>
              </thead>
              <tbody id="plantWatchBody"></tbody>
            </table>
          </div>
        </div>

        <div class="surface" style="margin:0;">
          <div class="surface-header" style="margin-bottom:8px;">
            <div>
              <div class="surface-title">Log Kejadian SCADA (SOE)</div>
              <div class="surface-subtitle">Rekaman histori alarm &amp; tindakan operator.</div>
            </div>
          </div>
          <div class="event-log-list" id="plantEventLog"></div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btnPlantRun').addEventListener('click', () => {
    plant.running = !plant.running;
    pushEvent('OPER', `Sistem diubah ke status ${plant.running ? 'RUN' : 'STOP'} oleh operator.`);
    mountPlantSim(container, vendorIdRef);
  });

  container.querySelector('#btnPlantMode').addEventListener('click', () => {
    plant.autoMode = !plant.autoMode;
    pushEvent('MODE', `Mode kontrol berpindah ke ${plant.autoMode ? 'AUTO' : 'MANUAL'} (Bumpless CV=${plant.valvePct}%).`);
    mountPlantSim(container, vendorIdRef);
  });

  container.querySelector('#btnLeadSwap').addEventListener('click', () => {
    plant.leadPump = plant.leadPump === 1 ? 2 : 1;
    pushEvent('OPER', `Pompa utama (Duty) diganti ke PP-20${plant.leadPump}.`);
    mountPlantSim(container, vendorIdRef);
  });

  container.querySelector('#btnAckAlarm').addEventListener('click', () => {
    plant.alarmUnacked = false;
    pushEvent('ACK', 'Operator melakukan Acknowledge (ACK) alarm aktif.');
    renderPlantFrame();
  });

  if (!plant.autoMode) {
    container.querySelector('#btnManCv').addEventListener('click', () => {
      plant.manCv101 = !plant.manCv101;
      mountPlantSim(container, vendorIdRef);
    });
    container.querySelector('#btnManP1').addEventListener('click', () => {
      plant.manPp201 = !plant.manPp201;
      mountPlantSim(container, vendorIdRef);
    });
    container.querySelector('#btnManP2').addEventListener('click', () => {
      plant.manPp202 = !plant.manPp202;
      mountPlantSim(container, vendorIdRef);
    });
    container.querySelector('#manValveSlider').addEventListener('input', (e) => {
      plant.manValvePct = Number(e.target.value);
      container.querySelector('#manValveVal').textContent = `${plant.manValvePct}%`;
    });
  }

  container.querySelector('#plantSpSlider').addEventListener('input', (e) => {
    plant.setpoint = Number(e.target.value);
    container.querySelector('#spVal').textContent = `${plant.setpoint}%`;
  });
  container.querySelector('#plantFeedSlider').addEventListener('input', (e) => {
    plant.feedRate = Number(e.target.value);
    container.querySelector('#feedVal').textContent = `${plant.feedRate}%`;
  });

  container.querySelector('#btnFaultPump').addEventListener('click', () => {
    plant.pump1Fault = !plant.pump1Fault;
    pushEvent(plant.pump1Fault ? 'TRIP' : 'RESET', plant.pump1Fault ? 'PP-201 Overload Trip! Standby PP-202 mengambil alih.' : 'Overload PP-201 berhasil di-reset.');
    mountPlantSim(container, vendorIdRef);
  });

  container.querySelector('#btnFaultChute').addEventListener('click', () => {
    plant.chutePlug = !plant.chutePlug;
    pushEvent(plant.chutePlug ? 'TRIP' : 'RESET', plant.chutePlug ? 'Switch LSH-101 mendeteksi Chute Plugged! CV-101 dihentikan.' : 'Chute kembali bersih.');
    mountPlantSim(container, vendorIdRef);
  });

  container.querySelector('#btnFaultWire').addEventListener('click', () => {
    plant.wireBreak = !plant.wireBreak;
    pushEvent(plant.wireBreak ? 'FAULT' : 'RESET', plant.wireBreak ? 'LT-201 Wire Break (< 3.6 mA) — Kualitas PV BAD!' : 'Sinyal 4–20 mA LT-201 kembali normal.');
    mountPlantSim(container, vendorIdRef);
  });

  container.querySelector('#btnEstop').addEventListener('click', () => {
    plant.estop = !plant.estop;
    pushEvent(plant.estop ? 'TRIP' : 'RESET', plant.estop ? 'EMERGENCY STOP DITEKAN! Seluruh peralatan berhenti.' : 'Emergency Stop dilepas kembali normal.');
    mountPlantSim(container, vendorIdRef);
  });

  if (plant.trend.length === 0) tickPlant();
  renderPlantFrame();
  loopId = setInterval(() => {
    tickPlant();
    renderPlantFrame();
  }, 150);
}

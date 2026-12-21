/**
 * Simulasi Mini Process Plant Pertambangan (Konteks PT Amman Mineral)
 * Alur: Hopper/Crusher -> Conveyor CV-101 -> Sump Tank TK-201 -> Pump PP-201/PP-202 -> Discharge
 * Dilengkapi tabel I/O Live multi-vendor dan simulasi gangguan lapangan.
 */

import { getVendor } from './plc-vendors.js';

const plant = {
  autoMode: true,
  running: true,
  estop: false,
  pump1Fault: false,
  wireBreak: false,
  level: 52, // %
  setpoint: 55, // %
  feedRate: 48, // t/h (konseptual)
  cv101On: true,
  pp201On: true,
  pp202On: false,
  valvePct: 50,
};

let loopId = null;
let mountEl = null;
let vendorIdRef = 'mitsubishi';

export function stopPlantSim() {
  if (loopId) {
    clearInterval(loopId);
    loopId = null;
  }
}

function tickPlant() {
  // Interlock evaluation
  if (plant.estop) {
    plant.cv101On = false;
    plant.pp201On = false;
    plant.pp202On = false;
    plant.valvePct = 0;
  } else if (plant.autoMode && plant.running) {
    // High-High stops feed conveyor to avoid overflow
    plant.cv101On = plant.level < 90;

    if (plant.wireBreak) {
      // Sensor 4-20 mA putus -> Fail-safe Auto disable
      plant.pp201On = false;
      plant.pp202On = false;
      plant.cv101On = false;
    } else {
      // Low-Low protects slurry pumps from dry-run
      const allowPump = plant.level > 15;
      plant.pp201On = allowPump && !plant.pump1Fault;
      plant.pp202On = allowPump && plant.pump1Fault; // Auto Duty/Standby

      // Simple proportional valve control
      const err = plant.level - plant.setpoint;
      plant.valvePct = Math.max(0, Math.min(100, Math.round(50 + err * 1.9)));
    }
  } else if (!plant.running) {
    plant.cv101On = false;
    plant.pp201On = false;
    plant.pp202On = false;
  }

  // Mass balance tank dynamics
  const inflow = plant.cv101On ? plant.feedRate * 0.045 : 0;
  const pumpActive = plant.pp201On || plant.pp202On;
  const outflow = pumpActive ? (plant.valvePct / 100) * 3.8 : 0;
  plant.level = Math.max(0, Math.min(100, plant.level + inflow - outflow));
}

function calcAnalogMa() {
  if (plant.wireBreak) return 0.0;
  return 4 + (plant.level / 100) * 16;
}

function renderPlantFrame() {
  if (!mountEl) return;
  const v = getVendor(vendorIdRef);
  const ma = calcAnalogMa();
  const rawCount = plant.wireBreak
    ? 0
    : Math.round(v.rawMin + ((ma - 4) / 16) * (v.rawMax - v.rawMin));

  const almHH = !plant.wireBreak && plant.level >= 90;
  const almH = !plant.wireBreak && plant.level >= 75 && plant.level < 90;
  const almLL = !plant.wireBreak && plant.level <= 15;
  const liquidH = Math.round((plant.level / 100) * 116);
  const liquidY = 232 - liquidH;

  // Update SVG dynamic elements
  const svgHost = mountEl.querySelector('#plantSvgHost');
  if (svgHost) {
    svgHost.innerHTML = `
      <svg class="plant-svg" viewBox="0 0 790 290" xmlns="http://www.w3.org/2000/svg">
        <!-- Crusher / Hopper -->
        <polygon points="35,45 125,45 105,98 55,98" fill="#cbd5e1" stroke="#334155" stroke-width="2" />
        <text x="80" y="34" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">HOPPER / CRUSHER</text>
        <text x="80" y="75" text-anchor="middle" font-size="10" fill="#334155">Ore Feed</text>

        <!-- Ore dropping -->
        ${plant.cv101On ? `<line x1="80" y1="98" x2="80" y2="122" stroke="#78350f" stroke-width="5" stroke-dasharray="4 4" class="belt-running" />` : ''}

        <!-- Conveyor CV-101 -->
        <rect x="65" y="122" width="215" height="22" rx="11" fill="#e2e8f0" stroke="#334155" stroke-width="2" />
        <line x1="80" y1="133" x2="265" y2="133" stroke="${plant.cv101On ? '#16a34a' : '#64748b'}" stroke-width="3" stroke-dasharray="8 6" class="${plant.cv101On ? 'belt-running' : ''}" />
        <circle cx="78" cy="133" r="6" fill="#475569" />
        <circle cx="266" cy="133" r="6" fill="#475569" />
        <text x="172" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="${plant.cv101On ? '#15803d' : '#64748b'}">CV-101 (${plant.cv101On ? 'RUN' : 'STOP'})</text>

        <!-- Chute into tank -->
        <path d="M 278 134 L 312 134 L 312 160" fill="none" stroke="#334155" stroke-width="6" />
        ${plant.cv101On ? `<line x1="312" y1="142" x2="312" y2="178" stroke="#78350f" stroke-width="4" stroke-dasharray="4 4" class="belt-running" />` : ''}

        <!-- Sump Tank TK-201 -->
        <rect x="295" y="114" width="135" height="120" rx="6" fill="#f8fafc" stroke="#334155" stroke-width="2.5" />
        <!-- Liquid inside -->
        <rect x="298" y="${liquidY}" width="129" height="${liquidH}" rx="3" fill="${almHH ? '#ef4444' : almLL ? '#f59e0b' : '#0ea5e9'}" fill-opacity="0.65" />
        <!-- Level marker lines -->
        <line x1="295" y1="126" x2="430" y2="126" stroke="#b91c1c" stroke-width="1" stroke-dasharray="3 3" />
        <text x="438" y="129" font-size="9.5" fill="#b91c1c" font-weight="700">HH 90%</text>
        <line x1="295" y1="216" x2="430" y2="216" stroke="#b45309" stroke-width="1" stroke-dasharray="3 3" />
        <text x="438" y="210" font-size="9.5" fill="#b45309" font-weight="700">LL 15%</text>
        <!-- Setpoint indicator -->
        <line x1="292" y1="${232 - (plant.setpoint / 100) * 116}" x2="433" y2="${232 - (plant.setpoint / 100) * 116}" stroke="#0c5d8d" stroke-width="1.8" />
        <text x="362" y="104" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">SUMP TK-201</text>
        <text x="362" y="182" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="18" font-weight="700" fill="#0f172a">${plant.wireBreak ? 'ERR' : plant.level.toFixed(1) + '%'}</text>
        <text x="362" y="256" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#0c5d8d">${v.addr.analogIn(0)} · ${ma.toFixed(2)} mA</text>

        <!-- Pipe from tank to pumps -->
        <path d="M 430 220 L 495 220" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="8" />
        <path d="M 495 162 L 495 232" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="6" />
        <path d="M 495 165 L 520 165" fill="none" stroke="${plant.pp201On ? '#0284c7' : '#64748b'}" stroke-width="6" />
        <path d="M 495 228 L 520 228" fill="none" stroke="${plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="6" />

        <!-- Pump PP-201 (Duty) -->
        <g>
          <circle cx="545" cy="165" r="22" fill="${plant.pump1Fault ? '#fee2e2' : plant.pp201On ? '#dcfce7' : '#e2e8f0'}" stroke="${plant.pump1Fault ? '#b91c1c' : plant.pp201On ? '#15803d' : '#334155'}" stroke-width="2.5" />
          <g class="${plant.pp201On ? 'pump-spinning' : ''}">
            <line x1="533" y1="165" x2="557" y2="165" stroke="#0f172a" stroke-width="2.5" />
            <line x1="545" y1="153" x2="545" y2="177" stroke="#0f172a" stroke-width="2.5" />
          </g>
          <text x="545" y="137" text-anchor="middle" font-size="10.5" font-weight="700" fill="${plant.pump1Fault ? '#b91c1c' : '#0f172a'}">PP-201 (${plant.pump1Fault ? 'TRIP' : plant.pp201On ? 'RUN' : 'OFF'})</text>
        </g>

        <!-- Pump PP-202 (Standby) -->
        <g>
          <circle cx="545" cy="228" r="22" fill="${plant.pp202On ? '#dcfce7' : '#e2e8f0'}" stroke="${plant.pp202On ? '#15803d' : '#334155'}" stroke-width="2.5" />
          <g class="${plant.pp202On ? 'pump-spinning' : ''}">
            <line x1="533" y1="228" x2="557" y2="228" stroke="#0f172a" stroke-width="2.5" />
            <line x1="545" y1="216" x2="545" y2="240" stroke="#0f172a" stroke-width="2.5" />
          </g>
          <text x="545" y="264" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">PP-202 (${plant.pp202On ? 'STBY RUN' : 'STBY'})</text>
        </g>

        <!-- Discharge Header + Valve FV-201 -->
        <path d="M 567 165 L 605 165 L 605 228 L 567 228" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="6" />
        <path d="M 605 196 L 758 196" fill="none" stroke="${plant.pp201On || plant.pp202On ? '#0284c7' : '#64748b'}" stroke-width="8" />
        <!-- Valve symbol -->
        <polygon points="652,182 672,196 652,210" fill="#fff" stroke="#0c5d8d" stroke-width="2" />
        <polygon points="692,182 672,196 692,210" fill="#fff" stroke="#0c5d8d" stroke-width="2" />
        <text x="672" y="172" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c5d8d">FV-201: ${plant.valvePct}%</text>
        <text x="735" y="182" text-anchor="middle" font-size="9.5" font-weight="700" fill="#475569">TO FLOTATION</text>
      </svg>
    `;
  }

  // Update alarms
  const alarmHost = mountEl.querySelector('#plantAlarmStrip');
  if (alarmHost) {
    const badges = [];
    if (plant.estop) badges.push('<span class="alarm-badge crit">TRIP: E-STOP DITEKAN</span>');
    if (plant.wireBreak) badges.push('<span class="alarm-badge crit">FAULT: LT-201 WIRE BREAK (&lt;3.6 mA)</span>');
    if (plant.pump1Fault) badges.push('<span class="alarm-badge warn">TRIP: PP-201 OVERLOAD (PP-202 STBY AKTIF)</span>');
    if (almHH) badges.push('<span class="alarm-badge crit">ALM HH: LEVEL ≥ 90% (CV-101 STOP)</span>');
    else if (almH) badges.push('<span class="alarm-badge warn">ALM H: LEVEL TINGGI</span>');
    if (almLL) badges.push('<span class="alarm-badge warn">ALM LL: LEVEL ≤ 15% (ANTI DRY-RUN)</span>');
    if (badges.length === 0) badges.push('<span class="alarm-badge ok">PLANT NORMAL · NO ACTIVE ALARM</span>');
    alarmHost.innerHTML = badges.join('');
  }

  // Update Live I/O Watch Table
  const watchHost = mountEl.querySelector('#plantWatchBody');
  if (watchHost) {
    const rows = [
      [v.addr.input(0), 'Plant_Run_Cmd', plant.running ? '1' : '0', plant.running ? 'tag-green' : 'tag-slate'],
      [v.addr.input(2), 'EStop_OK (NC)', !plant.estop ? '1' : '0', !plant.estop ? 'tag-green' : 'tag-red'],
      [v.addr.input(3), 'PP201_Overload', plant.pump1Fault ? '1' : '0', plant.pump1Fault ? 'tag-red' : 'tag-slate'],
      [v.addr.output(0), 'CV101_Run', plant.cv101On ? '1' : '0', plant.cv101On ? 'tag-green' : 'tag-slate'],
      [v.addr.output(1), 'PP201_Duty_Run', plant.pp201On ? '1' : '0', plant.pp201On ? 'tag-green' : 'tag-slate'],
      [v.addr.output(2), 'PP202_Stby_Run', plant.pp202On ? '1' : '0', plant.pp202On ? 'tag-green' : 'tag-slate'],
      [v.addr.analogIn(0), 'TK201_Level_Raw', String(rawCount), plant.wireBreak ? 'tag-red' : 'tag-blue'],
      [v.addr.analogOut(0), 'FV201_Valve_Cmd', `${plant.valvePct}%`, 'tag-blue'],
    ];
    watchHost.innerHTML = rows.map(([addr, tag, val, cls]) => `
      <tr>
        <td class="mono" style="font-weight:700;color:var(--accent)">${addr}</td>
        <td>${tag}</td>
        <td><span class="tag ${cls} mono">${val}</span></td>
      </tr>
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
      <h1>Simulasi Mini Process Plant</h1>
      <p>Gambaran kerja kontrol otomatis di area <em>concentrator</em> tambang: konveyor umpan <strong>CV-101</strong> mengisi <strong>Sump Tank TK-201</strong>, lalu dipompa ke area flotasi oleh pompa <em>duty/standby</em> <strong>PP-201 &amp; PP-202</strong>.</p>
    </div>

    <div class="plant-layout">
      <div class="surface">
        <div class="surface-header">
          <div>
            <div class="surface-title">HMI / P&amp;ID Interaktif</div>
            <div class="surface-subtitle">Mode aktif: <strong>${plant.autoMode ? 'AUTO (Interlock & Kontrol Level)' : 'MANUAL'}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm ${plant.running ? 'btn-success' : 'btn-secondary'}" id="btnPlantRun">
              ${plant.running ? 'Plant: RUN' : 'Plant: STOP'}
            </button>
            <button class="btn btn-sm ${plant.autoMode ? 'btn-primary' : 'btn-secondary'}" id="btnPlantMode">
              Mode: ${plant.autoMode ? 'AUTO' : 'MANUAL'}
            </button>
          </div>
        </div>

        <div class="plant-canvas-wrap" id="plantSvgHost"></div>
        <div class="alarm-strip" id="plantAlarmStrip"></div>

        <div style="margin-top:16px;" class="grid-2">
          <div class="slider-row">
            <div class="slider-label"><span>Setpoint Level (SP)</span><span class="mono" id="spVal">${plant.setpoint}%</span></div>
            <input type="range" id="plantSpSlider" min="25" max="85" value="${plant.setpoint}" />
          </div>
          <div class="slider-row">
            <div class="slider-label"><span>Laju Umpan Bijih (Ore Feed)</span><span class="mono" id="feedVal">${plant.feedRate}%</span></div>
            <input type="range" id="plantFeedSlider" min="15" max="95" value="${plant.feedRate}" />
          </div>
        </div>

        <div style="border-top:1px solid var(--border-subtle);padding-top:14px;margin-top:4px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--ink-muted);margin-bottom:8px;">Simulasi Gangguan Lapangan (Fault Injection)</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm ${plant.pump1Fault ? 'btn-danger' : 'btn-secondary'}" id="btnFaultPump">
              ${plant.pump1Fault ? 'Reset Trip PP-201' : 'Trip Overload PP-201'}
            </button>
            <button class="btn btn-sm ${plant.wireBreak ? 'btn-danger' : 'btn-secondary'}" id="btnFaultWire">
              ${plant.wireBreak ? 'Perbaiki Kabel LT-201' : 'Simulasi Wire Break (0 mA)'}
            </button>
            <button class="btn btn-sm ${plant.estop ? 'btn-danger' : 'btn-warning'}" id="btnEstop">
              ${plant.estop ? 'Release E-Stop' : 'Tekan E-Stop'}
            </button>
          </div>
        </div>
      </div>

      <div class="surface">
        <div class="surface-header">
          <div>
            <div class="surface-title">Tabel I/O Live (${v.shortName})</div>
            <div class="surface-subtitle">Otomatis berubah jika Platform PLC diganti.</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table watch-table">
            <thead>
              <tr>
                <th>Alamat</th>
                <th>Tag</th>
                <th>Nilai</th>
              </tr>
            </thead>
            <tbody id="plantWatchBody"></tbody>
          </table>
        </div>
        <div class="callout" style="margin-top:14px;">
          <strong>Coba eksperimen:</strong><br/>
          1. Klik <em>Trip Overload PP-201</em> → lihat pompa standby <strong>PP-202</strong> otomatis mengambil alih.<br/>
          2. Klik <em>Wire Break</em> → arus jatuh ke 0 mA, PLC memicu fault &amp; menghentikan sistem secara aman.
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btnPlantRun').addEventListener('click', () => {
    plant.running = !plant.running;
    mountPlantSim(container, vendorIdRef);
  });
  container.querySelector('#btnPlantMode').addEventListener('click', () => {
    plant.autoMode = !plant.autoMode;
    mountPlantSim(container, vendorIdRef);
  });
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
    mountPlantSim(container, vendorIdRef);
  });
  container.querySelector('#btnFaultWire').addEventListener('click', () => {
    plant.wireBreak = !plant.wireBreak;
    mountPlantSim(container, vendorIdRef);
  });
  container.querySelector('#btnEstop').addEventListener('click', () => {
    plant.estop = !plant.estop;
    mountPlantSim(container, vendorIdRef);
  });

  renderPlantFrame();
  loopId = setInterval(() => {
    tickPlant();
    renderPlantFrame();
  }, 150);
}

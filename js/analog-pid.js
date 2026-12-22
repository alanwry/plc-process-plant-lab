/**
 * Lab 4-20 mA Analog Scaling, Loop Check 5-Titik, Wiring 2/4-Kabel & Mini PID Tuner
 * Menggunakan rentang raw count sesuai vendor PLC yang dipilih.
 */

import { getVendor } from './plc-vendors.js';

const state = {
  ma: 12.0,
  engMin: 0,
  engMax: 100,
  unit: '%',
  wiringType: '2wire', // '2wire' | '4wire'
  showLoopTable: true,

  // PID params
  kp: 1.8,
  ki: 0.45,
  kd: 0.15,
  sp: 60,
  disturbance: false,
};

function diagnoseNAMUR(ma) {
  if (ma < 3.6) return { label: 'FAULT: Wire Break / Kabel Putus (< 3.6 mA)', cls: 'tag-red' };
  if (ma < 3.8) return { label: 'WARN: Under-range (3.6 – 3.8 mA)', cls: 'tag-amber' };
  if (ma <= 20.5) return { label: 'SEHAT / NORMAL (3.8 – 20.5 mA)', cls: 'tag-green' };
  return { label: 'FAULT: Over-range / Korslet (> 20.5 mA)', cls: 'tag-red' };
}

function renderLoopWiringSVG(v) {
  if (state.wiringType === '2wire') {
    return `
      <svg viewBox="0 0 680 124" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:6px;">
        <text x="340" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#475569">2-WIRE LOOP-POWERED TRANSMITTER (PALING UMUM DI PROCESS PLANT — HANYA 2 KABEL!)</text>
        <rect x="28" y="36" width="128" height="66" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="92" y="64" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400e">PSU Panel</text>
        <text x="92" y="80" text-anchor="middle" font-size="9.5" fill="#78350f">+24 VDC &amp; 0V</text>

        <!-- +24V wire to transmitter + -->
        <line x1="156" y1="50" x2="264" y2="50" stroke="#b91c1c" stroke-width="2.2"/>
        <text x="210" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#b91c1c">+24V (Kabel +)</text>

        <rect x="264" y="36" width="152" height="66" rx="33" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.8"/>
        <text x="340" y="64" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">Transmitter LT-201</text>
        <text x="340" y="80" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">Mengatur ${state.ma.toFixed(1)} mA</text>

        <!-- Signal return from transmitter - to PLC AI+ -->
        <line x1="416" y1="50" x2="520" y2="50" stroke="#15803d" stroke-width="2.4"/>
        <text x="468" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#15803d">Sinyal 4–20 mA ──►</text>

        <rect x="520" y="36" width="132" height="66" rx="6" fill="#0f172a"/>
        <text x="586" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#f8fafc">Kartu AI (${v.shortName})</text>
        <text x="586" y="74" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#38bdf8">${v.addr.analogIn(0)} (Shunt 250Ω)</text>
        <text x="586" y="89" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.8" fill="#4ade80">${(state.ma * 0.25).toFixed(2)} VDC</text>

        <!-- Return to 0V PSU -->
        <path d="M 520 88 L 156 88" fill="none" stroke="#475569" stroke-width="2" stroke-dasharray="5 3"/>
        <text x="340" y="114" text-anchor="middle" font-size="9" fill="#475569">Kembali ke 0V PSU — Hemat kabel karena daya &amp; sinyal mengalir di satu loop seri yang sama!</text>
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 680 124" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-subtle);border-radius:6px;">
      <text x="340" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#475569">4-WIRE SELF-POWERED TRANSMITTER (2 KABEL DAYA + 2 KABEL SINYAL TERPISAH)</text>
      <rect x="34" y="36" width="175" height="68" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
      <text x="121" y="59" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400e">Instrumen 4-Kabel</text>
      <text x="121" y="74" text-anchor="middle" font-size="9" fill="#78350f">Mis. Magflow Meter / Analyzer</text>
      <text x="121" y="89" text-anchor="middle" font-size="8.8" fill="#b45309">Punya Power 220VAC / 24VDC sendiri</text>

      <line x1="209" y1="54" x2="480" y2="54" stroke="#15803d" stroke-width="2.4"/>
      <text x="344" y="47" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">Out (+) 4–20 mA Aktif (${state.ma.toFixed(1)} mA) ──► AI (+)</text>

      <line x1="209" y1="84" x2="480" y2="84" stroke="#475569" stroke-width="2"/>
      <text x="344" y="100" text-anchor="middle" font-size="9" fill="#475569">Out (−) ◄────────────────────────── AI (−)</text>

      <rect x="480" y="36" width="166" height="68" rx="6" fill="#0f172a"/>
      <text x="563" y="60" text-anchor="middle" font-size="10" font-weight="700" fill="#f8fafc">Kartu AI Pasif (${v.shortName})</text>
      <text x="563" y="78" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#38bdf8">${v.addr.analogIn(0)} · ${(state.ma * 0.25).toFixed(2)} V</text>
      <text x="563" y="93" text-anchor="middle" font-size="8.5" fill="#cbd5e1">Jangan diberi +24V ganda!</text>
    </svg>
  `;
}

function simulatePIDCurve() {
  const steps = 125;
  const dt = 0.15;
  let pv = 20;
  let integral = 0;
  let prevErr = state.sp - pv;
  const points = [];

  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const dist = state.disturbance && i > 68 && i < 85 ? -15 : 0;
    const err = state.sp - pv;
    integral = Math.max(-80, Math.min(85, integral + err * dt));
    const deriv = (err - prevErr) / dt;
    prevErr = err;

    let cv = state.kp * err + state.ki * integral + state.kd * deriv;
    cv = Math.max(0, Math.min(100, cv));

    const dpv = (cv - pv * 0.85 + dist) * 0.16;
    pv = Math.max(0, Math.min(115, pv + dpv * dt * 2.2));
    points.push({ t, pv, cv });
  }
  return points;
}

function renderPIDChart(points) {
  const W = 680;
  const H = 228;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxY = 110;
  const maxT = points[points.length - 1].t;

  const xOf = (t) => padL + (t / maxT) * plotW;
  const yOf = (y) => padT + plotH - (y / maxY) * plotH;

  const pvPoly = points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.pv).toFixed(1)}`).join(' ');
  const cvPoly = points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.cv).toFixed(1)}`).join(' ');
  const spY = yOf(state.sp).toFixed(1);

  const gridLines = [0, 25, 50, 75, 100].map((v) => `
    <line x1="${padL}" y1="${yOf(v)}" x2="${W - padR}" y2="${yOf(v)}" stroke="#e2e8f0" stroke-width="1" />
    <text x="${padL - 8}" y="${yOf(v) + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">${v}%</text>
  `).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
      ${gridLines}
      <line x1="${padL}" y1="${spY}" x2="${W - padR}" y2="${spY}" stroke="#b45309" stroke-width="1.8" stroke-dasharray="6 4" />
      <text x="${W - padR - 4}" y="${Number(spY) - 6}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#b45309">SP = ${state.sp}%</text>
      <polyline fill="none" stroke="#16a34a" stroke-width="1.8" stroke-dasharray="4 3" stroke-opacity="0.75" points="${cvPoly}" />
      <polyline fill="none" stroke="#0b5c8e" stroke-width="2.7" stroke-linejoin="round" points="${pvPoly}" />
      <text x="${padL + 8}" y="${H - 7}" font-size="10" font-weight="700" fill="#0b5c8e">▬ PV Aktual (%)</text>
      <text x="${padL + 115}" y="${H - 7}" font-size="10" font-weight="700" fill="#15803d">╌ Output Valve/VFD CV (%)</text>
      <text x="${W / 2 + 60}" y="${H - 7}" text-anchor="middle" font-size="10" fill="#64748b">Waktu Respon (0 – ${maxT.toFixed(0)} dtk)</text>
    </svg>
  `;
}

export function mountAnalogPid(container, vendorId) {
  const v = getVendor(vendorId);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Lab 4–20 mA Scaling, Loop Check &amp; PID Tuner</h1>
        <p>Alat bantu hitung &amp; simulasi lapangan untuk <strong>${v.name}</strong> (${v.rawLabel}): konversi bolak-balik sinyal analog, skema kabel transmitter, dan eksperimen kurva PID.</p>
      </div>
      <span class="tag tag-blue">${v.addr.analogIn(0)} / ${v.addr.analogOut(0)}</span>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">1. Kalkulator Sinyal 4–20 mA, Shunt 250 Ω &amp; Tabel Kalibrasi 5-Titik</div>
          <div class="surface-subtitle">${v.analogNote}</div>
        </div>
        <span class="tag" id="namurBadge"></span>
      </div>

      <div class="slider-row">
        <div class="slider-label">
          <span>Arus Loop Sensor Lapangan (Multimeter mA)</span>
          <span class="mono" id="maDisplay">${state.ma.toFixed(2)} mA</span>
        </div>
        <input type="range" id="maSlider" min="0" max="22.5" step="0.05" value="${state.ma}" />
      </div>

      <div class="grid-3">
        <div>
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Batas Bawah (Eng Min @ 4mA)</label>
          <input type="number" class="num-input" id="engMinInput" value="${state.engMin}" />
        </div>
        <div>
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Batas Atas (Eng Max @ 20mA)</label>
          <input type="number" class="num-input" id="engMaxInput" value="${state.engMax}" />
        </div>
        <div>
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Satuan Teknik (EU)</label>
          <input type="text" class="num-input" id="unitInput" value="${state.unit}" />
        </div>
      </div>

      <div class="metric-row-4">
        <div class="metric-card">
          <div class="m-label">Persentase Span</div>
          <div class="m-value" id="pctOut">50.0%</div>
        </div>
        <div class="metric-card">
          <div class="m-label">Raw PLC (${v.addr.analogIn(0)})</div>
          <div class="m-value" id="rawOut">0</div>
        </div>
        <div class="metric-card">
          <div class="m-label">Nilai Teknik (HMI)</div>
          <div class="m-value" id="engOut">50.0 %</div>
        </div>
        <div class="metric-card">
          <div class="m-label">Tegangan @ 250 Ω</div>
          <div class="m-value" id="voltOut">3.00 V</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-xs btn-secondary" data-preset-ma="0">Putus (0 mA)</button>
          <button class="btn btn-xs btn-secondary" data-preset-ma="4">0% (4 mA)</button>
          <button class="btn btn-xs btn-secondary" data-preset-ma="8">25% (8 mA)</button>
          <button class="btn btn-xs btn-secondary" data-preset-ma="12">50% (12 mA)</button>
          <button class="btn btn-xs btn-secondary" data-preset-ma="16">75% (16 mA)</button>
          <button class="btn btn-xs btn-secondary" data-preset-ma="20">100% (20 mA)</button>
          <button class="btn btn-xs btn-secondary" data-preset-ma="21.5">Short (21.5 mA)</button>
        </div>
        <div class="seg-group">
          <button class="seg-btn ${state.wiringType === '2wire' ? 'active' : ''}" data-wire="2wire">Wiring 2-Kabel</button>
          <button class="seg-btn ${state.wiringType === '4wire' ? 'active' : ''}" data-wire="4wire">Wiring 4-Kabel</button>
        </div>
      </div>

      <div id="wiringSvgHost"></div>

      <!-- 5-Point Loop Check Reference Table -->
      <div style="margin-top:14px;">
        <div class="section-label">Tabel Patokan Loop Check Lapangan (5-Titik Kalibrasi Standar)</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Titik Uji</th>
                <th>Arus Ideal</th>
                <th>Tegangan 250 Ω</th>
                <th>Angka Raw ${v.shortName}</th>
                <th>Bacaan HMI</th>
              </tr>
            </thead>
            <tbody id="loopCheckBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">2. Mini PID Tuner Lab (Kontrol Level Sump Tank)</div>
          <div class="surface-subtitle">Amati respon aktual <strong>PV</strong> sekaligus kerja keras bukaan valve <strong>CV</strong> saat parameter diubah.</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-xs btn-secondary" data-pid-preset="ideal">PI Ideal Sump</button>
          <button class="btn btn-xs btn-secondary" data-pid-preset="ponly">P Saja (Offset)</button>
          <button class="btn btn-xs btn-secondary" data-pid-preset="slow">Halus Lambat</button>
          <button class="btn btn-xs btn-secondary" data-pid-preset="osc">Terlalu Agresif</button>
          <button class="btn btn-xs ${state.disturbance ? 'btn-warning' : 'btn-secondary'}" id="btnPidDisturb">
            ${state.disturbance ? '✓ Gangguan Aktif' : '+ Uji Gangguan Beban'}
          </button>
        </div>
      </div>

      <div id="pidChartHost"></div>

      <div class="grid-2" style="margin-top:16px;">
        <div class="slider-row">
          <div class="slider-label"><span>Kp — Proportional (Kekuatan Reaksi)</span><span class="mono" id="kpVal">${state.kp.toFixed(2)}</span></div>
          <input type="range" id="kpSlider" min="0.2" max="6" step="0.1" value="${state.kp}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Ki — Integral (Penghilang Selisih Akhir)</span><span class="mono" id="kiVal">${state.ki.toFixed(2)}</span></div>
          <input type="range" id="kiSlider" min="0" max="2.5" step="0.05" value="${state.ki}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Kd — Derivative (Peredam Laju Perubahan)</span><span class="mono" id="kdVal">${state.kd.toFixed(2)}</span></div>
          <input type="range" id="kdSlider" min="0" max="2.0" step="0.05" value="${state.kd}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Setpoint Target (SP)</span><span class="mono" id="pidSpVal">${state.sp}%</span></div>
          <input type="range" id="pidSpSlider" min="25" max="90" step="1" value="${state.sp}" />
        </div>
      </div>

      <div class="metric-row-4" id="pidMetrics"></div>
    </div>
  `;

  function updateAnalog() {
    const pct = ((state.ma - 4) / 16) * 100;
    const raw = Math.round(v.rawMin + ((state.ma - 4) / 16) * (v.rawMax - v.rawMin));
    const eng = state.engMin + (pct / 100) * (state.engMax - state.engMin);
    const volt = state.ma * 0.25;
    const diag = diagnoseNAMUR(state.ma);

    container.querySelector('#maDisplay').textContent = `${state.ma.toFixed(2)} mA`;
    container.querySelector('#pctOut').textContent = `${pct.toFixed(1)}%`;
    container.querySelector('#rawOut').textContent = `${raw}`;
    container.querySelector('#engOut').textContent = `${eng.toFixed(2)} ${state.unit}`;
    container.querySelector('#voltOut').textContent = `${volt.toFixed(2)} V`;

    const badge = container.querySelector('#namurBadge');
    badge.className = `tag ${diag.cls}`;
    badge.textContent = diag.label;

    container.querySelector('#wiringSvgHost').innerHTML = renderLoopWiringSVG(v);

    const checkPts = [0, 25, 50, 75, 100];
    container.querySelector('#loopCheckBody').innerHTML = checkPts.map((p) => {
      const m = 4 + (p / 100) * 16;
      const r = Math.round(v.rawMin + (p / 100) * (v.rawMax - v.rawMin));
      const e = state.engMin + (p / 100) * (state.engMax - state.engMin);
      return `
        <tr>
          <td><strong>${p}%</strong></td>
          <td class="mono">${m.toFixed(2)} mA</td>
          <td class="mono">${(m * 0.25).toFixed(2)} VDC</td>
          <td class="mono" style="color:var(--accent);font-weight:700;">${r}</td>
          <td class="mono">${e.toFixed(2)} ${state.unit}</td>
        </tr>
      `;
    }).join('');
  }

  function updatePid() {
    const pts = simulatePIDCurve();
    container.querySelector('#pidChartHost').innerHTML = renderPIDChart(pts);
    const maxPv = Math.max(...pts.map((p) => p.pv));
    const overshoot = Math.max(0, maxPv - state.sp);
    const steadyErr = Math.abs(state.sp - pts[pts.length - 1].pv);
    const risePt = pts.find((p) => p.pv >= state.sp * 0.9);
    const riseTime = risePt ? `${risePt.t.toFixed(1)} dtk` : 'Belum sampai';

    container.querySelector('#pidMetrics').innerHTML = `
      <div class="metric-card">
        <div class="m-label">Waktu Naik (90% SP)</div>
        <div class="m-value">${riseTime}</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Overshoot Maks</div>
        <div class="m-value" style="color:${overshoot > 10 ? 'var(--fault-red)' : 'var(--ink-primary)'}">${overshoot.toFixed(1)}%</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Selisih Akhir (Offset)</div>
        <div class="m-value" style="color:${steadyErr > 3 ? 'var(--warn-amber)' : 'var(--live-green)'}">${steadyErr.toFixed(1)}%</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Diagnosis Tuning</div>
        <div class="m-value" style="font-size:13.5px;">${overshoot > 14 ? 'Agresif / Berayun' : steadyErr > 4 ? 'Kurang Integral (Ki)' : 'Stabil &amp; Siap Operasi'}</div>
      </div>
    `;
  }

  container.querySelector('#maSlider').addEventListener('input', (e) => {
    state.ma = Number(e.target.value);
    updateAnalog();
  });
  container.querySelector('#engMinInput').addEventListener('input', (e) => {
    state.engMin = Number(e.target.value) || 0;
    updateAnalog();
  });
  container.querySelector('#engMaxInput').addEventListener('input', (e) => {
    state.engMax = Number(e.target.value) || 100;
    updateAnalog();
  });
  container.querySelector('#unitInput').addEventListener('input', (e) => {
    state.unit = e.target.value;
    updateAnalog();
  });
  container.querySelectorAll('[data-preset-ma]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ma = Number(btn.dataset.presetMa);
      container.querySelector('#maSlider').value = state.ma;
      updateAnalog();
    });
  });

  container.querySelectorAll('[data-wire]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.wiringType = btn.dataset.wire;
      mountAnalogPid(container, vendorId);
    });
  });

  const pidPresets = {
    ideal: { kp: 1.8, ki: 0.45, kd: 0.0 },
    ponly: { kp: 1.5, ki: 0.0, kd: 0.0 },
    slow: { kp: 0.85, ki: 0.25, kd: 0.1 },
    osc: { kp: 5.2, ki: 1.85, kd: 0.0 },
  };
  container.querySelectorAll('[data-pid-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = pidPresets[btn.dataset.pidPreset];
      if (!p) return;
      state.kp = p.kp;
      state.ki = p.ki;
      state.kd = p.kd;
      mountAnalogPid(container, vendorId);
    });
  });

  ['kp', 'ki', 'kd'].forEach((k) => {
    container.querySelector(`#${k}Slider`).addEventListener('input', (e) => {
      state[k] = Number(e.target.value);
      container.querySelector(`#${k}Val`).textContent = state[k].toFixed(2);
      updatePid();
    });
  });
  container.querySelector('#pidSpSlider').addEventListener('input', (e) => {
    state.sp = Number(e.target.value);
    container.querySelector('#pidSpVal').textContent = `${state.sp}%`;
    updatePid();
  });
  container.querySelector('#btnPidDisturb').addEventListener('click', () => {
    state.disturbance = !state.disturbance;
    mountAnalogPid(container, vendorId);
  });

  updateAnalog();
  updatePid();
}

/**
 * Lab 4-20 mA Analog Scaling & Mini PID Tuner
 * Menggunakan rentang raw count sesuai vendor PLC yang dipilih.
 */

import { getVendor } from './plc-vendors.js';

const state = {
  ma: 12.0,
  engMin: 0,
  engMax: 100,
  unit: '%',
  // PID params
  kp: 1.8,
  ki: 0.45,
  kd: 0.25,
  sp: 60,
  disturbance: false,
};

function diagnoseNAMUR(ma) {
  if (ma < 3.6) return { label: 'FAULT: Wire Break / Under-range (< 3.6 mA)', cls: 'tag-red' };
  if (ma < 3.8) return { label: 'WARN: Di bawah normal (3.6 – 3.8 mA)', cls: 'tag-amber' };
  if (ma <= 20.5) return { label: 'NORMAL (3.8 – 20.5 mA)', cls: 'tag-green' };
  return { label: 'FAULT: Over-range / Short (> 20.5 mA)', cls: 'tag-red' };
}

function simulatePIDCurve() {
  const steps = 120;
  const dt = 0.15;
  let pv = 20;
  let integral = 0;
  let prevErr = state.sp - pv;
  const points = [];

  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const dist = state.disturbance && i > 65 && i < 82 ? -14 : 0;
    const err = state.sp - pv;
    integral = Math.max(-80, Math.min(80, integral + err * dt));
    const deriv = (err - prevErr) / dt;
    prevErr = err;

    let output = state.kp * err + state.ki * integral + state.kd * deriv;
    output = Math.max(0, Math.min(100, output));

    // First-order process model with inertia
    const dpv = (output - pv * 0.85 + dist) * 0.16;
    pv = Math.max(0, Math.min(115, pv + dpv * dt * 2.2));
    points.push({ t, pv });
  }
  return points;
}

function renderPIDChart(points) {
  const W = 680;
  const H = 220;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxY = 110;
  const maxT = points[points.length - 1].t;

  const xOf = (t) => padL + (t / maxT) * plotW;
  const yOf = (y) => padT + plotH - (y / maxY) * plotH;

  const poly = points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.pv).toFixed(1)}`).join(' ');
  const spY = yOf(state.sp).toFixed(1);

  const gridLines = [0, 25, 50, 75, 100].map((v) => `
    <line x1="${padL}" y1="${yOf(v)}" x2="${W - padR}" y2="${yOf(v)}" stroke="#e2e8f0" stroke-width="1" />
    <text x="${padL - 8}" y="${yOf(v) + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">${v}%</text>
  `).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
      ${gridLines}
      <line x1="${padL}" y1="${spY}" x2="${W - padR}" y2="${spY}" stroke="#b45309" stroke-width="1.8" stroke-dasharray="6 4" />
      <text x="${W - padR - 4}" y="${Number(spY) - 6}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#b45309">SP = ${state.sp}%</text>
      <polyline fill="none" stroke="#0c5d8d" stroke-width="2.6" stroke-linejoin="round" points="${poly}" />
      <text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="#64748b">Waktu (detik)</text>
    </svg>
  `;
}

export function mountAnalogPid(container, vendorId) {
  const v = getVendor(vendorId);

  container.innerHTML = `
    <div class="page-header">
      <h1>Lab 4–20 mA Scaling &amp; PID Tuner</h1>
      <p>Latih konversi sinyal analog untuk <strong>${v.name}</strong> (${v.rawLabel}) dan pahami pengaruh <code>Kp</code>, <code>Ki</code>, dan <code>Kd</code> terhadap kestabilan level tangki.</p>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">1. Kalkulator Scaling 4–20 mA &amp; Diagnostik Sinyal</div>
          <div class="surface-subtitle">${v.analogNote}</div>
        </div>
        <span class="tag" id="namurBadge"></span>
      </div>

      <div class="slider-row">
        <div class="slider-label">
          <span>Arus Sensor Lapangan (mA)</span>
          <span class="mono" id="maDisplay">${state.ma.toFixed(2)} mA</span>
        </div>
        <input type="range" id="maSlider" min="0" max="23" step="0.1" value="${state.ma}" />
      </div>

      <div class="grid-3">
        <div>
          <label style="font-size:12px;font-weight:600;color:var(--ink-secondary)">Eng Min</label>
          <input type="number" class="num-input" id="engMinInput" value="${state.engMin}" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;color:var(--ink-secondary)">Eng Max</label>
          <input type="number" class="num-input" id="engMaxInput" value="${state.engMax}" />
        </div>
        <div>
          <label style="font-size:12px;font-weight:600;color:var(--ink-secondary)">Satuan</label>
          <input type="text" class="num-input" id="unitInput" value="${state.unit}" />
        </div>
      </div>

      <div class="metric-row">
        <div class="metric-card">
          <div class="m-label">Persentase Sinyal</div>
          <div class="m-value" id="pctOut">50.0%</div>
        </div>
        <div class="metric-card">
          <div class="m-label">Raw PLC (${v.addr.analogIn(0)})</div>
          <div class="m-value" id="rawOut">0</div>
        </div>
        <div class="metric-card">
          <div class="m-label">Engineering Value</div>
          <div class="m-value" id="engOut">50.0 %</div>
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-sm btn-secondary" data-preset-ma="0">Simulasi Putus (0 mA)</button>
        <button class="btn btn-sm btn-secondary" data-preset-ma="4">4 mA (0%)</button>
        <button class="btn btn-sm btn-secondary" data-preset-ma="12">12 mA (50%)</button>
        <button class="btn btn-sm btn-secondary" data-preset-ma="20">20 mA (100%)</button>
        <button class="btn btn-sm btn-secondary" data-preset-ma="21.5">Over-range (21.5 mA)</button>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">2. Mini PID Tuner Lab (Level Sump Tank)</div>
          <div class="surface-subtitle">Geser parameter di bawah untuk mengamati <em>overshoot</em>, <em>oscillation</em>, dan <em>steady-state error</em>.</div>
        </div>
        <button class="btn btn-sm ${state.disturbance ? 'btn-warning' : 'btn-secondary'}" id="btnPidDisturb">
          ${state.disturbance ? 'Matikan Gangguan' : '+ Beri Gangguan Beban'}
        </button>
      </div>

      <div id="pidChartHost"></div>

      <div class="grid-2" style="margin-top:16px;">
        <div class="slider-row">
          <div class="slider-label"><span>Kp (Proportional)</span><span class="mono" id="kpVal">${state.kp.toFixed(2)}</span></div>
          <input type="range" id="kpSlider" min="0.2" max="6" step="0.1" value="${state.kp}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Ki (Integral)</span><span class="mono" id="kiVal">${state.ki.toFixed(2)}</span></div>
          <input type="range" id="kiSlider" min="0" max="2.5" step="0.05" value="${state.ki}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Kd (Derivative)</span><span class="mono" id="kdVal">${state.kd.toFixed(2)}</span></div>
          <input type="range" id="kdSlider" min="0" max="2.0" step="0.05" value="${state.kd}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Setpoint (SP)</span><span class="mono" id="pidSpVal">${state.sp}%</span></div>
          <input type="range" id="pidSpSlider" min="25" max="90" step="1" value="${state.sp}" />
        </div>
      </div>

      <div class="metric-row" id="pidMetrics"></div>
    </div>
  `;

  function updateAnalog() {
    const pct = ((state.ma - 4) / 16) * 100;
    const raw = Math.round(v.rawMin + ((state.ma - 4) / 16) * (v.rawMax - v.rawMin));
    const eng = state.engMin + (pct / 100) * (state.engMax - state.engMin);
    const diag = diagnoseNAMUR(state.ma);

    container.querySelector('#maDisplay').textContent = `${state.ma.toFixed(2)} mA`;
    container.querySelector('#pctOut').textContent = `${pct.toFixed(1)}%`;
    container.querySelector('#rawOut').textContent = `${raw}`;
    container.querySelector('#engOut').textContent = `${eng.toFixed(2)} ${state.unit}`;
    const badge = container.querySelector('#namurBadge');
    badge.className = `tag ${diag.cls}`;
    badge.textContent = diag.label;
  }

  function updatePid() {
    const pts = simulatePIDCurve();
    container.querySelector('#pidChartHost').innerHTML = renderPIDChart(pts);
    const maxPv = Math.max(...pts.map((p) => p.pv));
    const overshoot = Math.max(0, maxPv - state.sp);
    const steadyErr = Math.abs(state.sp - pts[pts.length - 1].pv);

    container.querySelector('#pidMetrics').innerHTML = `
      <div class="metric-card">
        <div class="m-label">Overshoot Maks</div>
        <div class="m-value" style="color:${overshoot > 10 ? 'var(--fault-red)' : 'var(--ink-primary)'}">${overshoot.toFixed(1)}%</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Error Akhir</div>
        <div class="m-value" style="color:${steadyErr > 3 ? 'var(--warn-amber)' : 'var(--live-green)'}">${steadyErr.toFixed(1)}%</div>
      </div>
      <div class="metric-card">
        <div class="m-label">Kualitas Tuning</div>
        <div class="m-value" style="font-size:14px;">${overshoot > 15 ? 'Terlalu Agresif' : steadyErr > 5 ? 'Tambah Ki' : 'Stabil &amp; Baik'}</div>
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
  container.querySelector('#btnPidDisturb').addEventListener('click', (e) => {
    state.disturbance = !state.disturbance;
    e.currentTarget.className = `btn btn-sm ${state.disturbance ? 'btn-warning' : 'btn-secondary'}`;
    e.currentTarget.textContent = state.disturbance ? 'Matikan Gangguan' : '+ Beri Gangguan Beban';
    updatePid();
  });

  updateAnalog();
  updatePid();
}

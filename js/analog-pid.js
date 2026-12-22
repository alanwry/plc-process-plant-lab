/**
 * Lab 4-20 mA Analog Scaling, Loop Check 5-Titik, Wiring 2/4-Kabel & PID Testing Suite
 * Dilengkapi 5 Model Proses Plant, 6 Jenis Uji PID (Step, Load Disturbance, Double Step,
 * Sensor Noise, Dead-Time, Valve Saturation) dan 4 Tantangan Tuning Dinilai Otomatis.
 */

import { getVendor } from './plc-vendors.js';

const PROCESS_MODELS = {
  sump: {
    id: 'sump',
    name: 'Sump Tank Level',
    desc: 'Proses kapasitas sedang (tangki penampung slurry). Umumnya cukup PI (Kd = 0).',
    gain: 1.0,
    tau: 3.4,
    delaySteps: 1,
    rec: { kp: 1.9, ki: 0.55, kd: 0.0 },
  },
  flow: {
    id: 'flow',
    name: 'Slurry Flow Valve',
    desc: 'Proses cepat & responsif, namun rawan noise aliran. Butuh Kp kecil–sedang & Ki dominan.',
    gain: 1.15,
    tau: 1.3,
    delaySteps: 0,
    rec: { kp: 0.9, ki: 0.95, kd: 0.0 },
  },
  ph: {
    id: 'ph',
    name: 'Reagent / pH Tank (Delay)',
    desc: 'Proses lambat dengan dead-time pipa bahan kimia. Kp/Ki terlalu besar langsung berayun!',
    gain: 0.95,
    tau: 4.5,
    delaySteps: 10,
    rec: { kp: 0.9, ki: 0.18, kd: 0.2 },
  },
  feeder: {
    id: 'feeder',
    name: 'Crusher Belt Feeder (VFD)',
    desc: 'Pengatur tonase batuan (TPH) memakai VFD dengan delay transportasi belt conveyor.',
    gain: 1.05,
    tau: 2.6,
    delaySteps: 6,
    rec: { kp: 1.15, ki: 0.28, kd: 0.15 },
  },
  temp: {
    id: 'temp',
    name: 'Suhu Heat Exchanger',
    desc: 'Inersia termal lambat. Penambahan sedikit Kd membantu meredam overshoot.',
    gain: 0.9,
    tau: 5.8,
    delaySteps: 4,
    rec: { kp: 2.4, ki: 0.35, kd: 0.6 },
  },
};

const PID_TESTS = [
  { id: 'step', label: '1. Step Response', desc: 'Lonjakan Setpoint dari awal 20% ke SP target. Menguji kecepatan naik & overshoot.' },
  { id: 'disturb', label: '2. Load Disturbance', desc: 'Gangguan beban mendadak (-22% aliran masuk) di tengah operasi (t = 12 dtk). Menguji seberapa cepat PID pulih.' },
  { id: 'double', label: '3. Double Step (Naik–Turun)', desc: 'Setpoint naik ke SP, lalu turun -25% di t = 14 dtk. Menguji simetri kontrol & kestabilan turun.' },
  { id: 'noise', label: '4. Sensor Noise (4–20 mA)', desc: 'Sinyal transmitter berderau ±2.5%. Coba naikkan Kd dan lihat bagaimana valve (CV) bergetar liar!' },
  { id: 'deadtime', label: '5. Extra Dead-Time (+2.2 dtk)', desc: 'Menambahkan keterlambatan transportasi pipa/belt. Menguji batas stabilitas gain PID.' },
  { id: 'saturation', label: '6. Valve Mentok (Anti-Windup)', desc: 'Output valve sempat tertahan di maks 72% (beban berat). Menguji lonjakan akibat integral windup.' },
];

const PID_CHALLENGES = [
  {
    id: 'ch1',
    title: 'Misi 1: Tuning Sump Tank Stabil',
    model: 'sump',
    test: 'step',
    sp: 65,
    goal: 'Atur Kp, Ki, Kd agar Waktu Naik ≤ 9 dtk, Overshoot ≤ 6%, dan Offset Akhir ≤ 1.5%.',
    check: (m) => ({
      pass: m.riseSec !== null && m.riseSec <= 9 && m.overshoot <= 6 && m.steadyErr <= 1.5,
      hint: m.steadyErr > 1.5
        ? 'Offset akhir masih tinggi — naikkan Ki sedikit agar PV menyentuh SP.'
        : m.overshoot > 6
          ? 'Overshoot terlalu tinggi (>6%) — turunkan Kp atau Ki.'
          : 'Respon masih terlalu lambat (>9 dtk) — naikkan Kp sedikit.',
    }),
  },
  {
    id: 'ch2',
    title: 'Misi 2: Tahan Gangguan Beban Mendadak',
    model: 'sump',
    test: 'disturb',
    sp: 60,
    goal: 'Saat gangguan beban terjadi di t = 12 dtk, jaga agar Offset Akhir ≤ 2.0%, Overshoot ≤ 8%, dan IAE ≤ 260.',
    check: (m) => ({
      pass: m.steadyErr <= 2.0 && m.overshoot <= 8 && m.iae <= 260,
      hint: m.iae > 260
        ? 'Pemulihan dari gangguan terlalu lambat (IAE tinggi) — naikkan Kp dan Ki secara seimbang.'
        : m.overshoot > 8
          ? 'Overshoot lewat 8% — kurangi agresivitas Kp/Ki.'
          : 'Offset akhir masih > 2% — tambah Ki.',
    }),
  },
  {
    id: 'ch3',
    title: 'Misi 3: Sinyal Flow Ber-Noise (Hati-Hati Kd!)',
    model: 'flow',
    test: 'noise',
    sp: 70,
    goal: 'Jaga agar Valve/CV TIDAK bergetar liar (CV Chatter ≤ 5.5%), sambil mempertahankan Offset Akhir ≤ 3.5%.',
    check: (m) => ({
      pass: m.cvChatter <= 5.5 && m.steadyErr <= 3.5,
      hint: m.cvChatter > 5.5
        ? 'Valve (garis hijau CV) bergetar terlalu parah! Nol-kan Kd (Kd = 0) dan turunkan Kp.'
        : 'Offset akhir masih > 3.5% — naikkan Ki perlahan.',
    }),
  },
  {
    id: 'ch4',
    title: 'Misi 4: Proses Delay Pipa Reagent (Dead-Time)',
    model: 'ph',
    test: 'step',
    sp: 60,
    goal: 'Kendalikan tangki reagent yang punya delay pipa: Overshoot ≤ 8%, Offset Akhir ≤ 2.0%, dan tidak berosilasi.',
    check: (m) => ({
      pass: m.overshoot <= 8 && m.steadyErr <= 2.0 && m.cvChatter <= 6.0,
      hint: m.overshoot > 8 || m.cvChatter > 6.0
        ? 'Proses ber-delay mudah berosilasi! Turunkan Kp dan Ki secara signifikan (coba Kp ~0.8–1.1, Ki ~0.15–0.25).'
        : 'Offset akhir masih tinggi — tambah Ki pelan-pelan.',
    }),
  },
];

const state = {
  ma: 12.0,
  engMin: 0,
  engMax: 100,
  unit: '%',
  wiringType: '2wire',

  // PID params & test settings
  processId: 'sump',
  testId: 'step',
  activeChallenge: null,
  challengeResult: null,
  kp: 1.8,
  ki: 0.45,
  kd: 0.0,
  sp: 60,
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

        <line x1="156" y1="50" x2="264" y2="50" stroke="#b91c1c" stroke-width="2.2"/>
        <text x="210" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#b91c1c">+24V (Kabel +)</text>

        <rect x="264" y="36" width="152" height="66" rx="33" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.8"/>
        <text x="340" y="64" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">Transmitter LT-201</text>
        <text x="340" y="80" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">Mengatur ${state.ma.toFixed(1)} mA</text>

        <line x1="416" y1="50" x2="520" y2="50" stroke="#15803d" stroke-width="2.4"/>
        <text x="468" y="43" text-anchor="middle" font-size="9" font-weight="700" fill="#15803d">Sinyal 4–20 mA ──►</text>

        <rect x="520" y="36" width="132" height="66" rx="6" fill="#0f172a"/>
        <text x="586" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#f8fafc">Kartu AI (${v.shortName})</text>
        <text x="586" y="74" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#38bdf8">${v.addr.analogIn(0)} (Shunt 250Ω)</text>
        <text x="586" y="89" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.8" fill="#4ade80">${(state.ma * 0.25).toFixed(2)} VDC</text>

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

// Deterministic pseudo-noise so chart doesn't jitter randomly on every keystroke
function detNoise(i) {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

function simulatePIDCurve() {
  const model = PROCESS_MODELS[state.processId] || PROCESS_MODELS.sump;
  const steps = 160;
  const dt = 0.18; // total ~28.8s
  let pv = 20;
  let integral = 0;
  let prevMeas = pv;

  const extraDelay = state.testId === 'deadtime' ? 12 : 0;
  const delayLen = Math.max(0, model.delaySteps + extraDelay);
  const cvBuf = Array(delayLen + 1).fill(18);
  const points = [];

  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const spNow = (state.testId === 'double' && t >= 14.0) ? Math.max(20, state.sp - 25) : state.sp;
    const dist = (state.testId === 'disturb' && t >= 12.0 && t <= 17.0) ? -22 : 0;
    const noise = state.testId === 'noise' ? detNoise(i) * 2.5 : 0;

    const pvMeas = Math.max(0, Math.min(115, pv + noise));
    const err = spNow - pvMeas;

    // Derivative on measurement (industrial standard to avoid derivative kick)
    const dMeas = (pvMeas - prevMeas) / dt;
    prevMeas = pvMeas;

    const cvMax = (state.testId === 'saturation' && t < 8.5) ? 72 : 100;

    // Provisional output & conditional anti-windup
    const pTerm = state.kp * err;
    const dTerm = -state.kd * dMeas;
    const candIntegral = Math.max(-120, Math.min(140, integral + err * dt));
    let cv = pTerm + state.ki * candIntegral + dTerm;
    if ((cv >= cvMax && err > 0) || (cv <= 0 && err < 0)) {
      // freeze integral during saturation
      cv = Math.max(0, Math.min(cvMax, pTerm + state.ki * integral + dTerm));
    } else {
      integral = candIntegral;
      cv = Math.max(0, Math.min(cvMax, cv));
    }

    cvBuf.push(cv);
    const delayedCv = cvBuf.shift();

    const dpv = ((model.gain * delayedCv - pv * 0.85 + dist) / model.tau) * dt;
    pv = Math.max(0, Math.min(115, pv + dpv));

    points.push({ t, pv, pvMeas, cv, sp: spNow });
  }
  return points;
}

function analyzePIDMetrics(points) {
  const firstSp = points[0].sp;
  const endSp = points[points.length - 1].sp;
  const isDouble = state.testId === 'double';
  const evalPts = isDouble ? points.filter((p) => p.t < 14.0) : points;
  const maxPv = Math.max(...evalPts.map((p) => p.pv));
  const overshoot = Math.max(0, maxPv - firstSp);
  const steadyErr = Math.abs(endSp - points[points.length - 1].pv);

  const target90 = 20 + (firstSp - 20) * 0.9;
  const risePt = evalPts.find((p) => p.pv >= target90);
  const riseSec = risePt ? risePt.t : null;

  // Settling time (last time outside +-2.5% band)
  let settleSec = null;
  for (let i = evalPts.length - 1; i >= 0; i--) {
    if (Math.abs(evalPts[i].pv - firstSp) > 2.5) {
      settleSec = i < evalPts.length - 1 ? evalPts[i + 1].t : null;
      break;
    }
  }
  if (settleSec === null && Math.abs(evalPts[evalPts.length - 1].pv - firstSp) <= 2.5) {
    settleSec = 0;
  }

  // IAE (Integral Absolute Error) & CV Chatter (average |dCV| per step)
  const dt = points[1].t - points[0].t;
  let iae = 0;
  let cvTravel = 0;
  for (let i = 1; i < points.length; i++) {
    iae += Math.abs(points[i].sp - points[i].pv) * dt;
    cvTravel += Math.abs(points[i].cv - points[i - 1].cv);
  }
  const cvChatter = cvTravel / (points.length - 1);

  return { riseSec, overshoot, settleSec, steadyErr, iae, cvChatter };
}

function renderPIDChart(points) {
  const W = 680;
  const H = 240;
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

  const spPoly = points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.sp).toFixed(1)}`).join(' ');
  const pvPoly = points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.pvMeas).toFixed(1)}`).join(' ');
  const cvPoly = points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.cv).toFixed(1)}`).join(' ');

  const gridLines = [0, 25, 50, 75, 100].map((v) => `
    <line x1="${padL}" y1="${yOf(v)}" x2="${W - padR}" y2="${yOf(v)}" stroke="#e2e8f0" stroke-width="1" />
    <text x="${padL - 8}" y="${yOf(v) + 4}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">${v}%</text>
  `).join('');

  let eventMarker = '';
  if (state.testId === 'disturb') {
    const x1 = xOf(12.0).toFixed(1);
    const x2 = xOf(17.0).toFixed(1);
    eventMarker = `<rect x="${x1}" y="${padT}" width="${(x2 - x1).toFixed(1)}" height="${plotH}" fill="#ef4444" fill-opacity="0.09" />
      <text x="${((Number(x1) + Number(x2)) / 2).toFixed(1)}" y="${padT + 13}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b91c1c">Gangguan Beban</text>`;
  } else if (state.testId === 'saturation') {
    const x2 = xOf(8.5).toFixed(1);
    eventMarker = `<rect x="${padL}" y="${padT}" width="${(x2 - padL).toFixed(1)}" height="${plotH}" fill="#f59e0b" fill-opacity="0.08" />
      <line x1="${padL}" y1="${yOf(72).toFixed(1)}" x2="${x2}" y2="${yOf(72).toFixed(1)}" stroke="#d97706" stroke-width="1.4" stroke-dasharray="3 3" />
      <text x="${padL + 6}" y="${yOf(72) - 4}" font-size="9" font-weight="700" fill="#b45309">Batas Valve 72%</text>`;
  }

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
      ${gridLines}
      ${eventMarker}
      <polyline fill="none" stroke="#b45309" stroke-width="1.8" stroke-dasharray="6 4" points="${spPoly}" />
      <polyline fill="none" stroke="#16a34a" stroke-width="1.7" stroke-dasharray="4 3" stroke-opacity="0.8" points="${cvPoly}" />
      <polyline fill="none" stroke="#0b5c8e" stroke-width="2.6" stroke-linejoin="round" points="${pvPoly}" />
      <text x="${padL + 8}" y="${H - 7}" font-size="10" font-weight="700" fill="#0b5c8e">▬ PV Aktual (%)</text>
      <text x="${padL + 115}" y="${H - 7}" font-size="10" font-weight="700" fill="#b45309">╌ Setpoint SP</text>
      <text x="${padL + 210}" y="${H - 7}" font-size="10" font-weight="700" fill="#15803d">╌ Output Valve/VFD CV (%)</text>
      <text x="${W - padR}" y="${H - 7}" text-anchor="end" font-size="10" fill="#64748b">0 – ${maxT.toFixed(0)} dtk</text>
    </svg>
  `;
}

export function mountAnalogPid(container, vendorId) {
  const v = getVendor(vendorId);
  const model = PROCESS_MODELS[state.processId] || PROCESS_MODELS.sump;
  const activeTest = PID_TESTS.find((t) => t.id === state.testId) || PID_TESTS[0];
  const activeChallengeObj = PID_CHALLENGES.find((c) => c.id === state.activeChallenge) || null;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Lab 4–20 mA Scaling, Loop Check &amp; PID Testing Suite</h1>
        <p>Alat bantu lapangan untuk <strong>${v.name}</strong> (${v.rawLabel}): konversi sinyal analog, skema wiring 2/4-kabel, serta laboratorium uji respon &amp; tantangan tuning PID lengkap.</p>
      </div>
      <span class="tag tag-blue">${v.addr.analogIn(0)} / ${v.addr.analogOut(0)}</span>
    </div>

    <!-- Section 1: 4-20 mA Scaling -->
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
        <div class="metric-card"><div class="m-label">Persentase Span</div><div class="m-value" id="pctOut">50.0%</div></div>
        <div class="metric-card"><div class="m-label">Raw PLC (${v.addr.analogIn(0)})</div><div class="m-value" id="rawOut">0</div></div>
        <div class="metric-card"><div class="m-label">Nilai Teknik (HMI)</div><div class="m-value" id="engOut">50.0 %</div></div>
        <div class="metric-card"><div class="m-label">Tegangan @ 250 Ω</div><div class="m-value" id="voltOut">3.00 V</div></div>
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

      <div style="margin-top:14px;">
        <div class="section-label">Tabel Patokan Loop Check Lapangan (5-Titik Kalibrasi Standar)</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Titik Uji</th><th>Arus Ideal</th><th>Tegangan 250 Ω</th><th>Angka Raw ${v.shortName}</th><th>Bacaan HMI</th></tr>
            </thead>
            <tbody id="loopCheckBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Section 2: Comprehensive PID Testing Suite -->
    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">2. Laboratorium Uji PID Lengkap (5 Proses Plant × 6 Jenis Tes)</div>
          <div class="surface-subtitle">Pilih karakteristik proses di plant dan jenis pengujian untuk melatih insting tuning <code>Kp</code>, <code>Ki</code>, dan <code>Kd</code>.</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-xs btn-primary" id="btnAutoTune" title="Terapkan rekomendasi tuning awal untuk model proses aktif">✨ Auto-Tune Rekomendasi</button>
          <button class="btn btn-xs btn-secondary" data-pid-preset="ponly">P Saja (Offset)</button>
          <button class="btn btn-xs btn-secondary" data-pid-preset="osc">Terlalu Agresif</button>
          <button class="btn btn-xs btn-secondary" data-pid-preset="highkd">Uji Kd Berlebih</button>
        </div>
      </div>

      <!-- Process Model Picker -->
      <div style="margin-bottom:10px;">
        <div class="section-label" style="margin-bottom:6px;">A. Pilih Model Proses Plant</div>
        <div class="pill-tabs">
          ${Object.values(PROCESS_MODELS).map((pm) => `<button class="pill-tab ${pm.id === state.processId ? 'active' : ''}" data-proc="${pm.id}">${pm.name}</button>`).join('')}
        </div>
        <div style="font-size:12.5px;color:var(--ink-muted);margin-top:6px;"><strong>Karakteristik:</strong> ${model.desc}</div>
      </div>

      <!-- Test Scenario Picker -->
      <div style="margin-bottom:12px;">
        <div class="section-label" style="margin-bottom:6px;">B. Pilih Skenario Pengujian (Test Suite)</div>
        <div class="pill-tabs">
          ${PID_TESTS.map((t) => `<button class="pill-tab ${t.id === state.testId ? 'active' : ''}" data-pid-test="${t.id}">${t.label}</button>`).join('')}
        </div>
        <div class="callout" style="margin:8px 0 0;font-size:12.5px;"><strong>Skenario Aktif:</strong> ${activeTest.desc}</div>
      </div>

      <div id="pidChartHost"></div>

      <div class="grid-2" style="margin-top:16px;">
        <div class="slider-row">
          <div class="slider-label"><span>Kp — Proportional (Kekuatan Reaksi)</span><span class="mono" id="kpVal">${state.kp.toFixed(2)}</span></div>
          <input type="range" id="kpSlider" min="0.1" max="6" step="0.05" value="${state.kp}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Ki — Integral (Penghilang Selisih Akhir)</span><span class="mono" id="kiVal">${state.ki.toFixed(2)}</span></div>
          <input type="range" id="kiSlider" min="0" max="2.5" step="0.05" value="${state.ki}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Kd — Derivative (Peredam / Hati-hati Noise)</span><span class="mono" id="kdVal">${state.kd.toFixed(2)}</span></div>
          <input type="range" id="kdSlider" min="0" max="2.0" step="0.05" value="${state.kd}" />
        </div>
        <div class="slider-row">
          <div class="slider-label"><span>Setpoint Target (SP)</span><span class="mono" id="pidSpVal">${state.sp}%</span></div>
          <input type="range" id="pidSpSlider" min="30" max="90" step="1" value="${state.sp}" />
        </div>
      </div>

      <div class="metric-row-4" id="pidMetrics"></div>
      <div class="metric-row-4" id="pidMetrics2" style="margin-top:10px;"></div>
    </div>

    <!-- Section 3: Auto-Graded PID Tuning Challenges -->
    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">3. Tantangan Uji Tuning PID (Dinilai Otomatis)</div>
          <div class="surface-subtitle">Pilih misi di bawah, ubah slider <code>Kp / Ki / Kd</code> di atas hingga kurva memenuhi spesifikasi, lalu klik <strong>Evaluasi</strong>.</div>
        </div>
      </div>

      <div class="pill-tabs" style="margin-bottom:12px;">
        ${PID_CHALLENGES.map((c) => `<button class="pill-tab ${state.activeChallenge === c.id ? 'active' : ''}" data-pid-ch="${c.id}">${c.title}</button>`).join('')}
      </div>

      ${activeChallengeObj ? `
        <div class="mission-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong>${activeChallengeObj.title}</strong>
              <p style="margin:4px 0 0;font-size:13px;">Target: ${activeChallengeObj.goal}</p>
            </div>
            <button class="btn btn-sm btn-success" id="btnEvalPidCh">✓ Evaluasi Hasil Tuning</button>
          </div>
          <div id="pidChFeedback" style="margin-top:10px;">
            ${state.challengeResult ? `<div class="quiz-feedback ${state.challengeResult.pass ? 'ok' : 'err'}">${state.challengeResult.msg}</div>` : ''}
          </div>
        </div>
      ` : `<p style="font-size:13px;color:var(--ink-muted);margin:0;">Klik salah satu misi di atas untuk memulai ujian tuning PID terpandu.</p>`}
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

  let lastMetrics = null;

  function updatePid() {
    const pts = simulatePIDCurve();
    container.querySelector('#pidChartHost').innerHTML = renderPIDChart(pts);
    const m = analyzePIDMetrics(pts);
    lastMetrics = m;

    const riseText = m.riseSec !== null ? `${m.riseSec.toFixed(1)} dtk` : 'Belum sampai';
    const settleText = m.settleSec !== null ? `${m.settleSec.toFixed(1)} dtk` : 'Belum stabil';

    let diagText = 'Stabil & Siap Operasi';
    if (m.cvChatter > 8) diagText = 'Valve Bergetar! Kurangi Kd/Kp';
    else if (m.overshoot > 14) diagText = 'Agresif / Berayun';
    else if (m.steadyErr > 4) diagText = 'Kurang Integral (Ki)';

    container.querySelector('#pidMetrics').innerHTML = `
      <div class="metric-card"><div class="m-label">Waktu Naik (90% SP)</div><div class="m-value">${riseText}</div></div>
      <div class="metric-card"><div class="m-label">Overshoot Maks</div><div class="m-value" style="color:${m.overshoot > 10 ? 'var(--fault-red)' : 'var(--ink-primary)'}">${m.overshoot.toFixed(1)}%</div></div>
      <div class="metric-card"><div class="m-label">Selisih Akhir (Offset)</div><div class="m-value" style="color:${m.steadyErr > 3 ? 'var(--warn-amber)' : 'var(--live-green)'}">${m.steadyErr.toFixed(1)}%</div></div>
      <div class="metric-card"><div class="m-label">Diagnosis Tuning</div><div class="m-value" style="font-size:13px;">${diagText}</div></div>
    `;

    container.querySelector('#pidMetrics2').innerHTML = `
      <div class="metric-card"><div class="m-label">Settling Time (±2.5%)</div><div class="m-value">${settleText}</div></div>
      <div class="metric-card"><div class="m-label">Skor Error Total (IAE)</div><div class="m-value">${m.iae.toFixed(0)}</div></div>
      <div class="metric-card"><div class="m-label">Getaran Valve (CV Chatter)</div><div class="m-value" style="color:${m.cvChatter > 6 ? 'var(--fault-red)' : 'var(--live-green)'}">${m.cvChatter.toFixed(1)}%/step</div></div>
      <div class="metric-card"><div class="m-label">Aktif: Proses / Tes</div><div class="m-value" style="font-size:12px;">${model.name}</div></div>
    `;
  }

  container.querySelector('#maSlider').addEventListener('input', (e) => { state.ma = Number(e.target.value); updateAnalog(); });
  container.querySelector('#engMinInput').addEventListener('input', (e) => { state.engMin = Number(e.target.value) || 0; updateAnalog(); });
  container.querySelector('#engMaxInput').addEventListener('input', (e) => { state.engMax = Number(e.target.value) || 100; updateAnalog(); });
  container.querySelector('#unitInput').addEventListener('input', (e) => { state.unit = e.target.value; updateAnalog(); });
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

  container.querySelectorAll('[data-proc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.processId = btn.dataset.proc;
      state.challengeResult = null;
      mountAnalogPid(container, vendorId);
    });
  });

  container.querySelectorAll('[data-pid-test]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.testId = btn.dataset.pidTest;
      state.challengeResult = null;
      mountAnalogPid(container, vendorId);
    });
  });

  container.querySelector('#btnAutoTune').addEventListener('click', () => {
    const rec = model.rec;
    state.kp = rec.kp;
    state.ki = rec.ki;
    state.kd = rec.kd;
    mountAnalogPid(container, vendorId);
  });

  const pidPresets = {
    ponly: { kp: 1.5, ki: 0.0, kd: 0.0 },
    osc: { kp: 5.0, ki: 1.8, kd: 0.0 },
    highkd: { kp: 1.6, ki: 0.4, kd: 1.75 },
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

  container.querySelectorAll('[data-pid-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = PID_CHALLENGES.find((c) => c.id === btn.dataset.pidCh);
      if (!ch) return;
      state.activeChallenge = ch.id;
      state.processId = ch.model;
      state.testId = ch.test;
      state.sp = ch.sp;
      // Start from untuned defaults so user actually tunes it
      state.kp = 0.6;
      state.ki = 0.0;
      state.kd = ch.id === 'ch3' ? 1.2 : 0.0;
      state.challengeResult = null;
      mountAnalogPid(container, vendorId);
    });
  });

  const evalBtn = container.querySelector('#btnEvalPidCh');
  if (evalBtn && activeChallengeObj) {
    evalBtn.addEventListener('click', () => {
      const res = activeChallengeObj.check(lastMetrics);
      state.challengeResult = {
        pass: res.pass,
        msg: res.pass
          ? `<strong>LULUS!</strong> Tuning Anda (Kp=${state.kp.toFixed(2)}, Ki=${state.ki.toFixed(2)}, Kd=${state.kd.toFixed(2)}) memenuhi semua kriteria misi ini.`
          : `<strong>Belum Lulus:</strong> ${res.hint}`,
      };
      container.querySelector('#pidChFeedback').innerHTML = `<div class="quiz-feedback ${state.challengeResult.pass ? 'ok' : 'err'}">${state.challengeResult.msg}</div>`;
    });
  }

  updateAnalog();
  updatePid();
}

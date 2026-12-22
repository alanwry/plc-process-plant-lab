/**
 * Ujian Kesiapan Kerja PLC Engineer & Buku Saku (Pocket Cheat Sheet) Lapangan
 * Evaluasi komprehensif pemula -> menengah per topik, lengkap dengan rekomendasi modul & pembahasan.
 */

import { getVendor } from './plc-vendors.js';

const EXAM_QUESTIONS = [
  {
    id: 'q1',
    topic: 'Wiring & Fail-Safe',
    modId: 'm2',
    q: 'Tombol STOP fisik di pintu panel menggunakan kontak NC (Normally Closed, terminal 11–12). Kontak apa yang HARUS dipakai di program Ladder agar sistem bersifat fail-safe?',
    opts: [
      'Kontak NC ─┤/├─ di ladder supaya sama dengan fisiknya',
      'Kontak NO ─┤ ├─ (XIC) di ladder, karena saat normal kabel NC mengalirkan listrik (bit = 1), dan bila ditekan/putus kabel bit menjadi 0 sehingga motor berhenti',
      'Koil SET agar tombol tidak perlu ditekan',
    ],
    ans: 1,
    exp: 'Prinsip emas wiring ↔ ladder: tombol NC fisik menghasilkan bit 1 saat sehat. Di ladder dipakai kontak NO (XIC) agar bit 1 = mengalirkan logika. Jika kabel putus, bit langsung jadi 0 dan mesin berhenti aman.',
  },
  {
    id: 'q2',
    topic: 'Wiring & Fail-Safe',
    modId: 'f2',
    q: 'Anda memasang Proximity Sensor 3-kabel jenis PNP (+24V output saat mendeteksi logam). Terminal Common (COM / S/S / 1M) kartu input DC PLC harus dihubungkan ke mana?',
    opts: [
      'Ke 0 VDC (negatif PSU) agar arus dari sensor (+24V) bisa mengalir melewati input PLC menuju 0V',
      'Ke +24 VDC (positif PSU)',
      'Tidak perlu disambung ke mana-mana (dibiarkan melayang)',
    ],
    ans: 0,
    exp: 'Sensor PNP mengeluarkan +24V di kabel hitam. Agar arus bisa mengalir membentuk rangkaian tertutup di optocoupler input PLC, terminal Common (COM) wajib terhubung ke 0V.',
  },
  {
    id: 'q3',
    topic: 'Dasar Ladder & Timer',
    modId: 'm3',
    q: 'Sebuah blower pendingin panel harus langsung menyala saat tombol ditekan, dan TETAP menyala selama 30 detik setelah tombol dilepas sebelum akhirnya mati. Timer jenis apa yang paling tepat?',
    opts: [
      'TON (Timer On-Delay)',
      'TOF (Timer Off-Delay)',
      'CTU (Counter Up)',
    ],
    ans: 1,
    exp: 'TOF (Off-Delay) langsung menyalakan output saat input ON, lalu menahan output tetap menyala selama Preset Time (30 detik) setelah input kembali OFF.',
  },
  {
    id: 'q4',
    topic: 'Dasar Ladder & Timer',
    modId: 'm3',
    q: 'Apa perbedaan utama antara Timer Pulse (TP) dengan Timer On-Delay (TON)?',
    opts: [
      'TP hanya menghitung turun, sedangkan TON menghitung naik',
      'TP langsung menghasilkan output ON tepat selama waktu Preset saat sisi naik input walau input cepat dilepas; sedangkan TON baru ON setelah input ditahan terus-menerus selama waktu Preset',
      'Tidak ada perbedaan, keduanya identik',
    ],
    ans: 1,
    exp: 'TP (Pulse) cocok untuk sinyal durasi tetap (mis. semprotan pelumas 3 detik walau tombol hanya disentuh 0.2 detik). TON menunda nyala sampai input stabil selama PT.',
  },
  {
    id: 'q5',
    topic: 'Counter & VFD',
    modId: 'm3b',
    q: 'Pada aplikasi perhitungan jumlah truk/batuan masuk dan keluar area hopper (naik +1 saat masuk, turun −1 saat keluar), instruksi apa yang digunakan?',
    opts: [
      'Kombinasi CTU (Count Up) dan CTD (Count Down) pada counter yang sama',
      'Dua buah Timer TON seri',
      'Hanya kontak NC saja',
    ],
    ans: 0,
    exp: 'CTU menaikkan nilai hitungan (CV) pada setiap pulsa masuk, dan CTD menurunkan nilai CV pada setiap pulsa keluar.',
  },
  {
    id: 'q6',
    topic: 'Permissive & Interlock',
    modId: 'm4b',
    q: 'Pompa slurry memiliki syarat "Level Sump ≥ 40%" agar boleh di-start, tetapi setelah jalan level tangki tentu akan turun di bawah 40% saat dipompa. Syarat "Level ≥ 40%" ini harus diprogram sebagai...',
    opts: [
      'Safety Trip yang terkunci (Latch)',
      'Start Permissive (diletakkan seri dengan tombol Start di cabang atas, bukan di jalur utama setelah Seal-In)',
      'Emergency Stop Hardwired',
    ],
    ans: 1,
    exp: 'Permissive hanya dicek saat START. Setelah Seal-In mengunci, hilangnya Permissive tidak mematikan pompa. Level Low-Low (mis. <15% agar pompa tidak kering) barulah menjadi Process Interlock.',
  },
  {
    id: 'q7',
    topic: 'Auto Sequence',
    modId: 'm6b',
    q: 'Pada jalur Crusher → Conveyor Hulu (CV-101) → Conveyor Hilir (CV-102), bagaimana urutan START dan NORMAL STOP yang benar di process plant?',
    opts: [
      'Start: Feeder → CV-101 → CV-102; Stop: bersamaan semua',
      'Start: Sirine → CV-102 (Hilir) → CV-101 (Hulu) → Feeder; Normal Stop: Feeder mati dulu → tunggu Purge Timer (belt kosong) → CV-101 → CV-102',
      'Start bersamaan semua agar cepat produksi',
    ],
    ans: 1,
    exp: 'Start selalu dari Hilir ke Hulu agar jalur pembuangan siap menerima bijih. Normal Stop selalu dari Hulu ke Hilir dengan Purge Timer agar belt kosong sebelum berhenti dan tidak macet saat start ulang.',
  },
  {
    id: 'q8',
    topic: 'Analog 4–20 mA',
    modId: 'm7',
    q: 'Anda mengukur loop 4–20 mA transmitter level tangki (range 0–100%) menggunakan multimeter pada resistor shunt 250 Ω dan terbaca 3.00 VDC. Berapa arus loop dan persentase levelnya?',
    opts: [
      '8 mA (25%)',
      '12 mA (50%)',
      '20 mA (100%)',
    ],
    ans: 1,
    exp: 'Hukum Ohm: I = V / R = 3.00 V / 250 Ω = 0.012 A = 12 mA. Pada rentang 4–20 mA, 12 mA tepat berada di tengah (50%).',
  },
  {
    id: 'q9',
    topic: 'Analog 4–20 mA',
    modId: 'm7',
    q: 'Menurut standar NAMUR NE43, jika sinyal analog 4–20 mA tiba-tiba terbaca 0.2 mA di kartu AI PLC, apa diagnosis yang paling tepat?',
    opts: [
      'Level tangki benar-benar kosong 0% secara normal',
      'Wire Break / Kabel putus atau transmitter kehilangan power (< 3.6 mA)',
      'Sinyal mengalami over-range / korslet',
    ],
    ans: 1,
    exp: 'Inilah alasan industri memakai 4 mA (bukan 0 mA) untuk 0%: arus di bawah 3.6 mA langsung dibedakan sebagai gangguan kabel putus/power mati (NAMUR NE43).',
  },
  {
    id: 'q10',
    topic: 'Kontrol PID',
    modId: 'm7b',
    q: 'Pada kontrol aliran slurry (Flow Control Valve) yang sinyal sensor 4–20 mA-nya memiliki sedikit noise (bergetar), mengapa nilai Kd (Derivative) sebaiknya diset 0 (cukup PI)?',
    opts: [
      'Karena PLC tidak punya parameter Kd',
      'Karena Derivative memperkuat perubahan cepat (noise), sehingga bukaan valve (CV) akan bergetar liar dan cepat merusak aktuator/positioner valve',
      'Karena Kd membuat offset akhir membesar',
    ],
    ans: 1,
    exp: 'Derivative menghitung laju perubahan error (dE/dt). Noise kecil berfrekuensi tinggi memiliki kemiringan tajam yang membuat output Kd melonjak-lonjak dan merusak valve mekanis.',
  },
  {
    id: 'q11',
    topic: 'Komunikasi Industri',
    modId: 'm8',
    q: 'Saat commissioning jaringan PROFIBUS DP (kabel ungu RS-485) dengan 5 perangkat berantai (daisy-chain), bagaimana posisi saklar Terminator yang benar pada konektor DB9?',
    opts: [
      'Semua 5 konektor diset ON',
      'Hanya konektor paling awal (Master) dan paling akhir (Slave #5) diset ON; semua perangkat di tengah diset OFF',
      'Semua konektor diset OFF',
    ],
    ans: 1,
    exp: 'Terminator RS-485/PROFIBUS wajib ON hanya di kedua ujung fisik kabel bus. Jika konektor di tengah tergeser ke ON, jalur keluar (OUT) terputus sehingga semua slave di belakangnya langsung Bus Fault.',
  },
  {
    id: 'q12',
    topic: 'Komunikasi Industri',
    modId: 'm8',
    q: 'Anda ingin menghubungkan laptop ke PLC (IP 192.168.10.10, Subnet 255.255.255.0) lewat kabel LAN langsung, tapi gagal ping. IP laptop saat ini 192.168.20.50 / 255.255.255.0. Apa solusinya?',
    opts: [
      'Ganti kabel LAN dengan kabel RS-485',
      'Ubah IP laptop agar satu subnet dengan PLC (mis. 192.168.10.50 dengan mask 255.255.255.0) dan tidak duplikat',
      'Restart PLC berkali-kali',
    ],
    ans: 1,
    exp: 'Dengan mask /24 (255.255.255.0), 3 angka pertama harus sama (192.168.10.x). Laptop di 192.168.20.50 berada di subnet berbeda sehingga tidak bisa langsung ping tanpa router.',
  },
];

const state = {
  tab: 'exam', // 'exam' | 'cheatsheet'
  answers: {},
  submitted: false,
};

export function mountExamCheatSheet(container, vendorId, onOpenModule) {
  const v = getVendor(vendorId);
  const answeredCount = Object.keys(state.answers).length;

  let score = 0;
  const topicStats = {};
  if (state.submitted) {
    EXAM_QUESTIONS.forEach((q) => {
      if (!topicStats[q.topic]) topicStats[q.topic] = { ok: 0, total: 0, modId: q.modId };
      topicStats[q.topic].total += 1;
      if (state.answers[q.id] === q.ans) {
        score += 1;
        topicStats[q.topic].ok += 1;
      }
    });
  }
  const pct = Math.round((score / EXAM_QUESTIONS.length) * 100);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Ujian Kesiapan Kerja &amp; Buku Saku Lapangan</h1>
        <p>Uji pemahaman menyeluruh Anda dari dasar hingga menengah, atau buka <strong>Pocket Cheat Sheet</strong> cepat sebagai pegangan saat bertugas di panel &amp; ruang kontrol (${v.name}).</p>
      </div>
      <span class="tag tag-blue">Vendor: ${v.shortName}</span>
    </div>

    <div class="surface">
      <div class="pill-tabs" style="margin-bottom:16px;">
        <button class="pill-tab ${state.tab === 'exam' ? 'active' : ''}" data-ec-tab="exam">1. Ujian Kesiapan PLC Engineer (12 Soal)</button>
        <button class="pill-tab ${state.tab === 'cheatsheet' ? 'active' : ''}" data-ec-tab="cheatsheet">2. Buku Saku Lapangan (Cheat Sheet)</button>
      </div>

      ${state.tab === 'exam' ? `
        ${state.submitted ? `
          <div class="callout ${pct >= 80 ? 'callout-green' : 'callout-warn'}" style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
              <div>
                <h3 style="margin:0 0 4px;">Hasil Evaluasi: ${score}/${EXAM_QUESTIONS.length} Benar (${pct}%)</h3>
                <p style="margin:0;font-size:13px;">
                  ${pct >= 85
                    ? 'Luar biasa! Pemahaman dasar hingga menengah Anda sangat matang dan siap praktik lapangan di process plant.'
                    : pct >= 65
                      ? 'Cukup baik! Tinjau kembali topik yang masih kuning/merah di bawah agar pemahaman Anda makin solid.'
                      : 'Masih perlu penguatan fondasi. Klik topik di bawah untuk langsung membuka modul terkait.'}
                </p>
              </div>
              <button class="btn btn-sm btn-secondary" id="btnResetExam">Ulangi Ujian</button>
            </div>
            <div class="grid-3" style="margin-top:12px;">
              ${Object.entries(topicStats).map(([topic, st]) => {
                const okAll = st.ok === st.total;
                return `
                  <div class="metric-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div>
                      <div class="m-label">${topic}</div>
                      <div class="m-value" style="font-size:14px;color:${okAll ? 'var(--live-green)' : 'var(--warn-amber)'};">${st.ok}/${st.total} Benar</div>
                    </div>
                    ${!okAll ? `<button class="btn btn-xs btn-secondary" data-jump-mod="${st.modId}">Pelajari</button>` : '<span class="tag tag-green">OK</span>'}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <span style="font-size:13px;color:var(--ink-muted);">Terjawab: <strong>${answeredCount}/${EXAM_QUESTIONS.length}</strong> soal · Jawab semua lalu klik <strong>Kumpulkan &amp; Nilai</strong>.</span>
            <button class="btn btn-sm btn-primary" id="btnSubmitExam" ${answeredCount < EXAM_QUESTIONS.length ? 'disabled' : ''}>Kumpulkan &amp; Nilai (${answeredCount}/${EXAM_QUESTIONS.length})</button>
          </div>
        `}

        <div style="display:grid;gap:14px;">
          ${EXAM_QUESTIONS.map((item, idx) => {
            const picked = state.answers[item.id];
            return `
              <div class="surface" style="margin:0;padding:14px 16px;background:#fafcfe;">
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">
                  <span class="tag tag-slate">${idx + 1}. ${item.topic}</span>
                  ${state.submitted ? `<span class="tag ${picked === item.ans ? 'tag-green' : 'tag-red'}">${picked === item.ans ? '✓ Benar' : '✕ Perlu Review'}</span>` : ''}
                </div>
                <p style="font-weight:600;margin:0 0 10px;">${item.q}</p>
                <div style="display:grid;gap:6px;">
                  ${item.opts.map((opt, oi) => {
                    const isPicked = picked === oi;
                    let cls = 'btn-secondary';
                    if (state.submitted) {
                      if (oi === item.ans) cls = 'btn-success';
                      else if (isPicked && oi !== item.ans) cls = 'btn-danger';
                    } else if (isPicked) {
                      cls = 'btn-primary';
                    }
                    return `<button class="btn btn-sm ${cls}" style="text-align:left;justify-content:flex-start;white-space:normal;height:auto;padding:8px 12px;" data-pick-q="${item.id}" data-pick-o="${oi}" ${state.submitted ? 'disabled' : ''}>${String.fromCharCode(65 + oi)}. ${opt}</button>`;
                  }).join('')}
                </div>
                ${state.submitted ? `<div class="callout" style="margin:10px 0 0;font-size:12.5px;"><strong>Pembahasan:</strong> ${item.exp}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        ${!state.submitted ? `
          <div style="margin-top:16px;text-align:right;">
            <button class="btn btn-primary" id="btnSubmitExamBottom" ${answeredCount < EXAM_QUESTIONS.length ? 'disabled' : ''}>Kumpulkan &amp; Nilai Ujian (${answeredCount}/${EXAM_QUESTIONS.length})</button>
          </div>
        ` : ''}
      ` : `
        <!-- Pocket Cheat Sheet -->
        <div class="grid-2" style="align-items:start;">
          <div class="surface" style="margin:0;">
            <div class="surface-title" style="font-size:15.5px;">1. Checklist 5 Menit: Motor Tidak Mau Start!</div>
            <ol style="padding-left:18px;font-size:13px;line-height:1.75;margin:8px 0 0;">
              <li><strong>Cek Mode &amp; Power:</strong> Apakah Breaker MCC ON (tidak di-LOTO)? Apakah Selector di panel lokal pada posisi <code>REMOTE</code>?</li>
              <li><strong>Cek LED Input PLC:</strong> Lihat lampu LED <code>E-Stop</code>, <code>PB Stop</code>, dan <code>Overload</code>. Semua kontak NC fail-safe harus <strong>MENYALA (1)</strong> saat sehat!</li>
              <li><strong>Cek Permissive vs Interlock:</strong> Lihat di HMI syarat mana yang merah (Level Sump, Seal Water, Conveyor Hilir Running?).</li>
              <li><strong>Cek Output &amp; Feedback:</strong> Saat Start ditekan, apakah LED Output <code>${v.addr.output(0)}</code> menyala? Jika menyala tapi motor diam → cek koil kontaktor A1–A2 / VFD Fault.</li>
              <li><strong>Cek Watchdog:</strong> Jika muncul alarm <em>Fail-to-Start</em>, berarti output PLC sudah ON tapi kontak bantu feedback kontaktor tidak kembali ke PLC.</li>
            </ol>
          </div>

          <div class="surface" style="margin:0;">
            <div class="surface-title" style="font-size:15.5px;">2. Rumus &amp; Patokan Cepat 4–20 mA (${v.shortName})</div>
            <div class="table-wrap" style="margin-top:8px;">
              <table class="data-table">
                <thead><tr><th>Span</th><th>Arus</th><th>@ 250 Ω</th><th>Raw ${v.shortName}</th></tr></thead>
                <tbody>
                  <tr><td>Putus</td><td class="mono">&lt;3.6 mA</td><td class="mono">&lt;0.90 V</td><td class="mono">FAULT</td></tr>
                  <tr><td>0%</td><td class="mono">4.00 mA</td><td class="mono">1.00 V</td><td class="mono">${v.rawMin}</td></tr>
                  <tr><td>25%</td><td class="mono">8.00 mA</td><td class="mono">2.00 V</td><td class="mono">${Math.round(v.rawMin + (v.rawMax - v.rawMin) * 0.25)}</td></tr>
                  <tr><td>50%</td><td class="mono">12.00 mA</td><td class="mono">3.00 V</td><td class="mono">${Math.round(v.rawMin + (v.rawMax - v.rawMin) * 0.5)}</td></tr>
                  <tr><td>75%</td><td class="mono">16.00 mA</td><td class="mono">4.00 V</td><td class="mono">${Math.round(v.rawMin + (v.rawMax - v.rawMin) * 0.75)}</td></tr>
                  <tr><td>100%</td><td class="mono">20.00 mA</td><td class="mono">5.00 V</td><td class="mono">${v.rawMax}</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="surface" style="margin:0;">
            <div class="surface-title" style="font-size:15.5px;">3. Ringkasan Timer, Counter &amp; Wiring</div>
            <ul style="padding-left:18px;font-size:13px;line-height:1.75;margin:8px 0 0;">
              <li><strong>TON:</strong> Tunda NYALA (input harus ditahan terus selama PT).</li>
              <li><strong>TOF:</strong> Langsung NYALA, tunda MATI selama PT setelah input lepas.</li>
              <li><strong>TP:</strong> Pulsa NYALA berdurasi tetap PT pada sisi naik, walau input cepat lepas.</li>
              <li><strong>CTU / CTD:</strong> Hitung naik (+1) / turun (−1) tiap sisi naik pulsa; perlu Reset (R) atau Load (LD).</li>
              <li><strong>Sensor 3-Kabel:</strong> Coklat (+24V), Biru (0V), Hitam (Sinyal). <strong>PNP</strong> → COM ke 0V; <strong>NPN</strong> → COM ke +24V.</li>
              <li><strong>Terminal Umum:</strong> 11–12 = NC · 13–14 = NO · 95–96 = Overload NC · A1–A2 = Koil Kontaktor.</li>
            </ul>
          </div>

          <div class="surface" style="margin:0;">
            <div class="surface-title" style="font-size:15.5px;">4. Checklist Cepat Komunikasi &amp; PID</div>
            <ul style="padding-left:18px;font-size:13px;line-height:1.75;margin:8px 0 0;">
              <li><strong>TCP/IP:</strong> Samakan subnet IP laptop ↔ PLC, cek <code>ping</code> &amp; <code>arp -a</code>, hindari IP kembar.</li>
              <li><strong>Modbus RTU:</strong> Samakan Baudrate/Parity/Stop bit, cek A/B jangan terbalik, pasang 120 Ω di 2 ujung.</li>
              <li><strong>PROFINET:</strong> Cek <em>Device Name</em> persis sama (bukan cuma IP) &amp; import file <code>GSDML</code>.</li>
              <li><strong>PROFIBUS DP:</strong> Terminator ON hanya di ujung awal &amp; akhir; perangkat tengah wajib OFF.</li>
              <li><strong>HART:</strong> Pastikan ada resistor loop ≥ 250 Ω agar HART Communicator bisa membaca transmitter.</li>
              <li><strong>PID Praktis:</strong> Level/Flow cukup <strong>PI (Kd = 0)</strong>; naikkan <code>Kp</code> untuk respons, <code>Ki</code> untuk hapus offset akhir.</li>
            </ul>
          </div>
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-ec-tab]').forEach((b) => {
    b.addEventListener('click', () => { state.tab = b.dataset.ecTab; mountExamCheatSheet(container, vendorId, onOpenModule); });
  });

  container.querySelectorAll('[data-pick-q]').forEach((b) => {
    b.addEventListener('click', () => {
      state.answers[b.dataset.pickQ] = Number(b.dataset.pickO);
      mountExamCheatSheet(container, vendorId, onOpenModule);
    });
  });

  const doSubmit = () => {
    state.submitted = true;
    mountExamCheatSheet(container, vendorId, onOpenModule);
  };
  container.querySelector('#btnSubmitExam')?.addEventListener('click', doSubmit);
  container.querySelector('#btnSubmitExamBottom')?.addEventListener('click', doSubmit);
  container.querySelector('#btnResetExam')?.addEventListener('click', () => {
    state.answers = {};
    state.submitted = false;
    mountExamCheatSheet(container, vendorId, onOpenModule);
  });
  container.querySelectorAll('[data-jump-mod]').forEach((b) => {
    b.addEventListener('click', () => {
      if (typeof onOpenModule === 'function') onOpenModule(b.dataset.jumpMod);
    });
  });
}

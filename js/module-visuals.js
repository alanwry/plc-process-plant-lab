/**
 * Ilustrasi Teknis SVG untuk Setiap Modul Kurikulum (m1 - m8)
 * Membantu pembelajar memahami konsep secara visual, bukan hanya membaca teks.
 */

import { getVendor } from './plc-vendors.js';

export function renderModuleVisual(moduleId, vendorId) {
  const v = getVendor(vendorId);

  if (moduleId === 'm1') {
    return `
      <svg viewBox="0 0 680 148" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ALUR SINYAL DARI LAPANGAN → PLC → AKTUATOR</text>
        <!-- Field Inputs -->
        <rect x="20" y="34" width="135" height="44" rx="6" fill="#e6f2f9" stroke="#0c5d8d" stroke-width="1.6"/>
        <text x="87" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c5d8d">Sensor Digital (DI)</text>
        <text x="87" y="68" text-anchor="middle" font-size="9.5" fill="#334155">PB, E-Stop, Limit Switch</text>

        <rect x="20" y="88" width="135" height="44" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="87" y="107" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">Sensor Analog (AI)</text>
        <text x="87" y="122" text-anchor="middle" font-size="9.5" fill="#334155">4–20 mA (Level/Flow)</text>

        <!-- Arrows to PLC -->
        <line x1="155" y1="56" x2="215" y2="56" stroke="#0c5d8d" stroke-width="2" />
        <polygon points="215,52 223,56 215,60" fill="#0c5d8d"/>
        <text x="187" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#0c5d8d">${v.addr.input(0)}</text>

        <line x1="155" y1="110" x2="215" y2="110" stroke="#b45309" stroke-width="2" />
        <polygon points="215,106 223,110 215,114" fill="#b45309"/>
        <text x="187" y="103" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#b45309">${v.addr.analogIn(0)}</text>

        <!-- PLC CPU -->
        <rect x="225" y="34" width="230" height="98" rx="8" fill="#0f172a" />
        <text x="340" y="60" text-anchor="middle" font-size="12" font-weight="700" fill="#f8fafc">CPU PLC (${v.shortName})</text>
        <text x="340" y="79" text-anchor="middle" font-size="10" fill="#94a3b8">1. Baca Input (DI/AI)</text>
        <text x="340" y="95" text-anchor="middle" font-size="10" fill="#38bdf8">2. Eksekusi Logika Program</text>
        <text x="340" y="111" text-anchor="middle" font-size="10" fill="#4ade80">3. Kirim Output (DO/AO)</text>

        <!-- Arrows to Outputs -->
        <line x1="455" y1="56" x2="515" y2="56" stroke="#15803d" stroke-width="2" />
        <polygon points="515,52 523,56 515,60" fill="#15803d"/>
        <text x="488" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#15803d">${v.addr.output(0)}</text>

        <line x1="455" y1="110" x2="515" y2="110" stroke="#0c5d8d" stroke-width="2" />
        <polygon points="515,106 523,110 515,114" fill="#0c5d8d"/>
        <text x="488" y="103" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#0c5d8d">${v.addr.analogOut(0)}</text>

        <!-- Actuators -->
        <rect x="525" y="34" width="135" height="44" rx="6" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>
        <text x="592" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">Aktuator Digital (DO)</text>
        <text x="592" y="68" text-anchor="middle" font-size="9.5" fill="#334155">Kontaktor, Lampu, Sirine</text>

        <rect x="525" y="88" width="135" height="44" rx="6" fill="#e6f2f9" stroke="#0c5d8d" stroke-width="1.6"/>
        <text x="592" y="107" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c5d8d">Aktuator Analog (AO)</text>
        <text x="592" y="122" text-anchor="middle" font-size="9.5" fill="#334155">Control Valve, VFD Speed</text>
      </svg>
    `;
  }

  if (moduleId === 'm2') {
    return `
      <svg viewBox="0 0 680 132" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="170" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">KONTAK NO (Normally Open)</text>
        <rect x="40" y="34" width="260" height="80" rx="6" fill="#fff" stroke="#cbd5e1"/>
        <line x1="70" y1="74" x2="145" y2="74" stroke="#64748b" stroke-width="2.5"/>
        <line x1="195" y1="74" x2="270" y2="74" stroke="#64748b" stroke-width="2.5"/>
        <line x1="145" y1="60" x2="145" y2="88" stroke="#0c5d8d" stroke-width="3"/>
        <line x1="195" y1="60" x2="195" y2="88" stroke="#0c5d8d" stroke-width="3"/>
        <text x="170" y="50" text-anchor="middle" font-size="10" font-weight="700" fill="#0c5d8d">Menutup saat sinyal = 1</text>
        <text x="170" y="102" text-anchor="middle" font-size="9.5" fill="#64748b">Cocok untuk tombol Start &amp; E-Stop (wiring NC)</text>

        <text x="510" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">KONTAK NC (Normally Closed)</text>
        <rect x="380" y="34" width="260" height="80" rx="6" fill="#fff" stroke="#cbd5e1"/>
        <line x1="410" y1="74" x2="485" y2="74" stroke="#16a34a" stroke-width="2.5"/>
        <line x1="535" y1="74" x2="610" y2="74" stroke="#16a34a" stroke-width="2.5"/>
        <line x1="485" y1="60" x2="485" y2="88" stroke="#15803d" stroke-width="3"/>
        <line x1="535" y1="60" x2="535" y2="88" stroke="#15803d" stroke-width="3"/>
        <line x1="478" y1="90" x2="542" y2="58" stroke="#15803d" stroke-width="2.5"/>
        <text x="510" y="50" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">Membuka saat sinyal = 1</text>
        <text x="510" y="102" text-anchor="middle" font-size="9.5" fill="#64748b">Cocok untuk memutus saat Overload Trip = 1</text>
      </svg>
    `;
  }

  if (moduleId === 'm3') {
    return `
      <svg viewBox="0 0 680 150" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">TIMING DIAGRAM — TIMER ON-DELAY (TON) vs OFF-DELAY (TOF)</text>
        <!-- Labels -->
        <text x="20" y="54" font-size="10.5" font-weight="700" fill="#0f172a">Input (IN)</text>
        <text x="20" y="92" font-size="10.5" font-weight="700" fill="#15803d">TON (5 dtk)</text>
        <text x="20" y="130" font-size="10.5" font-weight="700" fill="#0c5d8d">TOF (5 dtk)</text>

        <!-- Input waveform -->
        <polyline points="115,60 175,60 175,38 420,38 420,60 645,60" fill="none" stroke="#0f172a" stroke-width="2.5"/>
        <!-- TON waveform (delayed ON) -->
        <polyline points="115,98 295,98 295,76 420,76 420,98 645,98" fill="none" stroke="#16a34a" stroke-width="2.5"/>
        <!-- TOF waveform (delayed OFF) -->
        <polyline points="115,136 175,136 175,114 540,114 540,136 645,136" fill="none" stroke="#0c5d8d" stroke-width="2.5"/>

        <!-- Delay markers -->
        <line x1="175" y1="36" x2="175" y2="140" stroke="#cbd5e1" stroke-dasharray="3 3"/>
        <line x1="295" y1="70" x2="295" y2="104" stroke="#16a34a" stroke-dasharray="3 3"/>
        <text x="235" y="90" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">tunda 5 dtk</text>

        <line x1="420" y1="36" x2="420" y2="140" stroke="#cbd5e1" stroke-dasharray="3 3"/>
        <line x1="540" y1="108" x2="540" y2="140" stroke="#0c5d8d" stroke-dasharray="3 3"/>
        <text x="480" y="109" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0c5d8d">tetap ON 5 dtk</text>
      </svg>
    `;
  }

  if (moduleId === 'm4') {
    return `
      <svg viewBox="0 0 680 128" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <rect x="22" y="24" width="175" height="80" rx="6" fill="#e6f2f9" stroke="#0c5d8d" stroke-width="1.6"/>
        <text x="109" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#0c5d8d">PERMISSIVE</text>
        <text x="109" y="61" text-anchor="middle" font-size="9.5" fill="#475569">(Syarat Izin Start)</text>
        <text x="109" y="79" text-anchor="middle" font-size="9.5" fill="#334155">• Valve sudah buka</text>
        <text x="109" y="93" text-anchor="middle" font-size="9.5" fill="#334155">• Tekanan oli pelumas OK</text>

        <line x1="197" y1="64" x2="236" y2="64" stroke="#0c5d8d" stroke-width="2"/>
        <polygon points="236,60 244,64 236,68" fill="#0c5d8d"/>

        <rect x="246" y="24" width="185" height="80" rx="6" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.6"/>
        <text x="338" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#b91c1c">INTERLOCK</text>
        <text x="338" y="61" text-anchor="middle" font-size="9.5" fill="#7f1d1d">(Pengaman Saat Jalan)</text>
        <text x="338" y="79" text-anchor="middle" font-size="9.5" fill="#334155">• E-Stop / Pull Cord OK</text>
        <text x="338" y="93" text-anchor="middle" font-size="9.5" fill="#334155">• No Overload &amp; No Level LL</text>

        <line x1="431" y1="64" x2="472" y2="64" stroke="#15803d" stroke-width="2"/>
        <polygon points="472,60 480,64 472,68" fill="#15803d"/>

        <rect x="482" y="34" width="174" height="60" rx="8" fill="#dcfce7" stroke="#15803d" stroke-width="2"/>
        <text x="569" y="60" text-anchor="middle" font-size="11.5" font-weight="700" fill="#15803d">POMPA / MOTOR</text>
        <text x="569" y="78" text-anchor="middle" font-size="10" fill="#14532d">(${v.addr.output(0)} PP201_Run)</text>
      </svg>
    `;
  }

  if (moduleId === 'm5') {
    return `
      <svg viewBox="0 0 680 140" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">GRAFIK HYSTERESIS (Jeda Batas Atas–Bawah Mencegah Alarm Berkedip)</text>
        <line x1="80" y1="112" x2="620" y2="112" stroke="#64748b" stroke-width="1.5"/>
        <line x1="80" y1="34" x2="80" y2="112" stroke="#64748b" stroke-width="1.5"/>
        <!-- Threshold lines -->
        <line x1="80" y1="50" x2="620" y2="50" stroke="#b91c1c" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="72" y="54" text-anchor="end" font-size="10" font-weight="700" fill="#b91c1c">90%</text>
        <text x="615" y="45" text-anchor="end" font-size="9.5" font-weight="700" fill="#b91c1c">Alarm ON (SET)</text>

        <line x1="80" y1="78" x2="620" y2="78" stroke="#15803d" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="72" y="82" text-anchor="end" font-size="10" font-weight="700" fill="#15803d">80%</text>
        <text x="615" y="92" text-anchor="end" font-size="9.5" font-weight="700" fill="#15803d">Alarm OFF (RST)</text>

        <!-- Deadband fill -->
        <rect x="81" y="50" width="538" height="28" fill="#fef3c7" fill-opacity="0.4"/>
        <text x="340" y="68" text-anchor="middle" font-size="9.5" fill="#92400e" font-weight="600">Zona Deadband / Hysteresis (10%)</text>

        <!-- Wavy level signal -->
        <path d="M 90 100 Q 150 65, 210 42 T 330 46 T 450 86 T 590 95" fill="none" stroke="#0c5d8d" stroke-width="2.6"/>
        <circle cx="190" cy="49" r="4.5" fill="#b91c1c"/>
        <circle cx="422" cy="78" r="4.5" fill="#15803d"/>
      </svg>
    `;
  }

  if (moduleId === 'm6') {
    return `
      <svg viewBox="0 0 680 124" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ALUR STATE MACHINE (STARTUP HILIR → HULU, SHUTDOWN HULU → HILIR)</text>
        <rect x="20" y="42" width="125" height="58" rx="8" fill="#e2e8f0" stroke="#475569" stroke-width="1.8"/>
        <text x="82" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">STEP 0: IDLE</text>
        <text x="82" y="83" text-anchor="middle" font-size="9.5" fill="#475569">Semua Stop</text>

        <line x1="145" y1="71" x2="182" y2="71" stroke="#0c5d8d" stroke-width="2"/>
        <polygon points="182,67 190,71 182,75" fill="#0c5d8d"/>

        <rect x="192" y="42" width="140" height="58" rx="8" fill="#e6f2f9" stroke="#0c5d8d" stroke-width="1.8"/>
        <text x="262" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c5d8d">STEP 10</text>
        <text x="262" y="83" text-anchor="middle" font-size="9.5" fill="#334155">Run CV-102 (Hilir)</text>

        <line x1="332" y1="71" x2="369" y2="71" stroke="#15803d" stroke-width="2"/>
        <polygon points="369,67 377,71 369,75" fill="#15803d"/>

        <rect x="379" y="42" width="140" height="58" rx="8" fill="#dcfce7" stroke="#15803d" stroke-width="1.8"/>
        <text x="449" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">STEP 20</text>
        <text x="449" y="83" text-anchor="middle" font-size="9.5" fill="#14532d">Run CV-101 (Hulu)</text>

        <line x1="519" y1="71" x2="554" y2="71" stroke="#b45309" stroke-width="2"/>
        <polygon points="554,67 562,71 554,75" fill="#b45309"/>

        <rect x="564" y="42" width="98" height="58" rx="8" fill="#fef3c7" stroke="#b45309" stroke-width="1.8"/>
        <text x="613" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">PURGE</text>
        <text x="613" y="83" text-anchor="middle" font-size="9.5" fill="#78350f">Habiskan sisa</text>
      </svg>
    `;
  }

  if (moduleId === 'm7') {
    return `
      <svg viewBox="0 0 680 132" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ZONA SINYAL 4–20 mA (STANDAR NAMUR NE43) &amp; LOOP PID</text>
        <!-- Bar zones -->
        <rect x="40" y="44" width="110" height="32" fill="#fee2e2" stroke="#b91c1c"/>
        <text x="95" y="64" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b91c1c">&lt;3.6 mA (Putus)</text>

        <rect x="150" y="44" width="380" height="32" fill="#dcfce7" stroke="#15803d"/>
        <text x="340" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">Rentang Normal: 4 mA (0%)  ────────►  20 mA (100%)</text>

        <rect x="530" y="44" width="110" height="32" fill="#fee2e2" stroke="#b91c1c"/>
        <text x="585" y="64" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b91c1c">&gt;20.5 mA (Short)</text>

        <!-- Scale ticks -->
        <text x="150" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">4 mA (${v.rawMin})</text>
        <text x="340" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">12 mA (${Math.round((v.rawMin + v.rawMax) / 2)})</text>
        <text x="530" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">20 mA (${v.rawMax})</text>

        <text x="340" y="116" text-anchor="middle" font-size="10" font-weight="600" fill="#0c5d8d">Loop Kontrol:  SP (Target) − PV (Sensor) = Error  ──►  PID (Kp, Ki, Kd)  ──►  CV (Valve / VFD)</text>
      </svg>
    `;
  }

  // m8: Industrial Network Topology
  return `
    <svg viewBox="0 0 680 148" style="width:100%;height:auto;display:block;background:#fafbfd;border:1px solid var(--border-strong);border-radius:6px;">
      <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">TOPOLOGI JARINGAN KOMUNIKASI PROCESS PLANT</text>
      <!-- Top Layer -->
      <rect x="145" y="30" width="160" height="34" rx="6" fill="#e6f2f9" stroke="#0c5d8d" stroke-width="1.5"/>
      <text x="225" y="51" text-anchor="middle" font-size="10" font-weight="700" fill="#0c5d8d">SCADA / HMI / Historian</text>
      <rect x="375" y="30" width="160" height="34" rx="6" fill="#e6f2f9" stroke="#0c5d8d" stroke-width="1.5"/>
      <text x="455" y="51" text-anchor="middle" font-size="10" font-weight="700" fill="#0c5d8d">Laptop Engineering</text>

      <line x1="225" y1="64" x2="290" y2="82" stroke="#0c5d8d" stroke-width="1.8"/>
      <line x1="455" y1="64" x2="390" y2="82" stroke="#0c5d8d" stroke-width="1.8"/>
      <text x="225" y="79" font-size="8.5" fill="#475569" text-anchor="middle">OPC UA :4840</text>
      <text x="462" y="79" font-size="8.5" fill="#475569" text-anchor="middle">TCP/IP Subnet</text>

      <!-- Switch -->
      <rect x="220" y="82" width="240" height="22" rx="4" fill="#0f172a"/>
      <text x="340" y="97" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc">Industrial Managed Switch (VLAN OT)</text>

      <!-- Bottom Layer -->
      <line x1="260" y1="104" x2="115" y2="116" stroke="#15803d" stroke-width="1.8"/>
      <line x1="340" y1="104" x2="340" y2="116" stroke="#15803d" stroke-width="1.8"/>
      <line x1="420" y1="104" x2="565" y2="116" stroke="#b45309" stroke-width="1.8"/>

      <rect x="30" y="116" width="170" height="24" rx="5" fill="#dcfce7" stroke="#15803d"/>
      <text x="115" y="132" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">PLC (${v.shortName})</text>

      <rect x="255" y="116" width="170" height="24" rx="5" fill="#dcfce7" stroke="#15803d"/>
      <text x="340" y="132" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">Remote I/O (PN / EIP)</text>

      <rect x="480" y="116" width="170" height="24" rx="5" fill="#fef3c7" stroke="#b45309"/>
      <text x="565" y="132" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b45309">VFD / Meter (Modbus :502)</text>
    </svg>
  `;
}

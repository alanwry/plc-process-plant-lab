/**
 * Ilustrasi Teknis SVG untuk Seluruh 15 Modul Kurikulum (f1..f3, m1..m8)
 * Setiap ilustrasi menyesuaikan notasi alamat Merek PLC yang sedang aktif.
 */

import { getVendor } from './plc-vendors.js';

export function renderModuleVisual(moduleId, vendorId) {
  const v = getVendor(vendorId);

  if (moduleId === 'f1') {
    return `
      <svg viewBox="0 0 680 156" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ISI PANEL KONTROL PLC &amp; 4 LANGKAH SIKLUS KERJA (SCAN CYCLE)</text>
        <!-- Left: Panel Anatomy -->
        <rect x="18" y="30" width="305" height="114" rx="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="170" y="47" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">Susunan Dalam Panel PLC</text>
        <rect x="30" y="56" width="80" height="34" rx="4" fill="#fef3c7" stroke="#b45309"/>
        <text x="70" y="71" text-anchor="middle" font-size="9.5" font-weight="700" fill="#92400e">PSU 24VDC</text>
        <text x="70" y="83" text-anchor="middle" font-size="8.5" fill="#78350f">220AC → 24DC</text>

        <rect x="118" y="56" width="92" height="34" rx="4" fill="#0f172a"/>
        <text x="164" y="71" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc">CPU ${v.shortName}</text>
        <circle cx="136" cy="81" r="3" fill="#22c55e"/><text x="143" y="84" font-size="8" fill="#cbd5e1">RUN</text>
        <circle cx="174" cy="81" r="3" fill="#94a3b8"/><text x="181" y="84" font-size="8" fill="#cbd5e1">ERR</text>

        <rect x="218" y="56" width="93" height="34" rx="4" fill="#e6f2fa" stroke="#0b5c8e"/>
        <text x="264" y="71" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">Kartu DI/DO/AI</text>
        <text x="264" y="83" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#334155">${v.addr.input(0)} / ${v.addr.output(0)}</text>

        <rect x="30" y="99" width="281" height="34" rx="4" fill="#f1f5f9" stroke="#94a3b8"/>
        <text x="170" y="114" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">Terminal Block &amp; Interposing Relay</text>
        <text x="170" y="126" text-anchor="middle" font-size="8.5" fill="#64748b">Kabel ke Sensor Lapangan &amp; Ruang Kontaktor MCC</text>

        <!-- Right: Scan Cycle Loop -->
        <rect x="342" y="30" width="320" height="114" rx="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="502" y="47" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">Putaran Scan Cycle (Tiap ~1–15 ms)</text>

        <rect x="358" y="57" width="128" height="30" rx="5" fill="#e6f2fa" stroke="#0b5c8e"/>
        <text x="422" y="76" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">1. Baca Semua Input</text>

        <line x1="486" y1="72" x2="512" y2="72" stroke="#0b5c8e" stroke-width="1.8"/>
        <polygon points="512,68 519,72 512,76" fill="#0b5c8e"/>

        <rect x="520" y="57" width="128" height="30" rx="5" fill="#dcfce7" stroke="#15803d"/>
        <text x="584" y="76" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">2. Eksekusi Program</text>

        <line x1="584" y1="87" x2="584" y2="101" stroke="#15803d" stroke-width="1.8"/>
        <polygon points="580,101 584,107 588,101" fill="#15803d"/>

        <rect x="520" y="107" width="128" height="28" rx="5" fill="#fef3c7" stroke="#b45309"/>
        <text x="584" y="125" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b45309">3. Update Output</text>

        <line x1="520" y1="121" x2="493" y2="121" stroke="#475569" stroke-width="1.8"/>
        <polygon points="493,117 486,121 493,125" fill="#475569"/>

        <rect x="358" y="107" width="128" height="28" rx="5" fill="#f1f5f9" stroke="#64748b"/>
        <text x="422" y="125" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">4. Cek Watchdog</text>

        <line x1="422" y1="107" x2="422" y2="93" stroke="#0b5c8e" stroke-width="1.8"/>
        <polygon points="418,93 422,87 426,93" fill="#0b5c8e"/>
      </svg>
    `;
  }

  if (moduleId === 'f2') {
    return `
      <svg viewBox="0 0 680 148" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">PERBANDINGAN WIRING SENSOR 3-KABEL: PNP (SOURCING) vs NPN (SINKING)</text>
        <!-- PNP Box -->
        <rect x="20" y="30" width="310" height="106" rx="6" fill="#ffffff" stroke="#15803d" stroke-width="1.5"/>
        <text x="175" y="47" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">PNP (Sourcing) — Mengirim +24V ke PLC</text>
        <rect x="34" y="60" width="96" height="62" rx="5" fill="#dcfce7" stroke="#15803d"/>
        <text x="82" y="84" text-anchor="middle" font-size="9.5" font-weight="700" fill="#14532d">Sensor PNP</text>
        <text x="82" y="99" text-anchor="middle" font-size="8.5" fill="#15803d">Aktif = +24 VDC</text>
        <line x1="130" y1="72" x2="218" y2="72" stroke="#b91c1c" stroke-width="2"/>
        <text x="174" y="67" text-anchor="middle" font-size="8.5" fill="#b91c1c">Cokelat (+24V)</text>
        <line x1="130" y1="91" x2="218" y2="91" stroke="#15803d" stroke-width="2.5"/>
        <text x="174" y="87" text-anchor="middle" font-size="8.5" font-weight="700" fill="#15803d">Hitam → ${v.addr.input(0)}</text>
        <line x1="130" y1="110" x2="218" y2="110" stroke="#0b5c8e" stroke-width="2"/>
        <text x="174" y="122" text-anchor="middle" font-size="8.5" fill="#0b5c8e">Biru (0V) = COM PLC</text>
        <rect x="218" y="60" width="98" height="62" rx="5" fill="#0f172a"/>
        <text x="267" y="86" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc">Kartu DI PLC</text>
        <text x="267" y="103" text-anchor="middle" font-size="8.5" fill="#4ade80">COM = 0V</text>

        <!-- NPN Box -->
        <rect x="350" y="30" width="310" height="106" rx="6" fill="#ffffff" stroke="#0b5c8e" stroke-width="1.5"/>
        <text x="505" y="47" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">NPN (Sinking) — Menarik Input PLC ke 0V</text>
        <rect x="364" y="60" width="96" height="62" rx="5" fill="#e6f2fa" stroke="#0b5c8e"/>
        <text x="412" y="84" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">Sensor NPN</text>
        <text x="412" y="99" text-anchor="middle" font-size="8.5" fill="#334155">Aktif = 0V (GND)</text>
        <line x1="460" y1="72" x2="548" y2="72" stroke="#b91c1c" stroke-width="2"/>
        <text x="504" y="67" text-anchor="middle" font-size="8.5" fill="#b91c1c">+24V = COM PLC</text>
        <line x1="460" y1="91" x2="548" y2="91" stroke="#0b5c8e" stroke-width="2.5"/>
        <text x="504" y="87" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0b5c8e">Hitam → ${v.addr.input(0)}</text>
        <line x1="460" y1="110" x2="548" y2="110" stroke="#475569" stroke-width="2"/>
        <text x="504" y="122" text-anchor="middle" font-size="8.5" fill="#475569">Biru (0V)</text>
        <rect x="548" y="60" width="98" height="62" rx="5" fill="#0f172a"/>
        <text x="597" y="86" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc">Kartu DI PLC</text>
        <text x="597" y="103" text-anchor="middle" font-size="8.5" fill="#38bdf8">COM = +24V</text>
      </svg>
    `;
  }

  if (moduleId === 'f3') {
    const sampleBits = [1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const bitBoxes = sampleBits.map((b, idx) => {
      const x = 32 + idx * 24;
      const isOn = b === 1;
      return `
        <rect x="${x}" y="44" width="22" height="26" rx="3" fill="${isOn ? '#dcfce7' : '#f1f5f9'}" stroke="${isOn ? '#15803d' : '#cbd5e1'}"/>
        <text x="${x + 11}" y="61" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="${isOn ? '#15803d' : '#64748b'}">${b}</text>
        <text x="${x + 11}" y="81" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#64748b">b${15 - idx}</text>
      `;
    }).join('');
    return `
      <svg viewBox="0 0 680 144" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ANATOMI REGISTER 16-BIT (${v.addr.word(0)}) &amp; PERBANDINGAN TIPE DATA</text>
        <text x="224" y="37" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">1 WORD = 2 BYTE = 16 BIT (Bit 15 s/d Bit 0)</text>
        ${bitBoxes}
        <line x1="32" y1="90" x2="220" y2="90" stroke="#0b5c8e" stroke-width="1.5"/>
        <text x="126" y="103" text-anchor="middle" font-size="9" font-weight="600" fill="#0b5c8e">High Byte (8 bit)</text>
        <line x1="224" y1="90" x2="414" y2="90" stroke="#15803d" stroke-width="1.5"/>
        <text x="319" y="103" text-anchor="middle" font-size="9" font-weight="600" fill="#15803d">Low Byte (8 bit)</text>
        <text x="224" y="126" text-anchor="middle" font-size="9.5" fill="#475569">Oktal Mitsubishi: X0..X7 lalu X10..X17 (tanpa angka 8 &amp; 9!)</text>

        <!-- Right summary -->
        <rect x="436" y="34" width="224" height="96" rx="6" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="448" y="53" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#0b5c8e">BOOL : 0 atau 1 (1-bit)</text>
        <text x="448" y="72" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#334155">INT  : -32.768..32.767</text>
        <text x="448" y="91" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#15803d">DINT : ±2,14 Miliar (32b)</text>
        <text x="448" y="110" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#b45309">REAL : 64.75% (Desimal)</text>
      </svg>
    `;
  }

  if (moduleId === 'm1') {
    return `
      <svg viewBox="0 0 680 148" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ALUR 4 JENIS SINYAL PABRIK: DARI LAPANGAN → PLC → AKTUATOR</text>
        <rect x="20" y="34" width="138" height="44" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.6"/>
        <text x="89" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">Digital Input (DI)</text>
        <text x="89" y="68" text-anchor="middle" font-size="9.5" fill="#334155">PB, E-Stop, LSHH, ZSO</text>

        <rect x="20" y="88" width="138" height="44" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="89" y="107" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">Analog Input (AI)</text>
        <text x="89" y="122" text-anchor="middle" font-size="9.5" fill="#334155">LT-201 / FIT (4–20 mA)</text>

        <line x1="158" y1="56" x2="215" y2="56" stroke="#0b5c8e" stroke-width="2" />
        <polygon points="215,52 223,56 215,60" fill="#0b5c8e"/>
        <text x="187" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#0b5c8e">${v.addr.input(0)}</text>

        <line x1="158" y1="110" x2="215" y2="110" stroke="#b45309" stroke-width="2" />
        <polygon points="215,106 223,110 215,114" fill="#b45309"/>
        <text x="187" y="103" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#b45309">${v.addr.analogIn(0)}</text>

        <rect x="225" y="34" width="230" height="98" rx="8" fill="#0f172a" />
        <text x="340" y="60" text-anchor="middle" font-size="12" font-weight="700" fill="#f8fafc">CPU PLC (${v.shortName})</text>
        <text x="340" y="79" text-anchor="middle" font-size="10" fill="#94a3b8">1. Baca Sinyal DI &amp; AI</text>
        <text x="340" y="95" text-anchor="middle" font-size="10" fill="#38bdf8">2. Evaluasi Interlock &amp; PID</text>
        <text x="340" y="111" text-anchor="middle" font-size="10" fill="#4ade80">3. Kirim Perintah DO &amp; AO</text>

        <line x1="455" y1="56" x2="515" y2="56" stroke="#15803d" stroke-width="2" />
        <polygon points="515,52 523,56 515,60" fill="#15803d"/>
        <text x="488" y="49" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#15803d">${v.addr.output(0)}</text>

        <line x1="455" y1="110" x2="515" y2="110" stroke="#0b5c8e" stroke-width="2" />
        <polygon points="515,106 523,110 515,114" fill="#0b5c8e"/>
        <text x="488" y="103" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#0b5c8e">${v.addr.analogOut(0)}</text>

        <rect x="525" y="34" width="135" height="44" rx="6" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>
        <text x="592" y="53" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">Digital Output (DO)</text>
        <text x="592" y="68" text-anchor="middle" font-size="9.5" fill="#334155">Kontaktor PP-201, Sirine</text>

        <rect x="525" y="88" width="135" height="44" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.6"/>
        <text x="592" y="107" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">Analog Output (AO)</text>
        <text x="592" y="122" text-anchor="middle" font-size="9.5" fill="#334155">Valve FV-201, VFD Speed</text>
      </svg>
    `;
  }

  if (moduleId === 'm2a') {
    return `
      <svg viewBox="0 0 680 140" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">CARA KONTAK NO &amp; NC MENJAWAB ISI BIT MEMORI PLC</text>
        <rect x="20" y="30" width="200" height="96" rx="6" fill="#fff" stroke="#cbd5e1"/>
        <text x="120" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="#0b5c8e">Kontak NO | | (XIC)</text>
        <text x="120" y="70" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#64748b">Bit = 0  ──►  PUTUS</text>
        <text x="120" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#15803d">Bit = 1  ──►  NYAMBUNG ✓</text>
        <text x="120" y="114" text-anchor="middle" font-size="9" fill="#475569">"Lanjut jika bit = 1"</text>

        <rect x="240" y="30" width="200" height="96" rx="6" fill="#fff" stroke="#cbd5e1"/>
        <text x="340" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">Kontak NC |/| (XIO / NOT)</text>
        <text x="340" y="70" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#15803d">Bit = 0  ──►  NYAMBUNG ✓</text>
        <text x="340" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#b91c1c">Bit = 1  ──►  PUTUS</text>
        <text x="340" y="114" text-anchor="middle" font-size="9" fill="#475569">"Lanjut jika bit = 0"</text>

        <rect x="460" y="30" width="200" height="96" rx="6" fill="#fff" stroke="#cbd5e1"/>
        <text x="560" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">Susunan Rung</text>
        <text x="560" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">Jejer Samping = AND</text>
        <text x="560" y="94" text-anchor="middle" font-size="10" font-weight="700" fill="#0b5c8e">Cabang Bawah = OR</text>
        <text x="560" y="114" text-anchor="middle" font-size="9" fill="#475569">Gabungan semua syarat pabrik</text>
      </svg>
    `;
  }

  if (moduleId === 'm2') {
    return `
      <svg viewBox="0 0 680 136" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">PRINSIP FAIL-SAFE E-STOP: WIRING FISIK NC + KONTAK LADDER NO</text>
        <rect x="22" y="32" width="302" height="90" rx="6" fill="#dcfce7" stroke="#15803d"/>
        <text x="173" y="51" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">1. Kondisi Normal / Aman</text>
        <text x="173" y="71" text-anchor="middle" font-size="9.5" fill="#14532d">Tombol fisik E-Stop (NC) TERTUTUP → +24V masuk</text>
        <text x="173" y="89" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#15803d">Memori ${v.addr.input(2)} = 1  ──►  Kontak NO | | NYAMBUNG</text>
        <text x="173" y="108" text-anchor="middle" font-size="9" fill="#166534">Motor diizinkan berjalan normal</text>

        <rect x="356" y="32" width="302" height="90" rx="6" fill="#fee2e2" stroke="#b91c1c"/>
        <text x="507" y="51" text-anchor="middle" font-size="10.5" font-weight="700" fill="#7f1d1d">2. E-Stop Ditekan ATAU Kabel Putus</text>
        <text x="507" y="71" text-anchor="middle" font-size="9.5" fill="#7f1d1d">Aliran +24V terputus → Terminal PLC jatuh ke 0V</text>
        <text x="507" y="89" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#b91c1c">Memori ${v.addr.input(2)} = 0  ──►  Kontak NO | | TERBUKA!</text>
        <text x="507" y="108" text-anchor="middle" font-size="9" font-weight="700" fill="#991b1b">Motor langsung mati secara Fail-Safe</text>
      </svg>
    `;
  }

  if (moduleId === 'm2b') {
    return `
      <svg viewBox="0 0 680 138" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">LATCHING SET/RST vs BAHAYA DOUBLE COIL SYNDROME</text>
        <rect x="20" y="32" width="310" height="92" rx="6" fill="#ffffff" stroke="#15803d" stroke-width="1.5"/>
        <text x="175" y="50" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">✓ BENAR: Pasangan (S) dan (R)</text>
        <text x="175" y="71" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.8" fill="#334155">Rung 0: Vib_High ──► (S) ${v.addr.output(3)}</text>
        <text x="175" y="90" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.8" fill="#334155">Rung 1: PB_Reset ──► (R) ${v.addr.output(3)}</text>
        <text x="175" y="111" text-anchor="middle" font-size="9" fill="#15803d">Saling melengkapi: kunci ON &amp; buka kunci OFF</text>

        <rect x="350" y="32" width="310" height="92" rx="6" fill="#fff5f5" stroke="#b91c1c" stroke-width="1.5"/>
        <text x="505" y="50" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b91c1c">✕ SALAH: Dua Koil Biasa ( ) Kembar</text>
        <text x="505" y="71" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.8" fill="#334155">Rung 0: Auto_On  ──► ( ) ${v.addr.output(0)} = 1</text>
        <text x="505" y="90" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.8" font-weight="700" fill="#b91c1c">Rung 1: Man_Off  ──► ( ) ${v.addr.output(0)} = 0 (Menimpa!)</text>
        <text x="505" y="111" text-anchor="middle" font-size="9" fill="#b91c1c">Solusi: gabungkan dengan cabang OR ke 1 koil saja</text>
      </svg>
    `;
  }

  if (moduleId === 'm3') {
    return `
      <svg viewBox="0 0 680 156" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">TIMING DIAGRAM — TON, TOF &amp; PULSA RISING EDGE |P| (ONE-SHOT)</text>
        <text x="18" y="49" font-size="10" font-weight="700" fill="#0f172a">Input (IN)</text>
        <text x="18" y="81" font-size="10" font-weight="700" fill="#15803d">TON (5 dtk)</text>
        <text x="18" y="113" font-size="10" font-weight="700" fill="#0b5c8e">TOF (5 dtk)</text>
        <text x="18" y="143" font-size="10" font-weight="700" fill="#b45309">Edge |P|</text>

        <polyline points="115,54 175,54 175,35 420,35 420,54 645,54" fill="none" stroke="#0f172a" stroke-width="2.4"/>
        <polyline points="115,86 295,86 295,67 420,67 420,86 645,86" fill="none" stroke="#16a34a" stroke-width="2.4"/>
        <polyline points="115,118 175,118 175,99 540,99 540,118 645,118" fill="none" stroke="#0b5c8e" stroke-width="2.4"/>
        <polyline points="115,147 175,147 175,127 183,127 183,147 645,147" fill="none" stroke="#b45309" stroke-width="2.4"/>

        <line x1="175" y1="32" x2="175" y2="150" stroke="#cbd5e1" stroke-dasharray="3 3"/>
        <text x="235" y="80" text-anchor="middle" font-size="9" font-weight="700" fill="#15803d">tunda nyala 5s</text>
        <line x1="420" y1="32" x2="420" y2="124" stroke="#cbd5e1" stroke-dasharray="3 3"/>
        <text x="480" y="95" text-anchor="middle" font-size="9" font-weight="700" fill="#0b5c8e">tunda mati 5s</text>
        <text x="260" y="142" font-size="9" font-weight="700" fill="#b45309">◄ Hanya aktif 1 siklus scan saat 0→1!</text>
      </svg>
    `;
  }

  if (moduleId === 'm3b') {
    return `
      <svg viewBox="0 0 680 138" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">CARA KERJA COUNTER UP (CTU TARGET = 5) &amp; BLOK KOMPARATOR</text>
        <!-- Step bars of counter -->
        <polyline points="40,108 90,108 90,94 145,94 145,80 200,80 200,66 255,66 255,52 310,52 310,38 370,38" fill="none" stroke="#0b5c8e" stroke-width="2.6"/>
        <line x1="40" y1="38" x2="380" y2="38" stroke="#15803d" stroke-dasharray="4 3" stroke-width="1.5"/>
        <text x="65" y="122" font-size="9" fill="#64748b">CV=0</text>
        <text x="112" y="106" font-size="9" fill="#0b5c8e">1</text>
        <text x="168" y="92" font-size="9" fill="#0b5c8e">2</text>
        <text x="222" y="78" font-size="9" fill="#0b5c8e">3</text>
        <text x="278" y="64" font-size="9" fill="#0b5c8e">4</text>
        <text x="335" y="33" font-size="9.5" font-weight="700" fill="#15803d">PV=5 → Output Q = ON!</text>

        <rect x="410" y="34" width="248" height="90" rx="6" fill="#ffffff" stroke="#cbd5e1"/>
        <text x="534" y="53" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">Komparator &amp; MOV</text>
        <text x="534" y="75" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#0b5c8e">IF ${v.addr.word(10)} &gt;= 85</text>
        <text x="534" y="95" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#15803d">MOV 85 ──► ${v.addr.analogOut(0)}</text>
        <text x="534" y="114" text-anchor="middle" font-size="9" fill="#64748b">Otomatis naikkan speed pompa saat penuh</text>
      </svg>
    `;
  }

  if (moduleId === 'm4') {
    return `
      <svg viewBox="0 0 680 138" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ARSITEKTUR STANDAR KONTROL MOTOR PABRIK &amp; PENGAWASAN RUN FEEDBACK</text>
        <rect x="18" y="32" width="145" height="86" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.5"/>
        <text x="90" y="50" text-anchor="middle" font-size="10" font-weight="700" fill="#0b5c8e">1. Mode &amp; Permissive</text>
        <text x="90" y="68" text-anchor="middle" font-size="9" fill="#334155">• Selector: REMOTE</text>
        <text x="90" y="83" text-anchor="middle" font-size="9" fill="#334155">• Auto / Manual Cmd</text>
        <text x="90" y="98" text-anchor="middle" font-size="9" fill="#334155">• Valve Suction Buka</text>

        <line x1="163" y1="75" x2="195" y2="75" stroke="#0b5c8e" stroke-width="2"/>
        <polygon points="195,71 202,75 195,79" fill="#0b5c8e"/>

        <rect x="204" y="32" width="155" height="86" rx="6" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.5"/>
        <text x="281" y="50" text-anchor="middle" font-size="10" font-weight="700" fill="#b91c1c">2. Safety Interlock</text>
        <text x="281" y="68" text-anchor="middle" font-size="9" fill="#334155">• E-Stop &amp; Pull Cord OK</text>
        <text x="281" y="83" text-anchor="middle" font-size="9" fill="#334155">• Tidak Overload</text>
        <text x="281" y="98" text-anchor="middle" font-size="9" fill="#334155">• Tidak Level Low-Low</text>

        <line x1="359" y1="62" x2="405" y2="62" stroke="#15803d" stroke-width="2"/>
        <polygon points="405,58 412,62 405,66" fill="#15803d"/>

        <rect x="414" y="32" width="246" height="86" rx="6" fill="#dcfce7" stroke="#15803d" stroke-width="1.8"/>
        <text x="537" y="51" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">3. Kontaktor MCC Pompa PP-201</text>
        <text x="537" y="70" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#15803d">Cmd Out: ${v.addr.output(0)}  ──►  Motor Jalan</text>
        <text x="537" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#0b5c8e">Run FB : ${v.addr.input(4)}  ◄──  Kontak Bantu</text>
        <text x="537" y="106" text-anchor="middle" font-size="8.8" font-weight="600" fill="#b45309">Jika Cmd=1 tapi FB=0 &gt; 3s → Fail-to-Start!</text>
      </svg>
    `;
  }

  if (moduleId === 'm5') {
    return `
      <svg viewBox="0 0 680 140" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">GRAFIK HYSTERESIS (Jeda Batas Atas–Bawah Mencegah Alarm Berkedip / Chattering)</text>
        <line x1="80" y1="112" x2="620" y2="112" stroke="#64748b" stroke-width="1.5"/>
        <line x1="80" y1="34" x2="80" y2="112" stroke="#64748b" stroke-width="1.5"/>
        <line x1="80" y1="50" x2="620" y2="50" stroke="#b91c1c" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="72" y="54" text-anchor="end" font-size="10" font-weight="700" fill="#b91c1c">90%</text>
        <text x="615" y="45" text-anchor="end" font-size="9.5" font-weight="700" fill="#b91c1c">Alarm ON (SET)</text>

        <line x1="80" y1="78" x2="620" y2="78" stroke="#15803d" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="72" y="82" text-anchor="end" font-size="10" font-weight="700" fill="#15803d">80%</text>
        <text x="615" y="92" text-anchor="end" font-size="9.5" font-weight="700" fill="#15803d">Alarm OFF (RST)</text>

        <rect x="81" y="50" width="538" height="28" fill="#fef3c7" fill-opacity="0.4"/>
        <text x="340" y="68" text-anchor="middle" font-size="9.5" fill="#92400e" font-weight="600">Zona Deadband / Hysteresis (10%)</text>

        <path d="M 90 100 Q 150 65, 210 42 T 330 46 T 450 86 T 590 95" fill="none" stroke="#0b5c8e" stroke-width="2.6"/>
        <circle cx="190" cy="49" r="4.5" fill="#b91c1c"/>
        <circle cx="422" cy="78" r="4.5" fill="#15803d"/>
      </svg>
    `;
  }

  if (moduleId === 'm6') {
    return `
      <svg viewBox="0 0 680 124" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ALUR STATE MACHINE (STARTUP HILIR → HULU, SHUTDOWN HULU → HILIR)</text>
        <rect x="20" y="42" width="125" height="58" rx="8" fill="#e2e8f0" stroke="#475569" stroke-width="1.8"/>
        <text x="82" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">STEP 0: IDLE</text>
        <text x="82" y="83" text-anchor="middle" font-size="9.5" fill="#475569">Semua Stop</text>

        <line x1="145" y1="71" x2="182" y2="71" stroke="#0b5c8e" stroke-width="2"/>
        <polygon points="182,67 190,71 182,75" fill="#0b5c8e"/>

        <rect x="192" y="42" width="140" height="58" rx="8" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.8"/>
        <text x="262" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">STEP 10</text>
        <text x="262" y="83" text-anchor="middle" font-size="9.5" fill="#334155">Run CV-102 (Hilir)</text>

        <line x1="332" y1="71" x2="369" y2="71" stroke="#15803d" stroke-width="2"/>
        <polygon points="369,67 377,71 369,75" fill="#15803d"/>

        <rect x="379" y="42" width="140" height="58" rx="8" fill="#dcfce7" stroke="#15803d" stroke-width="1.8"/>
        <text x="449" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803d">STEP 20</text>
        <text x="449" y="83" text-anchor="middle" font-size="9.5" fill="#14532d">Run CV-101 (Hulu)</text>

        <line x1="519" y1="71" x2="554" y2="71" stroke="#b45309" stroke-width="2"/>
        <polygon points="554,67 562,71 554,75" fill="#b45309"/>

        <rect x="564" y="42" width="98" height="58" rx="8" fill="#fef3c7" stroke="#b45309" stroke-width="1.8"/>
        <text x="613" y="66" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">STEP 30</text>
        <text x="613" y="83" text-anchor="middle" font-size="9.5" fill="#78350f">Purge Hilir</text>
      </svg>
    `;
  }

  if (moduleId === 'm7') {
    return `
      <svg viewBox="0 0 680 132" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="20" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ZONA SINYAL 4–20 mA (STANDAR NAMUR NE43) &amp; ANGKA RAW ${v.shortName.toUpperCase()}</text>
        <rect x="40" y="42" width="110" height="32" fill="#fee2e2" stroke="#b91c1c"/>
        <text x="95" y="62" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b91c1c">&lt;3.6 mA (Putus)</text>

        <rect x="150" y="42" width="380" height="32" fill="#dcfce7" stroke="#15803d"/>
        <text x="340" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">Rentang Sehat: 4 mA (0%)  ────────►  20 mA (100%)</text>

        <rect x="530" y="42" width="110" height="32" fill="#fee2e2" stroke="#b91c1c"/>
        <text x="585" y="62" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b91c1c">&gt;21 mA (Short)</text>

        <text x="150" y="91" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">4 mA (${v.rawMin})</text>
        <text x="340" y="91" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">12 mA (${Math.round((v.rawMin + v.rawMax) / 2)})</text>
        <text x="530" y="91" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#334155">20 mA (${v.rawMax})</text>

        <text x="340" y="116" text-anchor="middle" font-size="9.8" font-weight="600" fill="#0b5c8e">Alur: Arus mA ──► ADC Raw (${v.addr.analogIn(0)}) ──► Cek NAMUR ──► Scaling % ──► Filter Halus</text>
      </svg>
    `;
  }

  if (moduleId === 'm7b') {
    return `
      <svg viewBox="0 0 680 142" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">DIAGRAM LOOP TERTUTUP PID (CLOSED-LOOP FEEDBACK CONTROL)</text>
        <rect x="20" y="54" width="94" height="36" rx="5" fill="#fef3c7" stroke="#b45309"/>
        <text x="67" y="70" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b45309">Setpoint (SP)</text>
        <text x="67" y="83" text-anchor="middle" font-size="8.5" fill="#78350f">Target: 55%</text>

        <line x1="114" y1="72" x2="152" y2="72" stroke="#334155" stroke-width="2"/>
        <circle cx="166" cy="72" r="14" fill="#fff" stroke="#334155" stroke-width="2"/>
        <text x="166" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">±</text>

        <line x1="180" y1="72" x2="225" y2="72" stroke="#0b5c8e" stroke-width="2"/>
        <text x="202" y="65" text-anchor="middle" font-size="8.5" font-weight="700" fill="#b91c1c">Error</text>

        <rect x="225" y="48" width="142" height="48" rx="6" fill="#0f172a"/>
        <text x="296" y="68" text-anchor="middle" font-size="10" font-weight="700" fill="#f8fafc">Kontroler PI / PID</text>
        <text x="296" y="84" text-anchor="middle" font-size="8.8" fill="#38bdf8">Kp · Ki · Bumpless</text>

        <line x1="367" y1="72" x2="416" y2="72" stroke="#15803d" stroke-width="2"/>
        <text x="391" y="65" text-anchor="middle" font-size="8.5" font-weight="700" fill="#15803d">CV %</text>

        <rect x="416" y="54" width="112" height="36" rx="5" fill="#dcfce7" stroke="#15803d"/>
        <text x="472" y="70" text-anchor="middle" font-size="9.5" font-weight="700" fill="#15803d">Valve / VFD</text>
        <text x="472" y="83" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#14532d">${v.addr.analogOut(0)}</text>

        <line x1="528" y1="72" x2="558" y2="72" stroke="#334155" stroke-width="2"/>
        <rect x="558" y="54" width="102" height="36" rx="5" fill="#e6f2fa" stroke="#0b5c8e"/>
        <text x="609" y="70" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">Sump TK-201</text>
        <text x="609" y="83" text-anchor="middle" font-size="8.5" fill="#334155">Proses Aktual</text>

        <!-- Feedback loop line -->
        <path d="M 609 90 L 609 122 L 166 122 L 166 86" fill="none" stroke="#0b5c8e" stroke-width="1.8" stroke-dasharray="5 3"/>
        <polygon points="162,91 166,85 170,91" fill="#0b5c8e"/>
        <text x="390" y="117" text-anchor="middle" font-size="9" font-weight="700" fill="#0b5c8e">◄── Umpan Balik Sensor PV (${v.addr.analogIn(0)} LT-201) ──</text>
      </svg>
    `;
  }

  if (moduleId === 'm4b') {
    return `
      <svg viewBox="0 0 680 156" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">PERBEDAAN PERMISSIVE vs PROCESS INTERLOCK vs SAFETY TRIP</text>
        <rect x="22" y="34" width="198" height="106" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.6"/>
        <text x="121" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">1. PERMISSIVE</text>
        <text x="121" y="72" text-anchor="middle" font-size="9" fill="#334155">Cek HANYA saat Start</text>
        <text x="121" y="88" text-anchor="middle" font-size="9" fill="#334155">Hilang saat jalan → TETAP RUN</text>
        <text x="121" y="108" text-anchor="middle" font-size="8.8" font-weight="700" fill="#0b5c8e">Contoh: Level Sump ≥ 40%</text>
        <text x="121" y="124" text-anchor="middle" font-size="8.5" fill="#475569">Posisi: Seri tombol Start</text>

        <rect x="241" y="34" width="198" height="106" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="340" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400e">2. PROCESS INTERLOCK</text>
        <text x="340" y="72" text-anchor="middle" font-size="9" fill="#334155">Cek TERUS saat jalan</text>
        <text x="340" y="88" text-anchor="middle" font-size="9" fill="#334155">Hilang saat jalan → STOP</text>
        <text x="340" y="108" text-anchor="middle" font-size="8.8" font-weight="700" fill="#b45309">Contoh: Hilir CV-102 / Seal Water</text>
        <text x="340" y="124" text-anchor="middle" font-size="8.5" fill="#475569">Posisi: Jalur utama koil</text>

        <rect x="460" y="34" width="198" height="106" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
        <text x="559" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991b1b">3. SAFETY TRIP (LATCH)</text>
        <text x="559" y="72" text-anchor="middle" font-size="9" fill="#334155">Stop Seketika + TERKUNCI</text>
        <text x="559" y="88" text-anchor="middle" font-size="9" fill="#334155">Wajib tombol RESET</text>
        <text x="559" y="108" text-anchor="middle" font-size="8.8" font-weight="700" fill="#dc2626">Contoh: E-Stop, Overload, Temp HH</text>
        <text x="559" y="124" text-anchor="middle" font-size="8.5" fill="#475569">Posisi: Jalur utama + Latch</text>
      </svg>
    `;
  }

  if (moduleId === 'm6b') {
    return `
      <svg viewBox="0 0 680 154" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">URUTAN AUTO SEQUENCE: START HILIR→HULU &amp; NORMAL STOP PURGE</text>
        ${[
          { x: 20, t: 'STEP 0', s: 'IDLE', bg: '#f1f5f9', bd: '#64748b' },
          { x: 130, t: 'STEP 10', s: 'Sirine 3s', bg: '#fef3c7', bd: '#b45309' },
          { x: 240, t: 'STEP 20', s: 'CV-102 Hilir', bg: '#dcfce7', bd: '#16a34a' },
          { x: 350, t: 'STEP 30', s: 'CV-101 Hulu', bg: '#dcfce7', bd: '#16a34a' },
          { x: 460, t: 'STEP 40', s: 'Feeder ON', bg: '#dbeafe', bd: '#0b5c8e' },
          { x: 570, t: 'STEP 50', s: 'Purge Stop', bg: '#fee2e2', bd: '#dc2626' },
        ].map((b, idx) => `
          <rect x="${b.x}" y="42" width="90" height="52" rx="6" fill="${b.bg}" stroke="${b.bd}" stroke-width="1.6"/>
          <text x="${b.x + 45}" y="62" text-anchor="middle" font-size="9.5" font-weight="700" fill="${b.bd}">${b.t}</text>
          <text x="${b.x + 45}" y="79" text-anchor="middle" font-size="9" fill="#334155">${b.s}</text>
          ${idx < 5 ? `<line x1="${b.x + 90}" y1="68" x2="${b.x + 110}" y2="68" stroke="#475569" stroke-width="2"/><polygon points="${b.x + 106},64 ${b.x + 112},68 ${b.x + 106},72" fill="#475569"/>` : ''}
        `).join('')}
        <path d="M 615 94 L 615 124 L 65 124 L 65 94" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5 3"/>
        <text x="340" y="140" text-anchor="middle" font-size="9.5" font-weight="600" fill="#475569">Setelah Purge Timer selesai (belt kosong) → kembali ke STEP 0 (IDLE). E-Stop langsung paksa STEP 0!</text>
      </svg>
    `;
  }

  if (moduleId === 'm9') {
    return `
      <svg viewBox="0 0 680 162" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">3 EKOSISTEM UTAMA PROCESS PLANT TAMBANG: ALLEN-BRADLEY · ABB · YOKOGAWA</text>
        <rect x="20" y="34" width="202" height="112" rx="6" fill="#fee2e2" stroke="#b91c1c" stroke-width="1.6"/>
        <text x="121" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#991b1b">Allen-Bradley (Rockwell)</text>
        <text x="121" y="72" text-anchor="middle" font-size="9" fill="#334155">ControlLogix / GuardLogix</text>
        <text x="121" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#7f1d1d">Local:1:I.Data.0 · AOI</text>
        <text x="121" y="106" text-anchor="middle" font-size="8.8" font-weight="700" fill="#991b1b">IDE: Studio 5000</text>
        <text x="121" y="124" text-anchor="middle" font-size="8.5" fill="#475569">EtherNet/IP (CIP) · DLR Ring</text>

        <rect x="239" y="34" width="202" height="112" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.6"/>
        <text x="340" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0b5c8e">ABB (PLC &amp; DCS 800xA)</text>
        <text x="340" y="72" text-anchor="middle" font-size="9" fill="#334155">AC500 (PLC) · AC 800M (DCS)</text>
        <text x="340" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#0c4a6e">%IX0.0 / %QX0.0 · S800 I/O</text>
        <text x="340" y="106" text-anchor="middle" font-size="8.8" font-weight="700" fill="#0b5c8e">Automation / Control Builder M</text>
        <text x="340" y="124" text-anchor="middle" font-size="8.5" fill="#475569">PROFINET · PROFIBUS · MMS</text>

        <rect x="458" y="34" width="202" height="112" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="559" y="54" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400e">Yokogawa (PLC &amp; DCS)</text>
        <text x="559" y="72" text-anchor="middle" font-size="9" fill="#334155">FA-M3 · CENTUM VP · ProSafe</text>
        <text x="559" y="88" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#78350f">X00001 / Y00001 / I00001</text>
        <text x="559" y="106" text-anchor="middle" font-size="8.8" font-weight="700" fill="#92400e">WideField3 · CENTUM VP</text>
        <text x="559" y="124" text-anchor="middle" font-size="8.5" fill="#475569">Vnet/IP · Modbus · HART · FF</text>
      </svg>
    `;
  }

  if (moduleId === 'd1') {
    return `
      <svg viewBox="0 0 680 172" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">ARSITEKTUR DCS PROCESS PLANT REDUNDAN (CENTUM VP · 800xA · PLANTPAX)</text>
        <!-- Operator & Engineering Layer -->
        <rect x="60" y="30" width="230" height="32" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.5"/>
        <text x="175" y="50" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">Operator Station (HIS / 800xA / FTView)</text>
        <rect x="390" y="30" width="230" height="32" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.5"/>
        <text x="505" y="50" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0b5c8e">Engineering Station (AD Suite / CBM / Studio 5000)</text>

        <!-- Dual Control Network -->
        <line x1="175" y1="62" x2="175" y2="82" stroke="#0b5c8e" stroke-width="2"/>
        <line x1="505" y1="62" x2="505" y2="82" stroke="#0b5c8e" stroke-width="2"/>
        <line x1="40" y1="80" x2="640" y2="80" stroke="#16a34a" stroke-width="2.4"/>
        <line x1="40" y1="88" x2="640" y2="88" stroke="#0b5c8e" stroke-width="2.4" stroke-dasharray="6 3"/>
        <text x="340" y="75" text-anchor="middle" font-size="8.8" font-weight="700" fill="#15803d">Jaringan Kontrol Redundan (Vnet/IP Bus A+B / RNRP / EtherNet/IP DLR)</text>

        <!-- Dual Redundant Controller -->
        <line x1="210" y1="88" x2="210" y2="106" stroke="#16a34a" stroke-width="2"/>
        <line x1="470" y1="88" x2="470" y2="106" stroke="#16a34a" stroke-width="2"/>
        <rect x="80" y="106" width="260" height="36" rx="6" fill="#dcfce7" stroke="#15803d" stroke-width="1.6"/>
        <text x="210" y="122" text-anchor="middle" font-size="9.5" font-weight="700" fill="#14532d">Controller Redundan (CPU A + CPU B)</text>
        <text x="210" y="135" text-anchor="middle" font-size="8.5" fill="#166534">FCS / AC 800M / ControlLogix (Hot Standby)</text>

        <rect x="360" y="106" width="240" height="36" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="480" y="122" text-anchor="middle" font-size="9.5" font-weight="700" fill="#92400e">Remote I/O (N-IO / S800 / 1756)</text>
        <text x="480" y="135" text-anchor="middle" font-size="8.5" fill="#78350f">DI/DO 24V · AI/AO 4–20 mA + HART</text>

        <text x="340" y="160" text-anchor="middle" font-size="9" font-weight="600" fill="#475569">Blok Standar: PVI / PID / ST16 (Yokogawa) · Control Module (ABB) · P_Motor / P_PIDE (PlantPAx)</text>
      </svg>
    `;
  }

  if (moduleId === 'd2') {
    return `
      <svg viewBox="0 0 680 164" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
        <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">3 STANDAR UTAMA DCS: ISA-101 (HMI) · IEC 62682 (ALARM) · IEC 61511 (BPCS vs SIS)</text>
        <rect x="20" y="34" width="202" height="114" rx="6" fill="#f1f5f9" stroke="#475569" stroke-width="1.6"/>
        <text x="121" y="54" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">ISA-101 (IEC 63303)</text>
        <text x="121" y="72" text-anchor="middle" font-size="9" fill="#334155">High-Performance HMI</text>
        <text x="121" y="88" text-anchor="middle" font-size="8.5" fill="#475569">Normal = Abu-abu tenang</text>
        <text x="121" y="104" text-anchor="middle" font-size="8.5" font-weight="700" fill="#dc2626">Warna cerah = HANYA Alarm</text>
        <text x="121" y="122" text-anchor="middle" font-size="8.5" fill="#475569">Hirarki: L1 → L2 → L3 → L4</text>

        <rect x="239" y="34" width="202" height="114" rx="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/>
        <text x="340" y="54" text-anchor="middle" font-size="10" font-weight="700" fill="#92400e">IEC 62682 (ISA-18.2)</text>
        <text x="340" y="72" text-anchor="middle" font-size="9" fill="#334155">Alarm Management</text>
        <text x="340" y="88" text-anchor="middle" font-size="8.5" fill="#78350f">Philosophy &amp; Rationalization</text>
        <text x="340" y="104" text-anchor="middle" font-size="8.5" font-weight="700" fill="#b45309">Target: ~1 alarm / 10 mnt</text>
        <text x="340" y="122" text-anchor="middle" font-size="8.5" fill="#78350f">Cegah Alarm Flood &amp; Chattering</text>

        <rect x="458" y="34" width="202" height="114" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
        <text x="559" y="54" text-anchor="middle" font-size="10" font-weight="700" fill="#991b1b">IEC 61511 (BPCS vs SIS)</text>
        <text x="559" y="72" text-anchor="middle" font-size="9" fill="#334155">Functional Safety (SIL 1–3)</text>
        <text x="559" y="88" text-anchor="middle" font-size="8.5" fill="#7f1d1d">SIS Terpisah dari DCS Produksi</text>
        <text x="559" y="104" text-anchor="middle" font-size="8.5" font-weight="700" fill="#991b1b">ProSafe-RS · AC 800M HI</text>
        <text x="559" y="122" text-anchor="middle" font-size="8.5" fill="#7f1d1d">AB GuardLogix → Safe State</text>
      </svg>
    `;
  }

  // m8: Industrial Network Topology
  return `
    <svg viewBox="0 0 680 148" style="width:100%;height:auto;display:block;background:#fafcfe;border:1px solid var(--border-strong);border-radius:6px;">
      <text x="340" y="19" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">TOPOLOGI JARINGAN KOMUNIKASI PROCESS PLANT &amp; HEARTBEAT</text>
      <rect x="145" y="30" width="160" height="34" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.5"/>
      <text x="225" y="51" text-anchor="middle" font-size="10" font-weight="700" fill="#0b5c8e">SCADA / HMI / Historian</text>
      <rect x="375" y="30" width="160" height="34" rx="6" fill="#e6f2fa" stroke="#0b5c8e" stroke-width="1.5"/>
      <text x="455" y="51" text-anchor="middle" font-size="10" font-weight="700" fill="#0b5c8e">Laptop Engineering</text>

      <line x1="225" y1="64" x2="290" y2="82" stroke="#0b5c8e" stroke-width="1.8"/>
      <line x1="455" y1="64" x2="390" y2="82" stroke="#0b5c8e" stroke-width="1.8"/>
      <text x="225" y="79" font-size="8.5" fill="#475569" text-anchor="middle">OPC UA :4840</text>
      <text x="462" y="79" font-size="8.5" fill="#475569" text-anchor="middle">TCP/IP Subnet</text>

      <rect x="220" y="82" width="240" height="22" rx="4" fill="#0f172a"/>
      <text x="340" y="97" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f8fafc">Industrial Managed Switch (VLAN OT)</text>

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

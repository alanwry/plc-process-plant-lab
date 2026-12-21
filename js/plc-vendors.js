/**
 * Multi-PLC Addressing Registry
 * Mendukung: Mitsubishi, Siemens, Omron, Schneider, dan Allen-Bradley
 * Semua fungsi helper mengembalikan notasi alamat sesuai platform PLC aktif.
 */

export const PLC_VENDORS = {
  mitsubishi: {
    id: 'mitsubishi',
    name: 'Mitsubishi MELSEC',
    shortName: 'Mitsubishi',
    series: 'FX3U / FX5U / iQ-R',
    ide: 'GX Works2 / GX Works3',
    inputPrefix: 'X',
    outputPrefix: 'Y',
    memPrefix: 'M',
    timerPrefix: 'T',
    counterPrefix: 'C',
    analogNote: 'Resolusi standar modul analog FX5U/iQ-R umumnya 0 – 4000 (atau 0 – 16000 / 32000 pada iQ-R).',
    rawMin: 0,
    rawMax: 4000,
    rawLabel: '0 – 4000 (D-Register)',
    addr: {
      input: (i) => `X${i.toString(8).toUpperCase()}`, // Mitsubishi uses octal for X/Y on FX
      output: (i) => `Y${i.toString(8).toUpperCase()}`,
      mem: (i) => `M${i}`,
      timer: (i) => `T${i}`,
      counter: (i) => `C${i}`,
      analogIn: (i) => `D${100 + i * 2}`,
      analogOut: (i) => `D${200 + i * 2}`,
      word: (i) => `D${i}`,
    },
    quickRef: {
      di: 'X0, X1, ... X7, X10 (Oktal)',
      do: 'Y0, Y1, ... Y7, Y10 (Oktal)',
      mem: 'M0, M1, M100',
      timer: 'T0 K50 (basis 100 ms = 5 dtk)',
      counter: 'C0 K10',
      word: 'D0, D100 (16-bit)',
      ai: 'D100 / RD32AD',
      protocol: 'CC-Link / MELSEC / Modbus TCP',
    },
    timerPresetText: (sec) => `K${Math.round(sec * 10)}`,
    note: 'Pada seri Mitsubishi FX, alamat X dan Y memakai bilangan oktal (tidak ada X8/X9, langsung lompat dari X7 ke X10).',
  },

  siemens: {
    id: 'siemens',
    name: 'Siemens SIMATIC',
    shortName: 'Siemens',
    series: 'S7-1200 / S7-1500',
    ide: 'TIA Portal',
    inputPrefix: 'I',
    outputPrefix: 'Q',
    memPrefix: 'M',
    timerPrefix: 'IEC_Timer',
    counterPrefix: 'IEC_Counter',
    analogNote: 'Standar S7 analog card untuk 4–20 mA adalah 0 – 27648 (nilai > 32511 = overflow, < -4864 = wire break).',
    rawMin: 0,
    rawMax: 27648,
    rawLabel: '0 – 27648 (IW Word)',
    addr: {
      input: (i) => `I${Math.floor(i / 8)}.${i % 8}`,
      output: (i) => `Q${Math.floor(i / 8)}.${i % 8}`,
      mem: (i) => `M${Math.floor(i / 8)}.${i % 8}`,
      timer: (i) => `TON_${i + 1}`,
      counter: (i) => `CTU_${i + 1}`,
      analogIn: (i) => `IW${64 + i * 2}`,
      analogOut: (i) => `QW${64 + i * 2}`,
      word: (i) => `MW${i * 2}`,
    },
    quickRef: {
      di: 'I0.0, I0.1, ... I0.7, I1.0',
      do: 'Q0.0, Q0.1, ... Q0.7, Q1.0',
      mem: 'M0.0 atau DB1.DBX0.0',
      timer: 'TON_1 (PT := T#5s)',
      counter: 'CTU_1 (PV := 10)',
      word: 'MW10 / DB1.DBW0',
      ai: 'IW64 (0–27648)',
      protocol: 'PROFINET / PROFIBUS / Modbus TCP',
    },
    timerPresetText: (sec) => `T#${sec}s`,
    note: 'Siemens memakai format Byte.Bit (mis. I0.0–I0.7 lalu I1.0). Di TIA Portal modern, praktik terbaiknya menggunakan Symbolic Tag + Data Block (DB).',
  },

  omron: {
    id: 'omron',
    name: 'Omron SYSMAC',
    shortName: 'Omron',
    series: 'CP1E / CP2E / CJ2M / NX',
    ide: 'CX-Programmer / Sysmac Studio',
    inputPrefix: '0.',
    outputPrefix: '100.',
    memPrefix: 'W',
    timerPrefix: 'TIM',
    counterPrefix: 'CNT',
    analogNote: 'Modul analog CP/CJ umumnya memiliki rentang 0 – 4000 atau 0 – 8000 (BCD/BIN tergantung konfigurasi).',
    rawMin: 0,
    rawMax: 4000,
    rawLabel: '0 – 4000 (CIO/D)',
    addr: {
      input: (i) => `${Math.floor(i / 16)}.${String(i % 16).padStart(2, '0')}`,
      output: (i) => `${100 + Math.floor(i / 16)}.${String(i % 16).padStart(2, '0')}`,
      mem: (i) => `W${Math.floor(i / 16)}.${String(i % 16).padStart(2, '0')}`,
      timer: (i) => `TIM${String(i).padStart(3, '0')}`,
      counter: (i) => `CNT${String(i).padStart(3, '0')}`,
      analogIn: (i) => `D${100 + i}`,
      analogOut: (i) => `D${200 + i}`,
      word: (i) => `D${i}`,
    },
    quickRef: {
      di: '0.00, 0.01, ... 0.15',
      do: '100.00, 100.01, ... 100.15',
      mem: 'W0.00, W0.01 (Work Area)',
      timer: 'TIM000 #50 (basis 100 ms = 5 dtk)',
      counter: 'CNT000 #10',
      word: 'D0, D100 (Data Memory)',
      ai: 'CIO 2000 / D100',
      protocol: 'EtherNet/IP / FINS / Modbus',
    },
    timerPresetText: (sec) => `#${Math.round(sec * 10)}`,
    note: 'Pada CX-Programmer klasik (CP/CJ), input ada di area CIO 0.xx dan output di CIO 100.xx. Nilai preset timer memakai tanda pagar # (BCD).',
  },

  schneider: {
    id: 'schneider',
    name: 'Schneider Modicon',
    shortName: 'Schneider',
    series: 'M221 / M241 / M580',
    ide: 'EcoStruxure Machine Expert',
    inputPrefix: '%I',
    outputPrefix: '%Q',
    memPrefix: '%M',
    timerPrefix: '%TM',
    counterPrefix: '%C',
    analogNote: 'Pada Modicon M221/M241, nilai analog 4–20 mA default adalah 0 – 10000 (atau 0 – 4095 tergantung resolusi 12-bit).',
    rawMin: 0,
    rawMax: 10000,
    rawLabel: '0 – 10000 (%IW)',
    addr: {
      input: (i) => `%I0.${i}`,
      output: (i) => `%Q0.${i}`,
      mem: (i) => `%M${i}`,
      timer: (i) => `%TM${i}`,
      counter: (i) => `%C${i}`,
      analogIn: (i) => `%IW1.${i}`,
      analogOut: (i) => `%QW1.${i}`,
      word: (i) => `%MW${i}`,
    },
    quickRef: {
      di: '%I0.0, %I0.1, %I0.2',
      do: '%Q0.0, %Q0.1, %Q0.2',
      mem: '%M0, %M1, %M10',
      timer: '%TM0 (PT := 5s)',
      counter: '%C0 (PV := 10)',
      word: '%MW0, %MW10',
      ai: '%IW1.0 (0–10000)',
      protocol: 'Modbus TCP / EtherNet/IP / CANopen',
    },
    timerPresetText: (sec) => `${sec}s`,
    note: 'Schneider mengikuti standar IEC 61131-3 dengan awalan tanda persen (%) pada alamat langsung seperti %I, %Q, %M, %MW.',
  },

  allen_bradley: {
    id: 'allen_bradley',
    name: 'Allen-Bradley Logix',
    shortName: 'Allen-Bradley',
    series: 'ControlLogix / CompactLogix',
    ide: 'Studio 5000 (RSLogix 5000)',
    inputPrefix: 'Local:1:I',
    outputPrefix: 'Local:2:O',
    memPrefix: 'Tag',
    timerPrefix: 'TON_',
    counterPrefix: 'CTU_',
    analogNote: 'Di ControlLogix/CompactLogix, kartu analog bisa diskalakan langsung di konfigurasi modul (mis. 4000–20000 atau langsung 0–100.0%).',
    rawMin: 4000,
    rawMax: 20000,
    rawLabel: '4000 – 20000 (REAL/INT)',
    addr: {
      input: (i) => `Local:1:I.Data.${i}`,
      output: (i) => `Local:2:O.Data.${i}`,
      mem: (i) => `B_Internal_${i}`,
      timer: (i) => `TON_Seq_${i}`,
      counter: (i) => `CTU_Cnt_${i}`,
      analogIn: (i) => `Local:3:I.Ch${i}Data`,
      analogOut: (i) => `Local:4:O.Ch${i}Data`,
      word: (i) => `DINT_Reg_${i}`,
    },
    quickRef: {
      di: 'Local:1:I.Data.0',
      do: 'Local:2:O.Data.0',
      mem: 'Tag BOOL (mis. Pump1_RunCmd)',
      timer: 'TON_StartDelay (PRE := 5000 ms)',
      counter: 'CTU_Batch (PRE := 10)',
      word: 'DINT / REAL Tag (mis. TK201_Level)',
      ai: 'Local:3:I.Ch0Data',
      protocol: 'EtherNet/IP (CIP)',
    },
    timerPresetText: (sec) => `${Math.round(sec * 1000)} ms`,
    note: 'Sangat umum di tambang besar seperti PT Amman Mineral! ControlLogix menggunakan Tag-Based Addressing, dan preset Timer selalu dalam milidetik (ms).',
  },
};

export function getVendor(vendorId) {
  return PLC_VENDORS[vendorId] || PLC_VENDORS.mitsubishi;
}

/**
 * Mengganti placeholder token {{IN:0}}, {{OUT:0}}, {{MEM:0}}, {{TMR:0}}, {{CNT:0}}, {{AI:0}}, {{AO:0}}, {{W:0}}
 * menjadi alamat asli sesuai vendor yang dipilih.
 */
export function resolveAddrTokens(text, vendorId) {
  const v = getVendor(vendorId);
  return String(text)
    .replace(/\{\{IN:(\d+)\}\}/g, (_, n) => v.addr.input(Number(n)))
    .replace(/\{\{OUT:(\d+)\}\}/g, (_, n) => v.addr.output(Number(n)))
    .replace(/\{\{MEM:(\d+)\}\}/g, (_, n) => v.addr.mem(Number(n)))
    .replace(/\{\{TMR:(\d+)\}\}/g, (_, n) => v.addr.timer(Number(n)))
    .replace(/\{\{CNT:(\d+)\}\}/g, (_, n) => v.addr.counter(Number(n)))
    .replace(/\{\{AI:(\d+)\}\}/g, (_, n) => v.addr.analogIn(Number(n)))
    .replace(/\{\{AO:(\d+)\}\}/g, (_, n) => v.addr.analogOut(Number(n)))
    .replace(/\{\{W:(\d+)\}\}/g, (_, n) => v.addr.word(Number(n)))
    .replace(/\{\{TP:([\d.]+)\}\}/g, (_, s) => v.timerPresetText(Number(s)));
}

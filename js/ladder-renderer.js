/**
 * Authentic Multi-Platform Ladder Diagram SVG Renderer
 * Menyesuaikan bentuk simbol kontak, koil, SET/RST, Timer, Counter, dan Blok Instruksi
 * agar menyerupai tampilan asli IDE masing-masing platform:
 * - Allen-Bradley (Studio 5000 / RSLogix): ] [ , ]/[ , [ONS] , (L)/(U) , Box EN/DN
 * - Mitsubishi (GX Developer / GX Works2 / GX Works3): |↑|, ( Y0 ), [SET]/[RST], ( T0 K50 )
 * - Siemens (TIA Portal / STEP 7): |P|, (S)/(R), IEC Box header biru + pin IN/Q
 * - Omron (CX-Programmer vs Sysmac Studio): [TIM #50] / [RSET] vs IEC Box
 * - ABB (Automation Builder / CBM), Schneider (EcoStruxure), Yokogawa (WideField3)
 */

const COLORS = {
  rail: '#1e293b',
  wireOff: '#64748b',
  wireOn: '#16a34a',
  addr: '#0b5c8e',
  addrOn: '#15803d',
  label: '#334155',
  rungNum: '#64748b',
  boxBg: '#ffffff',
  boxBgOn: '#dcfce7',
  boxBorder: '#334155',
  boxBorderOn: '#16a34a',
  forceBg: '#f59e0b',
  forceText: '#ffffff',
};

const BLOCK_TYPES = new Set([
  'TON', 'TOF', 'TP', 'CTU', 'CTD', 'CMP', 'MOV', 'ADD', 'VFD',
  'COMM_RD', 'COMM_WR', 'MB_CLIENT', 'MB_WRITE', 'MSG_RD', 'MSG_WR',
  'ETH_MOD_RD', 'ETH_MOD_WR', 'MB_RD', 'MB_WR', 'MODBUS_RD', 'MODBUS_WR',
  'NX_MB_RD', 'NX_MB_WR', 'READ_VAR', 'WRITE_VAR',
]);

let currentStyle = { vendorId: 'mitsubishi', ideId: 'gxworks3' };

export function setLadderRenderStyle(vendorId, ideId = '') {
  currentStyle = { vendorId: vendorId || 'mitsubishi', ideId: ideId || '' };
}

export function getLadderRenderStyle() {
  return { ...currentStyle };
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getStyleMode(style) {
  const v = style.vendorId || 'mitsubishi';
  const ide = style.ideId || '';
  if (v === 'allen_bradley') return { kind: 'ab', badge: 'Allen-Bradley (] [ · (L)/(U) · EN/DN)' };
  if (v === 'mitsubishi') {
    const isClassic = ide === 'gxdev' || ide === 'gxworks2';
    return { kind: isClassic ? 'mitsu_classic' : 'mitsu_gx3', badge: isClassic ? 'Mitsubishi GX Dev/Works2 (|↑| · [SET] · (T0 K))' : 'Mitsubishi GX Works3 (|↑| · [SET]/[RST] · FBD/LD)' };
  }
  if (v === 'siemens') return { kind: 'siemens', badge: 'Siemens TIA Portal (|P| · (S)/(R) · IEC IN/Q)' };
  if (v === 'omron') {
    const isCx = ide === 'cxp';
    return { kind: isCx ? 'omron_cx' : 'iec', badge: isCx ? 'Omron CX-Programmer (|↑| · [TIM #] · [RSET])' : 'Omron Sysmac Studio (IEC 61131-3 IN/Q)' };
  }
  if (v === 'yokogawa') return { kind: 'yokogawa', badge: 'Yokogawa WideField3 (|↑| · [TMR]/[CNT])' };
  if (v === 'abb') return { kind: 'iec', badge: 'ABB Automation Builder / CBM (IEC 61131-3)' };
  if (v === 'schneider') return { kind: 'iec', badge: 'Schneider EcoStruxure (IEC 61131-3)' };
  return { kind: 'iec', badge: 'IEC 61131-3 Standard' };
}

function drawForceBadge(cx, y) {
  return `
    <rect x="${cx + 15}" y="${y - 28}" width="24" height="12" rx="3" fill="${COLORS.forceBg}" />
    <text x="${cx + 27}" y="${y - 19.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" fill="${COLORS.forceText}">FRC</text>
  `;
}

function drawContact(x, y, el, energized, mode) {
  const stroke = energized ? COLORS.wireOn : COLORS.wireOff;
  const sw = energized ? 2.6 : 2;
  const addrColor = energized ? COLORS.addrOn : COLORS.addr;
  const gap = 15;
  const halfH = 11;
  const cx = x + 35;
  let parts = '';

  // Allen-Bradley One-Shot [ONS] renders as square instruction brackets
  if (mode.kind === 'ab' && (el.type === 'POS' || el.type === 'NEG')) {
    parts += `<line x1="${x}" y1="${y}" x2="${x + 17}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<line x1="${x + 53}" y1="${y}" x2="${x + 70}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<path d="M ${x + 22} ${y - 10} L ${x + 17} ${y - 10} L ${x + 17} ${y + 10} L ${x + 22} ${y + 10}" fill="none" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<path d="M ${x + 48} ${y - 10} L ${x + 53} ${y - 10} L ${x + 53} ${y + 10} L ${x + 48} ${y + 10}" fill="none" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<text x="${cx}" y="${y + 3.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${addrColor}">${el.type === 'POS' ? 'ONS' : 'OSF'}</text>`;
  } else {
    // Lead in & lead out wires
    parts += `<line x1="${x}" y1="${y}" x2="${x + 27}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<line x1="${x + 27 + gap}" y1="${y}" x2="${x + 70}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;

    if (energized) {
      parts += `<rect x="${x + 28}" y="${y - halfH + 1}" width="${gap - 2}" height="${halfH * 2 - 2}" fill="#22c55e" fill-opacity="0.2" />`;
    }

    if (mode.kind === 'ab') {
      // Allen-Bradley inward square brackets ] [
      parts += `<path d="M ${x + 23} ${y - halfH} L ${x + 27} ${y - halfH} L ${x + 27} ${y + halfH} L ${x + 23} ${y + halfH}" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
      parts += `<path d="M ${x + 27 + gap + 4} ${y - halfH} L ${x + 27 + gap} ${y - halfH} L ${x + 27 + gap} ${y + halfH} L ${x + 27 + gap + 4} ${y + halfH}" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
    } else {
      // IEC / Mitsubishi / Siemens / Omron / Yokogawa vertical bars | |
      parts += `<line x1="${x + 27}" y1="${y - halfH}" x2="${x + 27}" y2="${y + halfH}" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
      parts += `<line x1="${x + 27 + gap}" y1="${y - halfH}" x2="${x + 27 + gap}" y2="${y + halfH}" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
    }

    if (el.type === 'NC') {
      parts += `<line x1="${x + 30}" y1="${y + halfH - 1}" x2="${x + 27 + gap - 3}" y2="${y - halfH + 1}" stroke="${stroke}" stroke-width="${sw}" />`;
    } else if (el.type === 'POS' || el.type === 'NEG') {
      const useArrow = mode.kind.startsWith('mitsu') || mode.kind === 'omron_cx' || mode.kind === 'yokogawa';
      const ch = useArrow ? (el.type === 'POS' ? '↑' : '↓') : (el.type === 'POS' ? 'P' : 'N');
      parts += `<text x="${cx}" y="${y + 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="${addrColor}">${ch}</text>`;
    }
  }

  const addrStr = String(el.addr || '');
  const addrFs = addrStr.length > 13 ? 8.2 : 10;
  parts += `<text x="${cx}" y="${y - 16}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${addrFs}" font-weight="700" fill="${addrColor}">${escapeXml(addrStr)}</text>`;
  if (el.forced) parts += drawForceBadge(cx, y);
  if (el.label) {
    parts += `<text x="${cx}" y="${y + 23}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="${COLORS.label}">${escapeXml(el.label)}</text>`;
  }
  return parts;
}

function drawCoil(x, y, el, energized, mode) {
  const stroke = energized ? COLORS.wireOn : COLORS.wireOff;
  const sw = energized ? 2.6 : 2;
  const addrColor = energized ? COLORS.addrOn : COLORS.addr;
  const cx = x + 36;
  let parts = '';

  // Mitsubishi & Omron CX-Programmer use square instruction brackets [SET Y0] / [RST Y0] / [RSET]
  const useBracketSetRst = (mode.kind.startsWith('mitsu') || mode.kind === 'omron_cx') && (el.type === 'SET' || el.type === 'RST');
  if (useBracketSetRst) {
    const op = el.type === 'RST' && mode.kind === 'omron_cx' ? 'RSET' : el.type;
    const text = `${op} ${el.addr || ''}`.trim();
    const fs = text.length > 11 ? 8.2 : 9.2;
    parts += `<line x1="${x}" y1="${y}" x2="${x + 4}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<line x1="${x + 68}" y1="${y}" x2="${x + 72}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<rect x="${x + 4}" y="${y - 12}" width="64" height="24" rx="2" fill="${energized ? '#dcfce7' : '#ffffff'}" stroke="${stroke}" stroke-width="${sw}" />`;
    parts += `<text x="${cx}" y="${y + 3.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${fs}" font-weight="700" fill="${addrColor}">${escapeXml(text)}</text>`;
    if (el.label) {
      parts += `<text x="${cx}" y="${y + 24}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="${COLORS.label}">${escapeXml(el.label)}</text>`;
    }
    return parts;
  }

  parts += `<line x1="${x}" y1="${y}" x2="${x + 22}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
  parts += `<line x1="${x + 50}" y1="${y}" x2="${x + 72}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;

  if (energized) {
    parts += `<circle cx="${cx}" cy="${y}" r="12" fill="#22c55e" fill-opacity="0.22" />`;
  }

  if (mode.kind === 'omron_cx') {
    // Classic Omron circular coil
    parts += `<circle cx="${cx}" cy="${y}" r="12" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
  } else {
    parts += `<path d="M ${x + 26} ${y - 12} A 13 13 0 0 0 ${x + 26} ${y + 12}" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
    parts += `<path d="M ${x + 46} ${y - 12} A 13 13 0 0 1 ${x + 46} ${y + 12}" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
  }

  // Allen-Bradley uses (L) and (U) instead of (S) and (R)!
  let symbol = '';
  if (el.type === 'SET') symbol = mode.kind === 'ab' ? 'L' : 'S';
  else if (el.type === 'RST') symbol = mode.kind === 'ab' ? 'U' : 'R';
  else if (el.type === 'COIL_N') symbol = '/';
  else if (el.type === 'PLS') symbol = 'P';

  if (symbol) {
    parts += `<text x="${cx}" y="${y + 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${addrColor}">${symbol}</text>`;
  }

  const addrStr = String(el.addr || '');
  const addrFs = addrStr.length > 13 ? 8.2 : 10;
  parts += `<text x="${cx}" y="${y - 16}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${addrFs}" font-weight="700" fill="${addrColor}">${escapeXml(addrStr)}</text>`;
  if (el.label) {
    parts += `<text x="${cx}" y="${y + 23}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="${COLORS.label}">${escapeXml(el.label)}</text>`;
  }
  return parts;
}

function drawBlock(x, y, el, energized, mode) {
  const w = 96;
  const h = 48;
  const top = y - h / 2;
  const border = energized ? COLORS.boxBorderOn : COLORS.boxBorder;
  const bg = energized ? COLORS.boxBgOn : COLORS.boxBg;
  const wire = energized ? COLORS.wireOn : COLORS.wireOff;
  const sw = energized ? 2.6 : 2;
  const addrStr = String(el.addr || '');
  const addrFs = addrStr.length > 13 ? 7.4 : addrStr.length > 10 ? 8.4 : 9.4;

  // Classic Mitsubishi GX Developer/GX Works2 draws Timers/Counters as wide parentheses ( T0 K50 )
  if (mode.kind === 'mitsu_classic' && ['TON', 'TOF', 'TP', 'CTU', 'CTD'].includes(el.type)) {
    let parts = '';
    parts += `<line x1="${x}" y1="${y}" x2="${x + 12}" y2="${y}" stroke="${wire}" stroke-width="${sw}" />`;
    parts += `<line x1="${x + 100}" y1="${y}" x2="${x + 112}" y2="${y}" stroke="${wire}" stroke-width="${sw}" />`;
    if (energized) parts += `<rect x="${x + 14}" y="${y - 15}" width="84" height="30" rx="12" fill="#22c55e" fill-opacity="0.18" />`;
    parts += `<path d="M ${x + 18} ${y - 15} A 14 16 0 0 0 ${x + 18} ${y + 15}" fill="none" stroke="${border}" stroke-width="2.2" />`;
    parts += `<path d="M ${x + 94} ${y - 15} A 14 16 0 0 1 ${x + 94} ${y + 15}" fill="none" stroke="${border}" stroke-width="2.2" />`;
    parts += `<text x="${x + 56}" y="${y - 2}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${COLORS.addr}">${escapeXml(addrStr)}</text>`;
    parts += `<text x="${x + 56}" y="${y + 11}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.4" fill="${COLORS.label}">${escapeXml(el.sub || el.type)}</text>`;
    return parts;
  }

  // Omron CX-Programmer instruction box: [TIM 0000 #50] / [CNT 0000 #5]
  let titleText = el.type;
  if (mode.kind === 'omron_cx') {
    if (el.type === 'TON') titleText = 'TIM';
    else if (el.type === 'CTU') titleText = 'CNT';
  } else if (mode.kind === 'yokogawa') {
    if (el.type === 'TON') titleText = 'TMR';
    else if (el.type === 'CTU') titleText = 'CNT';
  }

  // Header tint per IDE style
  const headerFill = mode.kind === 'siemens'
    ? (energized ? '#bbf7d0' : '#dbeafe')
    : mode.kind === 'ab'
      ? (energized ? '#bbf7d0' : '#fee2e2')
      : (energized ? '#bbf7d0' : '#f1f5f9');

  let parts = '';
  parts += `<line x1="${x}" y1="${y}" x2="${x + 8}" y2="${y}" stroke="${wire}" stroke-width="${sw}" />`;
  parts += `<line x1="${x + 8 + w}" y1="${y}" x2="${x + 112}" y2="${y}" stroke="${wire}" stroke-width="${sw}" />`;
  parts += `<rect x="${x + 8}" y="${top}" width="${w}" height="${h}" rx="${mode.kind === 'ab' ? 2 : 4}" fill="${bg}" stroke="${border}" stroke-width="2" />`;
  parts += `<rect x="${x + 9}" y="${top + 1}" width="${w - 2}" height="15" rx="2" fill="${headerFill}" />`;
  parts += `<line x1="${x + 8}" y1="${top + 16}" x2="${x + 8 + w}" y2="${top + 16}" stroke="${border}" stroke-width="1" stroke-opacity="0.4" />`;
  parts += `<text x="${x + 8 + w / 2}" y="${top + 12}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="${border}">${escapeXml(titleText)}</text>`;

  // Platform-specific pin labels
  if (mode.kind === 'ab' && ['TON', 'TOF', 'TP', 'CTU', 'CTD'].includes(el.type)) {
    parts += `<text x="${x + 8 + w - 4}" y="${top + 27}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="#64748b">EN</text>`;
    parts += `<text x="${x + 8 + w - 4}" y="${top + 41}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="${energized ? '#15803d' : '#64748b'}">DN</text>`;
  } else if (mode.kind === 'siemens' || mode.kind === 'iec') {
    parts += `<text x="${x + 12}" y="${top + 27}" text-anchor="start" font-family="JetBrains Mono, monospace" font-size="6.8" fill="#64748b">IN</text>`;
    parts += `<text x="${x + 8 + w - 4}" y="${top + 27}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="6.8" fill="${energized ? '#15803d' : '#64748b'}">Q</text>`;
  }

  parts += `<text x="${x + 8 + w / 2}" y="${top + 29}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${addrFs}" font-weight="600" fill="${COLORS.addr}">${escapeXml(addrStr)}</text>`;
  parts += `<text x="${x + 8 + w / 2}" y="${top + 42}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.6" fill="${COLORS.label}">${escapeXml(el.sub || '')}</text>`;
  return parts;
}

export function renderLadderSVG(rungs, options = null) {
  const style = options || currentStyle;
  const mode = getStyleMode(style);

  const railLeft = 46;
  const railRight = 648;
  const width = 684;

  let cursorY = 18;
  const layout = rungs.map((rung) => {
    const hasBranch = (rung.elements || []).some((e) => e.type === 'BRANCH');
    const commentH = rung.comment ? 20 : 0;
    const bodyH = hasBranch ? 128 : 76;
    const startY = cursorY + commentH;
    const mainY = hasBranch ? startY + 34 : startY + 38;
    cursorY = startY + bodyH + 8;
    return { rung, startY, mainY, bodyH };
  });

  const totalH = Math.max(cursorY + 22, 102);
  let svg = `<svg class="ladder-svg" viewBox="0 0 ${width} ${totalH}" xmlns="http://www.w3.org/2000/svg">`;

  // Vertical Power Rails
  svg += `<line x1="${railLeft}" y1="10" x2="${railLeft}" y2="${totalH - 20}" stroke="${COLORS.rail}" stroke-width="3.5" />`;
  svg += `<line x1="${railRight}" y1="10" x2="${railRight}" y2="${totalH - 20}" stroke="${COLORS.rail}" stroke-width="3.5" />`;

  for (const item of layout) {
    const { rung, mainY } = item;
    const rungPower = Boolean(rung.power);

    svg += `<text x="10" y="${mainY + 4}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" fill="${COLORS.rungNum}">${escapeXml(rung.number ?? '')}</text>`;

    if (rung.comment) {
      svg += `<text x="${railLeft + 10}" y="${item.startY - 6}" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#475569">// ${escapeXml(rung.comment)}</text>`;
    }

    const elements = rung.elements || [];
    const outputEl = elements[elements.length - 1];
    const inputs = elements.slice(0, -1);

    let x = railLeft + 12;
    let flow = rung.leftRailOn !== undefined ? rung.leftRailOn : true;
    const inputStroke = flow ? COLORS.wireOn : COLORS.wireOff;
    svg += `<line x1="${railLeft}" y1="${mainY}" x2="${x}" y2="${mainY}" stroke="${inputStroke}" stroke-width="${flow ? 2.6 : 2}" />`;

    for (const el of inputs) {
      if (el.type === 'BRANCH') {
        const bTop = el.top || [];
        const bBot = el.bottom || [];
        const branchW = Math.max(bTop.length, bBot.length) * 76 + 12;
        const botY = mainY + 60;
        const topActive = el.activeTop !== undefined ? el.activeTop : rungPower;
        const botActive = el.activeBottom !== undefined ? el.activeBottom : false;
        const branchOutActive = el.activeOut !== undefined ? el.activeOut : (topActive || botActive);

        svg += `<line x1="${x}" y1="${mainY}" x2="${x}" y2="${botY}" stroke="${flow ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${flow ? 2.4 : 2}" />`;

        let tx = x + 6;
        for (const cel of bTop) {
          const isOn = cel.active !== undefined ? cel.active : topActive;
          svg += drawContact(tx, mainY, cel, isOn, mode);
          tx += 74;
        }
        svg += `<line x1="${tx}" y1="${mainY}" x2="${x + branchW}" y2="${mainY}" stroke="${topActive ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${topActive ? 2.4 : 2}" />`;

        let bx = x + 6;
        for (const cel of bBot) {
          const isOn = cel.active !== undefined ? cel.active : botActive;
          svg += drawContact(bx, botY, cel, isOn, mode);
          bx += 74;
        }
        svg += `<line x1="${bx}" y1="${botY}" x2="${x + branchW}" y2="${botY}" stroke="${botActive ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${botActive ? 2.4 : 2}" />`;
        svg += `<line x1="${x + branchW}" y1="${mainY}" x2="${x + branchW}" y2="${botY}" stroke="${branchOutActive ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${branchOutActive ? 2.4 : 2}" />`;

        x += branchW;
        flow = branchOutActive;
      } else if (BLOCK_TYPES.has(el.type)) {
        const isOn = el.active !== undefined ? el.active : rungPower;
        svg += drawBlock(x, mainY, el, isOn, mode);
        x += 112;
        flow = isOn;
      } else {
        const isOn = el.active !== undefined ? el.active : rungPower;
        svg += drawContact(x, mainY, el, isOn, mode);
        x += 70;
        flow = isOn;
      }
    }

    const isBlockOut = outputEl && BLOCK_TYPES.has(outputEl.type);
    const outW = isBlockOut ? 112 : 72;
    const outX = railRight - outW - 12;
    const wireOutOn = outputEl?.wireActive !== undefined ? outputEl.wireActive : rungPower;

    if (outX > x) {
      svg += `<line x1="${x}" y1="${mainY}" x2="${outX}" y2="${mainY}" stroke="${wireOutOn ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${wireOutOn ? 2.6 : 2}" />`;
    }

    if (outputEl) {
      const outEnergized = outputEl.active !== undefined ? outputEl.active : rungPower;
      if (isBlockOut) {
        svg += drawBlock(outX, mainY, outputEl, outEnergized, mode);
      } else {
        svg += drawCoil(outX, mainY, outputEl, outEnergized, mode);
      }
      svg += `<line x1="${outX + outW}" y1="${mainY}" x2="${railRight}" y2="${mainY}" stroke="${outEnergized ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${outEnergized ? 2.6 : 2}" />`;
    }
  }

  // Subtle IDE style footer badge
  svg += `<text x="${railRight}" y="${totalH - 5}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="8.8" fill="#64748b">Gaya Simbol: ${escapeXml(mode.badge)}</text>`;
  svg += `</svg>`;
  return svg;
}

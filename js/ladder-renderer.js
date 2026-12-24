/**
 * Reusable Ladder Diagram SVG Renderer
 * Menggambar rung PLC bergaya teknis bersih dengan indikator aliran arus (power flow),
 * mendukung branch paralel (OR / seal-in), NO/NC/POS/NEG contact, Force badge (FRC),
 * Coil, SET/RST, serta blok Timer/Counter/Komparator/Math (TON, TOF, CTU, CMP, MOV).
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

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function drawForceBadge(cx, y) {
  return `
    <rect x="${cx + 15}" y="${y - 28}" width="24" height="12" rx="3" fill="${COLORS.forceBg}" />
    <text x="${cx + 27}" y="${y - 19.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" fill="${COLORS.forceText}">FRC</text>
  `;
}

function drawContact(x, y, el, energized) {
  const stroke = energized ? COLORS.wireOn : COLORS.wireOff;
  const sw = energized ? 2.6 : 2;
  const addrColor = energized ? COLORS.addrOn : COLORS.addr;
  const gap = 15;
  const halfH = 11;

  let parts = '';
  // Lead in & lead out wires
  parts += `<line x1="${x}" y1="${y}" x2="${x + 27}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
  parts += `<line x1="${x + 27 + gap}" y1="${y}" x2="${x + 70}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;

  // Contact bars
  parts += `<line x1="${x + 27}" y1="${y - halfH}" x2="${x + 27}" y2="${y + halfH}" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
  parts += `<line x1="${x + 27 + gap}" y1="${y - halfH}" x2="${x + 27 + gap}" y2="${y + halfH}" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;

  // Highlight glow strip if active
  if (energized) {
    parts += `<rect x="${x + 28}" y="${y - halfH + 1}" width="${gap - 2}" height="${halfH * 2 - 2}" fill="#22c55e" fill-opacity="0.2" />`;
  }

  // NC diagonal slash or POS / NEG edge marker
  if (el.type === 'NC') {
    parts += `<line x1="${x + 24}" y1="${y + halfH + 1}" x2="${x + 27 + gap + 3}" y2="${y - halfH - 1}" stroke="${stroke}" stroke-width="${sw}" />`;
  } else if (el.type === 'POS' || el.type === 'NEG') {
    const ch = el.type === 'POS' ? 'P' : 'N';
    parts += `<text x="${x + 27 + gap / 2}" y="${y + 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="${stroke}">${ch}</text>`;
  }

  // Address above
  parts += `<text x="${x + 35}" y="${y - 18}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.8" font-weight="700" fill="${addrColor}">${escapeXml(el.addr)}</text>`;
  if (el.forced) {
    parts += drawForceBadge(x + 35, y);
  }
  // Tag label below
  if (el.label) {
    parts += `<text x="${x + 35}" y="${y + 24}" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="${COLORS.label}">${escapeXml(el.label)}</text>`;
  }
  return parts;
}

function drawCoil(x, y, el, energized) {
  const stroke = energized ? COLORS.wireOn : COLORS.wireOff;
  const sw = energized ? 2.6 : 2;
  const addrColor = energized ? COLORS.addrOn : COLORS.addr;
  const cx = x + 36;
  const r = 13;

  let parts = '';
  parts += `<line x1="${x}" y1="${y}" x2="${cx - r}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;
  parts += `<line x1="${cx + r}" y1="${y}" x2="${x + 72}" y2="${y}" stroke="${stroke}" stroke-width="${sw}" />`;

  if (energized) {
    parts += `<circle cx="${cx}" cy="${y}" r="${r - 1}" fill="#22c55e" fill-opacity="0.22" />`;
  }

  // Parentheses style coil ( )
  parts += `<path d="M ${cx - 8} ${y - 11} A ${r} ${r} 0 0 0 ${cx - 8} ${y + 11}" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;
  parts += `<path d="M ${cx + 8} ${y - 11} A ${r} ${r} 0 0 1 ${cx + 8} ${y + 11}" fill="none" stroke="${stroke}" stroke-width="${sw + 0.3}" />`;

  const symbol = el.type === 'SET' ? 'S' : el.type === 'RST' ? 'R' : el.type === 'COIL_N' ? '/' : el.type === 'PLS' ? 'P' : '';
  if (symbol) {
    parts += `<text x="${cx}" y="${y + 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="${stroke}">${symbol}</text>`;
  }

  parts += `<text x="${cx}" y="${y - 18}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.8" font-weight="700" fill="${addrColor}">${escapeXml(el.addr)}</text>`;
  if (el.forced) {
    parts += drawForceBadge(cx, y);
  }
  if (el.label) {
    parts += `<text x="${cx}" y="${y + 25}" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="${COLORS.label}">${escapeXml(el.label)}</text>`;
  }
  return parts;
}

function drawBlock(x, y, el, energized) {
  const w = 92;
  const h = 48;
  const top = y - h / 2;
  const border = energized ? COLORS.boxBorderOn : COLORS.boxBorder;
  const bg = energized ? COLORS.boxBgOn : COLORS.boxBg;
  const wire = energized ? COLORS.wireOn : COLORS.wireOff;

  let parts = '';
  parts += `<line x1="${x}" y1="${y}" x2="${x + 10}" y2="${y}" stroke="${wire}" stroke-width="${energized ? 2.6 : 2}" />`;
  parts += `<line x1="${x + 10 + w}" y1="${y}" x2="${x + 112}" y2="${y}" stroke="${wire}" stroke-width="${energized ? 2.6 : 2}" />`;
  parts += `<rect x="${x + 10}" y="${top}" width="${w}" height="${h}" rx="4" fill="${bg}" stroke="${border}" stroke-width="2" />`;
  parts += `<line x1="${x + 10}" y1="${top + 17}" x2="${x + 10 + w}" y2="${top + 17}" stroke="${border}" stroke-width="1" stroke-opacity="0.35" />`;
  parts += `<text x="${x + 10 + w / 2}" y="${top + 13}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="${border}">${escapeXml(el.type)}</text>`;
  const addrStr = String(el.addr || '');
  const addrFs = addrStr.length > 13 ? 7.6 : addrStr.length > 10 ? 8.6 : 9.8;
  parts += `<text x="${x + 10 + w / 2}" y="${top + 29}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${addrFs}" font-weight="600" fill="${COLORS.addr}">${escapeXml(addrStr)}</text>`;
  parts += `<text x="${x + 10 + w / 2}" y="${top + 42}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.2" fill="${COLORS.label}">${escapeXml(el.sub || '')}</text>`;
  return parts;
}

export function renderLadderSVG(rungs) {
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

  const totalH = Math.max(cursorY + 12, 92);
  let svg = `<svg class="ladder-svg" viewBox="0 0 ${width} ${totalH}" xmlns="http://www.w3.org/2000/svg">`;

  // Vertical Power Rails (L1/+24V & N/0V)
  svg += `<line x1="${railLeft}" y1="10" x2="${railLeft}" y2="${totalH - 10}" stroke="${COLORS.rail}" stroke-width="3.5" />`;
  svg += `<line x1="${railRight}" y1="10" x2="${railRight}" y2="${totalH - 10}" stroke="${COLORS.rail}" stroke-width="3.5" />`;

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
          svg += drawContact(tx, mainY, cel, isOn);
          tx += 74;
        }
        svg += `<line x1="${tx}" y1="${mainY}" x2="${x + branchW}" y2="${mainY}" stroke="${topActive ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${topActive ? 2.4 : 2}" />`;

        let bx = x + 6;
        for (const cel of bBot) {
          const isOn = cel.active !== undefined ? cel.active : botActive;
          svg += drawContact(bx, botY, cel, isOn);
          bx += 74;
        }
        svg += `<line x1="${bx}" y1="${botY}" x2="${x + branchW}" y2="${botY}" stroke="${botActive ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${botActive ? 2.4 : 2}" />`;

        svg += `<line x1="${x + branchW}" y1="${mainY}" x2="${x + branchW}" y2="${botY}" stroke="${branchOutActive ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${branchOutActive ? 2.4 : 2}" />`;

        x += branchW;
        flow = branchOutActive;
      } else if (BLOCK_TYPES.has(el.type)) {
        const isOn = el.active !== undefined ? el.active : rungPower;
        svg += drawBlock(x, mainY, el, isOn);
        x += 112;
        flow = isOn;
      } else {
        const isOn = el.active !== undefined ? el.active : rungPower;
        svg += drawContact(x, mainY, el, isOn);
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
        svg += drawBlock(outX, mainY, outputEl, outEnergized);
      } else {
        svg += drawCoil(outX, mainY, outputEl, outEnergized);
      }
      svg += `<line x1="${outX + outW}" y1="${mainY}" x2="${railRight}" y2="${mainY}" stroke="${outEnergized ? COLORS.wireOn : COLORS.wireOff}" stroke-width="${outEnergized ? 2.6 : 2}" />`;
    }
  }

  svg += `</svg>`;
  return svg;
}

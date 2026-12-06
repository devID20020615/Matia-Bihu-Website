import {
  CalendarYear,
  CalendarMonthData,
  WEEKDAYS,
  getCalendarYearData,
  toAssameseDigits,
} from '../data/assameseCalendarData';
import type { Language } from '../data/festivalData';

const A4_W = 2480; // 210mm @ 300 DPI
const A4_H = 3508; // 297mm @ 300 DPI

const COLORS = {
  paper: '#FAF5E8',
  parchment: '#F1E7D2',
  cardBg: '#FDFBF5',
  ink: '#1C100C',
  mute: '#645447',
  crimson: '#8A151E',
  gold: '#B98A2E',
  sanmilaniBg: '#F6E7BE',
  sanmilaniBorder: '#C79634',
  sankrantiBg: '#FBF0EC',
  line: 'rgba(28, 16, 12, 0.16)',
  lineStrong: 'rgba(28, 16, 12, 0.52)',
};

const FONT_SERIF = "'Cormorant Garamond', 'Noto Serif Bengali', Georgia, serif";
const FONT_SANS = "'Hanken Grotesk', 'Noto Sans Bengali', system-ui, sans-serif";
const FONT_AS = "'Noto Serif Bengali', 'Noto Sans Bengali', Georgia, serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

async function loadCommitteeLogo(customLogoUrl?: string): Promise<HTMLImageElement | null> {
  const candidates = [
    ...(customLogoUrl && customLogoUrl.trim() ? [customLogoUrl.trim()] : []),
    '/logo.png',
    '/logo.webp',
  ];

  for (const url of candidates) {
    try {
      return await loadImage(url);
    } catch {
      // Try next fallback
    }
  }
  return null;
}

function drawGamosaStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  // Warm cream base
  ctx.fillStyle = '#F5ECD8';
  ctx.fillRect(x, y, w, h);

  // Top & bottom crimson borders
  ctx.fillStyle = COLORS.crimson;
  ctx.fillRect(x, y, w, 4);
  ctx.fillRect(x, y + h - 4, w, 4);

  // Subtle gold inner hairlines
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x, y + 6, w, 1.5);
  ctx.fillRect(x, y + h - 7.5, w, 1.5);

  // Repeating Assamese Gamosa diamond motif
  const step = 36;
  const cy = y + h / 2;
  const r = Math.max(4, (h - 18) / 2);

  ctx.beginPath();
  ctx.rect(x + 2, y + 6, w - 4, h - 12);
  ctx.clip();

  for (let cx = x + step / 2; cx < x + w; cx += step) {
    // Outer crimson diamond
    ctx.fillStyle = COLORS.crimson;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 1.15, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 1.15, cy);
    ctx.closePath();
    ctx.fill();

    // Inner gold diamond
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.42);
    ctx.lineTo(cx + r * 0.48, cy);
    ctx.lineTo(cx, cy + r * 0.42);
    ctx.lineTo(cx - r * 0.48, cy);
    ctx.closePath();
    ctx.fill();

    // Small side weave dots
    ctx.fillStyle = COLORS.crimson;
    ctx.fillRect(cx + step / 2 - 2, cy - 2, 4, 4);
  }
  ctx.restore();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function buildMonthFooterSummary(month: CalendarMonthData, lang: Language): string {
  const parts: string[] = [];
  if (month.sankrantiDay) {
    const s = month.sankrantiDay;
    parts.push(`${s.day}: ১ ${s.assameseMonthAs}`);
  }
  if (month.monthIndex === 3) {
    parts.push(
      lang === 'as'
        ? '১৪–২০ এপ্ৰিল: মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী'
        : '14–20 Apr: Matia Rongali Bihu Sanmilani'
    );
  }

  for (const d of month.days) {
    for (const ev of d.events) {
      if (parts.length >= 3) break;
      const label = lang === 'as' ? ev.nameAs : ev.nameEn;
      const shortLabel = label.split('—')[0].split('(')[0].trim();
      const dayLabel = lang === 'as' ? toAssameseDigits(d.day) : String(d.day);
      const token = `${dayLabel}: ${shortLabel}`;
      if (!parts.some((p) => p.includes(shortLabel))) {
        parts.push(token);
      }
    }
    if (parts.length >= 3) break;
  }

  return parts.join('  ·  ');
}

function drawMonthCard(
  ctx: CanvasRenderingContext2D,
  month: CalendarMonthData,
  x: number,
  y: number,
  w: number,
  h: number,
  lang: Language
) {
  const headerH = 64;
  const weekdayH = 38;
  const footerH = 38;
  const gridH = h - headerH - weekdayH - footerH;
  const cellW = w / 7;
  const cellH = gridH / 6;

  // Card background & crisp border
  ctx.fillStyle = COLORS.cardBg;
  ctx.fillRect(x, y, w, h);

  // Header band
  ctx.fillStyle = COLORS.parchment;
  ctx.fillRect(x, y, w, headerH);

  // Crimson underline under header
  ctx.fillStyle = COLORS.crimson;
  ctx.fillRect(x, y + headerH - 2, w, 2);

  // Gregorian month title (left)
  ctx.fillStyle = COLORS.ink;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = lang === 'as' ? `700 28px ${FONT_AS}` : `700 29px ${FONT_SERIF}`;
  const monthTitle = lang === 'as' ? month.nameAs : month.nameEn.toUpperCase();
  ctx.fillText(monthTitle, x + 18, y + headerH / 2 + 1);

  // Assamese month span (right, always upright)
  ctx.fillStyle = COLORS.crimson;
  ctx.textAlign = 'right';
  ctx.font = `600 22px ${FONT_AS}`;
  ctx.fillText(`${month.assameseSpanAs}  ·  ${month.bhaskarabdaSpanAs}`, x + w - 18, y + headerH / 2 + 1);

  // Weekday header strip
  const wdY = y + headerH;
  ctx.fillStyle = '#F7F1E3';
  ctx.fillRect(x, wdY, w, weekdayH);

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, wdY + weekdayH);
  ctx.lineTo(x + w, wdY + weekdayH);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  WEEKDAYS.forEach((wd, i) => {
    ctx.fillStyle = i === 0 ? COLORS.crimson : COLORS.mute;
    ctx.font = lang === 'as' ? `600 17px ${FONT_AS}` : `700 16px ${FONT_SANS}`;
    const label = lang === 'as' ? wd.shortAs : wd.shortEn.toUpperCase();
    ctx.fillText(label, x + i * cellW + cellW / 2, wdY + weekdayH / 2 + 1);
  });

  // Grid origin
  const gridY = wdY + weekdayH;

  // Draw day cells
  month.days.forEach((cell) => {
    const slot = month.firstWeekday + (cell.day - 1);
    const col = slot % 7;
    const row = Math.floor(slot / 7);
    const cx = x + col * cellW;
    const cy = gridY + row * cellH;

    // Cell tint for Rongali Bihu Sanmilani (April 14-20) or Sankranti
    if (cell.isRongaliBihuSanmilani) {
      ctx.fillStyle = COLORS.sanmilaniBg;
      ctx.fillRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
      ctx.strokeStyle = COLORS.sanmilaniBorder;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx + 1.5, cy + 1.5, cellW - 3, cellH - 3);
    } else if (cell.isSankranti) {
      ctx.fillStyle = COLORS.sankrantiBg;
      ctx.fillRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
    }

    // Sankranti top hairline bar
    if (cell.isSankranti) {
      ctx.fillStyle = COLORS.crimson;
      ctx.fillRect(cx + 1, cy + 1, cellW - 2, 3.5);
    }

    // English day number (top-left)
    const isRedDay = cell.dayOfWeek === 0 || cell.isHoliday;
    ctx.fillStyle = isRedDay ? COLORS.crimson : COLORS.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.fillText(String(cell.day), cx + 9, cy + 8);

    // Tithi indicator (top-right)
    if (cell.tithi) {
      const mx = cx + cellW - 14;
      const my = cy + 17;
      if (cell.tithi.type === 'purnima') {
        ctx.fillStyle = COLORS.gold;
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORS.crimson;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (cell.tithi.type === 'amavasya') {
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (cell.tithi.type === 'ekadashi') {
        ctx.fillStyle = COLORS.crimson;
        ctx.beginPath();
        ctx.moveTo(mx, my - 5);
        ctx.lineTo(mx + 5, my);
        ctx.lineTo(mx, my + 5);
        ctx.lineTo(mx - 5, my);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Assamese date (bottom-right, always upright)
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    if (cell.isSankranti) {
      ctx.fillStyle = COLORS.crimson;
      ctx.font = `700 16px ${FONT_AS}`;
      ctx.fillText(`১ ${cell.assameseMonthAs}`, cx + cellW - 7, cy + cellH - 6);
    } else {
      ctx.fillStyle = cell.isRongaliBihuSanmilani ? '#5C3A06' : COLORS.mute;
      ctx.font = `500 19px ${FONT_AS}`;
      ctx.fillText(cell.assameseDayAs, cx + cellW - 8, cy + cellH - 6);
    }

    // Subtle holiday dot on bottom-left if event exists
    if (cell.events.length > 0) {
      ctx.fillStyle = cell.isRongaliBihuSanmilani ? COLORS.crimson : COLORS.gold;
      ctx.beginPath();
      ctx.arc(cx + 12, cy + cellH - 13, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Subtle inner grid lines
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  for (let c = 1; c < 7; c++) {
    ctx.beginPath();
    ctx.moveTo(x + c * cellW, gridY);
    ctx.lineTo(x + c * cellW, gridY + gridH);
    ctx.stroke();
  }
  for (let r = 1; r < 6; r++) {
    ctx.beginPath();
    ctx.moveTo(x, gridY + r * cellH);
    ctx.lineTo(x + w, gridY + r * cellH);
    ctx.stroke();
  }

  // Month footer summary bar
  const footerY = gridY + gridH;
  ctx.fillStyle = '#F5EFE1';
  ctx.fillRect(x, footerY, w, footerH);
  ctx.strokeStyle = COLORS.line;
  ctx.beginPath();
  ctx.moveTo(x, footerY);
  ctx.lineTo(x + w, footerY);
  ctx.stroke();

  const summary = buildMonthFooterSummary(month, lang);
  ctx.fillStyle = COLORS.mute;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `500 15.5px ${FONT_AS}`;
  ctx.fillText(truncateText(ctx, summary, w - 24), x + 12, footerY + footerH / 2 + 1);

  // Outer card frame
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

export async function downloadOfficialCalendarPdf(
  year: CalendarYear,
  lang: Language,
  customLogoUrl?: string
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check throws
    }
  }

  const data = getCalendarYearData(year);
  const logoImg = await loadCommitteeLogo(customLogoUrl);

  const canvas = document.createElement('canvas');
  canvas.width = A4_W;
  canvas.height = A4_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas context for calendar PDF.');
  }

  // 1. Warm archival paper base
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, A4_W, A4_H);

  // Double archival page border
  ctx.strokeStyle = COLORS.crimson;
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, A4_W - 104, A4_H - 104);

  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, A4_W - 124, A4_H - 124);

  // 2. Top & bottom Gamosa motifs
  drawGamosaStrip(ctx, 76, 76, A4_W - 152, 34);
  drawGamosaStrip(ctx, 76, A4_H - 108, A4_W - 152, 28);

  // 3. Official Committee Masthead
  const mastTop = 128;
  const mastH = 228;
  const contentX = 92;
  const contentW = A4_W - contentX * 2;

  // Official Logo on left
  if (logoImg) {
    const logoSize = 186;
    const lx = contentX + 6;
    const ly = mastTop + (mastH - logoSize) / 2;
    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
  } else {
    // Fallback crest medallion
    ctx.strokeStyle = COLORS.crimson;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(contentX + 94, mastTop + mastH / 2, 76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.crimson;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 32px ${FONT_SERIF}`;
    ctx.fillText('MARBS', contentX + 94, mastTop + mastH / 2);
  }

  // Right Bhaskarabda / Year emblem box
  const yearBoxW = 286;
  const yearBoxH = 178;
  const yearBoxX = contentX + contentW - yearBoxW;
  const yearBoxY = mastTop + (mastH - yearBoxH) / 2;

  ctx.fillStyle = COLORS.parchment;
  ctx.fillRect(yearBoxX, yearBoxY, yearBoxW, yearBoxH);
  ctx.strokeStyle = COLORS.crimson;
  ctx.lineWidth = 2;
  ctx.strokeRect(yearBoxX, yearBoxY, yearBoxW, yearBoxH);

  ctx.fillStyle = COLORS.crimson;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 72px ${FONT_SERIF}`;
  ctx.fillText(String(year), yearBoxX + yearBoxW / 2, yearBoxY + 62);

  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(yearBoxX + 36, yearBoxY + 104);
  ctx.lineTo(yearBoxX + yearBoxW - 36, yearBoxY + 104);
  ctx.stroke();

  ctx.fillStyle = COLORS.ink;
  ctx.font = `600 24px ${FONT_AS}`;
  ctx.fillText(`ভাস্কৰাব্দ ${data.bhaskarabdaAs}`, yearBoxX + yearBoxW / 2, yearBoxY + 140);

  // Center Masthead Typography
  const centerX = A4_W / 2 - 22;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = COLORS.crimson;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('MATIA ANCHALIK RONGALI BIHU SANMILANI', centerX, mastTop + 40);

  ctx.fillStyle = COLORS.ink;
  ctx.font = `700 58px ${FONT_AS}`;
  ctx.fillText('অসমীয়া কেলেণ্ডাৰ  ·  Assamese Panjika', centerX, mastTop + 112);

  ctx.fillStyle = COLORS.mute;
  ctx.font = `600 24px ${FONT_AS}`;
  ctx.fillText(
    `মাটিয়া, গোৱালপাৰা, অসম   ·   Matia, Goalpara, Assam`,
    centerX,
    mastTop + 178
  );

  // Divider beneath masthead
  const dividerY = mastTop + mastH + 14;
  ctx.fillStyle = COLORS.crimson;
  ctx.fillRect(contentX, dividerY, contentW, 2.5);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(contentX, dividerY + 6, contentW, 1.5);

  // 4. 12-Month Grid (3 columns × 4 rows)
  const gridStartY = dividerY + 28;
  const colGap = 28;
  const rowGap = 22;
  const cardW = (contentW - colGap * 2) / 3;
  const cardH = 626;

  data.months.forEach((month, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const mx = contentX + col * (cardW + colGap);
    const my = gridStartY + row * (cardH + rowGap);
    drawMonthCard(ctx, month, mx, my, cardW, cardH, lang);
  });

  // 5. Footer Legend & Key Assam Festivals Index
  const footerStartY = gridStartY + 4 * cardH + 3 * rowGap + 24;

  // Legend Strip
  ctx.fillStyle = COLORS.parchment;
  ctx.fillRect(contentX, footerStartY, contentW, 50);
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(contentX, footerStartY, contentW, 50);

  const legY = footerStartY + 25;
  let lx = contentX + 24;

  // Sanmilani highlight swatch
  ctx.fillStyle = COLORS.sanmilaniBg;
  ctx.fillRect(lx, legY - 10, 22, 20);
  ctx.strokeStyle = COLORS.sanmilaniBorder;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(lx, legY - 10, 22, 20);
  lx += 32;
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 18px ${FONT_AS}`;
  const sanmilaniText = 'Apr 14–20: Matia Anchalik Rongali Bihu Sanmilani';
  ctx.fillText(sanmilaniText, lx, legY + 1);
  lx += ctx.measureText(sanmilaniText).width + 44;

  // Sankranti bar swatch
  ctx.fillStyle = COLORS.crimson;
  ctx.fillRect(lx, legY - 7, 20, 5);
  lx += 28;
  const sankText = 'সংক্ৰান্তি (১ তাৰিখ)';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(sankText, lx, legY + 1);
  lx += ctx.measureText(sankText).width + 42;

  // Purnima dot
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(lx + 7, legY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.crimson;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  lx += 22;
  const purnimaText = 'পূৰ্ণিমা';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(purnimaText, lx, legY + 1);
  lx += ctx.measureText(purnimaText).width + 38;

  // Amavasya circle
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(lx + 7, legY, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  lx += 22;
  const amavText = 'অমাৱস্যা';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(amavText, lx, legY + 1);
  lx += ctx.measureText(amavText).width + 38;

  // Ekadashi diamond
  ctx.fillStyle = COLORS.crimson;
  ctx.beginPath();
  ctx.moveTo(lx + 7, legY - 5.5);
  ctx.lineTo(lx + 12.5, legY);
  ctx.lineTo(lx + 7, legY + 5.5);
  ctx.lineTo(lx + 1.5, legY);
  ctx.closePath();
  ctx.fill();
  lx += 22;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('একাদশী', lx, legY + 1);

  // Right side Red Holiday note
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.crimson;
  ctx.font = `600 17.5px ${FONT_SANS}`;
  ctx.fillText('Red Date = Sunday / Holiday', contentX + contentW - 22, legY + 1);

  // Key Assam Festivals Table (2 columns × 7 rows)
  const festTop = footerStartY + 68;
  const festCols = 2;
  const festColW = (contentW - 44) / festCols;
  const rowsPerCol = Math.ceil(data.keyFestivals.length / festCols);
  const rowH = 34;

  data.keyFestivals.forEach((f, i) => {
    const col = Math.floor(i / rowsPerCol);
    const row = i % rowsPerCol;
    const fx = contentX + col * (festColW + 44);
    const fy = festTop + row * rowH;

    // Subtle divider line
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx, fy + rowH - 2);
    ctx.lineTo(fx + festColW, fy + rowH - 2);
    ctx.stroke();

    // English short date
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.crimson;
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.fillText(f.dateShortEn, fx + 4, fy + rowH / 2 - 1);

    // Assamese date
    ctx.fillStyle = COLORS.mute;
    ctx.font = `600 18px ${FONT_AS}`;
    ctx.fillText(f.assameseDateAs, fx + 114, fy + rowH / 2 - 1);

    // Festival name
    ctx.fillStyle = COLORS.ink;
    ctx.font = `600 18.5px ${FONT_AS}`;
    const title = lang === 'as' ? f.nameAs : `${f.nameEn} (${f.nameAs})`;
    ctx.fillText(truncateText(ctx, title, festColW - 246), fx + 236, fy + rowH / 2 - 1);
  });

  // Committee Imprint at bottom
  const imprintY = A4_H - 128;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.mute;
  ctx.font = `600 17px ${FONT_AS}`;
  ctx.fillText(
    `Published by Matia Anchalik Rongali Bihu Sanmilani  ·  Matia, Goalpara, Assam  ·  ভাস্কৰাব্দ ${data.bhaskarabdaAs}`,
    A4_W / 2,
    imprintY
  );

  // 6. Export crisp single-page A4 PDF using lazy-loaded jsPDF
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.94);
  pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  pdf.save(`Matia-Rongali-Bihu-Assamese-Calendar-${year}.pdf`);
}

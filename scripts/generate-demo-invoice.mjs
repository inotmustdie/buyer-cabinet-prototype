/**
 * Генерация дополнительного учебного PDF-счёта для демо-сценариев,
 * в которых подобраны все 10 позиций (offer_ready / paid / shipped / completed).
 *
 * Базовый сценарий (matching, 9 из 10 позиций) использует исходный файл
 * materials/invoice-demo.pdf без изменений. Здесь создаётся только
 * демонстрационный счёт с 10-й позицией по учебной цене.
 *
 * Запуск: npm run generate:invoice
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const order = JSON.parse(readFileSync(resolve(root, 'materials/order.json'), 'utf8'));
const regularFontBytes = readFileSync(resolve(root, 'scripts/fonts/PT-Sans-Regular.ttf'));
const boldFontBytes = readFileSync(resolve(root, 'scripts/fonts/PT-Sans-Bold.ttf'));

/** Синхронизировано с DEMO_PENDING_OFFER в src/lib/scenarios.ts. */
const DEMO_PENDING_OFFER = {
  supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 3_450_000,
  shippingEta: '5-7 рабочих дней после оплаты',
};

const items = order.items.map((item) => {
  if (item.status !== 'pending') return item;
  return {
    ...item,
    supplierName: DEMO_PENDING_OFFER.supplierName,
    supplierSku: DEMO_PENDING_OFFER.supplierSku,
    unitPriceKopecks: DEMO_PENDING_OFFER.unitPriceKopecks,
    lineTotalKopecks: item.quantity * DEMO_PENDING_OFFER.unitPriceKopecks,
    shippingEta: DEMO_PENDING_OFFER.shippingEta,
    status: 'matched',
  };
});

const totalKopecks = items.reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0);
const rubles = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatRub = (kopecks) =>
  `${rubles.format(kopecks / 100).replace(/\u00A0/g, ' ')} руб.`;

const pdfDoc = await PDFDocument.create();
pdfDoc.registerFontkit(fontkit);
const regular = await pdfDoc.embedFont(regularFontBytes, { subset: true });
const bold = await pdfDoc.embedFont(boldFontBytes, { subset: true });

pdfDoc.setTitle('Учебный счёт DEMO-853933 (демо-сценарий, 10 позиций)');
pdfDoc.setAuthor('Гектор — учебный прототип кабинета покупателя');
pdfDoc.setSubject('Учебный документ. Не для реальных платежей.');
pdfDoc.setCreator('buyer-cabinet-prototype / scripts/generate-demo-invoice.mjs');

const page = pdfDoc.addPage([595.28, 841.89]);
const { width, height } = page.getSize();
const M = 40;
const RIGHT = width - M;
const INK = rgb(0.075, 0.14, 0.11);
const NAVY = rgb(0.16, 0.22, 0.36);
const MUTED = rgb(0.37, 0.43, 0.47);
const LINE = rgb(0.85, 0.88, 0.86);
const TABLE_HEAD = rgb(0.14, 0.2, 0.32);
const AMBER_BG = rgb(1, 0.955, 0.855);
const AMBER_INK = rgb(0.42, 0.29, 0.08);
const GREEN_TINT = rgb(0.94, 0.97, 0.95);

const baseline = (top) => height - top;

function draw(text, x, top, { font = regular, size = 9, color = INK } = {}) {
  page.drawText(text, { x, y: baseline(top), size, font, color });
}

function drawRight(text, rightX, top, { font = regular, size = 9, color = INK } = {}) {
  const textWidth = font.widthOfTextAtSize(text, size);
  draw(text, rightX - textWidth, top, { font, size, color });
}

function wrap(text, font, size, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

let top = 54;

// Заголовок
draw('УЧЕБНЫЙ СЧЁТ', M, top, { font: bold, size: 22, color: NAVY });
top += 16;
draw(`DEMO-${order.number} · Заявка № ${order.number}`, M, top, {
  size: 8.5,
  color: MUTED,
});

// Предупреждение
top += 16;
const warnHeight = 30;
page.drawRectangle({
  x: M,
  y: height - top - warnHeight,
  width: RIGHT - M,
  height: warnHeight,
  color: AMBER_BG,
});
draw('ВЫМЫШЛЕННЫЕ ДАННЫЕ. НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ.', M + 12, top + 19, {
  font: bold,
  size: 8.5,
  color: AMBER_INK,
});
top += warnHeight + 20;

// Реквизиты (учебные)
const infoLines = [
  'Поставщик: ООО «Учебный поставщик» (вымышленная организация).',
  `Плательщик: ${order.payer.name}.`,
  `ИНН ${order.payer.inn} / КПП ${order.payer.kpp}.`,
  `${order.payer.address} / ${order.payer.email}.`,
  'Внимание: реквизиты не указывайте для реальных платежей.',
];
for (const line of infoLines) {
  draw(line, M, top, { size: 8.5, color: INK });
  top += 12.5;
}

// Таблица
top += 12;
const TABLE_TOP = top;
const colNo = M;
const colItem = M + 24;
const colItemWidth = 282;
const colQtyRight = 410;
const colPriceRight = 474;
const colSumRight = RIGHT;
const headHeight = 24;

page.drawRectangle({
  x: M,
  y: height - TABLE_TOP - headHeight,
  width: RIGHT - M,
  height: headHeight,
  color: TABLE_HEAD,
});
const headBaseline = TABLE_TOP + 15.5;
draw('№', colNo + 7, headBaseline, { font: bold, size: 7.5, color: rgb(1, 1, 1) });
draw('Товар поставщика', colItem + 4, headBaseline, {
  font: bold,
  size: 7.5,
  color: rgb(1, 1, 1),
});
drawRight('Кол-во', colQtyRight, headBaseline, {
  font: bold,
  size: 7.5,
  color: rgb(1, 1, 1),
});
drawRight('Цена, руб.', colPriceRight, headBaseline, {
  font: bold,
  size: 7.5,
  color: rgb(1, 1, 1),
});
drawRight('Сумма, руб.', colSumRight - 4, headBaseline, {
  font: bold,
  size: 7.5,
  color: rgb(1, 1, 1),
});

top = TABLE_TOP + headHeight;
const itemSize = 7.8;
for (const [index, item] of items.entries()) {
  const nameLines = wrap(item.supplierName, regular, itemSize, colItemWidth - 8);
  const rowHeight = Math.max(24, nameLines.length * 10 + 12);
  const firstBaseline = top + 14;

  if (index % 2 === 1) {
    page.drawRectangle({
      x: M,
      y: height - top - rowHeight,
      width: RIGHT - M,
      height: rowHeight,
      color: rgb(0.985, 0.988, 0.985),
    });
  }

  draw(String(item.id).padStart(2, '0'), colNo + 9, firstBaseline, {
    size: 7.5,
    color: MUTED,
  });

  nameLines.forEach((line, lineIndex) => {
    draw(line, colItem + 4, firstBaseline + lineIndex * 10, {
      size: itemSize,
      color: INK,
    });
  });

  const qtyLabel = `${item.quantity} ${item.unit}`;
  drawRight(qtyLabel, colQtyRight, firstBaseline, { size: 7.8 });
  drawRight(
    new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(
      item.unitPriceKopecks / 100,
    ),
    colPriceRight,
    firstBaseline,
    { size: 7.8 },
  );
  drawRight(
    new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(
      item.lineTotalKopecks / 100,
    ),
    colSumRight - 4,
    firstBaseline,
    { font: bold, size: 7.8 },
  );

  page.drawLine({
    start: { x: M, y: height - top - rowHeight },
    end: { x: RIGHT, y: height - top - rowHeight },
    thickness: 0.6,
    color: LINE,
  });

  top += rowHeight;
}

// Итог
const totalBoxHeight = 44;
const totalBoxTop = top + 14;
page.drawRectangle({
  x: M,
  y: height - totalBoxTop - totalBoxHeight,
  width: RIGHT - M,
  height: totalBoxHeight,
  color: GREEN_TINT,
});
const totalBaseline = totalBoxTop + 28;
draw('Итого к оплате:', 326, totalBaseline, {
  font: bold,
  size: 10,
  color: NAVY,
});
drawRight(formatRub(totalKopecks), RIGHT - 12, totalBaseline, {
  font: bold,
  size: 15,
  color: NAVY,
});
top = totalBoxTop + totalBoxHeight + 16;

// Примечания
const notes = [
  'Учебный счёт для демо-сценария прототипа. Не для реальных платежей.',
  'Позиция № 10 «Тройник DN160/110 45°», 4 шт. — добавлена с учебной ценой 34 500,00 руб./шт.',
  'В счёт включены все 10 подобранных позиций. Сроки отгрузки по каждой позиции приведены в исходных данных.',
];
for (const note of notes) {
  const lines = wrap(note, regular, 7.4, RIGHT - M);
  for (const line of lines) {
    draw(line, M, top, { size: 7.4, color: MUTED });
    top += 10.5;
  }
  top += 1.5;
}

// Подвал (координаты от нижнего края страницы)
page.drawLine({
  start: { x: M, y: 36 },
  end: { x: RIGHT, y: 36 },
  thickness: 0.6,
  color: LINE,
});
page.drawText('Учебный документ · Вымышленные реквизиты · Не для реальных платежей', {
  x: M,
  y: 22,
  size: 7,
  font: regular,
  color: MUTED,
});
drawRight('1', RIGHT, height - 22, { size: 7, color: MUTED });

const pdfBytes = await pdfDoc.save();
const outputPath = resolve(root, 'public/materials/invoice-demo-10.pdf');
writeFileSync(outputPath, pdfBytes);
console.log(
  `Создан ${outputPath}: ${items.length} позиций, итог ${formatRub(totalKopecks)} (${(pdfBytes.length / 1024).toFixed(1)} КБ)`,
);

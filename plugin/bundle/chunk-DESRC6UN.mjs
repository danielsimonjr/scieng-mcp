import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  escapeXml
} from "./chunk-RMJ3GGDT.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dmn/table.js
var CELL_CAP = 32;
var CELL_LINES = 3;
var CUT_MARK = "...";
var MARGIN = 10;
var UNIT = 7;
var FONT = 12;
var LINE = 16;
var PAD_X = 8;
var PAD_Y = 6;
var MIN_UNITS = 2;
var TITLE_FONT = 14;
var TITLE_UNIT = 9;
var TITLE_LINE = 20;
var TITLE_GAP = 6;
var BASELINE = 4;
var INK = "#000";
var INPUT_FILL = "#dbe9f6";
var OUTPUT_FILL = "#dff0d8";
var PLAIN_FILL = "#eee";
var WIDE_RANGES = [
  [4352, 4447],
  [11904, 42191],
  [44032, 55203],
  [63744, 64255],
  [65072, 65103],
  [65280, 65376],
  [65504, 65510],
  [127744, 129791],
  [131072, 262141]
];
function unitsOf(character) {
  const code = character.codePointAt(0);
  for (const [first, last] of WIDE_RANGES) {
    if (code < first)
      return 1;
    if (code <= last)
      return 2;
  }
  return 1;
}
function textUnits(text) {
  let units = 0;
  for (const character of text)
    units += unitsOf(character);
  return units;
}
function wrapCell(text, cap = CELL_CAP, maxLines = CELL_LINES) {
  const lines = [];
  const add = (characters) => {
    const line = characters.join("").trim();
    if (line !== "")
      lines.push(line);
  };
  for (const paragraph of text.split(/\r\n?|\n/)) {
    if (lines.length > maxLines)
      break;
    const characters = Array.from(paragraph.replace(/\t/g, " ").trim());
    let start = 0;
    let units2 = 0;
    let space = -1;
    let afterSpace = 0;
    for (let k = 0; k < characters.length && lines.length <= maxLines; k++) {
      const character = characters[k];
      const width = unitsOf(character);
      if (units2 + width > cap) {
        if (character === " ") {
          add(characters.slice(start, k));
          start = k + 1;
          units2 = 0;
          space = -1;
          continue;
        }
        if (space >= 0) {
          add(characters.slice(start, space));
          start = space + 1;
          units2 = afterSpace;
        } else {
          add(characters.slice(start, k));
          start = k;
          units2 = 0;
        }
        space = -1;
      }
      units2 += width;
      if (character === " ") {
        space = k;
        afterSpace = 0;
      } else {
        afterSpace += width;
      }
    }
    add(characters.slice(start));
  }
  if (lines.length <= maxLines)
    return { lines, cut: false };
  lines.length = maxLines;
  let kept = "";
  let units = 0;
  for (const character of lines[maxLines - 1]) {
    const width = unitsOf(character);
    if (units + width > cap - CUT_MARK.length)
      break;
    kept += character;
    units += width;
  }
  lines[maxLines - 1] = kept.trimEnd() + CUT_MARK;
  return { lines, cut: true };
}
function fmt(value) {
  return String(Math.round(value * 100) / 100);
}
function drawDmnTable(name, table) {
  let cut = 0;
  const cell = (text2, centered, bold, cap = CELL_CAP) => {
    const wrapped = wrapCell(text2, cap);
    if (wrapped.cut)
      cut += 1;
    return { lines: wrapped.lines, centered, bold };
  };
  const first = [];
  const second = [];
  for (const input of table.inputs) {
    first.push(input.label === "" ? input.expression : input.label);
    second.push(input.label === "" || input.expression === input.label ? "" : input.expression);
  }
  for (const output of table.outputs) {
    first.push(output.label === "" ? output.name : output.label);
    second.push(output.label === "" || output.name === output.label ? "" : output.name);
  }
  for (const annotation of table.annotations) {
    first.push(annotation === "" ? "Annotation" : annotation);
    second.push("");
  }
  const twoRows = second.some((text2) => text2 !== "");
  const columns = first.length;
  const rows = [first.map((text2) => cell(text2, true, true))];
  if (twoRows)
    rows.push(second.map((text2) => cell(text2, true, false)));
  const headerRows = rows.length;
  for (const rule of table.rules) {
    const texts = [...rule.inputs.map((text2) => text2 === "" ? "-" : text2), ...rule.outputs, ...rule.annotations];
    rows.push(Array.from({ length: columns }, (_, index) => cell(texts[index] ?? "", false, false)));
  }
  const widths = [Math.max(MIN_UNITS, textUnits(table.policy), String(table.rules.length).length) * UNIT + 2 * PAD_X];
  for (let column = 0; column < columns; column++) {
    let units = MIN_UNITS;
    for (const row of rows)
      for (const line of row[column].lines)
        units = Math.max(units, textUnits(line));
    widths.push(units * UNIT + 2 * PAD_X);
  }
  const tableWidth = widths.reduce((sum, width2) => sum + width2, 0);
  const heights = rows.map((row) => Math.max(1, ...row.map((item) => item.lines.length)) * LINE + 2 * PAD_Y);
  const title = cell(name, false, true, Math.max(CELL_CAP, Math.floor(tableWidth / TITLE_UNIT)));
  const titleWidth = Math.max(0, ...title.lines.map(textUnits)) * TITLE_UNIT;
  const titleHeight = title.lines.length === 0 ? 0 : title.lines.length * TITLE_LINE + TITLE_GAP;
  const left = MARGIN;
  const top = MARGIN + titleHeight;
  const width = 2 * MARGIN + Math.max(tableWidth, titleWidth);
  const tableHeight = heights.reduce((sum, height2) => sum + height2, 0);
  const height = top + tableHeight + MARGIN;
  const xs = [left];
  for (const columnWidth of widths)
    xs.push(xs[xs.length - 1] + columnWidth);
  const ys = [top];
  for (const rowHeight of heights)
    ys.push(ys[ys.length - 1] + rowHeight);
  const right = xs[xs.length - 1];
  const bottom = ys[ys.length - 1];
  const headerBottom = ys[headerRows];
  const outputsLeft = xs[1 + table.inputs.length];
  const annotationsLeft = xs[1 + table.inputs.length + table.outputs.length];
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width)}" height="${fmt(height)}" viewBox="0 0 ${fmt(width)} ${fmt(height)}">`);
  out.push(`<rect width="${fmt(width)}" height="${fmt(height)}" fill="#fff"/>`);
  const fill = (x0, x1, color) => {
    if (x1 > x0)
      out.push(`<rect x="${fmt(x0)}" y="${fmt(top)}" width="${fmt(x1 - x0)}" height="${fmt(headerBottom - top)}" fill="${color}"/>`);
  };
  fill(left, xs[1], PLAIN_FILL);
  fill(xs[1], outputsLeft, INPUT_FILL);
  fill(outputsLeft, annotationsLeft, OUTPUT_FILL);
  fill(annotationsLeft, right, PLAIN_FILL);
  out.push(`<g font-family="sans-serif" font-size="${FONT}" fill="${INK}">`);
  const text = (x, y, value, attributes) => {
    out.push(`<text x="${fmt(x)}" y="${fmt(y)}"${attributes}>${escapeXml(value)}</text>`);
  };
  title.lines.forEach((line, index) => text(left, MARGIN + TITLE_FONT + 1 + index * TITLE_LINE, line, ` font-size="${TITLE_FONT}" font-weight="bold"`));
  text((left + xs[1]) / 2, (top + headerBottom) / 2 + BASELINE, table.policy, ' text-anchor="middle" font-weight="bold"');
  rows.forEach((row, rowIndex) => {
    const rowTop = ys[rowIndex];
    const number = rowIndex - headerRows + 1;
    if (number > 0)
      text((left + xs[1]) / 2, rowTop + PAD_Y + FONT, String(number), ' text-anchor="middle"');
    row.forEach((item, column) => {
      const x = item.centered ? (xs[column + 1] + xs[column + 2]) / 2 : xs[column + 1] + PAD_X;
      const attributes = (item.centered ? ' text-anchor="middle"' : "") + (item.bold ? ' font-weight="bold"' : "");
      item.lines.forEach((line, index) => text(x, rowTop + PAD_Y + FONT + index * LINE, line, attributes));
    });
  });
  out.push("</g>");
  let grid = "";
  for (let column = 1; column < xs.length - 1; column++)
    grid += `M${fmt(xs[column])} ${fmt(top)}V${fmt(bottom)}`;
  for (let row = 1; row < ys.length - 1; row++)
    grid += `M${fmt(row < headerRows ? xs[1] : left)} ${fmt(ys[row])}H${fmt(right)}`;
  if (grid !== "")
    out.push(`<path d="${grid}" fill="none" stroke="${INK}" stroke-width="1"/>`);
  let thick = `M${fmt(left)} ${fmt(headerBottom)}H${fmt(right)}`;
  if (table.inputs.length > 0)
    thick += `M${fmt(outputsLeft)} ${fmt(top)}V${fmt(bottom)}`;
  out.push(`<path d="${thick}" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
  out.push(`<rect x="${fmt(left)}" y="${fmt(top)}" width="${fmt(tableWidth)}" height="${fmt(tableHeight)}" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
  out.push("</svg>");
  return { svg: out.join(""), width, height, cut };
}

export {
  textUnits,
  wrapCell,
  drawDmnTable
};

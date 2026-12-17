import { readFileSync } from 'node:fs';

/** Code points that have a real glyph in a TrueType or OpenType font. */
export function fontCodePoints(path: string): Set<number> {
  const data = readFileSync(path);
  const numTables = data.readUInt16BE(4);
  let cmapOffset = -1;
  let cmapLength = 0;
  for (let i = 0; i < numTables; i += 1) {
    const record = 12 + i * 16;
    const tag = data.toString('latin1', record, record + 4);
    if (tag === 'cmap') {
      cmapOffset = data.readUInt32BE(record + 8);
      cmapLength = data.readUInt32BE(record + 12);
      break;
    }
  }
  if (cmapOffset < 0) throw new Error(`No cmap table in ${path}`);
  const points = new Set<number>();
  const subtables = data.readUInt16BE(cmapOffset + 2);
  for (let i = 0; i < subtables; i += 1) {
    const entry = cmapOffset + 4 + i * 8;
    const offset = cmapOffset + data.readUInt32BE(entry + 4);
    if (offset < cmapOffset || offset >= cmapOffset + cmapLength) continue;
    const format = data.readUInt16BE(offset);
    if (format === 4) readFormat4(data, offset, points);
    else if (format === 12) readFormat12(data, offset, points);
  }
  return points;
}

function readFormat4(data: Buffer, offset: number, points: Set<number>) {
  const segCount = data.readUInt16BE(offset + 6) / 2;
  let cursor = offset + 14;
  const end: number[] = [];
  for (let i = 0; i < segCount; i += 1) {
    end.push(data.readUInt16BE(cursor));
    cursor += 2;
  }
  cursor += 2;
  const start: number[] = [];
  for (let i = 0; i < segCount; i += 1) {
    start.push(data.readUInt16BE(cursor));
    cursor += 2;
  }
  const delta: number[] = [];
  for (let i = 0; i < segCount; i += 1) {
    delta.push(data.readInt16BE(cursor));
    cursor += 2;
  }
  const rangeOffsetPos = cursor;
  const rangeOffset: number[] = [];
  for (let i = 0; i < segCount; i += 1) {
    rangeOffset.push(data.readUInt16BE(cursor));
    cursor += 2;
  }
  for (let i = 0; i < segCount; i += 1) {
    for (let code = start[i]; code <= end[i]; code += 1) {
      if (code === 0xffff) continue;
      let glyph = 0;
      if (rangeOffset[i] === 0) glyph = (code + delta[i]) & 0xffff;
      else {
        const glyphPos = rangeOffsetPos + i * 2 + rangeOffset[i] + (code - start[i]) * 2;
        glyph = data.readUInt16BE(glyphPos);
        if (glyph !== 0) glyph = (glyph + delta[i]) & 0xffff;
      }
      if (glyph !== 0) points.add(code);
    }
  }
}

function readFormat12(data: Buffer, offset: number, points: Set<number>) {
  const groups = data.readUInt32BE(offset + 12);
  let cursor = offset + 16;
  for (let i = 0; i < groups; i += 1) {
    const start = data.readUInt32BE(cursor);
    const end = data.readUInt32BE(cursor + 4);
    const startGlyph = data.readUInt32BE(cursor + 8);
    cursor += 12;
    if (startGlyph === 0 && end === start) continue;
    for (let code = start; code <= end; code += 1) points.add(code);
  }
}

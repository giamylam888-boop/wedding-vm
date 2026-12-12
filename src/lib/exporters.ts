// Xuất / nhập CSV & Excel
import * as XLSX from 'xlsx';

export type Row = Record<string, string | number | boolean | null | undefined>;

function csvCell(v: unknown) {
  const s = v === null || v === undefined ? '' : String(v);
  // chống CSV injection khi mở bằng Excel
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: Row[], headers?: string[]): string {
  const h = headers || Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const lines = [h.map(csvCell).join(','), ...rows.map((r) => h.map((k) => csvCell(r[k])).join(','))];
  return '﻿' + lines.join('\r\n'); // BOM để Excel hiển thị đúng tiếng Việt
}

export function download(filename: string, content: BlobPart, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function exportCsv(filename: string, rows: Row[], headers?: string[]) {
  download(filename, toCsv(rows, headers), 'text/csv;charset=utf-8');
}

export function exportXlsx(filename: string, rows: Row[], sheetName = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
}

/** Đọc file CSV/XLSX → mảng object theo dòng tiêu đề. */
export async function readSpreadsheet(file: File): Promise<Record<string, string>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', codepage: 65001 });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '', raw: false });
  return rows.map((r) => {
    const o: Record<string, string> = {};
    for (const [k, v] of Object.entries(r)) o[k.trim()] = String(v ?? '').trim();
    return o;
  });
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Tìm giá trị theo nhiều tên cột có thể có (không phân biệt dấu/hoa thường). */
export function pick(row: Record<string, string>, aliases: string[]): string {
  const keys = Object.keys(row);
  for (const a of aliases) {
    const k = keys.find((x) => norm(x) === norm(a));
    if (k && row[k] !== '') return row[k];
  }
  return '';
}

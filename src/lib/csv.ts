export interface ParsedCsvMessage {
  message: string;
  timestamp?: string;
  sourceChannel?: string;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseCsvMessages(csvText: string): ParsedCsvMessage[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const headerCells = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const msgIdx = headerCells.indexOf('message');
  if (msgIdx === -1) {
    throw new Error('CSV must include a "message" column header');
  }

  const tsIdx = headerCells.indexOf('timestamp');
  const chIdx = headerCells.indexOf('source_channel');

  const results: ParsedCsvMessage[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const msg = (cells[msgIdx] ?? '').trim();
    if (!msg) continue;
    results.push({
      message: msg,
      timestamp: tsIdx >= 0 ? cells[tsIdx] : undefined,
      sourceChannel: chIdx >= 0 ? cells[chIdx] : 'csv',
    });
  }
  return results;
}

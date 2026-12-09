export interface ParsedCsv { header: string[]; rows: { line: number; cells: string[] }[] }

export class CsvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CsvError";
  }
}

/**
 * Small RFC 4180 parser: quoted fields, escaped quotes, embedded commas and newlines, CRLF or LF, optional BOM.
 * Blank lines are skipped. `line` is the 1-based line number where each record starts, for error messages.
 */
export function parseCsv(input: string): ParsedCsv {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const records: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let field = "";
  let inQuotes = false;
  let line = 1;
  let startLine = 1;
  let sawContent = false;

  const endField = () => { cells.push(field); field = ""; };
  const endRecord = () => {
    endField();
    if (sawContent || cells.some((c) => c !== "")) records.push({ line: startLine, cells });
    cells = []; sawContent = false;
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      if (field !== "") throw new CsvError(`Baris ${line}: tanda kutip tidak valid di tengah nilai.`);
      inQuotes = true; sawContent = true;
    } else if (ch === ",") { endField(); sawContent = true; }
    else if (ch === "\r") { /* handled with \n */ }
    else if (ch === "\n") { endRecord(); line++; startLine = line; }
    else { field += ch; sawContent = true; }
  }
  if (inQuotes) throw new CsvError(`Baris ${startLine}: tanda kutip tidak ditutup.`);
  if (field !== "" || cells.length > 0 || sawContent) endRecord();

  if (records.length === 0) throw new CsvError("File CSV kosong.");
  const [head, ...rows] = records;
  return { header: head.cells.map((c) => c.trim()), rows: rows.map((r) => ({ line: r.line, cells: r.cells.map((c) => c.trim()) })) };
}

/** Maps a row to an object by header name; rejects rows whose cell count differs from the header. */
export function rowToObject(header: string[], row: { line: number; cells: string[] }): Record<string, string> {
  if (row.cells.length !== header.length) throw new CsvError(`Baris ${row.line}: ${row.cells.length} kolom, seharusnya ${header.length}.`);
  return Object.fromEntries(header.map((name, i) => [name, row.cells[i]]));
}

import { describe, expect, it } from "vitest";
import { CsvError, parseCsv, rowToObject } from "./parse-csv";

describe("parseCsv", () => {
  it("parses headers and rows, trimming cells", () => {
    const { header, rows } = parseCsv("a, b ,c\n1,2 ,3\n");
    expect(header).toEqual(["a", "b", "c"]);
    expect(rows).toEqual([{ line: 2, cells: ["1", "2", "3"] }]);
  });

  it("handles CRLF, BOM and blank lines", () => {
    const { rows } = parseCsv("﻿a,b\r\n\r\n1,2\r\n\r\n3,4");
    expect(rows.map((r) => r.cells)).toEqual([["1", "2"], ["3", "4"]]);
  });

  it("handles quotes, escaped quotes, commas and newlines inside fields, and reports start lines", () => {
    const { rows } = parseCsv('a,b\n"x, y","say ""hi"""\n"multi\nline",z\nlast,1');
    expect(rows[0].cells).toEqual(["x, y", 'say "hi"']);
    expect(rows[1]).toEqual({ line: 3, cells: ["multi\nline", "z"] });
    expect(rows[2].line).toBe(5);
  });

  it("keeps empty cells and trailing empty fields", () => {
    expect(parseCsv("a,b,c\n1,,\n").rows[0].cells).toEqual(["1", "", ""]);
  });

  it("rejects empty files, unterminated quotes and stray quotes", () => {
    expect(() => parseCsv("")).toThrow(CsvError);
    expect(() => parseCsv('a,b\n"open,1')).toThrow(/tidak ditutup/);
    expect(() => parseCsv('a,b\nab"c,1')).toThrow(/tanda kutip/);
  });

  it("maps rows to objects and rejects ragged rows", () => {
    expect(rowToObject(["a", "b"], { line: 2, cells: ["1", "2"] })).toEqual({ a: "1", b: "2" });
    expect(() => rowToObject(["a", "b"], { line: 7, cells: ["1"] })).toThrow(/Baris 7/);
  });
});

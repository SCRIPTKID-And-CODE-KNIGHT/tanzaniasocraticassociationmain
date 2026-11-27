import * as XLSX from "xlsx";

export const MAX_STUDENTS = 250;

export interface TemplateOptions {
  schoolName: string;
  studentCount: number;
  averageDivisor?: number;
  seriesNumber?: string | number;
}

/** Column headings the master compiler reads. Keep in sync with parseBroadsheet in broadsheet.ts. */
export const TEMPLATE_HEADERS = ["No.", "Candidate Full Name", "Sex", "Geography 1", "Geography 2", "Total", "Average", "Grade"];

/**
 * Official TASSA results template for one school.
 * Teachers fill only Name, Sex, Geography 1 and Geography 2; Total, Average and Grade are formulas.
 */
export function buildResultTemplateWorkbook({ schoolName, studentCount, seriesNumber }: TemplateOptions) {
  const count = Math.max(1, Math.min(MAX_STUDENTS, Math.floor(studentCount) || 1));
  const rows: unknown[][] = [
    ["TANZANIA ADVANCED SOCRATIC SCHOOLS ASSOCIATION"],
    ["ADVANCED LEVEL GEOGRAPHY RESULTS SUBMISSION FORM"],
    ["School:", schoolName || ""],
    ["Series:", seriesNumber ? `Series ${seriesNumber}` : ""],
    ["Fill only: Candidate name, Sex (F/M), Geography 1 and Geography 2 (0–100). Leave marks blank for absent candidates."],
    [],
    TEMPLATE_HEADERS,
  ];
  const headerRow = rows.length;
  for (let i = 1; i <= count; i++) {
    const r = headerRow + i;
    rows.push([
      i, "", "", "", "",
      { f: `IF(COUNT(D${r}:E${r})=0,"",SUM(D${r}:E${r}))` },
      { f: `IF(COUNT(D${r}:E${r})=0,"",ROUND(SUM(D${r}:E${r})/2,1))` },
      { f: `IF(G${r}="","",IF(G${r}>=80,"A",IF(G${r}>=70,"B",IF(G${r}>=60,"C",IF(G${r}>=50,"D",IF(G${r}>=40,"E",IF(G${r}>=35,"S","F")))))))` },
    ]);
  }
  const sheet = XLSX.utils.aoa_to_sheet(rows as any);
  sheet["!cols"] = [{ wch: 6 }, { wch: 40 }, { wch: 7 }, { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 8 }];
  sheet["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: 2, c: 1 }, e: { r: 2, c: 7 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 7 } },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Results");
  return wb;
}

export function downloadResultTemplate(options: TemplateOptions) {
  const wb = buildResultTemplateWorkbook(options);
  const safeName = (options.schoolName || "TASSA").replace(/[^a-z0-9]+/gi, "_").slice(0, 40);
  const s = options.seriesNumber ? `_Series${options.seriesNumber}` : "";
  XLSX.writeFile(wb, `TASSA_Results_${safeName}${s}.xlsx`);
}

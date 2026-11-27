import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { parseBroadsheet, summarize, GRADES, type Candidate } from '@/lib/broadsheet';

export interface ExportSubmission {
  id: string;
  school_name: string;
  teacher_name: string;
  teacher_phone: string;
  teacher_email: string | null;
  series_number: number;
  file_url: string | null;
  file_name: string | null;
  source: string | null;
  status: string;
  created_at: string;
}

interface _TypedRow {
  submission_id: string;
  student_name: string;
  subject: string | null;
  marks: number | null;
  grade: string | null;
  position: number | null;
}

const PARSABLE = /\.(xlsx|xls|csv)$/i;

const sanitizeSheetName = (name: string, used: Set<string>) => {
  let base = (name || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 28) || 'Sheet';
  let candidate = base;
  let i = 2;
  while (used.has(candidate.toLowerCase())) {
    candidate = `${base.slice(0, 27)}~${i}`;
    i++;
  }
  used.add(candidate.toLowerCase());
  return candidate;
};

const fetchCandidates = async (submission: ExportSubmission): Promise<Candidate[] | null> => {
  if (!submission.file_url || !submission.file_name || !PARSABLE.test(submission.file_name)) return null;
  const parts = submission.file_url.split('/result-submissions/');
  if (parts.length < 2) return null;
  const { data, error } = await supabase.storage.from('result-submissions').createSignedUrl(parts[1], 120);
  if (error || !data) return null;
  try {
    const res = await fetch(data.signedUrl);
    return parseBroadsheet(await res.arrayBuffer());
  } catch {
    return null;
  }
};

const POINTS: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5, S: 6, F: 7 };

/** Rank by a score, ties share a position (1, 2, 2, 4). */
export function rankBy<T>(items: T[], score: (x: T) => number | null): (T & { rank: number | null })[] {
  const sorted = items.slice().sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1));
  let last: number | null = null, lastRank = 0;
  return sorted.map((x, i) => {
    const sc = score(x);
    if (sc === null) return { ...x, rank: null };
    if (sc !== last) { lastRank = i + 1; last = sc; }
    return { ...x, rank: lastRank };
  });
}

export const exportCombinedResults = async (
  submissions: ExportSubmission[],
  opts: { series?: number | 'all'; status?: string } = {}
) => {
  const series = opts.series ?? 'all';
  const status = opts.status ?? 'all';
  const filtered = submissions.filter(
    (s) => (series === 'all' || s.series_number === series) && (status === 'all' || s.status === status)
  );
  if (filtered.length === 0) throw new Error('No submissions match the selected filters');

  // One submission per school and series: the most recent wins.
  const latest = new Map<string, ExportSubmission>();
  filtered
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .forEach((s) => latest.set(`${s.school_name.trim().toLowerCase()}|${s.series_number}`, s));

  type Row = Candidate & { school: string; series: number };
  const all: Row[] = [];
  const schools: { sub: ExportSubmission; list: Candidate[]; note: string }[] = [];
  for (const sub of latest.values()) {
    const list = await fetchCandidates(sub);
    schools.push({ sub, list: list || [], note: list === null ? 'File could not be read - review manually' : list.length ? '' : 'No candidates found in file' });
    (list || []).forEach((c) => all.push({ ...c, school: sub.school_name, series: sub.series_number }));
  }

  const wb = XLSX.utils.book_new();
  const used = new Set<string>(['league table', 'national merit list']);

  // League table
  const league = rankBy(
    schools.map((x) => {
      const sm = summarize(x.list);
      const sat = x.list.filter((c) => POINTS[c.grade]);
      const gpa = sat.length ? sat.reduce((t, c) => t + POINTS[c.grade], 0) / sat.length : null;
      const passed = x.list.filter((c) => ['A', 'B', 'C', 'D', 'E', 'S'].includes(c.grade)).length;
      return { x, sm, gpa, passed };
    }),
    (r) => (r.sm.average === null ? null : r.sm.average)
  );
  const leagueRows: unknown[][] = [
    ['TANZANIA ADVANCED SOCRATIC SCHOOLS ASSOCIATION'],
    [`SCHOOL LEAGUE TABLE - ${series === 'all' ? 'ALL SERIES' : `SERIES ${series}`}`],
    [],
    ['Rank', 'School', 'Series', 'Candidates', 'Sat', 'Absent', ...GRADES, 'Pass %', 'Average', 'GPA', 'Teacher', 'Phone', 'Notes'],
    ...league.map((r) => [
      r.rank ?? '-', r.x.sub.school_name, r.x.sub.series_number, r.x.list.length, r.sm.sat, r.sm.absent, ...r.sm.all,
      r.sm.sat ? Math.round((r.passed / r.sm.sat) * 1000) / 10 : '-',
      r.sm.average ?? '-', r.gpa !== null ? Math.round(r.gpa * 100) / 100 : '-',
      r.x.sub.teacher_name, r.x.sub.teacher_phone, r.x.note,
    ]),
  ];
  const ls = XLSX.utils.aoa_to_sheet(leagueRows);
  ls['!cols'] = [{ wch: 6 }, { wch: 38 }, { wch: 7 }, { wch: 11 }, { wch: 6 }, { wch: 7 }, ...GRADES.map(() => ({ wch: 5 })), { wch: 8 }, { wch: 9 }, { wch: 7 }, { wch: 24 }, { wch: 14 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, ls, 'League Table');

  // National merit list
  const merit = rankBy(all, (c) => c.average);
  const ms = XLSX.utils.aoa_to_sheet([
    ['TANZANIA ADVANCED SOCRATIC SCHOOLS ASSOCIATION'],
    [`NATIONAL MERIT LIST - ${series === 'all' ? 'ALL SERIES' : `SERIES ${series}`}`],
    [],
    ['Rank', 'School', 'Series', 'Candidate Name', 'Sex', 'Geography 1', 'Geography 2', 'Total', 'Average', 'Grade'],
    ...merit.map((c) => [c.rank ?? 'ABS', c.school, c.series, c.name, c.sex, c.geo1 ?? '', c.geo2 ?? '', c.total ?? '', c.average ?? '', c.grade]),
  ]);
  ms['!cols'] = [{ wch: 7 }, { wch: 38 }, { wch: 7 }, { wch: 40 }, { wch: 5 }, { wch: 12 }, { wch: 12 }, { wch: 8 }, { wch: 9 }, { wch: 7 }];
  XLSX.utils.book_append_sheet(wb, ms, 'National Merit List');

  // One sheet per school
  for (const r of league) {
    if (!r.x.list.length) continue;
    const ranked = rankBy(r.x.list, (c) => c.average);
    const sh = XLSX.utils.aoa_to_sheet([
      ['TANZANIA ADVANCED SOCRATIC SCHOOLS ASSOCIATION'],
      [`SERIES ${r.x.sub.series_number} RESULTS - ${r.x.sub.school_name.toUpperCase()}`],
      [`School position: ${r.rank ?? '-'} of ${league.length} · Average: ${r.sm.average ?? '-'}`],
      [],
      ['No.', 'Candidate Name', 'Sex', 'Geography 1', 'Geography 2', 'Total', 'Average', 'Grade', 'School Position'],
      ...r.x.list.map((c) => [c.no, c.name, c.sex, c.geo1 ?? '', c.geo2 ?? '', c.total ?? '', c.average ?? '', c.grade, ranked.find((x) => x.no === c.no && x.name === c.name)?.rank ?? 'ABS']),
    ]);
    sh['!cols'] = [{ wch: 6 }, { wch: 40 }, { wch: 5 }, { wch: 12 }, { wch: 12 }, { wch: 8 }, { wch: 9 }, { wch: 7 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, sh, sanitizeSheetName(r.x.sub.school_name, used));
  }

  const label = series === 'all' ? 'AllSeries' : `Series${series}`;
  XLSX.writeFile(wb, `TASSA_Master_Results_${label}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  return { submissions: latest.size, rows: all.length };
};

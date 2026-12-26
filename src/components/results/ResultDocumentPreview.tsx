import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { openResultFile, resolveResultUrl, isStoredFile } from '@/lib/resultFiles';

/** Preserves every school/region column in general workbooks instead of treating them as one centre. */
export default function ResultDocumentPreview({ title, value }: { title: string; value: string }) {
  const [sheet, setSheet] = useState(0);
  const [openError, setOpenError] = useState('');
  const spreadsheet = isStoredFile(value) && /\.(xlsx|xls|csv)$/i.test(value);
  const pdf = isStoredFile(value) && /\.pdf$/i.test(value);
  const query = useQuery({
    queryKey: ['result-document-preview', value], enabled: spreadsheet || pdf,
    queryFn: async () => {
      const url = await resolveResultUrl(value);
      if (!url) throw new Error('File unavailable');
      if (pdf) return { url, sheets: [] };
      const response = await fetch(url);
      if (!response.ok) throw new Error('File unavailable');
      const workbook = XLSX.read(await response.arrayBuffer(), { type: 'array' });
      return { url, sheets: workbook.SheetNames.map(name => ({ name, rows: XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: '', blankrows: false }) })) };
    },
  });
  const rows = query.data?.sheets[sheet]?.rows || [];
  return <section className="min-w-0 space-y-4" aria-label={`${title} preview`}>
    <div className="flex flex-wrap justify-between gap-3 items-center"><h3 className="text-lg font-bold capitalize">{title}</h3><Button variant="outline" onClick={() => { setOpenError(''); openResultFile(value).catch(() => setOpenError('The original file could not be opened. Please try again.')); }}>Open original file</Button></div>
    {openError && <p role="alert">{openError}</p>}
    {(spreadsheet || pdf) && query.isPending ? <p role="status">Loading document preview…</p> : query.isError ? <div role="alert"><p>This document could not be previewed. You can still try the original file.</p><Button variant="outline" onClick={() => query.refetch()} className="mt-3">Retry document preview</Button></div> : pdf && query.data ? <iframe src={query.data.url} title={`${title} PDF preview`} className="w-full h-[650px] border border-border" /> : spreadsheet && query.data ? <>
      {query.data.sheets.length > 1 && <div className="flex flex-wrap gap-2" aria-label="Workbook sheets">{query.data.sheets.map((s, i) => <Button key={s.name} variant={sheet === i ? 'secondary' : 'outline'} aria-pressed={sheet === i} onClick={() => setSheet(i)}>{s.name}</Button>)}</div>}
      <div className="max-h-[600px] overflow-auto border border-border"><table className="w-full border-collapse text-sm"><caption className="sr-only">{title} — {query.data.sheets[sheet]?.name}</caption><tbody>{rows.map((row, i) => <tr key={i} className="even:bg-muted/40">{row.map((v, j) => <td key={j} className="border border-border px-3 py-2 whitespace-nowrap">{String(v ?? '')}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="p-5">No rows found in this sheet.</p>}</div>
    </> : <p className="text-sm text-muted-foreground">This external document is available through its original link.</p>}
  </section>;
}

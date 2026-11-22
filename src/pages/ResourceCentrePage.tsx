import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const MATERIALS = 'https://tassa-geo-ematerials-irs3.vercel.app';
type Row = { title: string; detail: string; format: string; to: string; external?: boolean; action: string };
const sections: { code: string; title: string; rows: Row[] }[] = [
  { code: 'A', title: 'Examination papers & marking guides', rows: [
    { title: 'Geography past papers (Paper 1 & Paper 2)', detail: 'Question papers from previous series examinations.', format: 'Online library', to: MATERIALS, external: true, action: 'Open library' },
    { title: 'Marking guides & schemes', detail: 'Official marking guides for completed series.', format: 'Online library', to: MATERIALS, external: true, action: 'Open library' },
    { title: 'Revision books & study packs', detail: 'Approved Advanced Level Geography materials.', format: 'Purchase', to: '/store', action: 'View materials' },
  ]},
  { code: 'B', title: 'Results administration', rows: [
    { title: 'Results template & submission', detail: 'Download the school marksheet template and submit completed results.', format: 'Excel (.xlsx)', to: '/submit-results', action: 'Open' },
    { title: 'Published series results', detail: 'Centre broadsheets, top candidates and top schools.', format: 'Broadsheet', to: '/results', action: 'View results' },
  ]},
  { code: 'C', title: 'Calendar & schedules', rows: [
    { title: 'Examination almanac', detail: 'Series timetable with responsible officers. Exportable.', format: 'PDF / Excel', to: '/almanac', action: 'Open almanac' },
    { title: 'Events calendar', detail: 'Published series dates and deadlines.', format: 'Web', to: '/events', action: 'Open calendar' },
  ]},
  { code: 'D', title: 'School registration', rows: [
    { title: 'Register a member school', detail: 'Application form for new member schools.', format: 'Form', to: '/registration', action: 'Open form' },
    { title: 'Confirm series participation', detail: 'Confirm candidates for the current series.', format: 'Form', to: '/participation', action: 'Open form' },
    { title: 'Payment status', detail: 'School payment records by series.', format: 'Register', to: '/payment-status', action: 'Check' },
    { title: 'Register of member schools', detail: 'All registered schools by region.', format: 'Register', to: '/registered-schools', action: 'View' },
  ]},
];

export default function ResourceCentrePage() {
  const [search, setSearch] = useState('');
  const q = search.toLowerCase();
  const visible = sections.map(s => ({ ...s, rows: s.rows.filter(r => `${r.title} ${r.detail}`.toLowerCase().includes(q)) })).filter(s => s.rows.length);
  return <div>
    <header className="page-heading"><div className="page-shell"><p className="section-label mb-3">For teachers & students</p><h1 className="text-3xl sm:text-4xl font-bold">Documents & resources</h1><p className="text-muted-foreground mt-3 max-w-2xl">Examination papers, marking guides, templates and forms issued by the association.</p></div></header>
    <div className="page-shell py-10">
      <div className="relative sm:w-96 mb-8"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search documents" placeholder="Search documents" className="pl-10" value={search} onChange={e => setSearch(e.target.value)} /></div>
      <div className="space-y-10">{visible.map(s => <section key={s.code}>
        <h2 className="text-lg font-bold mb-3">Section {s.code}. {s.title}</h2>
        <div className="border border-border bg-card overflow-x-auto"><table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="px-4 py-3 w-12">No.</th><th className="px-4 py-3">Document</th><th className="px-4 py-3 w-36 hidden sm:table-cell">Format</th><th className="px-4 py-3 w-36"></th></tr></thead>
          <tbody className="divide-y divide-border">{s.rows.map((r, i) => <tr key={r.title}>
            <td className="px-4 py-3 text-muted-foreground font-mono">{s.code}{i + 1}</td>
            <td className="px-4 py-3"><p className="font-semibold">{r.title}</p><p className="text-muted-foreground">{r.detail}</p></td>
            <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{r.format}</td>
            <td className="px-4 py-3 text-right"><Button asChild size="sm" variant="outline">{r.external ? <a href={r.to} target="_blank" rel="noopener noreferrer">{r.action}</a> : <Link to={r.to}>{r.action}</Link>}</Button></td>
          </tr>)}</tbody>
        </table></div>
      </section>)}</div>
      {!visible.length && <p className="py-12 text-center text-muted-foreground">No documents match your search.</p>}
    </div>
  </div>;
}

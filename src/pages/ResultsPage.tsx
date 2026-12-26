import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { demoSchools, DEMO_RESULTS_ENABLED } from '@/lib/demoResults';
import { summarize } from '@/lib/broadsheet';
import ExamBroadsheet from '@/components/results/ExamBroadsheet';
import ResultDocumentPreview from '@/components/results/ResultDocumentPreview';

interface PublicSchool { id: string; school_name: string; region: string; district?: string; registration_number?: string }
const cell = 'border border-border px-3 py-3 text-left';

export default function ResultsPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('view') || (DEMO_RESULTS_ENABLED ? 'demo' : 'published');
  const demo = mode === 'demo';
  const live = mode === 'published';
  const requestedSeries = Number(params.get('series') || '6');
  const series = Number.isInteger(requestedSeries) && requestedSeries >= 1 && requestedSeries <= 8 ? requestedSeries : 6;
  const region = params.get('region') || '';
  const schoolId = params.get('school') || '';
  const search = params.get('search') || '';
  const update = (values: Record<string, string>, reset: string[] = []) => setParams(previous => {
    const next = new URLSearchParams(previous);
    reset.forEach(key => next.delete(key));
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    return next;
  });
  const schoolsQuery = useQuery({
    queryKey: ['results-public-schools'], enabled: live,
    queryFn: async () => { const { data, error } = await (supabase.rpc as any)('get_public_schools'); if (error) throw error; return (data || []) as PublicSchool[]; },
  });
  const generalQuery = useQuery({
    queryKey: ['results-general', series], enabled: live,
    queryFn: async () => {
      const { data, error } = await supabase.from('general_results').select('general_results_url, top_ten_students_url, top_ten_schools_url').eq('series_number', series).eq('is_published', true).order('updated_at', { ascending: false }).limit(1);
      if (error) throw error; return data?.[0] || null;
    },
  });
  const schoolQuery = useQuery({
    queryKey: ['results-school', series, schoolId], enabled: live && !!schoolId,
    queryFn: async () => {
      const { data, error } = await supabase.from('school_results').select('individual_results_url').eq('school_id', schoolId).eq('series_number', series).eq('is_published', true).order('updated_at', { ascending: false }).limit(1);
      if (error) throw error; return data?.[0] || null;
    },
  });
  const schools: PublicSchool[] = demo && series === 6 ? demoSchools : live ? schoolsQuery.data || [] : [];
  const regions = useMemo(() => Array.from(new Set(schools.map(s => s.region?.trim().toUpperCase()).filter(Boolean))).sort(), [schools]);
  const filteredSchools = schools.filter(s => s.region?.trim().toUpperCase() === region && s.school_name.toLowerCase().includes(search.toLowerCase())).sort((a, b) => a.school_name.localeCompare(b.school_name));
  const selected = schools.find(s => s.id === schoolId && s.region?.trim().toUpperCase() === region);
  const demoSchool = demoSchools.find(s => s.id === selected?.id);
  const documents = [
    { title: 'General results', value: generalQuery.data?.general_results_url },
    { title: 'Top ten students', value: generalQuery.data?.top_ten_students_url },
    { title: 'Top ten schools', value: generalQuery.data?.top_ten_schools_url },
  ];

  return <div className="w-full min-w-0 bg-background">
    <div className="border-b border-border bg-secondary/50 py-9 sm:py-12">
      <div className="page-shell flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div><p className="section-label mb-3">Examination results desk</p><h1 className="text-3xl sm:text-4xl font-bold text-primary">TASSA Results</h1><p className="mt-3 max-w-2xl text-muted-foreground">View the general results, then choose your region and school to open a candidate broadsheet.</p></div>
        <div className="w-full sm:w-44 shrink-0"><label htmlFor="results-series" className="mb-2 block text-sm font-semibold">Examination series</label><Select value={String(series)} onValueChange={value => update({ series: value }, ['region', 'school', 'search'])}><SelectTrigger id="results-series" className="min-h-11 bg-card"><SelectValue /></SelectTrigger><SelectContent>{[1,2,3,4,5,6,7,8].map(n => <SelectItem key={n} value={String(n)}>Series {n}</SelectItem>)}</SelectContent></Select></div>
      </div>
    </div>
    <div className="page-shell py-8 sm:py-10 space-y-8">
      {demo ? <aside className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border border-brass bg-accent p-5" aria-label="Demo notice"><div><p className="font-semibold text-primary">Demonstration results — not official</p><p className="mt-1 text-sm text-muted-foreground">All schools and candidates below are fictional. Clear this preview to see the empty results desk.</p></div><Button variant="outline" className="min-h-11 shrink-0" onClick={() => update({ view: 'empty' }, ['region', 'school', 'search'])}>Clear demo preview</Button></aside> : mode === 'empty' ? <aside className="border border-border bg-card p-5"><p className="font-semibold">Clean results desk</p><p className="mt-1 text-sm text-muted-foreground">No demo results are shown. This only clears the preview; no published records or files are deleted.</p><Button variant="link" className="mt-2 px-0" onClick={() => update({ view: 'demo', series: '6' }, ['region', 'school', 'search'])}>Show demo preview</Button></aside> : <p className="text-sm text-muted-foreground">Published results only. Demonstration content is hidden.</p>}

      <section aria-labelledby="general-heading" className="border border-border bg-card">
        <div className="border-b border-border px-5 py-5 sm:px-6 flex flex-wrap justify-between gap-3"><div><p className="section-label mb-2">01 / Series overview</p><h2 id="general-heading" className="text-2xl font-bold">General results</h2></div><span className="text-sm text-muted-foreground">Series {series}{demo ? ' · Demo' : ''}</span></div>
        {demo && series === 6 ? <div className="p-5 sm:p-6"><div className="mb-5 text-center text-sm leading-relaxed"><p className="font-bold">TANZANIA ADVANCED SOCRATIC SCHOOLS ASSOCIATION</p><p>ADVANCED LEVEL GEOGRAPHY · SERIES 6</p><p className="font-bold mt-2 text-primary">GENERAL SCHOOL PERFORMANCE — DEMONSTRATION</p></div><div className="overflow-x-auto"><table className="w-full border-collapse text-sm"><caption className="sr-only">Demo general school results</caption><thead className="bg-muted"><tr>{['School','Region','Candidates','Sat','Absent','Average'].map(h => <th key={h} scope="col" className={cell}>{h}</th>)}</tr></thead><tbody>{demoSchools.map(s => { const summary = summarize(s.candidates); return <tr key={s.id}><td className={cell}><button className="min-h-11 text-primary font-semibold underline underline-offset-4 text-left" onClick={() => update({ region: s.region.toUpperCase(), school: s.id }, ['search'])}>{s.school_name}</button></td><td className={cell}>{s.region}</td><td className={cell}>{s.candidates.length}</td><td className={cell}>{summary.sat}</td><td className={cell}>{summary.absent}</td><td className={cell}>{summary.average ?? '—'}</td></tr>; })}</tbody></table></div></div> : live && generalQuery.isPending ? <p role="status" className="p-6 text-muted-foreground">Loading general results…</p> : live && generalQuery.isError ? <div role="alert" className="p-6"><p>General results could not be loaded.</p><Button variant="outline" className="mt-3" onClick={() => generalQuery.refetch()}>Retry general results</Button></div> : live && documents.some(d => d.value) ? <div className="p-5 sm:p-6 space-y-8">{documents.filter(d => d.value).map(d => <ResultDocumentPreview key={`${series}-${d.title}-${d.value}`} title={d.title} value={d.value!} />)}</div> : <div className="p-6 sm:p-8"><p className="font-semibold">No results available for this view</p><p className="mt-2 text-sm text-muted-foreground">{demo ? 'The demonstration is available in Series 6.' : mode === 'empty' ? 'The desk is ready for your official examination results.' : `General results for Series ${series} have not been published.`}</p></div>}
      </section>

      <section aria-labelledby="school-heading" className="border border-border bg-card">
        <div className="border-b border-border p-5 sm:px-6"><p className="section-label mb-2">02 / School results</p><h2 id="school-heading" className="text-2xl font-bold">Find your school</h2><p className="mt-2 text-sm text-muted-foreground">Region → School → Candidate results</p></div>
        <div className="p-5 sm:p-6 space-y-5">
          {region && <nav aria-label="Results navigation" className="flex flex-wrap items-center gap-2 text-sm"><button className="min-h-11 text-primary underline underline-offset-4" onClick={() => update({}, ['region', 'school', 'search'])}>All regions</button><ChevronRight className="h-4 w-4" aria-hidden="true" />{selected ? <><button className="min-h-11 text-primary underline underline-offset-4" onClick={() => update({}, ['school'])}>{region}</button><ChevronRight className="h-4 w-4" aria-hidden="true" /><span>{selected.school_name}</span></> : <span aria-current="page">{region}</span>}</nav>}
          {live && schoolsQuery.isPending ? <p role="status">Loading regions…</p> : live && schoolsQuery.isError ? <div role="alert"><p>Schools could not be loaded.</p><Button variant="outline" className="mt-3" onClick={() => schoolsQuery.refetch()}>Retry schools</Button></div> : !regions.length ? <p className="text-muted-foreground">No schools to display in this view.</p> : !region ? <><h3 className="font-semibold">Choose your region</h3><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{regions.map(r => <button key={r} className="flex min-h-20 items-center justify-between gap-3 border border-border px-5 py-4 text-left transition-colors hover:bg-primary-light" onClick={() => update({ region: r }, ['school', 'search'])}><span><span className="block font-semibold text-primary">{r}</span><span className="mt-1 block text-sm text-muted-foreground">{schools.filter(s => s.region?.trim().toUpperCase() === r).length} schools</span></span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button>)}</div></> : selected ? <>
            <Button variant="outline" className="min-h-11" onClick={() => update({}, ['school'])}><ArrowLeft className="h-4 w-4 mr-2" />Back to schools</Button>
            {demo && demoSchool ? <ExamBroadsheet key={`${series}-${selected.id}`} candidates={demoSchool.candidates} demo schoolName={selected.school_name} region={selected.region} district={selected.district} centreNo={selected.registration_number} series={series} /> : live && schoolQuery.isPending ? <p role="status">Loading school results…</p> : live && schoolQuery.isError ? <div role="alert"><p>School results could not be loaded.</p><Button variant="outline" className="mt-3" onClick={() => schoolQuery.refetch()}>Retry school results</Button></div> : schoolQuery.data?.individual_results_url ? <ExamBroadsheet key={`${series}-${selected.id}`} fileValue={schoolQuery.data.individual_results_url} schoolName={selected.school_name} region={selected.region} district={selected.district} centreNo={selected.registration_number} series={series} /> : <p className="text-muted-foreground">No published results for {selected.school_name} in Series {series}.</p>}
          </> : <><div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><h3 className="font-semibold">Schools in {region}</h3><Input className="sm:max-w-xs min-h-11" aria-label="Search schools in this region" placeholder="Search school name" value={search} onChange={e => update({ search: e.target.value }, ['school'])} /></div><div className="divide-y divide-border border border-border">{filteredSchools.map(s => <button key={s.id} className="flex w-full min-h-16 items-center justify-between gap-4 p-4 text-left hover:bg-primary-light" onClick={() => update({ school: s.id })}><span><span className="block font-semibold text-primary">{s.school_name}</span><span className="block mt-1 text-sm text-muted-foreground">{s.district || s.region}{s.registration_number ? ` · ${s.registration_number}` : ''}</span></span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button>)}{!filteredSchools.length && <p className="p-5 text-muted-foreground">No schools match your search.</p>}</div></>}
        </div>
      </section>
      <div className="flex flex-wrap justify-between gap-4 text-sm border-t border-border pt-5"><p className="text-muted-foreground">TASSA Academic Secretariat · Examination results desk</p>{!live && <button className="min-h-11 text-primary underline underline-offset-4" onClick={() => update({ view: 'published' }, ['region', 'school', 'search'])}>View existing published results</button>}{live && DEMO_RESULTS_ENABLED && <Link className="min-h-11 text-primary underline underline-offset-4" to="/results?view=demo&series=6">Demo preview</Link>}</div>
    </div>
  </div>;
}

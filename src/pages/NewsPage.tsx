import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useNews } from '@/hooks/use-academic-content';
import { toCirculars } from '@/lib/circulars';

export default function NewsPage() {
  const news = useNews();
  const { hash } = useLocation();
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('All');
  const all = useMemo(() => toCirculars(news.data ?? []), [news.data]);
  const years = useMemo(() => Array.from(new Set(all.map(c => c.year))), [all]);
  const items = all.filter(c => (year === 'All' || String(c.year) === year) && `${c.ref} ${c.title} ${c.content}`.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => { if (hash && all.length) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); }, [hash, all.length]);
  return <div>
    <header className="page-heading"><div className="page-shell"><p className="section-label mb-3">Academic Secretariat</p><h1 className="text-3xl sm:text-4xl font-bold">Circulars & notices</h1><p className="text-muted-foreground mt-3 max-w-2xl">Official circulars issued to member schools. Quote the reference number in any correspondence.</p></div></header>
    <div className="page-shell py-10">
      <div className="flex flex-col sm:flex-row gap-4 justify-between mb-6">
        <div className="relative sm:w-96"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search circulars" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by reference or subject" className="pl-10" /></div>
        <div className="flex gap-2 flex-wrap">{['All', ...years.map(String)].map(y => <Button key={y} size="sm" variant={year === y ? 'default' : 'outline'} onClick={() => setYear(y)}>{y}</Button>)}</div>
      </div>
      {news.isLoading ? <p className="text-muted-foreground">Loading circulars…</p>
        : news.isError ? <div><p className="text-destructive mb-4">Circulars could not be loaded.</p><Button onClick={() => news.refetch()}>Try again</Button></div>
        : !items.length ? <p className="py-16 text-center text-muted-foreground border border-border">{search || year !== 'All' ? 'No circulars match your search.' : 'No circulars have been issued yet.'}</p>
        : <div className="border border-border divide-y divide-border bg-card">
          <div className="hidden md:grid grid-cols-[13rem_8rem_1fr] gap-4 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground bg-muted"><span>Reference</span><span>Date issued</span><span>Subject</span></div>
          {items.map(c => <details id={c.id} key={c.id} open={hash === `#${c.id}`} className="group scroll-mt-32">
            <summary className="cursor-pointer list-none grid md:grid-cols-[13rem_8rem_1fr] gap-1 md:gap-4 px-5 py-4 hover:bg-muted/50">
              <span className="font-mono text-xs text-primary pt-1">{c.ref}</span>
              <time className="text-sm text-muted-foreground">{format(parseISO(c.created_at), 'dd MMM yyyy')}</time>
              <span><span className="font-semibold">{c.title}</span><span className="ml-3 text-xs uppercase tracking-wide text-muted-foreground">{c.kind}</span></span>
            </summary>
            <div className="px-5 pb-6 md:pl-[22rem]">
              <p className="whitespace-pre-wrap leading-relaxed break-words">{c.content}</p>
              <p className="mt-6 text-sm text-muted-foreground">Issued by the Academic Secretariat & Evaluation Committee, TASSA.</p>
            </div>
          </details>)}
        </div>}
    </div>
  </div>;
}

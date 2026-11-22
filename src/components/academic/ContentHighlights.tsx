import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { toCirculars } from '@/lib/circulars';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useNews, useEvents } from '@/hooks/use-academic-content';
import { Reveal } from '@/components/Reveal';

export default function ContentHighlights() {
  const news = useNews();
  const events = useEvents();
  const circulars = useMemo(() => toCirculars(news.data ?? []), [news.data]);
  const today = format(new Date(), 'yyyy-MM-dd');
  const upcoming = (events.data ?? []).filter(e => (e.event_end_date ?? e.event_start_date ?? e.event_date) >= today).slice(0, 3);
  return <section className="py-16 border-b border-border"><div className="page-shell grid gap-12 lg:grid-cols-2">
    <Reveal variant="up"><div className="mb-6"><p className="section-label mb-2">Academic Secretariat</p><h2 className="text-2xl font-bold">Latest circulars</h2></div>
      {news.isError ? <p className="text-muted-foreground">Circulars are unavailable right now.</p> : news.isLoading ? <p className="text-muted-foreground">Loading circulars…</p> : !news.data?.length ? <p className="border-t border-border py-8 text-muted-foreground">No circulars issued yet.</p> : circulars.slice(0,3).map(n => <Link key={n.id} to={`/news#${n.id}`} className="block border-t border-border py-5 group"><p className="text-xs text-muted-foreground mb-2"><span className="font-mono text-primary">{n.ref}</span> · {format(parseISO(n.created_at), 'dd MMM yyyy')}</p><h3 className="font-semibold group-hover:text-primary">{n.title}</h3><p className="text-sm text-muted-foreground line-clamp-2 mt-2">{n.content}</p></Link>)}
      <Button asChild variant="link" className="px-0 mt-3"><Link to="/news">All circulars</Link></Button>
    </Reveal>
    <Reveal variant="up" delay={100}><div className="mb-6"><p className="section-label mb-2">Academic calendar</p><h2 className="text-2xl font-bold">Upcoming events</h2></div>
      {events.isError ? <p className="text-muted-foreground">The schedule is unavailable right now.</p> : events.isLoading ? <p className="text-muted-foreground">Loading events…</p> : !upcoming.length ? <div className="border-t border-border py-8 text-muted-foreground">No upcoming events published.</div> : upcoming.map(e => <Link key={e.id} to="/events" className="flex gap-5 border-t border-border py-5 group"><div className="w-14 shrink-0 text-center text-primary"><p className="text-xs uppercase">{format(parseISO(e.event_start_date ?? e.event_date),'MMM')}</p><p className="text-3xl font-bold">{format(parseISO(e.event_start_date ?? e.event_date),'dd')}</p></div><div><p className="text-xs text-muted-foreground mb-1">Series {e.series_number}</p><h3 className="font-semibold group-hover:text-primary">{e.event_name}</h3><p className="text-sm text-muted-foreground mt-1">{e.responsible_person}</p></div></Link>)}
      <Button asChild variant="link" className="px-0 mt-3"><Link to="/events">Full calendar</Link></Button>
    </Reveal>
  </div></section>;
}

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { FileText, School, CheckSquare, CreditCard } from 'lucide-react';
import { Reveal } from '@/components/Reveal';
import AchievementsSection from '@/components/AchievementsSection';
import ExamCountdown from '@/components/ExamCountdown';
import LeadershipSection from '@/components/LeadershipSection';
import ContentHighlights from '@/components/academic/ContentHighlights';
import classroomImage from '@/assets/tassa-geography-2027.asset.json';
import classroomVideo from '@/assets/tassa-geography-loop.asset.json';
import AcademicBackground from '@/components/AcademicBackground';
import founderImage from '@/assets/founder-daudi-manumba.jpg';
import { supabase } from '@/integrations/supabase/client';

const schoolActions = [
  { title: 'Register a school', description: 'Join the member school register', to: '/registration', icon: School },
  { title: 'Confirm participation', description: 'Confirm your examination series', to: '/participation', icon: CheckSquare },
  { title: 'Submit results', description: 'Send your school marksheet', to: '/submit-results', icon: FileText },
  { title: 'Payment status', description: 'Check your school payment record', to: '/payment-status', icon: CreditCard },
];

const HomePage = () => {
  const [schools, setSchools] = useState<{ id: string; school_name: string; region: string }[]>([]);
  const [schoolStatus, setSchoolStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    (supabase.rpc as any)('get_public_schools').then(({ data, error }: any) => {
      setSchools(data ?? []);
      setSchoolStatus(error ? 'error' : 'ready');
    });
  }, []);
  const regions = Object.entries(schools.reduce<Record<string, typeof schools>>((acc, s) => { const raw = s.region?.trim().toLowerCase(); const r = raw ? raw.replace(/\b\w/g, c => c.toUpperCase()) : 'Other regions'; (acc[r] ||= []).push(s); return acc; }, {})).sort((a, b) => b[1].length - a[1].length);

  return <div className="bg-background">
    <section className="relative isolate overflow-hidden text-hero-foreground">
      <AcademicBackground imageUrl={classroomImage.url} videoUrl={classroomVideo.url} />
      <div className="hero-photo-shade absolute inset-0 -z-10" />
      <div className="page-shell py-14 sm:py-20 lg:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] mb-5 text-hero-foreground/80">Est. in Geita · United Republic of Tanzania</p>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.12] max-w-2xl">Tanzania Advanced Socratic Schools Association</h1>
        <p className="text-base sm:text-lg text-hero-foreground/85 mt-6 max-w-xl leading-relaxed">The examining association for Advanced Level geography series — coordinating examinations, publishing results and recognising achievement among member schools.</p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Button asChild size="lg" className="min-h-12 bg-brass text-brass-foreground hover:bg-brass/90"><Link to="/results">View examination results</Link></Button>
          <Link to="/registered-schools" className="inline-flex min-h-12 items-center px-3 font-semibold text-hero-foreground underline decoration-hero-foreground/40 underline-offset-4 hover:decoration-hero-foreground">Member schools</Link>
        </div>
      </div>
    </section>
    <nav aria-label="School quick links" className="border-b border-border bg-card">
      <div className="page-shell grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {schoolActions.map(a => <Link key={a.to} to={a.to} className="task-link border-b border-border last:border-b-0 sm:even:border-l sm:[&:nth-child(3)]:border-b-0 lg:border-b-0 lg:border-l lg:first:border-l-0"><a.icon className="h-6 w-6 shrink-0 text-primary" /><span><span className="block font-semibold text-sm sm:text-base">{a.title}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{a.description}</span></span></Link>)}
      </div>
    </nav>
    <div className="page-shell"><ExamCountdown /></div>
    <ContentHighlights />
    <section className="py-16 bg-secondary/50 border-b border-border">
      <div className="page-shell grid md:grid-cols-[240px_1fr] gap-8 md:gap-14 items-center">
        <Reveal variant="up"><Link to="/about"><img src={founderImage} alt="Sir Daudi Musula Manumba, Co-Founder and Supervisor" className="w-56 h-64 object-cover object-top border border-border" loading="lazy" /></Link></Reveal>
        <Reveal variant="up"><p className="section-label mb-3">Our leadership</p><h2 className="text-3xl font-bold mb-6"><Link to="/about" className="hover:text-primary">Committed to education.<br />United by excellence.</Link></h2><h3 className="text-xl font-semibold">Sir Daudi Musula Manumba</h3><p className="text-primary mt-2">Co-Founder &amp; Supervisor</p></Reveal>
      </div>
    </section>
    <LeadershipSection />
    <section className="py-16 bg-background overflow-hidden border-y border-border">
      <div className="page-shell">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8"><div><p className="section-label mb-3">Member schools</p><h2 className="text-3xl font-bold"><Link to="/registered-schools" className="hover:text-primary">Directory by region</Link></h2>{schoolStatus === 'ready' && schools.length > 0 && <p className="text-muted-foreground mt-3">{schools.length} registered schools. </p>}</div></div>
        {schoolStatus === 'loading' ? <p className="text-muted-foreground py-6">Loading registered schools…</p> : schoolStatus === 'error' ? <p className="text-muted-foreground py-6">The school directory is unavailable right now.</p> : !schools.length ? <p className="text-muted-foreground py-6">No schools registered yet.</p> : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 border-t border-border">{regions.slice(0, 6).map(([region, list]) => <div key={region} className="py-5 border-b border-border"><div className="flex items-baseline justify-between mb-2"><h3 className="text-lg">{region}</h3><span className="text-xs text-muted-foreground tabular-nums">{list.length} {list.length === 1 ? 'school' : 'schools'}</span></div><ul className="text-sm text-muted-foreground space-y-1">{list.slice(0, 4).map(s => <li key={s.id} className="truncate">{s.school_name}</li>)}{list.length > 4 && <li><Link to="/registered-schools" className="text-primary underline-offset-4 hover:underline">and {list.length - 4} more</Link></li>}</ul></div>)}</div>}
      </div>
    </section>
    <AchievementsSection />
    <section className="bg-secondary border-t border-border py-12"><div className="page-shell flex flex-col md:flex-row justify-between md:items-center gap-6"><div><p className="section-label mb-2">For your school</p><h2 className="text-2xl font-bold">Resources for the next step</h2></div><div className="flex flex-wrap gap-3"><Button asChild><Link to="/resources">Documents & resources</Link></Button></div></div></section>
  </div>;
};
export default HomePage;

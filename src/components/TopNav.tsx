import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, LogOut, Snowflake } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

const links = [
  { title: 'Results', url: '/results' },
  { title: 'Schools', url: '/registered-schools' },
  { title: 'Circulars', url: '/news' },
  { title: 'Resources', url: '/resources' },
  { title: 'Contact', url: '/contact' },
];

export function TopNav({ christmasSeason = false, snowEnabled = true, onToggleSnow }: {
  christmasSeason?: boolean;
  snowEnabled?: boolean;
  onToggleSnow?: () => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  const signOut = async () => { await supabase.auth.signOut(); navigate('/'); };
  return <header className="sticky top-0 z-50 border-b border-border bg-card shadow-sm">
    <div className="border-b border-brass/40 bg-primary text-primary-foreground"><div className="page-shell flex min-h-11 items-center justify-between gap-3 text-[11px] sm:text-xs"><span className="flex items-center gap-2">{christmasSeason && <Snowflake className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />}{christmasSeason ? 'Wishing our school community a peaceful Christmas' : 'Advanced Level Geography Series Examinations'}</span>{christmasSeason ? <button type="button" onClick={onToggleSnow} className="snow-toggle min-h-11 shrink-0 px-2 font-semibold text-primary-foreground underline decoration-primary-foreground/40 underline-offset-4 hover:decoration-primary-foreground" aria-pressed={snowEnabled}>{snowEnabled ? 'Hide snow' : 'Show snow'}</button> : <span className="hidden sm:block text-primary-foreground/75">Geita, Tanzania</span>}</div></div>
    <div className="page-shell flex min-h-24 items-center justify-between gap-4 py-4 sm:py-5">
      <Link to="/" aria-label="TASSA home" className="flex min-w-0 items-center gap-3 sm:gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-brass/70 bg-primary text-brass sm:h-14 sm:w-14"><GraduationCap className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" /></div><div><span className="block font-heading text-3xl font-bold leading-none tracking-wide text-primary sm:text-4xl">TASSA</span><span className="mt-1.5 block max-w-64 text-[11px] leading-tight text-muted-foreground sm:max-w-none sm:text-sm">Tanzania Advanced Socratic<br className="sm:hidden" /> Schools Association</span></div></Link>
      <div className="hidden lg:flex items-center gap-6"><span className="border-r border-border pr-6 text-right text-xs leading-relaxed text-muted-foreground">Advanced Level Geography<br /><span className="font-semibold text-primary">Geita, Tanzania</span></span><Button asChild variant="outline"><Link to={user ? '/admin' : '/auth'}>{user ? 'Admin panel' : 'Staff login'}</Link></Button>{user && <Button onClick={signOut} variant="ghost" size="icon" aria-label="Sign out"><LogOut /></Button>}</div>
      <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="outline" className="lg:hidden min-h-11"><Menu className="h-4 w-4" />Menu</Button></SheetTrigger><SheetContent className="w-[90vw] max-w-sm overflow-y-auto bg-card text-card-foreground"><SheetTitle className="mb-6 text-primary">TASSA Menu</SheetTitle><nav aria-label="Mobile navigation" className="space-y-2">{links.map(link => <Button key={link.url} asChild variant={pathname === link.url ? 'secondary' : 'ghost'} className="min-h-12 w-full justify-start"><Link to={link.url}>{link.title}</Link></Button>)}<div className="border-t border-border pt-4"><Button asChild className="min-h-12 w-full"><Link to={user ? '/admin' : '/auth'}>{user ? 'Admin panel' : 'Staff login'}</Link></Button>{user && <Button onClick={signOut} variant="outline" className="mt-2 w-full"><LogOut />Sign out</Button>}</div></nav></SheetContent></Sheet>
    </div>
    <div className="hidden border-t border-border/70 bg-background lg:block"><nav aria-label="Main navigation" className="page-shell flex items-center gap-6">{links.map(link => <NavLink key={link.url} to={link.url} className={({ isActive }) => cn('flex min-h-12 items-center border-b-2 px-1 text-sm font-semibold transition-colors hover:text-primary', isActive ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>{link.title}</NavLink>)}</nav></div>
  </header>;
}

import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, LogOut } from 'lucide-react';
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

export function TopNav() {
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
  return <header className="sticky top-0 z-50 border-b border-border bg-card">
    <div className="bg-primary text-primary-foreground"><div className="page-shell flex items-center justify-between gap-4 py-2 text-[11px] sm:text-xs"><span>Advanced Level Geography Series Examinations</span><span className="hidden sm:block text-primary-foreground/75">Geita, Tanzania</span></div></div>
    <div className="page-shell flex min-h-24 items-center justify-between gap-4 py-4">
      <Link to="/" aria-label="TASSA home" className="flex min-w-0 items-center gap-3"><div className="flex h-12 w-12 shrink-0 items-center justify-center border border-primary/20 bg-primary-light text-primary"><GraduationCap className="h-7 w-7" /></div><div><span className="block font-heading text-3xl font-bold leading-none text-primary">TASSA</span><span className="mt-1 block max-w-64 text-[11px] leading-tight text-muted-foreground">Tanzania Advanced Socratic<br className="sm:hidden" /> Schools Association</span></div></Link>
      <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1 xl:gap-3">{links.map(link => <NavLink key={link.url} to={link.url} className={({ isActive }) => cn('flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold transition-colors hover:text-primary', isActive ? 'border-primary text-primary' : 'border-transparent text-muted-foreground')}>{link.title}</NavLink>)}</nav>
      <div className="hidden lg:flex items-center gap-2"><Button asChild variant="outline"><Link to={user ? '/admin' : '/auth'}>{user ? 'Admin panel' : 'Staff login'}</Link></Button>{user && <Button onClick={signOut} variant="ghost" size="icon" aria-label="Sign out"><LogOut /></Button>}</div>
      <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="outline" className="lg:hidden min-h-11"><Menu className="h-4 w-4" />Menu</Button></SheetTrigger><SheetContent className="w-[90vw] max-w-sm overflow-y-auto bg-card text-card-foreground"><SheetTitle className="mb-6 text-primary">TASSA Menu</SheetTitle><nav aria-label="Mobile navigation" className="space-y-2">{links.map(link => <Button key={link.url} asChild variant={pathname === link.url ? 'secondary' : 'ghost'} className="min-h-12 w-full justify-start"><Link to={link.url}>{link.title}</Link></Button>)}<div className="border-t border-border pt-4"><Button asChild className="min-h-12 w-full"><Link to={user ? '/admin' : '/auth'}>{user ? 'Admin panel' : 'Staff login'}</Link></Button>{user && <Button onClick={signOut} variant="outline" className="mt-2 w-full"><LogOut />Sign out</Button>}</div></nav></SheetContent></Sheet>
    </div>
  </header>;
}

import { useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity, Award, BarChart3, Calendar, Clock, CreditCard, FileText,
  GraduationCap, LayoutDashboard, LogOut, Megaphone, Radar, RefreshCw,
  Search, Settings, ShieldAlert, Store, Trophy, Upload, Users, Crown,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

type Tool = { title: string; description: string; path: string; icon: LucideIcon };
type Group = { title: string; icon: LucideIcon; tools: Tool[] };
const groups: Group[] = [
  { title: "Schools & payments", icon: Users, tools: [
    { title: "School management", description: "Manage registered schools and participation.", path: "/admin/schools", icon: Users },
    { title: "Payment status", description: "Review and update school payments.", path: "/admin/payments", icon: CreditCard },
  ] },
  { title: "Results & awards", icon: Trophy, tools: [
    { title: "Results submissions", description: "Review results submitted by teachers.", path: "/admin/submissions", icon: Upload },
    { title: "Top students & schools", description: "Manage and publish top performers.", path: "/admin/results", icon: BarChart3 },
    { title: "School results links", description: "Publish links to school results.", path: "/admin/school-results", icon: FileText },
    { title: "Hall of Excellence", description: "Manage featured students and schools.", path: "/admin/hall-of-excellence", icon: Trophy },
    { title: "Certificates & IDs", description: "Generate certificates and staff IDs.", path: "/admin/certificates", icon: Award },
  ] },
  { title: "Content & academics", icon: GraduationCap, tools: [
    { title: "News & announcements", description: "Manage association updates.", path: "/admin/news", icon: Megaphone },
    { title: "Store materials", description: "Publish books and teaching materials.", path: "/admin/store", icon: Store },
    { title: "Exam countdown", description: "Update the homepage exam timer.", path: "/admin/exam-settings", icon: Clock },
    { title: "Almanac", description: "Manage exam schedules.", path: "/admin/almanac", icon: Calendar },
    { title: "Academic Secretariat", description: "Manage committees and leadership.", path: "/admin/secretariat", icon: Crown },
  ] },
  { title: "System & security", icon: Settings, tools: [
    { title: "Security Operations Center", description: "Review security activity and alerts.", path: "/admin/soc", icon: Radar },
    { title: "Security logs", description: "Review recorded security events.", path: "/admin/security-logs", icon: ShieldAlert },
    { title: "Admin tools", description: "View administration guidance.", path: "/admin/tools", icon: Settings },
  ] },
];

type CountResult = { count: number | null; error: unknown };
async function safeCount(request: PromiseLike<CountResult>): Promise<number | null> {
  try {
    const { count, error } = await request;
    return error ? null : count;
  } catch {
    return null;
  }
}

async function fetchStats() {
  const [schools, confirmations, published, pending] = await Promise.all([
    safeCount(supabase.from("schools").select("id", { count: "exact", head: true })),
    safeCount(supabase.from("participation_confirmations").select("id", { count: "exact", head: true })),
    safeCount(supabase.from("general_results").select("id", { count: "exact", head: true }).eq("is_published", true)),
    safeCount(supabase.from("result_submissions").select("id", { count: "exact", head: true }).eq("status", "pending")),
  ]);
  return [
    { label: "Registered schools", value: schools, icon: Users, path: "/admin/schools" },
    { label: "Participation confirmations", value: confirmations, icon: GraduationCap, path: "/admin/schools" },
    { label: "Published result series", value: published, icon: BarChart3, path: "/admin/school-results" },
    { label: "Pending submissions", value: pending, icon: Upload, path: "/admin/submissions" },
  ];
}

export default function AdminPage() {
  const { userId, email } = useOutletContext<{ userId: string; email: string }>();
  const navigate = useNavigate();
  const [section, setSection] = useState("Overview");
  const [search, setSearch] = useState("");
  const [logoutError, setLogoutError] = useState(false);
  const stats = useQuery({
    queryKey: ["admin-dashboard-stats", userId],
    queryFn: fetchStats,
    staleTime: 30_000,
  });
  const visibleGroups = useMemo(() => {
    const term = search.trim().toLowerCase();
    return groups
      .filter(group => term || section === "Overview" || group.title === section)
      .map(group => ({
        ...group,
        tools: group.tools.filter(tool => !term || (tool.title + " " + tool.description + " " + group.title).toLowerCase().includes(term)),
      }))
      .filter(group => group.tools.length > 0);
  }, [section, search]);

  const chooseSection = (title: string) => {
    setSection(title);
    setSearch("");
  };
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) { setLogoutError(true); return; }
    navigate("/", { replace: true });
  };
  const hasUnavailable = stats.data?.some(item => item.value === null);

  return (
    <div className="bg-muted/30 min-h-[75vh]">
      <div className="mx-auto max-w-[1600px] lg:flex">
        <aside className="border-b bg-background p-4 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground"><Activity className="h-5 w-5" /></div>
            <div><p className="font-semibold">TASSA Admin</p><p className="text-xs text-muted-foreground">Management console</p></div>
          </div>
          <nav aria-label="Dashboard sections" className="flex flex-wrap gap-1 lg:flex-col">
            {[{ title: "Overview", icon: LayoutDashboard }, ...groups].map(({ title, icon: Icon }) => (
              <button key={title} type="button" aria-current={section === title ? "page" : undefined}
                onClick={() => chooseSection(title)}
                className={"flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
                  (section === title ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <Icon className="h-4 w-4 shrink-0" />{title}
              </button>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-10">
          <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">Administration</p>
              <h1 className="font-heading text-3xl font-bold tracking-tight">{section === "Overview" ? "Admin dashboard" : section}</h1>
              <p className="mt-1 break-all text-sm text-muted-foreground">{email || "Administrator account"}</p>
            </div>
            <Button variant="outline" onClick={logout}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
          </header>
          {logoutError && <p role="alert" className="mb-4 text-sm text-destructive">Sign out failed. Please try again.</p>}
          <section aria-labelledby="activity-title" className="mb-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="activity-title" className="text-lg font-semibold">Platform overview</h2>
              <Button variant="ghost" size="sm" onClick={() => stats.refetch()} disabled={stats.isFetching}>
                <RefreshCw className={"mr-2 h-4 w-4 " + (stats.isFetching ? "animate-spin" : "")} />Refresh
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(stats.data ?? []).map(({ label, value, icon: Icon, path }) => (
                <Link key={label} to={path} className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardContent className="flex items-start justify-between gap-2 p-4">
                      <div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums">{value === null ? "—" : value.toLocaleString()}</p></div>
                      <span className="rounded-lg bg-primary/10 p-2 text-primary"><Icon className="h-4 w-4" /></span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
              {stats.isLoading && <p role="status" className="text-sm text-muted-foreground">Loading platform statistics…</p>}
            </div>
            {hasUnavailable && <p role="status" className="mt-2 text-sm text-muted-foreground">Some statistics are unavailable. Refresh to try again.</p>}
          </section>
          <section aria-labelledby="tools-title">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="tools-title" className="text-xl font-semibold">Management tools</h2>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input aria-label="Search management tools" placeholder="Search tools…" className="pl-9" value={search}
                  onChange={event => { setSearch(event.target.value); setSection("Overview"); }} />
              </div>
            </div>
            {visibleGroups.map(group => (
              <div key={group.title} className="mb-7">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h3>
                <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                  {group.tools.map(({ title, description, path, icon: Icon }) => (
                    <Link key={path} to={path} className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <Card className="h-full transition-all group-hover:border-primary/50 group-hover:shadow-md">
                        <CardContent className="flex items-start gap-3 p-4">
                          <span className="rounded-lg bg-primary/10 p-2.5 text-primary"><Icon className="h-5 w-5" /></span>
                          <div><h4 className="font-semibold">{title}</h4><p className="mt-1 text-sm text-muted-foreground">{description}</p></div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            {!visibleGroups.length && <p role="status" className="text-muted-foreground">No tools match your search.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

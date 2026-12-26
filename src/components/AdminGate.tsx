import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Access =
  | { state: "checking" }
  | { state: "signed-out" }
  | { state: "denied" | "error" }
  | { state: "allowed"; userId: string; email: string };

export default function AdminGate() {
  const [access, setAccess] = useState<Access>({ state: "checking" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let generation = 0;
    let currentUserId: string | null = null;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    setAccess({ state: "checking" });

    // Run the role request outside the auth callback to avoid auth lock contention.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const current = ++generation;
      if (!session) {
        currentUserId = null;
        if (active) setAccess({ state: "signed-out" });
        return;
      }
      const sameUser = currentUserId === session.user.id;
      currentUserId = session.user.id;
      if (active && !sameUser) setAccess({ state: "checking" });
      const timer = setTimeout(async () => {
        timers.delete(timer);
        try {
          const { data, error } = await supabase.rpc("has_role", {
            _user_id: session.user.id,
            _role: "admin",
          });
          if (!active || current !== generation) return;
          if (error) setAccess({ state: "error" });
          else if (data !== true) setAccess({ state: "denied" });
          else setAccess({ state: "allowed", userId: session.user.id, email: session.user.email ?? "" });
        } catch {
          if (active && current === generation) setAccess({ state: "error" });
        }
      }, 0);
      timers.add(timer);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
      timers.forEach(clearTimeout);
    };
  }, [attempt]);

  if (access.state === "signed-out") return <Navigate to="/auth" replace />;
  if (access.state === "allowed") {
    return <Outlet context={{ userId: access.userId, email: access.email }} />;
  }
  return (
    <div className="container mx-auto max-w-lg px-4 py-20 text-center" role="status">
      {access.state === "checking" ? <p>Verifying admin access…</p> : (
        <>
          <h1 className="text-2xl font-bold">{access.state === "denied" ? "Access denied" : "Unable to verify access"}</h1>
          <p className="my-4 text-muted-foreground">
            {access.state === "denied" ? "An administrator account is required." : "Please try again or return to the home page."}
          </p>
          {access.state === "error" && <Button onClick={() => setAttempt(n => n + 1)}>Retry</Button>}
          <Button variant="outline" className="ml-2" asChild><a href="/">Home</a></Button>
        </>
      )}
    </div>
  );
}

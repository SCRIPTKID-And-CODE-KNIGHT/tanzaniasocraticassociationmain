import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminToolsPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Button variant="outline" asChild className="mb-6"><Link to="/admin">Back to dashboard</Link></Button>
      <h1 className="mb-2 text-3xl font-bold">Admin tools</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" />Access management</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Administrator privileges should be assigned individually through a trusted, server-side process.
          Bulk grants are disabled.
        </CardContent>
      </Card>
    </div>
  );
}

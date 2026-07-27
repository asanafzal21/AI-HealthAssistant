import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { auth, assessments } from "@/lib/localdb";
import { riskColor } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export function History() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data } = auth.getUser();
    if (!data.user) return;
    setRows(assessments.getAll(data.user.id));
    setLoading(false);
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Patient History</h1>
          <p className="text-muted-foreground">All your past health assessments.</p>
        </div>
        <Link to="/assessment"><Button>New assessment</Button></Link>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {!loading && rows.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-muted-foreground">No assessments yet.</p>
            <Link to="/assessment" className="mt-4 inline-block"><Button>Take your first assessment</Button></Link>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {rows.map((r) => (
          <Link key={r.id} to="/assessment/$id" params={{ id: r.id }}>
            <Card className="transition-colors hover:border-primary">
              <CardHeader className="pb-2">
                <CardDescription>{format(new Date(r.created_at), "PPP p")}</CardDescription>
                <CardTitle className="flex items-center gap-3 text-lg">
                  Score {r.risk_score}/100
                  <Badge className={riskColor(r.risk_level)}>{r.risk_level}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-2 text-sm text-muted-foreground">{r.summary}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

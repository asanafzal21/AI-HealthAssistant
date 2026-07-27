import { Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { assessments } from "@/lib/localdb";
import { riskColor } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Progress } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";

export function AssessmentResult() {
  const { id } = useParams({ strict: false });
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setRow(assessments.getById(id));
    setLoading(false);
  }, [id]);

  if (loading) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;
  if (!row) return <p className="p-6">Not found.</p>;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <Link to="/history" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to history
      </Link>

      <Card>
        <CardHeader>
          <CardDescription>{format(new Date(row.created_at), "PPP p")}</CardDescription>
          <CardTitle className="flex items-center gap-3">
            Risk Score: {row.risk_score}/100
            <Badge className={riskColor(row.risk_level)}>{row.risk_level}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={row.risk_score} />
          <p className="text-sm text-muted-foreground">{row.summary}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Top Disease Risks</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {(row.top_risks ?? []).map((r, i) => (
              <li key={i} className="rounded-md border p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{r.disease}</span>
                  <Badge variant="outline">{r.probability}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{r.reason}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Personalized Recommendations</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {(row.recommendations ?? []).map((r, i) => (
              <li key={i} className="rounded-md border p-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{r.category}</Badge>
                  <span className="font-medium">{r.title}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{r.detail}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Link to="/assessment"><Button variant="outline">Take another</Button></Link>
        <Link to="/chat"><Button>Discuss with AI Assistant</Button></Link>
      </div>
    </div>
  );
}

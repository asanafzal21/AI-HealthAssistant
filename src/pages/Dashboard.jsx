import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { auth, profiles, assessments } from "@/lib/localdb";
import { riskColor } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { HeartPulse, History, MapPin, MessageCircle, TrendingUp } from "lucide-react";
import { format } from "date-fns";

export function Dashboard() {
  const [profile, setProfile] = useState(null);
  const [assessmentList, setAssessmentList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data } = auth.getUser();
    if (!data.user) return;
    setProfile(profiles.get(data.user.id) ?? { full_name: data.user.full_name });
    setAssessmentList(assessments.getAll(data.user.id).slice(0, 5));
    setLoading(false);
  }, []);

  const latest = assessmentList[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}
        </h1>
        <p className="text-muted-foreground">Your health, at a glance.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Latest risk score</CardDescription>
            <CardTitle className="text-3xl">{latest ? `${latest.risk_score}/100` : "—"}</CardTitle>
          </CardHeader>
          <CardContent>
            {latest ? (
              <Badge className={riskColor(latest.risk_level)}>{latest.risk_level}</Badge>
            ) : (
              <p className="text-sm text-muted-foreground">No assessments yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Assessments taken</CardDescription>
            <CardTitle className="text-3xl">{assessmentList.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {latest ? `Last: ${format(new Date(latest.created_at), "MMM d, yyyy")}` : "Take your first!"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>AI assistant</CardDescription>
            <CardTitle className="text-lg">Ask anything, anytime</CardTitle>
          </CardHeader>
          <CardContent>
            <Link to="/chat"><Button size="sm" variant="outline"><MessageCircle className="mr-1.5 h-4 w-4" /> Open chat</Button></Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><HeartPulse className="h-5 w-5 text-primary" /> Take an assessment</CardTitle>
            <CardDescription>Answer a quick questionnaire to get your AI-powered risk analysis.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/assessment"><Button>Start assessment</Button></Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" /> Disease alerts near you</CardTitle>
            <CardDescription>See what diseases are spreading in your area and find nearby hospitals.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/disease-map"><Button variant="outline">View alerts</Button></Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><History className="h-5 w-5 text-primary" /> Patient history</CardTitle>
            <CardDescription>Review your past assessments and track trends.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/history"><Button variant="outline">View history</Button></Link>
          </CardContent>
        </Card>
      </div>

      {latest && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /> Latest recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{latest.summary}</p>
            <ul className="space-y-2">
              {(latest.recommendations ?? []).slice(0, 4).map((r, i) => (
                <li key={i} className="rounded-md border p-3">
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
      )}

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
    </div>
  );
}

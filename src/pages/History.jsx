import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { auth, assessments } from "@/lib/localdb";
import { riskColor } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";

const RISK_LEVEL_SCORE = { Low: 1, Moderate: 2, High: 3, "Very High": 4 };

function RiskTrendChart({ rows }) {
  const data = [...rows].reverse().map((r, i) => ({
    label: `#${i + 1}`,
    date: format(new Date(r.created_at), "MMM d"),
    score: r.risk_score,
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
        <Tooltip formatter={(v) => [`${v}/100`, "Risk Score"]} />
        <ReferenceLine y={75} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "Very High", fontSize: 10, fill: "#ef4444" }} />
        <ReferenceLine y={55} stroke="#f97316" strokeDasharray="4 4" label={{ value: "High", fontSize: 10, fill: "#f97316" }} />
        <ReferenceLine y={35} stroke="#eab308" strokeDasharray="4 4" label={{ value: "Moderate", fontSize: 10, fill: "#eab308" }} />
        <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function RiskBarChart({ rows }) {
  const data = [...rows].reverse().map((r, i) => ({
    label: format(new Date(r.created_at), "MMM d"),
    score: r.risk_score,
    fill: r.risk_score >= 75 ? "#ef4444" : r.risk_score >= 55 ? "#f97316" : r.risk_score >= 35 ? "#eab308" : "#22c55e",
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
        <Tooltip formatter={(v) => [`${v}/100`, "Risk Score"]} />
        <Bar dataKey="score" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <rect key={i} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function LatestRadarChart({ row }) {
  const fd = row.form_data ?? {};
  const smokerMap = { never: 0, former: 25, occasional: 60, daily: 100 };
  const alcoholMap = { never: 0, occasionally: 25, weekly: 60, daily: 100 };
  const exerciseMap = { none: 100, "1-2 times/week": 60, "3-4 times/week": 25, "5+ times/week": 0 };
  const stressMap = { low: 0, moderate: 33, high: 66, severe: 100 };
  const dietMap = { poor: 100, balanced: 50, healthy: 20, vegan: 10 };
  const bmi = fd.height_cm && fd.weight_kg ? fd.weight_kg / ((fd.height_cm / 100) ** 2) : 22;
  const bmiRisk = Math.min(100, Math.max(0, Math.abs(bmi - 22) * 5));
  const sleepRisk = Math.min(100, Math.abs((fd.sleep_hours ?? 7) - 7) * 20);

  const data = [
    { factor: "Smoking", value: smokerMap[fd.smoker] ?? 0 },
    { factor: "Alcohol", value: alcoholMap[fd.alcohol] ?? 25 },
    { factor: "Exercise", value: exerciseMap[fd.exercise] ?? 60 },
    { factor: "Stress", value: stressMap[fd.stress] ?? 33 },
    { factor: "Diet", value: dietMap[fd.diet] ?? 50 },
    { factor: "BMI", value: Math.round(bmiRisk) },
    { factor: "Sleep", value: Math.round(sleepRisk) },
  ];
  return (
    <ResponsiveContainer width="100%" height={260}>
      <RadarChart data={data}>
        <PolarGrid />
        <PolarAngleAxis dataKey="factor" tick={{ fontSize: 11 }} />
        <Radar dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.25} />
        <Tooltip formatter={(v) => [`${v}`, "Risk contribution"]} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function History() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartType, setChartType] = useState("line");

  useEffect(() => {
    const { data } = auth.getUser();
    if (!data.user) return;
    setRows(assessments.getAll(data.user.id));
    setLoading(false);
  }, []);

  const latest = rows[0];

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

      {rows.length >= 2 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle>Risk Score Over Time</CardTitle>
                <CardDescription>Comparison across all {rows.length} assessments</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant={chartType === "line" ? "default" : "outline"} onClick={() => setChartType("line")}>Line</Button>
                <Button size="sm" variant={chartType === "bar" ? "default" : "outline"} onClick={() => setChartType("bar")}>Bar</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {chartType === "line" ? <RiskTrendChart rows={rows} /> : <RiskBarChart rows={rows} />}
          </CardContent>
        </Card>
      )}

      {latest?.form_data && (
        <Card>
          <CardHeader>
            <CardTitle>Latest Assessment — Risk Factor Breakdown</CardTitle>
            <CardDescription>Higher value = higher risk contribution per factor</CardDescription>
          </CardHeader>
          <CardContent>
            <LatestRadarChart row={latest} />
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

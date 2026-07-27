import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { apiFetch } from "@/lib/utils";
import { assessments, auth } from "@/lib/localdb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/tabs-checkbox";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const familyOptions = ["Diabetes", "Hypertension", "Heart Disease", "Cancer", "Stroke", "None"];

export function Assessment() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [f, setF] = useState({
    age: 30, gender: "female", height_cm: 170, weight_kg: 70,
    smoker: "never", alcohol: "occasionally", exercise: "1-2 times/week",
    diet: "balanced", sleep_hours: 7, stress: "moderate",
    family_history: [], existing_conditions: "", symptoms: "",
  });

  function toggleFamily(v) {
    setF((s) => ({
      ...s,
      family_history: s.family_history.includes(v)
        ? s.family_history.filter((x) => x !== v)
        : [...s.family_history, v],
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const row = await apiFetch("/api/predict-risk", f);
      const { data } = auth.getUser();
      const { data: saved } = assessments.insert({ ...row, user_id: data.user?.id });
      toast.success("Assessment complete");
      navigate({ to: "/assessment/$id", params: { id: saved.id } });
    } catch (err) {
      toast.error(err.message ?? "Failed to run assessment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>Health Assessment</CardTitle>
          <CardDescription>Answer a few questions. Our AI will analyze your inputs and estimate disease risk and preventive actions.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Age</Label>
                <Input type="number" min={1} max={120} value={f.age} onChange={(e) => setF({ ...f, age: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={f.gender} onValueChange={(v) => setF({ ...f, gender: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Height (cm)</Label>
                <Input type="number" value={f.height_cm} onChange={(e) => setF({ ...f, height_cm: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Weight (kg)</Label>
                <Input type="number" value={f.weight_kg} onChange={(e) => setF({ ...f, weight_kg: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Smoking</Label>
                <Select value={f.smoker} onValueChange={(v) => setF({ ...f, smoker: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="never">Never</SelectItem>
                    <SelectItem value="former">Former</SelectItem>
                    <SelectItem value="occasional">Occasional</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Alcohol</Label>
                <Select value={f.alcohol} onValueChange={(v) => setF({ ...f, alcohol: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="never">Never</SelectItem>
                    <SelectItem value="occasionally">Occasionally</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Exercise frequency</Label>
                <Select value={f.exercise} onValueChange={(v) => setF({ ...f, exercise: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Rarely / never</SelectItem>
                    <SelectItem value="1-2 times/week">1-2 times/week</SelectItem>
                    <SelectItem value="3-4 times/week">3-4 times/week</SelectItem>
                    <SelectItem value="5+ times/week">5+ times/week</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Diet</Label>
                <Select value={f.diet} onValueChange={(v) => setF({ ...f, diet: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="poor">Mostly processed</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="healthy">Whole foods, plant-forward</SelectItem>
                    <SelectItem value="vegan">Vegan / vegetarian</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Average sleep (hours)</Label>
                <Input type="number" min={0} max={24} value={f.sleep_hours} onChange={(e) => setF({ ...f, sleep_hours: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Stress level</Label>
                <Select value={f.stress} onValueChange={(v) => setF({ ...f, stress: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="severe">Severe</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Family history</Label>
              <div className="flex flex-wrap gap-3">
                {familyOptions.map((o) => (
                  <label key={o} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                    <Checkbox checked={f.family_history.includes(o)} onCheckedChange={() => toggleFamily(o)} />
                    {o}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Existing conditions (optional)</Label>
              <Textarea rows={2} value={f.existing_conditions} onChange={(e) => setF({ ...f, existing_conditions: e.target.value })} placeholder="e.g. asthma, hypertension" />
            </div>
            <div className="space-y-2">
              <Label>Current symptoms (optional)</Label>
              <Textarea rows={3} value={f.symptoms} onChange={(e) => setF({ ...f, symptoms: e.target.value })} placeholder="Describe anything you've noticed recently" />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…</> : "Run AI Analysis"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

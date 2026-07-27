import { useEffect, useState } from "react";
import { auth, profiles } from "@/lib/localdb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export function Profile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState(null);
  const [p, setP] = useState({ full_name: "", age: "", gender: "", height_cm: "", weight_kg: "", medical_history: "" });

  useEffect(() => {
    const { data } = auth.getUser();
    if (!data.user) return;
    setEmail(data.user.email ?? "");
    setUserId(data.user.id);
    const profile = profiles.get(data.user.id);
    if (profile) {
      setP({
        full_name: profile.full_name ?? "",
        age: profile.age?.toString() ?? "",
        gender: profile.gender ?? "",
        height_cm: profile.height_cm?.toString() ?? "",
        weight_kg: profile.weight_kg?.toString() ?? "",
        medical_history: profile.medical_history ?? "",
      });
    } else {
      setP((prev) => ({ ...prev, full_name: data.user.full_name ?? "" }));
    }
    setLoading(false);
  }, []);

  function save() {
    if (!userId) return;
    setSaving(true);
    profiles.upsert({
      id: userId,
      full_name: p.full_name,
      age: p.age ? Number(p.age) : null,
      gender: p.gender || null,
      height_cm: p.height_cm ? Number(p.height_cm) : null,
      weight_kg: p.weight_kg ? Number(p.weight_kg) : null,
      medical_history: p.medical_history,
    });
    setSaving(false);
    toast.success("Profile saved");
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>Patient Profile</CardTitle>
          <CardDescription>{email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Full name</Label>
            <Input value={p.full_name} onChange={(e) => setP({ ...p, full_name: e.target.value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Age</Label>
              <Input type="number" value={p.age} onChange={(e) => setP({ ...p, age: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <Select value={p.gender} onValueChange={(v) => setP({ ...p, gender: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Height (cm)</Label>
              <Input type="number" value={p.height_cm} onChange={(e) => setP({ ...p, height_cm: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Weight (kg)</Label>
              <Input type="number" value={p.weight_kg} onChange={(e) => setP({ ...p, weight_kg: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Medical history</Label>
            <Textarea rows={4} value={p.medical_history} onChange={(e) => setP({ ...p, medical_history: e.target.value })} placeholder="Chronic conditions, medications, allergies, etc." />
          </div>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { apiFetch } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { AlertTriangle, Hospital, Loader2, MapPin, Navigation } from "lucide-react";

const severityColor = (s = "") => {
  const l = s.toLowerCase();
  if (l === "high") return "bg-destructive text-destructive-foreground";
  if (l === "moderate") return "bg-warning text-warning-foreground";
  return "bg-success text-success-foreground";
};

export function DiseaseMap() {
  const [input, setInput] = useState("");
  const [locationName, setLocationName] = useState("");
  const [coords, setCoords] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function geocode(query) {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`
    );
    const data = await res.json();
    if (!data.length) throw new Error("Location not found. Try a different city or region name.");
    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon), name: data[0].display_name.split(",").slice(0, 2).join(", ") };
  }

  async function fetchAlerts(lat, lon, name) {
    setLoading(true);
    setAlerts(null);
    setError("");
    try {
      const data = await apiFetch("/api/disease-alerts", { lat, lon, locationName: name });
      setAlerts(data);
      setLocationName(name);
      setCoords({ lat, lon });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!input.trim()) return;
    setError("");
    setLoading(true);
    try {
      const { lat, lon, name } = await geocode(input.trim());
      await fetchAlerts(lat, lon, name);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function handleAutoDetect() {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
          const data = await res.json();
          const name = data.address?.city || data.address?.town || data.address?.village || data.address?.county || "your area";
          setInput(name);
          await fetchAlerts(lat, lon, name);
        } catch {
          await fetchAlerts(lat, lon, "your area");
        }
      },
      () => {
        setLoading(false);
        setError("Location access denied. Please enter your location manually.");
      }
    );
  }

  const hospitalsUrl = coords
    ? `https://www.google.com/maps/search/hospitals/@${coords.lat},${coords.lon},13z`
    : `https://www.google.com/maps/search/hospitals+near+${encodeURIComponent(locationName || "me")}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Disease Alerts & Nearby Hospitals</h1>
        <p className="text-muted-foreground mt-1">Enter any city, region, or country to see current disease alerts.</p>
      </div>

      {/* Search bar */}
      <Card>
        <CardContent className="pt-4">
          <form onSubmit={handleSearch} className="flex gap-2 flex-col sm:flex-row">
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. Mumbai, New York, London…"
                className="w-full rounded-md border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Button type="submit" disabled={loading || !input.trim()}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <MapPin className="h-4 w-4 mr-1.5" />}
              Search
            </Button>
            <Button type="button" variant="outline" onClick={handleAutoDetect} disabled={loading}>
              <Navigation className="h-4 w-4 mr-1.5" />
              Auto-detect
            </Button>
          </form>
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-4 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-muted-foreground py-10 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" />
          Analyzing disease trends for {input || "your area"}…
        </div>
      )}

      {alerts && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Current Disease Alerts — {locationName}
              </CardTitle>
              <CardDescription>{alerts.overview}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.diseases?.map((d, i) => (
                <div key={i} className="rounded-md border p-3 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={severityColor(d.severity)}>{d.severity}</Badge>
                    <span className="font-medium">{d.name}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{d.description}</p>
                  <p className="text-sm font-medium">
                    What to do:{" "}
                    <span className="font-normal text-muted-foreground">{d.action}</span>
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-primary" />
                Preventive Tips for {locationName}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {alerts.tips?.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="text-primary font-bold">•</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Hospital className="h-5 w-5 text-primary" />
                Hospitals near {locationName}
              </CardTitle>
              <CardDescription>Find hospitals and clinics in this area.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row">
              <a href={hospitalsUrl} target="_blank" rel="noopener noreferrer">
                <Button>
                  <MapPin className="h-4 w-4 mr-1.5" />
                  Open in Google Maps
                </Button>
              </a>
              {coords && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=13/${coords.lat}/${coords.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline">
                    <MapPin className="h-4 w-4 mr-1.5" />
                    Open in OpenStreetMap
                  </Button>
                </a>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

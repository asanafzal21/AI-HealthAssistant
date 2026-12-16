import { useState } from "react";
import { apiFetch } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { AlertTriangle, Hospital, Loader2, MapPin, Navigation, Phone, ExternalLink } from "lucide-react";

const severityColor = (s = "") => {
  const l = s.toLowerCase();
  if (l === "high") return "bg-destructive text-destructive-foreground";
  if (l === "moderate") return "bg-warning text-warning-foreground";
  return "bg-success text-success-foreground";
};

// Map disease keywords to hospital specialities
const DISEASE_SPECIALITY_MAP = {
  cholera: "infectious disease", dengue: "infectious disease", malaria: "infectious disease",
  typhoid: "infectious disease", tuberculosis: "pulmonary", covid: "general",
  influenza: "general", flu: "general", pneumonia: "pulmonary",
  hepatitis: "gastroenterology", diarrhea: "gastroenterology",
  heart: "cardiology", stroke: "neurology", diabetes: "endocrinology",
  cancer: "oncology", skin: "dermatology", eye: "ophthalmology",
};

function getSpeciality(diseaseName = "") {
  const lower = diseaseName.toLowerCase();
  for (const [key, spec] of Object.entries(DISEASE_SPECIALITY_MAP)) {
    if (lower.includes(key)) return spec;
  }
  return "general";
}

async function fetchNearbyHospitals(lat, lon) {
  const radius = 10000; // 10km
  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="hospital"](around:${radius},${lat},${lon});
      way["amenity"="hospital"](around:${radius},${lat},${lon});
      node["amenity"="clinic"](around:${radius},${lat},${lon});
    );
    out body center 15;
  `;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: query,
  });
  const data = await res.json();
  return (data.elements ?? []).map((el) => ({
    id: el.id,
    name: el.tags?.name || el.tags?.["name:en"] || "Unnamed Hospital",
    type: el.tags?.amenity === "clinic" ? "Clinic" : "Hospital",
    phone: el.tags?.phone || el.tags?.["contact:phone"] || null,
    lat: el.lat ?? el.center?.lat,
    lon: el.lon ?? el.center?.lon,
  })).filter((h) => h.name !== "Unnamed Hospital" || h.phone);
}

export function DiseaseMap() {
  const [input, setInput] = useState("");
  const [locationName, setLocationName] = useState("");
  const [coords, setCoords] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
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
    setHospitals([]);
    setError("");
    try {
      const [data] = await Promise.all([
        apiFetch("/api/disease-alerts", { lat, lon, locationName: name }),
      ]);
      setAlerts(data);
      setLocationName(name);
      setCoords({ lat, lon });
      // Fetch hospitals separately so alerts show immediately
      setLoadingHospitals(true);
      fetchNearbyHospitals(lat, lon)
        .then(setHospitals)
        .catch(() => setHospitals([]))
        .finally(() => setLoadingHospitals(false));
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
                Hospitals & Clinics near {locationName}
              </CardTitle>
              <CardDescription>
                Recommended based on active disease alerts in this area.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loadingHospitals && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
                  <Loader2 className="h-4 w-4 animate-spin" /> Fetching nearby hospitals…
                </div>
              )}
              {!loadingHospitals && hospitals.length === 0 && (
                <p className="text-sm text-muted-foreground">No hospitals found in OpenStreetMap data for this area.</p>
              )}
              {hospitals.map((h) => {
                // Find matching disease for this hospital
                const matchedDisease = alerts?.diseases?.find(
                  (d) => getSpeciality(d.name) !== "general"
                    ? getSpeciality(d.name) === getSpeciality(h.name)
                    : true
                );
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name)}&center=${h.lat},${h.lon}`;
                return (
                  <div key={h.id} className="rounded-md border p-3 space-y-1">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Hospital className="h-4 w-4 text-primary shrink-0" />
                        <span className="font-medium text-sm">{h.name}</span>
                        <Badge variant="outline" className="text-xs">{h.type}</Badge>
                      </div>
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="h-7 text-xs">
                          <ExternalLink className="h-3 w-3 mr-1" /> Directions
                        </Button>
                      </a>
                    </div>
                    {h.phone && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        <a href={`tel:${h.phone}`} className="hover:text-foreground">{h.phone}</a>
                      </div>
                    )}
                    {matchedDisease && (
                      <p className="text-xs text-muted-foreground">
                        Relevant for: <span className="font-medium text-foreground">{matchedDisease.name}</span>
                      </p>
                    )}
                  </div>
                );
              })}
              {coords && (
                <div className="flex gap-2 pt-2 flex-wrap">
                  <a href={hospitalsUrl} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">
                      <MapPin className="h-3.5 w-3.5 mr-1.5" /> All hospitals on Google Maps
                    </Button>
                  </a>
                  <a href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=13/${coords.lat}/${coords.lon}`} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline">
                      <MapPin className="h-3.5 w-3.5 mr-1.5" /> OpenStreetMap
                    </Button>
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

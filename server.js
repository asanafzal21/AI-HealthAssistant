import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

async function callAI({ messages }) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("Missing GROQ_API_KEY in .env");

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: "openai/gpt-oss-20b", messages }),
  });
  if (res.status === 429) throw new Error("Rate limit exceeded. Please try again shortly.");
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Groq API error: ${res.status} - ${errBody}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

// Simple in-memory store for assessments (mirrors localdb on server side)
const serverAssessments = [];

function requireAuth(req, res) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) { res.status(401).json({ error: "Unauthorized" }); return null; }
  const userId = authHeader.replace("Bearer ", "").trim();
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return null; }
  return { userId };
}

app.post("/api/predict-risk", async (req, res) => {
  try {
    const auth = await requireAuth(req, res);
    if (!auth) return;

    // Step 1: Get risk score from XGBoost Flask service
    let xgbResult;
    try {
      const xgbRes = await fetch("http://localhost:5000/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
      });
      if (!xgbRes.ok) throw new Error("XGBoost service error");
      xgbResult = await xgbRes.json();
    } catch {
      return res.status(503).json({ error: "ML service unavailable. Make sure the Python Flask server is running on port 5000." });
    }

    const { risk_score, risk_level } = xgbResult;

    // Step 2: Use Groq only for top_risks, recommendations, summary
    const systemPrompt = `You are a medical AI assistant. Given a patient's health data and their pre-computed risk score, return a JSON object with this exact shape:
{
  "top_risks": [ { "disease": string, "probability": "Low"|"Moderate"|"High", "reason": string } ],
  "recommendations": [ { "title": string, "detail": string, "category": "Diet"|"Exercise"|"Lifestyle"|"Medical"|"Mental Health" } ],
  "summary": "2-3 sentence plain-language summary"
}
Return between 3 and 6 top_risks and 4 to 8 recommendations. Never include markdown fences. Return ONLY JSON.`;

    const content = await callAI({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Patient data:\n${JSON.stringify(req.body, null, 2)}\nXGBoost risk_score: ${risk_score}, risk_level: ${risk_level}\n\nProvide top_risks, recommendations, and summary JSON.` },
      ],
    });

    let parsed;
    try { parsed = JSON.parse(content); }
    catch { const m = content.match(/\{[\s\S]*\}/); parsed = m ? JSON.parse(m[0]) : { top_risks: [], recommendations: [], summary: content }; }

    const row = {
      id: crypto.randomUUID(),
      user_id: auth.userId,
      form_data: req.body,
      risk_score: Math.round(risk_score),
      risk_level: String(risk_level),
      top_risks: parsed.top_risks ?? [],
      recommendations: parsed.recommendations ?? [],
      summary: parsed.summary ?? "",
      created_at: new Date().toISOString(),
    };
    serverAssessments.push(row);
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages must be a non-empty array" });
    }

    const validMessages = messages.filter((m) => m?.role && typeof m?.content === "string" && m.content.trim());
    if (validMessages.length === 0) {
      return res.status(400).json({ error: "No valid messages provided" });
    }

    const latest = serverAssessments.filter((a) => a.user_id === auth.userId).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0] ?? null;

    const contextBlurb = latest
      ? `Latest assessment summary: risk_score=${latest.risk_score}, risk_level=${latest.risk_level}, summary=${latest.summary}`
      : "No prior assessment available.";
    const systemPrompt = `You are Aegis, an AI Public Health Assistant. Give clear, empathetic, evidence-informed guidance about preventive healthcare, lifestyle, symptoms, and general medical questions. Always add a brief safety note when symptoms may be serious, and remind users you are not a substitute for a licensed physician. Use markdown formatting. Keep answers concise unless asked for detail.\n\n${contextBlurb}`;

    const content = await callAI({ messages: [{ role: "system", content: systemPrompt }, ...validMessages.slice(-20)] });
    res.json({ content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/disease-alerts", async (req, res) => {
  try {
    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { lat, lon, locationName } = req.body;

    const systemPrompt = `You are a public health AI. Given a location, return a JSON object with this exact shape:
{
  "overview": "1-2 sentence summary of current health situation in the area",
  "diseases": [
    {
      "name": string,
      "severity": "Low" | "Moderate" | "High",
      "description": "brief description of the disease spread",
      "action": "what the user should do to stay safe"
    }
  ],
  "tips": ["tip1", "tip2", "tip3", "tip4", "tip5"]
}
Return 3-6 diseases relevant to the region/season. Return ONLY JSON, no markdown fences.`;

    const content = await callAI({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Location: ${locationName ?? "unknown"} (lat: ${lat}, lon: ${lon}). What diseases are currently spreading in this region? Provide realistic, region-appropriate health alerts.` },
      ],
    });

    let parsed;
    try { parsed = JSON.parse(content); }
    catch { const m = content.match(/\{[\s\S]*\}/); parsed = m ? JSON.parse(m[0]) : { overview: content, diseases: [], tips: [] }; }

    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3001, () => console.log("API server running on http://localhost:3001"));

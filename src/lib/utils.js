import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function riskColor(level = "") {
  const l = level.toLowerCase();
  if (l.includes("very high")) return "bg-destructive text-destructive-foreground";
  if (l.includes("high")) return "bg-destructive/80 text-destructive-foreground";
  if (l.includes("moderate")) return "bg-warning text-warning-foreground";
  if (l.includes("low")) return "bg-success text-success-foreground";
  return "bg-muted text-muted-foreground";
}

import { auth } from "./localdb.js";

export async function apiFetch(path, body) {
  const { data } = auth.getSession();
  const token = data?.session?.access_token;
  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the API server. Make sure the backend is running on port 3001.");
  }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); }
  catch { throw new Error("API server returned an unexpected response. Make sure the backend is running."); }
  if (!res.ok) throw new Error(json.error ?? "Request failed");
  return json;
}

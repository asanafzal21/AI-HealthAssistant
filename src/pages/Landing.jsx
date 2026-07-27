import { Link } from "@tanstack/react-router";
import { Activity, Brain, HeartPulse, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="font-semibold tracking-tight">Aegis Health</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/auth" search={{ mode: "signup" }}><Button>Get started</Button></Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="grid gap-12 md:grid-cols-2 md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              <Sparkles className="h-3.5 w-3.5" /> AI-driven preventive care
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight md:text-5xl">
              Your smart <span className="text-primary">public health</span> assistant.
            </h1>
            <p className="mt-5 max-w-lg text-muted-foreground">
              Take a private health assessment, get an AI-generated disease risk analysis with personalized preventive recommendations, and chat with an always-on health assistant.
            </p>
            <div className="mt-8 flex gap-3">
              <Link to="/auth" search={{ mode: "signup" }}><Button size="lg">Start free assessment</Button></Link>
              <Link to="/auth"><Button size="lg" variant="outline">I have an account</Button></Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: HeartPulse, title: "Risk prediction", body: "AI analyzes lifestyle & history to predict disease risk." },
              { icon: Activity, title: "Preventive plan", body: "Personalized diet, exercise & lifestyle actions." },
              { icon: MessageCircle, title: "Health chatbot", body: "24/7 conversational AI health assistant." },
              { icon: Brain, title: "Patient history", body: "Track assessments and progress over time." },
            ].map((f) => (
              <div key={f.title} className="rounded-xl border bg-card p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Aegis is educational and not a substitute for professional medical advice.
      </footer>
    </div>
  );
}

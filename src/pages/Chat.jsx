import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/primitives";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, MessageCircle, Plus, Send, ShieldCheck, Trash2 } from "lucide-react";

const KEY = "aegis_threads";

function loadThreads() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
function saveThreads(t) {
  localStorage.setItem(KEY, JSON.stringify(t));
}

export function Chat() {
  const params = useParams({ strict: false });
  const threadId = params?.threadId;
  const navigate = useNavigate();
  const [threads, setThreads] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  const active = useMemo(() => threads.find((t) => t.id === threadId), [threads, threadId]);

  useEffect(() => {
    const list = loadThreads();
    if (threadId && !list.find((t) => t.id === threadId)) {
      list.unshift({ id: threadId, title: "New chat", updatedAt: Date.now(), messages: [] });
      saveThreads(list);
    } else if (!threadId) {
      let target = list[0]?.id;
      if (!target) {
        target = crypto.randomUUID();
        const newList = [{ id: target, title: "New chat", updatedAt: Date.now(), messages: [] }];
        saveThreads(newList);
      }
      navigate({ to: "/chat/$threadId", params: { threadId: target }, replace: true });
      return;
    }
    setThreads(list);
  }, [threadId, navigate]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [active?.messages.length, sending]);

  useEffect(() => { textareaRef.current?.focus(); }, [threadId]);

  function persist(next) { setThreads(next); saveThreads(next); }

  function newChat() {
    const id = crypto.randomUUID();
    const next = [{ id, title: "New chat", updatedAt: Date.now(), messages: [] }, ...threads];
    persist(next);
    navigate({ to: "/chat/$threadId", params: { threadId: id } });
  }

  function deleteThread(id) {
    const next = threads.filter((t) => t.id !== id);
    persist(next);
    if (id === threadId) {
      if (next[0]) navigate({ to: "/chat/$threadId", params: { threadId: next[0].id } });
      else navigate({ to: "/chat" });
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || sending || !active) return;
    const userMsg = { role: "user", content: text };
    const withUser = threads.map((t) =>
      t.id === threadId
        ? { ...t, messages: [...t.messages, userMsg], updatedAt: Date.now(), title: t.messages.length === 0 ? text.slice(0, 40) : t.title }
        : t
    );
    persist(withUser);
    setInput("");
    setSending(true);
    try {
      const activeAfter = withUser.find((t) => t.id === threadId);
      const res = await apiFetch("/api/chat", { messages: activeAfter.messages });
      const assistantMsg = { role: "assistant", content: res.content };
      persist(withUser.map((t) => t.id === threadId ? { ...t, messages: [...t.messages, assistantMsg], updatedAt: Date.now() } : t));
    } catch (err) {
      toast.error(err.message ?? "Failed to send");
    } finally {
      setSending(false);
      requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }

  return (
    <div className="flex h-screen">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card md:flex">
        <div className="p-3">
          <Button className="w-full" onClick={newChat}><Plus className="mr-2 h-4 w-4" /> New chat</Button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {threads.map((t) => (
            <div key={t.id} className={cn("group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm", t.id === threadId ? "bg-secondary" : "hover:bg-muted")}>
              <button onClick={() => navigate({ to: "/chat/$threadId", params: { threadId: t.id } })} className="flex flex-1 items-center gap-2 truncate text-left">
                <MessageCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{t.title || "New chat"}</span>
              </button>
              <button onClick={(e) => { e.stopPropagation(); deleteThread(t.id); }} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive" aria-label="Delete">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center gap-2 border-b bg-card px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold">Aegis AI Health Assistant</div>
            <div className="text-xs text-muted-foreground">Educational — not a substitute for medical advice.</div>
          </div>
          <Button size="sm" variant="outline" className="ml-auto md:hidden" onClick={newChat}><Plus className="h-4 w-4" /></Button>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto bg-background px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {(!active || active.messages.length === 0) && (
              <Card className="p-6 text-center">
                <h2 className="text-lg font-semibold">How can I help today?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Ask about symptoms, prevention, nutrition, or your recent risk assessment.</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {["Explain my last risk assessment", "How can I lower my blood pressure naturally?", "What foods support heart health?", "How much sleep do adults need?"].map((s) => (
                    <button key={s} onClick={() => setInput(s)} className="rounded-md border p-3 text-left text-sm hover:bg-muted">{s}</button>
                  ))}
                </div>
              </Card>
            )}
            {active?.messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border text-card-foreground")}>
                  {m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
              </div>
            )}
          </div>
        </div>

        <div className="border-t bg-card p-3">
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask about your health…"
              rows={2}
              className="flex-1 resize-none"
            />
            <Button onClick={send} disabled={sending || !input.trim()} size="icon" className="h-10 w-10">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

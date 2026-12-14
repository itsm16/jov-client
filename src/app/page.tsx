"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  Loader2,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Waypoints,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ChatInput } from "@/components/chat/chat-input";
import { ChatMessage } from "@/components/chat/chat-message";
import { RunPanel } from "@/components/chat/run-panel";
import {
  getHealth,
  resumeRun,
  startRun,
  type HealthResponse,
  type RunResponse,
} from "@/lib/api";
import { newId, type ChatEntry, type PendingRun } from "@/lib/chat";

const PROMPTS = [
  { title: "Data Analyst, Bangalore", note: "Clear request" },
  { title: "Engineer, Texas", note: "Needs clarification" },
  { title: "Product Designer, London", note: "Design market" },
  { title: "Marketing Manager, New York", note: "Leadership role" },
];

const FEATURES = [
  { icon: ShieldCheck, label: "Pauses before tool calls" },
  { icon: Waypoints, label: "Clarifies vague requests" },
  { icon: ScanSearch, label: "Returns a sourced brief" },
];

const GREETING =
  "Tell me the role and market you want to research. I will clarify anything ambiguous, propose a search plan, and pause for your approval before running it.";

function message(entry: Omit<ChatEntry, "id">): ChatEntry {
  return { ...entry, id: newId() };
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function getUserId() {
  if (typeof window === "undefined") return "web-demo";
  const key = "talent-scout-user-id";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = `web-${newId().slice(0, 8)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

export default function Home() {
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "greeting",
      role: "assistant",
      kind: "text",
      content: GREETING,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("Thinking...");
  const [pending, setPending] = useState<PendingRun | null>(null);
  const [run, setRun] = useState<RunResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const hasUserMessage = messages.some((entry) => entry.role === "user");

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function check() {
      try {
        const next = await getHealth();
        if (!cancelled) setHealth(next);
      } catch {
        if (!cancelled) timer = window.setTimeout(check, 15_000);
      }
    }

    void check();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: messages.length > 2 ? "smooth" : "auto",
    });
  }, [messages, busy]);

  function push(entry: Omit<ChatEntry, "id">) {
    const next = message(entry);
    setMessages((current) => [...current, next]);
    return next;
  }

  function handleResponse(response: RunResponse) {
    setRun(response);

    if (response.status === "complete" && response.result) {
      setPending(null);
      push({
        role: "assistant",
        kind: "brief",
        result: response.result,
        errors: response.errors,
      });
      return;
    }

    if (response.status === "paused" && response.interrupt) {
      const kind = response.interrupt.kind;

      if (kind === "clarification") {
        const questions = response.interrupt.questions?.length
          ? response.interrupt.questions
          : ["Which specific role and city or region should I search?"];
        const entry = push({
          role: "assistant",
          kind: "clarification",
          questions,
          errors: response.errors,
        });
        setPending({
          kind: "clarification",
          threadId: response.thread_id,
          messageId: entry.id,
          questions,
        });
        return;
      }

      if (kind === "plan_approval") {
        const plan = response.interrupt.plan ?? response.plan;
        if (plan) {
          const entry = push({
            role: "assistant",
            kind: "plan",
            plan,
            errors: response.errors,
          });
          setPending({
            kind: "plan_approval",
            threadId: response.thread_id,
            messageId: entry.id,
            plan,
          });
          return;
        }
      }
    }

    setPending(null);
    push({
      role: "assistant",
      kind: "text",
      content:
        "The run paused without a known next step. Check the telemetry panel for details.",
      errors: response.errors,
    });
  }

  async function handleStart(text: string) {
    const request = text.trim();
    if (!request || busy || pending) return;

    push({ role: "user", kind: "text", content: request });
    setInput("");
    setRun(null);
    setBusy(true);
    setBusyLabel("Assessing clarity...");

    try {
      const response = await startRun({
        request,
        userId: getUserId(),
        autoApprove: false,
      });
      handleResponse(response);
    } catch (error) {
      push({
        role: "assistant",
        kind: "text",
        content: `I could not start the run. ${errorText(error)}`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleClarify(answers: Record<string, string>) {
    if (busy || pending?.kind !== "clarification") return;

    const summary = Object.values(answers).join(" · ");
    push({
      role: "user",
      kind: "text",
      content: summary || "No additional detail.",
    });
    setBusy(true);
    setBusyLabel("Reassessing the request...");

    try {
      const response = await resumeRun(pending.threadId, answers);
      handleResponse(response);
    } catch (error) {
      push({
        role: "assistant",
        kind: "text",
        content: `I could not resume the run. ${errorText(error)}`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove(feedback: string) {
    if (busy || pending?.kind !== "plan_approval") return;

    push({
      role: "user",
      kind: "text",
      content: feedback.trim()
        ? `Approved with note: ${feedback.trim()}`
        : "Approved the plan.",
    });
    setBusy(true);
    setBusyLabel("Running the search...");

    try {
      const response = await resumeRun(pending.threadId, {
        approved: true,
        feedback: feedback.trim(),
      });
      handleResponse(response);
    } catch (error) {
      push({
        role: "assistant",
        kind: "text",
        content: `I could not approve the plan. ${errorText(error)}`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleReject(feedback: string) {
    if (busy || pending?.kind !== "plan_approval") return;

    push({
      role: "user",
      kind: "text",
      content: feedback.trim()
        ? `Requested changes: ${feedback.trim()}`
        : "Requested a different plan.",
    });
    setBusy(true);
    setBusyLabel("Revising the plan...");

    try {
      const response = await resumeRun(pending.threadId, {
        approved: false,
        feedback: feedback.trim(),
      });
      handleResponse(response);
    } catch (error) {
      push({
        role: "assistant",
        kind: "text",
        content: `I could not revise the plan. ${errorText(error)}`,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-black text-white">
      <header className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-black/80 px-4 backdrop-blur-xl sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-white text-black">
            <ScanSearch className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white">
              Talent Scout
            </p>
            <p className="truncate text-[10px] text-white/35">
              Agentic market intelligence
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="hidden border-white/15 font-mono text-[9px] uppercase tracking-[0.12em] text-white/40 sm:inline-flex"
          >
            {health ? `${health.jobs_mode} source` : "connecting"}
          </Badge>
          <span
            className={`size-1.5 rounded-full ${
              health ? "bg-white" : "animate-pulse bg-white/40"
            }`}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto"
            role="log"
            aria-live="polite"
          >
            <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
              {!hasUserMessage ? (
                <section className="mb-8 border-b border-white/10 pb-8">
                  <Badge
                    variant="outline"
                    className="border-white/15 font-mono text-[9px] uppercase tracking-[0.18em] text-white/45"
                  >
                    <Sparkles className="size-3" />
                    Human in the loop
                  </Badge>
                  <h1 className="mt-4 max-w-2xl text-3xl font-medium leading-[1.08] tracking-[-0.03em] text-white sm:text-4xl">
                    Read the market before you apply.
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-white/45">
                    Give the agent a role and market. It clarifies ambiguity,
                    drafts a search plan, and pauses for approval before
                    spending a source call.
                  </p>

                  <div className="mt-6 grid gap-2 sm:grid-cols-2">
                    {PROMPTS.map((prompt) => (
                      <button
                        key={prompt.title}
                        type="button"
                        onClick={() => void handleStart(prompt.title)}
                        disabled={busy}
                        className="group flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:border-white/25 hover:bg-white/[0.05] disabled:opacity-40"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-xs text-white/75">
                            {prompt.title}
                          </span>
                          <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.12em] text-white/25">
                            {prompt.note}
                          </span>
                        </span>
                        <ArrowUpRight className="size-3.5 shrink-0 text-white/25 transition-colors group-hover:text-white/70" />
                      </button>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                    {FEATURES.map(({ icon: Icon, label }) => (
                      <div
                        key={label}
                        className="flex items-center gap-1.5 text-[10px] text-white/30"
                      >
                        <Icon className="size-3" />
                        {label}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <div className="space-y-6">
                {messages.map((entry) => (
                  <ChatMessage
                    key={entry.id}
                    entry={entry}
                    busy={busy}
                    active={pending?.messageId === entry.id}
                    onClarify={(answers) => void handleClarify(answers)}
                    onApprove={(feedback) => void handleApprove(feedback)}
                    onReject={(feedback) => void handleReject(feedback)}
                  />
                ))}

                {busy ? (
                  <div className="flex gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-white">
                      <Bot className="size-4" />
                    </div>
                    <div className="space-y-2">
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/30">
                        Scout
                      </p>
                      <div className="flex items-center gap-2 rounded-xl rounded-tl-sm border border-white/10 bg-white/[0.025] px-4 py-3 text-xs text-white/45">
                        <Loader2 className="size-3.5 animate-spin text-white/50" />
                        {busyLabel}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <ChatInput
            value={input}
            onChange={setInput}
            onSend={() => void handleStart(input)}
            busy={busy}
            disabled={Boolean(pending)}
            placeholder={
              pending?.kind === "clarification"
                ? "Answer the clarification card above..."
                : pending?.kind === "plan_approval"
                  ? "Approve or revise the plan above..."
                  : "Describe the role and market you want to research..."
            }
          />
        </main>

        <RunPanel health={health} run={run} pending={pending} busy={busy} />
      </div>
    </div>
  );
}

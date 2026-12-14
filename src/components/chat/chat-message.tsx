"use client";

import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Loader2,
  Send,
  TriangleAlert,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Markdown } from "@/components/chat/markdown";
import type { JobPosting } from "@/lib/api";
import type { ChatEntry } from "@/lib/chat";

function Avatar({ role }: { role: ChatEntry["role"] }) {
  const Icon = role === "assistant" ? Bot : User;
  return (
    <div
      className={
        role === "assistant"
          ? "flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-white"
          : "flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-black"
      }
    >
      <Icon className="size-4" />
    </div>
  );
}

function ClarificationCard({
  questions,
  busy,
  active = true,
  onSubmit,
}: {
  questions: string[];
  busy?: boolean;
  active?: boolean;
  onSubmit: (answers: Record<string, string>) => void;
}) {
  const [answers, setAnswers] = useState<string[]>(questions.map(() => ""));
  const canSubmit =
    active && answers.some((answer) => answer.trim().length > 0);

  return (
    <Card className="gap-0 border-white/15 bg-white/[0.025] py-0 ring-0">
      <CardHeader className="border-b border-white/10 py-4">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-white/20 font-mono text-[9px] uppercase tracking-[0.16em] text-white/60"
          >
            Clarification
          </Badge>
          <span className="font-mono text-[10px] text-white/30">
            {active ? "Run paused" : "Answered"}
          </span>
        </div>
        <CardTitle className="text-base text-white">
          A little more detail
        </CardTitle>
        <CardDescription className="text-white/50">
          The agent stopped before planning. Answer what you can.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 py-4">
        {questions.map((question, index) => (
          <div key={question} className="space-y-1.5">
            <label className="flex gap-2 text-xs leading-5 text-white/70">
              <span className="font-mono text-[10px] text-white/30">
                {String(index + 1).padStart(2, "0")}
              </span>
              {question}
            </label>
            <Textarea
              value={answers[index] ?? ""}
              onChange={(event) => {
                const next = [...answers];
                next[index] = event.target.value;
                setAnswers(next);
              }}
              placeholder="Type your answer..."
              rows={1}
              disabled={!active}
              className="min-h-9 resize-none border-white/10 bg-black/30 text-sm text-white placeholder:text-white/25 focus-visible:border-white/30 focus-visible:ring-white/10 disabled:opacity-50"
            />
          </div>
        ))}
      </CardContent>
      <CardFooter className="justify-end border-white/10 bg-transparent py-3">
        <Button
          type="button"
          size="sm"
          disabled={!canSubmit || busy}
          onClick={() => {
            const payload: Record<string, string> = {};
            questions.forEach((question, index) => {
              const answer = answers[index]?.trim();
              if (answer) payload[question] = answer;
            });
            onSubmit(payload);
          }}
          className="bg-white text-black hover:bg-white/80 disabled:bg-white/20 disabled:text-black/50"
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Send className="size-3.5" />
          )}
          Send answers
        </Button>
      </CardFooter>
    </Card>
  );
}

function PlanCard({
  plan,
  busy,
  active = true,
  onApprove,
  onReject,
}: {
  plan: ChatEntry["plan"];
  busy?: boolean;
  active?: boolean;
  onApprove: (feedback: string) => void;
  onReject: (feedback: string) => void;
}) {
  const [feedback, setFeedback] = useState("");
  if (!plan) return null;

  return (
    <Card className="gap-0 border-white/15 bg-white/[0.025] py-0 ring-0">
      <CardHeader className="border-b border-white/10 py-4">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-white/20 font-mono text-[9px] uppercase tracking-[0.16em] text-white/60"
          >
            Plan review
          </Badge>
          <span className="font-mono text-[10px] text-white/30">
            {active ? "Approval required" : "Resolved"}
          </span>
        </div>
        <CardTitle className="text-base text-white">Search plan</CardTitle>
        <CardDescription className="text-white/50">
          Review the scope before the agent calls the jobs source.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 py-4">
        <div>
          <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/30">
            Titles
          </p>
          <div className="flex flex-wrap gap-1.5">
            {plan.titles.map((title) => (
              <Badge
                key={title}
                variant="secondary"
                className="border border-white/10 bg-white/[0.06] text-white/80"
              >
                {title}
              </Badge>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 sm:grid-cols-4">
          {[
            ["Location", plan.location || "—"],
            ["Country", plan.country.toUpperCase()],
            ["Freshness", `${plan.max_days_old} days`],
            ["Per page", String(plan.results_per_page)],
          ].map(([label, value]) => (
            <div key={label} className="bg-black px-3 py-2.5">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/30">
                {label}
              </p>
              <p className="mt-1 truncate text-xs text-white/80">{value}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 text-xs leading-5 text-white/50">
          <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-white/30" />
          <p>{plan.rationale}</p>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/30">
            Feedback if you want changes
          </label>
          <Textarea
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Optional: narrow the location, change titles, adjust recency..."
            rows={2}
            disabled={!active}
            className="min-h-14 resize-none border-white/10 bg-black/30 text-sm text-white placeholder:text-white/25 focus-visible:border-white/30 focus-visible:ring-white/10 disabled:opacity-50"
          />
        </div>
      </CardContent>
      <CardFooter className="justify-between gap-2 border-white/10 bg-transparent py-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy || !active}
          onClick={() => onReject(feedback)}
          className="border-white/15 bg-transparent text-white/60 hover:bg-white/10 hover:text-white"
        >
          Request changes
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={busy || !active}
          onClick={() => onApprove(feedback)}
          className="bg-white text-black hover:bg-white/80 disabled:bg-white/20 disabled:text-black/50"
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Check className="size-3.5" />
          )}
          Approve & run
        </Button>
      </CardFooter>
    </Card>
  );
}

function postingSalary(posting: JobPosting) {
  if (posting.salary_is_predicted) return "Predicted";
  const low = posting.salary_min;
  const high = posting.salary_max;
  if (low == null && high == null) return "Salary not listed";

  const compact = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const currency = posting.currency ?? "";
  if (low != null && high != null) {
    return `${currency} ${compact.format(low)}–${compact.format(high)}`.trim();
  }
  return `${currency} ${compact.format(low ?? high ?? 0)}`.trim();
}

function OpeningsCard({ postings }: { postings: JobPosting[] }) {
  if (!postings.length) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-white/15 bg-white/[0.02]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <span className="text-sm font-medium text-white">
          All {postings.length} openings
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">
          Source listings
        </span>
      </div>
      <ol className="divide-y divide-white/5">
        {postings.map((posting, index) => {
          const href = posting.redirect_url?.trim();
          const meta = [posting.company, posting.location]
            .filter(Boolean)
            .join(" · ");
          const content = (
            <>
              <span className="w-7 shrink-0 font-mono text-[10px] text-white/30">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs text-white/80 group-hover:text-white">
                  {posting.title}
                </span>
                <span className="mt-0.5 block truncate font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">
                  {meta}
                </span>
              </span>
              <span className="hidden shrink-0 font-mono text-[9px] text-white/35 sm:block">
                {postingSalary(posting)}
              </span>
              {href ? (
                <ArrowUpRight className="size-3.5 shrink-0 text-white/25 group-hover:text-white" />
              ) : null}
            </>
          );

          return (
            <li key={`${posting.source}-${posting.id}-${index}`}>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.03]"
                >
                  {content}
                </a>
              ) : (
                <div className="group flex items-center gap-3 px-4 py-2.5">
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="border-t border-white/10 px-4 py-2.5 font-mono text-[9px] text-white/25">
        Each number links to its source job listing.
      </p>
    </div>
  );
}

function BriefCard({ entry }: { entry: ChatEntry }) {
  if (!entry.result) return null;
  const { stats, analysis } = entry.result;

  return (
    <div className="overflow-hidden rounded-xl border border-white/15 bg-white/[0.025]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge className="bg-white font-mono text-[9px] uppercase tracking-[0.16em] text-black hover:bg-white">
            Complete
          </Badge>
          <span className="font-mono text-[10px] text-white/30">
            Market brief
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge
            variant="outline"
            className="border-white/15 font-mono text-[9px] text-white/50"
          >
            {stats.unique_postings} postings
          </Badge>
          <Badge
            variant="outline"
            className="border-white/15 font-mono text-[9px] text-white/50"
          >
            {stats.tool_calls} tool calls
          </Badge>
          {analysis.demand ? (
            <Badge
              variant="outline"
              className="border-white/15 font-mono text-[9px] text-white/50"
            >
              Demand {analysis.demand}
            </Badge>
          ) : null}
        </div>
      </div>
      <div className="px-4 py-4 sm:px-5">
        <Markdown>{entry.result.brief_markdown}</Markdown>
      </div>
    </div>
  );
}

function ErrorNote({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <div className="mt-2 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2">
      <div className="flex items-start gap-2">
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-white/50" />
        <div className="min-w-0 space-y-1">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/40">
            Run note
          </p>
          {errors.slice(0, 2).map((error) => (
            <p key={error} className="text-[11px] leading-4 text-white/45">
              {error}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ChatMessage({
  entry,
  busy,
  active,
  onClarify,
  onApprove,
  onReject,
}: {
  entry: ChatEntry;
  busy?: boolean;
  active?: boolean;
  onClarify: (answers: Record<string, string>) => void;
  onApprove: (feedback: string) => void;
  onReject: (feedback: string) => void;
}) {
  const isUser = entry.role === "user";

  return (
    <div
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
      data-entry-kind={entry.kind}
    >
      <Avatar role={entry.role} />
      <div
        className={`min-w-0 max-w-[calc(100%-2.75rem)] space-y-2 ${
          isUser ? "items-end" : ""
        }`}
      >
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/30">
          {isUser ? "You" : "Scout"}
        </p>

        {entry.kind === "text" ? (
          <div
            className={
              isUser
                ? "rounded-xl rounded-tr-sm bg-white px-4 py-2.5 text-sm leading-6 text-black"
                : "rounded-xl rounded-tl-sm border border-white/10 bg-white/[0.025] px-4 py-3 text-sm leading-6 text-white/75"
            }
          >
            <p className="whitespace-pre-wrap break-words">{entry.content}</p>
          </div>
        ) : null}

        {entry.kind === "clarification" ? (
          <ClarificationCard
            questions={entry.questions ?? []}
            busy={busy}
            active={active}
            onSubmit={onClarify}
          />
        ) : null}

        {entry.kind === "plan" ? (
          <PlanCard
            plan={entry.plan}
            busy={busy}
            active={active}
            onApprove={onApprove}
            onReject={onReject}
          />
        ) : null}

        {entry.kind === "brief" && entry.result ? (
          <div className="space-y-2.5">
            <OpeningsCard postings={entry.result.postings ?? []} />
            <BriefCard entry={entry} />
          </div>
        ) : null}

        {entry.role === "assistant" ? (
          <ErrorNote errors={entry.errors} />
        ) : null}
      </div>
    </div>
  );
}

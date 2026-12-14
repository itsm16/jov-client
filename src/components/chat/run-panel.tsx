import {
  Activity,
  Check,
  Circle,
  Database,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { AGENT_API_URL, type HealthResponse, type RunResponse } from "@/lib/api";
import type { PendingRun } from "@/lib/chat";

function StatusRow({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[11px] text-white/35">{label}</span>
      <span
        className={`truncate font-mono text-[10px] uppercase tracking-[0.08em] ${
          muted ? "text-white/30" : "text-white/65"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function RunPanel({
  health,
  run,
  pending,
  busy,
}: {
  health: HealthResponse | null;
  run: RunResponse | null;
  pending: PendingRun | null;
  busy: boolean;
}) {
  const status = busy
    ? "Working"
    : pending
      ? "Paused"
      : run?.status === "complete"
        ? "Complete"
        : "Ready";
  const plan =
    (pending?.kind === "plan_approval" ? pending.plan : null) ?? run?.plan;
  const stats = run?.result?.stats;

  return (
    <aside className="hidden h-dvh w-80 shrink-0 border-l border-white/10 lg:block">
      <ScrollArea className="h-full">
        <div className="space-y-5 p-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">
                Run telemetry
              </h2>
              <span
                className={`size-1.5 rounded-full ${
                  busy ? "animate-pulse bg-white" : "bg-white/30"
                }`}
              />
            </div>
            <p className="mt-1 text-[11px] leading-5 text-white/30">
              Live state from the deployed agent.
            </p>
          </div>

          <Card className="gap-3 border-white/10 bg-white/[0.02] py-4 ring-0">
            <CardHeader className="px-4">
              <CardTitle className="flex items-center justify-between text-xs font-normal text-white/70">
                Status
                <Badge
                  variant="outline"
                  className="border-white/15 font-mono text-[9px] uppercase tracking-[0.12em] text-white/60"
                >
                  {status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 px-4">
              <StatusRow
                label="API"
                value={health ? "Online" : "Checking"}
                muted={!health}
              />
              <StatusRow
                label="Source"
                value={health?.jobs_mode ?? "—"}
              />
              <StatusRow
                label="Model"
                value={health?.model_configured ? "Configured" : "Missing"}
              />
              <StatusRow
                label="Adzuna"
                value={health?.adzuna_configured ? "Ready" : "Off"}
              />
              <Separator className="my-2 bg-white/10" />
              <p
                className="truncate font-mono text-[9px] text-white/20"
                title={AGENT_API_URL}
              >
                {AGENT_API_URL.replace(/^https?:\/\//, "")}
              </p>
            </CardContent>
          </Card>

          {plan ? (
            <Card className="gap-3 border-white/10 bg-white/[0.02] py-4 ring-0">
              <CardHeader className="px-4">
                <CardTitle className="flex items-center gap-2 text-xs font-normal text-white/70">
                  <MapPin className="size-3.5 text-white/35" />
                  Search plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 px-4">
                <StatusRow label="Location" value={plan.location || "—"} />
                <StatusRow label="Country" value={plan.country.toUpperCase()} />
                <StatusRow
                  label="Freshness"
                  value={`${plan.max_days_old} days`}
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {plan.titles.slice(0, 4).map((title) => (
                    <span
                      key={title}
                      className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-white/45"
                    >
                      {title}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {stats ? (
            <Card className="gap-3 border-white/10 bg-white/[0.02] py-4 ring-0">
              <CardHeader className="px-4">
                <CardTitle className="flex items-center gap-2 text-xs font-normal text-white/70">
                  <Database className="size-3.5 text-white/35" />
                  Results
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-2 px-4">
                {[
                  ["Postings", stats.unique_postings],
                  ["Calls", stats.tool_calls],
                  ["Broaden", stats.broaden_rounds],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md bg-white/[0.04] p-2">
                    <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/30">
                      {label}
                    </p>
                    <p className="mt-1 text-lg text-white/80">{value}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <div>
            <h3 className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">
              <Activity className="size-3" />
              Activity
            </h3>
            {run?.run_notes.length ? (
              <div className="space-y-1.5">
                {run.run_notes.slice(-7).map((note, index) => (
                  <div
                    key={`${note}-${index}`}
                    className="flex gap-2 text-[10px] leading-4 text-white/35"
                  >
                    <Check className="mt-0.5 size-3 shrink-0 text-white/25" />
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex gap-2 text-[10px] leading-4 text-white/25">
                <Circle className="mt-0.5 size-2.5 shrink-0" />
                <span>Send a request to start a run.</span>
              </div>
            )}
          </div>

          {run?.errors.length ? (
            <div>
              <h3 className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">
                <TriangleAlert className="size-3" />
                Errors
              </h3>
              <div className="space-y-1.5">
                {run.errors.map((error, index) => (
                  <p
                    key={`${error}-${index}`}
                    className="rounded border border-white/10 bg-white/[0.025] p-2 text-[10px] leading-4 text-white/35"
                  >
                    {error}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </ScrollArea>
    </aside>
  );
}

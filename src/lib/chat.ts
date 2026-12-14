import type { RunResult, SearchPlan } from "@/lib/api";

export type ChatEntry = {
  id: string;
  role: "user" | "assistant";
  kind: "text" | "clarification" | "plan" | "brief";
  content?: string;
  questions?: string[];
  plan?: SearchPlan;
  result?: RunResult;
  errors?: string[];
};

export type PendingRun =
  | {
      kind: "clarification";
      threadId: string;
      messageId: string;
      questions: string[];
    }
  | {
      kind: "plan_approval";
      threadId: string;
      messageId: string;
      plan: SearchPlan;
    };

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
}

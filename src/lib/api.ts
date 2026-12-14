export const AGENT_API_URL =
  process.env.NEXT_PUBLIC_AGENT_API_URL?.replace(/\/$/, "") ||
  "https://jov-agent.onrender.com";

const API_BASE = "/api/agent";

export type SearchPlan = {
  titles: string[];
  location: string;
  country: string;
  max_days_old: number;
  results_per_page: number;
  rationale: string;
};

export type RunStats = {
  tool_calls: number;
  unique_postings: number;
  broaden_rounds: number;
};

export type MarketAnalysis = {
  total_postings?: number;
  unique_postings?: number;
  salary?: {
    currency?: string;
    min?: number;
    median?: number;
    max?: number;
    sample_size?: number;
    predicted_excluded?: number;
    note?: string;
  };
  top_skills?: { skill: string; count: number }[];
  seniority?: Record<string, number>;
  work_modes?: Record<string, number>;
  demand?: string;
  confidence?: string;
  outlook?: string;
  caveats?: string[];
};

export type JobPosting = {
  id: string;
  title: string;
  company: string;
  location: string;
  salary_min: number | null;
  salary_max: number | null;
  currency: string | null;
  salary_is_predicted: boolean;
  created: string | null;
  redirect_url: string | null;
  contract_type: string | null;
  source: string;
};

export type RunResult = {
  brief_markdown: string;
  brief: Record<string, unknown>;
  analysis: MarketAnalysis;
  stats: RunStats;
  postings?: JobPosting[];
};

export type Interrupt = {
  kind?: string;
  request?: string;
  questions?: string[];
  plan?: SearchPlan;
  value?: unknown;
};

export type RunResponse = {
  thread_id: string;
  status: string;
  interrupt: Interrupt | null;
  plan: SearchPlan | null;
  result: RunResult | null;
  run_notes: string[];
  errors: string[];
};

export type HealthResponse = {
  status: string;
  model_configured: boolean;
  jobs_mode: string;
  adzuna_configured: boolean;
};

type ResumeValue = Record<string, unknown> | boolean | string;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let detail = `Request failed with ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      // Keep the status-based message.
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function startRun(input: {
  request: string;
  userId: string;
  autoApprove?: boolean;
}) {
  return request<RunResponse>("/runs", {
    method: "POST",
    body: JSON.stringify({
      user_id: input.userId,
      request: input.request,
      auto_approve: input.autoApprove ?? false,
    }),
  });
}

export function resumeRun(threadId: string, resume: ResumeValue) {
  return request<RunResponse>(`/runs/${threadId}/resume`, {
    method: "POST",
    body: JSON.stringify({ resume }),
  });
}

export function getRun(threadId: string) {
  return request<RunResponse>(`/runs/${threadId}`);
}

export function getHealth() {
  return request<HealthResponse>("/health");
}

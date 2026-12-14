import { NextResponse } from "next/server";

const TARGET =
  process.env.AGENT_API_URL?.replace(/\/$/, "") ||
  process.env.NEXT_PUBLIC_AGENT_API_URL?.replace(/\/$/, "") ||
  "https://jov-agent.onrender.com";

async function proxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const incoming = new URL(request.url);
  const target = new URL(`/api/${path.join("/")}`, TARGET);
  target.search = incoming.search;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");

  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD" ? undefined : await request.text();

  try {
    const response = await fetch(target, {
      method,
      headers,
      body,
      cache: "no-store",
    });

    return new NextResponse(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { detail: "The agent API is unreachable." },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;

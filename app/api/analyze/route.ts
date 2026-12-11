import { NextRequest, NextResponse } from "next/server";
import { analyzeBriefRequestSchema } from "@/lib/schema";
import { analyzeBriefText } from "@/lib/analyze";

export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object with a sourceText string." },
      { status: 400 }
    );
  }

  const parsed = analyzeBriefRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Invalid request payload.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeBriefText(parsed.data.sourceText);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to analyze the request at this time." },
      { status: 500 }
    );
  }
}

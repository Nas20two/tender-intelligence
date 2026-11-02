import { NextRequest, NextResponse } from "next/server";

const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const LEADS_EMAIL = "ti@nasyhub.com";
const FROM_EMAIL = "ti@nasyhub.com";

// Simple in-memory rate limiter (per-IP, per-instance)
const RATE_LIMIT_WINDOW = 60_000; // 1 minute
const RATE_LIMIT_MAX = 5; // 5 submissions per window
const hitMap = new Map<string, { count: number; resetAt: number }>();

function getRateLimitKey(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = hitMap.get(key);
  if (!entry || now > entry.resetAt) {
    hitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

// Clean up stale entries every 100 requests
let cleanupCounter = 0;
function cleanup() {
  cleanupCounter++;
  if (cleanupCounter % 100 !== 0) return;
  const now = Date.now();
  for (const [key, entry] of hitMap) {
    if (now > entry.resetAt) hitMap.delete(key);
  }
}

// CORS — allow cross-origin form posts
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const rateKey = getRateLimitKey(req);
    if (!checkRateLimit(rateKey)) {
      return NextResponse.json(
        { error: "Too many requests. Try again later." },
        { status: 429, headers: CORS_HEADERS }
      );
    }

    const body = await req.json();
    const { email, source } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required" }, { status: 400, headers: CORS_HEADERS });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400, headers: CORS_HEADERS });
    }

    const leadSource = typeof source === "string" && source ? source : "tender-intelligence";
    const payload = {
      email: email.trim(),
      source: leadSource,
      timestamp: new Date().toISOString(),
    };

    console.log(`[Lead] New: ${payload.email} (${payload.source})`);

    // Send notification via Resend → lands in ti@nasyhub.com (monitored via Agentic Inbox MCP)
    if (!RESEND_API_KEY) {
      console.error(
        "[TI Lead] RESEND_API_KEY is not configured — lead NOT delivered. " +
          `email=${payload.email} source=${leadSource}. Configure the key in the ti-nasyhub Vercel project.`
      );
      return NextResponse.json(
        { error: "Lead capture is temporarily unavailable. Please email ti@nasyhub.com directly." },
        { status: 503, headers: CORS_HEADERS }
      );
    }
    {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: `Tender Intelligence <${FROM_EMAIL}>`,
            to: LEADS_EMAIL,
            subject: `🔔 New Lead (${leadSource}): ${payload.email}`,
            html: `
              <h2>New Lead</h2>
              <table style="border-collapse:collapse;width:100%;max-width:500px;">
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:8px;border:1px solid #ddd;">${payload.email}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Source</td><td style="padding:8px;border:1px solid #ddd;">${leadSource}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">Time</td><td style="padding:8px;border:1px solid #ddd;">${payload.timestamp}</td></tr>
              </table>
              <p style="margin-top:16px;color:#666;font-size:13px;">
                Follow up: <a href="mailto:${payload.email}">${payload.email}</a>
              </p>
            `,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (res.ok) {
          console.log(`[TI Lead] Email sent: ${payload.email}`);
        } else {
          const err = await res.text();
          console.error(`[TI Lead] Resend failed:`, err);
        }
      } catch (e) {
        console.error(`[TI Lead] Resend error:`, e);
      }
    }

    cleanup();
    return NextResponse.json({ success: true }, { headers: CORS_HEADERS });
  } catch (err) {
    console.error("[TI Lead] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500, headers: CORS_HEADERS });
  }
}
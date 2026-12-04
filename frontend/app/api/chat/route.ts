import { NextResponse } from 'next/server';

import { searchAusTender } from '@/lib/search-austender';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// MCP Server URL - optional, for when running locally
const MCP_SERVER_URL = process.env.MCP_SERVER_URL;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message } = body;

    console.log("[API] Received query:", message);
    
    // Extract keyword from user message
    const userMessage = message.toLowerCase().trim();
    let searchKeyword = "";
    
    // Check if it's a contract ID search (starts with CN followed by numbers)
    // Remove any whitespace and normalize for contract ID matching
    const normalizedMessage = userMessage.replace(/\s/g, '');
    const isContractId = normalizedMessage.startsWith('cn') && /^cn\d+$/i.test(normalizedMessage);
    
    if (isContractId) {
      // Pass the contract ID directly for exact matching (lowercase for consistent comparison)
      searchKeyword = normalizedMessage.toLowerCase();
    } else if (userMessage.includes("cyber")) searchKeyword = "cybersecurity";
    else if (userMessage.includes("cloud")) searchKeyword = "cloud";
    else if (userMessage.includes("health")) searchKeyword = "health";
    else if (userMessage.includes("infrastructure")) searchKeyword = "infrastructure";
    else if (userMessage.includes("consult")) searchKeyword = "consulting";
    else if (userMessage.includes("software")) searchKeyword = "software";
    else if (userMessage.includes("it ")) searchKeyword = "IT";
    else if (userMessage === "find all tenders" || userMessage === "show all" || userMessage === "all tenders") {
      searchKeyword = ""; // Empty keyword returns all
    } else {
      // For any other search (like contract titles), use the raw message for partial matching
      searchKeyword = userMessage;
    }

    // Try MCP server first (if configured), fallback to shared module
    let tenders: any[] = [];
    let usedMcp = false;

    if (MCP_SERVER_URL) {
      try {
        console.log("[API] Trying MCP server at:", MCP_SERVER_URL);
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (process.env.MCP_AUTH_TOKEN) {
          headers['Authorization'] = `Bearer ${process.env.MCP_AUTH_TOKEN}`;
        }
        const mcpResponse = await fetch(`${MCP_SERVER_URL}/api/search`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ keyword: searchKeyword, daysBack: 30 }),
          signal: AbortSignal.timeout(10_000),
        });

        if (mcpResponse.ok) {
          const mcpData = await mcpResponse.json();
          if (mcpData.success) {
            tenders = mcpData.tenders || [];
            usedMcp = true;
            console.log("[API] Used MCP server, found", tenders.length, "tenders");
          }
        }
      } catch (mcpError) {
        console.log("[API] MCP server unavailable, using shared module");
      }
    }

    // Fallback: Use shared search-austender module
    if (tenders.length === 0) {
      console.log("[API] Using shared search-austender module");
      tenders = await searchAusTender(searchKeyword, 30);
      console.log("[API] Shared module found", tenders.length, "tenders");
    }

    // Build response
    let agentResponse = "";
    let rawData = null;

    if (tenders.length > 0) {
      const topTender = tenders[0];
      rawData = topTender;
      
      agentResponse = `I found ${tenders.length} matching tender${tenders.length > 1 ? 's' : ''} via AusTender!

**${topTender.Title}**
- **Agency:** ${topTender.Agency}
- **Category:** ${topTender.Category}
- **Published:** ${topTender.PublishedDate ? new Date(topTender.PublishedDate).toLocaleDateString() : 'N/A'}
- **Value:** ${topTender.Value || 'Not specified'}

${tenders.length > 1 ? `*Plus ${tenders.length - 1} more matching tenders.*\n\n` : ''}I've populated the details in the **Context Panel** for your review.`;
    } else {
      agentResponse = `I connected to AusTender but couldn't find any recent tenders matching "${searchKeyword || 'any'}" in the last 30 days.

Try a different keyword like "cybersecurity", "cloud", "consulting", or "software".`;
    }

    return NextResponse.json({
      role: 'assistant',
      content: agentResponse,
      rawData: rawData,
      allTenders: tenders,
      steps: [
        { id: "1", status: "complete", label: "Parsed query parameters" },
        { id: "2", status: "complete", label: usedMcp ? "Connected to MCP server" : "Connected to AusTender API" },
        { id: "3", status: "complete", label: `Fetched ${tenders.length} OCDS records` },
        { id: "4", status: "complete", label: "Drafted summary" }
      ]
    });

  } catch (error: any) {
    console.error("[API] Error:", error);
    return NextResponse.json({ 
      error: error.message 
    }, { status: 500 });
  }
}



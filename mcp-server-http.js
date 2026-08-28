#!/usr/bin/env node
/**
 * Tender Intelligence MCP Server (HTTP/SSE Transport)
 *
 * Uses the shared search-austender module instead of duplicating
 * the fetch + parse logic.
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import express from "express";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { searchAusTender } from "./frontend/lib/search-austender.ts";

const app = express();
const PORT = process.env.MCP_PORT || 3001;

// Enable CORS for frontend access
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());

// Store active transports
const transports = new Map();

// SSE endpoint for MCP connection
app.get("/sse", async (req, res) => {
  const transport = new SSEServerTransport("/messages", res);
  transports.set(transport.sessionId, transport);
  
  res.on("close", () => {
    transports.delete(transport.sessionId);
  });
  
  await server.connect(transport);
});

// Message endpoint for MCP
app.post("/messages", async (req, res) => {
  const sessionId = req.query.sessionId;
  const transport = transports.get(sessionId);
  
  if (transport) {
    await transport.handlePostMessage(req, res, req.body);
  } else {
    res.status(404).json({ error: "Session not found" });
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "tender-intelligence-mcp" });
});

// Direct API endpoint for tender search
app.post("/api/search", async (req, res) => {
  try {
    const { keyword = "", daysBack = 30 } = req.body;
    const tenders = await searchAusTender(keyword, daysBack);
    res.json({ success: true, tenders });
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create MCP Server
const server = new Server(
  {
    name: "tender-intelligence-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_austender",
        description: "Search AusTender for government contract opportunities using OCDS API",
        inputSchema: {
          type: "object",
          properties: {
            keyword: {
              type: "string",
              description: "Search keyword (e.g., 'cybersecurity', 'cloud', 'consulting')",
            },
            daysBack: {
              type: "number",
              description: "Number of days back to search (default: 30)",
              default: 30,
            },
          },
          required: [],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "search_austender") {
    try {
      const keyword = args.keyword || "";
      const daysBack = args.daysBack || 30;
      const tenders = await searchAusTender(keyword, daysBack);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ tenders, count: tenders.length }),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }

  throw new Error(`Unknown tool: ${name}`);
});

// Start HTTP server
app.listen(PORT, () => {
  console.error(`[MCP Server] Tender Intelligence MCP running on port ${PORT}`);
  console.error(`[MCP Server] SSE endpoint: http://localhost:${PORT}/sse`);
  console.error(`[MCP Server] Health check: http://localhost:${PORT}/health`);
  console.error(`[MCP Server] Direct API: http://localhost:${PORT}/api/search`);
});
/**
 * AusTender MCP Server (stdio transport)
 *
 * Uses the shared search-austender module instead of duplicating the
 * fetch + parse logic.
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { searchAusTender } from "./frontend/lib/search-austender.ts";

const server = new Server({
  name: "austender-mcp-server",
  version: "1.0.0"
}, {
  capabilities: { tools: {} }
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [{
      name: "search_austender",
      description: "Searches recent Australian Government Tenders (Contract Notices) and filters by an optional keyword.",
      inputSchema: {
        type: "object",
        properties: {
          keyword: { type: "string", description: "Optional keyword to filter titles, descriptions, or agencies (e.g., 'cybersecurity', 'cloud')." },
          daysBack: { type: "number", description: "Number of days back to search. Defaults to 7." }
        }
      }
    }]
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "search_austender") {
    const keyword = request.params.arguments?.keyword?.toLowerCase();
    const daysBack = request.params.arguments?.daysBack || 7;

    try {
      const results = await searchAusTender(keyword, daysBack);

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            search_dates: `last ${daysBack} days`,
            total_matches: results.length,
            showing: results.length,
            tenders: results
          }, null, 2)
        }]
      };
    } catch (error) {
      console.error(`[Server Log]: Fetch error:`, error);
      return {
        content: [{ type: "text", text: `Error fetching data: ${error.message}` }]
      };
    }
  }
  throw new Error("Tool not found");
});

const transport = new StdioServerTransport();
server.connect(transport);
console.error("AusTender MCP Server running...");
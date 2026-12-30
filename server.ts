/**
 * mcp-data-server — a small, exemplary MCP server in TypeScript.
 *
 * Exposes four clean, read-only tools over a public dataset of world
 * countries (bundled in data/countries.json, sourced from public
 * reference data). Speaks the Model Context Protocol (JSON-RPC 2.0
 * over stdio) with no runtime dependencies.
 *
 * Tool design principles demonstrated here:
 *  - one clear job per tool, named as a verb
 *  - typed inputs with a JSON Schema the client can validate against
 *  - predictable, structured outputs (never free text where data fits)
 *  - errors returned as MCP tool errors, not crashes
 *
 * Run:  node server.ts        (Node 22+ runs TypeScript directly)
 */

import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

interface Country {
  name: string;
  capital: string;
  region: string;
  population: number;
  languages: string[];
  currency: string;
}

const countries: Country[] = JSON.parse(
  readFileSync(new URL("./data/countries.json", import.meta.url), "utf-8"),
);

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

const TOOLS = [
  {
    name: "search_countries",
    description:
      "Search countries by a partial name match (case-insensitive). " +
      "Returns matching countries with capital, region and population.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Part of a country name, e.g. 'land'" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_country",
    description: "Get the full record for one country by its exact name.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Exact country name, e.g. 'Japan'" },
      },
      required: ["name"],
    },
  },
  {
    name: "countries_by_region",
    description:
      "List all countries in a region (Europe, Asia, Africa, Americas, Oceania), " +
      "sorted by population, largest first.",
    inputSchema: {
      type: "object",
      properties: {
        region: { type: "string", description: "Region name, e.g. 'Europe'" },
      },
      required: ["region"],
    },
  },
  {
    name: "population_stats",
    description:
      "Summary statistics for the dataset: country count, total population, " +
      "largest and smallest country, and counts per region.",
    inputSchema: { type: "object", properties: {} },
  },
] as const;

type Args = Record<string, unknown>;

function callTool(name: string, args: Args): unknown {
  switch (name) {
    case "search_countries": {
      const q = String(args.query ?? "").toLowerCase();
      return countries
        .filter((c) => c.name.toLowerCase().includes(q))
        .map(({ name, capital, region, population }) => ({ name, capital, region, population }));
    }
    case "get_country": {
      const found = countries.find(
        (c) => c.name.toLowerCase() === String(args.name ?? "").toLowerCase(),
      );
      if (!found) throw new Error(`Country not found: ${String(args.name)}`);
      return found;
    }
    case "countries_by_region": {
      const region = String(args.region ?? "");
      const list = countries
        .filter((c) => c.region.toLowerCase() === region.toLowerCase())
        .sort((a, b) => b.population - a.population);
      if (list.length === 0) throw new Error(`No countries in region: ${region}`);
      return list;
    }
    case "population_stats": {
      const total = countries.reduce((sum, c) => sum + c.population, 0);
      const sorted = [...countries].sort((a, b) => b.population - a.population);
      const perRegion: Record<string, number> = {};
      for (const c of countries) perRegion[c.region] = (perRegion[c.region] ?? 0) + 1;
      return {
        countries: countries.length,
        totalPopulation: total,
        largest: sorted[0].name,
        smallest: sorted[sorted.length - 1].name,
        perRegion,
      };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

// ---------------------------------------------------------------------------
// MCP over stdio (JSON-RPC 2.0)
// ---------------------------------------------------------------------------

function handle(message: Record<string, any>): Record<string, unknown> | null {
  const { method, id } = message;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "mcp-data-server", version: "1.0.0" },
      },
    };
  }
  if (method === "notifications/initialized") return null;
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    const { name, arguments: args } = message.params ?? {};
    try {
      const result = callTool(name, args ?? {});
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: `Error: ${(err as Error).message}` }],
          isError: true,
        },
      };
    }
  }
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

const rl = createInterface({ input: process.stdin });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  const response = handle(JSON.parse(trimmed));
  if (response) process.stdout.write(JSON.stringify(response) + "\n");
});

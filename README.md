# MCP Data Server

**A small, exemplary [Model Context Protocol](https://modelcontextprotocol.io) server in TypeScript — the reference shape I use when exposing data to AI agents.**

It serves four clean, read-only tools over a public dataset of world
countries, so any MCP client (Claude Desktop, Cursor, an agent framework)
can search, fetch and summarize real structured data through natural
language.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue) ![Node](https://img.shields.io/badge/node-22%2B-green) ![Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)

## The tools

| Tool | What it does |
|---|---|
| `search_countries` | Partial name search → matching countries |
| `get_country` | Full record for one country (capital, region, population, languages, currency) |
| `countries_by_region` | All countries in a region, sorted by population |
| `population_stats` | Dataset summary: totals, largest/smallest, counts per region |

## Tool design principles (the point of this repo)

1. **One clear job per tool**, named as a verb: `search_`, `get_`, `list by_`, `stats`.
2. **Typed inputs** with a JSON Schema per tool, so clients can validate before calling.
3. **Structured outputs** — data comes back as JSON, not prose, so agents can reason over it.
4. **Graceful errors** — an unknown country returns an MCP tool error, never a crash.
5. **Read-only by default** — a data server that cannot mutate anything is safe to connect anywhere. (For writes, see the companion [agent-approval-gate](../agent-approval-gate) project, which adds a human approval layer on top of MCP tools.)

## Architecture

```
MCP client (agent / IDE / chat)
        |  JSON-RPC 2.0 over stdio
        v
   server.ts  ── tools/list, tools/call
        |
        v
 data/countries.json   (public reference data, bundled)
```

One file, no build step, no dependencies: Node 22+ runs the TypeScript
directly. That is deliberate — an MCP server should be as easy to audit
as it is to run.

## Tech stack

- **TypeScript** on **Node.js 22+** (native TS support, zero npm installs)
- **MCP** protocol implemented over stdio JSON-RPC
- Dataset: 29 countries, public reference data (capitals, regions, populations, languages, currencies)

## Quick start

See **[RUN.md](RUN.md)** for the full step-by-step. The short version:

```bash
node test-client.ts   # starts the server, lists tools, calls them, prints results
node server.ts        # or run the server alone and talk JSON-RPC to it
```

## Extending it

- Add a tool: one entry in `TOOLS`, one `case` in `callTool` — done.
- Swap the dataset: replace `data/countries.json`, keep the same tool contract.
- Connect it to a real client: point your MCP host at `node server.ts` (see RUN.md).

## License

MIT

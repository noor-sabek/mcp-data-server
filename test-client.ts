/**
 * test-client.ts — a tiny MCP client that starts the server, lists its
 * tools, calls a few of them, and prints the results. No MCP host needed.
 *
 * Run:  node test-client.ts
 */

import { spawn } from "node:child_process";

const server = spawn("node", ["server.ts"], { stdio: ["pipe", "pipe", "inherit"] });

let buffer = "";
const pending = new Map<number, (msg: any) => void>();
let nextId = 1;

server.stdout.on("data", (chunk) => {
  buffer += chunk.toString();
  let idx;
  while ((idx = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  }
});

function send(method: string, params: unknown = {}): Promise<any> {
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    server.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

function notify(method: string): void {
  server.stdin.write(JSON.stringify({ jsonrpc: "2.0", method }) + "\n");
}

const init = await send("initialize");
console.log("Server:", init.result.serverInfo.name, init.result.serverInfo.version);
notify("notifications/initialized");

const list = await send("tools/list");
console.log("Tools:", list.result.tools.map((t: any) => t.name).join(", "));

for (const [name, args] of [
  ["search_countries", { query: "land" }],
  ["get_country", { name: "Japan" }],
  ["countries_by_region", { region: "Europe" }],
  ["population_stats", {}],
  ["get_country", { name: "Atlantis" }], // expected error, handled gracefully
] as const) {
  const res = await send("tools/call", { name, arguments: args });
  console.log(`\n--- ${name}(${JSON.stringify(args)}) ---`);
  console.log(res.result.content[0].text.slice(0, 600));
}

server.kill();
console.log("\nDone.");

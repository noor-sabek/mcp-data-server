# How to run — MCP Data Server

The simplest steps. You need only **Node.js version 22 or newer**.
Nothing to install — this project has no dependencies.

Check your Node version:

```bash
node --version
```

## Step 1 — Open a terminal in this folder

```bash
cd mcp-data-server
```

## Step 2 — Run the automatic test client

```bash
node test-client.ts
```

This starts the server for you, lists its 4 tools, calls each one
(including one call that is supposed to fail, to show error handling),
and prints the results. If you see country data printed — it works.

## Step 3 (optional) — Run the server yourself

```bash
node server.ts
```

The server now waits for messages. Paste these lines one at a time and
read the answers:

```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_country","arguments":{"name":"Japan"}}}
{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"population_stats","arguments":{}}}
```

Press `Ctrl+C` to stop the server.

## Step 4 (optional) — Use it from an MCP client

In an MCP host that accepts a config file (for example Claude Desktop
or Cursor), add this server entry:

```json
{
  "mcpServers": {
    "countries": {
      "command": "node",
      "args": ["/full/path/to/mcp-data-server/server.ts"]
    }
  }
}
```

Restart the host, then ask in plain words: *"What is the capital of
Romania, and which European country is largest?"* — the model will call
the tools itself.

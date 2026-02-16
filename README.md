# mcp-shipkit

[![npm version](https://img.shields.io/npm/v/mcp-shipkit.svg)](https://www.npmjs.com/package/mcp-shipkit)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Building an MCP server? Skip the boilerplate.** Scaffold, test, and publish production-ready MCP servers in minutes.

## Features

- **3 Templates**: Basic server, REST API wrapper, Database connector
- **TypeScript**: Full type safety with MCP SDK integration
- **Zero Config**: Templates compile and run out of the box
- **Validation**: Check your MCP server before publishing
- **Publish**: Build + publish to npm in one command

## Quick Start

```bash
npx mcp-shipkit create my-server
```

Pick a template, and you get a working MCP server:

```
Creating my-server (template: basic)

Scaffolded 5 files
  package.json
  README.md
  src/index.ts
  src/tools/example.ts
  tsconfig.json

Success! Created my-server

Next steps:

  cd my-server
  npm install
  npm run build        — Compile TypeScript
  npm start            — Start the MCP server
```

Or install globally:

```bash
npm install -g mcp-shipkit
```

## Templates

### basic

A minimal MCP server with a single "hello" tool. Start here if you're new to MCP.

```
my-server/
  src/
    index.ts          — Server setup + transport
    tools/example.ts  — Example "hello" tool
  package.json
  tsconfig.json
  README.md
```

### api-wrapper

Wraps any REST API as MCP tools. Includes a configurable HTTP client with auth support.

```
my-server/
  src/
    index.ts              — Server setup
    tools/api-tool.ts     — list_items + get_item tools
    lib/api-client.ts     — Fetch-based REST client
  package.json
  tsconfig.json
  README.md
```

### database

Connects to a SQLite database via better-sqlite3. Provides read-only query and table listing tools.

```
my-server/
  src/
    index.ts            — Server setup
    tools/query.ts      — query + list_tables tools
    lib/db.ts           — Database connection wrapper
  package.json
  tsconfig.json
  README.md
```

## Commands

### `mcp-shipkit create <name>`

Scaffold a new MCP server project.

| Flag | Description |
|------|-------------|
| `-t, --template <type>` | Template: `basic`, `api-wrapper`, `database` (default: interactive) |
| `-d, --description <desc>` | Project description |
| `-a, --author <name>` | Author name |
| `--no-install` | Skip `npm install` after scaffolding |

### `mcp-shipkit test [path]`

Validate an MCP server project.

Checks:
- `package.json` exists and has `@modelcontextprotocol/sdk` dependency
- `src/index.ts` exists
- TypeScript compiles (`tsc --noEmit`)
- Build script is defined

| Flag | Description |
|------|-------------|
| `--strict` | Fail on warnings too |

### `mcp-shipkit publish [path]`

Build and publish your MCP server to npm.

| Flag | Description |
|------|-------------|
| `--dry-run` | Run `npm publish --dry-run` |
| `--tag <tag>` | npm publish tag (default: `latest`) |

## Adding Tools

After scaffolding, add new tools by creating files in `src/tools/`:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerMyTool(server: McpServer) {
  server.tool(
    "my-tool",
    "Description of what the tool does",
    {
      input: z.string().describe("Input parameter"),
    },
    async ({ input }) => ({
      content: [{ type: "text", text: `Result: ${input}` }],
    })
  );
}
```

Then register it in `src/index.ts`:

```typescript
import { registerMyTool } from "./tools/my-tool.js";
registerMyTool(server);
```

## Testing with Claude Desktop

Add your server to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["/path/to/my-server/dist/index.js"]
    }
  }
}
```

## Related Tools

- **[RulesForge](https://github.com/Wittlesus/rulesforge)** — Auto-generate AI coding rules for any codebase
- **[DepScope](https://github.com/Wittlesus/depscope)** — Check npm dependency health scores
- **[ScopeGuard](https://github.com/Wittlesus/scopeguard)** — Prevent AI scope creep with session tracking
- **[MyUru](https://github.com/Wittlesus/myuru)** — Orchestrate multiple AI agents working in parallel

## License

MIT

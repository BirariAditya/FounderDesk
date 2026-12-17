# Building your company MCP server

MCP gives Codex named tools. The server runs locally over standard input and output (stdio). A browser uses the separate dashboard API. Both processes import the same small business logic module. Codex starts the MCP process itself. The server does not schedule agents.

## 1. Define the boundary

Start with three operations. The board owns task creation and decisions. The MCP server reads tasks and adds drafts only. The founder is the sole intended operator of this local demo. The owner filter is for convenience. Any client with access to this MCP server could read or submit for any task. Instructions, hidden UI controls, and tool annotations do not enforce identity.

| Tool | Input | Output | Effect |
|---|---|---|---|
| list_tasks | optional owner, optional after ID | up to 100 summaries ordered by ID | Read |
| read_task | positive integer id | brief, owner, state, revision, prior body, feedback | Read |
| submit_draft | id, current revision, nonempty body up to 12,000 characters | id, new revision and state | Moves open to review exactly once per revision |

For example, reading task 1 at revision 1 allows a draft like this.

```json
{"id":1,"revision":1,"body":"Proposed schedule and assumptions go here."}
```

A second submission with revision 1 must fail. Ask the founder before reopening work. Never use an arbitrary shell, raw SQL, unrestricted HTTP fetch or arbitrary file path as a company tool.

## 2. Build the local project

Use the supplied package lock and `npm.cmd ci --ignore-scripts`. To reconstruct in a separate empty directory, initialize npm and install the dependencies below. Copy the supplied .mjs files, roles.json, public directory, test directory, AGENTS.md and .codex directory. The .mjs extension selects ES modules.

```powershell
npm.cmd init -y
npm.cmd install --ignore-scripts @modelcontextprotocol/sdk@1.32.2 zod@4
node setup.mjs
node --test test/check.mjs
node dashboard.mjs
```

## 3. Implement the domain layer

Review store.mjs. Define input shapes in Zod, use parameterized statements, and perform each conditional update and event insert in a single transaction. Check ID, allowed state and revision together. Keep files relative to the module so both processes use the same database. In production replace direct SQLite access with an authenticated service that owns all database credentials. Return only fields the caller is allowed to see.

## 4. Register a tool and transport

The key pattern in server.mjs is below. Reuse its result helper to return the MCP text envelope or a sanitized tool error. Register all tools before connecting the transport. Send diagnostics to stderr only because stdout carries protocol messages.

```js
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { openStore, id } from './store.mjs'
const store = openStore()
const server = new McpServer({ name: 'company-desk', version: '0.1.0' })
server.registerTool('read_task', {
  description: 'Return one local task by ID',
  inputSchema: { id },
  annotations: { readOnlyHint: true }
}, ({ id }) => {
  const task = store.read(id)
  return { isError: !task, content: [{type:'text', text: JSON.stringify(task ?? 'Missing task')}] }
})
await server.connect(new StdioServerTransport())
```

## 5. Inspect and connect

Run `npm.cmd test` in the supplied project. The test uses a temporary copy, launches the dashboard and connects a real MCP client over stdio. For manual inspection with sample data you can run `npx.cmd -y @modelcontextprotocol/inspector node server.mjs`. This optional command downloads the Inspector. Keep the session private. Check tool discovery, a valid read, a missing ID, an empty draft, a revision conflict and a full return cycle.

The supplied setup script writes a project-specific absolute path. The resulting .codex/config.toml entry looks like this on Windows.

```toml
[mcp_servers.company_desk]
command = "node"
args = ['C:\Projects\FounderDesk\server.mjs']
enabled_tools = ["list_tasks", "read_task", "submit_draft"]
```

Open the reviewed project in local Codex and check `/mcp`. Verify the tool list in a new chat. For a read-only pilot remove submit_draft from the allowlist and ask for a chat response instead. Shared user or administrator configuration may also apply.

## 6. Add one integration at a time

Start with a fake CRM adapter. Implement `get_opportunity_summary({opportunity_id})` with a fixed provider base URL, typed ID, short timeout and a response limited to stage, last activity date, next action and source reference. Return an explicit “unavailable” with a timestamp when the source fails. Do not infer a lost deal from an outage.

1. Write tests against fixtures for an allowed record, forbidden record, missing record, stale response, timeout, malicious text and revoked access.
2. Provide the adapter a read-only provider credential from a protected secret store. Keep it off the board, out of prompts and out of source control.
3. Before using private records, move authorization to a separate service. Have a trusted dispatcher issue a short-lived identity bound to workspace, run, task, allowed tools, record IDs and expiry. Derive scopes on the server and enforce them at every read and write. Ignore role claims from the model.
4. Register the tool in the authorized worker’s server and allowlist. Add a source date and permalink to results, cap payload size, redact logs and account for provider rate limits. Never forward arbitrary inbound credentials to another service.
5. Add a proposal tool such as `propose_reply` only after read tests pass. It stores the exact recipients, content, attachment hashes, source, expiry and operation ID. The founder reviews the full payload on a separately authenticated page. Only a separate executor can use the provider's write credential. Recheck approval, scope and payload hash just before execution.
6. If the company service moves off the computer, use Streamable HTTP over HTTPS, validate origins and token audience, use proper OAuth and per-client scopes, and test invalid and expired tokens. Keep the local dashboard off the public internet. Never expose the prototype directly.

Use [the MCP server guide](https://modelcontextprotocol.io/docs/develop/build-server), [Inspector](https://modelcontextprotocol.io/docs/tools/inspector), [MCP security practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices) and [OWASP guidance on prompt injection](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) when extending it.

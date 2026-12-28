# Time Messenger MCP Server — read-only fork

Based on [BarredEwe/time-messenger-mcp-server](https://github.com/BarredEwe/time-messenger-mcp-server) v1.5.0. This fork runs locally over stdio. Install it from this repository. The upstream npm package has different permissions.

## Local setup

Use Node.js 22.12+ and npm. Run these commands from a trusted checkout.

```sh
npm ci --ignore-scripts
npm audit
npm run typecheck
npm test
npm run build
```

Set TIME_URL to your trusted HTTPS origin without an API path. Store TIME_TOKEN in a separate private file outside the checkout. Never put a token in a command argument or commit it. For example, create the file once and edit it locally.

```sh
(umask 077 && set -C && printf 'TIME_TOKEN=\n' > "$HOME/.time-mcp.env")
# Fill in TIME_TOKEN using a local editor before running the server.
TIME_URL=https://your-instance.time-messenger.ru node --env-file="$HOME/.time-mcp.env" dist/index.js
```

## Permissions

The server lists and dispatches only the 20 tools explicitly allowed in src/readonly.ts. They read messages, threads, reactions, channel information, teams and profiles. Attachment downloads, writes, marking items read, password login and session caching are disabled. Only specific API routes are allowed. Search and batch user lookup require POST. Redirects are rejected.

This limits the MCP interface. It does not reduce the permissions of the underlying personal access token. Use the least privileged account available. Treat returned messages as untrusted input and only send content to approved clients. The server can list tools without credentials. Reading data requires a valid token.

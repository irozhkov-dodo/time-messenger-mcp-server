#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema, ListToolsRequestSchema, ErrorCode, McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { ReadOnlyClient, tools } from './readonly.js';

const server = new Server(
  { name: 'time-mcp-readonly', version: '1.5.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: tools.map(({ name, description, inputSchema }) => ({
    name, description, inputSchema,
    annotations: { readOnlyHint: true, destructiveHint: false },
  })),
}));

let client: ReadOnlyClient | undefined;
let userId: string | undefined;
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const tool = tools.find(t => t.name === params.name);
  if (!tool) throw new McpError(ErrorCode.MethodNotFound, 'Tool not available in read-only mode');
  if (!process.env.TIME_TOKEN || !process.env.TIME_URL) {
    throw new McpError(ErrorCode.InvalidRequest, 'Configure TIME_URL and TIME_TOKEN');
  }
  try {
    client ??= new ReadOnlyClient(process.env.TIME_URL, process.env.TIME_TOKEN);
    userId ??= (await client.getMe()).id;
    return await tool.handler(client, params.arguments ?? {}, userId);
  } catch {
    throw new McpError(ErrorCode.InternalError, 'Time request failed. Check arguments, access and connectivity.');
  }
});
await server.connect(new StdioServerTransport());

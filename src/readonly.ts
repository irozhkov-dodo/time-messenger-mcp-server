import { TimeClient } from './client/time-client.js';
import { messageTools } from './tools/messages.js';
import { reactionTools } from './tools/reactions.js';
import { threadTools } from './tools/threads.js';
import { channelTools } from './tools/channels.js';
import { channelCategoryTools } from './tools/channel-categories.js';
import { teamTools } from './tools/teams.js';
import { userTools } from './tools/users.js';

const allowed = new Set([
  'get_channel_messages', 'list_channel_threads', 'get_thread_messages', 'search_messages',
  'get_reactions', 'list_threads', 'get_thread_stats', 'get_thread',
  'list_channels', 'get_channel', 'search_channels', 'get_channel_unread',
  'list_channel_categories', 'list_teams', 'get_team', 'get_teams_unread',
  'get_team_unread', 'get_me', 'get_user', 'search_users',
]);

export const tools = [
  ...messageTools, ...reactionTools, ...threadTools, ...channelTools,
  ...channelCategoryTools, ...teamTools, ...userTools,
].filter(tool => allowed.has(tool.name));

// Only allow the specific API routes used by the tools above. Time implements
// searches and batch user lookups as POST requests.
const reads = [
  /^\/users\/[\w-]+(?:\/teams(?:\/unread|\/[\w-]+\/(?:unread|channels(?:\/categories)?|threads(?:\/[\w-]+)?))?|\/channels(?:\/[\w-]+\/unread)?)?$/,
  /^\/teams\/[\w-]+$/,
  /^\/channels\/[\w-]+(?:\/posts)?$/,
  /^\/posts\/[\w-]+(?:\/(?:thread|reactions))?$/,
];
const queries = /^\/(?:users\/(?:ids|search)|teams\/[\w-]+\/(?:posts|channels)\/search)$/;

export class ReadOnlyClient extends TimeClient {
  constructor(origin: string, token: string) {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.origin !== origin.replace(/\/$/, '')) {
      throw new Error('TIME_URL must be an HTTPS origin');
    }
    if (!token.trim()) throw new Error('TIME_TOKEN is required');
    super(url.origin, token);
  }

  protected override async requestResponse(method: string, path: string, body?: unknown) {
    const route = path.split('?')[0];
    if (method === 'GET' && reads.some(pattern => pattern.test(route))) {
      return super.requestResponse(method, path);
    }
    if (method === 'POST' && queries.test(path)) {
      return super.requestResponse(method, path, body);
    }
    throw new Error('Blocked by read-only policy');
  }
}

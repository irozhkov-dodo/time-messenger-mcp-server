import { afterEach, expect, it, vi } from 'vitest';
import { ReadOnlyClient, tools } from '../readonly.js';

const client = new ReadOnlyClient('https://time.example.org', 'test');
afterEach(() => vi.unstubAllGlobals());

it('only registers read tools', () => {
  expect(tools).toHaveLength(20);
  for (const tool of tools) expect(tool.name).toMatch(/^(get|list|search)_/);
});

it('requires an HTTPS origin and a token', () => {
  for (const origin of ['http://time.example.org', 'https://time.example.org/other', 'https://user@time.example.org']) {
    expect(() => new ReadOnlyClient(origin, 'test')).toThrow();
  }
  expect(() => new ReadOnlyClient('https://time.example.org', '')).toThrow();
});

it('blocks writes and file downloads before fetch', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  for (const call of [
    () => client.createPost('channel', 'test'),
    () => client.addReaction('user', 'post', 'wave'),
    () => client.startFollowingThread('user', 'thread'),
    () => client.stopFollowingThread('user', 'thread'),
    () => client.readFile('file', 100),
    () => client.getChannel('..'),
  ]) await expect(call()).rejects.toThrow('Blocked by read-only policy');
  expect(fetch).not.toHaveBeenCalled();
});

it('supports lookups and searches with redirects disabled', async () => {
  const fetch = vi.fn(async () => Response.json({}));
  vi.stubGlobal('fetch', fetch);
  await client.getMe();
  await client.getPostsForChannel('channel');
  await client.getUsersByIds(['user']);
  await client.searchChannels('team', 'test');
  await client.searchPosts('team', 'test');
  await client.searchUsers('test');
  expect(fetch).toHaveBeenCalledTimes(6);
  expect(fetch).toHaveBeenCalledWith('https://time.example.org/api/v4/users/me',
    expect.objectContaining({ method: 'GET', redirect: 'error' }));
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const query = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db', async (original) => ({ ...(await original<object>()), getDb: () => ({ query }) }));
vi.mock('@/lib/session', () => ({ getAdminSession: async () => null }));

import { GET as listPosts } from './route';
import { GET as getPost } from './[slug]/route';

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  query.mockReset().mockResolvedValue([[]]);
});

describe('public posts API', () => {
  it.each(['', '?limit=6'])('lists published posts only (%j)', async (search) => {
    query.mockResolvedValueOnce([[{ count: 0 }]]);
    await listPosts(new NextRequest(`http://localhost/api/posts${search}`));
    expect(query.mock.calls[1][0]).toMatch(/WHERE published = 1/);
  });

  it('does not return a draft by its slug', async () => {
    await getPost(new NextRequest('http://localhost/api/posts/draft'), { params: Promise.resolve({ slug: 'draft' }) });
    expect(query.mock.calls[0][0]).toMatch(/published = 1/);
  });
});

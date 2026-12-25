import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const query = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db', () => ({ getDb: () => ({ query }) }));

import { POST } from './route';

const KEY = 'k'.repeat(64);
const post = { title: 'Why Chess? 5 Reasons!', excerpt: 'Short summary.', content: '<p>Hello <b>world</b></p>' };

const send = (body: unknown, headers: Record<string, string> = { authorization: `Bearer ${KEY}` }) =>
  POST(new NextRequest('http://localhost/api/webhooks/blog', {
    method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
/** The inserted row, keyed by column name. */
const saved = () => {
  const [sql, values] = query.mock.calls[0];
  const columns = sql.match(/\(([^)]+)\)/)[1].split(',').map((c: string) => c.trim());
  return Object.fromEntries(columns.map((c: string, i: number) => [c, values[i]]));
};

beforeEach(() => {
  vi.stubEnv('BLOG_API_KEY', KEY);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  query.mockReset().mockResolvedValue([{ affectedRows: 1 }]);
});

describe('blog webhook access', () => {
  it.each([
    ['no key', {}],
    ['a wrong key', { authorization: `Bearer ${'x'.repeat(64)}` }],
    ['an empty key', { authorization: 'Bearer ' }],
  ])('refuses %s', async (_label, headers) => {
    expect((await send(post, headers as Record<string, string>)).status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it('accepts the key in an X-API-Key header', async () => {
    expect((await send(post, { 'x-api-key': KEY })).status).toBe(201);
  });

  it.each([undefined, '', 'short'])('stays off when BLOG_API_KEY is %j', async (value) => {
    vi.stubEnv('BLOG_API_KEY', value);
    expect((await send(post, { authorization: `Bearer ${value ?? ''}` })).status).toBe(503);
  });
});

describe('blog webhook posts', () => {
  it('saves a draft by default and fills in the optional details', async () => {
    const res = await send(post);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      ok: true, slug: 'why-chess-5-reasons', published: false, url: 'https://chaturangveda.in/blogs/why-chess-5-reasons',
    });
    expect(saved()).toMatchObject({
      slug: 'why-chess-5-reasons', title: post.title, content: post.content, published: 0, featured: 0,
      author: 'Chaturangveda', category: 'News', read_time: '1 min',
    });
    expect(saved().date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('publishes only when published is exactly true', async () => {
    await send({ ...post, published: true });
    expect(saved().published).toBe(1);
    query.mockClear();
    expect((await send({ ...post, published: 'yes' })).status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  it('stores the supplied details', async () => {
    await send({ ...post, slug: 'my-post', tags: ['a', ' b '], category: 'Education', author: 'Asha', date: '2026-12-01', image: 'https://example.com/a.jpg' });
    expect(saved()).toMatchObject({ slug: 'my-post', tags: '["a","b"]', category: 'Education', author: 'Asha', date: '2026-12-01', image: 'https://example.com/a.jpg' });
  });

  it.each([
    ['title', { title: ' ' }], ['title', { title: 5 }], ['title', { title: 'a'.repeat(201) }],
    ['excerpt', { excerpt: '' }], ['content', { content: undefined }], ['content', { content: 'a'.repeat(200_001) }],
    ['slug', { slug: 'Bad Slug/../x' }], ['slug', { title: 'చదరంగం' }],
    ['category', { category: 'Unknown' }], ['date', { date: '2026-02-31' }], ['tags', { tags: 'a,b' }],
    ['image', { image: 'javascript:alert(1)' }], ['image', { image: 'http://example.com/a.jpg' }], ['image', { image: '//evil.com/a.jpg' }],
  ])('reports a bad %s', async (field, change) => {
    const res = await send({ ...post, ...change });
    expect(res.status).toBe(400);
    expect((await res.json()).fields[field]).toBeTruthy();
    expect(query).not.toHaveBeenCalled();
  });

  it.each(['{oops', 'null', '[]'])('rejects the body %s', async (body) => {
    expect((await send(body)).status).toBe(400);
  });

  it('does not create a second copy when a post is sent again', async () => {
    query.mockRejectedValue(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));
    const res = await send(post);
    expect(res.status).toBe(409);
    expect((await res.json()).slug).toBe('why-chess-5-reasons');
  });

  it('hides database details when saving fails', async () => {
    query.mockRejectedValue(new Error('secret host'));
    const res = await send(post);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('secret host');
  });
});

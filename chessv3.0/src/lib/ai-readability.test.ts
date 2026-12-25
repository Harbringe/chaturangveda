import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
vi.mock('./db', async (orig) => ({ ...(await orig<typeof import('./db')>()), getDb: () => ({ query }) }));

const row = { slug: 'why-chess', title: 'Why [chess]\nhelps', excerpt: 'Focus  and\nmemory.', date: '2026-11-02', published: 1 };
beforeEach(() => { query.mockReset(); });

describe('robots.txt', () => {
  it('declares content signals in every user-agent group', async () => {
    const { default: robots } = await import('../app/robots');
    const rules = [robots().rules].flat();
    expect(rules.length).toBeGreaterThan(1);
    for (const r of rules) expect(r.other).toEqual({ 'Content-Signal': 'search=yes, ai-input=yes, ai-train=no' });
  });
});

describe('sitemap', () => {
  const load = async () => (await (await import('../app/sitemap')).default());

  it('dates the blog index from the newest post and lists the about page', async () => {
    query.mockResolvedValue([[row, { ...row, slug: 'old', date: '2025-01-01' }]]);
    const urls = await load();
    const at = (p: string) => urls.find((u) => u.url.endsWith(p));
    expect((at('/blogs')!.lastModified as Date).toISOString()).toContain('2026-11-02');
    expect(at('/about')).toBeDefined();
    expect(at('/blogs/why-chess')).toBeDefined();
  });

  it('omits the date for a post that has none instead of claiming today', async () => {
    query.mockResolvedValue([[{ ...row, date: null, created_at: null }]]);
    expect((await load()).find((u) => u.url.endsWith('/blogs/why-chess'))!.lastModified).toBeUndefined();
  });

  it('still lists the fixed pages when the database is down', async () => {
    query.mockRejectedValue(new Error('down'));
    expect((await load()).length).toBeGreaterThan(5);
  });
});

describe('organization schema', () => {
  it('is a complete local business with its real profiles', async () => {
    const { organizationSchema: o } = await import('./site-info');
    expect(o['@type']).toEqual(['EducationalOrganization', 'LocalBusiness']);
    for (const k of ['name', 'url', 'logo', 'image', 'description', 'telephone', 'address', 'contactPoint', 'openingHoursSpecification'] as const) expect(o[k]).toBeTruthy();
    expect(o.sameAs).toContain('https://www.instagram.com/chaturangvedamanojreddy');
  });
});

describe('llms.txt', () => {
  it('follows the llms.txt layout and escapes post titles', async () => {
    query.mockResolvedValue([[row]]);
    const { GET } = await import('../app/llms.txt/route');
    const res = await GET();
    const text = await res.text();
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(text).toMatch(/^# Chaturangveda\n\n> .+\n/);
    expect(text).toMatch(/\n## Main pages\n\n- \[.+\]\(https:\/\//);
    expect(text).toContain('- [Why \\[chess\\] helps](https://chaturangveda.in/blogs/why-chess): Focus and memory.');
    expect(String(query.mock.calls[0][0])).toMatch(/published = 1/);
  });

  it('is still served when the database is down', async () => {
    query.mockRejectedValue(new Error('down'));
    const { GET } = await import('../app/llms.txt/route');
    const text = await (await GET()).text();
    expect(text).toContain('## Main pages');
    expect(text).not.toContain('## Blog posts');
  });

  it('is also served as Markdown for the homepage', async () => {
    query.mockResolvedValue([[row]]);
    const { GET } = await import('../app/index.md/route');
    const res = await GET();
    expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(res.headers.get('vary')).toBe('Accept');
  });
});

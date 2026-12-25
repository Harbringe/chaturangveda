import { describe, expect, it, vi } from 'vitest';
import { registerSiteTools } from './webmcp';

const signal = new AbortController().signal;
type Tool = { name: string; execute: (i: object) => Promise<string> };

describe('registerSiteTools', () => {
  it('does nothing when the browser has no WebMCP', () => {
    expect(registerSiteTools({}, {}, signal)).toBe(0);
  });

  it('uses the shipping document.modelContext shape, read-only', () => {
    const registerTool = vi.fn().mockResolvedValue(undefined);
    expect(registerSiteTools({ modelContext: { registerTool } }, {}, signal)).toBe(2);
    const [tool, options] = registerTool.mock.calls[0];
    expect(tool).toMatchObject({ name: 'get_class_info', annotations: { readOnlyHint: true }, inputSchema: { type: 'object' } });
    expect(tool.description).toBeTruthy();
    expect(options).toEqual({ signal });
  });

  it('prefers the newer window.toolManager shape and registers once', () => {
    const newer = vi.fn().mockResolvedValue(undefined);
    const older = vi.fn().mockResolvedValue(undefined);
    registerSiteTools({ modelContext: { registerTool: older } }, { toolManager: { registerTool: newer } }, signal);
    expect(older).not.toHaveBeenCalled();
    expect(newer.mock.calls[0][0].naturalLanguageProperties).toMatchObject({ outputSchema: { type: 'string' }, annotations: { effectHint: 'none' } });
  });

  it('survives a browser that rejects or throws', () => {
    expect(() => registerSiteTools({ modelContext: { registerTool: () => { throw new Error('no'); } } }, {}, signal)).not.toThrow();
    expect(() => registerSiteTools({ modelContext: { registerTool: () => Promise.reject(new Error('dup')) } }, {}, signal)).not.toThrow();
  });

  it('searches posts and returns links without article bodies', async () => {
    const tools: Tool[] = [];
    registerSiteTools({ modelContext: { registerTool: async (t: unknown) => { tools.push(t as Tool); } } }, {}, signal);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ posts: [
      { slug: 'a', title: 'Chess and focus', excerpt: 'x', content: 'BODY' }, { slug: 'b', title: 'Openings', excerpt: 'y', content: 'BODY' },
    ] }) }));
    const out = await tools.find((t) => t.name === 'search_blog_posts')!.execute({ query: 'FOCUS' });
    expect(out).toContain('/blogs/a');
    expect(out).not.toContain('/blogs/b');
    expect(out).not.toContain('BODY');
    vi.unstubAllGlobals();
  });
});

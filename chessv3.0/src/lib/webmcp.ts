// Read-only tools for AI assistants built into the browser (WebMCP).
// The standard is still a draft: Chrome and Edge ship `document.modelContext`,
// and the newest draft renames it to `window.toolManager`, so both are handled.
// Browsers with neither do nothing here. Booking is left out on purpose: a
// parent should fill in a child's details themselves.
import { classInfo } from './site-info';

type Execute = (input: Record<string, unknown>) => Promise<string>;
type Registry = { registerTool: (tool: object, options: { signal: AbortSignal }) => unknown };

const tools: { name: string; description: string; inputSchema: object; execute: Execute }[] = [
  {
    name: 'get_class_info',
    description: 'Get facts about Chaturangveda online chess classes for children: ages, class types, free trial, hours and contact.',
    inputSchema: { type: 'object', properties: {} },
    execute: async () => classInfo.join('\n'),
  },
  {
    name: 'search_blog_posts',
    description: 'Search the Chaturangveda chess blog by keyword. Returns matching titles, summaries and links.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Word or phrase to look for, e.g. "openings"' } },
      required: ['query'],
    },
    execute: async (input) => {
      const query = String(input.query ?? '').trim().toLowerCase();
      const res = await fetch('/api/posts');
      if (!res.ok) return 'The blog is unavailable right now.';
      const { posts } = (await res.json()) as { posts: { slug: string; title: string; excerpt?: string }[] };
      const found = posts.filter((p) => `${p.title} ${p.excerpt ?? ''}`.toLowerCase().includes(query)).slice(0, 10);
      if (found.length === 0) return 'No matching blog posts.';
      return found.map((p) => `${p.title}: ${p.excerpt ?? ''} (/blogs/${p.slug})`).join('\n');
    },
  },
];

/** Registers the tools and returns how many were offered to the browser. */
export function registerSiteTools(doc: object, win: object, signal: AbortSignal): number {
  const newer = (win as { toolManager?: Registry }).toolManager;
  const older = (doc as { modelContext?: Registry }).modelContext;
  const registry = newer ?? older;
  if (typeof registry?.registerTool !== 'function') return 0;

  for (const { name, description, inputSchema, execute } of tools) {
    const tool = newer
      ? { name, execute, naturalLanguageProperties: { description, inputSchema, outputSchema: { type: 'string' }, annotations: { effectHint: 'none' } } }
      : { name, description, inputSchema, execute, annotations: { readOnlyHint: true } };
    try {
      Promise.resolve(registry.registerTool(tool, { signal })).catch(() => {});
    } catch {
      // A draft API changing shape must never break the page.
    }
  }
  return tools.length;
}

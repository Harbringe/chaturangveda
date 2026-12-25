import type { RowDataPacket } from 'mysql2/promise';
import { getDb } from './db';
import { SITE_URL, classInfo, organizationSchema, sitePages } from './site-info';

const oneLine = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
const linkText = (s: unknown) => oneLine(s).replace(/[\\[\]]/g, '\\$&');

/** The site summary in the llmstxt.org layout, which is also valid Markdown. */
export async function buildLlmsTxt(): Promise<string> {
  let posts: RowDataPacket[] = [];
  try {
    [posts] = await getDb().query<RowDataPacket[]>(
      'SELECT slug, title, excerpt FROM posts WHERE published = 1 ORDER BY ISNULL(date), date DESC LIMIT 50'
    );
  } catch {
    // Database unavailable: the fixed pages are still worth serving.
  }

  const sections = [
    `# Chaturangveda\n\n> ${organizationSchema.description}`,
    classInfo.map((line) => `- ${line}`).join('\n'),
    `## Main pages\n\n${sitePages.map((p) => `- [${p.name}](${SITE_URL}${p.path}): ${p.about}`).join('\n')}`,
  ];
  if (posts.length > 0) {
    sections.push(`## Blog posts\n\n${posts.map((p) => {
      const excerpt = oneLine(p.excerpt);
      return `- [${linkText(p.title)}](${SITE_URL}/blogs/${encodeURIComponent(p.slug)})${excerpt ? `: ${excerpt}` : ''}`;
    }).join('\n')}`);
  }
  return sections.join('\n\n') + '\n';
}

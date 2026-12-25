import type { MetadataRoute } from 'next';
import { getDb } from '@/lib/db';
import { SITE_URL, sitePages } from '@/lib/site-info';
import { RowDataPacket } from 'mysql2/promise';

// Rebuilt hourly, so new blog posts appear without a redeploy.
export const revalidate = 3600;

function toDate(val: unknown): Date | undefined {
  if (!val) return undefined;
  const d = new Date(val as string | number | Date);
  return isNaN(d.getTime()) ? undefined : d;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let blogPosts: MetadataRoute.Sitemap = [];
  let newestPost: Date | undefined;
  try {
    const db = getDb();
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT slug, date, created_at FROM posts WHERE published = 1 ORDER BY date DESC'
    );
    blogPosts = rows.map((row) => {
      const lastModified = toDate(row.date) ?? toDate(row.created_at);
      if (lastModified && (!newestPost || lastModified > newestPost)) newestPost = lastModified;
      return {
        url: `${SITE_URL}/blogs/${row.slug}`,
        lastModified,
        changeFrequency: 'monthly' as const,
        priority: 0.65,
      };
    });
  } catch {
    // DB unavailable at build time — sitemap will only include static routes
  }

  const statics = sitePages.map(({ path, priority, changeFreq, updated }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: (path === '/blogs' && newestPost) || new Date(updated),
    changeFrequency: changeFreq,
    priority,
  }));

  return [...statics, ...blogPosts];
}

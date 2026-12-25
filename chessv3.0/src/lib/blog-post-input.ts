/** Checks a post sent to the blog webhook and fills in the optional details. */

export const BLOG_CATEGORIES = ['Student Stories', 'Education', 'Coaching', 'Tips & Tricks', 'News'];

const MAX = { title: 200, excerpt: 500, content: 200_000, slug: 200, author: 100, image: 1000, tags: 20, tag: 50 };
const WORDS_PER_MINUTE = 200;

export interface BlogPostInput {
  slug: string; title: string; excerpt: string; content: string; author: string;
  date: string; image: string | null; category: string; tags: string[];
  readTime: string; published: boolean;
}

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, MAX.slug).replace(/^-|-$/g, '');
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isImage(value: string): boolean {
  if (/^\/[^/\\]/.test(value)) return true; // a file already on this site
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseBlogPost(body: unknown): { post: BlogPostInput; errors: Record<string, string> } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  function text(field: 'title' | 'excerpt' | 'content' | 'slug' | 'author' | 'image', fallback?: string): string {
    const value = b[field] ?? fallback;
    if (typeof value !== 'string' || (!value.trim() && fallback === undefined)) {
      errors[field] = 'Required text.';
      return '';
    }
    if (value.length > MAX[field]) errors[field] = `Use ${MAX[field]} characters or fewer.`;
    return value.trim();
  }

  const title = text('title');
  const excerpt = text('excerpt');
  const content = text('content');
  const author = text('author', '') || 'Chaturangveda';
  const image = text('image', '');
  const slug = text('slug', '') || slugify(title);
  if (title && !errors.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    errors.slug = 'Send a slug using only a-z, 0-9 and single hyphens, such as "my-first-post".';
  }
  if (image && !isImage(image)) errors.image = 'Use an https:// address or a path on this site starting with /.';

  const category = b.category ?? 'News';
  if (!BLOG_CATEGORIES.includes(category as string)) errors.category = `Use one of: ${BLOG_CATEGORIES.join(', ')}.`;

  const date = b.date ?? new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (typeof date !== 'string' || !isRealDate(date)) errors.date = 'Use the format YYYY-MM-DD.';

  const tags = b.tags ?? [];
  const tagsOk = Array.isArray(tags) && tags.length <= MAX.tags && tags.every((t) => typeof t === 'string' && t.length <= MAX.tag);
  if (!tagsOk) errors.tags = `Send a list of up to ${MAX.tags} short texts.`;

  const published = b.published ?? false;
  if (typeof published !== 'boolean') errors.published = 'Use true or false.';

  const words = content.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;

  return {
    errors,
    post: {
      slug, title, excerpt, content, author,
      image: image || null,
      category: category as string,
      date: date as string,
      tags: tagsOk ? (tags as string[]).map((t) => t.trim()).filter(Boolean) : [],
      readTime: `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min`,
      published: published === true,
    },
  };
}

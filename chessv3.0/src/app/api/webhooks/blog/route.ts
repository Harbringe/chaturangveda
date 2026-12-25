import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { parseBlogPost } from '@/lib/blog-post-input';
import { getDb } from '@/lib/db';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://chaturangveda.in';
const MIN_KEY_LENGTH = 32;

const sha256 = (value: string) => createHash('sha256').update(value).digest();

/** Lets an outside tool add blog posts. It can't edit, delete or read anything. See BLOG-API.md. */
export async function POST(req: NextRequest) {
  const key = process.env.BLOG_API_KEY ?? '';
  if (key.length < MIN_KEY_LENGTH) {
    return NextResponse.json({ error: 'The blog API is not set up.' }, { status: 503 });
  }
  const sent = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || req.headers.get('x-api-key') || '';
  if (!timingSafeEqual(sha256(sent), sha256(key))) {
    return NextResponse.json({ error: 'Missing or wrong API key.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'The body must be valid JSON.' }, { status: 400 });
  }

  const { post, errors } = parseBlogPost(body);
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: 'Some fields need fixing.', fields: errors }, { status: 400 });
  }

  const { slug, published } = post;
  const url = `${SITE_URL}/blogs/${slug}`;
  try {
    await getDb().query(
      `INSERT INTO posts
         (slug, title, excerpt, content, author, date, image, category, tags, read_time, featured, published)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        slug, post.title, post.excerpt, post.content, post.author, post.date, post.image,
        post.category, JSON.stringify(post.tags), post.readTime, 0, published ? 1 : 0,
      ]
    );
  } catch (err) {
    // slug is unique, so a retried request can't create a second copy.
    if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'A post with this slug already exists.', slug }, { status: 409 });
    }
    console.error('Blog webhook error:', err);
    return NextResponse.json({ error: 'Could not save the post.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, slug, published, url }, { status: 201 });
}

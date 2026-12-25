import { buildLlmsTxt } from '@/lib/llms-txt';

// The homepage as Markdown. next.config.ts sends requests for `/` here when
// they ask for `Accept: text/markdown`; browsers keep getting the normal page.
export const revalidate = 3600;

export async function GET() {
  return new Response(await buildLlmsTxt(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', Vary: 'Accept' },
  });
}

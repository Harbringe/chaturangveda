import type { MetadataRoute } from 'next';

// Tells AI companies how the content may be used: search results, live AI answers
// are allowed, AI training is not. This is a request, not a block. A bot with its
// own group below ignores the `*` group, so every group carries the line.
const other = { 'Content-Signal': 'search=yes, ai-input=yes, ai-train=no' };

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://chaturangveda.in';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Default: allow all crawlers, block internal routes
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
        other,
      },
      // Explicitly allow major search engine AI crawlers (GEO / AEO)
      { userAgent: 'Googlebot',       allow: '/', other },
      { userAgent: 'Google-Extended', allow: '/', other }, // Gemini / AI Overviews
      { userAgent: 'Bingbot',         allow: '/', other }, // Copilot
      { userAgent: 'GPTBot',          allow: '/', other }, // ChatGPT
      { userAgent: 'ChatGPT-User',    allow: '/', other },
      { userAgent: 'OAI-SearchBot',   allow: '/', other }, // OpenAI SearchGPT
      { userAgent: 'anthropic-ai',    allow: '/', other }, // Claude
      { userAgent: 'ClaudeBot',       allow: '/', other },
      { userAgent: 'PerplexityBot',   allow: '/', other }, // Perplexity
      { userAgent: 'Amazonbot',       allow: '/', other }, // Alexa / Amazon AI
      { userAgent: 'Applebot',        allow: '/', other }, // Siri / Apple AI
      { userAgent: 'Meta-ExternalAgent', allow: '/', other }, // Meta AI
      { userAgent: 'facebookexternalhit', allow: '/', other },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

# Blog API

Send a post to the Chaturangveda blog with one HTTP request.

- **Address:** `POST https://chaturangveda.in/api/webhooks/blog`
- **Headers:** `Content-Type: application/json` and `Authorization: Bearer YOUR_KEY`
  (or `X-API-Key: YOUR_KEY` if your tool can't set `Authorization`)

Keep the key secret. Use it from a server or automation tool, never in a web page.

## Example

```bash
curl -X POST https://chaturangveda.in/api/webhooks/blog \
  -H "Authorization: Bearer YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "5 Chess Habits for Kids",
    "excerpt": "Simple daily habits that help young players improve.",
    "content": "<p>Start with puzzles.</p><h2>1. Solve daily</h2><p>Ten minutes is enough.</p>",
    "category": "Tips & Tricks",
    "image": "https://example.com/cover.jpg",
    "tags": ["kids", "habits"],
    "published": false
  }'
```

## Fields

| Field | Required | Notes |
|---|---|---|
| `title` | Yes | Up to 200 characters |
| `excerpt` | Yes | Short summary, up to 500 characters |
| `content` | Yes | HTML, not Markdown. Up to 200,000 characters. Scripts are removed |
| `published` | No | `true` puts it live immediately. Default `false` saves a draft to review in `/admin` |
| `slug` | No | The web address ending, such as `5-chess-habits`. Made from the title if left out. Required if the title has no English letters or numbers |
| `category` | No | `Student Stories`, `Education`, `Coaching`, `Tips & Tricks` or `News` (default) |
| `image` | No | Cover image: an `https://` address that stays online. The image isn't copied to this site |
| `author` | No | Default `Chaturangveda` |
| `date` | No | `YYYY-MM-DD`. Default today. A future date does not delay publishing |
| `tags` | No | List of up to 20 texts |

## Responses

| Code | Meaning |
|---|---|
| `201` | Saved. Returns `slug`, `published` and `url` (the page works once the post is published) |
| `400` | Something needs fixing. `fields` says what |
| `401` | Missing or wrong key |
| `409` | A post with this slug already exists, so nothing was added. Safe to ignore when retrying |
| `500` | Could not save. Try again later |
| `503` | The site owner hasn't set the key yet |

The API can only add posts. Edit or delete them in `/admin`.

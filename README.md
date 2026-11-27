# indexnow-submit

Tell **Bing, Yandex, Seznam, Naver, Yep** and the other [IndexNow](https://www.indexnow.org) search engines that your pages changed, straight from your sitemap. Bing's index also feeds DuckDuckGo, Yahoo and Ecosia.

One small Node script with no dependencies.

## Setup (once)

1. Make a key:
   ```bash
   npx github:tenkaichi-chan/indexnow-submit --new-key
   ```
2. Upload a file called `<key>.txt` containing just the key to the root of your site, e.g. `https://example.com/<key>.txt`.
3. Check it's online:
   ```bash
   npx github:tenkaichi-chan/indexnow-submit --host example.com --key <key> --check-key
   ```

## Submit your pages

```bash
# everything in your sitemap (sitemap indexes are followed)
npx github:tenkaichi-chan/indexnow-submit --host example.com --key <key> --sitemap https://example.com/sitemap.xml

# or just a few URLs
npx github:tenkaichi-chan/indexnow-submit --host example.com --key <key> https://example.com/new-post
```

Add `--dry-run` to see the list without sending anything. Run it after each deploy.

| Option | Default | What it does |
|---|---|---|
| `--host` | (required) | Your site's host name |
| `--key` | (required) | Your IndexNow key |
| `--sitemap` | | Read URLs from this sitemap |
| `--key-location` | `https://<host>/<key>.txt` | Where your key file lives |
| `--endpoint` | `api.indexnow.org` | Or `www.bing.com`, `yandex.com`, ... (they share submissions) |
| `--dry-run` | | List URLs, don't submit |
| `--check-key` | | Only check the key file |
| `--new-key` | | Print a new random key |

URLs on other hosts are skipped. Large lists are sent in batches of 10,000.

## Response codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 202 | Accepted; the key file will be checked |
| 403 | The key file doesn't match |
| 422 | URLs don't belong to the host |
| 429 | Too many requests; try later |

Google doesn't use IndexNow. For Google, submit your sitemap in Search Console.

## Licence

MIT

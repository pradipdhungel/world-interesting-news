# World Interesting News

A Node.js news discovery website with country, category, language, search, source attribution, and article brief pages.

## Run Locally

```bash
npm install
npm start
```

The server uses `process.env.PORT` when deployed and falls back to a local port.

The homepage features the latest public upload from Sanatana Jeevan (`@SanatanaJeevan`). The channel link stays available if YouTube's upload feed is unavailable. Deployments can override the default channel ID with `SANATANA_JEEVAN_YOUTUBE_CHANNEL_ID`, or set it to an empty string to hide the section.

Set `NEWSLETTER_SIGNUP_URL` to the HTTPS signup page from your newsletter provider. The newsletter entry points are hidden until this is set. Email addresses and confirmations stay with the provider.

Shared article links use a stable story ID. The reader looks in the server's recent article index and can recover stories from public publisher feeds without relying on the sender's browser. Set `ARTICLE_ARCHIVE_FILE` to a JSON file on a persistent volume, if available, to retain the most recent 1,500 article versions across restarts. Without that volume, older stories that have left public feeds can become unavailable.

When Google Analytics or Tag Manager is configured, the homepage sends `homepage_story_open` and `return_visit_7d` events. The return event starts a new visit after a 30-minute gap and counts only returns within seven days. The events carry no story or email data and respect browser privacy signals.

## Free Deployment On Render

1. Push this project to a GitHub repository.
2. Open Render and create a new Web Service from that repository.
3. Use these settings:
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: Free
4. Deploy the service.

Render can also detect `render.yaml` and create the service automatically as a Blueprint.

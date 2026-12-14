const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const story = require("../public/story-utils");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "server.js"), "utf8");
const baseStory = {
  title: "Spain beats Italy to win the under-17 football final",
  publishedAt: "2026-12-13T16:00:00Z",
  source: { name: "Wire service", url: "https://www.example.com/" }
};

function rssItem(title, url) {
  return `<item><title>${title}</title><link>${url}</link><description>${title}</description><pubDate>Sun, 13 Dec 2026 16:00:00 GMT</pubDate><source url="https://publisher.example/">Publisher</source></item>`;
}

function createFixture(xml, env = {}) {
  let route;
  let fetches = 0;
  vm.runInNewContext(source, {
    __dirname: root, process: { env, argv: [] }, URL, URLSearchParams, Intl, AbortSignal, Buffer,
    require(name) {
      if (name === "http") return { createServer(handler) { route = handler; return { listen() {} }; } };
      if (name === "./public/story-utils") return story;
      return require(name);
    },
    async fetch(url) {
      assert.equal(new URL(url).hostname, "news.google.com");
      fetches += 1;
      return { ok: true, text: async () => xml };
    }
  });
  return {
    fetches: () => fetches,
    get(url) {
      return new Promise((resolve) => {
        let status;
        route({ url, headers: { host: "localhost" }, socket: {} }, {
          writeHead(value) { status = value; },
          end(body) { resolve({ status, body: JSON.parse(body) }); }
        });
      });
    }
  };
}

test("matches reports about the same event without using the category, region or publisher as a substitute", () => {
  const sameEvent = { ...baseStory, title: "Spain defeats Italy in under-17 football final", source: { name: "Other outlet" } };
  const politics = { ...baseStory, title: "Canadian prime minister arrives in Spain for trade meetings" };
  const differentSport = { ...baseStory, title: "Sofia Goggia wins season-opening World Cup super-G" };
  assert.ok(story.eventOverlap(baseStory, sameEvent).length);
  assert.deepEqual(story.eventOverlap(baseStory, politics), []);
  assert.deepEqual(story.eventOverlap(baseStory, differentSport), []);
  assert.deepEqual(story.eventOverlap(baseStory, { ...sameEvent, publishedAt: "2026-12-01T16:00:00Z" }), []);
  assert.equal(story.publisherKey(baseStory), story.publisherKey({ source: { name: "Wire alias", url: "https://example.com/edition" } }));
});

test("keeps new details from the source and omits repeated headlines and publisher suffixes", () => {
  const article = { title: "Flooding forces city schools to close - Publisher", source: { name: "Publisher" } };
  assert.equal(story.cleanHeadline(article.title, "Publisher"), "Flooding forces city schools to close");
  assert.deepEqual(story.summarizeFeedText({ ...article, summary: "Flooding forces city schools to close Publisher" }), []);
  assert.deepEqual(story.summarizeFeedText({ ...article, summary: "Flooding forces city schools to close. Six schools will reopen on Monday." }), ["Six schools will reopen on Monday."]);
});

test("a shared story resolves by stable identity in a cold server and survives feed order and locale hints", async () => {
  const report = rssItem("Flooding forces city schools to close - Publisher", "https://news.google.com/rss/articles/school-closures?oc=5");
  const other = rssItem("Unrelated football final", "https://news.google.com/rss/articles/football-final");
  const sameEvent = rssItem("Flooding forces city schools to close in west district", "https://news.google.com/rss/articles/flooding-followup")
    .replace("https://publisher.example/", "https://another-publisher.example/").replace(">Publisher</source>", ">Other Publisher</source>");
  const warm = createFixture(`<rss>${report}${other}</rss>`);
  const { body } = await warm.get("/api/news?country=world&category=top&view=compact");
  const original = body.articles.find((article) => article.title.startsWith("Flooding"));
  assert.match(original.id, /^story-[a-f0-9]{32}$/);
  assert.equal((await warm.get(`/api/article?id=${original.id}`)).body.article.id, original.id);
  assert.equal(warm.fetches(), 1);

  const cold = createFixture(`<rss>${other}${report.replace("?oc=5", "?hl=en")}${sameEvent}</rss>`);
  const link = `/api/article?id=${original.id}&slug=flooding-forces-city-schools-to-close&country=us&section=world`;
  const recovered = await cold.get(link);
  assert.equal(recovered.status, 200);
  assert.equal(recovered.body.article.id, original.id);
  assert.equal(recovered.body.article.title, "Flooding forces city schools to close");
  assert.equal(recovered.body.related.length, 1);
  assert.equal(recovered.body.related[0].source.name, "Other Publisher");
  assert.notEqual(recovered.body.article.legacyId, original.legacyId);

  const legacy = await cold.get(`/api/article?id=${encodeURIComponent(original.legacyId)}&slug=flooding-forces-city-schools-to-close-publisher`);
  assert.equal(legacy.status, 200);
  assert.equal(legacy.body.article.id, original.id);
  assert.equal((await cold.get(`/api/article?id=story-${"0".repeat(32)}&slug=flooding-forces-city-schools-to-close`)).status, 404);
});

test("newsletter stays off without a hosted signup and accepts a valid provider URL", async () => {
  const absent = await createFixture("").get("/api/meta");
  const unsafe = await createFixture("", { NEWSLETTER_SIGNUP_URL: "javascript:alert(1)" }).get("/api/meta");
  const hosted = await createFixture("", { NEWSLETTER_SIGNUP_URL: "https://letters.example/signup" }).get("/api/meta");
  assert.equal(absent.body.publicConfig.newsletterSignupUrl, "");
  assert.equal(unsafe.body.publicConfig.newsletterSignupUrl, "");
  assert.equal(hosted.body.publicConfig.newsletterSignupUrl, "https://letters.example/signup");
});

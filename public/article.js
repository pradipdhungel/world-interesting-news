const params = new URLSearchParams(window.location.search);
const articleId = params.get("id");
const articles = readFeedArticles();
let article = articles.find((item) => item?.id === articleId || item?.legacyId === articleId);
const LAST_BRIEFING_CONTEXT_KEY = "worldNewsLastBriefingContext";

function readFeedArticles() {
  try {
    const value = JSON.parse(localStorage.getItem("worldNewsArticles") || "[]");
    return Array.isArray(value) ? value.filter((item) => item?.id && item.title) : [];
  } catch {
    return [];
  }
}

const media = document.querySelector("#reader-media");
const source = document.querySelector("#reader-source");
const date = document.querySelector("#reader-date");
const updated = document.querySelector("#reader-updated");
const title = document.querySelector("#reader-title");
const summary = document.querySelector("#reader-summary");
const keyPoints = document.querySelector("#reader-key-points");
const why = document.querySelector("#reader-why");
const context = document.querySelector("#reader-context");
const sourceLink = document.querySelector("#reader-source-link");
const relatedList = document.querySelector("#related-list");
const readerTime = document.querySelector("#reader-time");
const copyLink = document.querySelector("#copy-link");
const shareX = document.querySelector("#share-x");
const themeToggle = document.querySelector("#theme-toggle");
const readerAiButton = document.querySelector("#reader-ai-button");
const readerAiPanel = document.querySelector("#reader-ai-panel");
const readerAiContent = document.querySelector("#reader-ai-content");
const breadcrumbCurrent = document.querySelector("#breadcrumb-current");
const tagList = document.querySelector("#tag-list");
const snapshotPublisher = document.querySelector("#snapshot-publisher");
const snapshotPublisherNote = document.querySelector("#snapshot-publisher-note");
const snapshotDomain = document.querySelector("#snapshot-domain");
const snapshotDomainNote = document.querySelector("#snapshot-domain-note");
const snapshotCoverage = document.querySelector("#snapshot-coverage");
const snapshotCoverageNote = document.querySelector("#snapshot-coverage-note");
const snapshotChecklist = document.querySelector("#snapshot-checklist");
const snapshotHomepage = document.querySelector("#snapshot-homepage");
const coverageCompass = document.querySelector("#coverage-compass");
const coverageCompassSummary = document.querySelector("#coverage-compass-summary");
const coverageCompassStats = document.querySelector("#coverage-compass-stats");
const coverageCompassKeywords = document.querySelector("#coverage-compass-keywords");
const coverageCompassList = document.querySelector("#coverage-compass-list");
const coverageCompassOpen = document.querySelector("#coverage-compass-open");
const coverageCompassSearch = document.querySelector("#coverage-compass-search");
const prevArticle = document.querySelector("#prev-article");
const nextArticle = document.querySelector("#next-article");
const backToBriefing = document.querySelector("#back-to-briefing");
const briefingPanel = document.querySelector("#reader-briefing-panel");
const briefingTitle = document.querySelector("#briefing-title");
const briefingSummary = document.querySelector("#briefing-summary");
const briefingMeta = document.querySelector("#briefing-meta");
const briefingOpen = document.querySelector("#briefing-open");
const briefingShare = document.querySelector("#briefing-share");
const readerLatestLink = document.querySelector("#reader-latest-link");
const listenBrief = document.querySelector("#listen-brief");
const listenToggle = document.querySelector("#listen-toggle");
const listenSpeed = document.querySelector("#listen-speed");
const listenStatus = document.querySelector("#listen-status");
const readingComfortStatus = document.querySelector("#reading-comfort-status");
const readingSizeButtons = [...document.querySelectorAll("[data-reading-size]")];
const RECENT_STORIES_KEY = "worldNewsRecentStories";
const MAX_RECENT_STORIES = 6;
const READING_SIZE_KEY = "worldNewsReadingSize";
const READING_SIZES = ["compact", "standard", "large"];
let storyUtterance = null;
let storyIsPaused = false;

function readStoredBriefing() {
  try {
    const stored = JSON.parse(localStorage.getItem(LAST_BRIEFING_CONTEXT_KEY) || "null");
    return stored && typeof stored === "object" ? stored : null;
  } catch {
    return null;
  }
}

function normalizeBriefing(briefing = {}) {
  return {
    country: briefing.country || "world",
    category: briefing.category || "top",
    language: briefing.language || "en",
    sort: briefing.sort || "interesting",
    source: briefing.source || "all",
    query: briefing.query || ""
  };
}

function currentBriefingContext() {
  const fromParams = {
    country: params.get("country") || "",
    category: params.get("category") || "",
    language: params.get("language") || "",
    sort: params.get("sort") || "",
    source: params.get("source") || "",
    query: params.get("q") || ""
  };
  const hasExplicitContext = Object.values(fromParams).some(Boolean);
  return normalizeBriefing(hasExplicitContext ? fromParams : readStoredBriefing() || {});
}

const briefing = currentBriefingContext();

function formatDate(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Recent";
  return parsed.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function readingTime(article) {
  const words = `${article.title || ""} ${article.summary || ""}`.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(2, Math.ceil(words / 85))} min read`;
}

function savedReadingSize() {
  try {
    const value = localStorage.getItem(READING_SIZE_KEY);
    return READING_SIZES.includes(value) ? value : "standard";
  } catch {
    return "standard";
  }
}

function setReadingSize(size, shouldStore = true) {
  const nextSize = READING_SIZES.includes(size) ? size : "standard";
  document.documentElement.dataset.readingSize = nextSize;
  readingSizeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.readingSize === nextSize));
  });
  if (readingComfortStatus) {
    const label = nextSize === "large" ? "Large text" : `${nextSize[0].toUpperCase()}${nextSize.slice(1)} text`;
    readingComfortStatus.textContent = `${label} is selected.`;
  }
  if (shouldStore) {
    try {
      localStorage.setItem(READING_SIZE_KEY, nextSize);
    } catch {}
  }
}

function articleLink(item) {
  const slug = window.NewsSeo ? NewsSeo.slugify(item.originalTitle || item.title) : item.id;
  const nextParams = new URLSearchParams({
    id: item.id,
    slug
  });
  if (item.feedCountry && item.feedCountry !== "world") nextParams.set("edition", item.feedCountry);
  if (item.category && item.category !== "top") nextParams.set("section", item.category);
  if (briefing.country && briefing.country !== "world") nextParams.set("country", briefing.country);
  if (briefing.category && briefing.category !== "top") nextParams.set("category", briefing.category);
  if (briefing.language && briefing.language !== "en") nextParams.set("language", briefing.language);
  if (briefing.sort && briefing.sort !== "interesting") nextParams.set("sort", briefing.sort);
  if (briefing.source && briefing.source !== "all") nextParams.set("source", briefing.source);
  if (briefing.query) nextParams.set("q", briefing.query);
  return `/article.html?${nextParams.toString()}`;
}

function countryLabel(countryCode) {
  if (countryCode === "world") return "World";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(String(countryCode || "").toUpperCase()) || "World";
  } catch {
    return "World";
  }
}

function categoryLabel(category) {
  const labels = {
    top: "Top Stories",
    world: "World",
    business: "Business",
    technology: "Technology",
    sports: "Sports",
    entertainment: "Entertainment",
    science: "Science",
    health: "Health"
  };
  return labels[category] || category || "Top Stories";
}

function languageLabel(language) {
  const labels = {
    en: "English",
    hi: "Hindi",
    ne: "Nepali",
    es: "Spanish",
    fr: "French",
    ar: "Arabic",
    de: "German",
    ja: "Japanese",
    pt: "Portuguese",
    zh: "Chinese"
  };
  return labels[language] || language || "English";
}

function sortLabel(sort) {
  const labels = {
    interesting: "Most interesting",
    newest: "Newest",
    source: "Source name"
  };
  return labels[sort] || sort || "Most interesting";
}

function briefingLabelText(value = briefing) {
  const summary = `${countryLabel(value.country)} ${categoryLabel(value.category)}`;
  return value.query ? `${summary}: ${value.query}` : summary;
}

function briefingMetaText(value = briefing) {
  const bits = [languageLabel(value.language), sortLabel(value.sort)];
  if (value.source && value.source !== "all") bits.push(value.source);
  if (value.query) bits.push(`Search: ${value.query}`);
  return bits.join(" | ");
}

function briefingUrl(value = briefing) {
  const nextParams = new URLSearchParams();
  if (value.country && value.country !== "world") nextParams.set("country", value.country);
  if (value.category && value.category !== "top") nextParams.set("category", value.category);
  if (value.language && value.language !== "en") nextParams.set("language", value.language);
  if (value.sort && value.sort !== "interesting") nextParams.set("sort", value.sort);
  if (value.source && value.source !== "all") nextParams.set("source", value.source);
  if (value.query) nextParams.set("q", value.query);
  return nextParams.toString() ? `/?${nextParams.toString()}` : "/";
}

function hostnameFromUrl(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function homepageFromArticle(article) {
  const candidate = article.source?.url || article.url;
  try {
    const parsed = new URL(candidate);
    return `${parsed.protocol}//${parsed.hostname}`;
  } catch {
    return "";
  }
}

function keywordsForArticle(article) {
  if (window.NewsSeo) return NewsSeo.keywordsFor(article);
  return [article.category, article.country, article.source?.name].filter(Boolean);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }

  const input = document.createElement("textarea");
  input.value = text;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.left = "-9999px";
  document.body.appendChild(input);
  input.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  input.remove();
  return copied;
}

function renderBriefingReturn() {
  if (!briefingPanel) return;
  const url = new URL(briefingUrl(), window.location.origin).toString();
  const label = briefingLabelText();

  if (backToBriefing) {
    backToBriefing.href = url;
    backToBriefing.textContent = "Back to briefing";
  }
  if (briefingOpen) briefingOpen.href = url;
  if (readerLatestLink) {
    readerLatestLink.href = url;
    readerLatestLink.textContent = "Open this briefing";
  }
  if (briefingTitle) briefingTitle.textContent = `Back to ${label}`;
  if (briefingSummary) {
    briefingSummary.textContent = "Return to the same live view to keep scanning updates, related coverage, and source choices.";
  }
  if (briefingMeta) briefingMeta.textContent = briefingMetaText();
}

function renderAiInsight(insight) {
  readerAiContent.innerHTML = `
    <section>
      <h3>Quick take</h3>
      <p>${escapeHtml(insight.quickTake)}</p>
    </section>
    <section>
      <h3>Why it matters</h3>
      <p>${escapeHtml(insight.whyItMatters)}</p>
    </section>
    <section>
      <h3>What to watch</h3>
      <ul>${(insight.whatToWatch || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </section>
    <section>
      <h3>Questions to ask</h3>
      <ul>${(insight.questions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </section>
    <p class="ai-note">${escapeHtml(insight.sourceNote)}</p>
  `;
}

async function loadAiInsight() {
  if (!article || !readerAiPanel || !readerAiContent) return;
  readerAiPanel.hidden = false;
  readerAiContent.innerHTML = '<div class="ai-loading">Generating insight...</div>';

  try {
    const response = await fetch("/api/ai-insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ article })
    });
    const insight = await response.json();
    if (!response.ok) throw new Error(insight.error || "AI insight failed");
    renderAiInsight(insight);
  } catch (error) {
    readerAiContent.innerHTML = `<div class="ai-error">AI insight is unavailable right now. ${escapeHtml(error.message)}</div>`;
  }
}

function setTheme(theme) {
  const nextTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = nextTheme;
  localStorage.setItem("worldNewsTheme", nextTheme);
  if (themeToggle) {
    themeToggle.textContent = nextTheme === "dark" ? "Light" : "Dark";
    themeToggle.setAttribute("aria-label", `Switch to ${nextTheme === "dark" ? "light" : "dark"} mode`);
  }
}

function initTheme() {
  const stored = localStorage.getItem("worldNewsTheme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(stored || (prefersDark ? "dark" : "light"));
}

async function initAds() {
  if (!window.WorldNewsAds) return;
  try {
    const response = await fetch("/api/meta");
    const meta = await response.json();
    WorldNewsAds.initAds(meta.publicConfig || {});
  } catch {
    WorldNewsAds.initAds({});
  }
}

function renderMissing(unavailable = false) {
  if (coverageCompass) coverageCompass.hidden = true;
  renderBriefingReturn();
  title.textContent = unavailable ? "Story temporarily unavailable" : "Story no longer in the live feed";
  summary.textContent = unavailable ? "Try again in a moment or return to the latest headlines." : "This briefing may have aged out. Search for the headline to find current coverage.";
  keyPoints.replaceChildren();
  why.textContent = "";
  context.textContent = "";
  [keyPoints, why, context].forEach((element) => { element.closest("section").hidden = true; });
  relatedList.innerHTML = "";
  source.textContent = "World Interesting News";
  date.textContent = "";
  if (updated) updated.textContent = "";
  sourceLink.href = briefingUrl();
  sourceLink.textContent = "Back to briefing";
  if (copyLink) copyLink.disabled = true;
  if (readerAiButton) readerAiButton.disabled = true;
  if (shareX) shareX.hidden = true;
  if (readerTime) readerTime.textContent = "";
  if (snapshotPublisher) snapshotPublisher.textContent = "Source unavailable";
  if (snapshotPublisherNote) snapshotPublisherNote.textContent = "Reload the latest feed to rebuild source context.";
  if (snapshotDomain) snapshotDomain.textContent = "Unavailable";
  if (snapshotDomainNote) snapshotDomainNote.textContent = "The original source metadata could not be recovered.";
  if (snapshotCoverage) snapshotCoverage.textContent = "No coverage found";
  if (snapshotCoverageNote) snapshotCoverageNote.textContent = "Open the homepage again to compare this source with nearby coverage.";
  if (snapshotChecklist) {
    snapshotChecklist.innerHTML = "";
    ["Return to the homepage and reload the latest feed.", "Open the original publisher link when the story is available again."].forEach((item) => {
      const bullet = document.createElement("li");
      bullet.textContent = item;
      snapshotChecklist.appendChild(bullet);
    });
  }
  if (snapshotHomepage) {
    const query = (params.get("slug") || "").replace(/-/g, " ").slice(0, 110);
    snapshotHomepage.href = query ? `/?q=${encodeURIComponent(query)}` : "/";
    snapshotHomepage.textContent = query ? "Search for this story" : "Return to latest news";
  }
  if (window.NewsSeo) {
    NewsSeo.setPageMeta({
      title: "Story not found | World Interesting News",
      description: summary.textContent,
      canonical: "/article.html",
      robots: "noindex, follow"
    });
  }
}

function cleanTitle(value) {
  return String(value || "")
    .replace(/\s+-\s+[^-]+$/, "")
    .replace(/\s+\|\s+.+$/, "")
    .trim();
}

function buildBrief(article) {
  const details = WorldNewsStory.summarizeFeedText(article);
  return details[0] || `The feed from ${article.source?.name || "the publisher"} provides the headline. Open the original report for the details.`;
}

function buildKeyPoints(article) {
  return WorldNewsStory.summarizeFeedText(article).slice(1);
}

function buildWhyItMatters(article) {
  const publisher = WorldNewsStory.publisherKey(article);
  const other = articles.find((item) => item.id !== article.id
    && publisher && WorldNewsStory.publisherKey(item) && WorldNewsStory.publisherKey(item) !== publisher
    && WorldNewsStory.eventOverlap(article, item).length);
  return other ? `${other.source.name} also reports: ${WorldNewsStory.cleanHeadline(other.title, other.source.name)}` : "";
}

function buildContext(article) {
  const sourceName = article.source?.name || "the original publisher";
  return `This preview uses information supplied in the publisher’s news feed. Visit ${sourceName} for the full context and any later updates.`;
}

function listenText(article) {
  const points = buildKeyPoints(article);
  const comparison = buildWhyItMatters(article);
  return [
    WorldNewsStory.cleanHeadline(article.title, article.source?.name),
    buildBrief(article),
    ...points,
    comparison,
    `This brief is based on reporting from ${article.source?.name || "the original publisher"}.`
  ].filter(Boolean).join(" ");
}

function listenLocale(language) {
  const locales = {
    en: "en-US",
    hi: "hi-IN",
    ne: "ne-NP",
    es: "es-419",
    fr: "fr-FR",
    ar: "ar",
    de: "de-DE",
    ja: "ja-JP",
    pt: "pt-BR",
    zh: "zh-CN"
  };
  return locales[language] || document.documentElement.lang || "en-US";
}

function updateListenControls(mode = "idle", message = "") {
  if (!listenToggle || !listenStatus) return;
  const labels = { idle: "Listen", speaking: "Pause", paused: "Resume", unavailable: "Listen unavailable" };
  const messages = {
    idle: "Listen to this source-attributed summary at your pace.",
    speaking: "Playing this brief. You can pause or adjust the speed.",
    paused: "Paused. Resume whenever you are ready.",
    unavailable: "Listening is not available in this browser."
  };
  listenToggle.textContent = labels[mode] || labels.idle;
  listenToggle.setAttribute("aria-pressed", String(mode === "speaking" || mode === "paused"));
  listenToggle.disabled = mode === "unavailable";
  listenStatus.textContent = message || messages[mode] || messages.idle;
}

function stopListening() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  storyUtterance = null;
  storyIsPaused = false;
  updateListenControls();
}

function startListening(restartMessage = "") {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window) || !article) {
    updateListenControls("unavailable");
    return;
  }

  window.speechSynthesis.cancel();
  storyIsPaused = false;
  const utterance = new SpeechSynthesisUtterance(listenText(article));
  storyUtterance = utterance;
  utterance.rate = Number(listenSpeed?.value) || 1;
  utterance.lang = listenLocale(briefing.language);
  utterance.onend = () => {
    if (storyUtterance === utterance) {
      storyUtterance = null;
      storyIsPaused = false;
      updateListenControls("idle", "Finished listening to this brief.");
    }
  };
  utterance.onerror = (event) => {
    if (storyUtterance === utterance && event.error !== "canceled" && event.error !== "interrupted") {
      storyUtterance = null;
      storyIsPaused = false;
      updateListenControls("idle", "Listening could not start. Please try again.");
    }
  };
  window.speechSynthesis.speak(utterance);
  updateListenControls("speaking", restartMessage);
}

function sourceCoverage(article) {
  const sourceName = article.source?.name || "";
  return articles.filter((item) => item.source?.name === sourceName);
}

function sourceChecklist(article, sameSourceStories, relatedCount) {
  const checks = [];
  const updatedAt = article.updatedAt || article.publishedAt;
  if (updatedAt) {
    checks.push(`Check the timestamp first. This brief reflects a source update around ${formatDate(updatedAt)}.`);
  }
  if (sameSourceStories.length > 1) {
    const extraStories = sameSourceStories.length - 1;
    checks.push(`This publisher has ${extraStories} other ${extraStories === 1 ? "story" : "stories"} in the current feed.`);
  } else {
    checks.push("Open the original report to confirm the full context, quotes, and any later corrections.");
  }
  if (relatedCount > 0) {
    checks.push(`Compare ${relatedCount} ${relatedCount === 1 ? "report" : "reports"} on the same event in the related section.`);
  } else {
    checks.push("If this story looks important, compare it with a second trusted outlet before sharing.");
  }
  return checks;
}

function coverageCompassData(article) {
  const basePublisher = WorldNewsStory.publisherKey(article);
  const seenPublishers = new Set([basePublisher]);
  const matches = (basePublisher ? articles : [])
    .filter((item) => item.id !== article.id)
    .map((item) => ({ article: item, publisher: WorldNewsStory.publisherKey(item), sharedTokens: WorldNewsStory.eventOverlap(article, item) }))
    .filter((item) => item.publisher && item.sharedTokens.length)
    .sort((a, b) => b.sharedTokens.length - a.sharedTokens.length || Date.parse(b.article.publishedAt) - Date.parse(a.article.publishedAt))
    .filter((item) => {
      if (seenPublishers.has(item.publisher)) return false;
      seenPublishers.add(item.publisher);
      return true;
    })
    .slice(0, 6);

  const sharedTokenCounts = new Map();
  matches.forEach((item) => {
    item.sharedTokens.forEach((token) => {
      sharedTokenCounts.set(token, (sharedTokenCounts.get(token) || 0) + 1);
    });
  });
  const topKeywords = [...sharedTokenCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([token]) => token);
  const freshest = [article, ...matches.map((item) => item.article)]
    .map((item) => item.updatedAt || item.publishedAt)
    .filter(Boolean)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
  const searchTerms = topKeywords.slice(0, 3).join(" ");
  const searchBriefing = {
    ...briefing,
    query: searchTerms || cleanTitle(article.title).split(/\s+/).slice(0, 4).join(" ")
  };

  return {
    matches,
    distinctSourceCount: matches.length + (basePublisher ? 1 : 0),
    topKeywords,
    freshest,
    searchUrl: briefingUrl(searchBriefing),
    compareUrl: `${briefingUrl()}#coverage-watch`
  };
}

function storeRecentArticle(article) {
  try {
    const existing = JSON.parse(localStorage.getItem(RECENT_STORIES_KEY) || "[]");
    const recent = Array.isArray(existing) ? existing : [];
    const item = {
      id: article.id,
      title: article.title,
      originalTitle: article.originalTitle,
      summary: article.summary,
      url: article.url,
      image: article.image,
      category: article.category,
      country: article.country,
      feedCountry: article.feedCountry,
      publishedAt: article.publishedAt,
      updatedAt: article.updatedAt || article.publishedAt,
      interestScore: article.interestScore || 0,
      source: article.source,
      viewedAt: new Date().toISOString()
    };
    const next = [item, ...recent.filter((entry) => entry?.id !== article.id)].slice(0, MAX_RECENT_STORIES);
    localStorage.setItem(RECENT_STORIES_KEY, JSON.stringify(next));
  } catch {}
}

function relatedStories(article) {
  return articles
    .filter((item) => item.id !== article.id && WorldNewsStory.eventOverlap(article, item).length)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 4);
}

function renderRelated(article) {
  relatedList.innerHTML = "";
  const related = relatedStories(article);

  if (!related.length) {
    relatedList.innerHTML = '<p class="related-empty">No related stories in the current feed.</p>';
    return;
  }

  related.forEach((item) => {
    const link = document.createElement("a");
    link.className = "related-card";
    link.href = articleLink(item);
    link.innerHTML = `
      <span>${escapeHtml(item.source?.name || "Unknown source")}</span>
      <strong>${escapeHtml(item.title)}</strong>
    `;
    relatedList.appendChild(link);
  });
}

function renderTags(article) {
  if (!tagList) return;
  tagList.innerHTML = "";
  keywordsForArticle(article).slice(0, 8).forEach((keyword) => {
    const tag = document.createElement("a");
    tag.href = `/?q=${encodeURIComponent(keyword)}`;
    tag.textContent = keyword;
    tagList.appendChild(tag);
  });
}

function renderSourceSnapshot(article, related) {
  if (!snapshotPublisher || !snapshotDomain || !snapshotCoverage || !snapshotChecklist || !snapshotHomepage) return;

  const publisher = article.source?.name || "Unknown source";
  const sameSourceStories = sourceCoverage(article);
  const publisherDomain = hostnameFromUrl(article.source?.url);
  const linkDomain = hostnameFromUrl(article.url);
  const domain = publisherDomain || linkDomain || "Direct link unavailable";
  const homepage = homepageFromArticle(article);
  const sourceStoryCount = sameSourceStories.length;
  const categoryMatches = sameSourceStories.filter((item) => item.category === article.category).length;

  snapshotPublisher.textContent = publisher;
  snapshotPublisherNote.textContent = article.source?.url
    ? "Publisher homepage is available from the feed metadata."
    : "The story link is available even if the publisher homepage was not supplied.";

  snapshotDomain.textContent = domain;
  snapshotDomainNote.textContent = linkDomain === "news.google.com"
    ? "The feed supplied a Google News link that points to the publisher."
    : "Confirm the publisher domain when you open the full report.";

  snapshotCoverage.textContent = sourceStoryCount > 1
    ? `${sourceStoryCount} stories from this publisher`
    : "Only this story from the publisher";
  snapshotCoverageNote.textContent = sourceStoryCount > 1
    ? `${Math.max(1, categoryMatches)} in ${article.category || "this topic"} within your current feed session.`
    : "This publisher appears only once in the current feed session.";

  snapshotChecklist.innerHTML = "";
  sourceChecklist(article, sameSourceStories, related.length).forEach((item) => {
    const bullet = document.createElement("li");
    bullet.textContent = item;
    snapshotChecklist.appendChild(bullet);
  });

  if (homepage) {
    snapshotHomepage.href = homepage;
    snapshotHomepage.textContent = "Visit publisher";
    snapshotHomepage.removeAttribute("aria-disabled");
  } else {
    snapshotHomepage.href = article.url || "/";
    snapshotHomepage.textContent = "Open story source";
    snapshotHomepage.setAttribute("aria-disabled", "true");
  }
}

function renderCoverageCompass(article) {
  if (!coverageCompass || !coverageCompassSummary || !coverageCompassStats || !coverageCompassKeywords || !coverageCompassList) return;

  const compass = coverageCompassData(article);
  const displayMatches = compass.matches;

  coverageCompassStats.innerHTML = "";
  coverageCompassKeywords.innerHTML = "";
  coverageCompassList.innerHTML = "";

  if (coverageCompassOpen) coverageCompassOpen.href = compass.compareUrl;
  if (coverageCompassSearch) coverageCompassSearch.href = compass.searchUrl;

  if (!displayMatches.length) {
    coverageCompassSummary.textContent = "No matching report from another publisher was found in this briefing.";
    return;
  }

  const stats = [
    { label: "Publishers", value: String(compass.distinctSourceCount) },
    { label: "Related reports", value: String(displayMatches.length) },
    { label: "Freshest update", value: compass.freshest ? formatDate(compass.freshest) : "Recent" }
  ];
  coverageCompassSummary.textContent = `${compass.distinctSourceCount} publishers have matching headlines on this event, including the original above.`;
  coverageCompassStats.innerHTML = stats.map((stat) => `
    <article class="coverage-compass-stat">
      <strong>${escapeHtml(stat.value)}</strong>
      <span>${escapeHtml(stat.label)}</span>
    </article>
  `).join("");

  if (compass.topKeywords.length) {
    coverageCompassKeywords.innerHTML = compass.topKeywords
      .map((token) => `<a href="${escapeHtml(compass.searchUrl)}">${escapeHtml(token)}</a>`)
      .join("");
  } else {
    coverageCompassKeywords.innerHTML = '<span class="coverage-compass-empty">Shared terms will appear here when more related coverage is available.</span>';
  }

  displayMatches.forEach((item) => {
    const card = document.createElement("article");
    card.className = "coverage-compass-card";
    card.innerHTML = `
      <div class="coverage-compass-card-top">
        <span>${escapeHtml(item.article.source?.name || "Unknown source")}</span>
      </div>
      <strong>${escapeHtml(item.article.title)}</strong>
      <p>${escapeHtml(item.article.summary || "Open the report for the full source-backed update.")}</p>
      <div class="coverage-compass-card-meta">
        <span>${escapeHtml(item.article.category || "News")}</span>
        <span>${escapeHtml(item.article.country || "World")}</span>
        <span>${escapeHtml(formatDate(item.article.publishedAt))}</span>
      </div>
      <div class="coverage-compass-card-actions">
        <a href="${escapeHtml(articleLink(item.article))}">Read brief</a>
        <a href="${escapeHtml(item.article.url || "/")}">Open source</a>
      </div>
    `;
    coverageCompassList.appendChild(card);
  });
}

function renderArticleNavigation(article) {
  const index = articles.findIndex((item) => item.id === article.id);
  const previous = articles[index - 1];
  const next = articles[index + 1];

  if (prevArticle) {
    prevArticle.href = previous ? articleLink(previous) : "/";
    prevArticle.textContent = previous ? `Previous: ${previous.title}` : "Back to latest news";
  }
  if (nextArticle) {
    nextArticle.href = next ? articleLink(next) : "/";
    nextArticle.textContent = next ? `Next: ${next.title}` : "More latest news";
  }
}

function updateSeo(article) {
  if (!window.NewsSeo) return;
  const canonical = articleLink(article);
  const description = buildBrief(article);
  NewsSeo.setPageMeta({
    title: `${article.title} | World Interesting News`,
    description,
    canonical,
    image: article.image || "/logo.svg",
    type: "article",
    author: "World Interesting News Editorial Team"
  });
  NewsSeo.setJsonLd("organization", NewsSeo.organizationJsonLd());
  NewsSeo.setJsonLd("website", NewsSeo.websiteJsonLd());
  NewsSeo.setJsonLd("breadcrumb", NewsSeo.breadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: article.category || "News", url: `/?category=${encodeURIComponent(article.category || "top")}` },
    { name: cleanTitle(article.title), url: canonical }
  ]));
  NewsSeo.setJsonLd("article", NewsSeo.articleJsonLd(article));
  NewsSeo.setJsonLd("article-generic", {
    ...NewsSeo.articleJsonLd(article),
    "@type": "Article"
  });
  NewsSeo.setJsonLd("author", {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "World Interesting News Editorial Team",
    url: NewsSeo.absoluteUrl("/authors/editorial-team.html")
  });
}

function renderArticle() {
  document.title = `${article.title} | World Interesting News`;
  storeRecentArticle(article);
  source.textContent = article.source?.name || "Unknown source";
  date.textContent = formatDate(article.publishedAt);
  if (updated) updated.textContent = `Updated ${formatDate(article.updatedAt || article.publishedAt)}`;
  if (readerTime) readerTime.textContent = readingTime(article);
  if (breadcrumbCurrent) breadcrumbCurrent.textContent = article.category || "Story";
  title.textContent = WorldNewsStory.cleanHeadline(article.title, article.source?.name);
  summary.textContent = buildBrief(article);
  keyPoints.innerHTML = "";
  buildKeyPoints(article).forEach((point) => {
    const item = document.createElement("li");
    item.textContent = point;
    keyPoints.appendChild(item);
  });
  keyPoints.closest("section").hidden = keyPoints.children.length === 0;
  why.textContent = buildWhyItMatters(article);
  why.closest("section").hidden = !why.textContent;
  context.textContent = buildContext(article);
  sourceLink.href = article.url;
  const topSource = document.querySelector("#reader-top-source");
  topSource.href = article.url;
  topSource.textContent = `Read original at ${article.source?.name || "the publisher"}`;
  topSource.hidden = false;
  if (shareX) {
    shareX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(new URL(articleLink(article), window.location.origin))}`;
  }
  const related = relatedStories(article);
  renderRelated(article);
  renderTags(article);
  renderSourceSnapshot(article, related);
  renderCoverageCompass(article);
  renderArticleNavigation(article);
  updateSeo(article);

  if (article.image) {
    media.style.backgroundImage = `url("${article.image}")`;
    media.classList.add("has-reader-image");
    media.setAttribute("role", "img");
    media.setAttribute("aria-label", `${article.title} featured image`);
  } else {
    media.classList.add("reader-generated");
    media.innerHTML = `<span>${article.country || "World"}</span>`;
  }
}

copyLink?.addEventListener("click", async () => {
  if (!article) return;
  try {
    await navigator.clipboard.writeText(new URL(articleLink(article), window.location.origin).href);
    copyLink.textContent = "Copied";
  } catch {
    copyLink.textContent = "Copy failed";
  }
  setTimeout(() => {
    copyLink.textContent = "Copy link";
  }, 1800);
});

briefingShare?.addEventListener("click", async () => {
  const shareUrl = new URL(briefingUrl(), window.location.origin).toString();
  const shareData = {
    title: `${briefingLabelText()} | World Interesting News`,
    text: `Open this live briefing: ${briefingMetaText()}`,
    url: shareUrl
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }
  } catch (error) {
    if (error.name === "AbortError") return;
  }

  const copied = await copyText(shareUrl);
  briefingShare.textContent = copied ? "Briefing copied" : "Copy failed";
  setTimeout(() => {
    briefingShare.textContent = "Share briefing";
  }, 1800);
});

readerAiButton?.addEventListener("click", loadAiInsight);

listenToggle?.addEventListener("click", () => {
  if (!storyUtterance) {
    startListening();
    return;
  }
  if (storyIsPaused) {
    window.speechSynthesis.resume();
    storyIsPaused = false;
    updateListenControls("speaking");
    return;
  }
  window.speechSynthesis.pause();
  storyIsPaused = true;
  updateListenControls("paused");
});

listenSpeed?.addEventListener("change", () => {
  if (storyUtterance) startListening(`Restarted at ${listenSpeed.value}× speed.`);
});

readingSizeButtons.forEach((button) => {
  button.addEventListener("click", () => setReadingSize(button.dataset.readingSize));
});

window.addEventListener("pagehide", stopListening);

themeToggle?.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

initTheme();
setReadingSize(savedReadingSize(), false);
initAds();
renderBriefingReturn();

async function initArticle() {
  if (!article && articleId) {
    try {
      const query = new URLSearchParams({ id: articleId, slug: params.get("slug") || "" });
      for (const key of ["country", "category", "language", "edition", "section"]) {
        if (params.has(key)) query.set(key, params.get(key));
      }
      const response = await fetch(`/api/article?${query}`);
      if (response.ok) {
        const result = await response.json();
        article = result.article;
        if (Array.isArray(result.related)) {
          const loaded = new Set(articles.map((item) => item.id));
          articles.push(...result.related.filter((item) => !loaded.has(item.id)));
        }
      }
      if (!article) return renderMissing(response.status !== 404);
    } catch {
      return renderMissing(true);
    }
  }
  if (!article) return renderMissing();
  renderArticle();
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
  listenBrief?.removeAttribute("hidden");
  updateListenControls();
}

void initArticle();

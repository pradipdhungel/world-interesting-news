(function () {
  const common = new Set(("about after again against amid and are been before being between could during first from have into latest more new news of over said says some than that the their them there these they this through under was were what when where which while who will with would year years world report reports update updates").split(" "));
  const coverageWindow = 72 * 60 * 60 * 1000;

  function cleanHeadline(title, publisher) {
    const value = String(title || "").trim();
    const name = String(publisher || "").trim();
    if (!name) return value;
    for (const separator of [" - ", " | ", " — ", " – "]) {
      const suffix = separator + name;
      if (value.toLowerCase().endsWith(suffix.toLowerCase())) {
        return value.slice(0, -suffix.length).trim() || value;
      }
    }
    return value;
  }

  function words(value) {
    return String(value || "").normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  }

  function headlineTerms(article) {
    const headline = cleanHeadline(article.originalTitle || article.title, article.source?.name);
    return [...new Set(words(headline).filter((word) => word.length >= 3 && !common.has(word)))];
  }

  function publisherKey(article) {
    try {
      const host = new URL(article.source?.url).hostname.replace(/^www\./, "");
      if (host && host !== "news.google.com") return host;
    } catch {}
    const name = words(article.source?.name).join(" ");
    return name === "unknown source" ? "" : name;
  }

  function eventOverlap(first, second) {
    const firstTime = Date.parse(first.publishedAt);
    const secondTime = Date.parse(second.publishedAt);
    if (!Number.isFinite(firstTime) || !Number.isFinite(secondTime) || Math.abs(firstTime - secondTime) > coverageWindow) return [];

    const a = headlineTerms(first);
    const b = new Set(headlineTerms(second));
    const shared = a.filter((word) => b.has(word));
    const unionSize = a.length + b.size - shared.length;
    if (shared.length === unionSize && shared.join("").length >= 15) return shared;
    if (shared.length < 3 || shared.length / unionSize < 0.5) return [];
    if (shared.length === 3 && shared.length < Math.min(a.length, b.size)) return [];
    return shared;
  }

  function summarizeFeedText(article) {
    const publisher = article.source?.name || "";
    const headline = words(cleanHeadline(article.title, publisher)).join(" ");
    const summary = String(article.summary || "").trim();
    const publisherWords = words(publisher).join(" ");
    const summaryWords = words(summary).join(" ");
    if (!summaryWords || summaryWords === headline || summaryWords === `${headline} ${publisherWords}`.trim()) return [];

    return summary.split(/(?<=[.!?।])\s+/u).filter((sentence) => {
      const clean = words(sentence).join(" ");
      return clean.split(" ").length >= 4 && clean !== publisherWords && !headline.includes(clean)
        && clean !== `${headline} ${publisherWords}`.trim() && !`${headline} ${publisherWords}`.trim().endsWith(clean);
    }).slice(0, 2).map((sentence) => sentence.length > 300 ? `${sentence.slice(0, 300).trimEnd()}…` : sentence);
  }

  const api = { cleanHeadline, eventOverlap, headlineTerms, publisherKey, summarizeFeedText };
  if (typeof module === "object" && module.exports) module.exports = api;
  else window.WorldNewsStory = api;
}());

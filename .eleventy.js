module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });

  const toDate = (value) => (value instanceof Date ? value : new Date(value));

  eleventyConfig.addFilter("readableDate", (value, locale = "en") => {
    if (!value) return "";
    const date = toDate(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const tag = String(locale).toLowerCase().startsWith("zh") ? "zh-CN" : "en";
    return new Intl.DateTimeFormat(tag, { year: "numeric", month: "short", day: "2-digit", timeZone: "UTC" }).format(date);
  });

  eleventyConfig.addFilter("isoDate", (value) => {
    if (!value) return "";
    const date = toDate(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
  });

  eleventyConfig.addFilter("year", (value) => toDate(value).getUTCFullYear());

  // Human label from a machine token: "tentative-support" -> "tentative support".
  const labelize = (value) => String(value ?? "").replace(/[-_]+/g, " ");
  eleventyConfig.addFilter("labelize", labelize);

  // Translate a machine token through the current locale's value table, else labelize it.
  eleventyConfig.addFilter("tv", (value, t) => (t && t.values && t.values[value]) || labelize(value));

  // Locale helpers. English lives at the root; the Chinese edition lives under /zh/.
  const stripLocale = (url) => String(url || "").replace(/^\/zh(?=\/)/, "");
  eleventyConfig.addFilter("inLocale", (items, code) => (items || []).filter((item) => (item.data?.localeCode || "en") === code));
  eleventyConfig.addFilter("translations", (items, url) => {
    const key = stripLocale(url);
    const out = {};
    for (const item of items || []) {
      if (item.url && stripLocale(item.url) === key) out[item.url.startsWith("/zh/") ? "zh" : "en"] = item.url;
    }
    return out;
  });
  eleventyConfig.addFilter("localeUrl", (url, prefix, items) => {
    if (!url || !prefix) return url;
    const candidate = prefix + url;
    return (items || []).some((item) => item.url === candidate) ? candidate : url;
  });

  // Find one collection item by its public URL (used for the curated homepage list).
  eleventyConfig.addFilter("byUrl", (items, url) => (items || []).find((item) => item.url === url));

  // Filter plain objects or collection items by one field value.
  eleventyConfig.addFilter("where", (items, key, value) =>
    (items || []).filter((item) => (item && item.data ? item.data[key] : item?.[key]) === value)
  );

  // Stable ordering for hand-curated lists: sort collection items by a front-matter number.
  eleventyConfig.addFilter("sortBy", (items, key) =>
    [...(items || [])].sort((a, b) => (Number(a.data?.[key] ?? a?.[key] ?? 0) - Number(b.data?.[key] ?? b?.[key] ?? 0)))
  );

  eleventyConfig.addGlobalData("buildYear", () => new Date().getUTCFullYear());
  eleventyConfig.addGlobalData("buildDate", () => new Date().toISOString());

  // Every dated content entry that has a public page, newest first (feed + latest lists).
  eleventyConfig.addCollection("entries", (api) =>
    api
      .getAll()
      .filter((item) => item.inputPath.includes("/content/") && item.url && item.data.publication_state !== "quarantined")
      .sort((a, b) => b.date - a.date)
  );

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    templateFormats: ["md", "njk", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};

// Locale is decided once here and reused by every template and layout.
// - paginated index pages get it from the `loc` pagination alias;
// - content files get it from a `.zh.md` filename or an explicit `locale` field;
// - everything else is English.
function localeOf(data) {
  if (data.locale === "zh" || data.locale === "en") return data.locale;
  if (data.loc && data.loc.code) return data.loc.code;
  const slug = (data.page && data.page.fileSlug) || "";
  return slug.endsWith(".zh") ? "zh" : "en";
}

module.exports = {
  localeCode: (data) => localeOf(data),
  localePrefix: (data) => (localeOf(data) === "zh" ? "/zh" : ""),
  t: (data) => (data.i18n ? data.i18n[localeOf(data)] : undefined),
};

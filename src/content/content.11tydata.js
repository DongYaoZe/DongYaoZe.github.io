module.exports = {
  eleventyComputed: {
    permalink: (data) => {
      // Quarantined entries never get a public page (see README, "Editorial states").
      if (data.publication_state === "quarantined") return false;
      // Outbound cards point at a canonical page elsewhere and get no page here.
      if (data.externalOnly) return false;
      // A `.zh.md` twin (or `locale: zh`) is the Chinese edition of the same slug.
      const slug = data.page.fileSlug.replace(/\.zh$/, "");
      const zh = data.locale === "zh" || data.page.fileSlug.endsWith(".zh");
      return `${zh ? "/zh" : ""}/${data.section}/${slug}/`;
    },
  },
};

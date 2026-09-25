module.exports = {
  eleventyComputed: {
    permalink: (data) => {
      // Quarantined entries never get a public page (see README, "Editorial states").
      if (data.publication_state === "quarantined") return false;
      // Outbound cards point at a canonical page elsewhere and get no page here.
      if (data.externalOnly) return false;
      return `/${data.section}/${data.page.fileSlug}/`;
    },
  },
};

module.exports = {
  eleventyComputed: {
    permalink: (data) => `/${data.section}/${data.page.fileSlug}/`,
  },
};

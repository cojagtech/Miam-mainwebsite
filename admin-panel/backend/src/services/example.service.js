// services/ — business rules. Uses the registry and providers. Throws ApiError on failure.
// Knows nothing about req/res.
// Real files: auth, token, page, content, media, history services.

export const exampleService = {
  async getSection(pageId, sectionId) {
    // const section = pageService.findSection(pageId, sectionId);
    // if (!section) throw new ApiError(404, "Section not found");
    // const html = await siteFs.read(section.file);
    // return htmlContent.extractFields(html);
  },
};

const ContentPage = require('../models/ContentPage');
const asyncHandler = require('../utils/asyncHandler');

const getPage = (pageType, defaultSlug) => asyncHandler(async (req, res) => {
  const page = await ContentPage.findOne({
    pageType,
    slug: req.params.slug || defaultSlug,
    status: req.query.preview === 'true' ? { $in: ['draft', 'published'] } : 'published',
  });

  res.json({
    success: true,
    data: page,
  });
});

const upsertPage = (pageType, defaultSlug) => asyncHandler(async (req, res) => {
  const slug = req.params.slug || req.body.slug || defaultSlug;
  const page = await ContentPage.findOneAndUpdate(
    { pageType, slug },
    {
      ...req.body,
      pageType,
      slug,
      updatedBy: req.user.id,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    data: page,
  });
});

module.exports = {
  getHomepage: getPage('home', 'home'),
  upsertHomepage: upsertPage('home', 'home'),
  getAbout: getPage('about', 'about-us'),
  upsertAbout: upsertPage('about', 'about-us'),
};

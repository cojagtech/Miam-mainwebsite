const asyncHandler = require('../utils/asyncHandler');
const sectionModels = require('../models/homepage');

// Each homepage section is its own MongoDB collection with exactly one
// document (a "singleton"). Reading/writing one section's collection never
// touches any other section's collection — that's the "diff diff cluster"
// separation.

function sectionController(Model) {
  return {
    get: asyncHandler(async (req, res) => {
      const doc = await Model.findOne({});
      res.json({ success: true, data: doc });
    }),

    upsert: asyncHandler(async (req, res) => {
      const doc = await Model.findOneAndUpdate(
        {},
        { $set: { ...req.body, updatedBy: req.user.id } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      res.json({ success: true, data: doc });
    }),
  };
}

const hero = sectionController(sectionModels.hero);
const values = sectionController(sectionModels.values);
const programs = sectionController(sectionModels.programs);
const impact = sectionController(sectionModels.impact);
const stories = sectionController(sectionModels.stories);
const partners = sectionController(sectionModels.partners);
const cta = sectionController(sectionModels.cta);

// Combined read across all 7 collections — used by the public homepage and
// by the admin panel's initial load, so it doesn't need 7 separate requests.
// A single field being missing from one collection never affects the rest,
// since each Model.findOne runs independently.
const getHomepage = asyncHandler(async (req, res) => {
  const [heroDoc, valuesDoc, programsDoc, impactDoc, storiesDoc, partnersDoc, ctaDoc] = await Promise.all([
    sectionModels.hero.findOne({}),
    sectionModels.values.findOne({}),
    sectionModels.programs.findOne({}),
    sectionModels.impact.findOne({}),
    sectionModels.stories.findOne({}),
    sectionModels.partners.findOne({}),
    sectionModels.cta.findOne({}),
  ]);

  res.json({
    success: true,
    data: {
      hero: heroDoc,
      values: valuesDoc,
      programs: programsDoc,
      impact: impactDoc,
      stories: storiesDoc,
      partners: partnersDoc,
      cta: ctaDoc,
    },
  });
});

module.exports = {
  getHomepage,
  hero,
  values,
  programs,
  impact,
  stories,
  partners,
  cta,
};

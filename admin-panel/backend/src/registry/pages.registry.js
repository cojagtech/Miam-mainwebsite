// admin-panel/backend/src/registry/pages.registry.js
// Source of truth for the admin sidebar tree and page -> section -> file mappings.
// Only files listed in this registry can be edited (allow-list).

export const pagesRegistry = [
  {
    id: "home",
    label: "Home Page",
    icon: "home",
    page: "pages/index/index.html",
    previewUrl: "/frontend/pages/index/index.html",
    category: "Main Pages",
    sections: [
      { id: "hero", label: "Hero Banner", file: "component/index/hero/hero.html" },
      { id: "about-miam", label: "About Mïam", file: "component/index/aboutMiam/aboutmiam.html" },
      { id: "core-belief", label: "Core Belief", file: "component/index/coreBelief/corebelief.html" },
      { id: "the-miam-way", label: "The Mïam Way", file: "component/index/theMaimWay/miamway.html" },
      { id: "focus-area", label: "Focus Areas", file: "component/index/focusArea/focusarea.html" },
      { id: "impact", label: "Impact Summary", file: "component/index/impact/impact.html" },
      { id: "stories-of-change", label: "Stories of Change", file: "component/index/storiesOfChange/storiesOfChange.html" },
      { id: "csr-partnership", label: "CSR Partnerships", file: "component/index/csrPartnership/csrPartnership.html" },
      { id: "latest-updates", label: "Latest Updates", file: "component/index/latestUpdates/latestUpdates.html" },
      { id: "cta", label: "Make a Difference CTA", file: "component/index/makeDifferenceToday/makeDifferenceToday.html" }
    ]
  },
  {
    id: "about-us",
    label: "About Us Page",
    icon: "info",
    page: "pages/aboutUs/aboutUs.html",
    previewUrl: "/frontend/pages/aboutUs/aboutUs.html",
    category: "Main Pages",
    sections: [
      { id: "hero", label: "Hero Banner", file: "component/aboutUs/hero/hero.html" },
      { id: "vision-mission", label: "Vision & Mission", file: "component/aboutUs/ourVision&Mission/ourVision&Mission.html" },
      { id: "our-approach", label: "Our Approach", file: "component/aboutUs/ourApproach/ourApproach.html" },
      { id: "founder-message", label: "Founder's Message", file: "component/aboutUs/founder/founder.html" },
      { id: "team", label: "Leadership & Team", file: "component/aboutUs/ourTeam/ourTeam.html" },
      { id: "cta", label: "Call to Action", file: "common/makeDifferenceToday/makeDifferenceToday.html" }
    ]
  },

  // ── PROGRAMS GROUP (First indent dropdown) ──────────────────────
  {
    id: "group-programs",
    label: "Programs",
    icon: "category",
    isGroup: true,
    children: [
      // 1. Environment (First indent item with Second Indent Popup)
      {
        id: "program-environment",
        label: "Environment",
        icon: "park",
        hasPopup: true,
        page: "pages/program/environment/environment.html",
        previewUrl: "/frontend/pages/program/environment/environment.html",
        popupTitle: "Environment Programs",
        popupSubtitle: "Plantation, wildlife and ecological conservation",
        sections: [
          { id: "hero", label: "Hero Banner", file: "component/program/environment/environmentHero/environmentHero.html" },
          { id: "challenges", label: "Key Challenges", file: "component/program/environment/environmentChallenges/environmentChallenges.html" },
          { id: "approach", label: "Our Approach", file: "component/program/environment/environmentApproach/environmentApproach.html" },
          { id: "initiatives", label: "Initiatives", file: "component/program/environment/environmentInitiatives/environmentInitiatives.html" },
          { id: "impact", label: "Impact", file: "component/program/environment/environmentImpact/environmentImpact.html" },
          { id: "cta", label: "CTA", file: "common/makeDifferenceToday/makeDifferenceToday.html" }
        ],
        subpages: [
          {
            id: "env-har-angan",
            label: "Har Angan Ek Fal ka Ped",
            icon: "yard",
            page: "pages/program/environment/harAnganFalKaPed/harAnganFalKaPed.html",
            previewUrl: "/frontend/pages/program/environment/harAnganFalKaPed/harAnganFalKaPed.html",
            sections: [
              { id: "hero", label: "Hero", file: "component/program/harAnganFalKaPed/harAnganFalKaPedHero/harAnganFalKaPedHero.html" },
              { id: "problem", label: "Problem", file: "component/program/harAnganFalKaPed/harAnganFalKaPedProblem/harAnganFalKaPedProblem.html" },
              { id: "approach", label: "Approach", file: "component/program/harAnganFalKaPed/harAnganFalKaPedApproach/harAnganFalKaPedApproach.html" },
              { id: "initiatives", label: "Initiatives", file: "component/program/harAnganFalKaPed/harAnganFalKaPedInitiative/harAnganFalKaPedInitiative.html" },
              { id: "impact", label: "Impact", file: "component/program/harAnganFalKaPed/harAnganFalKaPedImpact/harAnganFalKaPedImpact.html" }
            ]
          },
          {
            id: "env-green-gadchiroli",
            label: "Mission Green Gadchiroli",
            icon: "forest",
            page: "pages/program/environment/greenGadchiroli/greenGadchiroli.html",
            previewUrl: "/frontend/pages/program/environment/greenGadchiroli/greenGadchiroli.html",
            sections: [
              { id: "hero", label: "Hero", file: "component/program/greenGadchiroli/greenGadchiroliHero/greenGadchiroliHero.html" },
              { id: "problem", label: "Problem", file: "component/program/greenGadchiroli/problem/problem.html" },
              { id: "approach", label: "Approach", file: "component/program/greenGadchiroli/ourApproach/ourApproach.html" },
              { id: "initiatives", label: "Initiatives", file: "component/program/greenGadchiroli/greenGadchiroliInitiative/greenGadchiroliInitiative.html" },
              { id: "impact", label: "Impact", file: "component/program/greenGadchiroli/ourImpact/ourImpact.html" }
            ]
          },
          {
            id: "env-human-animal",
            label: "Human Animal Coexistence",
            icon: "pets",
            page: "pages/program/environment/HumanAnimal/humananimal.html",
            previewUrl: "/frontend/pages/program/environment/HumanAnimal/humananimal.html",
            sections: [
              { id: "hero", label: "Hero", file: "component/program/humananimal/humananimalhero/humananimalhero.html" },
              { id: "problem", label: "Problem", file: "component/program/humananimal/humananimalProblem/humananimalProblem.html" },
              { id: "initiatives", label: "Initiatives", file: "component/program/humananimal/humananimalInitiatives/humananimalInitiatives.html" },
              { id: "impact", label: "Impact", file: "component/program/humananimal/humananimalimpact/humananimalimpact.html" },
              { id: "join", label: "Join Mission", file: "component/program/humananimal/humananimalJoinmission/humananimaljoinmission.html" }
            ]
          }
        ]
      },

      // 2. Woman Empowerment and Livelihoods (First indent item with Second Indent Popup)
      {
        id: "program-women",
        label: "Woman Empowerment and Livelihoods",
        icon: "diversity_3",
        hasPopup: true,
        page: "pages/program/womenEmpowermentAndLivelihood/womenEmpowermentAndLivelihood.html",
        previewUrl: "/frontend/pages/program/womenEmpowermentAndLivelihood/womenEmpowermentAndLivelihood.html",
        popupTitle: "Women Empowerment & Livelihoods",
        popupSubtitle: "Empowerment, self-reliance & micro-enterprises",
        sections: [
          { id: "hero", label: "Hero", file: "component/program/womenEmpowermentLivelihood/womenEmpowermentLivelihoodHero/womenEmpowermentLivelihoodHero.html" },
          { id: "the-challenge", label: "The Challenge", file: "component/program/womenEmpowermentLivelihood/theChallenge/theChallenge.html" },
          { id: "our-vision", label: "Our Vision", file: "component/program/womenEmpowermentLivelihood/womenEmpowermentOurVision/womenEmpowermentOurVision.html" },
          { id: "programmes", label: "Programmes", file: "component/program/womenEmpowermentLivelihood/ourProgramme/ourProgramme.html" },
          { id: "impact", label: "Our Impact", file: "component/program/womenEmpowermentLivelihood/womenEmpowermentOurImpact/womenEmpowermentOurImpact.html" }
        ],
        subpages: [
          {
            id: "women-skill-dev",
            label: "Skill Development",
            icon: "handyman",
            page: "pages/program/womenEmpowermentAndLivelihood/skillDevelopmentLivelihood/skillDevelopmentLivelihood.html",
            previewUrl: "/frontend/pages/program/womenEmpowermentAndLivelihood/skillDevelopmentLivelihood/skillDevelopmentLivelihood.html",
            sections: [
              { id: "hero", label: "Hero", file: "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodHero/skillDevelopmentLivelihoodHero.html" },
              { id: "programme", label: "Programme", file: "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodProgramme/skillDevelopmentLivelihoodProgramme.html" },
              { id: "story", label: "Stories of Change", file: "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodStoryOfChange/skillDevelopmentLivelihoodStoryOfChange.html" },
              { id: "cta", label: "Call to Action", file: "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodCallToAction/skillDevelopmentLivelihoodCallToAction.html" }
            ]
          }
        ]
      },

      // 3. Child Education and Youth Development (First indent item with Second Indent Popup)
      {
        id: "program-education",
        label: "Child Education and Youth Development",
        icon: "school",
        hasPopup: true,
        page: "pages/program/educationYouthDevelopment/educationYouthDevelopment.html",
        previewUrl: "/frontend/pages/program/educationYouthDevelopment/educationYouthDevelopment.html",
        popupTitle: "Child Education & Youth Development",
        popupSubtitle: "Academy coaching, digital libraries & rural schools",
        sections: [
          { id: "hero", label: "Hero", file: "component/program/educationYouthDevelopment/educationYouthDevelopmentHero/educationYouthDevelopmentHero.html" },
          { id: "initiatives", label: "Key Initiatives", file: "component/program/educationYouthDevelopment/initiatives/initiatives.html" }
        ],
        subpages: [
          // Subpage 1: Zilla Parishad (has third-indent popover!)
          {
            id: "edu-zilla-parishad",
            label: "Zilla Parishad",
            icon: "account_balance",
            hasPopup: true,
            page: "pages/program/educationYouthDevelopment/zillaParishad/zilaparishad.html",
            previewUrl: "/frontend/pages/program/educationYouthDevelopment/zillaParishad/zilaparishad.html",
            popupTitle: "Zilla Parishad Programs",
            popupSubtitle: "Sunday Funday & Promise to Childhood",
            sections: [
              { id: "hero", label: "Hero", file: "component/program/ZilaParishad/zilahero/zilahero.html" },
              { id: "goals", label: "Our Goals", file: "component/program/ZilaParishad/zillaOurGoals/zillaOurGoals.html" },
              { id: "programme", label: "Programme", file: "component/program/ZilaParishad/zilaprogramme/zilaprogramme.html" },
              { id: "initiatives", label: "Initiatives", file: "component/program/ZilaParishad/zilainitiatives/zilainitiatives.html" },
              { id: "cta", label: "CTA", file: "component/program/ZilaParishad/zilacta/zilacta.html" }
            ],
            subpages: [
              {
                id: "edu-zp-sunday-funday",
                label: "Sunday Funday",
                icon: "sentiment_very_satisfied",
                page: "pages/program/educationYouthDevelopment/zillaParishad/sundayFunday/sundayFunday.html",
                previewUrl: "/frontend/pages/program/educationYouthDevelopment/zillaParishad/sundayFunday/sundayFunday.html",
                sections: [
                  { id: "hero", label: "Hero", file: "component/program/sundayFunday/sundayFundayHero/sundayFundayHero.html" },
                  { id: "approach", label: "Approach", file: "component/program/sundayFunday/sundayFundayApproach/sundayFundayApproach.html" },
                  { id: "impact", label: "Impact", file: "component/program/sundayFunday/sundayFundayImpact/sundayFundayImpact.html" },
                  { id: "cta", label: "CTA", file: "component/program/sundayFunday/sundayFundayCallToAction/sundayFundayCallToAction.html" }
                ]
              },
              {
                id: "edu-zp-promise-childhood",
                label: "Promise to Childhood",
                icon: "child_care",
                page: "pages/program/educationYouthDevelopment/zillaParishad/promiseToChildhood/promiseToChildhood.html",
                previewUrl: "/frontend/pages/program/educationYouthDevelopment/zillaParishad/promiseToChildhood/promiseToChildhood.html",
                sections: [
                  { id: "hero", label: "Hero", file: "component/program/promiseToChildhood/childHoodHero/childHoodHero.html" },
                  { id: "promise", label: "Promise", file: "component/program/promiseToChildhood/childHoodPromise/childHoodPromise.html" },
                  { id: "education-model", label: "Education Model", file: "component/program/promiseToChildhood/childHoodEducationModel/childHoodEducationModel.html" },
                  { id: "vision", label: "Vision", file: "component/program/promiseToChildhood/childHoodVision/childHoodVision.html" }
                ]
              }
            ]
          },
          // Subpage 2: Career Academy (has third-indent popover!)
          {
            id: "edu-career-academy",
            label: "Career Academy",
            icon: "auto_stories",
            hasPopup: true,
            page: "pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
            previewUrl: "/frontend/pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
            popupTitle: "Career Academy Programs",
            popupSubtitle: "Coaching centers & modern libraries",
            sections: [
              { id: "hero", label: "Hero Banner", file: "component/program/careerAcademy/careerAcademyHero/careerAcademyHero.html" },
              { id: "why-we-started", label: "Why We Started", file: "component/program/careerAcademy/careerAcademyWhyWeStarted/careerAcademyWhyWeStarted.html" },
              { id: "challenge", label: "Challenge", file: "component/program/careerAcademy/careerAcademyChallenge/careerAcademyChallenge.html" },
              { id: "solution", label: "Our Solution", file: "component/program/careerAcademy/careerAcademyOurSolution/careerAcademyOurSolution.html" },
              { id: "initiatives", label: "Our Initiatives", file: "component/program/careerAcademy/careerAcademyOurInitiatives/careerAcademyOurInitiatives.html" },
              { id: "impact", label: "Our Impact", file: "component/program/careerAcademy/careerAcademyOurImpact/careerAcademyOurImpact.html" },
              { id: "belief", label: "Our Belief", file: "component/program/careerAcademy/careerAcademyOurBelief/careerAcademyOurBelief.html" },
              { id: "cta", label: "Call to Action", file: "component/program/careerAcademy/careerAcademyCallToAction/careerAcademyCallToAction.html" }
            ],
            subpages: [
              {
                id: "edu-ca-miam-academy",
                label: "MIAM Academy",
                icon: "military_tech",
                page: "pages/program/educationYouthDevelopment/careerAcademy/miamAcademy/miamAcademy.html",
                previewUrl: "/frontend/pages/program/educationYouthDevelopment/careerAcademy/miamAcademy/miamAcademy.html",
                sections: [
                  { id: "hero", label: "Hero", file: "component/program/miamAcademy/miamAcademyHero/miamAcademyHero.html" },
                  { id: "vision", label: "Vision", file: "component/program/miamAcademy/miamAcademyVision/miamAcademyVision.html" },
                  { id: "success-stories", label: "Success Stories", file: "component/program/miamAcademy/miamAcademySuccessStories/miamAcademySuccessStories.html" },
                  { id: "waghera", label: "Waghera Center", file: "component/program/miamAcademy/miamAcademyWaghera/miamAcademyWaghera.html" },
                  { id: "chintalpet", label: "Chintalpet Center", file: "component/program/miamAcademy/miamAcademyChintalpet/miamAcademyChintalpet.html" }
                ]
              },
              {
                id: "edu-ca-library",
                label: "Library",
                icon: "local_library",
                page: "pages/program/educationYouthDevelopment/careerAcademy/library/library.html",
                previewUrl: "/frontend/pages/program/educationYouthDevelopment/careerAcademy/library/library.html",
                sections: [
                  { id: "hero", label: "Hero", file: "component/program/library/libraryhero/libraryhero.html" },
                  { id: "solution", label: "Our Solution", file: "component/program/library/libraryoursolution/libraryoursolution.html" },
                  { id: "empowering", label: "Empowering Youth", file: "component/program/library/libraryempowering/libraryempowering.html" },
                  { id: "location", label: "Location", file: "component/program/library/libraryourlocation/libraryourlocation.html" }
                ]
              }
            ]
          },
          // Subpage 3: Sponsorship (direct link)
          {
            id: "edu-sponsorship",
            label: "Sponsorship",
            icon: "volunteer_activism",
            page: "pages/program/educationYouthDevelopment/sponsorship/sponsorship.html",
            previewUrl: "/frontend/pages/program/educationYouthDevelopment/sponsorship/sponsorship.html",
            sections: [
              { id: "hero", label: "Hero", file: "component/program/sponsorship/sponsorshipHero/sponsorshipHero.html" },
              { id: "challenge", label: "Challenge", file: "component/program/sponsorship/sponsorshipChallenge/sponsorshipChallenge.html" },
              { id: "solution", label: "Solution", file: "component/program/sponsorship/sponsorshipSolution/sponsorshipSolution.html" },
              { id: "impact", label: "Impact", file: "component/program/sponsorship/sponsorshipImpact/sponsorshipImpact.html" },
              { id: "cta", label: "CTA", file: "component/program/sponsorship/sponsorshipCTA/sponsorshipCTA.html" }
            ]
          }
        ]
      },

      // 4. Community (Direct Link)
      {
        id: "program-community",
        label: "Community",
        icon: "celebration",
        page: "pages/program/community/community.html",
        previewUrl: "/frontend/pages/program/community/community.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/program/community/communityHero/communityHero.html" },
          { id: "initiatives", label: "Initiatives", file: "component/program/community/communityInitiatives/communityInitiatives.html" }
        ]
      },

      // 5. Animal Welfare (Direct Link)
      {
        id: "program-animal-welfare",
        label: "Animal Welfare",
        icon: "pets",
        page: "pages/program/animalWelfare/animalWelfare.html",
        previewUrl: "/frontend/pages/program/animalWelfare/animalWelfare.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/program/animalWelfare/animalWelfareHero/animalWelfareHero.html" },
          { id: "initiatives", label: "Initiatives", file: "component/program/animalWelfare/animalWelfareInitiatives/animalWelfareInitiatives.html" }
        ]
      },

      // 6. Awareness (Direct Link)
      {
        id: "program-awareness",
        label: "Awareness",
        icon: "health_and_safety",
        page: "pages/program/awareness/awareness.html",
        previewUrl: "/frontend/pages/program/awareness/awareness.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/program/awareness/awarenessHero/awarenessHero.html" },
          { id: "initiatives", label: "Initiatives", file: "component/program/awareness/awarenessInitiatives/awarenessInitiatives.html" }
        ]
      },

      // 7. Donate Us (Direct Link)
      {
        id: "program-donate-us",
        label: "Donate Us",
        icon: "volunteer_activism",
        page: "pages/donation/donation.html",
        previewUrl: "/frontend/pages/donation/donation.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/donation/hero/hero.html" },
          { id: "donation-options", label: "Donation Options", file: "component/donation/donationOption/donationOption.html" }
        ]
      }
    ]
  },

  // ── IMPACT ──────────────────────────────────────────────────────
  {
    id: "impact",
    label: "Impact",
    icon: "trending_up",
    page: "pages/impact/impact.html",
    previewUrl: "/frontend/pages/impact/impact.html",
    sections: [
      { id: "hero", label: "Hero Banner", file: "component/impact/hero/hero.html" },
      { id: "stats", label: "Impact Numbers", file: "component/impact/ourImpact/ourImpact.html" },
      { id: "stories", label: "Stories of Change", file: "component/impact/storiesOfChange/storiesOfChange.html" },
      { id: "cta", label: "Call to Action", file: "common/makeDifferenceToday/makeDifferenceToday.html" }
    ]
  },

  // ── GET INVOLVED (First indent dropdown) ────────────────────────
  {
    id: "group-get-involved",
    label: "Get Involved",
    icon: "handshake",
    isGroup: true,
    children: [
      // 1. Fundraising (First indent item with Second Indent Popup)
      {
        id: "get-involved-fundraising",
        label: "Fundraising",
        icon: "favorite",
        hasPopup: true,
        page: "pages/fundraising/fundraising.html",
        previewUrl: "/frontend/pages/fundraising/fundraising.html",
        popupTitle: "Fundraising & Campaigns",
        popupSubtitle: "Active fundraising drives and community campaigns",
        sections: [
          { id: "hero", label: "Hero Banner", file: "component/Fundraising/fundraisingHero/fundraisingHero.html" },
          { id: "campaigns", label: "Campaigns List", file: "component/Fundraising/fundraisingCampaigns/fundraisingCampaigns.html" }
        ],
        subpages: [
          {
            id: "campaign-1-gaushala",
            label: "Campaign 1 – Aheri Gaushala",
            icon: "pets",
            page: "pages/campaign1/gaushala.html",
            previewUrl: "/frontend/pages/campaign1/gaushala.html",
            sections: [
              { id: "hero", label: "Hero Banner", file: "component/Gaushala/gaushalaHero/gaushalaHero.html" },
              { id: "story", label: "Gaushala Story", file: "component/Gaushala/gaushalaStory/gaushalaStory.html" }
            ]
          },
          {
            id: "campaign-2-women",
            label: "Campaign 2 – Tribal Women Entrepreneurs",
            icon: "storefront",
            page: "pages/campaign2/campaign.html",
            previewUrl: "/frontend/pages/campaign2/campaign.html",
            sections: [
              { id: "hero", label: "Hero Banner", file: "component/campaign2/campaignHero/campaignHero.html" },
              { id: "story", label: "Campaign Story", file: "component/campaign2/campaignStory/campaignStory.html" }
            ]
          }
        ]
      },

      // 2. Partnerships (Direct Link)
      {
        id: "get-involved-partnerships",
        label: "Partnerships",
        icon: "business",
        page: "pages/partnership/partnership.html",
        previewUrl: "/frontend/pages/partnership/partnership.html",
        sections: [
          { id: "hero", label: "Hero Banner", file: "component/partnership/hero/hero.html" },
          { id: "csr", label: "CSR Collaboration", file: "component/partnership/csr/csr.html" }
        ]
      },

      // Volunteer (Coming soon item)
      {
        id: "get-involved-volunteer",
        label: "Volunteer",
        icon: "volunteer_activism",
        disabled: true,
        note: "Coming Soon"
      },

      // Support Entrepreneurship (Coming soon item)
      {
        id: "get-involved-entrepreneurship",
        label: "Support Entrepreneurship",
        icon: "work",
        disabled: true,
        note: "Coming Soon"
      }
    ]
  },

  // ── MEDIA (First indent dropdown) ───────────────────────────────
  {
    id: "group-media",
    label: "Media",
    icon: "perm_media",
    isGroup: true,
    children: [
      {
        id: "media-photo-gallery",
        label: "Photo Gallery",
        icon: "photo_library",
        page: "pages/gallery/gallery.html",
        previewUrl: "/frontend/pages/gallery/gallery.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/gallery/hero/hero.html" },
          { id: "albums", label: "Photo Albums", file: "component/gallery/albums/albums.html" }
        ]
      },
      {
        id: "media-video-gallery",
        label: "Video Gallery",
        icon: "video_library",
        page: "pages/videogallery/videogallery.html",
        previewUrl: "/frontend/pages/videogallery/videogallery.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/videogallery/videohero/videohero.html" },
          { id: "cards", label: "Video Cards", file: "component/videogallery/videocards/videocards.html" }
        ]
      },
      {
        id: "media-news",
        label: "News and Updates",
        icon: "newspaper",
        page: "pages/news/news&update.html",
        previewUrl: "/frontend/pages/news/news&update.html",
        sections: [
          { id: "hero", label: "Hero", file: "component/news/hero/hero.html" },
          { id: "articles", label: "Press Releases", file: "component/news/newsList/newsList.html" }
        ]
      },
      {
        id: "media-blogs",
        label: "Blogs",
        icon: "article",
        page: "pages/blog/blog.html",
        previewUrl: "/frontend/pages/blog/blog.html",
        note: "JSON content",
        sections: [
          { id: "hero", label: "Hero", file: "component/blog/hero/hero.html" },
          { id: "featured", label: "Featured Posts", file: "component/blog/featured/featured.html" }
        ]
      }
    ]
  },

  // ── SITE-WIDE ELEMENTS (First indent dropdown) ──────────────────
  {
    id: "group-sitewide",
    label: "Site-wide Elements",
    icon: "web",
    isGroup: true,
    children: [
      {
        id: "sitewide-header",
        label: "Header & Navigation",
        icon: "menu",
        page: "layout/header/header.html",
        previewUrl: "/frontend/layout/header/header.html",
        sections: [
          { id: "navbar", label: "Navigation Bar", file: "layout/header/header.html" }
        ]
      },
      {
        id: "sitewide-footer",
        label: "Footer & Contact",
        icon: "vertical_align_bottom",
        page: "layout/footer/footer.html",
        previewUrl: "/frontend/layout/footer/footer.html",
        sections: [
          { id: "footer", label: "Footer Content", file: "layout/footer/footer.html" }
        ]
      },
      {
        id: "sitewide-donate-header",
        label: "Header Donate Button",
        icon: "volunteer_activism",
        page: "pages/donationHeader/donation.html",
        previewUrl: "/frontend/pages/donationHeader/donation.html",
        sections: [
          { id: "modal", label: "Donate Modal", file: "pages/donationHeader/donation.html" }
        ]
      }
    ]
  }
];

// Helper: Flatten all navigable pages for quick ID lookups
export function findPageInTree(pageId, nodes = pagesRegistry) {
  for (const node of nodes) {
    if (node.id === pageId) return node;
    if (node.isGroup && node.children) {
      const found = findPageInTree(pageId, node.children);
      if (found) return found;
    }
    if (node.subpages) {
      const found = findPageInTree(pageId, node.subpages);
      if (found) return found;
    }
  }
  return null;
}

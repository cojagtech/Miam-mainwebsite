// admin-panel/backend/src/registry/pages.registry.js
// Source of truth for the admin sidebar tree and page -> section -> file mappings.
// Only files listed in this registry can be edited (allow-list).

export const pagesRegistry = [
  {
    "id": "home",
    "label": "Home Page",
    "icon": "home",
    "page": "pages/index/index.html",
    "previewUrl": "/frontend/pages/index/index.html",
    "category": "Main Pages",
    "sections": [
      {
        "id": "hero",
        "label": "Hero Banner",
        "file": "component/index/hero/hero.html"
      },
      {
        "id": "about-miam",
        "label": "About Mïam",
        "file": "component/index/aboutMiam/aboutmiam.html"
      },
      {
        "id": "core-belief",
        "label": "Core Belief",
        "file": "component/index/coreBelief/corebelief.html"
      },
      {
        "id": "the-miam-way",
        "label": "The Mïam Way",
        "file": "component/index/theMaimWay/miamway.html"
      },
      {
        "id": "focus-area",
        "label": "Focus Areas",
        "file": "component/index/focusArea/focusarea.html"
      },
      {
        "id": "impact",
        "label": "Impact Summary",
        "file": "component/index/impact/impact.html"
      },
      {
        "id": "stories-of-change",
        "label": "Stories of Change",
        "file": "component/index/storiesOfChange/storiesOfChange.html"
      },
      {
        "id": "csr-partnership",
        "label": "CSR Partnerships",
        "file": "component/index/csrPartnership/csrPartnership.html"
      },
      {
        "id": "latest-updates",
        "label": "Latest Updates",
        "file": "component/index/latestUpdates/latestUpdates.html"
      },
      {
        "id": "cta",
        "label": "Make a Difference CTA",
        "file": "component/index/makeDifferenceToday/makeDifferenceToday.html"
      }
    ]
  },
  {
    "id": "about-us",
    "label": "About Us Page",
    "icon": "info",
    "page": "pages/aboutUs/aboutUs.html",
    "previewUrl": "/frontend/pages/aboutUs/aboutUs.html",
    "category": "Main Pages",
    "sections": [
      {
        "id": "vmpp",
        "label": "VMPP",
        "file": "component/aboutUs/VMPP/VMPP.html"
      },
      {
        "id": "about-miam",
        "label": "About Miam",
        "file": "component/aboutUs/aboutMiam/aboutMiam.html"
      },
      {
        "id": "miam-dna",
        "label": "Miam Dna",
        "file": "component/aboutUs/miamDna/miamDna.html"
      },
      {
        "id": "brand-dna",
        "label": "Brand Dna",
        "file": "component/aboutUs/brandDna/brandDna.html"
      },
      {
        "id": "where-we-work",
        "label": "Where We Work",
        "file": "component/aboutUs/whereWeWork/whereWeWork.html"
      },
      {
        "id": "our-team",
        "label": "Our Team",
        "file": "component/aboutUs/ourTeam/ourTeam.html"
      },
      {
        "id": "brand-promise",
        "label": "Brand Promise",
        "file": "component/aboutUs/brandPromise/brandPromise.html"
      },
      {
        "id": "leadership",
        "label": "Leadership",
        "file": "component/aboutUs/leadership/leadership.html"
      },
      {
        "id": "award",
        "label": "Award",
        "file": "component/aboutUs/aboutAward/aboutAward.html"
      },
      {
        "id": "make-difference-today",
        "label": "Make Difference Today",
        "file": "component/aboutUs/makeDifferenceToday/makeDifferenceToday.html"
      },
      {
        "id": "hero",
        "label": "Hero",
        "file": "component/aboutUs/aboutUsHero/aboutUsHero.html"
      },
      {
        "id": "our-purpose",
        "label": "Our Purpose",
        "file": "component/aboutUs/ourPurpose/ourPurpose.html"
      },
      {
        "id": "accountability-first",
        "label": "Accountability First",
        "file": "component/aboutUs/accountabilityFirst/accountabilityFirst.html"
      },
      {
        "id": "our-story",
        "label": "Our Story",
        "file": "component/aboutUs/ourStory/ourStory.html"
      },
      {
        "id": "achievement",
        "label": "Achievement",
        "file": "component/aboutUs/achievement/achievement.html"
      },
      {
        "id": "how-we-work",
        "label": "How We Work",
        "file": "component/aboutUs/howWeWork/howWeWork.html"
      },
      {
        "id": "collaboration-impact",
        "label": "Collaboration Impact",
        "file": "component/aboutUs/collaborationImpact/collaborationImpact.html"
      },
      {
        "id": "join-moment",
        "label": "Join Moment",
        "file": "component/aboutUs/joinMoment/joinMoment.html"
      }
    ]
  },
  {
    "id": "group-programs",
    "label": "Programs",
    "icon": "category",
    "isGroup": true,
    "children": [
      {
        "id": "program-environment",
        "label": "Environment",
        "icon": "park",
        "hasPopup": true,
        "page": "pages/program/environment/environment.html",
        "previewUrl": "/frontend/pages/program/environment/environment.html",
        "popupTitle": "Environment Programs",
        "popupSubtitle": "Plantation, wildlife and ecological conservation",
        "sections": [
          {
            "id": "hero",
            "label": "Hero Banner",
            "file": "component/program/environment/environmentHero/environmentHero.html"
          },
          {
            "id": "challenges",
            "label": "Key Challenges",
            "file": "component/program/environment/environmentChallenges/environmentChallenges.html"
          },
          {
            "id": "approach",
            "label": "Our Approach",
            "file": "component/program/environment/environmentApproach/environmentApproach.html"
          },
          {
            "id": "initiatives",
            "label": "Initiatives",
            "file": "component/program/environment/environmentInitiatives/environmentInitiatives.html"
          },
          {
            "id": "impact",
            "label": "Impact",
            "file": "component/program/environment/environmentImpact/environmentImpact.html"
          },
          {
            "id": "cta",
            "label": "CTA",
            "file": "common/makeDifferenceToday/makeDifferenceToday.html"
          }
        ],
        "subpages": [
          {
            "id": "env-har-angan",
            "label": "Har Angan Ek Fal ka Ped",
            "icon": "yard",
            "page": "pages/program/environment/harAnganFalKaPed/harAnganFalKaPed.html",
            "previewUrl": "/frontend/pages/program/environment/harAnganFalKaPed/harAnganFalKaPed.html",
            "sections": [
              {
                "id": "hero",
                "label": "Hero",
                "file": "component/program/harAnganFalKaPed/harAnganFalKaPedHero/harAnganFalKaPedHero.html"
              },
              {
                "id": "problem",
                "label": "Problem",
                "file": "component/program/harAnganFalKaPed/harAnganFalKaPedProblem/harAnganFalKaPedProblem.html"
              },
              {
                "id": "approach",
                "label": "Approach",
                "file": "component/program/harAnganFalKaPed/harAnganFalKaPedApproach/harAnganFalKaPedApproach.html"
              },
              {
                "id": "initiatives",
                "label": "Initiatives",
                "file": "component/program/harAnganFalKaPed/harAnganFalKaPedInitiative/harAnganFalKaPedInitiative.html"
              },
              {
                "id": "impact",
                "label": "Impact",
                "file": "component/program/harAnganFalKaPed/harAnganFalKaPedImpact/harAnganFalKaPedImpact.html"
              }
            ]
          },
          {
            "id": "env-green-gadchiroli",
            "label": "Mission Green Gadchiroli",
            "icon": "forest",
            "page": "pages/program/environment/greenGadchiroli/greenGadchiroli.html",
            "previewUrl": "/frontend/pages/program/environment/greenGadchiroli/greenGadchiroli.html",
            "sections": [
              {
                "id": "hero",
                "label": "Hero",
                "file": "component/program/greenGadchiroli/greenGadchiroliHero/greenGadchiroliHero.html"
              },
              {
                "id": "problem",
                "label": "Problem",
                "file": "component/program/greenGadchiroli/problem/problem.html"
              },
              {
                "id": "approach",
                "label": "Approach",
                "file": "component/program/greenGadchiroli/ourApproach/ourApproach.html"
              },
              {
                "id": "initiatives",
                "label": "Initiatives",
                "file": "component/program/greenGadchiroli/greenGadchiroliInitiative/greenGadchiroliInitiative.html"
              },
              {
                "id": "impact",
                "label": "Impact",
                "file": "component/program/greenGadchiroli/ourImpact/ourImpact.html"
              }
            ]
          },
          {
            "id": "env-human-animal",
            "label": "Human Animal Coexistence",
            "icon": "pets",
            "page": "pages/program/environment/HumanAnimal/humananimal.html",
            "previewUrl": "/frontend/pages/program/environment/HumanAnimal/humananimal.html",
            "sections": [
              {
                "id": "hero",
                "label": "Hero",
                "file": "component/program/humananimal/humananimalhero/humananimalhero.html"
              },
              {
                "id": "problem",
                "label": "Problem",
                "file": "component/program/humananimal/humananimalProblem/humananimalProblem.html"
              },
              {
                "id": "initiatives",
                "label": "Initiatives",
                "file": "component/program/humananimal/humananimalInitiatives/humananimalInitiatives.html"
              },
              {
                "id": "impact",
                "label": "Impact",
                "file": "component/program/humananimal/humananimalimpact/humananimalimpact.html"
              },
              {
                "id": "join",
                "label": "Join Mission",
                "file": "component/program/humananimal/humananimalJoinmission/humananimaljoinmission.html"
              }
            ]
          }
        ]
      },
      {
        "id": "program-women",
        "label": "Woman Empowerment and Livelihoods",
        "icon": "diversity_3",
        "hasPopup": true,
        "page": "pages/program/womenEmpowermentAndLivelihood/womenEmpowermentAndLivelihood.html",
        "previewUrl": "/frontend/pages/program/womenEmpowermentAndLivelihood/womenEmpowermentAndLivelihood.html",
        "popupTitle": "Women Empowerment & Livelihoods",
        "popupSubtitle": "Empowerment, self-reliance & micro-enterprises",
        "sections": [
          {
            "id": "hero",
            "label": "Hero",
            "file": "component/program/womenEmpowermentLivelihood/womenEmpowermentLivelihoodHero/womenEmpowermentLivelihoodHero.html"
          },
          {
            "id": "the-challenge",
            "label": "The Challenge",
            "file": "component/program/womenEmpowermentLivelihood/theChallenge/theChallenge.html"
          },
          {
            "id": "our-vision",
            "label": "Our Vision",
            "file": "component/program/womenEmpowermentLivelihood/womenEmpowermentOurVision/womenEmpowermentOurVision.html"
          },
          {
            "id": "programmes",
            "label": "Programmes",
            "file": "component/program/womenEmpowermentLivelihood/ourProgramme/ourProgramme.html"
          },
          {
            "id": "impact",
            "label": "Our Impact",
            "file": "component/program/womenEmpowermentLivelihood/womenEmpowermentOurImpact/womenEmpowermentOurImpact.html"
          }
        ],
        "subpages": [
          {
            "id": "women-skill-dev",
            "label": "Skill Development",
            "icon": "handyman",
            "page": "pages/program/womenEmpowermentAndLivelihood/skillDevelopmentLivelihood/skillDevelopmentLivelihood.html",
            "previewUrl": "/frontend/pages/program/womenEmpowermentAndLivelihood/skillDevelopmentLivelihood/skillDevelopmentLivelihood.html",
            "sections": [
              {
                "id": "hero",
                "label": "Hero",
                "file": "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodHero/skillDevelopmentLivelihoodHero.html"
              },
              {
                "id": "programme",
                "label": "Programme",
                "file": "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodProgramme/skillDevelopmentLivelihoodProgramme.html"
              },
              {
                "id": "story",
                "label": "Stories of Change",
                "file": "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodStoryOfChange/skillDevelopmentLivelihoodStoryOfChange.html"
              },
              {
                "id": "cta",
                "label": "Call to Action",
                "file": "component/program/skillDevelopmentLivelihood/skillDevelopmentLivelihoodCallToAction/skillDevelopmentLivelihoodCallToAction.html"
              }
            ]
          }
        ]
      },
      {
        "id": "program-education",
        "label": "Child Education and Youth Development",
        "icon": "school",
        "hasPopup": true,
        "page": "pages/program/educationYouthDevelopment/educationYouthDevelopment.html",
        "previewUrl": "/frontend/pages/program/educationYouthDevelopment/educationYouthDevelopment.html",
        "popupTitle": "Child Education & Youth Development",
        "popupSubtitle": "Academy coaching, digital libraries & rural schools",
        "sections": [
          {
            "id": "hero",
            "label": "Hero",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentHero/educationYouthDevelopmentHero.html"
          },
          {
            "id": "why-we-started",
            "label": "Why We Started",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentWhyWeStarted/educationYouthDevelopmentWhyWeStarted.html"
          },
          {
            "id": "vision",
            "label": "Vision",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentVision/educationYouthDevelopmentVision.html"
          },
          {
            "id": "mission",
            "label": "Mission",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentMission/educationYouthDevelopmentMission.html"
          },
          {
            "id": "education-vision-mission",
            "label": "Education Vision Mission",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentMission&Vision/educationYouthDevelopmentMission.html"
          },
          {
            "id": "focus-area",
            "label": "Focus Area",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentFocusArea/educationYouthDevelopmentFocusArea.html"
          },
          {
            "id": "initiative",
            "label": "Initiative",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentInitiative/educationYouthDevelopmentInitiative.html"
          },
          {
            "id": "cta",
            "label": "Cta",
            "file": "component/program/educationYouthDevelopment/educationYouthDevelopmentCTA/educationYouthDevelopmentCTA.html"
          },
          {
            "id": "cta1",
            "label": "Cta1",
            "file": "common/makeDifferenceToday/makeDifferenceToday.html"
          }
        ],
        "subpages": [
          {
            "id": "edu-zilla-parishad",
            "label": "Zilla Parishad",
            "icon": "account_balance",
            "hasPopup": true,
            "page": "pages/program/educationYouthDevelopment/zillaParishad/zilaparishad.html",
            "previewUrl": "/frontend/pages/program/educationYouthDevelopment/zillaParishad/zilaparishad.html",
            "popupTitle": "Zilla Parishad Programs",
            "popupSubtitle": "Sunday Funday & Promise to Childhood",
            "sections": [
              {
                "id": "hero",
                "label": "Hero",
                "file": "component/program/ZilaParishad/zilahero/zilahero.html"
              },
              {
                "id": "goals",
                "label": "Our Goals",
                "file": "component/program/ZilaParishad/zillaOurGoals/zillaOurGoals.html"
              },
              {
                "id": "programme",
                "label": "Programme",
                "file": "component/program/ZilaParishad/zilaprogramme/zilaprogramme.html"
              },
              {
                "id": "initiatives",
                "label": "Initiatives",
                "file": "component/program/ZilaParishad/zilainitiatives/zilainitiatives.html"
              },
              {
                "id": "cta",
                "label": "CTA",
                "file": "component/program/ZilaParishad/zilacta/zilacta.html"
              }
            ],
            "subpages": [
              {
                "id": "edu-zp-sunday-funday",
                "label": "Sunday Funday",
                "icon": "sentiment_very_satisfied",
                "page": "pages/program/educationYouthDevelopment/zillaParishad/sundayFunday/sundayFunday.html",
                "previewUrl": "/frontend/pages/program/educationYouthDevelopment/zillaParishad/sundayFunday/sundayFunday.html",
                "sections": [
                  {
                    "id": "hero",
                    "label": "Hero",
                    "file": "component/program/sundayFunday/sundayFundayHero/sundayFundayHero.html"
                  },
                  {
                    "id": "approach",
                    "label": "Approach",
                    "file": "component/program/sundayFunday/sundayFundayApproach/sundayFundayApproach.html"
                  },
                  {
                    "id": "impact",
                    "label": "Impact",
                    "file": "component/program/sundayFunday/sundayFundayImpact/sundayFundayImpact.html"
                  },
                  {
                    "id": "cta",
                    "label": "CTA",
                    "file": "component/program/sundayFunday/sundayFundayCallToAction/sundayFundayCallToAction.html"
                  }
                ]
              },
              {
                "id": "edu-zp-promise-childhood",
                "label": "Promise to Childhood",
                "icon": "child_care",
                "page": "pages/program/educationYouthDevelopment/zillaParishad/promiseToChildhood/promiseToChildhood.html",
                "previewUrl": "/frontend/pages/program/educationYouthDevelopment/zillaParishad/promiseToChildhood/promiseToChildhood.html",
                "sections": [
                  {
                    "id": "hero",
                    "label": "Hero",
                    "file": "component/program/promiseToChildhood/childHoodHero/childHoodHero.html"
                  },
                  {
                    "id": "promise",
                    "label": "Promise",
                    "file": "component/program/promiseToChildhood/childHoodPromise/childHoodPromise.html"
                  },
                  {
                    "id": "education-model",
                    "label": "Education Model",
                    "file": "component/program/promiseToChildhood/childHoodEducationModel/childHoodEducationModel.html"
                  },
                  {
                    "id": "vision",
                    "label": "Vision",
                    "file": "component/program/promiseToChildhood/childHoodVision/childHoodVision.html"
                  }
                ]
              }
            ]
          },
          {
            "id": "edu-career-academy",
            "label": "Career Academy",
            "icon": "auto_stories",
            "hasPopup": true,
            "page": "pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
            "previewUrl": "/frontend/pages/program/educationYouthDevelopment/careerAcademy/careerAcademy.html",
            "popupTitle": "Career Academy Programs",
            "popupSubtitle": "Coaching centers & modern libraries",
            "sections": [
              {
                "id": "hero",
                "label": "Hero Banner",
                "file": "component/program/careerAcademy/careerAcademyHero/careerAcademyHero.html"
              },
              {
                "id": "why-we-started",
                "label": "Why We Started",
                "file": "component/program/careerAcademy/careerAcademyWhyWeStarted/careerAcademyWhyWeStarted.html"
              },
              {
                "id": "challenge",
                "label": "Challenge",
                "file": "component/program/careerAcademy/careerAcademyChallenge/careerAcademyChallenge.html"
              },
              {
                "id": "solution",
                "label": "Our Solution",
                "file": "component/program/careerAcademy/careerAcademyOurSolution/careerAcademyOurSolution.html"
              },
              {
                "id": "initiatives",
                "label": "Our Initiatives",
                "file": "component/program/careerAcademy/careerAcademyOurInitiatives/careerAcademyOurInitiatives.html"
              },
              {
                "id": "impact",
                "label": "Our Impact",
                "file": "component/program/careerAcademy/careerAcademyOurImpact/careerAcademyOurImpact.html"
              },
              {
                "id": "belief",
                "label": "Our Belief",
                "file": "component/program/careerAcademy/careerAcademyOurBelief/careerAcademyOurBelief.html"
              },
              {
                "id": "cta",
                "label": "Call to Action",
                "file": "component/program/careerAcademy/careerAcademyCallToAction/careerAcademyCallToAction.html"
              }
            ],
            "subpages": [
              {
                "id": "edu-ca-miam-academy",
                "label": "MIAM Academy",
                "icon": "military_tech",
                "page": "pages/program/educationYouthDevelopment/careerAcademy/miamAcademy/miamAcademy.html",
                "previewUrl": "/frontend/pages/program/educationYouthDevelopment/careerAcademy/miamAcademy/miamAcademy.html",
                "sections": [
                  {
                    "id": "hero",
                    "label": "Hero",
                    "file": "component/program/miamAcademy/miamAcademyHero/miamAcademyHero.html"
                  },
                  {
                    "id": "vision",
                    "label": "Vision",
                    "file": "component/program/miamAcademy/miamAcademyVision/miamAcademyVision.html"
                  },
                  {
                    "id": "success-stories",
                    "label": "Success Stories",
                    "file": "component/program/miamAcademy/miamAcademySuccessStories/miamAcademySuccessStories.html"
                  },
                  {
                    "id": "waghera",
                    "label": "Waghera Center",
                    "file": "component/program/miamAcademy/miamAcademyWaghera/miamAcademyWaghera.html"
                  },
                  {
                    "id": "chintalpet",
                    "label": "Chintalpet Center",
                    "file": "component/program/miamAcademy/miamAcademyChintalpet/miamAcademyChintalpet.html"
                  }
                ]
              },
              {
                "id": "edu-ca-library",
                "label": "Library",
                "icon": "local_library",
                "page": "pages/program/educationYouthDevelopment/careerAcademy/library/library.html",
                "previewUrl": "/frontend/pages/program/educationYouthDevelopment/careerAcademy/library/library.html",
                "sections": [
                  {
                    "id": "hero",
                    "label": "Hero",
                    "file": "component/program/library/libraryhero/libraryhero.html"
                  },
                  {
                    "id": "solution",
                    "label": "Our Solution",
                    "file": "component/program/library/libraryoursolution/libraryoursolution.html"
                  },
                  {
                    "id": "empowering",
                    "label": "Empowering Youth",
                    "file": "component/program/library/libraryempowering/libraryempowering.html"
                  },
                  {
                    "id": "location",
                    "label": "Location",
                    "file": "component/program/library/libraryourlocation/libraryourlocation.html"
                  }
                ]
              }
            ]
          },
          {
            "id": "edu-sponsorship",
            "label": "Sponsorship",
            "icon": "volunteer_activism",
            "page": "pages/program/educationYouthDevelopment/sponsorship/sponsorship.html",
            "previewUrl": "/frontend/pages/program/educationYouthDevelopment/sponsorship/sponsorship.html",
            "sections": [
              {
                "id": "hero",
                "label": "Hero",
                "file": "component/program/sponsorship/sponsorshipHero/sponsorshipHero.html"
              },
              {
                "id": "challenge",
                "label": "Challenge",
                "file": "component/program/sponsorship/sponsorshipChallenge/sponsorshipChallenge.html"
              },
              {
                "id": "solution",
                "label": "Solution",
                "file": "component/program/sponsorship/sponsorshipSolution/sponsorshipSolution.html"
              },
              {
                "id": "impact",
                "label": "Impact",
                "file": "component/program/sponsorship/sponsorshipImpact/sponsorshipImpact.html"
              },
              {
                "id": "cta",
                "label": "CTA",
                "file": "component/program/sponsorship/sponsorshipCTA/sponsorshipCTA.html"
              }
            ]
          }
        ]
      },
      {
        "id": "program-community",
        "label": "Community",
        "icon": "celebration",
        "page": "pages/program/community/community.html",
        "previewUrl": "/frontend/pages/program/community/community.html",
        "sections": [
          {
            "id": "community-hero",
            "label": "Community Hero",
            "file": "component/program/community/communityHero/communityHero.html"
          },
          {
            "id": "community-why-we-started",
            "label": "Community Why We Started",
            "file": "component/program/community/communityWhyWeStarted/communityWhyWeStarted.html"
          },
          {
            "id": "community-our-vision",
            "label": "Community Our Vision",
            "file": "component/program/community/communityOurVision/communityOurVision.html"
          },
          {
            "id": "community-our-mission",
            "label": "Community Our Mission",
            "file": "component/program/community/communityOurMission/communityOurMission.html"
          },
          {
            "id": "community-our-focus-areas",
            "label": "Community Our Focus Areas",
            "file": "component/program/community/communityOurFocusAreas/communityOurFocusAreas.html"
          },
          {
            "id": "community-festival",
            "label": "Community Festival",
            "file": "component/program/community/communityFestival/communityFestival.html"
          },
          {
            "id": "community-festival",
            "label": "Community Festival",
            "file": "component/program/community/communityFestival/communityFestival.html"
          },
          {
            "id": "community-call-to-action",
            "label": "Community Call To Action",
            "file": "component/program/community/communityCallToAction/communityCallToAction.html"
          }
        ]
      },
      {
        "id": "program-animal-welfare",
        "label": "Animal Welfare",
        "icon": "pets",
        "page": "pages/program/animalWelfare/animalWelfare.html",
        "previewUrl": "/frontend/pages/program/animalWelfare/animalWelfare.html",
        "sections": [
          {
            "id": "our-impact",
            "label": "Our Impact",
            "file": "component/program/animalWelfare/animalWelfareHero/animalWelfareHero.html"
          },
          {
            "id": "animalwelfare-our-focus-area",
            "label": "Animalwelfare Our Focus Area",
            "file": "component/program/animalWelfare/animalWelfareOurFocusArea/animalWelfareOurFocusArea.html"
          },
          {
            "id": "animalwelfare-hero",
            "label": "Animalwelfare Hero",
            "file": "component/program/animalWelfare/animalWelfareHero/animalWelfareHero.html"
          },
          {
            "id": "animalwelfare-why-we-started",
            "label": "Animalwelfare Why We Started",
            "file": "component/program/animalWelfare/animalWelfareWhyWeStarted/animalWelfareWhyWeStarted.html"
          },
          {
            "id": "animalwelfare-our-vision",
            "label": "Animalwelfare Our Vision",
            "file": "component/program/animalWelfare/animalWelfareOurVision/animalWelfareOurVision.html"
          },
          {
            "id": "animalwelfare-our-mission",
            "label": "Animalwelfare Our Mission",
            "file": "component/program/animalWelfare/animalWelfareOurMission/animalWelfareOurMission.html"
          },
          {
            "id": "animalwelfare-call-to-action",
            "label": "Animalwelfare Call To Action",
            "file": "component/program/animalWelfare/animalWelfareCallToAction/animalWelfareCallToAction.html"
          }
        ]
      },
      {
        "id": "program-awareness",
        "label": "Awareness",
        "icon": "health_and_safety",
        "page": "pages/program/awareness/awareness.html",
        "previewUrl": "/frontend/pages/program/awareness/awareness.html",
        "sections": [
          {
            "id": "awareness-hero",
            "label": "Awareness Hero",
            "file": "component/program/awareness/awarenessHero/awarenessHero.html"
          },
          {
            "id": "awareness-why-we-started",
            "label": "Awareness Why We Started",
            "file": "component/program/awareness/awarenessWhyWeStarted/awarenessWhyWeStarted.html"
          },
          {
            "id": "awareness-our-vision",
            "label": "Awareness Our Vision",
            "file": "component/program/awareness/awarenessOurVision/awarenessOurVision.html"
          },
          {
            "id": "awareness-our-mission",
            "label": "Awareness Our Mission",
            "file": "component/program/awareness/awarenessOurMission/awarenessOurMission.html"
          },
          {
            "id": "awareness-our-focus-areas",
            "label": "Awareness Our Focus Areas",
            "file": "component/program/awareness/awarenessOurFocusAreas/awarenessOurFocusAreas.html"
          },
          {
            "id": "awareness-call-to-action",
            "label": "Awareness Call To Action",
            "file": "component/program/awareness/awarenessCallToAction/awarenessCallToAction.html"
          }
        ]
      },
      {
        "id": "program-donate-us",
        "label": "Donate Us",
        "icon": "volunteer_activism",
        "page": "pages/donation/donation.html",
        "previewUrl": "/frontend/pages/donation/donation.html",
        "sections": [
          {
            "id": "donation-hero",
            "label": "Donation Hero",
            "file": "component/donationDynamic/donationHero/donationHero.html"
          },
          {
            "id": "donation-why-donate",
            "label": "Donation Why Donate",
            "file": "component/donationDynamic/donationWhyDonate/donationWhyDonate.html"
          },
          {
            "id": "donation-choose",
            "label": "Donation Choose",
            "file": "component/donationDynamic/donationChoose/donationChoose.html"
          },
          {
            "id": "donation-need-form",
            "label": "Donation Need Form",
            "file": "component/donationDynamic/needDonateForm/needDonateForm.html"
          },
          {
            "id": "donation-birthday-form",
            "label": "Donation Birthday Form",
            "file": "component/donationDynamic/birthdayDonateForm/birthdayDonateForm.html"
          },
          {
            "id": "donation-cause-select",
            "label": "Donation Cause Select",
            "file": "component/donationDynamic/donationCauseSelect/donationCauseSelect.html"
          },
          {
            "id": "donation-cause-form-environment",
            "label": "Donation Cause Form Environment",
            "file": "component/donationDynamic/donationCauseDonationForm/environmentCauseDonationForm.html"
          },
          {
            "id": "donation-cause-form-education",
            "label": "Donation Cause Form Education",
            "file": "component/donationDynamic/donationCauseDonationForm/educationCauseDonationForm.html"
          },
          {
            "id": "donation-cause-form-women",
            "label": "Donation Cause Form Women",
            "file": "component/donationDynamic/donationCauseDonationForm/womenCauseDonationForm.html"
          },
          {
            "id": "donation-cause-form-animal",
            "label": "Donation Cause Form Animal",
            "file": "component/donationDynamic/donationCauseDonationForm/animalCauseDonationForm.html"
          },
          {
            "id": "donation-cause-form-community",
            "label": "Donation Cause Form Community",
            "file": "component/donationDynamic/donationCauseDonationForm/communityCauseDonationForm.html"
          },
          {
            "id": "donation-faq",
            "label": "Donation FAQ",
            "file": "component/donationDynamic/donationFAQ/donationFAQ.html"
          },
          {
            "id": "donation-cta",
            "label": "Donation CTA",
            "file": "component/donationDynamic/donationCTA/donationCTA.html"
          },
          {
            "id": "donation-secure-payment",
            "label": "Donation Secure Payment",
            "file": "component/donationDynamic/securePayment/securePayment.html"
          }
        ]
      }
    ]
  },
  {
    "id": "impact",
    "label": "Impact",
    "icon": "trending_up",
    "page": "pages/impact/impact.html",
    "previewUrl": "/frontend/pages/impact/impact.html",
    "sections": [
      {
        "id": "impact-hero",
        "label": "Impact Hero",
        "file": "component/impact/impactHero/impactHero.html"
      },
      {
        "id": "impact-impactin-numbers",
        "label": "Impact Impactin Numbers",
        "file": "component/impact/impactImpactinNumbers/impactImpactinNumbers.html"
      },
      {
        "id": "impact-our-belief",
        "label": "Impact Our Belief",
        "file": "component/impact/impactOurBelief/impactOurBelief.html"
      },
      {
        "id": "impact-our-impact",
        "label": "Impact Our Impact",
        "file": "component/impact/impactOurImpact/impactOurImpact.html"
      }
    ]
  },
  {
    "id": "group-get-involved",
    "label": "Get Involved",
    "icon": "handshake",
    "isGroup": true,
    "children": [
      {
        "id": "get-involved-fundraising",
        "label": "Fundraising",
        "icon": "favorite",
        "hasPopup": true,
        "page": "pages/fundraising/fundraising.html",
        "previewUrl": "/frontend/pages/fundraising/fundraising.html",
        "popupTitle": "Fundraising & Campaigns",
        "popupSubtitle": "Active fundraising drives and community campaigns",
        "sections": [
          {
            "id": "hero",
            "label": "Hero Banner",
            "file": "component/Fundraising/fundraisingHero/fundraisingHero.html"
          },
          {
            "id": "campaigns",
            "label": "Campaigns List",
            "file": "component/Fundraising/fundraisingCampaigns/fundraisingCampaigns.html"
          }
        ],
        "subpages": [
          {
            "id": "campaign-1-gaushala",
            "label": "Campaign 1 – Aheri Gaushala",
            "icon": "pets",
            "page": "pages/campaign1/gaushala.html",
            "previewUrl": "/frontend/pages/campaign1/gaushala.html",
            "sections": [
              {
                "id": "gaushalahero",
                "label": "Gaushalahero",
                "file": "component/Gaushala/gaushalahero/gaushalahero.html"
              },
              {
                "id": "gaushalawhy",
                "label": "Gaushalawhy",
                "file": "component/Gaushala/gaushalawhy/gaushalawhy.html"
              },
              {
                "id": "gaushalavision",
                "label": "Gaushalavision",
                "file": "component/Gaushala/gaushalavision/gaushalavision.html"
              },
              {
                "id": "gaushalaprogress",
                "label": "Gaushalaprogress",
                "file": "component/Gaushala/gaushalaprogress/gaushalaprogress.html"
              },
              {
                "id": "gaushalacontribution",
                "label": "Gaushalacontribution",
                "file": "component/Gaushala/gaushalacontribution/gaushalacontribution.html"
              },
              {
                "id": "gaushalaotherways",
                "label": "Gaushalaotherways",
                "file": "component/Gaushala/gaushalaotherways/gaushalaotherways.html"
              },
              {
                "id": "gaushalatimeline",
                "label": "Gaushalatimeline",
                "file": "component/Gaushala/gaushalatimeline/gaushalatimeline.html"
              },
              {
                "id": "gaushalaimpact",
                "label": "Gaushalaimpact",
                "file": "component/Gaushala/gaushalaimpact/gaushalaimpact.html"
              },
              {
                "id": "gaushalaupdates",
                "label": "Gaushalaupdates",
                "file": "component/Gaushala/gaushalaupdates/gaushalaupdates.html"
              },
              {
                "id": "gaushalagallery",
                "label": "Gaushalagallery",
                "file": "component/Gaushala/gaushalagallery/gaushalagallery.html"
              },
              {
                "id": "gaushalatrust",
                "label": "Gaushalatrust",
                "file": "component/Gaushala/gaushalatrust/gaushalatrust.html"
              },
              {
                "id": "gaushalafaq",
                "label": "Gaushalafaq",
                "file": "component/Gaushala/gaushalafaq/gaushalafaq.html"
              },
              {
                "id": "gaushalacta",
                "label": "Gaushalacta",
                "file": "component/Gaushala/gaushalacta/gaushalacta.html"
              }
            ]
          },
          {
            "id": "campaign-2-women",
            "label": "Campaign 2 – Tribal Women Entrepreneurs",
            "icon": "storefront",
            "page": "pages/campaign2/campaign.html",
            "previewUrl": "/frontend/pages/campaign2/campaign.html",
            "sections": [
              {
                "id": "campaign-hero",
                "label": "Campaign Hero",
                "file": "component/campaign2/campaignHero/campaignHero.html"
              },
              {
                "id": "campaign-vision",
                "label": "Campaign Vision",
                "file": "component/campaign2/campaignVision/campaignVision.html"
              },
              {
                "id": "campaign-goal",
                "label": "Campaign Goal",
                "file": "component/campaign2/campaignGoal/campaignGoal.html"
              },
              {
                "id": "campaign-choose",
                "label": "Campaign Choose",
                "file": "component/campaign2/campaignChoose/campaignChoose.html"
              },
              {
                "id": "campaign-funding",
                "label": "Campaign Funding",
                "file": "component/campaign2/campaignFunding/campaignFunding.html"
              },
              {
                "id": "campaign-journey",
                "label": "Campaign Journey",
                "file": "component/campaign2/campaignJourney/campaignJourney.html"
              },
              {
                "id": "campaign-impact",
                "label": "Campaign Impact",
                "file": "component/campaign2/campaignImpact/campaignImpact.html"
              },
              {
                "id": "campaign-update",
                "label": "Campaign Update",
                "file": "component/campaign2/campaignUpdate/campaignUpdate.html"
              },
              {
                "id": "campaign-support",
                "label": "Campaign Support",
                "file": "component/campaign2/campaignSupport/campaignSupport.html"
              },
              {
                "id": "campaign-faq",
                "label": "Campaign Faq",
                "file": "component/campaign2/campaignFaq/campaignFaq.html"
              },
              {
                "id": "campaign-cta",
                "label": "Campaign Cta",
                "file": "component/campaign2/campaignCta/campaignCta.html"
              }
            ]
          }
        ]
      },
      {
        "id": "get-involved-partnerships",
        "label": "Partnerships",
        "icon": "business",
        "page": "pages/partnership/partnership.html",
        "previewUrl": "/frontend/pages/partnership/partnership.html",
        "sections": [
          {
            "id": "partnership-hero",
            "label": "Partnership Hero",
            "file": "component/partnership/partnershiphero/partnershiphero.html"
          },
          {
            "id": "partnership-philosophy",
            "label": "Partnership Philosophy",
            "file": "component/partnership/partnershipphilosophy/partnershipphilosophy.html"
          },
          {
            "id": "partnership-model",
            "label": "Partnership Model",
            "file": "component/partnership/partnershipmodel/partnershipmodel.html"
          },
          {
            "id": "partnership-miam-provide",
            "label": "Partnership Miam Provide",
            "file": "component/partnership/partnershipmiamprovide/partnershipmiamprovide.html"
          },
          {
            "id": "partnership-opportunities",
            "label": "Partnership Opportunities",
            "file": "component/partnership/partnershipopportunities/partnershipopportunities.html"
          },
          {
            "id": "partner-with-miam",
            "label": "Partner With Miam",
            "file": "component/partnership/partnershipwithmiam/partnershipwithmiam.html"
          },
          {
            "id": "partnership-area",
            "label": "Partnership Area",
            "file": "component/partnership/partnershiparea/partnershiparea.html"
          },
          {
            "id": "partnership-process",
            "label": "Partnership Process",
            "file": "component/partnership/partnershipprocess/partnershipprocess.html"
          },
          {
            "id": "partnership-impact",
            "label": "Partnership Impact",
            "file": "component/partnership/partnershipimpact/partnershipimpact.html"
          },
          {
            "id": "become-partner",
            "label": "Become Partner",
            "file": "component/partnership/partnershipbecomeapartner/partnershipbecomeapartner.html"
          }
        ]
      },
      {
        "id": "get-involved-volunteer",
        "label": "Volunteer",
        "icon": "volunteer_activism",
        "disabled": true,
        "note": "Coming Soon"
      },
      {
        "id": "get-involved-entrepreneurship",
        "label": "Support Entrepreneurship",
        "icon": "work",
        "disabled": true,
        "note": "Coming Soon"
      }
    ]
  },
  {
    "id": "group-media",
    "label": "Media",
    "icon": "perm_media",
    "isGroup": true,
    "children": [
      {
        "id": "media-photo-gallery",
        "label": "Photo Gallery",
        "icon": "photo_library",
        "page": "pages/gallery/gallery.html",
        "previewUrl": "/frontend/pages/gallery/gallery.html",
        "sections": [
          {
            "id": "galleryhero",
            "label": "Galleryhero",
            "file": "component/gallery/galleryhero/galleryhero.html"
          },
          {
            "id": "galleryimages",
            "label": "Galleryimages",
            "file": "component/gallery/galleryimage/galleryimage.html"
          }
        ]
      },
      {
        "id": "media-video-gallery",
        "label": "Video Gallery",
        "icon": "video_library",
        "page": "pages/videogallery/videogallery.html",
        "previewUrl": "/frontend/pages/videogallery/videogallery.html",
        "sections": [
          {
            "id": "hero",
            "label": "Hero",
            "file": "component/videogallery/videohero/videohero.html"
          },
          {
            "id": "cards",
            "label": "Video Cards",
            "file": "component/videogallery/videocards/videocards.html"
          }
        ]
      },
      {
        "id": "media-news",
        "label": "News and Updates",
        "icon": "newspaper",
        "page": "pages/news/news&update.html",
        "previewUrl": "/frontend/pages/news/news&update.html",
        "sections": [
          {
            "id": "newscards",
            "label": "Newscards",
            "file": "component/news/news.html"
          }
        ]
      },
      {
        "id": "media-blogs",
        "label": "Blogs",
        "icon": "article",
        "page": "pages/blog/blog.html",
        "previewUrl": "/frontend/pages/blog/blog.html",
        "note": "JSON content",
        "sections": [
          {
            "id": "blog-hero",
            "label": "Blog Hero",
            "file": "component/blog/blogHero/blogHero.html"
          },
          {
            "id": "blog-grid",
            "label": "Blog Grid",
            "file": "component/blog/blogGrid/blogGrid.html"
          },
          {
            "id": "blog-cta",
            "label": "Blog Cta",
            "file": "component/blog/blogCta/blogCta.html"
          }
        ]
      }
    ]
  },
  {
    "id": "group-sitewide",
    "label": "Site-wide Elements",
    "icon": "web",
    "isGroup": true,
    "children": [
      {
        "id": "sitewide-header",
        "label": "Header & Navigation",
        "icon": "menu",
        "page": "layout/header/header.html",
        "previewUrl": "/frontend/layout/header/header.html",
        "sections": [
          {
            "id": "navbar",
            "label": "Navigation Bar",
            "file": "layout/header/header.html"
          }
        ]
      },
      {
        "id": "sitewide-footer",
        "label": "Footer & Contact",
        "icon": "vertical_align_bottom",
        "page": "layout/footer/footer.html",
        "previewUrl": "/frontend/layout/footer/footer.html",
        "sections": [
          {
            "id": "footer",
            "label": "Footer Content",
            "file": "layout/footer/footer.html"
          }
        ]
      },
      {
        "id": "sitewide-donate-header",
        "label": "Header Donate Button",
        "icon": "volunteer_activism",
        "page": "pages/donationHeader/donation.html",
        "previewUrl": "/frontend/pages/donationHeader/donation.html",
        "sections": [
          { "id": "donation-hero", "label": "Hero Banner", "file": "component/donation/donationHero/donationHero.html" },
          { "id": "donation-why-started", "label": "Why We Started", "file": "component/donation/donationWhyWeStarted/donationWhyWeStarted.html" },
          { "id": "donation-vision", "label": "Our Vision", "file": "component/donation/donationOurVision/donationOurVision.html" },
          { "id": "donation-mission", "label": "Our Mission", "file": "component/donation/donationOurMission/donationOurMission.html" },
          { "id": "donation-why-donate", "label": "Why Donate Mïam", "file": "component/donation/donationWhyDonateMiam/donationWhyDonateMiam.html" },
          { "id": "donation-where-it-goes", "label": "Where Your Donation Goes", "file": "component/donation/donationWhereYourDonationGo/donationWhereYourDonationGo.html" },
          { "id": "donation-categories", "label": "Donation Categories", "file": "component/donation/donationCategories/donationCategories.html" },
          { "id": "donation-impact", "label": "How Donation Creates Impact", "file": "component/donation/donationHowDonationCreateImpact/donationHowDonationCreateImpact.html" },
          { "id": "donation-impact-glance", "label": "Impact at a Glance", "file": "component/donation/donationImpactGlance/donationImpactGlance.html" },
          { "id": "donation-become-donor", "label": "Become a Donor CTA", "file": "component/donation/donationBecomeADoner/donationBecomeADoner.html" }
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

// Helper: Find a specific section within a page
export function findSection(pageId, sectionId) {
  const page = findPageInTree(pageId);
  if (!page || !page.sections) return null;
  const section = page.sections.find((s) => s.id === sectionId);
  if (!section) return null;
  return { page, section };
}

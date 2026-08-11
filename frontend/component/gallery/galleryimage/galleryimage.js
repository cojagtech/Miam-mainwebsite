/* =========================================================
   MIAM CHARITABLE TRUST
   TOPIC WISE IMAGE GALLERY
========================================================= */

(function () {

  /*
   =========================================================
   PATH RESOLUTION HELPER
   =========================================================
   Resolves site-root relative image paths (/frontend/assets/...)
   dynamically so they work regardless of domain root, XAMPP subfolders, etc.
  */
  function resolveImagePath(path) {
    let cleanPath = String(path).replace(/\\/g, "/");

    if (!cleanPath.startsWith("/") && !cleanPath.startsWith("http")) {
      if (cleanPath.startsWith("frontend/")) {
        cleanPath = "/" + cleanPath;
      } else {
        cleanPath = "/frontend/assets/image/gallery/" + cleanPath;
      }
    }

    if (typeof window.miamResolvePath === "function") {
      return window.miamResolvePath(cleanPath);
    }

    // Fallback: derive root from window.location.pathname
    const p = window.location.pathname.replace(/\\/g, "/");
    const idx = p.toLowerCase().indexOf("/frontend/");
    if (idx >= 0) {
      const root = p.slice(0, idx);
      return root + (cleanPath.startsWith("/") ? cleanPath : "/" + cleanPath);
    }

    return cleanPath;
  }


  /*
   =========================================================
   GALLERY DATA
   =========================================================
  */

  const galleryData = {

    "Animal Welfare": {

      "Vision": [
        "/frontend/assets/image/gallery/ANIMAL WELFARE/Vision/Untitled design (1).jpg",
        "/frontend/assets/image/animalWelfare/vision.jpg"
      ],

      "Mission": [
        "/frontend/assets/image/gallery/ANIMAL WELFARE/Mission/IMG_0963.jpg",
        "/frontend/assets/image/animalWelfare/mission..jpg"
      ],

      "Our Focus Areas": [
        "/frontend/assets/image/gallery/ANIMAL WELFARE/OUR FOCUS AREAS/Animal Birth Control.jpg",
        "/frontend/assets/image/gallery/ANIMAL WELFARE/OUR FOCUS AREAS/Animal Rescue & Emergency Care.jpg",
        "/frontend/assets/image/gallery/ANIMAL WELFARE/OUR FOCUS AREAS/Animal Shelter.jpg",
        "/frontend/assets/image/gallery/ANIMAL WELFARE/OUR FOCUS AREAS/Rabies Vaccination.jpg",
        "/frontend/assets/image/gallery/ANIMAL WELFARE/OUR FOCUS AREAS/Reflective Belts.jpg",
        "/frontend/assets/image/gallery/ANIMAL WELFARE/OUR FOCUS AREAS/Surgical Care.jpg"
      ]

    },


    "Awareness": {

      "Fire Safety Awareness": [
        "/frontend/assets/image/gallery/Awareness/Fire Safety Awareness/Cam-A1998T01.jpg",
        "/frontend/assets/image/gallery/Awareness/Fire Safety Awareness/Cam-A2003T01.jpg",
        "/frontend/assets/image/gallery/Awareness/Fire Safety Awareness/DSC00272.jpg",
        "/frontend/assets/image/awareness/fireSafetyAwareness/fireSafety.jpg"
      ],

      "Nasha Mukti Awareness": [
        "/frontend/assets/image/gallery/Awareness/Nasha Mukti Awareness/57.png",
        "/frontend/assets/image/gallery/Awareness/Nasha Mukti Awareness/58.png",
        "/frontend/assets/image/gallery/Awareness/Nasha Mukti Awareness/59.png",
        "/frontend/assets/image/gallery/Awareness/Nasha Mukti Awareness/62.png",
        "/frontend/assets/image/awareness/nashaMuktiAwareness/nashaMukti.png"
      ],

      "Snake Rescue and Release": [
        "/frontend/assets/image/gallery/Awareness/Snake Rescue and Release/IMG_4614.jpg",
        "/frontend/assets/image/gallery/Awareness/Snake Rescue and Release/IMG_4682.jpg",
        "/frontend/assets/image/gallery/Awareness/Snake Rescue and Release/Screenshot 2024-12-26 145053.png",
        "/frontend/assets/image/gallery/Awareness/Snake Rescue and Release/WhatsApp Image 2024-11-21 at 4.27.29 PM.jpg"
      ],

      "Summer Environmental": [
        "/frontend/assets/image/gallery/Awareness/Summer Environmental/DSC07044.jpg",
        "/frontend/assets/image/gallery/Awareness/Summer Environmental/DSC07118.jpg",
        "/frontend/assets/image/gallery/Awareness/Summer Environmental/DSC07134.jpg",
        "/frontend/assets/image/gallery/Awareness/Summer Environmental/DSC07136.jpg",
        "/frontend/assets/image/gallery/Awareness/Summer Environmental/DSC07179.jpg",
        "/frontend/assets/image/gallery/Awareness/Summer Environmental/WhatsApp Image 2026-06-03 at 10.05.18 AM.jpg"
      ],

      "Yoga & Wellness": [
        "/frontend/assets/image/gallery/Awareness/Yoga and Wellness/DSC04330 (1).jpg",
        "/frontend/assets/image/gallery/Awareness/Yoga and Wellness/DSC04358 (1).jpg",
        "/frontend/assets/image/gallery/Awareness/Yoga and Wellness/DSC04364 (1).jpg",
        "/frontend/assets/image/gallery/Awareness/Yoga and Wellness/DSC04381 (1).jpg",
        "/frontend/assets/image/awareness/yogaWellness/yogaWellness.jpg"
      ]

    },


    "Build Gaushala": {

      "Build Gaushala": [
        "/frontend/assets/image/gallery/Build Gaushala/_CG_3488.jpg.jpg"
      ]

    },


    "Community Development": {

      "Adivasi Day": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Adivasi Day/GOPR3623.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Adivasi Day/GOPR3659.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Adivasi Day/GOPR3671.jpg",
        "/frontend/assets/image/community/aadivasi.jpeg"
      ],

      "Christmas with Special Kids": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Christmas wtih Speaial Kids/14.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Christmas wtih Speaial Kids/15.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Christmas wtih Speaial Kids/4.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Christmas wtih Speaial Kids/6.jpg"
      ],

      "Diwali": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Diwali/DSC00554.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Diwali/DSC00602.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Diwali/DSC00607.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Diwali/DSC00624.jpg"
      ],

      "Ganpati Festival": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Ganpati Festival/GOPR4139.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Ganpati Festival/GOPR4616.jpg",
        "/frontend/assets/image/community/Ganpati.jpeg"
      ],

      "Holi": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Holi/GOPR0177.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Holi/IMG_7705.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Holi/IMG_7706.jpg"
      ],

      "Navratri": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Navratri/GYP09989.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Navratri/IMG_3316.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Navratri/IMG_3318.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Navratri/IMG_3408.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Festival/Navratri/IMG_3455.jpg"
      ],

      "Inter School Sports": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Inter School Sports/116.png",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Inter School Sports/117.png",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Inter School Sports/IMG_6951.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Inter School Sports/Screenshot 2024-12-16 160143.jpg"
      ],

      "Driving Training": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Mens/Driving Training/GOPR3729.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Mens/Driving Training/GOPR3733.jpg"
      ],

      "Skill Development": [
        "/frontend/assets/image/community/security.jpg",
        "/frontend/assets/image/community/_CG_3080.jpg"
      ],

      "Volleyball Match": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Mens/Vollyball Match/C6033T01.JPG",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Mens/Vollyball Match/C6072T01.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Mens/Vollyball Match/C6080T01.JPG",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Mens/Vollyball Match/IMG_1418.jpg"
      ],

      "Niradhar Women": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Niradhaar Women/GYP07692.jpg",
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Niradhaar Women/GYP07696.jpg",
        "/frontend/assets/image/community/Niradhar Women.jpg"
      ],

      "Youth Health Through Nutrition": [
        "/frontend/assets/image/gallery/COMMUNITY DEVELOPMENT/Youth Health Through Nutrition/WhatsApp Image 2026-03-28 at 6.36.09 PM.jpg",
        "/frontend/assets/image/community/youthhealt.jpg"
      ]

    },


    "Donation": {

      "Bag": [
        "/frontend/assets/image/donation/school bags/bag1.jpg",
        "/frontend/assets/image/donation/school bags/bag2.jpg",
        "/frontend/assets/image/donation/school bags/bag3.jpg"
      ],

      "Blanket": [
        "/frontend/assets/image/donation/blanket/blanket.jpg"
      ],

      "Food Packet": [
        "/frontend/assets/image/donation/food packet/food1.jpeg",
        "/frontend/assets/image/donation/food packet/food2.jpeg"
      ],

      "Fruits Distribution": [
        "/frontend/assets/image/donation/fruit distribuition/fruit1.jpg",
        "/frontend/assets/image/donation/fruit distribuition/fruit2.jpg",
        "/frontend/assets/image/donation/fruit distribuition/fruit3.jpg",
        "/frontend/assets/image/donation/fruit distribuition/fruit4.jpg"
      ],

      "Grocery": [
        "/frontend/assets/image/donation/grocery/grocery.jpg"
      ],

      "Clothes": [
        "/frontend/assets/image/donation/saree/saree.jpg",
        "/frontend/assets/image/donation/shirts/shirts.jpg",
        "/frontend/assets/image/donation/t-shirrt/t-shirt.jpg",
        "/frontend/assets/image/donation/winter jacket/winterjacket.jpg"
      ]

    },


    "Education & Youth": {

      "Promise to Childhood": [
        "/frontend/assets/image/Child education/zilaParishad/promiseToChildhood/promise banner.JPG",
        "/frontend/assets/image/Child education/zilaParishad/promiseToChildhood/impact.JPG",
        "/frontend/assets/image/Child education/zilaParishad/promiseToChildhood/initiative.JPG",
        "/frontend/assets/image/Child education/zilaParishad/promiseToChildhood/Initiatives1.JPG"
      ],

      "Table & Chair": [
        "/frontend/assets/image/education & youth/classroom.jpg",
        "/frontend/assets/image/education & youth/teaching.jpg"
      ],

      "Teacher Support": [
        "/frontend/assets/image/education & youth/Ganesh Wadgaonkar.jpg",
        "/frontend/assets/image/education & youth/Tanaji Bandakoli.jpg",
        "/frontend/assets/image/education & youth/Chandrabhan Narale.jpg"
      ],

      "Sunday Funday": [
        "/frontend/assets/image/sundayFunday/sundayfunday.jpg",
        "/frontend/assets/image/sundayFunday/sundayFunday1.jpeg",
        "/frontend/assets/image/sundayFunday/sundayFunday2.jpeg",
        "/frontend/assets/image/educatingYoungMind/SUNDAY-FUNDAY.jpg"
      ],

      "Library": [
        "/frontend/assets/image/communityLibrary/PARSE VILL NASIK 02.jpeg",
        "/frontend/assets/image/communityLibrary/_CG_3080.jpg",
        "/frontend/assets/image/communityLibrary/_CG_3118.jpg",
        "/frontend/assets/image/communityLibrary/_CG_3135.jpg",
        "/frontend/assets/image/Child education/careerAcademy/library/heroImg.jpg"
      ],

      "MIAM Academy": [
        "/frontend/assets/image/Child education/careerAcademy/miamAcademy/chintalpeth1.jpg",
        "/frontend/assets/image/Child education/careerAcademy/miamAcademy/chintalpeth2.jpg",
        "/frontend/assets/image/Child education/careerAcademy/miamAcademy/waghera1.jpg",
        "/frontend/assets/image/Child education/careerAcademy/miamAcademy/waghera2.jpg",
        "/frontend/assets/image/education & youth/wagheraAcademy.jpg"
      ],

      "Our Initiative": [
        "/frontend/assets/image/education & youth/shoeDistribution.jpg",
        "/frontend/assets/image/education & youth/off_learning.jpg",
        "/frontend/assets/image/education & youth/physical_train.jpg"
      ],

      "Impact Story": [
        "/frontend/assets/image/Child education/careerAcademy/library/successStory/donwadeStudent/Abhishek Shelke.png",
        "/frontend/assets/image/Child education/careerAcademy/library/successStory/donwadeStudent/Bhushan Shelke.png",
        "/frontend/assets/image/Child education/careerAcademy/library/successStory/donwadeStudent/Darshan Shelke.png"
      ]

    },


    "Empower Tribal Women Entrepreneurs": {

      "Empower Tribal Women Entrepreneurs": [
        "/frontend/assets/image/environment/communityEnterepreneurs.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/storiesOfChange/laxmiNaitam.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/storiesOfChange/pravinSadmek.png",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/storiesOfChange/savinaPagade.jpg"
      ]

    },


    "Environment": {

      "Allapalli Old Age Home Plantation": [
        "/frontend/assets/image/environment/oldAgeHomePlantation.jpg"
      ],

      "Bhagwantrao High School Aheri": [
        "/frontend/assets/image/environment/publicPlantation.jpg"
      ],

      "Chintalpeth School": [
        "/frontend/assets/image/environment/schoolPoshanVatikajpg.jpg"
      ],

      "Italcheru School": [
        "/frontend/assets/image/environment/DSC04314.jpg",
        "/frontend/assets/image/environment/DSC04611.jpg"
      ],

      "Kitchen Garden": [
        "/frontend/assets/image/environment/harAnganFalKaPed.jpeg",
        "/frontend/assets/image/environment/heroImg_angan.jpeg"
      ],

      "Wadlapeth School": [
        "/frontend/assets/image/environment/DSC04647.jpg"
      ],

      "Wadlapeth Village Plantation": [
        "/frontend/assets/image/environment/5Lakh.jpg",
        "/frontend/assets/image/environment/5Lakhn.jpg"
      ],

      "Environment Day 2025": [
        "/frontend/assets/image/environment/GOPR2311.jpg",
        "/frontend/assets/image/environment/GOPR2324.jpg",
        "/frontend/assets/image/environment/GOPR2340.jpg"
      ],

      "Environment Day 2026": [
        "/frontend/assets/image/environment/GOPR5169.jpg",
        "/frontend/assets/image/environment/GOPR5180.jpg",
        "/frontend/assets/image/environment/GOPR5181.jpg"
      ],

      "School Eco Club 2025": [
        "/frontend/assets/image/environment/GOPR2354.jpg",
        "/frontend/assets/image/environment/GOPR2366.jpg"
      ],

      "Chudampalli Mandir Forest Plantation": [
        "/frontend/assets/image/environment/initiativeForestFoodChudampalliMandir/cmff1.jpg",
        "/frontend/assets/image/environment/initiativeForestFoodChudampalliMandir/cmff2.jpg",
        "/frontend/assets/image/environment/initiativeForestFoodChudampalliMandir/cmff3.jpg",
        "/frontend/assets/image/environment/initiativeForestFoodChudampalliMandir/cmff4.jpg"
      ],

      "Prashant Dham Chaprala": [
        "/frontend/assets/image/environment/GOPR4975.jpg",
        "/frontend/assets/image/environment/GOPR5052.jpg"
      ],

      "Snake Rescue & Release": [
        "/frontend/assets/image/environment/initiativeSnakeRescueRelease/srr1.jpg",
        "/frontend/assets/image/environment/initiativeSnakeRescueRelease/srr2.jpg",
        "/frontend/assets/image/environment/initiativeSnakeRescueRelease/srr3.jpg",
        "/frontend/assets/image/environment/initiativeSnakeRescueRelease/srr4.jpg"
      ]

    },


    "Women Empowerment": {

      "Cooking Training": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/cookingTraining/ct1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/cookingTraining/ct2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/cookingTraining/ct3.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Cooking.jpg"
      ],

      "Digital Literacy": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/digitalTraining/dt1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/digitalTraining/dt2.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/digital literacy.jpg"
      ],

      "Driving Training": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/drivingTraining/drt1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/drivingTraining/drt2.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Driving Training.jpg"
      ],

      "Financial Banking Training": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/financeWorkshop/fw1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/financeWorkshop/fw2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/financeWorkshop/fw3.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Financial Banking Training.jpg"
      ],

      "House Keeping": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/houseKeeping/hk1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/houseKeeping/hk2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/houseKeeping/hk3.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/House Keeping.png"
      ],

      "Nursery Training": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/nurseryTraining/nt1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/nurseryTraining/nt2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/nurseryTraining/nt3.png",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Nursary training.jpg"
      ],

      "Personal Development": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/personalityDev/pd1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/personalityDev/pd2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/personalityDev/pd3.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Personal Development.jpg"
      ],

      "Sewing Machine": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/sewingTraining/st1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/sewingTraining/st2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/sewingTraining/st3.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/sewingTraining/st4.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Sewing Machine.jpg"
      ],

      "Teacher Training": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/teacherTraining/tt1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/teacherTraining/tt2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/teacherTraining/tt3.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Teacher Teaching.jpg"
      ],

      "Women Employment": [
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/womenEmployment/we1.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/womenEmployment/we2.jpg",
        "/frontend/assets/image/womenEmpowerment/skillDevelopment/womenEmployment/we3.jpg",
        "/frontend/assets/image/womenEmpowerment/ourProgram/Women Employment.jpg"
      ]

    }

  };


  /* =========================================================
     GENERATE GALLERY
  ========================================================= */

  function generateGallery() {

    const container = document.getElementById("topicGallery");

    if (!container) {
      // Retry after DOM element is inserted (async component loading)
      setTimeout(generateGallery, 100);
      return;
    }

    let html = "";

    Object.entries(galleryData).forEach(
      ([topic, subTopics]) => {

        html += `
          <section class="gallery-topic">

            <div class="gallery-topic__header">

              <span class="gallery-topic__eyebrow">
                MIAM GALLERY
              </span>

              <h2 class="gallery-topic__title">
                ${topic}
              </h2>

            </div>
        `;


        Object.entries(subTopics).forEach(
          ([subTopic, images]) => {

            html += `

              <div class="gallery-subtopic">

                <h3 class="gallery-subtopic__title">
                  ${subTopic}
                </h3>

                <div class="gallery-topic__grid">

            `;


            images.forEach(
              (image, index) => {

                const hiddenClass =
                  index >= 3
                    ? "is-hidden"
                    : "";

                html += `

                  <div
                    class="gallery-card ${hiddenClass}"
                    data-index="${index}"
                  >

                    <img
                      src="${resolveImagePath(image)}"
                      alt="${subTopic} image ${index + 1}"
                      loading="lazy"
                    />

                  </div>

                `;

              }
            );


            html += `

                </div>

            `;


            if (images.length > 3) {

              html += `

                <div class="gallery-topic__actions">

                  <button
                    class="gallery-view-more"
                    type="button"
                  >

                    View More

                  </button>

                </div>

              `;

            }


            html += `</div>`;

          }
        );


        html += `</section>`;

      }
    );


    container.innerHTML = html;

    initializeViewMore();

  }


  /* =========================================================
     VIEW MORE
  ========================================================= */

  function initializeViewMore() {

    const buttons =
      document.querySelectorAll(".gallery-view-more");


    buttons.forEach(button => {

      button.addEventListener("click", function () {

        const subTopic =
          button.closest(".gallery-subtopic");

        const isExpanding = !button.classList.contains("view-less");

        if (isExpanding) {
          const hiddenCards =
            subTopic.querySelectorAll(
              ".gallery-card.is-hidden"
            );

          hiddenCards.forEach(card => {
            card.classList.remove("is-hidden");
          });

          button.textContent = "View Less";
          button.classList.add("view-less");
        } else {
          const allCards =
            subTopic.querySelectorAll(".gallery-card");

          allCards.forEach((card, index) => {
            if (index >= 3) {
              card.classList.add("is-hidden");
            }
          });

          button.textContent = "View More";
          button.classList.remove("view-less");
        }

      });

    });

  }


  /* =========================================================
     START
  ========================================================= */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      generateGallery
    );

  } else {

    generateGallery();

  }

})();
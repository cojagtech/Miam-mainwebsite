/* =========================================================
   MIAM CHARITABLE TRUST
   TOPIC WISE IMAGE GALLERY
========================================================= */

(function () {

  /*
   =========================================================
   IMAGE FOLDER
   =========================================================

   PUT YOUR IMAGES HERE:

   /frontend/assets/image/gallery/

   Example:

   gallery/
   ├── animal-welfare/
   │   ├── vision-1.jpeg
   │   ├── vision-2.jpeg
   │   ├── vision-3.jpeg
   │   ├── vision-4.jpeg
   │   ├── vision-5.jpeg
   │   └── vision-6.jpeg
   */

  const IMAGE_PATH = "../frontend/assets/image/gallery/";


  /*
   =========================================================
   GALLERY DATA
   =========================================================

   Each sub-topic contains 6 images.

   IMPORTANT:
   Change the image paths below according to
   your actual file names.
  */

  const galleryData = {

    "Animal Welfare": {

      "Vision": [
        "About Us/Vision/Vision.jpg",
        // "animal-welfare/vision-2.jpeg",
        // "animal-welfare/vision-3.jpeg",
        // "animal-welfare/vision-4.jpeg",
        // "animal-welfare/vision-5.jpeg",
        // "animal-welfare/vision-6.jpeg"
      ],

      "Mission": [
        "About Us/Mission/Mission.jpg",
        // "animal-welfare/mission-2.jpeg",
        // "animal-welfare/mission-3.jpeg",
        // "animal-welfare/mission-4.jpeg",
        // "animal-welfare/mission-5.jpeg",
        // "animal-welfare/mission-6.jpeg"
      ],

      "Our Focus Areas": [
        "animal-welfare/focus-1.jpeg",
        "animal-welfare/focus-2.jpeg",
        "animal-welfare/focus-3.jpeg",
        "animal-welfare/focus-4.jpeg",
        "animal-welfare/focus-5.jpeg",
        "animal-welfare/focus-6.jpeg"
      ]

    },


    "Awareness": {

      "Fire Safety Awareness": [
        "/frontend/assets/image/gallery/Awareness/Fire Safety Awareness/Cam-A1998T01.jpg",
        "/frontend/assets/image/gallery/Awareness/Fire Safety Awareness/Cam-A2003T01.jpg",
        "/frontend/assets/image/gallery/Awareness/Fire Safety Awareness/DSC00272.jpg",
        // "awareness/fire-safety-4.jpeg",
        // "awareness/fire-safety-5.jpeg",
        // "awareness/fire-safety-6.jpeg"
      ],

      "Nasha Mukti Awareness": [
        "awareness/nasha-mukti-1.jpeg",
        "awareness/nasha-mukti-2.jpeg",
        "awareness/nasha-mukti-3.jpeg",
        "awareness/nasha-mukti-4.jpeg",
        "awareness/nasha-mukti-5.jpeg",
        "awareness/nasha-mukti-6.jpeg"
      ],

      "Snake Rescue and Release": [
        "awareness/snake-rescue-1.jpeg",
        "awareness/snake-rescue-2.jpeg",
        "awareness/snake-rescue-3.jpeg",
        "awareness/snake-rescue-4.jpeg",
        "awareness/snake-rescue-5.jpeg",
        "awareness/snake-rescue-6.jpeg"
      ],

      "Summer Environmental": [
        "awareness/summer-environmental-1.jpeg",
        "awareness/summer-environmental-2.jpeg",
        "awareness/summer-environmental-3.jpeg",
        "awareness/summer-environmental-4.jpeg",
        "awareness/summer-environmental-5.jpeg",
        "awareness/summer-environmental-6.jpeg"
      ],

      "Yoga & Wellness": [
        "awareness/yoga-1.jpeg",
        "awareness/yoga-2.jpeg",
        "awareness/yoga-3.jpeg",
        "awareness/yoga-4.jpeg",
        "awareness/yoga-5.jpeg",
        "awareness/yoga-6.jpeg"
      ]

    },


    "Build Gaushala": {

      "Build Gaushala": [
        "build-gaushala/gaushala-1.jpeg",
        "build-gaushala/gaushala-2.jpeg",
        "build-gaushala/gaushala-3.jpeg",
        "build-gaushala/gaushala-4.jpeg",
        "build-gaushala/gaushala-5.jpeg",
        "build-gaushala/gaushala-6.jpeg"
      ]

    },


    "Community Development": {

      "Adivasi Day": [
        "community-development/adivasi-day-1.jpeg",
        "community-development/adivasi-day-2.jpeg",
        "community-development/adivasi-day-3.jpeg",
        "community-development/adivasi-day-4.jpeg",
        "community-development/adivasi-day-5.jpeg",
        "community-development/adivasi-day-6.jpeg"
      ],

      "Christmas with Special Kids": [
        "community-development/christmas-1.jpeg",
        "community-development/christmas-2.jpeg",
        "community-development/christmas-3.jpeg",
        "community-development/christmas-4.jpeg",
        "community-development/christmas-5.jpeg",
        "community-development/christmas-6.jpeg"
      ],

      "Diwali": [
        "community-development/diwali-1.jpeg",
        "community-development/diwali-2.jpeg",
        "community-development/diwali-3.jpeg",
        "community-development/diwali-4.jpeg",
        "community-development/diwali-5.jpeg",
        "community-development/diwali-6.jpeg"
      ],

      "Ganpati Festival": [
        "community-development/ganpati-1.jpeg",
        "community-development/ganpati-2.jpeg",
        "community-development/ganpati-3.jpeg",
        "community-development/ganpati-4.jpeg",
        "community-development/ganpati-5.jpeg",
        "community-development/ganpati-6.jpeg"
      ],

      "Holi": [
        "community-development/holi-1.jpeg",
        "community-development/holi-2.jpeg",
        "community-development/holi-3.jpeg",
        "community-development/holi-4.jpeg",
        "community-development/holi-5.jpeg",
        "community-development/holi-6.jpeg"
      ],

      "Navratri": [
        "community-development/navratri-1.jpeg",
        "community-development/navratri-2.jpeg",
        "community-development/navratri-3.jpeg",
        "community-development/navratri-4.jpeg",
        "community-development/navratri-5.jpeg",
        "community-development/navratri-6.jpeg"
      ],

      "Inter School Sports": [
        "community-development/inter-school-sports-1.jpeg",
        "community-development/inter-school-sports-2.jpeg",
        "community-development/inter-school-sports-3.jpeg",
        "community-development/inter-school-sports-4.jpeg",
        "community-development/inter-school-sports-5.jpeg",
        "community-development/inter-school-sports-6.jpeg"
      ],

      "Driving Training": [
        "community-development/driving-training-1.jpeg",
        "community-development/driving-training-2.jpeg",
        "community-development/driving-training-3.jpeg",
        "community-development/driving-training-4.jpeg",
        "community-development/driving-training-5.jpeg",
        "community-development/driving-training-6.jpeg"
      ],

      "Skill Development": [
        "community-development/skill-development-1.jpeg",
        "community-development/skill-development-2.jpeg",
        "community-development/skill-development-3.jpeg",
        "community-development/skill-development-4.jpeg",
        "community-development/skill-development-5.jpeg",
        "community-development/skill-development-6.jpeg"
      ],

      "Volleyball Match": [
        "community-development/volleyball-1.jpeg",
        "community-development/volleyball-2.jpeg",
        "community-development/volleyball-3.jpeg",
        "community-development/volleyball-4.jpeg",
        "community-development/volleyball-5.jpeg",
        "community-development/volleyball-6.jpeg"
      ],

      "Niradhar Women": [
        "community-development/niradhar-women-1.jpeg",
        "community-development/niradhar-women-2.jpeg",
        "community-development/niradhar-women-3.jpeg",
        "community-development/niradhar-women-4.jpeg",
        "community-development/niradhar-women-5.jpeg",
        "community-development/niradhar-women-6.jpeg"
      ],

      "Youth Health Through Nutrition": [
        "community-development/youth-health-1.jpeg",
        "community-development/youth-health-2.jpeg",
        "community-development/youth-health-3.jpeg",
        "community-development/youth-health-4.jpeg",
        "community-development/youth-health-5.jpeg",
        "community-development/youth-health-6.jpeg"
      ]

    },


    "Donation": {

      "Bag": [
        "donation/bag-1.jpeg",
        "donation/bag-2.jpeg",
        "donation/bag-3.jpeg",
        "donation/bag-4.jpeg",
        "donation/bag-5.jpeg",
        "donation/bag-6.jpeg"
      ],

      "Blanket": [
        "donation/blanket-1.jpeg",
        "donation/blanket-2.jpeg",
        "donation/blanket-3.jpeg",
        "donation/blanket-4.jpeg",
        "donation/blanket-5.jpeg",
        "donation/blanket-6.jpeg"
      ],

      "Food Packet": [
        "donation/food-packet-1.jpeg",
        "donation/food-packet-2.jpeg",
        "donation/food-packet-3.jpeg",
        "donation/food-packet-4.jpeg",
        "donation/food-packet-5.jpeg",
        "donation/food-packet-6.jpeg"
      ],

      "Fruits Distribution": [
        "donation/fruits-1.jpeg",
        "donation/fruits-2.jpeg",
        "donation/fruits-3.jpeg",
        "donation/fruits-4.jpeg",
        "donation/fruits-5.jpeg",
        "donation/fruits-6.jpeg"
      ],

      "Grocery": [
        "donation/grocery-1.jpeg",
        "donation/grocery-2.jpeg",
        "donation/grocery-3.jpeg",
        "donation/grocery-4.jpeg",
        "donation/grocery-5.jpeg",
        "donation/grocery-6.jpeg"
      ],

      "Clothes": [
        "donation/clothes-1.jpeg",
        "donation/clothes-2.jpeg",
        "donation/clothes-3.jpeg",
        "donation/clothes-4.jpeg",
        "donation/clothes-5.jpeg",
        "donation/clothes-6.jpeg"
      ]

    },


    "Education & Youth": {

      "Promise to Childhood": [
        "education/promise-childhood-1.jpeg",
        "education/promise-childhood-2.jpeg",
        "education/promise-childhood-3.jpeg",
        "education/promise-childhood-4.jpeg",
        "education/promise-childhood-5.jpeg",
        "education/promise-childhood-6.jpeg"
      ],

      "Table & Chair": [
        "education/table-chair-1.jpeg",
        "education/table-chair-2.jpeg",
        "education/table-chair-3.jpeg",
        "education/table-chair-4.jpeg",
        "education/table-chair-5.jpeg",
        "education/table-chair-6.jpeg"
      ],

      "Teacher Support": [
        "education/teacher-support-1.jpeg",
        "education/teacher-support-2.jpeg",
        "education/teacher-support-3.jpeg",
        "education/teacher-support-4.jpeg",
        "education/teacher-support-5.jpeg",
        "education/teacher-support-6.jpeg"
      ],

      "Sunday Funday": [
        "education/sunday-funday-1.jpeg",
        "education/sunday-funday-2.jpeg",
        "education/sunday-funday-3.jpeg",
        "education/sunday-funday-4.jpeg",
        "education/sunday-funday-5.jpeg",
        "education/sunday-funday-6.jpeg"
      ],

      "Library": [
        "education/library-1.jpeg",
        "education/library-2.jpeg",
        "education/library-3.jpeg",
        "education/library-4.jpeg",
        "education/library-5.jpeg",
        "education/library-6.jpeg"
      ],

      "MIAM Academy": [
        "education/miam-academy-1.jpeg",
        "education/miam-academy-2.jpeg",
        "education/miam-academy-3.jpeg",
        "education/miam-academy-4.jpeg",
        "education/miam-academy-5.jpeg",
        "education/miam-academy-6.jpeg"
      ],

      "Our Initiative": [
        "education/initiative-1.jpeg",
        "education/initiative-2.jpeg",
        "education/initiative-3.jpeg",
        "education/initiative-4.jpeg",
        "education/initiative-5.jpeg",
        "education/initiative-6.jpeg"
      ],

      "Impact Story": [
        "education/impact-story-1.jpeg",
        "education/impact-story-2.jpeg",
        "education/impact-story-3.jpeg",
        "education/impact-story-4.jpeg",
        "education/impact-story-5.jpeg",
        "education/impact-story-6.jpeg"
      ]

    },


    "Empower Tribal Women Entrepreneurs": {

      "Empower Tribal Women Entrepreneurs": [
        "tribal-women/entrepreneurs-1.jpeg",
        "tribal-women/entrepreneurs-2.jpeg",
        "tribal-women/entrepreneurs-3.jpeg",
        "tribal-women/entrepreneurs-4.jpeg",
        "tribal-women/entrepreneurs-5.jpeg",
        "tribal-women/entrepreneurs-6.jpeg"
      ]

    },


    "Environment": {

      "Allapalli Old Age Home Plantation": [
        "environment/allapalli-1.jpeg",
        "environment/allapalli-2.jpeg",
        "environment/allapalli-3.jpeg",
        "environment/allapalli-4.jpeg",
        "environment/allapalli-5.jpeg",
        "environment/allapalli-6.jpeg"
      ],

      "Bhagwantrao High School Aheri": [
        "environment/bhagwantrao-1.jpeg",
        "environment/bhagwantrao-2.jpeg",
        "environment/bhagwantrao-3.jpeg",
        "environment/bhagwantrao-4.jpeg",
        "environment/bhagwantrao-5.jpeg",
        "environment/bhagwantrao-6.jpeg"
      ],

      "Chintalpeth School": [
        "environment/chintalpeth-1.jpeg",
        "environment/chintalpeth-2.jpeg",
        "environment/chintalpeth-3.jpeg",
        "environment/chintalpeth-4.jpeg",
        "environment/chintalpeth-5.jpeg",
        "environment/chintalpeth-6.jpeg"
      ],

      "Italcheru School": [
        "environment/italcheru-1.jpeg",
        "environment/italcheru-2.jpeg",
        "environment/italcheru-3.jpeg",
        "environment/italcheru-4.jpeg",
        "environment/italcheru-5.jpeg",
        "environment/italcheru-6.jpeg"
      ],

      "Kitchen Garden": [
        "environment/kitchen-garden-1.jpeg",
        "environment/kitchen-garden-2.jpeg",
        "environment/kitchen-garden-3.jpeg",
        "environment/kitchen-garden-4.jpeg",
        "environment/kitchen-garden-5.jpeg",
        "environment/kitchen-garden-6.jpeg"
      ],

      "Wadlapeth School": [
        "environment/wadlapeth-school-1.jpeg",
        "environment/wadlapeth-school-2.jpeg",
        "environment/wadlapeth-school-3.jpeg",
        "environment/wadlapeth-school-4.jpeg",
        "environment/wadlapeth-school-5.jpeg",
        "environment/wadlapeth-school-6.jpeg"
      ],

      "Wadlapeth Village Plantation": [
        "environment/wadlapeth-village-1.jpeg",
        "environment/wadlapeth-village-2.jpeg",
        "environment/wadlapeth-village-3.jpeg",
        "environment/wadlapeth-village-4.jpeg",
        "environment/wadlapeth-village-5.jpeg",
        "environment/wadlapeth-village-6.jpeg"
      ],

      "Environment Day 2025": [
        "environment/environment-day-2025-1.jpeg",
        "environment/environment-day-2025-2.jpeg",
        "environment/environment-day-2025-3.jpeg",
        "environment/environment-day-2025-4.jpeg",
        "environment/environment-day-2025-5.jpeg",
        "environment/environment-day-2025-6.jpeg"
      ],

      "Environment Day 2026": [
        "environment/environment-day-2026-1.jpeg",
        "environment/environment-day-2026-2.jpeg",
        "environment/environment-day-2026-3.jpeg",
        "environment/environment-day-2026-4.jpeg",
        "environment/environment-day-2026-5.jpeg",
        "environment/environment-day-2026-6.jpeg"
      ],

      "School Eco Club 2025": [
        "environment/eco-club-1.jpeg",
        "environment/eco-club-2.jpeg",
        "environment/eco-club-3.jpeg",
        "environment/eco-club-4.jpeg",
        "environment/eco-club-5.jpeg",
        "environment/eco-club-6.jpeg"
      ],

      "Chudampalli Mandir Forest Plantation": [
        "environment/chudampalli-1.jpeg",
        "environment/chudampalli-2.jpeg",
        "environment/chudampalli-3.jpeg",
        "environment/chudampalli-4.jpeg",
        "environment/chudampalli-5.jpeg",
        "environment/chudampalli-6.jpeg"
      ],

      "Prashant Dham Chaprala": [
        "environment/prashant-dham-1.jpeg",
        "environment/prashant-dham-2.jpeg",
        "environment/prashant-dham-3.jpeg",
        "environment/prashant-dham-4.jpeg",
        "environment/prashant-dham-5.jpeg",
        "environment/prashant-dham-6.jpeg"
      ],

      "Snake Rescue & Release": [
        "environment/snake-rescue-1.jpeg",
        "environment/snake-rescue-2.jpeg",
        "environment/snake-rescue-3.jpeg",
        "environment/snake-rescue-4.jpeg",
        "environment/snake-rescue-5.jpeg",
        "environment/snake-rescue-6.jpeg"
      ]

    },


    "Women Empowerment": {

      "Cooking Training": [
        "women-empowerment/cooking-1.jpeg",
        "women-empowerment/cooking-2.jpeg",
        "women-empowerment/cooking-3.jpeg",
        "women-empowerment/cooking-4.jpeg",
        "women-empowerment/cooking-5.jpeg",
        "women-empowerment/cooking-6.jpeg"
      ],

      "Digital Literacy": [
        "women-empowerment/digital-literacy-1.jpeg",
        "women-empowerment/digital-literacy-2.jpeg",
        "women-empowerment/digital-literacy-3.jpeg",
        "women-empowerment/digital-literacy-4.jpeg",
        "women-empowerment/digital-literacy-5.jpeg",
        "women-empowerment/digital-literacy-6.jpeg"
      ],

      "Driving Training": [
        "women-empowerment/driving-1.jpeg",
        "women-empowerment/driving-2.jpeg",
        "women-empowerment/driving-3.jpeg",
        "women-empowerment/driving-4.jpeg",
        "women-empowerment/driving-5.jpeg",
        "women-empowerment/driving-6.jpeg"
      ],

      "Financial Banking Training": [
        "women-empowerment/financial-banking-1.jpeg",
        "women-empowerment/financial-banking-2.jpeg",
        "women-empowerment/financial-banking-3.jpeg",
        "women-empowerment/financial-banking-4.jpeg",
        "women-empowerment/financial-banking-5.jpeg",
        "women-empowerment/financial-banking-6.jpeg"
      ],

      "House Keeping": [
        "women-empowerment/house-keeping-1.jpeg",
        "women-empowerment/house-keeping-2.jpeg",
        "women-empowerment/house-keeping-3.jpeg",
        "women-empowerment/house-keeping-4.jpeg",
        "women-empowerment/house-keeping-5.jpeg",
        "women-empowerment/house-keeping-6.jpeg"
      ],

      "Nursery Training": [
        "women-empowerment/nursery-1.jpeg",
        "women-empowerment/nursery-2.jpeg",
        "women-empowerment/nursery-3.jpeg",
        "women-empowerment/nursery-4.jpeg",
        "women-empowerment/nursery-5.jpeg",
        "women-empowerment/nursery-6.jpeg"
      ],

      "Personal Development": [
        "women-empowerment/personal-development-1.jpeg",
        "women-empowerment/personal-development-2.jpeg",
        "women-empowerment/personal-development-3.jpeg",
        "women-empowerment/personal-development-4.jpeg",
        "women-empowerment/personal-development-5.jpeg",
        "women-empowerment/personal-development-6.jpeg"
      ],

      "Sewing Machine": [
        "women-empowerment/sewing-1.jpeg",
        "women-empowerment/sewing-2.jpeg",
        "women-empowerment/sewing-3.jpeg",
        "women-empowerment/sewing-4.jpeg",
        "women-empowerment/sewing-5.jpeg",
        "women-empowerment/sewing-6.jpeg"
      ],

      "Teacher Training": [
        "women-empowerment/teacher-training-1.jpeg",
        "women-empowerment/teacher-training-2.jpeg",
        "women-empowerment/teacher-training-3.jpeg",
        "women-empowerment/teacher-training-4.jpeg",
        "women-empowerment/teacher-training-5.jpeg",
        "women-empowerment/teacher-training-6.jpeg"
      ],

      "Women Employment": [
        "women-empowerment/women-employment-1.jpeg",
        "women-empowerment/women-employment-2.jpeg",
        "women-empowerment/women-employment-3.jpeg",
        "women-empowerment/women-employment-4.jpeg",
        "women-empowerment/women-employment-5.jpeg",
        "women-empowerment/women-employment-6.jpeg"
      ]

    }

  };


  /* =========================================================
     GENERATE GALLERY
  ========================================================= */

  function generateGallery() {

    const container = document.getElementById("topicGallery");

    if (!container) {
      console.error("topicGallery element not found.");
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
                      src="${IMAGE_PATH}${image}"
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

        const hiddenCards =
          subTopic.querySelectorAll(
            ".gallery-card.is-hidden"
          );


        hiddenCards.forEach(card => {

          card.classList.remove("is-hidden");

        });


        button.textContent = "View Less";


        button.classList.add("view-less");


        button.onclick = function () {

          const allCards =
            subTopic.querySelectorAll(".gallery-card");

          allCards.forEach((card, index) => {

            if (index >= 3) {

              card.classList.add("is-hidden");

            }

          });

          button.textContent = "View More";

          button.classList.remove("view-less");

        };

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
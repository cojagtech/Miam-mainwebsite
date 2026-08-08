// ═════════ CONFIG ═════════
var FOLDER_ID = "1dVI3q9RV8HeyVbVeYr2Ob_HLXA5m-Tpy";
var SHEET_ID = "1qoNlXXmQKmoJuQVreTRSZ3ug8vPjHfUx4K_Y_MMOV00";
var SHEET_NAME = "Sheet1";

// ═════════ MAIN ═════════
function doPost(e) {
  try {

    if (!e) {
      return jsonResponse({
        status: "error",
        message: "No POST request received."
      });
    }

    var params = e.parameter || {};
    var action = params.action || "submit";

    if (action === "markPaid") {
      return markPaid(params.donationId);
    }

    return submitDonation(params);

  } catch (err) {

    Logger.log(err);

    return jsonResponse({
      status: "error",
      message: err.toString()
    });
  }
}

// ═════════ SUBMIT ═════════
function submitDonation(params) {

  try {

    var fileName = params.fileName || ("aadhar_" + Date.now());
    var mimeType = params.mimeType || "application/octet-stream";
    var base64Data = params.data;

    if (!base64Data) {
      throw new Error("No file data received.");
    }

    // Upload file
    var bytes = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(bytes, mimeType, fileName);

    var folder = DriveApp.getFolderById(FOLDER_ID);
    var file = folder.createFile(blob);

    file.setSharing(
      DriveApp.Access.PRIVATE,
      DriveApp.Permission.NONE
    );

    var driveLink = file.getUrl();

    // Open Spreadsheet
    var ss = SpreadsheetApp.openById(SHEET_ID);

    if (!ss) {
      throw new Error("Spreadsheet not found.");
    }

    var sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      throw new Error("Sheet not found : " + SHEET_NAME);
    }

    var donationId = "DN" + Date.now();

    sheet.appendRow([
      donationId,
      new Date(),
      params.donationType || "",
      params.fullName || "",
      params.email || "",
      params.phone || "",
      params.pan || "",
      params.address || "",
      params.message || "",
      params.amount || "",
      driveLink,
      "Payment Incomplete"
    ]);

    SpreadsheetApp.flush();

    return jsonResponse({
      status: "ok",
      donationId: donationId,
      driveLink: driveLink
    });

  } catch (err) {

    Logger.log(err);

    return jsonResponse({
      status: "error",
      message: err.toString()
    });
  }
}

// ═════════ MARK PAID ═════════
function markPaid(donationId) {

  try {

    if (!donationId) {
      throw new Error("Donation ID missing.");
    }

    var sheet = SpreadsheetApp
      .openById(SHEET_ID)
      .getSheetByName(SHEET_NAME);

    if (!sheet) {
      throw new Error("Sheet not found.");
    }

    var data = sheet.getDataRange().getValues();

    for (var i = 1; i < data.length; i++) {

      if (String(data[i][0]) == String(donationId)) {

        sheet.getRange(i + 1, 12)
             .setValue("Payment Complete");

        SpreadsheetApp.flush();

        return jsonResponse({
          status: "ok"
        });
      }
    }

    throw new Error("Donation ID not found.");

  } catch (err) {

    return jsonResponse({
      status: "error",
      message: err.toString()
    });
  }
}

// ═════════ JSON RESPONSE ═════════
function jsonResponse(obj) {

  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}




# 🌍 MIAM Charitable Trust Website

A modern, responsive, and accessible website developed for **MIAM Charitable Trust** to showcase its mission, impact, programs, and initiatives.

The website is built using **HTML5, CSS3, and JavaScript** with a modular component-based structure for better maintainability and scalability.

---

## ✨ Features

- 🎨 Modern & Responsive UI
- ♿ Accessibility-focused design
- 📱 Mobile-first layout
- 🧩 Reusable components
- 🚀 Optimized performance
- 📂 Modular project architecture
- 🎯 Easy to maintain and extend

---

## 🛠️ Tech Stack

- HTML5
- CSS3
- JavaScript (ES6)
- Google Fonts
- Responsive Design
- Git & GitHub

---

# 📁 Project Structure

```
frontend/
│
├── component/
│   ├── program/
│   │   ├── womenEmpowermentLivelihood/
│   │   ├── ZilaParishad/
│   │   └── common.css
│   │
│   ├── layout/
│   ├── JS/
│   └── data/
│
├── pages/
│   ├── aboutUs/
│   ├── blog/
│   ├── donation/
│   ├── impact/
│   ├── partnership/
│   └── program/
│
├── index.html
├── .env
└── README.md
```

---

# 📌 Website Sections

- Home
- About Us
- Programs
- Women Empowerment
- Livelihood Development
- Skill Development
- Our Mission
- Our Vision
- Our Impact
- Donation
- Partnership
- Blog

---

# 🚀 Getting Started

## Clone Repository

```bash
git clone https://github.com/your-username/miam-charitable-trust.git
```

## Open Project

Simply open

```
index.html
```

or run using **VS Code Live Server**.

---

# 📱 Responsive Design

The website is optimized for:

- Desktop
- Laptop
- Tablet
- Mobile Devices

---

# ♿ Accessibility

The project follows accessibility best practices including:

- Semantic HTML
- Keyboard Navigation
- Proper Heading Structure
- Alt Text Support
- Color Contrast
- Responsive Typography

---

# 🎯 Performance

- Optimized Images
- Modular CSS
- Reusable Components
- Minimal JavaScript
- Clean Folder Structure

# 📄 License

This project is developed for **MIAM Charitable Trust**.

All rights reserved.
---

# 👨‍💻 Developed By

**COjag Technology**

Software Engineer

- HTML
- CSS
- JavaScript
- Responsive Web Design
- UI Development
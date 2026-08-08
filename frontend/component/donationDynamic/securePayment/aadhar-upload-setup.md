# Donation Data → Google Sheet (Excel) + Aadhaar → Google Drive Setup

The donation forms collect donor details and an Aadhaar proof file. Since
this project has no database/backend, everything is logged straight to a
Google Sheet (which you can open/export as Excel) and the Aadhaar file is
uploaded straight to a Google Drive folder you control — both via one small
Google Apps Script "web app". No third party ever sees the data — it goes
directly from the donor's browser to your Sheet/Drive.

Each form submission writes one row to the Sheet (name, email, phone, PAN,
address, message, amount, donation type, a Drive link to the uploaded
Aadhaar file, and a `Payment Status` column that starts as
**"Payment Incomplete"**). When the donor clicks "I've Completed the
Payment" in the payment modal, that same row's status is updated to
**"Payment Complete"**.

## 1. Create the Google Sheet

1. Create a new Google Sheet, e.g. **"MIAM — Donations"**.
2. In row 1, add these headers (exact order matters for the script below):
   `Donation ID | Timestamp | Donation Type | Full Name | Email | Phone | PAN | Address | Message | Amount | Aadhaar Drive Link | Payment Status`
3. Copy the Sheet ID from its URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART_IS_THE_SHEET_ID`**`/edit`

## 2. Create the Drive folder

1. In Google Drive, create a folder, e.g. **"MIAM — Aadhaar Proofs"**.
2. Open it and copy the folder ID from the URL:
   `https://drive.google.com/drive/folders/`**`THIS_PART_IS_THE_FOLDER_ID`**
3. **Restrict access to this folder to trustees only.** Aadhaar copies are
   sensitive — treat this folder like a locked filing cabinet, not a shared
   drive.

## 3. Create the Apps Script project

1. Go to [script.google.com](https://script.google.com) → **New project**.
2. Delete the placeholder code and paste this in:

```javascript
// ═══ Config ═══
var FOLDER_ID = "1vRicx_8JOxmrL608PSxn562OFlC0ND20aO2TUN8dX2WGu_3ytAUfKKG3";
var SHEET_ID = "1HTiVBER3_tXvxJeSqX-CdxEPgXdoAaufKKATq0KJVyU";
var SHEET_NAME = "Sheet1"; // tab name inside the Sheet

function doPost(e) {
  try {
    var params = e.parameter;
    var action = params.action || "submit";

    if (action === "markPaid") {
      return markPaid(params.donationId);
    }
    return submitDonation(params);
  } catch (err) {
    return jsonResponse({ status: "error", message: err.message });
  }
}

function submitDonation(params) {
  var fileName = params.fileName || ("aadhar_" + Date.now());
  var mimeType = params.mimeType || "application/octet-stream";
  var base64Data = params.data;

  if (!base64Data) {
    return jsonResponse({ status: "error", message: "No file data received" });
  }

  // 1. Upload Aadhaar proof to Drive
  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var folder = DriveApp.getFolderById(FOLDER_ID);
  var file = folder.createFile(blob);
  // Restrict the file itself so only people with folder access can open it
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  var driveLink = file.getUrl();

  // 2. Log a row in the Sheet
  var donationId = "DN" + Date.now();
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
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

  return jsonResponse({ status: "ok", donationId: donationId, fileId: file.getId(), driveLink: driveLink });
}

function markPaid(donationId) {
  if (!donationId) {
    return jsonResponse({ status: "error", message: "Missing donationId" });
  }
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  var data = sheet.getDataRange().getValues();
  // Column A = Donation ID, Column L (12th) = Payment Status
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === donationId) {
      sheet.getRange(i + 1, 12).setValue("Payment Complete");
      return jsonResponse({ status: "ok" });
    }
  }
  return jsonResponse({ status: "error", message: "Donation ID not found" });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Replace `FOLDER_ID` and `SHEET_ID` with the IDs from Steps 1–2, and confirm
   `SHEET_NAME` matches your tab name (default is usually `Sheet1`).
4. Save the project (e.g. name it "MIAM Donations").

## 4. Deploy as a Web App

1. Click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" → choose **Web app**.
3. Settings:
   - **Execute as:** Me (your Google account — the one that owns the Drive folder/Sheet)
   - **Who has access:** Anyone
     (this only allows *running* the script from the website; it does **not**
     make the Drive folder or Sheet public — they stay private to you)
4. Click **Deploy**, authorize the permissions it asks for (it needs Drive + Sheets access).
5. Copy the **Web app URL** it gives you — looks like:
   `https://script.google.com/macros/s/AKfycb.../exec`

## 5. Wire it into the site

Open [securePayment.html](securePayment.html) and find this line near the top of the `<script>` block:

```javascript
var AADHAR_UPLOAD_URL = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";
```

Replace the placeholder with the Web App URL from Step 4.5. That's it —
submitting either donation form now uploads the Aadhaar file to Drive **and**
logs a row (with status "Payment Incomplete") in the Sheet before the payment
modal opens; clicking "I've Completed the Payment" in that modal updates the
same row's status to "Payment Complete".

## Notes / limits

- Apps Script web apps cap request size around **~50 MB**; the form already
  blocks files over 5 MB client-side, so this isn't a concern in practice.
- **This is a code change to an already-deployed script.** You must open the
  existing Apps Script project, replace its code with the version above
  (adding `SHEET_ID`/`SHEET_NAME` and the `markPaid` logic), then go to
  **Deploy → Manage deployments → Edit (pencil icon) → Version: New version →
  Deploy**. The existing Web app URL stays the same — you do *not* need to
  update `AADHAR_UPLOAD_URL` in `securePayment.html` unless you create a
  brand-new deployment instead of a new version of this one.
- If you ever redeploy the script with code changes, you must create a
  **new deployment version** (or use "Manage deployments → Edit" and pick
  "New version") — otherwise the live URL keeps running the old code.
- Consider setting a Drive folder retention/deletion policy — don't keep
  Aadhaar copies longer than you need them for verification.

web url :-
https://script.google.com/macros/s/AKfycbwVOfDScXIo5ZmYvbWOVj1x4tL_1pBdbSkwyA319MaUh7aQwqqTUlQW59MPVXCbJaQs/exec


deployment id :- AKfycbwVOfDScXIo5ZmYvbWOVj1x4tL_1pBdbSkwyA319MaUh7aQwqqTUlQW59MPVXCbJaQs


Library : https://script.google.com/macros/library/d/1vRicx_8JOxmrL608PSxn562OFlC0ND20aO2TUN8dX2WGu_3ytAUfKKG3/1



new 
google drive folder link :12o2Z3lq1CPujQ-M97Hic71tB-wE_lGmb

spreedsheet : 1ZifYjh7rhpac_rxuJeIjHFPFkoKly3RiBa8crGJVY_Q




Step 1: Naya Drive folder banao (My Drive mein, Shared Drive nahi)
drive.google.com khol, apne My Drive ke andar (left sidebar mein "My Drive" pe click karke, "Shared drives" mein nahi) ek naya folder banao — naam do "MIAM Aadhaar Proofs".
Us folder ko open karo, URL se ID copy karo: https://drive.google.com/drive/folders/YEH_WALA_PART_FOLDER_ID_HAI
Step 2: Naya Google Sheet banao
sheets.google.com → Blank → naam do "MIAM Donations".
Row 1 mein yeh headers daalo (A1 se L1 tak, exact isi order mein):

Donation ID	Timestamp	Donation Type	Full Name	Email	Phone	PAN	Address	Message	Amount	Aadhaar Drive Link	Payment Status
Bottom-left tab ka naam dekho (default "Sheet1" hota hai) — usse mat badlo, jaisa hai waisa hi rehne do taaki naam match ho.
Sheet ke URL se ID copy karo: https://docs.google.com/spreadsheets/d/YEH_WALA_PART_SHEET_ID_HAI/edit
Step 3: Naya Apps Script project banao (purana wala bhool jao)
script.google.com → New project.
Naam do top-left mein: "MIAM Donations Backend".
Code.gs ka saara default code delete karo, aur yeh poora paste karo (apne FOLDER_ID aur SHEET_ID daal ke):
Bash no-op
IN
true

OUT
(Bash completed with no output)
(params);
  } catch (err) {
    return jsonResponse({ status: "error", message: err.message });
  }
}

function submitDonation(params) {
  var fileName = params.fileName || ("aadhar_" + Date.now());
  var mimeType = params.mimeType || "application/octet-stream";
  var base64Data = params.data;

  if (!base64Data) {
    return jsonResponse({ status: "error", message: "No file data received" });
  }

  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var folder = DriveApp.getFolderById(FOLDER_ID);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  var driveLink = file.getUrl();

  var donationId = "DN" + Date.now();
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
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

  return jsonResponse({ status: "ok", donationId: donationId, fileId: file.getId(), driveLink: driveLink });
}

function markPaid(donationId) {
  if (!donationId) {
    return jsonResponse({ status: "error", message: "Missing donationId" });
  }
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === donationId) {
      sheet.getRange(i + 1, 12).setValue("Payment Complete");
      return jsonResponse({ status: "ok" });
    }
  }
  return jsonResponse({ status: "error", message: "Donation ID not found" });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
Save (Ctrl+S).
Step 4: Fresh Deploy (naya deployment, purana wala touch mat karo)
Top-right Deploy → New deployment.
Gear icon (⚙️) → Web app select karo.
Settings:
Execute as: Me
Who has access: Anyone
Deploy click karo.
Permission popup aayega — apna Google account choose karo → "Advanced" → "Go to [project name] (unsafe)" → Allow. (Yeh warning normal hai, apna hi script hai.)
Deploy hone ke baad ek naya Web app URL milega — https://script.google.com/macros/s/.../exec. Ye pura copy karo.
Step 5: Site mein naya URL daalo
Mujhe woh naya URL bhejo, main securePayment.html mein AADHAR_UPLOAD_URL update kar dunga.

Pehle Step 1 aur Step 2 kar ke mujhe FOLDER_ID aur SHEET_ID bhejo, main confirm kar dunga sab sahi hai, phir Step 3-4 karo.

c#181-183
google drive folder link :12o2Z3lq1CPujQ-M97Hic71tB-wE_lGmb

// ═══ Config — apne actual IDs yahan daalo ═══
var FOLDER_ID = "PASTE_YOUR_DRIVE_FOLDER_ID_HERE";
var SHEET_ID = "PASTE_YOUR_SHEET_ID_HERE";
var SHEET_NAME = "Sheet1";

function doPost(e) {
  try {
    var params = e.parameter;
    var action = params.action || "submit";

    if (action === "markPaid") {
      return markPaid(params.donationId);
    }
    return submitDonation
spreedsheet : 1ZifYjh7rhpac_rxuJeIjHFPFkoKly3RiBa8crGJVY_Q

maine  .hmtl file mein bhi change kr diya hai

SAB SETUP KIYA PR YEH ERROR AAYA Donation submission failed: Error: Document 1ZifYjh7rhpac_rxuJeIjHFPFkoKly3RiBa8crGJVY_Q  is missing (perhaps it was deleted, or you don't have read access?)
    at <anonymous>:176:56
Yeh error 99% cases mein iska matlab hota hai: jis Google account se Apps Script chal raha hai, uske paas us Sheet ka access nahi hai (ya SHEET_ID galat copy hui hai).

Check karo yeh 2 cheezein:
1. Same Google account?
Apps Script jis account se banaya/deploy kiya (login top-right corner check karo), wahi account us Google Sheet ka owner ya at least editor hona chahiye. Agar Sheet kisi doosre Gmail account se banayi thi, aur Apps Script kisi aur account se chal raha hai — yeahi error aayega.

Sheet kholo → top-right share icon → confirm karo ki jis account se Apps Script deploy kiya hai, uska access hai (ya same account owner hai).
2. SHEET_ID sahi se copy hua?
Tumhara ID: 1ZifYjh7rhpac_rxuJeIjHFPFkoKly3RiBa8crGJVY_Q

Sheet khol ke URL check karo directly:


https://docs.google.com/spreadsheets/d/1ZifYjh7rhpac_rxuJeIjHFPFkoKly3RiBa8crGJVY_Q/edit
Yeh URL paste karke browser mein khulta hai aur sahi sheet dikhti hai? Agar 404 ya "not found" aata hai, ID mein typo hai — dobara copy karo.

Sabse pakka fix
Google Sheet khol.
Top-right Share button click karo.
"General access" mein confirm karo ki jo account Apps Script chala raha hai use access hai — ya better, us Sheet ko "Anyone with the link → Editor" kar do (temporary test ke liye), phir dobara try karo.
Agar isse chal gaya, toh sahi permanent fix hai: Sheet ko us specific Google account (jisse Apps Script "Execute as: Me" chal raha hai) ke saath explicitly share karo as Editor.
Yeh check karke bata do — same account hai ya different?

VM103:256 Donation submission failed: 

ab yeh bolra hai main esheet public kr diya hu waise, ur drive mein document ja raha hai
Console mein error object collapse hoke aa raha hai isliye message nahi dikh raha — expand karna padega. Do cheezein try karo:

1. Apps Script ka Execution log check karo (sabse reliable)

Apps Script editor mein → left sidebar → Executions (clock icon).
Sabse latest doPost run pe click karo.
Wahan exact error line-by-line dikhega (agar fail hua toh).
2. Browser console mein error expand karo

DevTools console mein jo error line hai, uske left mein ek ▶ arrow/triangle hoga — uspe click karke expand karo, ya error object pe right-click → "Copy object" karke poora paste karo mujhe.
Jab tak exact message nahi milta tab tak guess karna mushkil hai, lekin ek cheez confirm karo: Sheet ab public hai — us Sheet ke andar jaake dekho kya koi naya row add hua hai ya nahi (chahe error aaya ho). Agar row add ho gaya hai lekin sirf response mein error aa raha hai, toh problem sirf response-parsing ki hai, data safely sheet mein pahunch chuka hai.

Batao:

Sheet mein naya row dikha ya nahi?
Execution log mein kya error hai (agar hai)?
VM103:256 Donation submission failed: Error: Document 1ZifYjh7rhpac_rxuJeIjHFPFkoKly3RiBa8crGJVY_Q  is missing (perhaps it was deleted, or you don't have read access?)
    at <anonymous>:176:56
Same exact error persist karna matlab: script ke andar jo SHEET_ID hai, woh sahi Sheet ID nahi hai — ya toh typo hai, ya code save/redeploy nahi hua sahi se. "Public" karna is case mein irrelevant hai (apna khud ka account apni khud ki Sheet access kar sakta hai, sharing status matter nahi karta) — iska matlab confirm ho gaya ki ID hi galat ja rahi hai.

Chalo isko definitively fix karte hain:

Step 1: Sheet ka actual ID re-verify karo
Apni Google Sheet khol, URL address bar dekho:


https://docs.google.com/spreadsheets/d/XXXXXXXXXXXXX/edit
/d/ ke baad aur /edit ke pehle wala poora string copy karo (triple-click se select karke, taaki koi character miss na ho).

Step 2: Apps Script ke Code.gs mein jaake check karo
Apps Script editor kholo → Code.gs → top ki line dekho:


var SHEET_ID = "...";
Yahan wahi exact ID paste hai jo Step 1 mein copy kiya? Character by character match karo — trailing space, missing character, ya extra quote nahi hona chahiye.

Step 3: Agar mismatch mila ya sure nahi ho
Sabse safe: poori line delete karo aur fresh se paste karo Step 1 wali ID, phir:

Save (Ctrl+S)
Deploy → Manage deployments → pencil icon → Version: New version → Deploy
Redeploy karna zaroori hai har code change ke baad, warna purana wala hi chalta rehta hai.

Mujhe apna current SHEET_ID line (jo Code.gs mein hai) copy-paste karke bhejo, aur Sheet ka URL bhi bhejo — main dono compare karke bata dunga match ho raha hai ya nahi.

c:\xampp\htdocs\Miam-mainwebsite\frontend\component\donationDynamic\securePayment\securePayment.html
UPI ID: miamcharitabletrust.68021792@hdfcbank
A/c. No: 50200074761100
IFSC No: HDFC0000159

ye kr do wpas se  ho gya phir
Theek hai, revert kar deta hoon PAY_CONFIG ko original values pe.

Read c:\xampp\htdocs\Miam-mainwebsite\frontend\component\donationDynamic\securePayment\securePayment.html (lines 127-141)
Edit c:\xampp\htdocs\Miam-mainwebsite\frontend\component\donationDynamic\securePayment\securePayment.html
Removed 1 line
Ho gaya — UPI ID wapas miamcharitabletrust.68021792@hdfcbank kar diya, A/c No. aur IFSC already same the (50200074761100 / HDFC0000159), unhe touch nahi kiya.

Aur badhiya, Sheet + Drive dono ab kaam kar rahe hain to poora flow (form submit → Drive upload + "Payment Incomplete" row → Done button pe "Payment Complete") end-to-end ready hai. Ek baar final test kar lena real values ke saath — sab sahi dikh raha hai to bas.



google drive 1dVI3q9RV8HeyVbVeYr2Ob_HLXA5m-Tpy

docs : 1u7gCKupL7bGGI_f8dMtJMnA6GyujQavqUvMWIKhtxIc


// ═══ Config — apne actual IDs yahan daalo ═══
var FOLDER_ID = "PASTE_YOUR_DRIVE_FOLDER_ID_HERE";
var SHEET_ID = "PASTE_YOUR_SHEET_ID_HERE";
var SHEET_NAME = "Sheet1";

function doPost(e) {
  try {
    var params = e.parameter;
    var action = params.action || "submit";

    if (action === "markPaid") {
      return markPaid(params.donationId);
    }
    return submitDonation(params);
  } catch (err) {
    return jsonResponse({ status: "error", message: err.message });
  }
}

function submitDonation(params) {
  var fileName = params.fileName || ("aadhar_" + Date.now());
  var mimeType = params.mimeType || "application/octet-stream";
  var base64Data = params.data;

  if (!base64Data) {
    return jsonResponse({ status: "error", message: "No file data received" });
  }

  var bytes = Utilities.base64Decode(base64Data);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var folder = DriveApp.getFolderById(FOLDER_ID);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  var driveLink = file.getUrl();

  var donationId = "DN" + Date.now();
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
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

  return jsonResponse({ status: "ok", donationId: donationId, fileId: file.getId(), driveLink: driveLink });
}

function markPaid(donationId) {
  if (!donationId) {
    return jsonResponse({ status: "error", message: "Missing donationId" });
  }
  var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === donationId) {
      sheet.getRange(i + 1, 12).setValue("Payment Complete");
      return jsonResponse({ status: "ok" });
    }
  }
  return jsonResponse({ status: "error", message: "Donation ID not found" });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * A3 Pallet - Master Lead Tracking System
 * This script appends leads to a master sheet and saves attachments to a specific folder.
 */

const CONFIG = {
  // SETTINGS
  MASTER_LOG_SHEET_ID: "1_d-MihtvegIGwBGgwa-ew0YEp5JNgxcgcRx4jryjsIs",
  UPLOAD_FOLDER_ID: "0AKNF15Nmiqz0Uk9PVA",
  SECRET_TOKEN: "a3-secure-token-2026-xyz",
  
  // Tab Names
  TAB_STANDARD: "Standard Orders",
  TAB_CUSTOM: "Custom Quotes",
  
  // Column Definitions
  COLS_STANDARD: [
    "Timestamp", "Name", "Company", "Email", "Phone", "ZIP Code", 
    "Pallet Type", "Quantity", "Frequency", "Delivery Method", "Notes", "Partner Code"
  ],
  COLS_CUSTOM: [
    "Timestamp", "Name", "Company", "Email", "Phone", "ZIP Code", 
    "Dimensions", "Design Style", "Heat Treatment", "Quantity", 
    "Load Weight", "Wood Type", "Design Notes", "Attachment Links", "Partner Code"
  ]
};

function doGet(e) {
  return ContentService.createTextOutput("CRM System Online v2");
}

function doPost(e) {
  try {
    const rawData = e.postData.contents;
    const data = JSON.parse(rawData);
    
    // 1. Security Check
    //    Partner portal requests use a separate secret kept in Script Properties
    //    (PARTNER_API_SECRET), because CONFIG.SECRET_TOKEN is visible in the website's browser code.
    const isPartnerCall = typeof data.type === "string" && data.type.indexOf("partner_") === 0;
    if (isPartnerCall) {
      const partnerSecret = PropertiesService.getScriptProperties().getProperty("PARTNER_API_SECRET");
      if (!partnerSecret || data.secret !== partnerSecret) {
        return responseError("403 Unauthorized", 403);
      }
    } else if (!data.token || data.token !== CONFIG.SECRET_TOKEN) {
      return responseError("403 Unauthorized", 403);
    }

    // 2. Open Spreadsheet
    const ss = SpreadsheetApp.openById(CONFIG.MASTER_LOG_SHEET_ID);
    
    // 3. Process Logic based on Type
    if (typeof data.type === "string" && data.type.indexOf("partner_") === 0) {
      // Partner portal calls come only from the website's server, never the browser
      return responseSuccess(handlePartnerRequest(ss, data));
    } else if (data.type === "custom_quote") {
      handleCustomOrder(ss, data);
    } else {
      // Default to Standard Order
      handleStandardOrder(ss, data);
    }

    return responseSuccess({ success: true });

  } catch (err) {
    console.error("Critical Error: " + err.toString());
    return responseError(err.toString(), 500);
  }
}

function handleStandardOrder(ss, data) {
  let sheet = ensureSheet(ss, CONFIG.TAB_STANDARD, CONFIG.COLS_STANDARD);
  
  const row = [
    data.timestamp || new Date().toISOString(),
    data.name,
    data.company,
    data.email,
    data.phone,
    data.zip,
    data.palletType,
    data.quantity,
    data.frequency,
    data.deliveryMode,
    data.notes,
    cleanPartnerCode(data.ref)
  ];
  
  sheet.appendRow(row);
  recordLinkReferral(ss, data);
  sendEmailNotification(data, [], "Standard Order");
}

function handleCustomOrder(ss, data) {
  let sheet = ensureSheet(ss, CONFIG.TAB_CUSTOM, CONFIG.COLS_CUSTOM);
  
  // Handle Attachments
  const links = processAttachments(data);
  
  const row = [
    data.timestamp || new Date().toISOString(),
    data.name,
    data.company,
    data.email,
    data.phone,
    data.zip,
    data.dimensions,
    data.designType,
    data.heatTreated,
    data.quantity,
    data.loadRating,
    data.woodType,
    data.notes,
    links.join(", "),
    cleanPartnerCode(data.ref)
  ];
  
  sheet.appendRow(row);
  recordLinkReferral(ss, data);
  sendEmailNotification(data, links, "Custom Quote");
}

function ensureSheet(ss, tabName, headers) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  } else {
    // Add any header that was introduced after the tab was created (e.g. "Partner Code")
    const lastCol = Math.max(sheet.getLastColumn(), 1);
    const existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    headers.forEach(function (h, i) {
      if (!existing[i]) sheet.getRange(1, i + 1).setValue(h).setFontWeight("bold");
    });
  }
  return sheet;
}

function processAttachments(data) {
  const links = [];
  if (data.files && Array.isArray(data.files) && data.files.length > 0) {
    const folder = DriveApp.getFolderById(CONFIG.UPLOAD_FOLDER_ID);
    data.files.forEach(fileObj => {
      if (fileObj.base64 && fileObj.name) {
        const decoded = Utilities.base64Decode(fileObj.base64);
        const blob = Utilities.newBlob(decoded, fileObj.mimeType, fileObj.name);
        const file = folder.createFile(blob);
        links.push(file.getUrl());
      }
    });
  }
  return links;
}

function sendEmailNotification(data, links, typeLabel) {
  try {
    const recipient = "sales@a3pallet.com";
    const subject = `[New Request] ${typeLabel} - ${data.company}`;
    
    let body = `New ${typeLabel} Received\n\n`;
    body += `From: ${data.name} (${data.company})\n`;
    body += `Email: ${data.email}\n`;
    body += `Phone: ${data.phone}\n`;
    body += `ZIP: ${data.zip}\n\n`;
    
    if (data.ref) {
      body += `Partner Code: ${cleanPartnerCode(data.ref)}\n`;
    }
    if (data.type === "custom_quote") {
      body += `Specs: ${data.dimensions}\n`;
      body += `Design: ${data.designType}\n`;
      body += `Qty: ${data.quantity}\n`;
    } else {
      body += `Type: ${data.palletType}\n`;
      body += `Qty: ${data.quantity}\n`;
      body += `Freq: ${data.frequency}\n`;
    }
    
    body += `\nNotes: ${data.notes}\n`;
    
    if (links.length > 0) {
      body += `\nAttachments:\n${links.join("\n")}`;
    }

    MailApp.sendEmail({
      to: recipient,
      subject: subject,
      body: body,
      replyTo: data.email
    });
  } catch (e) {
    console.error("Email processing failed: " + e.toString());
  }
}

function responseSuccess(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function responseError(message, code) {
  return ContentService.createTextOutput(JSON.stringify({
    success: false,
    error: message,
    code: code
  }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Test function to verify sheet access
 */
function testConnection() {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.MASTER_LOG_SHEET_ID);
    console.log("Connected to: " + ss.getName());
  } catch (e) {
    console.error("Connection Failed: " + e.toString());
  }
}

/* =====================================================================
 * PARTNER COMMISSION PORTAL
 * ---------------------------------------------------------------------
 * Tabs (created automatically on first use):
 *   Partners          - one row per sales partner. Set Status to "Active" to approve.
 *   Referrals         - customers each partner brought in (via link or registered by hand).
 *   Commissions       - YOU enter one row per invoice/order from a referred customer.
 *                       Rate, Commission and Status are filled in automatically.
 *   Partner Settings  - commission rates and the lead protection period.
 *
 * Setup: Project Settings > Script properties > add PARTNER_API_SECRET
 *        (the same value as PARTNER_API_SECRET in Vercel).
 * ===================================================================== */

const PARTNER_TABS = {
  PARTNERS: "Partners",
  REFERRALS: "Referrals",
  COMMISSIONS: "Commissions",
  SETTINGS: "Partner Settings"
};

const PARTNER_COLS = [
  "Partner Code", "Name", "Email", "Phone", "Company", "Status",
  "Signed Up", "W-9 Received", "W-9 File", "Agreement Version", "Agreement Signed Name",
  "Agreement Accepted At", "Payout Method", "Payout Details", "Admin Notes", "Password Hash"
];

const PARTNER_W9_FOLDER_NAME = "Partner W-9s";

const REFERRAL_COLS = [
  "Referral ID", "Partner Code", "Customer Company", "Contact Name", "Contact Email",
  "Contact Phone", "Source", "Status", "Registered At", "Protected Until", "Notes"
];

const COMMISSION_COLS = [
  "Commission ID", "Partner Code", "Customer Company", "Invoice / Order #", "Order Date",
  "Order Amount", "Commission Base", "Customer Paid Date", "Rate Override",
  "Rate", "Commission", "Status", "Commission Paid Date", "Notes"
];

const SETTING_DEFAULTS = [
  ["first_period_rate", 0.30, "Rate during the customer's first period (0.30 = 30%)"],
  ["first_period_days", 365, "Length of the first period, counted from the customer's first order date"],
  ["after_rate", 0.15, "Rate for orders after the first period (0.15 = 15%)"],
  ["protection_days", 90, "Days a partner keeps a registered customer before it can be claimed by someone else"]
];

function handlePartnerRequest(ss, data) {
  switch (data.type) {
    case "partner_signup": return partnerSignup(ss, data);
    case "partner_get_by_email": return partnerGetByEmail(ss, data);
    case "partner_dashboard": return partnerDashboard(ss, data);
    case "partner_add_referral": return partnerAddReferral(ss, data);
    default: return { success: false, error: "Unknown partner request" };
  }
}

/* ---------- helpers ---------- */

function cleanPartnerCode(code) {
  if (!code) return "";
  const c = String(code).toUpperCase().replace(/[^A-Z0-9-]/g, "");
  return c.length >= 3 && c.length <= 32 ? c : "";
}

function normalizeCompany(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[.,'"&()]/g, " ")
    .replace(/\b(inc|llc|l l c|corp|corporation|co|company|ltd)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function readTab(ss, tabName, headers) {
  const sheet = ensureSheet(ss, tabName, headers);
  const values = sheet.getDataRange().getValues();
  const head = values[0];
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const obj = { _row: r + 1 };
    let empty = true;
    head.forEach(function (h, i) {
      if (h) obj[h] = values[r][i];
      if (values[r][i] !== "" && values[r][i] !== null) empty = false;
    });
    if (!empty) rows.push(obj);
  }
  return { sheet: sheet, head: head, rows: rows };
}

function appendObject(tab, obj) {
  tab.sheet.appendRow(tab.head.map(function (h) { return obj[h] !== undefined ? obj[h] : ""; }));
}

function toIso(v) {
  if (v instanceof Date) return v.toISOString();
  return v === null || v === undefined ? "" : String(v);
}

function toDate(v) {
  if (v instanceof Date) return v;
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function toNumber(v) {
  if (typeof v === "number") return v;
  const n = parseFloat(String(v || "").replace(/[$,%\s]/g, ""));
  return isNaN(n) ? null : n;
}

function toRate(v) {
  const n = toNumber(v);
  if (n === null) return null;
  return n > 1 ? n / 100 : n; // accept "30" or "0.30"
}

function readSettings(ss) {
  const sheet = ensureSheet(ss, PARTNER_TABS.SETTINGS, ["Key", "Value", "Description"]);
  const values = sheet.getDataRange().getValues();
  const map = {};
  for (let r = 1; r < values.length; r++) map[values[r][0]] = values[r][1];
  SETTING_DEFAULTS.forEach(function (d) {
    if (map[d[0]] === undefined || map[d[0]] === "") {
      sheet.appendRow(d);
      map[d[0]] = d[1];
    }
  });
  return {
    firstRate: toRate(map.first_period_rate),
    firstDays: toNumber(map.first_period_days),
    afterRate: toRate(map.after_rate),
    protectionDays: toNumber(map.protection_days)
  };
}

function findPartner(ss, predicate) {
  const tab = readTab(ss, PARTNER_TABS.PARTNERS, PARTNER_COLS);
  for (let i = 0; i < tab.rows.length; i++) if (predicate(tab.rows[i])) return tab.rows[i];
  return null;
}

function publicPartner(p) {
  return {
    code: String(p["Partner Code"]),
    name: String(p["Name"]),
    email: String(p["Email"]),
    phone: String(p["Phone"]),
    company: String(p["Company"]),
    status: String(p["Status"] || "Pending"),
    signedUp: toIso(p["Signed Up"]),
    w9Received: String(p["W-9 Received"] || "")
  };
}

/* ---------- actions ---------- */

function partnerSignup(ss, data) {
  const email = String(data.email || "").trim().toLowerCase();
  if (!email || !data.name || !data.passwordHash) return { success: false, error: "Missing fields" };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const tab = readTab(ss, PARTNER_TABS.PARTNERS, PARTNER_COLS);
    const exists = tab.rows.some(function (p) { return String(p["Email"]).toLowerCase() === email; });
    if (exists) return { success: false, error: "An account with this email already exists." };

    const codes = {};
    tab.rows.forEach(function (p) { codes[String(p["Partner Code"])] = true; });
    const base = String(data.name).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) || "A3";
    let code;
    do {
      code = base + "-" + Math.floor(1000 + Math.random() * 9000);
    } while (codes[code]);

    let w9Link = "";
    if (data.w9 && data.w9.base64) {
      w9Link = saveW9(data.w9, code, data.name);
    }

    appendObject(tab, {
      "Partner Code": code,
      "Name": data.name,
      "Email": email,
      "Phone": data.phone || "",
      "Company": data.company || "",
      "Status": "Pending",
      "Signed Up": new Date(),
      "W-9 Received": w9Link ? "Uploaded - verify" : "No",
      "W-9 File": w9Link,
      "Agreement Version": data.agreementVersion || "",
      "Agreement Signed Name": data.signature || "",
      "Agreement Accepted At": data.agreementVersion ? new Date() : "",
      "Payout Method": data.payoutMethod || "",
      "Payout Details": data.payoutDetails || "",
      "Password Hash": data.passwordHash
    });

    try {
      MailApp.sendEmail({
        to: "sales@a3pallet.com",
        subject: "[Partner Sign-up] " + data.name + " (" + code + ")",
        body: "New sales partner sign-up waiting for approval.\n\n" +
          "Name: " + data.name + "\nEmail: " + email + "\nPhone: " + (data.phone || "") +
          "\nCompany: " + (data.company || "") + "\nPartner Code: " + code +
          "\n\nW-9: " + (w9Link || "not uploaded") +
          "\nAgreement: " + (data.agreementVersion || "-") + " signed as \"" + (data.signature || "") + "\"" +
          "\nPayout: " + (data.payoutMethod || "-") +
          "\n\nCheck the W-9, then set W-9 Received to \"Yes\" and Status to \"Active\" on the Partners tab."
      });
    } catch (e) {
      console.error("Partner signup email failed: " + e);
    }

    return { success: true, partner: { code: code, status: "Pending" } };
  } finally {
    lock.releaseLock();
  }
}

/** Saves a partner's W-9 into a "Partner W-9s" folder inside the upload folder. Keep that folder private. */
function saveW9(fileObj, code, name) {
  const parent = DriveApp.getFolderById(CONFIG.UPLOAD_FOLDER_ID);
  const it = parent.getFoldersByName(PARTNER_W9_FOLDER_NAME);
  const folder = it.hasNext() ? it.next() : parent.createFolder(PARTNER_W9_FOLDER_NAME);
  const ext = String(fileObj.name || "").split(".").pop() || "pdf";
  const blob = Utilities.newBlob(
    Utilities.base64Decode(fileObj.base64),
    fileObj.mimeType || "application/pdf",
    "W-9 " + code + " " + name + "." + ext
  );
  return folder.createFile(blob).getUrl();
}

function partnerGetByEmail(ss, data) {
  const email = String(data.email || "").trim().toLowerCase();
  const p = findPartner(ss, function (row) { return String(row["Email"]).toLowerCase() === email; });
  if (!p) return { success: true, partner: null };
  const out = publicPartner(p);
  out.passwordHash = String(p["Password Hash"] || "");
  return { success: true, partner: out };
}

function partnerDashboard(ss, data) {
  const code = cleanPartnerCode(data.code);
  const p = findPartner(ss, function (row) { return String(row["Partner Code"]) === code; });
  if (!p) return { success: false, error: "Partner not found" };

  const settings = readSettings(ss);
  recalcCommissions(ss, settings);

  const referrals = readTab(ss, PARTNER_TABS.REFERRALS, REFERRAL_COLS).rows
    .filter(function (r) { return String(r["Partner Code"]) === code; })
    .map(function (r) {
      return {
        id: String(r["Referral ID"]),
        company: String(r["Customer Company"]),
        contactName: String(r["Contact Name"]),
        source: String(r["Source"]),
        status: String(r["Status"]),
        registeredAt: toIso(r["Registered At"]),
        protectedUntil: toIso(r["Protected Until"])
      };
    });

  const commissions = readTab(ss, PARTNER_TABS.COMMISSIONS, COMMISSION_COLS).rows
    .filter(function (r) { return String(r["Partner Code"]) === code; })
    .map(function (r) {
      return {
        id: String(r["Commission ID"]),
        company: String(r["Customer Company"]),
        orderNumber: String(r["Invoice / Order #"]),
        orderDate: toIso(r["Order Date"]),
        orderAmount: toNumber(r["Order Amount"]),
        rate: toRate(r["Rate"]),
        commission: toNumber(r["Commission"]),
        status: String(r["Status"]),
        customerPaidDate: toIso(r["Customer Paid Date"]),
        paidDate: toIso(r["Commission Paid Date"])
      };
    });

  return {
    success: true,
    partner: publicPartner(p),
    settings: settings,
    referrals: referrals,
    commissions: commissions
  };
}

function partnerAddReferral(ss, data) {
  const code = cleanPartnerCode(data.code);
  const p = findPartner(ss, function (row) { return String(row["Partner Code"]) === code; });
  if (!p) return { success: false, error: "Partner not found" };
  if (String(p["Status"]).toLowerCase() !== "active") {
    return { success: false, error: "Your partner account is waiting for approval." };
  }
  if (!data.company) return { success: false, error: "Customer company is required." };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const result = createReferral(ss, {
      code: code,
      company: data.company,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      notes: data.notes,
      source: "Registered"
    });
    return result;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Creates a referral unless another partner already holds this customer.
 * A customer stays with a partner while its protection period runs, and forever
 * once it has an order on the Commissions tab (Status "Won").
 */
function createReferral(ss, r) {
  const settings = readSettings(ss);
  const tab = readTab(ss, PARTNER_TABS.REFERRALS, REFERRAL_COLS);
  const key = normalizeCompany(r.company);
  const now = new Date();

  for (let i = 0; i < tab.rows.length; i++) {
    const row = tab.rows[i];
    if (normalizeCompany(row["Customer Company"]) !== key) continue;
    const status = String(row["Status"]).toLowerCase();
    if (status === "lost" || status === "released") continue;
    const until = toDate(row["Protected Until"]);
    const held = status === "won" || (until && until > now);
    if (!held) continue;
    if (String(row["Partner Code"]) === r.code) {
      return { success: false, error: "You have already registered this customer." };
    }
    return { success: false, error: "This customer is already registered by another partner. Contact A3 Pallet if you think this is wrong." };
  }

  const until = new Date(now.getTime() + settings.protectionDays * 86400000);
  const id = "R-" + Utilities.formatDate(now, "America/New_York", "yyMMdd") + "-" + Math.floor(1000 + Math.random() * 9000);
  appendObject(tab, {
    "Referral ID": id,
    "Partner Code": r.code,
    "Customer Company": r.company,
    "Contact Name": r.contactName || "",
    "Contact Email": r.contactEmail || "",
    "Contact Phone": r.contactPhone || "",
    "Source": r.source,
    "Status": "Registered",
    "Registered At": now,
    "Protected Until": until,
    "Notes": r.notes || ""
  });
  return { success: true, referral: { id: id, protectedUntil: until.toISOString() } };
}

/** Called from the quote forms: a visitor who came in through a partner link. */
function recordLinkReferral(ss, data) {
  const code = cleanPartnerCode(data.ref);
  if (!code || !data.company) return;
  try {
    const p = findPartner(ss, function (row) { return String(row["Partner Code"]) === code; });
    if (!p || String(p["Status"]).toLowerCase() !== "active") return;
    createReferral(ss, {
      code: code,
      company: data.company,
      contactName: data.name,
      contactEmail: data.email,
      contactPhone: data.phone,
      notes: "Quote request via partner link",
      source: "Link"
    });
  } catch (e) {
    console.error("Link referral failed: " + e);
  }
}

/**
 * Fills Rate, Commission and Status on the Commissions tab.
 * Rate: first_period_rate while the order date is within first_period_days of the
 * customer's first order (per partner + customer), after_rate afterwards.
 * Rate Override wins when filled. Commission = (Commission Base or Order Amount) x Rate.
 */
function recalcCommissions(ss, settings) {
  settings = settings || readSettings(ss);
  const tab = readTab(ss, PARTNER_TABS.COMMISSIONS, COMMISSION_COLS);
  const col = {};
  tab.head.forEach(function (h, i) { col[h] = i + 1; });

  const firstOrder = {};
  tab.rows.forEach(function (r) {
    const d = toDate(r["Order Date"]);
    if (!d) return;
    const k = String(r["Partner Code"]) + "|" + normalizeCompany(r["Customer Company"]);
    if (!firstOrder[k] || d < firstOrder[k]) firstOrder[k] = d;
  });

  const wonKeys = {};
  tab.rows.forEach(function (r) {
    const k = String(r["Partner Code"]) + "|" + normalizeCompany(r["Customer Company"]);
    wonKeys[k] = true;

    let id = r["Commission ID"];
    if (!id) {
      id = "C-" + r._row;
      tab.sheet.getRange(r._row, col["Commission ID"]).setValue(id);
    }

    const orderDate = toDate(r["Order Date"]);
    let rate = toRate(r["Rate Override"]);
    if (rate === null && orderDate && firstOrder[k]) {
      const days = (orderDate - firstOrder[k]) / 86400000;
      rate = days < settings.firstDays ? settings.firstRate : settings.afterRate;
    }
    const base = toNumber(r["Commission Base"]) !== null ? toNumber(r["Commission Base"]) : toNumber(r["Order Amount"]);
    const commission = rate !== null && base !== null ? Math.round(base * rate * 100) / 100 : "";

    let status = "Pending - awaiting customer payment";
    if (r["Commission Paid Date"]) status = "Paid";
    else if (r["Customer Paid Date"]) status = "Payable";

    if (rate !== null && toRate(r["Rate"]) !== rate) tab.sheet.getRange(r._row, col["Rate"]).setValue(rate).setNumberFormat("0%");
    if (toNumber(r["Commission"]) !== commission) tab.sheet.getRange(r._row, col["Commission"]).setValue(commission).setNumberFormat("$#,##0.00");
    if (String(r["Status"]) !== status) tab.sheet.getRange(r._row, col["Status"]).setValue(status);
  });

  // Mark referrals with at least one order as Won, so the customer stays with that partner
  const refTab = readTab(ss, PARTNER_TABS.REFERRALS, REFERRAL_COLS);
  const statusCol = refTab.head.indexOf("Status") + 1;
  refTab.rows.forEach(function (r) {
    const k = String(r["Partner Code"]) + "|" + normalizeCompany(r["Customer Company"]);
    if (wonKeys[k] && String(r["Status"]) !== "Won") refTab.sheet.getRange(r._row, statusCol).setValue("Won");
  });
}

/** Adds a "Partners" menu to the spreadsheet so you can recalculate by hand. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Partners")
    .addItem("Recalculate commissions", "recalcCommissionsFromMenu")
    .addItem("Create partner tabs", "setupPartnerTabs")
    .addToUi();
}

function recalcCommissionsFromMenu() {
  recalcCommissions(SpreadsheetApp.getActive());
}

function setupPartnerTabs() {
  const ss = SpreadsheetApp.openById(CONFIG.MASTER_LOG_SHEET_ID);
  ensureSheet(ss, PARTNER_TABS.PARTNERS, PARTNER_COLS);
  ensureSheet(ss, PARTNER_TABS.REFERRALS, REFERRAL_COLS);
  ensureSheet(ss, PARTNER_TABS.COMMISSIONS, COMMISSION_COLS);
  readSettings(ss);
}

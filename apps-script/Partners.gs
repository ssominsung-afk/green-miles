/* =====================================================================
 * A3 PALLET - PARTNER COMMISSION PORTAL (standalone Apps Script project)
 * ---------------------------------------------------------------------
 * Deployed as its own web app, separate from the lead-intake script, and
 * called only by the website's server (a3pallet.com/api/partners/*).
 * It reads and writes partner tabs in the lead spreadsheet below.
 *
 * Tabs (created automatically on first use):
 *   Partners          - one row per sales partner. Set Status to "Active" to approve.
 *   Referrals         - customers each partner brought in (via link or registered by hand).
 *   Commissions       - YOU enter one row per invoice/order from a referred customer.
 *                       Rate, Commission and Status are filled in automatically.
 *   Partner Settings  - commission rates and the lead protection period.
 *
 * Setup: run setupPartnerTabs once (creates the tabs and a PARTNER_API_SECRET
 *        script property and logs it), then Deploy > Web app (Execute as: Me,
 *        Who has access: Anyone). In Vercel set PARTNER_API_SECRET to the logged
 *        secret and PARTNER_CRM_URL to the web app's /exec URL.
 * ===================================================================== */

const PARTNER_CONFIG = {
  SPREADSHEET_ID: "1X8GsM1HB97hlrJI6qJ3pCWfdcGMkNiUSTT48RGO5F3A", // lead sheet (Standard Orders / Custom Quotes)
  NOTIFY_EMAIL: "sales@a3pallet.com"
};

const PARTNER_TABS = {
  PARTNERS: "Partners",
  REFERRALS: "Referrals",
  COMMISSIONS: "Commissions",
  SETTINGS: "Partner Settings"
};

const PARTNER_COLS = [
  "Partner Code", "Name", "Email", "Phone", "Company", "Status",
  "Signed Up", "W-9 Received", "W-9 File", "Agreement Version", "Agreement Signed Name",
  "Agreement Accepted At", "Payout Method", "Payout Details", "Admin Notes", "Password Hash",
  "Agreement IP"
];

const PARTNER_W9_FOLDER_NAME = "Partner W-9s";

const REFERRAL_COLS = [
  "Referral ID", "Partner Code", "Customer Company", "Contact Name", "Contact Email",
  "Contact Phone", "Source", "Status", "Registered At", "Protected Until", "Notes"
];

const COMMISSION_COLS = [
  "Commission ID", "Partner Code", "Customer Company", "Invoice / Order #", "Order Date",
  "Order Amount", "Gross Profit", "Customer Paid Date", "Rate Override",
  "Rate", "Commission", "Status", "Commission Paid Date", "Notes"
];

// Old header -> renamed on existing tabs the next time the tab is read.
const RENAMED_HEADERS = { "Gross Profit": "Commission Base" };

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
    case "partner_link_referral": recordLinkReferral(ss, data); return { success: true };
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
      "Password Hash": data.passwordHash,
      "Agreement IP": data.signerIp || ""
    });

    try {
      MailApp.sendEmail({
        to: PARTNER_CONFIG.NOTIFY_EMAIL,
        subject: "[Partner Sign-up] " + data.name + " (" + code + ")",
        body: "New sales partner sign-up waiting for approval.\n\n" +
          "Name: " + data.name + "\nEmail: " + email + "\nPhone: " + (data.phone || "") +
          "\nCompany: " + (data.company || "") +
          "\nPartner Code: " + code +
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

/** Saves a partner's W-9 into a private "Partner W-9s" folder in the script owner's My Drive. */
function saveW9(fileObj, code, name) {
  const it = DriveApp.getFoldersByName(PARTNER_W9_FOLDER_NAME);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(PARTNER_W9_FOLDER_NAME);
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
        grossProfit: toNumber(r["Gross Profit"]),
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
 * Rate Override wins when filled. Commission = Gross Profit x Rate.
 * Gross Profit is filled in by A3 (amount paid excl. tax, minus cost of goods, freight/delivery,
 * discounts and refunds). Until it is filled, Commission stays blank.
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
    const profit = toNumber(r["Gross Profit"]);
    const commission = rate !== null && profit !== null ? Math.round(Math.max(profit, 0) * rate * 100) / 100 : "";

    let status = "Pending - awaiting customer payment";
    if (r["Commission Paid Date"]) status = "Paid";
    else if (r["Customer Paid Date"] && commission === "") status = "Pending - profit being calculated";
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

/**
 * Run once from the editor: creates the partner tabs and, if missing, a random
 * PARTNER_API_SECRET script property. Copy the logged secret into Vercel.
 */
function setupPartnerTabs() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("PARTNER_API_SECRET")) {
    props.setProperty("PARTNER_API_SECRET", Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, ""));
  }
  console.log("PARTNER_API_SECRET: " + props.getProperty("PARTNER_API_SECRET"));
  const ss = SpreadsheetApp.openById(PARTNER_CONFIG.SPREADSHEET_ID);
  ensureSheet(ss, PARTNER_TABS.PARTNERS, PARTNER_COLS);
  ensureSheet(ss, PARTNER_TABS.REFERRALS, REFERRAL_COLS);
  ensureSheet(ss, PARTNER_TABS.COMMISSIONS, COMMISSION_COLS);
  readSettings(ss);
}

/** Run from the editor any time to refresh Rate / Commission / Status on the Commissions tab. */
function recalcCommissionsNow() {
  recalcCommissions(SpreadsheetApp.openById(PARTNER_CONFIG.SPREADSHEET_ID));
}

/* ---------- web app entry point ---------- */

function doGet() {
  return ContentService.createTextOutput("A3 Partner API online");
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty("PARTNER_API_SECRET");
    if (!secret || data.secret !== secret) return partnerJson({ success: false, error: "403 Unauthorized" });
    const ss = SpreadsheetApp.openById(PARTNER_CONFIG.SPREADSHEET_ID);
    return partnerJson(handlePartnerRequest(ss, data));
  } catch (err) {
    console.error("Partner API error: " + err);
    return partnerJson({ success: false, error: String(err) });
  }
}

function partnerJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ensureSheet(ss, tabName, headers) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  } else {
    const lastCol = Math.max(sheet.getLastColumn(), 1);
    const existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    headers.forEach(function (h, i) {
      const renamedFrom = RENAMED_HEADERS[h];
      if (!existing[i] || (renamedFrom && existing[i] === renamedFrom)) sheet.getRange(1, i + 1).setValue(h).setFontWeight("bold");
    });
  }
  return sheet;
}

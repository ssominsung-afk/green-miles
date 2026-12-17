// Partner agreement shown at sign-up. Bump AGREEMENT_VERSION whenever the text changes;
// the version each partner accepted is stored on the Partners tab.
// NOTE: draft terms — have them reviewed before relying on them.

export const AGREEMENT_VERSION = "2026-12-v1";

export const AGREEMENT_TITLE = "A3 Pallet Independent Sales Partner Agreement";

export const AGREEMENT_SECTIONS: { heading: string; body: string }[] = [
    {
        heading: "1. Independent contractor",
        body: "You are an independent contractor, not an employee, agent or partner of A3 Pallet LLC (\"A3 Pallet\"). You set your own hours and methods, pay your own expenses and taxes, and A3 Pallet will issue you a Form 1099 where required. You may not sign contracts, quote prices or make promises on behalf of A3 Pallet.",
    },
    {
        heading: "2. Commission rates",
        body: "For each customer you refer, you earn 30% commission on that customer's orders during the first 12 months from the customer's first order date, and 15% on that customer's orders after that, for as long as this agreement is in effect. Commission is calculated on the amount A3 Pallet designates as the commission base for each order (normally the invoiced order amount, excluding taxes, freight pass-through and refunds).",
    },
    {
        heading: "3. When commission is paid",
        body: "Commission is earned only after A3 Pallet has received full payment from the customer. Earned commission is paid on A3 Pallet's next regular payout cycle. If a customer payment is refunded, charged back or not collected, the related commission is not owed and may be deducted from future commissions.",
    },
    {
        heading: "4. Registering customers",
        body: "A customer counts as your referral when they request a quote through your partner link, or when you register them in the partner portal before anyone else does. A registration is protected for 90 days; once the customer places an order it stays yours. A3 Pallet decides any dispute about who referred a customer, and existing A3 Pallet customers are not eligible.",
    },
    {
        heading: "5. Required documents",
        body: "Before any commission is paid you must provide a completed, signed IRS Form W-9 and your payout details. A3 Pallet may hold payments until these are received and verified.",
    },
    {
        heading: "6. Conduct",
        body: "You will represent A3 Pallet honestly, follow applicable laws (including anti-spam and telemarketing rules), and keep pricing and customer information confidential.",
    },
    {
        heading: "7. Ending the agreement",
        body: "Either party may end this agreement at any time by written notice (email is fine). Commission on orders that were placed before the end date and later paid by the customer will still be paid. A3 Pallet may update these terms with notice; continuing to refer customers after an update means you accept it.",
    },
];

export const PAYOUT_METHODS = ["ACH direct deposit", "Check by mail", "Zelle"] as const;

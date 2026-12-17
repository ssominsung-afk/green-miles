// Partner agreement shown at sign-up. Bump AGREEMENT_VERSION whenever the text changes;
// the version each partner accepted is stored on the Partners tab.
// NOTE: draft terms — have them reviewed before relying on them.

export const AGREEMENT_VERSION = "2026-12-v4";

export const AGREEMENT_TITLE = "A3 Pallet Independent Sales Partner Agreement";

export const AGREEMENT_SECTIONS: { heading: string; body: string }[] = [
    {
        heading: "1. Independent contractor",
        body: "You are an independent contractor, not an employee, agent or partner of A3 Pallet LLC (\"A3 Pallet\"). You set your own hours and methods, pay your own expenses and taxes, and A3 Pallet will issue you a Form 1099 where required. You may not sign contracts, quote prices or make promises on behalf of A3 Pallet.",
    },
    {
        heading: "2. Commission rates",
        body: "For each customer you refer, you earn commission equal to 30% of A3 Pallet's gross profit on that customer's orders during the first 12 months from the customer's first order date, and 15% of A3 Pallet's gross profit on that customer's orders after that, for as long as this agreement is in effect. \"Gross profit\" for an order means the amount the customer actually pays A3 Pallet for that order, excluding sales tax, minus A3 Pallet's cost of the order, including the cost of pallets, materials and labor, freight and delivery, and any discounts, credits, refunds or chargebacks. A3 Pallet calculates gross profit from its own records, and the gross profit used for each order is shown in your partner dashboard. Commission is not a percentage of the invoice total. If an order's gross profit is zero or negative, no commission is earned on that order, and a loss on one order is never paid out or charged to you.",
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
        heading: "5. Conflicts of interest",
        body: "No commission is earned on orders from (a) your current employer or any company you work for or represent as an employee, officer or purchasing agent, or (b) a company owned or controlled by you or a member of your family, unless that company has agreed in writing, signed by an authorized officer other than you, that you may receive commission from A3 Pallet. You may not offer or pass any part of your commission to a customer's employee. If A3 Pallet learns an order falls under this section, the commission is not owed and any amount already paid must be returned.",
    },
    {
        heading: "6. Required documents",
        body: "Before any commission is paid you must provide a completed, signed IRS Form W-9 and your payout details. A3 Pallet may hold payments until these are received and verified.",
    },
    {
        heading: "7. Conduct",
        body: "You will represent A3 Pallet honestly, follow applicable laws (including anti-spam and telemarketing rules), and keep pricing and customer information confidential.",
    },
    {
        heading: "8. Ending the agreement",
        body: "Either party may end this agreement at any time by written notice (email is fine). Commission on orders that were placed before the end date and later paid by the customer will still be paid. A3 Pallet may update these terms with notice; continuing to refer customers after an update means you accept it.",
    },
];

// Records kept for each signature: typed name, "I agree" checkbox, timestamp, IP address and agreement version.

export const PAYOUT_METHODS = ["ACH direct deposit", "Zelle"] as const;

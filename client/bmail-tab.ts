// The B-Mail tab (roadmap A776; founder 2026-12-01: "3: approve B-Agreement tab and B-Mail tab", build 2026-12-02: "do all per your
// recommendation"). Pure, so scripts/check-bmail-tab.mjs runs it in node: which menu area a page lights, what /b-mail shows, the words of
// its empty state, and how a pasted check link becomes the fragment the check already reads.
// ⛔ The page checks ONE mail the reader holds: never a count, a list or a search of mails, and never "none found".
// ⛔ Nothing here reaches the network, the address bar or history: the pasted link is handed to the check as text (app.ts bmailPage).

/** The menu item a page lights (its `data-nav`). /b-mail is its own tab; before A776 it lit B-Origin. */
export function areaOf(r: { name: string; src?: string }, log: string): string {
    if (r.name === "unknown") return "";
    if (r.name === "bmail") return "bmail";
    if (r.name === "agreement") return "agreement";
    if (r.name === "bstudio") return "bstudio";
    if (r.name === "ledger") return "ledger";
    if (r.name === "legal" || r.name === "legalVersion") return "legal";
    if (r.name === "corpus" || r.name === "doc" || (r.name === "view" && !(r.src ?? "").startsWith(log))) return "corpus";
    return "origin";
}

/** What /b-mail shows for a fragment: the empty state only when there is no fragment at all; a fragment that holds no B-Mail keeps the
 *  failure row (a broken link is not an empty tab); anything else is checked. `text` is what the fragment's `m` decoded to. */
export function bmailState(fragment: string, text: string): "empty" | "no-bmail" | "mail" {
    if (fragment === "") return "empty";
    return text.startsWith("b-mail/v1\n") ? "mail" : "no-bmail";
}

/** The fragment to hold when the address gains one (A776 (5), 2026-12-02): a check link pasted into the address bar on /b-mail changes
 *  only the fragment, which never reloads the page. Only on /b-mail; anywhere else (/origin#find=…) it is not ours, so "". */
export function hashToHold(pathname: string, hash: string): string {
    return pathname.replace(/\/+$/, "") === "/b-mail" && hash.length > 1 ? hash.slice(1) : "";
}

/** A pasted check link, the full https://explorer.333.eco/b-mail#… or only its fragment, as the fragment the check reads. Whitespace is
 *  dropped first (a mail app may wrap a long link; base64url holds none). */
export function fragmentOf(pasted: string): string {
    const s = pasted.replace(/\s+/g, ""), at = s.indexOf("#");
    return at >= 0 ? s.slice(at + 1) : s;
}

/** The empty state's words, [English, Khmer]. "Open it from the emblem in the mail." and "Check" are already this site's, Khmer
 *  included; the rest is our draft Khmer, for a native reader's review. ⛔ No "never sent anywhere" line (ruled 2026-12-02): a check whose
 *  link carries a proof asks 333.eco about the signed-as name, and the page after a check carries the honest fine print. */
export const EMPTY_WORDS = {
    title: ["Check a B-Mail", "ពិនិត្យ B-Mail មួយ"],
    lede: ["A signed mail carries a link to its check. Open it from the emblem in the mail, or paste the link here.", "សំបុត្រដែលបានចុះហត្ថលេខាមានតំណទៅកាន់ការពិនិត្យរបស់វា។ សូមបើកវាពីនិមិត្តសញ្ញានៅក្នុងសំបុត្រ ឬបិទភ្ជាប់តំណនៅទីនេះ។"],
    field: ["The link from the mail", "តំណពីសំបុត្រ"],
    button: ["Check", "ពិនិត្យ"],
} as const satisfies Record<string, readonly [string, string]>;

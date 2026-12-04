// The B-Agreement tab's rules (roadmap A616 M4b; founder 2026-12-04: "build Explorer's B-Agreement tab"). Pure, so scripts/check-agreement-tab.mjs
// runs it in node: what a link's fragment holds, which fragment the address bar may hand over, and how the check's CODES become lines.
// ⛔ The page checks ONE agreement the reader holds: never a count, a list or an index of agreements, and never "none found".
// ⛔ A line says what its code says and no more. A check that could not run says so ("unavailable") and is never read as fine (guard 8).
// ⛔ Nothing here reaches the network, the address bar or history (the same rule as bmail-tab.ts).
import { WORDS, type Key } from "./agreement-words";

/** What a link's fragment holds, read as the composer reads it (agreement.333.eco client/fragment.ts readHanded, its `s`, `p1`, `p2`).
 *  `unpack` turns a proof as the link writes it (base64url of the JSON, or Sign's compact form) into the JSON string; it throws on neither.
 *  A proof that can't be unpacked is named in `badProofs`, never half-read: the check then has no proof for that party. */
export type Handed = { kind: "none" } | { kind: "bad" } | { kind: "agreement"; statement: string; proofs: unknown[]; badProofs: number[] };
const MAX = 200_000; // as Sign's page and the composer: the format sets none

export function unb64u(s: string): Uint8Array {
    if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("not base64url");
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

export function handedOf(fragment: string, unpack: (t: string) => string): Handed {
    if (!fragment) return { kind: "none" };
    if (fragment.length > MAX * 2) return { kind: "bad" };
    try {
        const q = new URLSearchParams(fragment), keys = [...q.keys()];
        if (keys[0] !== "s" || keys.some((k) => !["s", "p1", "p2"].includes(k)) || new Set(keys).size !== keys.length) return { kind: "bad" };
        const bytes = unb64u(q.get("s") ?? "");
        if (!bytes.length || bytes.length > MAX) return { kind: "bad" };
        const statement = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
        const proofs: unknown[] = [], badProofs: number[] = [];
        for (const [n, k] of ["p1", "p2"].entries()) {
            const v = q.get(k);
            if (v === null) continue;
            try { const j = JSON.parse(unpack(v)); if (!j || typeof j !== "object" || Array.isArray(j)) throw 0; proofs.push(j); } catch { badProofs.push(n + 1); }
        }
        return { kind: "agreement", statement, proofs, badProofs };
    } catch { return { kind: "bad" }; }
}

type Say = (k: Key, ...a: (string | number)[]) => string;
/** The words of one language, with {0}, {1}… filled in. */
export const sayIn = (lang: "en" | "km"): Say => (k, ...a) => WORDS[lang][k].replace(/\{(\d+)\}/g, (_, i) => String(a[Number(i)]));

export interface Row { ok: boolean | null; title: string; detail?: string }
interface PartyRow { i: number; name: string; record: number | null; confirmed: boolean | null; why: string | null }
export interface Report {
    sha256?: string; finding: string; findings: string[]; why?: string; parties: PartyRow[];
    offer?: { party: number; record: number } | null; acceptance?: { party: number; record: number; inTime: boolean | null } | null; withdrawal?: { record: number; target: number } | null;
    also: { finding: string; [k: string]: unknown }[]; notChecked: { item: string; party?: number; tag?: string; signer?: string; why?: string; amends?: string }[];
}
export interface Parsed { parties: { i: number; id: string; legalName: string; signer?: string; signerLegalName?: string; role?: string }[] }

const WHY: Record<string, Key> = { "no-proof": "n_noproof", "opening-failed": "n_openfail", "key-not-listed": "x_nc_p", "before-listing": "n_before", "removed-before": "n_removed", "name-differs": "n_name_differs", "bad-time": "n_bad_time" };

/** The lines for a report, in the order the check gave its findings. `num` writes a record number as the page writes numbers. */
export function rowsOf(r: Report, parsed: Parsed | null, w: Say, num: (n: number) => string): Row[] {
    const out: Row[] = [];
    const P = (i: number) => (parsed?.parties[i - 1] ? `${parsed.parties[i - 1].id} ${parsed.parties[i - 1].legalName}` : "");
    const rec = (i: number) => r.parties.find((p) => p.i === i)?.record ?? null;
    const R = (i: number) => num(rec(i) ?? -1);
    const offerer = r.offer?.party ?? r.parties.find((p) => p.record !== null)?.i ?? 1, other = offerer === 1 ? 2 : 1;
    for (const f of r.findings) {
        if (f === "both-pressed") out.push({ ok: true, title: w("r_both", P(1), R(1), P(2), R(2)) });
        else if (f === "offer-only") out.push({ ok: null, title: w("r_offer", P(offerer), R(offerer), P(other)) });
        else if (f === "withdrawn-before-second") out.push({ ok: null, title: w("r_withdrawn", P(offerer), num(r.withdrawal?.record ?? -1), P(other)) });
        else if (f === "lapsed") out.push({ ok: null, title: w("r_lapsed", P(offerer), P(r.acceptance?.party ?? other)) });
        else if (f === "not-confirmed") {
            for (const p of r.parties.filter((x) => x.record !== null && x.confirmed !== true)) out.push({ ok: null, title: w("r_notconf", p.name), detail: p.why && WHY[p.why] ? w(WHY[p.why]) : w("x_nc_p") });
        } else if (f === "one-signer") out.push({ ok: false, title: w("r_same") });
        else if (f === "unreadable") out.push({ ok: false, title: w("r_parse") });
        else if (f === "unavailable") out.push({ ok: null, title: w("r_down"), detail: w("x_down_p") });
        else if (f === "no-press") out.push({ ok: null, title: w("n_nopress_h"), detail: w("n_nopress_p") });
        else out.push({ ok: null, title: w("n_more", f) });
    }
    for (const a of r.also) {
        if (a.finding === "withdrawal-after-both") out.push({ ok: null, title: w("n_wafter", num(Number(a.record))) });
        else out.push({ ok: null, title: w("n_more", String(a.finding)) });
    }
    for (const c of r.notChecked) {
        if (c.item === "signer-list") {
            const p = parsed?.parties[(c.party ?? 1) - 1];
            out.push({ ok: null, title: w("n_signer", c.tag ?? "", `${c.signer ?? ""} ${p?.signerLegalName ?? ""}`.trim(), p?.role ?? "", c.signer ?? "", w("n_signer_not")) });
        } else if (c.item === "amendment") out.push({ ok: null, title: w("n_amend") });
        else out.push({ ok: null, title: w("n_unchecked", c.item) });
    }
    // The link carries only the text and the two proofs, so no end or notice was handed to the check: said once, so that a missing "ended"
    // line is never read as "not ended". Not when the check could not run, or could not read the text: there it would say too much.
    if (!r.findings.some((f) => f === "unavailable" || f === "unreadable")) out.push({ ok: null, title: w("n_ends") });
    return out;
}

/** Every line of the tab that is words: the scripts/check-agreement-tab.mjs word rules read these (and the page's own strings in app code). */
export const ALL_WORDS: readonly [string, string][] = Object.keys(WORDS.en).map((k) => [WORDS.en[k as Key], WORDS.km[k as Key]]);

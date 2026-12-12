/**
 * The B-Studio tab's checks (roadmap A801 M2 slice 5; founder 2026-12-11: "should we add a new nav menu tab to B-Explorer too?" → built with
 * the daily draw): one day's order in B-Studio's search, checked away from the host that serves it. The list comes from the PUBLIC
 * repository thonly/b-studio-order (its exact bytes, three authorities' tokens on them, an OpenTimestamps proof), the number from drand's own
 * server, and the order is drawn again here with the published B-Called v2 package. Only then is it compared with what thonly.com states.
 *
 * ⛔ A tick means it was checked here just now. "Fixed before the number" is ticked only by a token over THESE bytes whose time is earlier
 *   than the round's own time: a token that checks but is later shows nothing about the draw, and says so.
 * ⛔ A timestamp never shows a list was the ONLY one, so the list's round and salt must follow from its date (the repository's README, "The
 *   rule"): a list whose round or salt was chosen fails, whatever its tokens say.
 * ⛔ Never a name, never how many: the page says whether the order holds, and links the list itself.
 * ⭐ Its own reading of the rule, over the package alone: no code is shared with thonly.com, so one mistake there isn't repeated here
 *   (scripts/check-studio.mjs holds both to the same known answer).
 * ⭐ Pure: no DOM, and the network only through what it is handed.
 */
import { QUICKNET, randomnessMatchesSignature, roundTime, verify, type DrawInput } from "@333eco/primitives/b-called/v2";
import { anchorOf, hex, manifestTokens, otsDigest, sha256 } from "./proofs";

/** Pinned here, never read from a list or from thonly.com. */
export const REPO = "thonly/b-studio-order", RAW = `https://raw.githubusercontent.com/${REPO}/main/`, BLOB = `https://github.com/${REPO}/blob/main/`;
export const SITE = "https://thonly.com", DRAND = `https://api.drand.sh/${QUICKNET.hash}/public/`;
export const pathOf = (day: string) => `days/${day.slice(0, 4)}/${day}.json`;
export const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
export const dayBeside = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 864e5).toISOString().slice(0, 10);
/** The rule's round: the first at or after 00:00 UTC that day; and when it comes out, in Unix seconds. */
export const roundOf = (day: string) => Math.ceil((Date.parse(`${day}T00:00:00Z`) / 1000 - QUICKNET.genesisTime) / QUICKNET.period) + 1;
export const numberAt = (day: string) => roundTime(QUICKNET, roundOf(day));
const saltOf = async (day: string) => hex(await sha256(new TextEncoder().encode(`b-studio/salt/v1\n${day}`)));

interface List { roster: { day: string; round: number; salt: string; network?: string; entries: { id: string; items: string[] }[] }; commitments: { entries: string | null; items: Record<string, string> } }
/** What `get` answers: the bytes, or null when the address answered but holds nothing (404). It throws when it couldn't be read. */
export type Get = (url: string) => Promise<Uint8Array | null>;
export interface Checked {
    day: string;
    list: { state: "kept"; sha: string } | { state: "absent" } | { state: "unread" } | { state: "bad" };
    /** Do its round and salt follow from its date? null when there is no list to ask. */
    rule: boolean | null;
    /** The authorities whose token over these bytes checks: before the number, and not before it. `failed`: a token is there and doesn't check. */
    signed: { before: { name: string; time: string }[]; late: { name: string; time: string }[]; failed: string[] };
    bitcoin: { state: "block"; height: number; time?: string; checked: boolean | null } | { state: "pending" | "other" | "unread" | "none" };
    number: { state: "read"; value: string } | { state: "waiting" } | { state: "unread" };
    /** The order drawn here from the list and the number: `fits` false when the list isn't the one its commitments were made for. */
    order: "drawn" | "unfit" | "waiting" | "unread";
    /** What thonly.com states for that day, against it. */
    served: "same" | "list" | "order" | "search" | "waiting" | "absent" | "unread";
}

const sorted = (xs: string[]) => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
/** The order the list and the number give, or a throw when the list doesn't fit its commitments. */
export async function drawAgain(l: List, randomness: string): Promise<string[]> {
    const { roster: r, commitments: c } = l, live = r.entries.filter((e) => e.items.length);
    if (Object.keys(c.items).length !== live.length || (c.entries === null) !== (live.length === 0)) throw new Error("the commitments are for other entries");
    if (!live.length) return [];
    const input = (drawId: string, ids: string[]): DrawInput => ({ network: QUICKNET.hash, round: r.round, salt: r.salt, form: "turn", regime: "public", previousLast: null, drawId, roster: sorted(ids) });
    const first = (await verify(c.entries!, input(`b-studio/${r.day}/entries`, live.map((e) => e.id)), randomness)).order, own = new Map<string, string[]>(), out: string[] = [];
    for (const e of live) own.set(e.id, (await verify(c.items[e.id] ?? "", input(`b-studio/${r.day}/items/${e.id}`, e.items), randomness)).order);
    for (let i = 0; i < Math.max(...live.map((e) => e.items.length)); i++) for (const id of first) { const x = own.get(id)![i]; if (x !== undefined) out.push(x); } // one from each entry in turn
    return out;
}
/** Search may leave out what is no longer offered; it may never reorder or add. */
export const keepsOrder = (shown: string[], drawn: string[]) => { let at = 0; for (const x of shown) { at = drawn.indexOf(x, at) + 1; if (at === 0) return false; } return true; };
const readList = (bytes: Uint8Array, day: string): List | null => {
    try {
        const l = JSON.parse(new TextDecoder().decode(bytes)) as List, r = l.roster;
        const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === "string");
        return r.day === day && Number.isSafeInteger(r.round) && /^[0-9a-f]{64}$/.test(r.salt) && Array.isArray(r.entries) && r.entries.every((e) => typeof e.id === "string" && strings(e.items))
            && l.commitments && typeof l.commitments.items === "object" ? l : null;
    } catch { return null; }
};
/** One value's JSON with its keys in order, so two copies compare by what they say. */
const same = (a: unknown, b: unknown) => { const s = (v: unknown): string => Array.isArray(v) ? `[${v.map(s).join()}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${s((v as Record<string, unknown>)[k])}`).join()}}` : JSON.stringify(v) ?? "null"; return s(a) === s(b); };

export async function checkDay(day: string, o: { get: Get; header: (height: number) => Promise<Uint8Array | null>; now: number }): Promise<Checked> {
    const read = (url: string) => o.get(url).catch(() => undefined), json = (b: Uint8Array) => JSON.parse(new TextDecoder().decode(b));
    const none: Checked = { day, list: { state: "unread" }, rule: null, signed: { before: [], late: [], failed: [] }, bitcoin: { state: "none" }, number: { state: "unread" }, order: "unread", served: "unread" };
    const url = RAW + pathOf(day), bytes = await read(url), at = numberAt(day), out = o.now / 1000 >= at;
    if (bytes === undefined) return none;
    if (bytes === null) return { ...none, list: { state: "absent" } };
    const list = readList(bytes, day);
    if (!list) return { ...none, list: { state: "bad" } };
    const digest = await sha256(bytes), sha = hex(digest), r = list.roster;
    const rule = r.round === roundOf(day) && (r.network ?? QUICKNET.hash) === QUICKNET.hash && r.salt === await saltOf(day);

    const tokens = await manifestTokens(url, bytes, (async (u: string) => { const b = await o.get(u); return b ? new Response(b as BufferSource) : new Response(null, { status: 404 }); }) as typeof fetch);
    const good = tokens.filter((t) => t.ok && t.time).map((t) => ({ name: t.name, time: t.time! })).sort((a, b) => Date.parse(a.time) - Date.parse(b.time)), early = (t: { time: string }) => Date.parse(t.time) / 1000 < at;
    const signed = { before: good.filter(early), late: good.filter((t) => !early(t)), failed: tokens.filter((t) => t.ok === false).map((t) => t.name) };

    const bitcoin = await (async (): Promise<Checked["bitcoin"]> => {
        const proof = await read(`${url}.ots`);
        if (!proof) return { state: proof === null ? "none" : "unread" };
        if (otsDigest(proof) !== sha) return { state: "other" };
        try { const a = await anchorOf(proof, digest, o.header); return !a.ok ? { state: "other" } : a.height === undefined ? { state: "pending" } : { state: "block", height: a.height, time: a.time, checked: a.checked }; } catch { return { state: "unread" }; }
    })();

    const number = await (async (): Promise<Checked["number"]> => {
        if (!out) return { state: "waiting" };
        try {
            const b = await read(DRAND + roundOf(day)), j = b ? json(b) : null;
            return j && j.round === roundOf(day) && /^[0-9a-f]{64}$/.test(j.randomness) && await randomnessMatchesSignature(j.randomness, j.signature) ? { state: "read", value: j.randomness } : { state: "unread" };
        } catch { return { state: "unread" }; }
    })();
    let drawn: string[] = [], order: Checked["order"] = number.state === "waiting" ? "waiting" : "unread";
    if (number.state === "read") try { drawn = await drawAgain(list, number.value); order = "drawn"; } catch { order = "unfit"; }

    const served = await (async (): Promise<Checked["served"]> => {
        const b = await read(`${SITE}/data/day/${day}.json`);
        if (!b) return b === null ? "absent" : "unread";
        try {
            const s = json(b);
            if (!same(s.roster, r) || !same(s.commitments, list.commitments)) return "list";
            if (order === "waiting") return s.order === undefined ? "waiting" : "order"; // an order before its number exists can't be the draw's
            if (order !== "drawn") return "unread";
            if (s.order === undefined) return "waiting";
            if (!same(s.order, drawn)) return "order";
            const t = await read(`${SITE}/data/today.json`);
            if (!t) return "unread";
            const now = json(t); // what search is given, when this is the day it uses
            return now.day === day && !keepsOrder(now.order, drawn) ? "search" : "same";
        } catch { return "unread"; }
    })();
    return { day, list: { state: "kept", sha }, rule, signed, bitcoin, number, order, served };
}
/** The whole finding, in one word: nothing is said to hold unless every part that makes it true was checked here just now. */
export const verdict = (c: Checked): "holds" | "fails" | "waiting" | "unknown" =>
    c.list.state === "bad" || c.rule === false || c.signed.failed.length > 0 || c.order === "unfit" || c.served === "list" || c.served === "order" || c.served === "search" || (c.list.state === "kept" && !c.signed.before.length && c.signed.late.length > 0) ? "fails"
        : c.list.state !== "kept" || !c.signed.before.length ? "unknown"
            : c.order === "waiting" ? "waiting" : c.order === "drawn" && c.served === "same" ? "holds" : "unknown";

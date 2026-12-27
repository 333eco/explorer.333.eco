/**
 * explorer.333.eco: read-only. ⭐ Everything shown is read from the public log or a public repository and checked here, in the reader's browser, so trusting this host isn't required. A check that can't run says so; it is never shown as passed.
 * ⛔ No ranking, no counters that climb, no rates. ⛔ No word about outside witnesses until they exist (A515). The gratitude ledger shows proofs only (ledger SPEC §4.4). DRAFT Khmer (ours).
 */
// @ts-expect-error the published verifier ships no types
import { auditLog, canonical, checkCheckpoint, checkOts, checkpointBody, checkReveal, checkTimestamp, checkWitnessSignature, findRecords, hashLeaf, packRecord, readEntries, treeRoot, verifyPack } from "@333eco/origin-verify";
import ledgerTrust from "./ledger-trust";
import { matchWaiting, readWaiting as readWaitingFrom } from "./waiting";
import { INVITE_HREF, SIGN_HREF, invitationFor, maySign, thankFor, thankHref, thankWords } from "./invite";
import { EMPTY, bundleEntries, decodeMemory, encodeMemory, extend, rootOf, type Edge, type Memory } from "./ledger-memory";
import { heldStamp, type Held } from "./stamped";
import { h, isKm, leg, say, short, type Kid } from "./ui";
import { fileBox, mayShow, type Received } from "./attachments";
import { EMPTY_WORDS, areaOf, bmailState, fragmentOf, hashToHold } from "./bmail-tab";
import { hashToHoldAgreement } from "./agreement-hash";
import { BY_KIND, ENROLLED, LIST_NOTE, NOTHING_REMOVED, REPORTED_BY, WHO, backed, readRevoke } from "./revoke";
import { anchorOf, headerOf, hex, manifestTokens, otsDigest, sha256, type Anchor } from "./proofs";
import * as proofs from "./proofs";
// @ts-expect-error the same
import { canvasDecoder, hashFile, phashDistance } from "@333eco/origin-verify/media";
// @ts-expect-error the same
import trust from "@333eco/origin-verify/trust";

const LOG = "https://log.333.eco/origin/", INDEX = "https://corpus.333.eco/provenance.json", PAGE = 50;
// A B-Mail's check link carries the message and its proof in the FRAGMENT. Read once, here, and cleared from the address before any
// other script runs (the analytics beacons load deferred), so no server, beacon or history entry keeps it (founder 2026-11-12).
const BMAIL_HASH = location.pathname.replace(/\/+$/, "") === "/b-mail" ? location.hash.slice(1) : "";
if (BMAIL_HASH) history.replaceState(null, "", location.pathname);
// The fragment the B-Mail check reads: the one the page opened with, or a link pasted on the tab (A776). Held here, never in the address,
// so a repaint (the language toggle) keeps the mail, and opening the tab from the menu starts it empty (nav).
let bmailHash = BMAIL_HASH, bmailRun = 0;
// A B-Agreement's check link carries the agreement and both proofs in the FRAGMENT: held and cleared exactly as the B-Mail's above, before any
// other script runs (roadmap A616 M4b). ⛔ The beacon posts the whole address, so an agreement left in it would reach a server.
const AGREEMENT_HASH = location.pathname.replace(/\/+$/, "") === "/agreement" ? location.hash.slice(1) : "";
if (AGREEMENT_HASH) history.replaceState(null, "", location.pathname);
let agreementHash = AGREEMENT_HASH, agreementRun = 0;
const view = { el: document.getElementById("view") as HTMLElement, replaceChildren(...kids: Kid[]) { this.el.replaceChildren(...(kids.filter(Boolean) as (Node | string)[])); } }; // a null handed to the DOM prints "null"
const link = (href: string, ...kids: Kid[]) => h("a", { href, ...(href.startsWith("http") ? { rel: "noopener" } : {}) }, ...kids);
const full = (s: string) => s.replace(/(.{4})/g, "$1 ").trim();
// The index carries a few dates in words ("9 June 2026"). As text they sort above every ISO date, and parsed as local time they read a day early east of UTC.
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const dayOf = (s: string | null | undefined) => {
    const iso = /^\d{4}-\d{2}-\d{2}/.exec(s ?? ""); if (iso) return iso[0];
    const w = /^(\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec((s ?? "").trim()), m = w ? MONTHS.indexOf(w[2].toLowerCase()) : -1;
    return w && m >= 0 ? `${w[3]}-${String(m + 1).padStart(2, "0")}-${w[1].padStart(2, "0")}` : "";
};
const date = (raw: string) => { const iso = /^\d{1,2} [A-Za-z]+ \d{4}$/.test(raw.trim()) ? dayOf(raw) || raw : raw; const d = new Date(iso); return isNaN(+d) ? iso : d.toLocaleDateString(document.documentElement.lang, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }); };
const when = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? iso : `${d.toLocaleString(document.documentElement.lang, { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })} UTC`; };
const n = (x: number) => x.toLocaleString(document.documentElement.lang);
const count = (x: number, one: string, many: string) => `${n(x)} ${x === 1 ? one : many}`;
const SOURCES: Record<string, [string, string]> = {
    digitalCreation: ["Made by hand on a device", "បង្កើតដោយដៃនៅលើឧបករណ៍"], digitalCapture: ["Photo or recording", "រូបថត ឬការថត"], computationalCapture: ["Photo or recording, processed by the camera", "រូបថត ឬការថត ដែលកាមេរ៉ាបានកែ"],
    negativeFilm: ["Scanned film", "ហ្វីលដែលបានស្កេន"], positiveFilm: ["Scanned film", "ហ្វីលដែលបានស្កេន"], print: ["Scanned print", "រូបបោះពុម្ពដែលបានស្កេន"], humanEdits: ["Edited by a person", "កែសម្រួលដោយមនុស្ស"], composite: ["Combined from several works", "ផ្សំពីស្នាដៃច្រើន"],
    compositeSynthetic: ["Combined, partly with AI", "ផ្សំ ដោយប្រើ AI ខ្លះ"], compositeWithTrainedAlgorithmicMedia: ["Combined, partly with AI", "ផ្សំ ដោយប្រើ AI ខ្លះ"], trainedAlgorithmicMedia: ["Made with AI", "បង្កើតដោយ AI"], algorithmicallyEnhanced: ["Enhanced by an algorithm", "កែលម្អដោយក្បួនដោះស្រាយ"], dataDrivenMedia: ["Made from data", "បង្កើតពីទិន្នន័យ"],
};
const label = (s: string) => (SOURCES[s] ? SOURCES[s][isKm() ? 1 : 0] : s);
const logGet = async (p: string) => { const r = await fetch(LOG + p); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()); };
/** A log's tile at one size (C2SP tlog-tiles): `kind` "entries" or "0" (the hash tiles), 256 a tile, the last one partial. */
const tileAt = (kind: string, t: number, width?: number) => { let s = "", v = t, first = true; do { const part = String(v % 1000).padStart(3, "0"); s = (first ? part : `x${part}/`) + s; first = false; v = Math.floor(v / 1000); } while (v > 0); return `tile/${kind}/${s}${width ? `.p/${width}` : ""}`; };
const tilesOf = (size: number, ...kinds: string[]) => kinds.flatMap((k) => { const out: string[] = []; for (let t = 0; t * 256 < size; t++) out.push(tileAt(k, t, t * 256 + 256 <= size ? undefined : size % 256)); return out; });
/** Every file one read of a log needs, asked for AT ONCE, at most `inFlight` at a time (A645 perf-1/2/5/9, 2026-11-19: the checks below read
 *  them one after another, 26 round trips in a row for the ledger, so its page waited 4.4 s). Each is fetched once and kept for this read.
 *  ⭐ No check depends on this list: a path a check asks for that is not on it is simply fetched, so a wrong list costs speed, never a check.
 *  That is why the origin log's size may be read here from its checkpoint BEFORE the checkpoint is verified (auditLog verifies it). */
function prefetching(get: (p: string) => Promise<Uint8Array | null>, paths: string[], inFlight = 24) {
    const memo = new Map<string, Promise<Uint8Array | null>>(), queue = [...new Set(paths)]; let running = 0;
    const start = (p: string) => { running++; const r = get(p); memo.set(p, r); r.catch(() => {}).finally(() => { running--; pump(); }); return r; };
    const pump = () => { while (running < inFlight && queue.length) { const p = queue.shift()!; if (!memo.has(p)) start(p); } };
    pump();
    return (p: string) => memo.get(p) ?? start(p);
}
const text = (b: Uint8Array) => new TextDecoder().decode(b);
const head = (title: string, lede?: string) => h("div", {}, h("h1", {}, ...whole(title)), lede ? h("p", { class: "lede" }, lede) : null);
/** A name like B-Studio is one word: a title never breaks at its hyphen. The words are the same. */
const whole = (s: string): Kid[] => s.split(/(\bB-[^\s]+)/).map((x, i) => (i % 2 ? h("span", { class: "ex-whole" }, x) : x));
const card = (...kids: Kid[]) => h("div", { class: "card" }, ...kids);
const blockLink = (height: number) => link(`https://mempool.space/block/${height}`, say(`Block ${n(height)}`, `ប្លុក ${n(height)}`));
const source = (url: string) => link(url, say("Source", "ប្រភព"));
/** The public tile that holds an entry: 256 entries a tile, the last one partial (C2SP tlog-tiles). */
const entryTile = (index: number, size: number) => {
    const t = Math.floor(index / 256), width = (t + 1) * 256 <= size ? 0 : size % 256;
    let s = "", v = t, first = true;
    do { const part = String(v % 1000).padStart(3, "0"); s = (first ? part : `x${part}/`) + s; first = false; v = Math.floor(v / 1000); } while (v > 0);
    return `${LOG}tile/entries/${s}${width ? `.p/${width}` : ""}`;
};
// ⭐ A table of 2+ columns stacks on a phone (founder 2026-11-20; the rule is in hb.css, under 600 px): every body cell carries its column's
//   label from the header row, and the table its roles (display:block would drop them). Idempotent: a row added later (Show more) is
//   labeled when it arrives; a one-column table is left alone.
function labelTables(root: ParentNode) {
    for (const t of root.querySelectorAll("table")) {
        const labels = [...t.querySelectorAll(":scope > thead th")].map((x) => (x.textContent ?? "").replace(/\s+/g, " ").trim());
        if (labels.length < 2) continue;
        t.setAttribute("role", "table");
        for (const g of t.querySelectorAll(":scope > thead, :scope > tbody")) g.setAttribute("role", "rowgroup");
        for (const th of t.querySelectorAll(":scope > thead th")) th.setAttribute("role", "columnheader");
        for (const tr of t.querySelectorAll(":scope > thead > tr, :scope > tbody > tr")) {
            tr.setAttribute("role", "row");
            if (tr.parentElement?.tagName === "THEAD") continue;
            [...tr.children].forEach((c, i) => { c.setAttribute("role", c.tagName === "TH" ? "rowheader" : "cell"); if (labels[i] && !c.hasAttribute("data-label")) c.setAttribute("data-label", labels[i]); });
        }
    }
}
new MutationObserver(() => labelTables(view.el)).observe(view.el, { childList: true, subtree: true });
const viewHref = (url: string, entry?: number) => `/view?src=${encodeURIComponent(url)}${entry === undefined ? "" : `&entry=${entry}`}`;
const tickNote = () => h("p", { class: "fine ex-note" }, say("A tick means it was checked on this page just now. No tick means it's stated, with where to check it.", "សញ្ញាធីកមានន័យថាបានពិនិត្យនៅលើទំព័រនេះមុននេះបន្តិច។ គ្មានសញ្ញាធីកមានន័យថាវាត្រូវបាននិយាយ ជាមួយកន្លែងដែលត្រូវពិនិត្យ។"));
const code = (s: string) => h("pre", { class: "code" }, h("code", {}, s));

/* ─────────────── B-Origin records ─────────────── */
/** One Bitcoin row, whatever the proof holds: several calendars can name the same block, and one can still be pending after another has confirmed. */
function bitcoinRow(out: { bitcoin: { height: number; time: string }[]; bitcoinUnchecked?: number[]; bitcoinPending?: string[] }, stamped: boolean, proof: string) {
    const earliest = [...out.bitcoin].sort((a, b) => a.height - b.height)[0], unchecked = out.bitcoinUnchecked ?? [];
    if (earliest) return leg(true, "Bitcoin", blockLink(earliest.height), " · ", say(`No later than ${when(earliest.time)} · `, `មិនយឺតជាង ${when(earliest.time)} · `), source(proof));
    if (unchecked.length) return leg(null, "Bitcoin", blockLink(Math.min(...unchecked)), ". ", say("The proof names this block, which couldn't be read just now, so the verifier below checks it.", "ភស្តុតាងដាក់ឈ្មោះប្លុកនេះ ដែលមិនអាចអានបានឥឡូវនេះ ដូច្នេះកម្មវិធីផ្ទៀងផ្ទាត់ខាងក្រោមពិនិត្យវា។"));
    // The proof file exists while it waits, and the viewer reads it ("Still waiting"), so it links its source like every other row (2026-11-12).
    if (out.bitcoinPending?.length) return leg(null, "Bitcoin", say("Waiting for a block. This takes a few hours. · ", "កំពុងរង់ចាំប្លុក។ វាចំណាយពេលពីរបីម៉ោង។ · "), source(proof));
    if (!stamped) return leg(null, "Bitcoin", say("The log is stamped to Bitcoin once a day, and this record joins the next stamp. A few hours later that proof reaches a block.", "កំណត់ហេតុត្រូវបានបោះត្រាទៅ Bitcoin ម្តងក្នុងមួយថ្ងៃ ហើយកំណត់ត្រានេះចូលរួមក្នុងការបោះត្រាបន្ទាប់។ ពីរបីម៉ោងក្រោយមក ភស្តុតាងនោះទៅដល់ប្លុក។"));
    return null;
}
interface Entry { t: string; index: number; witnessedAt?: string; target?: number; claim?: { sha256: string; source: string; rights?: string; tool: string; mime: string; declared: boolean } }
interface Log { ok: boolean; why?: string; size: number; entries: Entry[]; stamps: { tsa?: number[]; ots?: number[] }; get?: (p: string) => Promise<Uint8Array | null> }
let logCache: Log | null = null, shown = PAGE, shownRevokes = PAGE, found: { how: string; index: number; distance?: number; waiting?: boolean; signer?: { ok: boolean | null; text: string; fine?: string } }[] | null = null, searchNote = "";
/**
 * A B-Mail chosen WITH its proof (A607 point 3): the proof names the passkey that signed; the signed text names the sender's @name;
 * their page at 333.eco lists the passkeys that sign as them. All three are checked here. ⛔ Never "verified": it says which
 * passkey signed and what that page shows, no more. A page that can't confirm it says only that, never why (a name's absence is
 * never drawn).
 */
/** The name a B-Mail is signed as: an @name, or (b-poh-statements v1.10 §3.1; founder 2026-11-27, full parity) a free address as pages
 *  show it. Read only from the lines above the body, never the body. */
const SIGNED_AS = /^name: (@[A-Za-z0-9._-]{1,64}|B:[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4})$/m;
async function signerOf(entry: any, opening: unknown, at: string): Promise<{ ok: boolean | null; text: string; fine?: string }> {
    const rev = await checkReveal(entry, opening, trust).catch(() => ({ ok: false }));
    if (!rev.ok) return { ok: false, text: say("Its proof doesn't fit this record", "ភស្តុតាងរបស់វាមិនត្រូវនឹងកំណត់ត្រានេះទេ") };
    let keys: { key: string; since: string; until: string | null }[] = [];
    try {
        const r = await fetch(`https://333.eco/api/v1/names/${encodeURIComponent(at.startsWith("@") ? at.slice(1) : at)}`);
        if (r.ok) {
            const j = (await r.json()) as { name?: string; keys?: typeof keys };
            // ⭐ v1.10 §9.4: an address must answer AS ITSELF. One whose holder sends visitors to their @name answers that name's page,
            //   whose keys say nothing about the address, so they never count for it.
            if (!at.startsWith("B:") || j.name === at) keys = j.keys ?? [];
        }
    } catch { /* below */ }
    const k = keys.find((x) => x.key === rev.passkeyPublicKey);
    if (!k) return { ok: null, text: say(`Not confirmed against ${at}'s page`, `មិនបានបញ្ជាក់ជាមួយទំព័ររបស់ ${at} ទេ`), fine: say("Its proof names a passkey that page doesn't show.", "ភស្តុតាងរបស់វាដាក់ឈ្មោះ passkey ដែលទំព័រនោះមិនបង្ហាញ។") };
    // As times, never as text: the log writes a signing to the minute ("…T04:33Z") and a removal to the millisecond, and as text
    // "04:33Z" sorts AFTER "04:33:35" (2026-11-12).
    const t = Date.parse(String(entry.witnessedAt ?? ""));
    if (k.until && t >= Date.parse(k.until)) return { ok: null, text: say(`Not confirmed against ${at}'s page`, `មិនបានបញ្ជាក់ជាមួយទំព័ររបស់ ${at} ទេ`), fine: say(`That page showed this passkey until ${date(k.until)}, and this was signed later.`, `ទំព័រនោះបានបង្ហាញ passkey នេះរហូតដល់ ${date(k.until)} ហើយនេះត្រូវបានចុះហត្ថលេខាក្រោយមក។`) };
    return { ok: true, text: say(`Signed with ${at}'s passkey`, `បានចុះហត្ថលេខាដោយ passkey របស់ ${at}`),
        fine: k.until ? say(`Their page showed it from ${date(k.since)} to ${date(k.until)}. It shows that a passkey signed, not who held it.`, `ទំព័ររបស់ពួកគេបានបង្ហាញវាពី ${date(k.since)} ដល់ ${date(k.until)}។ វាបង្ហាញថា passkey មួយបានចុះហត្ថលេខា មិនមែនថាអ្នកណាកាន់វាទេ។`)
            : say(`Their page shows it, since ${date(k.since)}. It shows that a passkey signed, not who held it.`, `ទំព័ររបស់ពួកគេបង្ហាញវា តាំងពី ${date(k.since)}។ វាបង្ហាញថា passkey មួយបានចុះហត្ថលេខា មិនមែនថាអ្នកណាកាន់វាទេ។`) };
}
// Signed, and waiting for the log's next checkpoint (founder 2026-11-12: "found but awaits the next checkpoint", never an empty
// result). sign.333.eco lists them; each is checked HERE against the log's own record key, so the list is never trusted, and the
// whole list is read, so no one learns which file was looked for. A list that can't be read is no waiting entries, said nowhere.
// The list and the match live in ./waiting (tested on their own by scripts/check-waiting.mjs, against a real signed entry).
const readWaiting = (size: number) => readWaitingFrom(size, trust, checkWitnessSignature);
const WAITS: [string, string] = ["Signed. It joins the public log at its next checkpoint, within the hour.", "បានចុះហត្ថលេខា។ វាចូលរួមក្នុងកំណត់ហេតុសាធារណៈនៅចំណុចត្រួតពិនិត្យបន្ទាប់ ក្នុងរយៈពេលមួយម៉ោង។"];
async function readLog(): Promise<Log> {
    if (logCache) return logCache;
    let out: Log;
    try {
        const note = await logGet("checkpoint");
        if (!note) throw new Error("no checkpoint");
        const get = prefetching(logGet, [...tilesOf(Number(text(note).split("\n")[1]), "entries", "0"), "stamps/index.json"]);
        const audit = await auditLog(get, text(note), trust);
        if (!audit.ok) out = { ok: false, why: audit.why, size: 0, entries: [], stamps: {} };
        else {
            const raw: Uint8Array[] = await readEntries(get, audit.size), idx = await get("stamps/index.json");
            out = { ok: true, size: audit.size, entries: raw.map((e) => JSON.parse(text(e))), stamps: idx ? JSON.parse(text(idx)) : {}, get };
        }
    } catch (e) { out = { ok: false, why: (e as Error).message, size: 0, entries: [], stamps: {} }; }
    if (out.ok) logCache = out;
    return out;
}
const withdrawnOf = (l: Log) => new Map(l.entries.filter((e) => e.t === "withdraw").map((e) => [e.target!, e.witnessedAt!]));
async function searchFile(files: File[], l: Log) {
    searchNote = say("Reading the file on this device…", "កំពុងអានឯកសារនៅលើឧបករណ៍នេះ…"); found = null; paint();
    // A record's proof chosen alongside (B-Mail-proof.json): kept apart, never hashed as the file.
    const proofs: { index: number; opening: unknown }[] = [], content: File[] = [];
    for (const f of files) {
        if (/\.json$/i.test(f.name)) { try { const j = JSON.parse(await f.text()); if (j?.kind === "b-origin-proof" && Number.isInteger(j.index) && j.opening) { proofs.push(j); continue; } } catch { /* an ordinary file */ } }
        content.push(f);
    }
    const file = content[0];
    if (!file) { found = []; searchNote = say("Choose the file too, not only its proof.", "សូមជ្រើសរើសឯកសារផងដែរ មិនមែនតែភស្តុតាងរបស់វាទេ។"); return paint(); }
    try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const hashes = await hashFile(bytes, { decode: (b: Uint8Array) => canvasDecoder(b, file.type) });
        const waiting = await readWaiting(l.size);
        found = [...(await findRecords(logGet, l.size, hashes)).map((m: { how: string; index: number; distance?: number }) => ({ how: m.how, index: m.index, distance: m.distance })),
            ...matchWaiting(hashes, waiting, phashDistance)];
        // A B-Mail names its sender's @name inside what was signed; with its proof, check the passkey against that page.
        const text = new TextDecoder().decode(bytes.subarray(0, 4096));
        const at = text.startsWith("b-mail/v1\n") ? SIGNED_AS.exec(text.slice(0, text.indexOf("\n\n") + 1))?.[1] : undefined;
        if (at) for (const m of found.filter((x) => x.how === "exact")) {
            const proof = proofs.find((p) => p.index === m.index), entry = l.entries.find((e) => e.index === m.index) ?? waiting.find((e) => e.index === m.index);
            if (proof && entry) m.signer = await signerOf(entry, proof.opening, at);
        }
        searchNote = say("The file was never uploaded. Only its fingerprint was compared.", "ឯកសារមិនត្រូវបានផ្ទុកឡើងទេ។ មានតែស្នាមម្រាមដៃរបស់វាប៉ុណ្ណោះដែលត្រូវបានប្រៀបធៀប។");
    } catch { found = []; searchNote = say("That file couldn't be read.", "មិនអាចអានឯកសារនោះបានទេ។"); }
    paint();
}
function searchBox(l: Log) {
    const input = h("input", { type: "search", "aria-label": say("Record number or file fingerprint", "លេខកំណត់ត្រា ឬស្នាមម្រាមដៃឯកសារ"), placeholder: say("Record number or file fingerprint", "លេខកំណត់ត្រា ឬស្នាមម្រាមដៃឯកសារ"), spellcheck: "false", autocomplete: "off" }) as HTMLInputElement;
    const go = (e: Event) => {
        e.preventDefault();
        const q = input.value.replace(/[\s#]/g, "").toLowerCase();
        if (/^\d{1,12}$/.test(q)) return nav(`/origin/${Number(q)}`);
        if (/^[0-9a-f]{64}$/.test(q)) {
            found = l.entries.filter((x) => x.claim?.sha256 === q).map((x) => ({ how: "exact", index: x.index })); searchNote = ""; paint();
            void readWaiting(l.size).then((w) => { const more = matchWaiting({ sha256: q }, w); if (more.length && found) { found = [...found, ...more]; paint(); } });
            return;
        }
        found = null; searchNote = say("Type a record number, or a fingerprint of 64 characters.", "វាយលេខកំណត់ត្រា ឬស្នាមម្រាមដៃ 64 តួអក្សរ។"); paint();
    };
    // ⭐ A652 (2026-11-17): a page that holds a file's fingerprint (origin.333.eco's gift page, "Check its record") links here as
    //   /origin#find=<64 hex>. Read once, in the FRAGMENT (never sent to a server), then cleared, and searched as if typed.
    const pre = /^#find=([0-9a-f]{64})$/.exec(location.hash);
    if (pre) { history.replaceState(history.state, "", location.pathname + location.search); input.value = pre[1]; queueMicrotask(() => go(new Event("submit"))); }
    return h("div", {}, h("form", { class: "ex-search", role: "search", onsubmit: go }, input, h("button", { class: "btn", type: "submit" }, say("Find", "រក"))),
        h("label", { class: "ex-file" }, say("or choose a file", "ឬជ្រើសរើសឯកសារ"), h("input", { type: "file", multiple: true, onchange: (e: Event) => { const fs = [...((e.target as HTMLInputElement).files ?? [])]; if (fs.length) void searchFile(fs, l); } })),
        h("p", { class: "fine" }, say("For a B-Mail, choose both attachments: B-Mail.txt and B-Mail-proof.json.", "សម្រាប់ B-Mail សូមជ្រើសរើសឯកសារភ្ជាប់ទាំងពីរ៖ B-Mail.txt និង B-Mail-proof.json។")));
}
const HOW: Record<string, [string, string]> = { exact: ["This exact file", "ឯកសារនេះផ្ទាល់"], "same pixels": ["The same picture, saved as a different file", "រូបភាពដូចគ្នា រក្សាទុកជាឯកសារផ្សេង"], similar: ["A picture that looks alike. It may be a different one.", "រូបភាពដែលមើលទៅស្រដៀង។ វាអាចជារូបផ្សេង។"] };
function results() {
    if (found === null) return searchNote ? h("p", { class: "fine", role: "status" }, searchNote) : null;
    const certain = [...found].sort((a, b) => (a.how === "similar" ? 1 : 0) - (b.how === "similar" ? 1 : 0) || (a.distance ?? 0) - (b.distance ?? 0));
    return card(h("h2", {}, found.length ? say(`${found.length} found`, `រកឃើញ ${found.length}`) : say("No record matches", "គ្មានកំណត់ត្រាត្រូវគ្នាទេ")),
        ...certain.map((m) => h("div", {}, h("a", { class: "ex-row", href: `/origin/${m.index}` }, h("b", {}, `#${n(m.index)}`), h("span", {}, HOW[m.how]?.[isKm() ? 1 : 0] ?? m.how, m.waiting ? h("span", { class: "fine" }, " · ", say(...WAITS)) : null)),
            m.signer ? leg(m.signer.ok, m.signer.text, m.signer.fine ?? "") : null)),
        searchNote ? h("p", { class: "fine" }, searchNote) : null);
}
/**
 * A B-Mail, checked from its emblem (founder 2026-11-12: the emblem links to the signed text and its proof, in place of two
 * attachments). It finds the record of this EXACT message, checks the proof's passkey against the sender's @name page, and shows the
 * message as it was signed. ⭐ A link copied into another mail still shows THIS message, which is how a copy is told apart: the page
 * says to compare. ⛔ Never "verified": it says which passkey signed and what that page shows.
 */
// The files a reader chose on this page (./attachments), kept here so a repaint (the language toggle) keeps them. Never sent anywhere.
const bmailFiles: Received[] = [];
/**
 * The field on the B-Mail tab (A776): a check link pasted here, whole or only its fragment, is handed to the check above as text.
 * ⛔ It is never sent anywhere and never written to the address bar (the beacon records the address; see BMAIL_HASH).
 */
function bmailEmpty() {
    const input = h("input", { type: "text", inputmode: "url", "aria-label": say(...EMPTY_WORDS.field), placeholder: "https://explorer.333.eco/b-mail#…", spellcheck: "false", autocomplete: "off", autocapitalize: "off", autocorrect: "off" }) as HTMLInputElement;
    return h("form", { class: "ex-search", onsubmit: (e: Event) => { e.preventDefault(); const f = fragmentOf(input.value); if (!f) return input.focus(); bmailHash = f; bmailFiles.length = 0; paint(); } },
        input, h("button", { class: "btn", type: "submit" }, say(...EMPTY_WORDS.button)));
}
async function bmailPage() {
    const run = ++bmailRun, q = new URLSearchParams(bmailHash);
    let text = "", proof: { index?: number; opening?: unknown } | null = null;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(unb64(q.get("m") ?? "")); } catch { /* below */ }
    try { proof = JSON.parse(new TextDecoder().decode(unb64(q.get("p") ?? ""))); } catch { /* the name is then not checked */ }
    const state = bmailState(bmailHash, text);
    // ⭐ A776: the tab opened with nothing loaded. ⛔ Never "none found", a count or a list: the page checks ONE mail the reader holds.
    if (state === "empty") return view.replaceChildren(head(say(...EMPTY_WORDS.title), say(...EMPTY_WORDS.lede)), card(bmailEmpty()));
    const title = head(say("A B-Mail", "B-Mail មួយ"), say("The exact message that was signed, checked in your browser just now. Compare it with the mail you received.", "សារពិតប្រាកដដែលបានចុះហត្ថលេខា ដែលបានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នកមុននេះ។ សូមប្រៀបធៀបវាជាមួយសំបុត្រដែលអ្នកបានទទួល។"));
    // A link that is there but holds no B-Mail keeps its failure row; the field under it lets the reader paste the link again.
    if (state === "no-bmail") return view.replaceChildren(title, card(leg(false, say("This link holds no B-Mail", "តំណនេះមិនមាន B-Mail ទេ"), say("Open it from the emblem in the mail.", "សូមបើកវាពីនិមិត្តសញ្ញានៅក្នុងសំបុត្រ។"))), card(bmailEmpty()));
    view.replaceChildren(title, card(h("p", { role: "status" }, say("Checking this message…", "កំពុងពិនិត្យសារនេះ…"))));
    const l = await readLog();
    if (route().name !== "bmail" || run !== bmailRun) return;
    if (!l.ok) return view.replaceChildren(title, card(leg(false, say("The log didn't pass its check", "កំណត់ហេតុមិនបានឆ្លងការពិនិត្យទេ"), l.why ?? "")));
    const sha = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc(text))));
    let entry: any = l.entries.find((e) => e.t === "record" && e.claim?.sha256 === sha), waiting = false;
    if (!entry) { entry = (await readWaiting(l.size)).find((e) => e.t === "record" && e.claim?.sha256 === sha); waiting = !!entry; }
    const rows: Kid[] = [];
    let gone: string | undefined, signedAs = false; // "Signed as" is shown only when the signer check below ran here and passed
    if (!entry) rows.push(leg(false, say("No record of this exact message", "គ្មានកំណត់ត្រានៃសារពិតប្រាកដនេះទេ"), say("It was never signed, or it was changed after signing.", "វាមិនដែលត្រូវបានចុះហត្ថលេខា ឬត្រូវបានផ្លាស់ប្តូរបន្ទាប់ពីចុះហត្ថលេខា។")));
    else {
        rows.push(leg(true, say(`This exact message is record #${n(entry.index)}`, `សារពិតប្រាកដនេះគឺជាកំណត់ត្រា #${n(entry.index)}`),
            waiting ? say(...WAITS) : say(`Signed ${date(entry.witnessedAt ?? "")} (UTC). `, `បានចុះហត្ថលេខា ${date(entry.witnessedAt ?? "")} (UTC)។ `), " ", link(`/origin/${entry.index}`, say("The record", "កំណត់ត្រា"))));
        gone = withdrawnOf(l).get(entry.index);
        if (gone) rows.push(leg(false, say(`The signer withdrew it on ${date(gone)}`, `អ្នកចុះហត្ថលេខាបានដកវានៅ ${date(gone)}`), ""));
        const at = SIGNED_AS.exec(text.slice(0, text.indexOf("\n\n") + 1))?.[1];
        if (at && proof?.index === entry.index && proof.opening) { const sg = await signerOf(entry, proof.opening, at); rows.push(leg(sg.ok, sg.text, sg.fine ?? "")); signedAs = sg.ok === true; }
        // 2026-11-20 (A597): with no proof in the link the signer was NOT checked, and the `name:` line is only the sender's words: say so, in
        // words this site already uses, rather than skip the row in silence (anyone can sign `name: @someone` with their own passkey).
        else if (at) rows.push(leg(false, say(`Not confirmed against ${at}'s page`, `មិនបានបញ្ជាក់ជាមួយទំព័ររបស់ ${at} ទេ`), say("Open it from the emblem in the mail.", "សូមបើកវាពីនិមិត្តសញ្ញានៅក្នុងសំបុត្រ។")));
    }
    // The message as it was signed: who it was from and to, the subject, each attachment by its fingerprint, then the body.
    const cut = text.indexOf("\n\n"), lines = text.slice(10, cut).split("\n"), body = text.slice(cut + 2);
    const LABEL: Record<string, [string, string]> = { from: ["From", "ពី"], to: ["To", "ទៅ"], cc: ["Cc", "Cc"], subject: ["Subject", "ប្រធានបទ"], name: ["Signed as", "បានចុះហត្ថលេខាជា"], attachment: ["Attachment", "ឯកសារភ្ជាប់"] };
    const kv = lines.map((x) => /^([a-z]+): (.*)$/.exec(x)).filter((m): m is RegExpExecArray => !!m && m[1] in LABEL && (m[1] !== "name" || signedAs))
        .flatMap((m) => [h("dt", {}, LABEL[m[1]][isKm() ? 1 : 0]), h("dd", {}, m[1] === "attachment" ? m[2].replace(/^([0-9a-f]{12})[0-9a-f]+ /, "$1… ") : m[2])]);
    if (route().name !== "bmail" || run !== bmailRun) return;
    // The invitation, stated once, on this page and never in the mail (§b-mail-viral-loop; invite.ts says when it may show).
    const inviteAt = invitationFor(text, !!entry, !!gone);
    // The thank back (founder 2026-11-25, B-Mail thanks phase 3 (a)): only when the signer check above ran here and passed, to that name.
    const thankAt = thankFor(text, !!entry, !!gone, signedAs);
    view.replaceChildren(title, card(...rows), card(h("dl", { class: "ex-kv" }, ...kv), h("pre", { class: "ex-mail" }, body)),
        // 2026-11-25 (founder: "Attachments: agree"): the files the statement lists, compared with the reader's own, on this device.
        // Only beside a found record: with none, nothing was signed to compare with. A withdrawn one keeps it (it was signed).
        mayShow(text, !!entry) ? fileBox(text, bmailFiles) : null,
        // The checker is whatever page a mail links to, so the page says where it is (founder 2026-11-14, after a counterexample pass).
        h("p", { class: "fine" }, say("This check runs in your browser at explorer.333.eco. A page at any other address, however alike it looks, is not this check. It shows that a passkey signed these words, never that a person did.",
            "ការពិនិត្យនេះដំណើរការក្នុងកម្មវិធីរុករករបស់អ្នកនៅ explorer.333.eco។ ទំព័រនៅអាសយដ្ឋានផ្សេង ទោះមើលទៅដូចគ្នាយ៉ាងណាក៏ដោយ មិនមែនជាការពិនិត្យនេះទេ។ វាបង្ហាញថា passkey មួយបានចុះហត្ថលេខាលើពាក្យទាំងនេះ មិនមែនថាមនុស្សម្នាក់បានធ្វើទេ។")),
        h("p", { class: "fine" }, say("A link copied into another mail still shows this message, so what you see here is what was signed.", "តំណដែលបានចម្លងទៅក្នុងសំបុត្រផ្សេងទៀតនៅតែបង្ហាញសារនេះ ដូច្នេះអ្វីដែលអ្នកឃើញនៅទីនេះគឺជាអ្វីដែលបានចុះហត្ថលេខា។")),
        // Offered once, after the fine print and before the two invitations (board C1); 333.eco opens its own Thank, with no words filled in.
        ...(thankAt ? [card(h("p", { class: "ex-invite ex-thank" }, link(thankHref(thankAt), say(...thankWords(thankAt)))))] : []),
        ...(inviteAt ? [card(h("p", { class: "ex-invite" },
            say(`${inviteAt} is an @name: a page at 333.eco where people find someone and thank them by name. You can hold your own.`,
                `${inviteAt} គឺជា @name៖ ទំព័រមួយនៅ 333.eco ដែលមនុស្សស្វែងរកនរណាម្នាក់ ហើយអរគុណគេតាមឈ្មោះ។ អ្នកក៏អាចកាន់ឈ្មោះផ្ទាល់ខ្លួនបានដែរ។`),
            " ", link(INVITE_HREF, say("See 333.eco", "មើល 333.eco"))))] : []),
        // Stated once, like the line above it (P-BM3): anyone can sign a mail of their own, with their own passkey.
        ...(maySign(text, !!entry, !!gone) ? [card(h("p", { class: "ex-invite" },
            say("This mail was signed with a passkey. You can sign yours the same way.", "សំបុត្រនេះបានចុះហត្ថលេខាដោយ passkey។ អ្នកអាចចុះហត្ថលេខាលើសំបុត្ររបស់អ្នកតាមរបៀបដូចគ្នា។"),
            " ", link(SIGN_HREF, say("Sign your own mail", "ចុះហត្ថលេខាលើសំបុត្ររបស់អ្នក"))))] : []));
}
async function originPage() {
    const title = head(say("Records", "កំណត់ត្រា"), say("A public log of what people chose to sign. It only ever grows, and every entry below was checked in your browser just now.", "កំណត់ហេតុសាធារណៈនៃអ្វីដែលមនុស្សបានជ្រើសរើសចុះហត្ថលេខា។ វាគ្រាន់តែកើនឡើង ហើយកំណត់ត្រានីមួយៗខាងក្រោមត្រូវបានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នកមុននេះបន្តិច។"));
    view.replaceChildren(h("section", { class: "hero" }, title), card(h("p", { role: "status" }, say("Reading and checking the public log…", "កំពុងអាន និងពិនិត្យកំណត់ហេតុសាធារណៈ…"))));
    const l = await readLog();
    if (route().name !== "origin") return;
    if (!l.ok) { view.replaceChildren(h("section", { class: "hero" }, title), card(leg(false, say("This log didn't pass its check", "កំណត់ហេតុនេះមិនបានឆ្លងការពិនិត្យទេ"), say("Or it can't be read right now. So nothing from it is shown. ", "ឬមិនអាចអានបានឥឡូវនេះ។ ដូច្នេះគ្មានអ្វីពីវាត្រូវបានបង្ហាញទេ។ "), h("span", { class: "ex-mono" }, l.why ?? "")))); return; }
    const withdrawn = withdrawnOf(l), recs = l.entries.filter((e) => e.t === "record").reverse(), page = recs.slice(0, shown), revokes = l.entries.filter((e) => e.t === "revoke").reverse();
    const stamped = [...new Set([...(l.stamps.tsa ?? []), ...(l.stamps.ots ?? [])])].filter((s) => s > 0).sort((a, b) => b - a).slice(0, 12);
    view.replaceChildren(h("section", { class: "hero" }, title, searchBox(l)), results() ?? h("span", {}),
        card(leg(true, say(`${count(l.size, "entry", "entries")}, all checked`, `${n(l.size)} ធាតុ បានពិនិត្យទាំងអស់`), say("The log's signature, its tree, and each entry's signature were checked in your browser. ", "ហត្ថលេខារបស់កំណត់ហេតុ មែកធាងរបស់វា និងហត្ថលេខារបស់ធាតុនីមួយៗត្រូវបានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នក។ "), source(viewHref(`${LOG}checkpoint`)))),
        card(h("h2", {}, say("Records, newest first", "កំណត់ត្រា ថ្មីបំផុតមុន")), h("div", { class: "ex-scroll" }, h("table", { class: "ex-table" },
            h("thead", {}, h("tr", {}, h("th", {}, "#"), h("th", {}, say("Signed (UTC)", "បានចុះហត្ថលេខា (UTC)")), h("th", {}, say("How it was made", "របៀបបង្កើត")), h("th", {}, say("File fingerprint", "ស្នាមម្រាមដៃឯកសារ")))),
            h("tbody", {}, ...page.map((e) => h("tr", {}, h("td", {}, link(`/origin/${e.index}`, n(e.index))), h("td", {}, date(e.witnessedAt ?? "")), h("td", {}, label(e.claim!.source), withdrawn.has(e.index) ? h("div", { class: "fine" }, say("Withdrawn by the signer", "អ្នកចុះហត្ថលេខាបានដកចេញ")) : null), h("td", { class: "ex-mono" }, short(e.claim!.sha256))))))),
            recs.length > shown ? h("button", { type: "button", class: "btn ghost ex-more ex-gap", onclick: () => { shown += PAGE; paint(); } }, say("Show more", "បង្ហាញបន្ថែម")) : null),
        // 2026-11-26: a revoke entry is an entry, never a record: counted in the log's size above (as a withdrawal is), listed here on its own.
        revokes.length ? card(h("h2", {}, say("Phone keys reported, newest first", "កូនសោទូរស័ព្ទដែលបានរាយការណ៍ ថ្មីបំផុតមុន")), h("p", { class: "fine" }, say(...LIST_NOTE)),
            ...revokes.slice(0, shownRevokes).map((e) => { const r = readRevoke(e); return h("a", { class: "ex-row", href: `/origin/${e.index}` }, h("b", {}, `#${n(e.index)}`), h("span", {}, say(...BY_KIND[r.by]), h("span", { class: "fine" }, " · ", keyCount(r.keys.length), " · ", say(`known ${date(r.witnessedAt)}`, `បានដឹង ${date(r.witnessedAt)}`)))); }),
            revokes.length > shownRevokes ? h("button", { type: "button", class: "btn ghost ex-more ex-gap", onclick: () => { shownRevokes += PAGE; paint(); } }, say("Show more", "បង្ហាញបន្ថែម")) : null) : null,
        stamped.length ? card(h("h2", {}, say("Sealed by outside clocks", "បានបិទត្រាដោយនាឡិកាខាងក្រៅ")), h("p", {}, say("At these sizes the log's state was also timestamped outside our control. Open a record to check its own.", "នៅទំហំទាំងនេះ ស្ថានភាពកំណត់ហេតុក៏ត្រូវបានបោះត្រាពេលវេលានៅក្រៅការគ្រប់គ្រងរបស់យើង។ បើកកំណត់ត្រាដើម្បីពិនិត្យរបស់វា។")),
            ...stamped.map((s) => h("p", { class: "fine" }, say(`${count(s, "entry", "entries")}: `, `${n(s)} ធាតុ៖ `), [(l.stamps.tsa ?? []).includes(s) ? say("timestamp authorities", "អាជ្ញាធរបោះត្រាពេលវេលា") : "", (l.stamps.ots ?? []).includes(s) ? "Bitcoin" : ""].filter(Boolean).join(" · ")))) : null,
        card(h("h2", {}, say("Check it yourself, without us", "ពិនិត្យដោយខ្លួនឯង ដោយមិនត្រូវការយើង")), h("p", {}, say("This page and the free verifier run the same code. Nothing about it needs this site.", "ទំព័រនេះ និងកម្មវិធីផ្ទៀងផ្ទាត់ឥតគិតថ្លៃដំណើរការកូដដូចគ្នា។ គ្មានអ្វីត្រូវការគេហទំព័រនេះទេ។")), code("npx @333eco/origin-verify record 0"), link("https://developers.333.eco/verify#reference", say("How checking works", "របៀបពិនិត្យ")), " · ", link("https://developers.333.eco/verify#tree", say("How the log holds together", "របៀបដែលកំណត់ហេតុរក្សាភាពជាប់គ្នា"))));
}
async function recordPage(index: number) {
    const title = head(`#${n(index)}`);
    view.replaceChildren(title, card(h("p", { role: "status" }, say("Checking this record…", "កំពុងពិនិត្យកំណត់ត្រានេះ…"))));
    const fail = (t: string, why: string) => view.replaceChildren(title, card(leg(false, t, why)), link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
    let pack: any, out: any, l: Log;
    try {
        l = await readLog();
        if (!l.ok) return fail(say("The log didn't pass its check", "កំណត់ហេតុមិនបានឆ្លងការពិនិត្យទេ"), l.why ?? "");
        if (index >= l.size) {
            const w = (await readWaiting(l.size)).find((e) => e.index === index);
            if (route().name !== "record") return;
            if (w?.t === "revoke") return revokeView(w, index, [leg(null, say("Signed, waiting for the next checkpoint", "បានចុះហត្ថលេខា កំពុងរង់ចាំចំណុចត្រួតពិនិត្យបន្ទាប់"), say("The log's own key signed this entry, checked in your browser just now. It joins the public log at its next checkpoint, within the hour; then this page checks it in full.", "កូនសោរបស់កំណត់ហេតុផ្ទាល់បានចុះហត្ថលេខាលើធាតុនេះ ដែលបានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នកមុននេះ។ វាចូលរួមក្នុងកំណត់ហេតុសាធារណៈនៅចំណុចត្រួតពិនិត្យបន្ទាប់ ក្នុងរយៈពេលមួយម៉ោង បន្ទាប់មកទំព័រនេះពិនិត្យវាពេញលេញ។"))]);
            if (w?.t === "record") return view.replaceChildren(title, card(leg(null, say("Signed, waiting for the next checkpoint", "បានចុះហត្ថលេខា កំពុងរង់ចាំចំណុចត្រួតពិនិត្យបន្ទាប់"),
                    say("The log's own key signed this entry, checked in your browser just now. It joins the public log at its next checkpoint, within the hour; then this page checks it in full.", "កូនសោរបស់កំណត់ហេតុផ្ទាល់បានចុះហត្ថលេខាលើធាតុនេះ ដែលបានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នកមុននេះ។ វាចូលរួមក្នុងកំណត់ហេតុសាធារណៈនៅចំណុចត្រួតពិនិត្យបន្ទាប់ ក្នុងរយៈពេលមួយម៉ោង បន្ទាប់មកទំព័រនេះពិនិត្យវាពេញលេញ។")),
                    h("p", {}, say("Signed (UTC) ", "បានចុះហត្ថលេខា (UTC) "), date(w.witnessedAt ?? ""), " · ", label(w.claim.source), w.claim.rights ? ` · ${w.claim.rights}` : ""),
                    h("p", { class: "fine" }, say("File fingerprint ", "ស្នាមម្រាមដៃឯកសារ "), full(w.claim.sha256))), link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
            return view.replaceChildren(title, card(h("p", {}, say("The log doesn't have this entry. A new record joins at its next checkpoint, within the hour.", "កំណត់ហេតុមិនមានធាតុនេះទេ។ កំណត់ត្រាថ្មីចូលរួមនៅចំណុចត្រួតពិនិត្យបន្ទាប់ ក្នុងរយៈពេលមួយម៉ោង។"))), link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
        }
        // ⭐ 2026-11-26: a record's pack refuses an entry that holds no record ("this entry is not a record"), which read as a failure of the
        //   log. A revoke entry, a void and a kind this page doesn't know are shown here instead, from the log this page just audited.
        const known = l.entries[index];
        if (known && known.t !== "record" && known.t !== "withdraw") return known.t === "revoke" ? revokeView(known, index, await revokeLegs(known, l)) : view.replaceChildren(title,
            card(h("p", {}, say("This entry holds no record.", "ធាតុនេះមិនមានកំណត់ត្រាទេ។")), h("p", { class: "fine" }, link(viewHref(entryTile(index, l.size), index), say("See it as it is stored", "មើលវាដូចដែលបានរក្សាទុក")))), link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
        pack = await packRecord(logGet, index, trust);
        out = await verifyPack(pack, trust, { header: headerOf });
    } catch (e) { return fail(say("This record couldn't be checked", "មិនអាចពិនិត្យកំណត់ត្រានេះបានទេ"), (e as Error).message); }
    if (route().name !== "record") return;
    if (!out.ok) return fail(say("This record didn't pass its check", "កំណត់ត្រានេះមិនបានឆ្លងការពិនិត្យទេ"), out.why);
    const e: Entry = pack.entry, c = e.claim, gone = withdrawnOf(l).get(index);
    if (e.t !== "record" || !c) return view.replaceChildren(title, card(e.t === "withdraw" ? h("p", {}, say("This entry withdraws record ", "ធាតុនេះដកកំណត់ត្រា "), link(`/origin/${e.target}`, `#${e.target}`)) : h("p", {}, say("This entry holds no record.", "ធាតុនេះមិនមានកំណត់ត្រាទេ។"))));
    const row = (a: string, b: Kid, mono = false) => [h("dt", {}, a), h("dd", mono ? { class: "ex-mono" } : {}, b)];
    view.replaceChildren(head(say(`Record #${n(index)}`, `កំណត់ត្រា #${n(index)}`)),
        gone ? card(h("p", {}, say(`The signer withdrew this on ${date(gone)}. It stays in the log, marked as withdrawn.`, `អ្នកចុះហត្ថលេខាបានដកវាចេញនៅ ${date(gone)}។ វានៅក្នុងកំណត់ហេតុ ដោយមានសម្គាល់ថាបានដកចេញ។`))) : null,
        card(h("dl", { class: "ex-kv" }, ...row(say("Signed with", "បានចុះហត្ថលេខាដោយ"), say("a HeartBank® passkey", "passkey HeartBank®")), ...row(say("When", "ពេលណា"), when(e.witnessedAt!)), ...row(say("How it was made", "របៀបបង្កើត"), label(c.source)),
            ...(c.rights ? row(say("Shared under", "ចែករំលែកក្រោម"), c.rights) : []), ...row(say("Signed through", "ចុះហត្ថលេខាតាមរយៈ"), c.tool, true), ...row(say("File fingerprint", "ស្នាមម្រាមដៃឯកសារ"), full(c.sha256), true))),
        card(h("h2", {}, say("Checked in your browser", "បានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នក")),
            leg(true, say("The signature on this entry", "ហត្ថលេខាលើធាតុនេះ"), source(viewHref(entryTile(index, out.size), index))), leg(true, say("It is in the log", "វានៅក្នុងកំណត់ហេតុ"), source(viewHref(`${LOG}checkpoint`)), " · ", pack.inclusion.length ? say(`${count(pack.inclusion.length, "hash leads", "hashes lead")} from this entry to the log's signed root.`, `${n(pack.inclusion.length)} ហាសនាំពីធាតុនេះទៅឫសដែលបានចុះហត្ថលេខារបស់កំណត់ហេតុ។`) : say("It's the only entry so far, so it is the log's signed root.", "វាជាធាតុតែមួយគត់រហូតមកដល់ពេលនេះ ដូច្នេះវាជាឫសដែលបានចុះហត្ថលេខារបស់កំណត់ហេតុ។")),
            bitcoinRow(out, !!pack.stamps?.ots, viewHref(`${LOG}stamps/${pack.stamps?.ots?.size}.ots`)),
            ...out.timestamped.map((t: { authority: string; noLaterThan: string }) => leg(true, say(`Timestamp: ${t.authority}`, `ត្រាពេលវេលា៖ ${t.authority}`), say(`No later than ${when(t.noLaterThan)} · `, `មិនយឺតជាង ${when(t.noLaterThan)} · `), source(viewHref(`${LOG}stamps/${pack.stamps?.tsa?.size}.${t.authority}.tsr`)))),
            ...out.timestampFailures.map((t: { authority: string; why: string }) => leg(false, say(`Timestamp: ${t.authority}`, `ត្រាពេលវេលា៖ ${t.authority}`), t.why))), tickNote(),
        card(h("h2", {}, say("What a record can't show", "អ្វីដែលកំណត់ត្រាមិនអាចបង្ហាញបាន")), h("p", {}, say("Who imagined the work. A record shows only who signed it, and when.", "អ្នកណាបានគិតស្នាដៃនេះ។ កំណត់ត្រាបង្ហាញតែអ្នកណាបានចុះហត្ថលេខា និងពេលណាប៉ុណ្ណោះ។"))),
        card(h("h2", {}, say("Check it yourself", "ពិនិត្យដោយខ្លួនឯង")), h("p", {}, say("A source shows the data a check used. To check it without trusting this page, run:", "ប្រភពបង្ហាញទិន្នន័យដែលការពិនិត្យបានប្រើ។ ដើម្បីពិនិត្យដោយមិនទុកចិត្តទំព័រនេះ សូមដំណើរការ៖")), code(`npx @333eco/origin-verify record ${index}`), h("a", { class: "btn ghost", href: `/origin/${index}/proof` }, say("See this record's proof", "មើលភស្តុតាងនៃកំណត់ត្រានេះ"))),
        link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
}
const keyCount = (k: number) => say(count(k, "key", "keys"), `${n(k)} កូនសោ`);
/** A revoke entry in the log, checked here: its signature again, and its place in the tree the audit rebuilt from every entry. */
async function revokeLegs(e: Entry, l: Log): Promise<Kid[]> {
    const signed = await checkWitnessSignature(e, trust).catch(() => false);
    return [leg(signed, say("The signature on this entry", "ហត្ថលេខាលើធាតុនេះ"), source(viewHref(entryTile(e.index, l.size), e.index))),
        leg(true, say("It is in the log", "វានៅក្នុងកំណត់ហេតុ"), say("The log's root was rebuilt from every entry, this one included, and it matches the log's signed checkpoint. ", "ឫសរបស់កំណត់ហេតុត្រូវបានសាងសង់ឡើងវិញពីធាតុនីមួយៗ រួមទាំងធាតុនេះ ហើយវាត្រូវនឹង checkpoint ដែលបានចុះហត្ថលេខារបស់កំណត់ហេតុ។ "), source(viewHref(`${LOG}checkpoint`)))];
}
/** A revoke entry (./revoke): what was reported, from when, since when, and that it removed nothing. Never a failure of the log. */
function revokeView(e: unknown, index: number, legs: Kid[]) {
    const r = readRevoke(e), at = (s: string) => (s ? when(s) : "—"), row = (a: string, b: Kid, mono = false) => [h("dt", {}, a), h("dd", mono ? { class: "ex-mono" } : {}, b)];
    document.title = `${say(`Entry #${index}`, `ធាតុ #${index}`)} · B-Explorer`;
    view.replaceChildren(head(say(`Entry #${n(index)}`, `ធាតុ #${n(index)}`)),
        card(h("h2", {}, say(...BY_KIND[r.by])), r.by === "other" ? null : h("p", {}, say(...WHO[r.by])), h("p", {}, say(...backed(at(r.compromised), at(r.witnessedAt)))), r.by === "operator" ? h("p", { class: "fine" }, say(...ENROLLED)) : null,
            h("dl", { class: "ex-kv ex-gap" }, ...row(say("Reported by", "រាយការណ៍ដោយ"), say(...REPORTED_BY[r.by])), ...row(say("From", "ចាប់ពី"), at(r.compromised)), ...row(say("Known", "បានដឹង"), at(r.witnessedAt)),
                ...row(say("Keys", "កូនសោ"), h("div", {}, keyCount(r.keys.length), ...r.keys.map((k) => h("div", { class: "ex-mono" }, short(k))))))),
        card(h("p", {}, say(...NOTHING_REMOVED))),
        card(h("h2", {}, say("Checked in your browser", "បានពិនិត្យក្នុងកម្មវិធីរុករករបស់អ្នក")), ...legs), tickNote(),
        card(h("h2", {}, say("Check it yourself", "ពិនិត្យដោយខ្លួនឯង")), h("p", {}, say("To check the whole log without trusting this page, run:", "ដើម្បីពិនិត្យកំណត់ហេតុទាំងមូលដោយមិនទុកចិត្តទំព័រនេះ សូមដំណើរការ៖")), code("npx @333eco/origin-verify audit")),
        link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
}

/* ─────────────── Corpus ─────────────── */
interface Doc { slug: string; title: string; subtitle?: string | null; genre: string; date: string; repo: string; path: string; licence: string; sha256: string; doi: string | null; archive_matches_today: boolean | null; opentimestamps: boolean; source_url: string | null; read_at: string | null }
let docs: Doc[] | null = null, filter = "", shownDocs = PAGE;
// One filter, by kind. In the address, so a filtered list can be shared and Back returns to it. No counts on the buttons: this site keeps no counters.
const KINDS: [string, string, string, string[]][] = [
    ["", "All", "ទាំងអស់", []], ["defensive-publications", "Defensive publications", "ការបោះពុម្ពការពារ", ["defensive-publications"]], ["essays", "Essays", "អត្ថបទ", ["essays"]],
    ["positions", "Positions", "ជំហរ", ["positions"]], ["white-papers", "White papers", "ឯកសារស", ["white-papers"]], ["letters", "Letters", "លិខិត", ["letters"]], ["other", "Other", "ផ្សេងៗ", ["program", "about"]],
];
const kindNow = () => { const k = new URLSearchParams(location.search).get("kind") ?? ""; return KINDS.some((x) => x[0] === k) ? k : ""; };
const GENRES: Record<string, [string, string]> = { "defensive-publications": ["Defensive publication", "ការបោះពុម្ពការពារ"], essays: ["Essay", "អត្ថបទ"], positions: ["Position", "ជំហរ"], "white-papers": ["White paper", "ឯកសារស"], letters: ["Letter", "លិខិត"], program: ["Program", "កម្មវិធី"], about: ["About", "អំពី"] };
const genre = (g: string) => GENRES[g]?.[isKm() ? 1 : 0] ?? g;
/** A paper's two lines. A subtitle it declares sits under its whole title, as on the paper's own page; with none declared, a colon marks where one starts. A letter's subtitle is only its date, already on the line below. */
const titleLines = (d: Doc): [string, string | null] => {
    if (d.genre === "letters") return [d.title, null];
    if (d.subtitle) return [d.title, d.subtitle.replace(/\\"/g, '"')];
    const at = d.title.indexOf(": ");
    return at < 0 ? [d.title, null] : [d.title.slice(0, at), d.title.slice(at + 2)];
};
/** The index holds a subtitle as its front matter wrote it, so *these* are italics. */
const subtitleLine = (s: string) => h("p", { class: "ex-sub" }, ...s.split(/\*([^*]+)\*/).map((x, i) => (i % 2 ? h("em", {}, x) : x)));
const cardTitle = (d: Doc) => { const [main, sub] = titleLines(d); return [h("b", {}, main), sub ? subtitleLine(sub) : null]; };
const docHead = (d: Doc, lede: string) => { const [main, sub] = titleLines(d); return h("div", {}, h("h1", {}, main), sub ? subtitleLine(sub) : null, h("p", { class: "lede" }, lede)); };
async function readDocs() {
    if (docs) return docs;
    const r = await fetch(INDEX);
    if (!r.ok) throw new Error(String(r.status));
    docs = ((await r.json()).documents as Doc[]).sort((a, b) => dayOf(b.date).localeCompare(dayOf(a.date)) || a.title.localeCompare(b.title));
    return docs;
}
// ⭐ HELD PAPERS (founder 2026-11-20: "yes" — the corpus page "seems to be missing the latest papers"). The index serves a paper only
//   after its first archive deposit; until then it is HELD (`corpus.333.eco/holds.json`), and the index's public manifest lists it.
//   They are timestamped already, so they sit in the one list by date (the newest at the top), marked "Not yet archived": title, kind and date from the paper's own front matter in the public
//   repository, a link to its page, and "Bitcoin" only if its proof file loads. ⛔ The hold's reason is never shown here (it is the
//   institution's workflow, not the paper's). A failed read shows no group — never a claim that there is none.
const MANIFEST = "https://corpus.333.eco/manifest.json";
/** Where a person reads a paper: the library, in their language (founder 2026-12-24). `read_at`, its first page, is still what the archive check asks about. */
const readHref = (slug: string) => `https://corpus.333.eco${isKm() ? "/km" : ""}/read/${encodeURIComponent(slug)}`;
interface Held { slug: string; title: string; genre: string; date: string; ots: boolean }
let held: Held[] | null = null;
async function readHeld(list: Doc[]): Promise<Held[]> {
    if (held) return held;
    const r = await fetch(MANIFEST); if (!r.ok) throw new Error(String(r.status));
    const bases = new Map<string, string>();
    for (const d of list) if (d.source_url && d.source_url.endsWith(d.path)) bases.set(d.repo, d.source_url.slice(0, d.source_url.length - d.path.length));
    const rows = ((await r.json()).held_documents ?? []) as { slug: string; repo: string; path: string }[];
    const out = await Promise.all(rows.map(async (x): Promise<Held | null> => {
        const base = bases.get(x.repo); if (!base) return null;
        const src = base + x.path, res = await fetch(src); if (!res.ok) return null;
        const fm = /^---\n([\s\S]*?)\n---/.exec(await res.text())?.[1] ?? "";
        const get = (k: string) => (new RegExp(`^${k}:\\s*(.*)$`, "m").exec(fm)?.[1] ?? "").trim().replace(/^"(.*)"$/, "$1");
        const ots = await fetch(`${src}.ots`).then((o) => o.ok).catch(() => false);
        return { slug: x.slug, title: get("title") || x.slug, genre: x.path.split("/")[0], date: get("date"), ots };
    }));
    held = (out.filter(Boolean) as Held[]).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    return held;
}
const cantRead = (title: Node) => view.replaceChildren(title, card(leg(false, say("The corpus index can't be read right now", "មិនអាចអានសន្ទស្សន៍ឯកសារបានឥឡូវនេះទេ"), say("Try again in a little while.", "សូមសាកល្បងម្តងទៀតបន្តិចក្រោយ។"))));
async function corpusPage() {
    const title = head(say("Corpus", "សារពើភ័ណ្ឌឯកសារ"), say("Every paper and essay is timestamped when its text changes, so anyone can check that today's text is the text that was published.", "ឯកសារ និងអត្ថបទនីមួយៗត្រូវបានបោះត្រាពេលវេលានៅពេលអត្ថបទរបស់វាផ្លាស់ប្តូរ ដូច្នេះអ្នកណាក៏អាចពិនិត្យថាអត្ថបទថ្ងៃនេះគឺជាអត្ថបទដែលបានបោះពុម្ព។"));
    if (!docs) view.replaceChildren(title, card(h("p", { role: "status" }, say("Reading the index…", "កំពុងអានសន្ទស្សន៍…"))));
    let list: Doc[];
    try { list = await readDocs(); } catch { return cantRead(title); }
    if (route().name !== "corpus") return;
    let kind = kindNow(), heldList: Held[] = held ?? [];
    const kinds = h("div", { class: "ex-kinds", role: "group", "aria-label": say("Kind of document", "ប្រភេទឯកសារ") });
    const box = h("div", {}), input = h("input", { type: "search", value: filter, "aria-label": say("Search by title", "ស្វែងរកតាមចំណងជើង"), placeholder: say("Search by title", "ស្វែងរកតាមចំណងជើង"), oninput: (e: Event) => { filter = (e.target as HTMLInputElement).value; shownDocs = PAGE; fill(); } });
    const fill = () => {
        const genres = KINDS.find((x) => x[0] === kind)![3], kept = genres.length ? list.filter((d) => genres.includes(d.genre)) : list;
        const q = filter.trim().toLowerCase(), hits = q ? kept.filter((d) => `${d.title} ${titleLines(d)[1] ?? ""}`.replace(/\*/g, "").toLowerCase().includes(q) || d.slug.includes(q) || d.sha256.startsWith(q.replace(/\s/g, ""))) : kept;
        kinds.replaceChildren(...KINDS.map(([k, en, km]) => h("button", { type: "button", class: k === kind ? "pill on" : "pill", "aria-pressed": k === kind ? "true" : "false", onclick: () => { kind = k; shownDocs = PAGE; history.replaceState(null, "", k ? `/corpus?kind=${k}` : "/corpus"); fill(); } }, say(en, km))));
        const heldHits = heldList.filter((x) => (!genres.length || genres.includes(x.genre)) && (!q || x.title.toLowerCase().includes(q) || x.slug.includes(q)));
        const all: (Doc | Held)[] = [...hits, ...heldHits].sort((a, b) => dayOf(b.date).localeCompare(dayOf(a.date)));
        box.replaceChildren(...([h("p", { class: "fine ex-count" }, say(all.length === 1 ? "1 document" : `${n(all.length)} documents`, `${n(all.length)} ឯកសារ`)),
            heldHits.length ? h("p", { class: "fine" }, say(`${n(heldHits.length)} of them are timestamped but not yet archived: each joins the index, with its archive copy, later.`, `${n(heldHits.length)} ក្នុងចំណោមនោះត្រូវបានបោះត្រាពេលវេលា ប៉ុន្តែមិនទាន់ដាក់បណ្ណសារ៖ នីមួយៗនឹងចូលសន្ទស្សន៍ ជាមួយច្បាប់ចម្លងបណ្ណសាររបស់វា នៅពេលក្រោយ។`)) : null,
            ...all.slice(0, shownDocs).map((d) => "sha256" in d
                ? h("a", { class: "card ex-doc", href: `/corpus/${d.slug}` }, ...cardTitle(d), h("span", {}, `${genre(d.genre)} · ${date(d.date)} · `, h("span", { class: "ex-mono" }, short(d.sha256))),
                    h("span", { class: "ex-chips" }, d.opentimestamps ? h("span", { class: "pill on" }, "Bitcoin") : null, d.doi ? h("span", { class: "pill on" }, "DOI") : null))
                : h("a", { class: "card ex-doc", href: readHref(d.slug), rel: "noopener" }, h("b", {}, d.title), h("span", {}, `${genre(d.genre)} · ${date(d.date)}`),
                    h("span", { class: "ex-chips" }, d.ots ? h("span", { class: "pill on" }, "Bitcoin") : null, h("span", { class: "pill" }, say("Not yet archived", "មិនទាន់ដាក់បណ្ណសារ"))))),
            all.length > shownDocs ? h("button", { type: "button", class: "btn ghost ex-more", onclick: () => { shownDocs += PAGE; fill(); } }, say("Show more", "បង្ហាញបន្ថែម")) : null].filter(Boolean) as Node[]));
    };
    fill();
    if (!held) void readHeld(list).then((x) => { heldList = x; if (route().name === "corpus") fill(); }).catch(() => {});
    view.replaceChildren(title, kinds, h("form", { class: "ex-search", role: "search", onsubmit: (e: Event) => e.preventDefault() }, input), box);
}
/** The SHA-256 of the text at a public address, hashed here once per page load (the today leg and the version history both need it); null when it can't be read. */
const textHashes = new Map<string, Promise<string | null>>();
const textHash = (url: string) => { let p = textHashes.get(url); if (!p) { p = fetch(url).then(async (r) => (r.ok ? hex(await sha256(new Uint8Array(await r.arrayBuffer()))) : null)).catch(() => null); textHashes.set(url, p); } return p; };
/** Three checks that run here against the public repository. A failed fetch says "couldn't check", never "failed". */
async function liveLegs(d: Doc, into: HTMLElement) {
    const put = (key: string, node: Node) => into.querySelector(`[data-leg="${key}"]`)?.replaceWith(node);
    if (!d.source_url) { put("today", leg(null, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា"), say("This one's source isn't in a public repository.", "ប្រភពនេះមិនមាននៅក្នុងឃ្លាំងសាធារណៈទេ។"))); put("btc", leg(d.opentimestamps ? null : false, "Bitcoin", say("The proof lives beside the source.", "ភស្តុតាងនៅជាមួយប្រភព។"))); put("tsa", h("span", {})); return; }
    await Promise.all([
        (async () => {
            try {
                const got = await textHash(d.source_url!); if (got === null) throw new Error();
                put("today", got === d.sha256 ? leg(true, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា"), say("The repository's text has this fingerprint, hashed here just now. ", "អត្ថបទរបស់ឃ្លាំងមានស្នាមម្រាមដៃនេះ ដែលបានហាសនៅទីនេះមុននេះបន្តិច។ "), source(viewHref(d.source_url!))) : leg(null, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា"), say("The repository's text is newer than this index. The index catches up when the change finishes its chain.", "អត្ថបទរបស់ឃ្លាំងថ្មីជាងសន្ទស្សន៍នេះ។ សន្ទស្សន៍តាមទាន់នៅពេលការផ្លាស់ប្តូរបញ្ចប់ខ្សែសង្វាក់របស់វា។")));
            } catch { put("today", leg(null, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា"), say("The repository can't be read right now, so this wasn't checked.", "មិនអាចអានឃ្លាំងបានឥឡូវនេះទេ ដូច្នេះនេះមិនត្រូវបានពិនិត្យទេ។"))); }
        })(),
        (async () => {
            const proofUrl = `${d.source_url}.ots`;
            try {
                const r = await fetch(proofUrl); if (!r.ok) throw new Error();
                const digest = Uint8Array.from(d.sha256.match(/../g)!.map((x) => parseInt(x, 16)));
                const a = await anchorOf(new Uint8Array(await r.arrayBuffer()), digest);
                if (!a.ok) return put("btc", leg(null, "Bitcoin", say("The repository's proof is for a newer version of the text than this index.", "ភស្តុតាងរបស់ឃ្លាំងគឺសម្រាប់កំណែថ្មីជាងនៃអត្ថបទជាងសន្ទស្សន៍នេះ។"), " ", link(viewHref(proofUrl), say("The proof", "ភស្តុតាង"))));
                if (a.height === undefined) return put("btc", leg(null, "Bitcoin", say("Waiting for a block. This takes a few hours. ", "កំពុងរង់ចាំប្លុក។ វាចំណាយពេលពីរបីម៉ោង។ "), link(viewHref(proofUrl), say("The proof", "ភស្តុតាង"))));
                put("btc", a.checked === true ? leg(true, "Bitcoin", blockLink(a.height), ". ", say(`The proof leads from this text to this block, whose header was read from mempool.space just now. Mined ${date(a.time!)}. `, `ភស្តុតាងនាំពីអត្ថបទនេះទៅប្លុកនេះ ដែលក្បាលរបស់វាត្រូវបានអានពី mempool.space មុននេះបន្តិច។ បានជីកនៅ ${date(a.time!)}។ `), link(viewHref(proofUrl), say("The proof", "ភស្តុតាង")))
                    : a.checked === false ? leg(false, "Bitcoin", blockLink(a.height), ". ", say("This block's header, as mempool.space serves it, doesn't hold this proof. ", "ក្បាលប្លុកនេះ ដូចដែល mempool.space ផ្តល់ឱ្យ មិនមានភស្តុតាងនេះទេ។ "), link(viewHref(proofUrl), say("The proof", "ភស្តុតាង")))
                    : leg(null, "Bitcoin", blockLink(a.height), ". ", say("The proof commits to this text and names this block, which couldn't be read just now. Confirm it with the OpenTimestamps tool: ", "ភស្តុតាងបញ្ជាក់អត្ថបទនេះ ហើយដាក់ឈ្មោះប្លុកនេះ ដែលមិនអាចអានបានឥឡូវនេះ។ សូមបញ្ជាក់វាដោយឧបករណ៍ OpenTimestamps៖ "), link(viewHref(proofUrl), say("the proof", "ភស្តុតាង"))));
            } catch { put("btc", leg(null, "Bitcoin", say("The proof can't be read right now, so this wasn't checked.", "មិនអាចអានភស្តុតាងបានឥឡូវនេះទេ ដូច្នេះនេះមិនត្រូវបានពិនិត្យទេ។"))); }
        })(),
        (async () => {
            // The repository's manifests are dated, so the newest few can be read without listing anything. ⛔ The tick needs the manifest's
            // OWN tokens, checked here (2026-11-20): it was given for the manifest's text alone, which no authority's signature was read for.
            const m = /^(https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/)(.+)$/.exec(d.source_url!);
            const base = m?.[1], path = m?.[2], folder = base ? `${base.replace("raw.githubusercontent.com", "github.com").replace(/\/([^/]+)\/$/, "/tree/$1/")}timestamps/manifests` : "";
            if (!base) return put("tsa", h("span", {}));
            const title = say("Timestamp authorities", "អាជ្ញាធរបោះត្រាពេលវេលា"), manifests = () => link(folder, say("The manifests", "បញ្ជី"));
            for (let back = 0; back < 10; back++) {
                const day = new Date(Date.now() - back * 864e5 + 864e5).toISOString().slice(0, 10), url = `${base}timestamps/manifests/${day}.sha256`;
                let bytes: Uint8Array;
                try { const r = await fetch(url); if (!r.ok) continue; bytes = new Uint8Array(await r.arrayBuffer()); } catch { continue; /* try an older one */ }
                if (!text(bytes).split("\n").includes(`${d.sha256}  ${path}`)) return put("tsa", leg(null, title, say(`Not in the ${day} manifest. A change joins the next one. `, `មិននៅក្នុងបញ្ជី ${day} ទេ។ ការផ្លាស់ប្តូរចូលក្នុងបញ្ជីបន្ទាប់។ `), manifests()));
                const tokens = await manifestTokens(url, bytes), signed = tokens.filter((t) => t.ok), first = signed.map((t) => t.time!).sort((a, b) => +new Date(a) - +new Date(b))[0];
                return put("tsa", signed.length ? leg(true, title, say(`In the ${day} manifest, which ${signed.map((t) => t.name).join(", ")} signed no later than ${when(first)}. `, `នៅក្នុងបញ្ជី ${day} ដែល ${signed.map((t) => t.name).join(", ")} បានចុះហត្ថលេខា មិនយឺតជាង ${when(first)}។ `), manifests())
                    : tokens.some((t) => t.ok === false) ? leg(false, title, say(`In the ${day} manifest, but its authorities' tokens don't verify. `, `នៅក្នុងបញ្ជី ${day} ប៉ុន្តែសញ្ញារបស់អាជ្ញាធររបស់វាមិនត្រឹមត្រូវទេ។ `), manifests())
                    : leg(null, title, say(`Listed in the ${day} manifest. Its authorities' tokens couldn't be read just now, so this wasn't checked. `, `មាននៅក្នុងបញ្ជី ${day}។ មិនអាចអានសញ្ញារបស់អាជ្ញាធររបស់វាបានឥឡូវនេះទេ ដូច្នេះនេះមិនត្រូវបានពិនិត្យទេ។ `), manifests()));
            }
            put("tsa", leg(null, title, say("No recent manifest could be read, so this wasn't checked. ", "មិនអាចអានបញ្ជីថ្មីៗបានទេ ដូច្នេះនេះមិនត្រូវបានពិនិត្យទេ។ "), manifests()));
        })(),
    ]);
}
/* The paper's history. Everything is read from where it lives, in this browser; what can't be read leaves a gap, never a failure. */
interface Version { digest: string; proof: string; anchor: Anchor; commit?: string; day?: string; manifest?: string }
interface History { versions: Version[]; today?: string; proofsRead: boolean; partial: boolean; repo?: string; branch?: string; path?: string; firstCommit?: string; gitRead: boolean; gitFailed: boolean; zenodo?: { at: string; url: string }; archive?: { at: string; url: string }; archiveUnsure?: boolean; tdcommons?: { at: string; url: string }; publicRead: boolean }
async function readProofs(d: Doc, x: History) {
    const files: { url: string; bytes: Uint8Array }[] = [];
    for (let r = 1; ; r++) {
        const url = `${d.source_url}.r${r}.ots`;
        try { const res = await fetch(url); if (!res.ok) { if (res.status !== 404) x.partial = true; break; } files.push({ url, bytes: new Uint8Array(await res.arrayBuffer()) }); } catch { x.partial = true; break; }
    }
    try { const url = `${d.source_url}.ots`, res = await fetch(url); if (res.ok) files.push({ url, bytes: new Uint8Array(await res.arrayBuffer()) }); else x.partial = true; } catch { x.partial = true; }
    const read = await Promise.all(files.map(async (f): Promise<Version | null> => {
        const digest = otsDigest(f.bytes); if (!digest) return null;
        return { digest, proof: f.url, anchor: await anchorOf(f.bytes, Uint8Array.from(digest.match(/../g)!.map((c) => parseInt(c, 16)))) };
    }));
    x.versions = read.filter(Boolean) as Version[]; x.proofsRead = true;
}
/** When the public first saw it: Zenodo's own record of the first version, and the Internet Archive's first capture of its page. */
async function readPublic(d: Doc, x: History) {
    const zenodo = (async () => {
        const id = /zenodo\.(\d+)$/.exec(d.doi ?? "")?.[1]; if (!id) return;
        try { const hit = (await (await fetch(`https://zenodo.org/api/records/${id}/versions?size=1&sort=oldest`)).json()).hits.hits[0]; if (hit?.created) x.zenodo = { at: hit.created, url: hit.links?.self_html ?? `https://zenodo.org/records/${hit.id}` }; } catch { /* a gap */ }
    })();
    const addresses = d.read_at ? [d.read_at.replace(/^https?:\/\//, "")] : [];
    if (addresses[0]?.startsWith("thonly.org/")) addresses.push(`thonly.org/research/${d.slug}`); // the address papers had before /publications
    // A541: the lookup sometimes fails or answers empty on one load, so the date changed between visits. Each address is asked up to three
    // times; three plain "none" answers mean none, and any failed request is said on the page instead of showing a date that may be late.
    const archive = Promise.all(addresses.map(async (a) => {
        let failed = false;
        for (let k = 0; k < 3; k++) {
            try {
                const r = await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(a)}&timestamp=19960101`);
                if (!r.ok) throw new Error(String(r.status));
                const c = (await r.json()).archived_snapshots?.closest, t = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(c?.timestamp ?? "");
                if (c?.available && t) { const at = `${t[1]}-${t[2]}-${t[3]}T${t[4]}:${t[5]}:${t[6]}Z`; if (!x.archive || at < x.archive.at) x.archive = { at, url: String(c.url).replace(/^http:/, "https:") }; return; }
            } catch { failed = true; }
            await new Promise((r) => setTimeout(r, 400 * (k + 1)));
        }
        if (failed) x.archiveUnsure = true;
    }));
    const tdcommons = (async () => {
        if (d.genre !== "defensive-publications" || !x.repo) return;
        try {
            const entry = (await (await fetch(`https://raw.githubusercontent.com/${x.repo}/${x.branch}/defensive-publications/submitted/manifest.json`)).json()).entries.find((e: { slug: string }) => e.slug === d.slug);
            const first = [entry, ...(entry?.prior_postings ?? [])].filter((p) => p?.posted && p.url).sort((a, b) => a.posted.localeCompare(b.posted))[0];
            if (first) x.tdcommons = { at: first.posted, url: first.url };
        } catch { /* a gap */ }
    })();
    await Promise.all([zenodo, archive, tdcommons]); x.publicRead = true;
}
/** Finds each version's text in the repository's history by hashing it, then the first signed manifest that names it. */
async function readRepository(x: History, paint: () => void) {
    const apiBase = `https://api.github.com/repos/${x.repo}`, list = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    try {
        const commits: { sha: string; commit: { committer: { date: string } } }[] = await list(`${apiBase}/commits?sha=${x.branch}&path=${encodeURIComponent(x.path!)}&per_page=100`);
        if (commits.length && commits.length < 100) x.firstCommit = commits[commits.length - 1].commit.committer.date;
        const want = new Map(x.versions.map((v) => [v.digest, v]));
        let left = want.size;
        for (let i = 0; i < commits.length && left > 0; i += 6) {
            await Promise.all(commits.slice(i, i + 6).map(async (c) => {
                try {
                    const r = await fetch(`https://raw.githubusercontent.com/${x.repo}/${c.sha}/${x.path}`); if (!r.ok) return;
                    const v = want.get(hex(await sha256(new Uint8Array(await r.arrayBuffer()))));
                    if (v && !v.commit) { v.commit = c.sha; v.day = c.commit.committer.date.slice(0, 10); left--; }
                } catch { /* a gap */ }
            }));
            paint();
        }
        const days = ((await list(`${apiBase}/contents/timestamps/manifests?ref=${x.branch}`)) as { name: string }[]).map((f) => f.name).filter((f) => /^\d{4}-\d{2}-\d{2}\.sha256$/.test(f)).map((f) => f.slice(0, 10)).sort();
        const texts = new Map<string, Promise<string>>();
        const manifest = (day: string) => { let t = texts.get(day); if (!t) { t = fetch(`https://raw.githubusercontent.com/${x.repo}/${x.branch}/timestamps/manifests/${day}.sha256`).then((r) => (r.ok ? r.text() : "")).catch(() => ""); texts.set(day, t); } return t; };
        await Promise.all(x.versions.map(async (v) => {
            if (!v.day) return;
            const from = days.findIndex((m) => m >= v.day!); if (from < 0) return;
            for (const m of days.slice(from, from + 2)) if ((await manifest(m)).includes(`${v.digest}  `)) { v.manifest = m; return; } // a same-day manifest can predate the commit
        }));
    } catch { x.gitFailed = true; }
    x.gitRead = true;
}
const histories = new Map<string, { x: History; paint: () => void }>();
function historyOf(d: Doc, paint: () => void) {
    let e = histories.get(d.slug);
    if (e) { e.paint = paint; paint(); return e.x; }
    const x: History = { versions: [], proofsRead: false, partial: false, gitRead: false, gitFailed: false, publicRead: false };
    const m = /^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\/(.+)$/.exec(d.source_url ?? "");
    if (m) { x.repo = m[1]; x.branch = m[2]; x.path = m[3]; }
    const entry = { x, paint }; e = entry; histories.set(d.slug, entry);
    const again = () => entry.paint();
    (async () => {
        const pub = readPublic(d, x).then(again);
        if (d.source_url) { const [today] = await Promise.all([textHash(d.source_url), readProofs(d, x)]); x.today = today ?? undefined; again(); if (x.repo && x.versions.length) await readRepository(x, again); }
        x.proofsRead = true; x.gitRead = true; again(); await pub;
    })();
    paint();
    return x;
}
/** ⛔ 2026-11-20 (the explorer's ticks): a proof file names its own fingerprint, so its block check alone says nothing about THIS paper. A
 *  version is ticked only when that fingerprint is today's text, hashed here, or the text of one of this paper's commits, hashed here. */
const tiedOf = (v: Version, x: History) => v.digest === x.today || !!v.commit;
const untied = () => say("This version's text wasn't found in the repository and hashed here to this fingerprint.", "អត្ថបទនៃកំណែនេះមិនត្រូវបានរកឃើញក្នុងឃ្លាំង ហើយហាសនៅទីនេះទៅស្នាមម្រាមដៃនេះទេ។");
const earliestOf = (x: History) => x.versions.reduce<Version | null>((best, v) => (v.anchor.height !== undefined && (!best || v.anchor.height < best.anchor.height!) ? v : best), null);
function howEarly(x: History) {
    const first = earliestOf(x), n1 = first ? x.versions.indexOf(first) + 1 : 0, reading = say("Reading…", "កំពុងអាន…");
    const proofLink = first ? link(`https://mempool.space/block/${first.anchor.height}`, say(`block ${n(first.anchor.height!)}`, `ប្លុក ${n(first.anchor.height!)}`)) : null;
    const signed = x.versions.filter((v) => v.manifest).map((v) => v.manifest!).sort()[0];
    const existed = !first
        ? leg(null, say("Earliest proof", "ភស្តុតាងដំបូងបំផុត"), x.proofsRead ? say("No proof has reached a block yet.", "មិនទាន់មានភស្តុតាងទៅដល់ប្លុកនៅឡើយទេ។") : reading)
        : leg(first.anchor.checked === true && !tiedOf(first, x) ? null : first.anchor.checked, first.anchor.time ? say(`Earliest proof: ${date(first.anchor.time)}`, `ភស្តុតាងដំបូងបំផុត៖ ${date(first.anchor.time)}`) : say("Earliest proof", "ភស្តុតាងដំបូងបំផុត"),
            say(`Version ${n(n1)} is in Bitcoin `, `កំណែទី ${n(n1)} នៅក្នុង Bitcoin `), proofLink, say(".", "។"), signed ? say(` Timestamp authorities signed a version in the ${signed} manifest.`, ` អាជ្ញាធរបោះត្រាពេលវេលាបានចុះហត្ថលេខាលើកំណែមួយនៅក្នុងបញ្ជី ${signed}។`) : null,
            first.anchor.checked === true && !tiedOf(first, x) && x.gitRead ? ` ${untied()}` : null);
    existed.classList.add("ex-first");
    const dated = [x.zenodo && { at: x.zenodo.at, node: h("p", {}, say(`Zenodo published its first version on ${date(x.zenodo.at)}. `, `Zenodo បានបោះពុម្ពកំណែដំបូងរបស់វានៅ ${date(x.zenodo.at)}។ `), link(x.zenodo.url, say("The record", "កំណត់ត្រា"))) },
        x.tdcommons && { at: x.tdcommons.at, node: h("p", {}, say(`TDCommons posted it on ${date(x.tdcommons.at)}, by this repository's record. `, `TDCommons បានបង្ហោះវានៅ ${date(x.tdcommons.at)} តាមកំណត់ត្រារបស់ឃ្លាំងនេះ។ `), link(x.tdcommons.url, say("The posting", "ការបង្ហោះ"))) },
        x.archive && { at: x.archive.at, node: h("p", {}, say(`The Internet Archive first captured its page on ${date(x.archive.at)}. `, `Internet Archive បានចាប់យកទំព័ររបស់វាដំបូងនៅ ${date(x.archive.at)}។ `), link(x.archive.url, say("The capture", "ការចាប់យក"))) }]
        .filter(Boolean).sort((a, b) => (a!.at < b!.at ? -1 : 1)) as { at: string; node: HTMLElement }[];
    const history = x.repo && x.branch && x.path ? `https://github.com/${x.repo}/commits/${x.branch}/${x.path}` : null;
    const pub = h("div", { class: "ex-leg" }, h("b", {}, dated.length ? say(`Public by ${date(dated[0].at)}`, `ជាសាធារណៈនៅ ${date(dated[0].at)}`) : say("Public by", "ជាសាធារណៈនៅ")),
        ...(dated.length ? dated.map((v) => v.node) : [h("p", {}, x.publicRead ? say("No public record gave a date just now.", "គ្មានកំណត់ត្រាសាធារណៈណាផ្តល់កាលបរិច្ឆេទឥឡូវនេះទេ។") : reading)]),
        x.archiveUnsure ? h("p", { class: "fine" }, say("The Internet Archive didn't answer every lookup just now, so its first capture may be missing here, or be earlier than shown.", "Internet Archive មិនបានឆ្លើយរាល់ការស្វែងរកឥឡូវនេះទេ ដូច្នេះការចាប់យកដំបូងរបស់វាអាចបាត់នៅទីនេះ ឬមុនជាងអ្វីដែលបង្ហាញ។")) : null,
        x.firstCommit ? h("p", {}, say(`Its repository's history starts on ${date(x.firstCommit)}. Git dates are written by the author, so this is stated, not proved. `, `ប្រវត្តិឃ្លាំងរបស់វាចាប់ផ្តើមនៅ ${date(x.firstCommit)}។ កាលបរិច្ឆេទ Git ត្រូវបានសរសេរដោយអ្នកនិពន្ធ ដូច្នេះនេះគឺត្រូវបាននិយាយ មិនមែនបានបង្ហាញទេ។ `), history ? link(history, say("The history", "ប្រវត្តិ")) : null) : null);
    return card(h("h2", {}, say("How early", "តាំងពីពេលណា")), existed, pub,
        h("p", { class: "fine ex-gap" }, say("The earliest proof covers only the earliest stamped version, and a capture shows a page as it stood that day. Anything added later dates from the first version that contains it. A proof shows a text existed, not that anyone could read it, so the two dates are kept apart.", "ភស្តុតាងដំបូងបំផុតគ្របដណ្តប់តែកំណែដំបូងបំផុតដែលបានបោះត្រាប៉ុណ្ណោះ ហើយការចាប់យកបង្ហាញទំព័រដូចដែលវាមាននៅថ្ងៃនោះ។ អ្វីដែលបានបន្ថែមក្រោយមក មានកាលបរិច្ឆេទពីកំណែដំបូងដែលមានវា។ ភស្តុតាងបង្ហាញថាអត្ថបទមាន មិនមែនថាអ្នកណាម្នាក់អាចអានវាបានទេ ដូច្នេះកាលបរិច្ឆេទទាំងពីរត្រូវបានបំបែកចេញពីគ្នា។")));
}
function versionsCard(d: Doc, x: History) {
    if (!x.proofsRead) return card(h("h2", {}, say("Versions", "កំណែ")), h("p", { role: "status" }, say("Reading the proofs…", "កំពុងអានភស្តុតាង…")));
    if (!x.versions.length) return null;
    const first = earliestOf(x), history = x.repo ? `https://github.com/${x.repo}/commits/${x.branch}/${x.path}` : null;
    const row = (v: Version, i: number) => {
        const a = v.anchor, tied = tiedOf(v, x);
        const title = a.time ? say(`Version ${n(i + 1)} · ${date(a.time)}`, `កំណែទី ${n(i + 1)} · ${date(a.time)}`) : say(`Version ${n(i + 1)}`, `កំណែទី ${n(i + 1)}`);
        const el = h("div", { class: "ex-leg ex-ver" }, h("b", { class: a.checked === true && tied ? "ex-ok" : a.checked === false ? "ex-bad" : "" }, title),
            h("span", { class: "ex-chips" }, v === first ? h("span", { class: "pill on" }, say("Earliest proof", "ភស្តុតាងដំបូងបំផុត")) : null, v.digest === d.sha256 ? h("span", { class: "pill on" }, say("Today's text", "អត្ថបទថ្ងៃនេះ")) : null),
            h("p", {}, a.height !== undefined ? link(`https://mempool.space/block/${a.height}`, say(`Block ${n(a.height)}`, `ប្លុក ${n(a.height)}`)) : say("Waiting for a block", "កំពុងរង់ចាំប្លុក"), " · ", h("span", { class: "ex-mono" }, short(v.digest)), " · ", link(viewHref(v.proof), say("The proof", "ភស្តុតាង"))),
            a.checked === false ? h("p", {}, say("This block's header, as mempool.space serves it, doesn't hold this proof.", "ក្បាលប្លុកនេះ ដូចដែល mempool.space ផ្តល់ឱ្យ មិនមានភស្តុតាងនេះទេ។")) : null,
            a.checked === true && !tied && x.gitRead ? h("p", {}, untied()) : null,
            v.manifest ? h("p", {}, say(`Signed by timestamp authorities in the ${v.manifest} manifest.`, `បានចុះហត្ថលេខាដោយអាជ្ញាធរបោះត្រាពេលវេលានៅក្នុងបញ្ជី ${v.manifest}។`)) : null,
            v.commit ? h("p", {}, link(`https://github.com/${x.repo}/blob/${v.commit}/${x.path}`, say("Read this version", "អានកំណែនេះ")), " · ", link(`https://github.com/${x.repo}/commit/${v.commit}`, say("What changed", "អ្វីដែលបានផ្លាស់ប្តូរ"))) : null);
        if (v === first) el.classList.add("ex-first");
        return el;
    };
    return card(h("h2", {}, say("Versions", "កំណែ")), ...x.versions.map(row),
        h("p", { class: "fine ex-gap" }, say("Each version here was stamped when it was released. Smaller edits between them have no proof of their own. A version's text is linked only when it was found in the repository and hashed here to the same fingerprint. ", "កំណែនីមួយៗនៅទីនេះត្រូវបានបោះត្រានៅពេលចេញផ្សាយ។ ការកែសម្រួលតូចៗរវាងពួកវាមិនមានភស្តុតាងផ្ទាល់ខ្លួនទេ។ អត្ថបទនៃកំណែមួយមានតំណតែនៅពេលវាត្រូវបានរកឃើញក្នុងឃ្លាំង ហើយបានហាសនៅទីនេះទៅស្នាមម្រាមដៃដូចគ្នា។ "), history ? link(history, say("The full history", "ប្រវត្តិទាំងមូល")) : null),
        x.partial ? h("p", { class: "fine" }, say("Some proofs couldn't be read just now, so this list may be short.", "ភស្តុតាងខ្លះមិនអាចអានបានឥឡូវនេះ ដូច្នេះបញ្ជីនេះអាចខ្លី។")) : null,
        x.gitFailed ? h("p", { class: "fine" }, say("GitHub's limit for one network was reached, so the links to each version's text aren't all here. Try again in an hour.", "ដែនកំណត់របស់ GitHub សម្រាប់បណ្តាញមួយត្រូវបានឈានដល់ ដូច្នេះតំណទៅអត្ថបទនៃកំណែនីមួយៗមិនមានទាំងអស់នៅទីនេះទេ។ សូមសាកល្បងម្តងទៀតក្នុងរយៈពេលមួយម៉ោង។")) : null);
}
async function docPage(slug: string) {
    const title = head(say("Corpus", "សារពើភ័ណ្ឌឯកសារ"));
    view.replaceChildren(title, card(h("p", { role: "status" }, say("Reading the index…", "កំពុងអានសន្ទស្សន៍…"))));
    let list: Doc[];
    try { list = await readDocs(); } catch { return cantRead(title); }
    if (route().name !== "doc") return;
    const d = list.find((x) => x.slug === slug);
    if (!d) return view.replaceChildren(title, card(h("p", {}, say("The index has no document by that name.", "សន្ទស្សន៍មិនមានឯកសារដែលមានឈ្មោះនោះទេ។"))), link("/corpus", say("All documents", "ឯកសារទាំងអស់")));
    const waiting = (key: string, t: string) => { const x = leg(null, t, say("Checking…", "កំពុងពិនិត្យ…")); x.dataset.leg = key; return x; };
    const legs = card(h("h2", {}, say("Today's text", "អត្ថបទថ្ងៃនេះ")), waiting("today", say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា")), waiting("btc", "Bitcoin"), waiting("tsa", say("Timestamp authorities", "អាជ្ញាធរបោះត្រាពេលវេលា")),
        d.doi ? leg(null, "Zenodo", link(`https://doi.org/${d.doi}`, d.doi), " · ", d.archive_matches_today ? say("The corpus index says the archived copy matches this text. Compare it yourself at the link.", "សន្ទស្សន៍ឯកសារនិយាយថាច្បាប់ចម្លងដែលបានរក្សាទុកត្រូវនឹងអត្ថបទនេះ។ សូមប្រៀបធៀបដោយខ្លួនឯងតាមតំណ។") : say("The archived copy is an earlier version.", "ច្បាប់ចម្លងដែលបានរក្សាទុកគឺជាកំណែមុន។")) : null,
        leg(null, say("Corpus index", "សន្ទស្សន៍ឯកសារ"), say("corpus.333.eco serves this fingerprint.", "corpus.333.eco ផ្តល់ស្នាមម្រាមដៃនេះ។")));
    const earlyBox = h("div", {}), versionsBox = h("div", {});
    const paint = () => { const x = histories.get(d.slug)?.x; if (!x || route().name !== "doc") return; earlyBox.replaceChildren(howEarly(x)); const v = versionsCard(d, x); if (v) versionsBox.replaceChildren(v); else versionsBox.replaceChildren(); };
    view.replaceChildren(docHead(d, `${genre(d.genre)} · ${date(d.date)} · ${d.licence}`),
        card(h("dl", { class: "ex-kv" }, h("dt", {}, say("Fingerprint (SHA-256)", "ស្នាមម្រាមដៃ (SHA-256)")), h("dd", { class: "ex-mono" }, full(d.sha256)), h("dt", {}, say("Source", "ប្រភព")), h("dd", {}, d.source_url ? link(viewHref(d.source_url), d.path) : d.path)), d.read_at ? h("p", { class: "ex-gap" }, link(readHref(d.slug), say("Read it", "អានវា"))) : null),
        earlyBox, versionsBox, legs, tickNote(), card(h("p", {}, say("A timestamp proves when this text existed. It never proves that the text is true.", "ត្រាពេលវេលាបង្ហាញថាអត្ថបទនេះមាននៅពេលណា។ វាមិនដែលបង្ហាញថាអត្ថបទនេះពិតទេ។")), h("p", { class: "fine ex-gap" }, say("Your browser reads this page's dates directly from mempool.space, GitHub, Zenodo and the Internet Archive.", "កម្មវិធីរុករករបស់អ្នកអានកាលបរិច្ឆេទនៃទំព័រនេះដោយផ្ទាល់ពី mempool.space, GitHub, Zenodo និង Internet Archive។"))), link("/corpus", say("All documents", "ឯកសារទាំងអស់")));
    historyOf(d, paint);
    await liveLegs(d, legs);
}

/* ─────────────── Reading a proof file ───────────────
   Three of the files behind the Source links are binary or served as binary, so a browser only downloads them. This reads the same bytes here and says what they hold, beside the original. */
const hexDump = (b: Uint8Array) => { const lines: string[] = []; for (let i = 0; i < b.length; i += 16) lines.push(`${i.toString(16).padStart(6, "0")}  ${hex(b.subarray(i, i + 16)).replace(/(..)/g, "$1 ").trim()}`); return lines.join("\n"); };
const raw = (body: string, open = false) => h("details", open ? { open: true } : {}, h("summary", {}, say("The file itself", "ឯកសារផ្ទាល់")), h("pre", { class: "code ex-raw" }, h("code", {}, body)));
// ⭐ A checkpoint's file, whole and in its own order, with the signatures that are not counted yet folded away (founder 2026-11-20,
//   roadmap A542): the README names an outside witness only once it is one, so those lines sit one click down, never hidden. The
//   signed text and the log's own signature stay open. Split by the line's key name: the log signs as its origin.
const checkpointRaw = (note: string, origin: string, others: number) => {
    if (!others) return raw(note, true);
    const at = note.indexOf("\n\n") + 2, lines = note.slice(at).split("\n").filter(Boolean);
    const own = lines.filter((l) => l.startsWith(`— ${origin} `)), rest = lines.filter((l) => !l.startsWith(`— ${origin} `));
    return h("details", { open: true }, h("summary", {}, say("The file itself", "ឯកសារផ្ទាល់")),
        h("pre", { class: "code ex-raw" }, h("code", {}, note.slice(0, at) + own.join("\n"))),
        h("details", {}, h("summary", {}, say(`${count(rest.length, "other signature", "other signatures")}, not counted yet`, `ហត្ថលេខាផ្សេងទៀត ${n(rest.length)} មិនទាន់ត្រូវបានរាប់`)),
            h("pre", { class: "code ex-raw" }, h("code", {}, rest.join("\n")))));
};
const openOriginal = (src: string) => h("a", { class: "btn ghost", href: src, rel: "noopener" }, say("Open the original", "បើកឯកសារដើម"));
const original = (src: string) => h("a", { class: "btn ghost", href: src, download: "" }, say("Download the original", "ទាញយកឯកសារដើម"));
/** ⛔ Reads only the log's own proof files and the proofs beside the corpus's documents, so this page can't be made to show anything else under this address. */
async function viewable(src: string) {
    let u: URL; try { u = new URL(src); } catch { return null; }
    if (u.protocol !== "https:" || u.search || u.hash) return null;
    if (u.host === "log.333.eco") {
        const ots = /^\/origin\/stamps\/(\d+)\.ots$/.exec(u.pathname), tsr = /^\/origin\/stamps\/(\d+)\.([a-z0-9-]+)\.tsr$/.exec(u.pathname), tile = /^\/origin\/tile\/entries\/((?:x\d{3}\/)*\d{3})(?:\.p\/\d{1,3})?$/.exec(u.pathname);
        const note = /^\/origin\/checkpoint(?:s\/\d+)?$/.test(u.pathname);
        if (note) return { kind: "checkpoint" as const };
        if (ots) return { kind: "ots" as const, size: Number(ots[1]) };
        if (tsr) return { kind: "tsr" as const, size: Number(tsr[1]), authority: tsr[2] };
        if (tile) return { kind: "tile" as const, first: Number(tile[1].replace(/[x/]/g, "")) * 256 };
        return null;
    }
    if (u.host !== "raw.githubusercontent.com") return null;
    const list = await readDocs(), doc = list.find((d) => d.source_url === u.href);
    if (doc) return { kind: "doc" as const, doc };
    return list.some((d) => d.source_url && u.href.startsWith(d.source_url) && /^\.(?:r\d+\.)?ots$/.test(u.href.slice(d.source_url.length))) ? { kind: "ots" as const, size: null } : null;
}
async function viewPage(src: string, entry: number | null) {
    const back = src.startsWith(LOG) ? link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")) : link("/corpus", say("All documents", "ឯកសារទាំងអស់"));
    const title = (lede?: string) => head(say("A proof file", "ឯកសារភស្តុតាង"), lede);
    view.replaceChildren(title(), card(h("p", { role: "status" }, say("Reading the file…", "កំពុងអានឯកសារ…"))));
    const what = await viewable(src).catch(() => null);
    if (!what) return view.replaceChildren(title(), card(leg(false, say("This page can't open that address", "ទំព័រនេះមិនអាចបើកអាសយដ្ឋាននោះបានទេ"), say("It reads only the log's own files, and the published documents and their proofs.", "វាអានតែឯកសាររបស់កំណត់ហេតុ និងឯកសារដែលបានបោះពុម្ព និងភស្តុតាងរបស់វាប៉ុណ្ណោះ។"))), link("/origin", say("All records", "កំណត់ត្រាទាំងអស់")));
    let bytes: Uint8Array;
    try { const r = await fetch(src); if (!r.ok) throw new Error(String(r.status)); bytes = new Uint8Array(await r.arrayBuffer()); }
    catch { return view.replaceChildren(title(), card(leg(null, say("The file can't be read right now", "មិនអាចអានឯកសារបានឥឡូវនេះទេ"), say("Try again in a little while, or download it.", "សូមសាកល្បងម្តងទៀតបន្តិចក្រោយ ឬទាញយកវា។"))), original(src), back); }
    if (what.kind === "checkpoint") {
        const note = text(bytes), got = await checkCheckpoint(note, trust).catch(() => ({ ok: false, why: say("It couldn't be read.", "មិនអាចអានវាបានទេ។") }) as any), [origin, size, root] = note.split("\n");
        const others = Math.max(0, note.slice(note.indexOf("\n\n") + 2).split("\n").filter(Boolean).length - 1);
        return view.replaceChildren(head(say("A checkpoint", "checkpoint"), say("The log's signed statement of how long it is and what its root hash is. Every record it holds leads to that root.", "សេចក្តីថ្លែងដែលបានចុះហត្ថលេខារបស់កំណត់ហេតុអំពីប្រវែងរបស់វា និងហាសឫសរបស់វា។ កំណត់ត្រានីមួយៗដែលវាផ្ទុកនាំទៅឫសនោះ។")),
            card(got.ok ? leg(true, say("The log's signature", "ហត្ថលេខារបស់កំណត់ហេតុ"), say("Checked here against the log's published key.", "បានពិនិត្យនៅទីនេះធៀបនឹងសោដែលបានបោះពុម្ពរបស់កំណត់ហេតុ។")) : leg(false, say("The log's signature", "ហត្ថលេខារបស់កំណត់ហេតុ"), got.why ?? ""),
                h("dl", { class: "ex-kv ex-gap" }, h("dt", {}, say("The log", "កំណត់ហេតុ")), h("dd", { class: "ex-mono" }, origin), h("dt", {}, say("Its size", "ទំហំរបស់វា")), h("dd", {}, count(Number(size), "entry", "entries")), h("dt", {}, say("Its root", "ឫសរបស់វា")), h("dd", { class: "ex-mono" }, root)),
                others ? h("p", { class: "ex-gap" }, say(`The file holds ${count(others, "other signature", "other signatures")}. They aren't counted yet. `, `ឯកសារមានហត្ថលេខាផ្សេងទៀត ${n(others)}។ ពួកវាមិនទាន់ត្រូវបានរាប់ទេ។ `), link("https://developers.333.eco/verify#tree", say("How the log holds together", "របៀបដែលកំណត់ហេតុរក្សាភាពជាប់គ្នា"))) : null, checkpointRaw(note, origin, others)), tickNote(), openOriginal(src), back);
    }
    if (what.kind === "doc") {
        const d = what.doc, got = hex(await sha256(bytes));
        return view.replaceChildren(docHead(d, say("This document's text, as its public repository holds it.", "អត្ថបទនៃឯកសារនេះ ដូចដែលឃ្លាំងសាធារណៈរបស់វារក្សាទុក។")),
            card(got === d.sha256 ? leg(true, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា"), say("This text was hashed here just now, and it matches the index.", "អត្ថបទនេះត្រូវបានហាសនៅទីនេះមុននេះបន្តិច ហើយវាត្រូវនឹងសន្ទស្សន៍។")) : leg(null, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា"), say("This text is newer than the index, or differs from it. The index catches up when a change finishes its chain.", "អត្ថបទនេះថ្មីជាងសន្ទស្សន៍ ឬខុសពីវា។ សន្ទស្សន៍តាមទាន់នៅពេលការផ្លាស់ប្តូរបញ្ចប់ខ្សែសង្វាក់របស់វា។")),
                h("p", { class: "ex-mono ex-gap" }, full(got)), raw(text(bytes), true)), tickNote(), openOriginal(src), link(`/corpus/${d.slug}`, say("Back to its page", "ត្រឡប់ទៅទំព័ររបស់វា")));
    }
    if (what.kind === "tile") {
        const items: { index: number; body: string }[] = [];
        for (let i = 0, at = 0; at + 2 <= bytes.length; i++) { const len = bytes[at] * 256 + bytes[at + 1], one = text(bytes.subarray(at + 2, at + 2 + len)); at += 2 + len; let body = one; try { body = JSON.stringify(JSON.parse(one), null, 2); } catch { /* shown as it is */ } items.push({ index: what.first + i, body }); }
        return view.replaceChildren(title(say("Entries of the public log, as they are stored. Each is signed, and none of them says who signed it.", "ធាតុនៃកំណត់ហេតុសាធារណៈ ដូចដែលបានរក្សាទុក។ ធាតុនីមួយៗត្រូវបានចុះហត្ថលេខា ហើយគ្មានធាតុណាមួយនិយាយថាអ្នកណាបានចុះហត្ថលេខាទេ។")),
            ...items.map((e) => h("div", { class: e.index === entry ? "card ex-first ex-entry" : "card ex-entry" }, h("details", e.index === entry || items.length <= 5 ? { open: true } : {}, h("summary", {}, say(`Entry #${n(e.index)}`, `ធាតុ #${n(e.index)}`)), h("pre", { class: "code ex-raw" }, h("code", {}, e.body))))), original(src), back);
    }
    // ⛔ 2026-11-20 (the explorer's ticks): what a proof "covers" is CHECKED before anything is ticked: a .tsr's checkpoint by the log's own
    //   signature and the size its address names, a .ots's fingerprint against the hash of what it covers, read here. Otherwise the file
    //   only says what it covers, and nothing in it is ticked. Both were taken from the address, and ticked.
    const covering = (ok: boolean) => (ok ? say("It covers", "វាគ្របដណ្តប់") : say("It says it covers", "វានិយាយថាវាគ្របដណ្តប់"));
    /** The log's own signed checkpoint at `size`: its stamped text, or a failed row; null when it can't be read. */
    const stamped = async (size: number): Promise<{ body: Uint8Array } | { bad: Node } | null> => {
        const raw = await logGet(`checkpoints/${size}`).catch(() => null); if (!raw) return null;
        const note = text(raw), cp = await checkCheckpoint(note, trust).catch(() => ({ ok: false }));
        if (cp.ok && cp.size === size) return { body: enc(checkpointBody(note)) };
        return { bad: leg(false, say("The stamped checkpoint didn't pass its check", "checkpoint ដែលបានបោះត្រាមិនបានឆ្លងការពិនិត្យទេ"), cp.ok ? say(`It holds ${count(cp.size, "entry", "entries")}, not ${n(size)}.`, `វាមាន ${n(cp.size)} ធាតុ មិនមែន ${n(size)} ទេ។`) : say("It isn't the log's own signed checkpoint.", "វាមិនមែនជា checkpoint ដែលកំណត់ហេតុបានចុះហត្ថលេខាដោយខ្លួនឯងទេ។")) };
    };
    if (what.kind === "tsr") {
        let got: { ok: boolean; time?: string; why?: string } = { ok: false, why: say("Its checkpoint couldn't be read.", "មិនអាចអាន checkpoint របស់វាបានទេ។") }, body: Uint8Array | null = null, bad: Node | null = null;
        try { const held = await stamped(what.size); if (held && "bad" in held) bad = held.bad; else if (held) { body = held.body; got = await checkTimestamp(bytes, body, ((trust as any).tsaRoots?.[what.authority] ?? []).map((r: string) => Uint8Array.from(atob(r), (c) => c.charCodeAt(0)))); } } catch { /* said below */ }
        return view.replaceChildren(title(say("A timestamp token. An outside authority signed the fingerprint of the log's checkpoint, and the time.", "សញ្ញាពេលវេលា។ អាជ្ញាធរខាងក្រៅបានចុះហត្ថលេខាលើស្នាមម្រាមដៃនៃ checkpoint របស់កំណត់ហេតុ និងពេលវេលា។")),
            card(bad ?? (got.ok ? leg(true, say(`${what.authority} signed it`, `${what.authority} បានចុះហត្ថលេខា`), say(`No later than ${when(got.time!)}`, `មិនយឺតជាង ${when(got.time!)}`)) : leg(false, say(`${what.authority} didn't check out`, `${what.authority} មិនឆ្លងការពិនិត្យទេ`), got.why ?? "")),
                h("dl", { class: "ex-kv ex-gap" }, h("dt", {}, covering(got.ok)), h("dd", {}, link(viewHref(`${LOG}checkpoints/${what.size}`), say(`The checkpoint at ${n(what.size)} entries`, `checkpoint នៅ ${n(what.size)} ធាតុ`))), ...(body ? [h("dt", {}, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា")), h("dd", { class: "ex-mono" }, full(hex(await sha256(body))))] : [])), raw(hexDump(bytes))), tickNote(), original(src), back);
    }
    const digest = otsDigest(bytes), digestBytes = digest ? Uint8Array.from(digest.match(/../g)!.map((c) => parseInt(c, 16))) : null;
    const seen = digestBytes ? await checkOts(bytes, digestBytes, { header: headerOf }) : { ok: false, why: say("This isn't an OpenTimestamps proof.", "នេះមិនមែនជាភស្តុតាង OpenTimestamps ទេ។") };
    if (!seen.ok) return view.replaceChildren(title(), card(leg(false, say("This proof can't be read", "មិនអាចអានភស្តុតាងនេះបានទេ"), seen.why ?? "")), original(src), back);
    const doc = src.replace(/\.(?:r\d+\.)?ots$/, "");
    let covers = false;
    try {
        if (what.size === null) covers = digest === (await textHash(doc));
        else { const held = await stamped(what.size); covers = !!held && "body" in held && digest === hex(await sha256(held.body)); }
    } catch { /* not covered: said, not ticked */ }
    const blocks = new Map<number, { verified: boolean | null; time?: string }>();
    for (const b of seen.bitcoin as { height: number; verified: boolean | null; time?: string }[]) { const had = blocks.get(b.height); if (!had || b.verified === true) blocks.set(b.height, b); }
    return view.replaceChildren(title(say("An OpenTimestamps proof. It holds no text, only the hash steps from a fingerprint up to a Bitcoin block.", "ភស្តុតាង OpenTimestamps។ វាមិនផ្ទុកអត្ថបទទេ មានតែជំហានហាសពីស្នាមម្រាមដៃទៅប្លុក Bitcoin។")),
        card(h("dl", { class: "ex-kv" }, h("dt", {}, covering(covers)), h("dd", {}, what.size === null ? link(viewHref(doc), say("The document", "ឯកសារ")) : link(viewHref(`${LOG}checkpoints/${what.size}`), say(`The checkpoint at ${n(what.size)} entries`, `checkpoint នៅ ${n(what.size)} ធាតុ`))), h("dt", {}, say("Its fingerprint", "ស្នាមម្រាមដៃរបស់វា")), h("dd", { class: "ex-mono" }, full(digest!))),
            ...[...blocks].sort((a, b) => a[0] - b[0]).map(([height, b]) => leg(b.verified === true && !covers ? null : b.verified, "Bitcoin", blockLink(height), b.verified === true ? say(` · mined ${date(b.time!)}`, ` · បានជីកនៅ ${date(b.time!)}`) : b.verified === false ? say(" · this block doesn't hold this proof", " · ប្លុកនេះមិនមានភស្តុតាងនេះទេ") : say(" · the block couldn't be read just now", " · មិនអាចអានប្លុកបានឥឡូវនេះទេ"))),
            ...(seen.pending as string[]).map((c) => leg(null, say("Still waiting", "នៅតែរង់ចាំ"), say(`${c} hasn't reported a block in this copy.`, `${c} មិនទាន់រាយការណ៍ប្លុកក្នុងច្បាប់ចម្លងនេះទេ។`))),
            raw(hexDump(bytes))), tickNote(), original(src), back);
}
async function proofPage(index: number) {
    const title = head(say(`Proof of record #${n(index)}`, `ភស្តុតាងនៃកំណត់ត្រា #${n(index)}`), say("One file with everything needed to check this record offline, with no network and no help from us.", "ឯកសារមួយដែលមានអ្វីៗទាំងអស់ដែលត្រូវការដើម្បីពិនិត្យកំណត់ត្រានេះក្រៅបណ្តាញ ដោយគ្មានបណ្តាញ និងគ្មានជំនួយពីយើង។"));
    view.replaceChildren(title, card(h("p", { role: "status" }, say("Putting the proof together…", "កំពុងរៀបចំភស្តុតាង…"))));
    const back = link(`/origin/${index}`, say(`Record #${n(index)}`, `កំណត់ត្រា #${n(index)}`));
    let pack: any;
    try { pack = await packRecord(logGet, index, trust); } catch (e) { return view.replaceChildren(title, card(leg(false, say("It couldn't be put together", "មិនអាចរៀបចំវាបានទេ"), (e as Error).message)), back); }
    if (route().name !== "proof") return;
    if (pack.entry?.t !== "record" && pack.entry?.t !== "withdraw") return view.replaceChildren(head(say(`Entry #${n(index)}`, `ធាតុ #${n(index)}`)), card(h("p", {}, say("This entry holds no record, so there is no record's proof to put together.", "ធាតុនេះមិនមានកំណត់ត្រាទេ ដូច្នេះគ្មានភស្តុតាងកំណត់ត្រាដើម្បីរៀបចំទេ។"))), link(`/origin/${index}`, say(`Entry #${n(index)}`, `ធាតុ #${n(index)}`)));
    const json = JSON.stringify(pack, null, 2), tokens = Object.keys(pack.stamps?.tsa?.tokens ?? {});
    const download = () => { const a = h("a", { href: URL.createObjectURL(new Blob([json], { type: "application/json" })), download: `b-origin-record-${index}.json` }) as HTMLAnchorElement; a.click(); URL.revokeObjectURL(a.href); };
    const part = (name: string, what: string, body?: string) => h("div", { class: "ex-leg" }, h("b", {}, name), h("p", {}, what), body ? h("pre", { class: "code ex-raw" }, h("code", {}, body)) : null);
    view.replaceChildren(title, card(h("h2", {}, say("What's in it", "អ្វីដែលមានក្នុងនោះ")),
        part(say("The entry", "ធាតុ"), say("The record itself.", "កំណត់ត្រាផ្ទាល់។"), JSON.stringify(pack.entry, null, 2)),
        part(say("The checkpoint", "checkpoint"), say("The log's signed size and root.", "ទំហំ និងឫសដែលបានចុះហត្ថលេខារបស់កំណត់ហេតុ។"), pack.checkpoint),
        part(say("The path", "ផ្លូវ"), pack.inclusion.length ? say(`${count(pack.inclusion.length, "hash leads", "hashes lead")} from this entry to that root.`, `${n(pack.inclusion.length)} ហាសនាំពីធាតុនេះទៅឫសនោះ។`) : say("It's the only entry so far, so it is the root.", "វាជាធាតុតែមួយគត់រហូតមកដល់ពេលនេះ ដូច្នេះវាជាឫស។"), pack.inclusion.join("\n") || undefined),
        pack.stamps?.tsa ? part(say("Timestamp tokens", "សញ្ញាពេលវេលា"), say(`From ${tokens.join(", ")}, on the checkpoint at ${n(pack.stamps.tsa.size)} entries.`, `ពី ${tokens.join(", ")} លើ checkpoint នៅ ${n(pack.stamps.tsa.size)} ធាតុ។`)) : null,
        pack.stamps?.ots ? part(say("The Bitcoin proof", "ភស្តុតាង Bitcoin"), say(`On the checkpoint at ${n(pack.stamps.ots.size)} entries.`, `លើ checkpoint នៅ ${n(pack.stamps.ots.size)} ធាតុ។`)) : null,
        raw(json)),
        card(h("h2", {}, say("Check it yourself", "ពិនិត្យដោយខ្លួនឯង")), code(`npx @333eco/origin-verify check b-origin-record-${index}.json`), h("button", { type: "button", class: "btn ghost", onclick: download }, say("Download this record's proof", "ទាញយកភស្តុតាងកំណត់ត្រានេះ"))), back);
}

/* ─────────────── The gratitude ledger ───────────────
   ⛔ Proofs only (ledger SPEC §4.4): who thanked whom, what and how much are never here, and nothing on this page can reach a row.
   ⛔ No rate and no count of thanks: the size is padded at every close (monthly for now, ledger SPEC R4a, founder 2026-12-05), so it says only that the ledger ran. DRAFT Khmer (ours). */
const LEDGER = "https://log.333.eco/ledger/";
const ledgerGet = async (p: string) => { const r = await fetch(LEDGER + p); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()); };
const enc = (s: string) => new TextEncoder().encode(s);
const join = (...parts: Uint8Array[]) => { const o = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o; };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
const hashTile = (t: number, width?: number) => { let s = "", v = t, first = true; do { const part = String(v % 1000).padStart(3, "0"); s = (first ? part : `x${part}/`) + s; first = false; v = Math.floor(v / 1000); } while (v > 0); return `tile/0/${s}${width ? `.p/${width}` : ""}`; };
/** DER ECDSA → the raw r‖s WebCrypto verifies. */
function derToRaw(der: Uint8Array) {
    let i = 2; const part = () => { if (der[i++] !== 0x02) throw new Error("not ECDSA"); const len = der[i++]; let v = der.subarray(i, i + len); i += len; while (v.length > 32 && v[0] === 0) v = v.subarray(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; };
    if (der[0] !== 0x30) throw new Error("not ECDSA"); return join(part(), part());
}
interface PublicEntry { index: number; t: string; n?: number; start?: string; end?: string; rulesHash?: string; day?: string; hash?: string; at?: string }
interface LedgerRead { ok: boolean; why?: string; size: number; body: string; entries: Uint8Array[]; pub: PublicEntry[]; placed: boolean; stamps: { tsa?: number[]; ots?: number[] };
    /** ⭐ A662: the first entry read on THIS visit (0 = all of them); before it, what this device checked on `before.at`. */
    from: number; before: { size: number; at: string } | null;
    /** ⛔ A662: the ledger doesn't extend what this device checked before (`at`): shown as a failure, never overwritten. */
    rewritten?: { size: number; at: string };
    /** The checked tree's root at a size: null past its end, undefined before this visit's first entry (a full read has it). */
    rootAt: (size: number) => Uint8Array | null | undefined }
let ledgerCache: LedgerRead | null = null;
/** ⭐ A662 (2026-11-19; founder: "option 1"): what this device already checked, kept on this device only (ledger-memory.ts). */
const MEMORY = "explorer.ledger.v1";
const recall = (): Memory | null => { try { return decodeMemory(localStorage.getItem(MEMORY), ledgerTrust.origin); } catch { return null; } };
const remember = (m: Memory) => { try { localStorage.setItem(MEMORY, encodeMemory(ledgerTrust.origin, m)); } catch { /* the next visit checks every entry */ } };
const forget = () => { try { localStorage.removeItem(MEMORY); } catch { /* nothing kept */ } };
declare const LEDGER_WORKER: string;
/** Every new entry's leaf hash and the edge extended by them, in the background worker if it starts, else here: the same two functions. */
function hashIn(entries: Uint8Array[], edge: Edge): Promise<{ leaves: Uint8Array[]; edge: Edge }> {
    const here = () => { const leaves: Uint8Array[] = entries.map(hashLeaf); return { leaves, edge: extend(edge, leaves) }; };
    const url = typeof LEDGER_WORKER === "string" ? LEDGER_WORKER : "";
    // A day's return visit adds 256 entries: hashing those here costs less than starting a worker (measured live: a return visit with
    // nothing new still fetched and started it). The worker is for a first visit's whole ledger.
    if (!url || entries.length < 512 || typeof Worker === "undefined") return Promise.resolve(here());
    return new Promise((ok) => {
        let w: Worker; try { w = new Worker(url); } catch { return ok(here()); }
        const done = (v: { leaves: Uint8Array[]; edge: Edge }) => { w.terminate(); ok(v); };
        w.onmessage = (e) => done(e.data); w.onerror = (e) => { e.preventDefault(); done(here()); };
        w.postMessage({ entries, edge });
    });
}
async function readLedger(o: { full?: boolean } = {}): Promise<LedgerRead> {
    if (ledgerCache && !o.full) return ledgerCache;
    const fail = (why: string, more: Partial<LedgerRead> = {}): LedgerRead => ({ ok: false, why, size: 0, body: "", entries: [], pub: [], placed: false, stamps: {}, from: 0, before: null, rootAt: () => null, ...more });
    try {
        const note = await ledgerGet("checkpoint");
        if (!note) return fail(say("No checkpoint has been published yet.", "មិនទាន់មាន checkpoint បោះពុម្ពនៅឡើយទេ។"));
        const cp = await checkCheckpoint(text(note), ledgerTrust);
        if (!cp.ok) return fail(cp.why);
        const mem = o.full ? null : recall();
        // ⛔ A ledger SMALLER than this device checked has dropped entries: the same alarm as a rewrite (below), never a fresh start.
        if (mem && mem.edge.size > cp.size) return fail(say("The ledger is shorter than when this device checked it", "បញ្ជីខ្លីជាងពេលដែលឧបករណ៍នេះបានពិនិត្យវា"), { rewritten: { size: mem.edge.size, at: mem.at } });
        const from = mem?.edge.size ?? 0, tiles = (kind: string) => tilesOf(cp.size, kind).slice(from / 256);
        const get = prefetching(ledgerGet, [...tiles("entries"), ...tiles("0"), "stamps/index.json"]);
        const entries: Uint8Array[] = [];
        for (let t = from / 256; t * 256 < cp.size; t++) {
            const width = t * 256 + 256 <= cp.size ? undefined : cp.size % 256, b = await get(tileAt("entries", t, width));
            if (!b) return fail(say(`Entry tile ${t} can't be read.`, `មិនអាចអានក្រឡាធាតុ ${t} បានទេ។`));
            const es = bundleEntries(b);
            if (es.length !== (width ?? 256)) return fail(say(`Entry tile ${t} has the wrong length.`, `ក្រឡាធាតុ ${t} មានប្រវែងខុស។`));
            entries.push(...es);
        }
        const { leaves, edge } = await hashIn(entries, mem?.edge ?? EMPTY);
        if (!same(rootOf(edge), cp.root)) {
            if (!mem) return fail(say("The entries do not produce the checkpoint's root.", "ធាតុទាំងនេះមិនបង្កើតឫសរបស់ checkpoint ទេ។"));
            // ⛔ What this device remembers no longer leads to the signed root. Check every entry from the start: if THAT passes, the ledger's
            //   history differs from what was checked here on mem.at (or this device's memory was damaged). Either way it is said, never hidden.
            const whole = await readLedger({ full: true });
            return whole.ok ? fail(say("The ledger doesn't extend what this device checked before", "បញ្ជីមិនបន្តពីអ្វីដែលឧបករណ៍នេះបានពិនិត្យពីមុនទេ"), { rewritten: { size: mem.edge.size, at: mem.at } }) : whole;
        }
        for (let t = from / 256; t * 256 < cp.size; t++) {
            const width = t * 256 + 256 <= cp.size ? undefined : cp.size % 256, tile = await get(hashTile(t, width));
            if (!tile || !same(tile, join(...leaves.slice(t * 256 - from, t * 256 - from + (width ?? 256))))) return fail(say(`Hash tile ${t} does not match the entries.`, `ក្រឡាហាស ${t} មិនត្រូវនឹងធាតុទេ។`));
        }
        const pub: PublicEntry[] = [...((mem?.pub ?? []) as PublicEntry[])];
        for (const [i, e] of entries.entries()) {
            if (e.length === 32) continue;
            const index = from + i, nul = e.indexOf(0), tag = text(e.subarray(0, nul)), m = /^ledger\/(season|jubilee|reads|proof)\/v1$/.exec(tag); // `proof`: a window of the zero-sum proof (ledger design/signed-proof.md), taught here before the first one exists
            if (nul < 0 || !m) return fail(say(`Entry ${index} is neither a sealed fingerprint nor a public entry.`, `ធាតុ ${index} មិនមែនជាស្នាមម្រាមដៃបិទត្រា ឬធាតុសាធារណៈទេ។`));
            pub.push({ index, ...JSON.parse(text(e.subarray(nul + 1))) });
        }
        const at = new Set(pub.map((x) => x.index)), placed = pub.every((x) => x.index === 0 || at.has(x.index + 1) || (x.index + 1) % 256 === 0);
        const idx = await get("stamps/index.json");
        // Remember the edge at the last WHOLE tile (a partial one changes), with the public entries before it, for this device's next visit.
        const keep = Math.floor(cp.size / 256) * 256;
        // ⛔ Only an ordinary visit remembers: a full read (a rewrite's check, an old receipt) never replaces what this device remembers.
        if (keep > 0 && !o.full) remember({ edge: extend(mem?.edge ?? EMPTY, leaves.slice(0, keep - from)), pub: pub.filter((x) => x.index < keep), at: new Date().toISOString() });
        const start = mem?.edge ?? EMPTY, rootAt = (x: number) => (x > cp.size ? null : x === cp.size ? cp.root : x >= from ? rootOf(extend(start, leaves.slice(0, x - from))) : undefined);
        const read: LedgerRead = { ok: true, size: cp.size, body: cp.body, entries, pub, placed, stamps: idx ? JSON.parse(text(idx)) : {}, from, before: mem ? { size: mem.edge.size, at: mem.at } : null, rootAt };
        if (!o.full) ledgerCache = read;
        return read;
    } catch (e) { return fail((e as Error).message); }
}
const notReceipt = () => leg(false, say("That isn't a receipt", "នោះមិនមែនជាបង្កាន់ដៃទេ"), say("Paste the receipt exactly as your export gives it.", "សូមបិទភ្ជាប់បង្កាន់ដៃឲ្យដូចដែលការនាំចេញរបស់អ្នកផ្តល់ឲ្យ។"));
async function checkReceipt(raw: string, l: LedgerRead): Promise<Node> {
    let r: { index: number; seal: string; at: string; origin: string; sig: string }, seal: Uint8Array;
    // ⛔ 2026-11-20 (the explorer's ticks): a place below zero, or a seal or signature that isn't base64, threw past this check, and the
    //   previous receipt's ticks stayed on screen. They are not receipts.
    try { r = JSON.parse(raw); if (!Number.isSafeInteger(r.index) || r.index < 0 || typeof r.seal !== "string" || typeof r.sig !== "string" || typeof r.at !== "string") throw 0; seal = unb64(r.seal); unb64(r.sig); }
    catch { return notReceipt(); }
    if (r.origin !== ledgerTrust.origin) return leg(false, say("This receipt is for another log", "បង្កាន់ដៃនេះសម្រាប់កំណត់ហេតុផ្សេង"), String(r.origin ?? ""));
    const idx = new Uint8Array(8); new DataView(idx.buffer).setBigUint64(0, BigInt(r.index));
    let signed = false;
    try {
        const key = await crypto.subtle.importKey("spki", unb64(ledgerTrust.receiptKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
        signed = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, derToRaw(unb64(r.sig)), join(enc("ledger/receipt/v1\0"), enc(r.origin), new Uint8Array([0]), idx, seal, enc(r.at)));
    } catch { signed = false; }
    // ⭐ A662: an entry from before this visit's first one was checked on an earlier visit; to compare this receipt with it, read them all.
    const all = r.index < l.from ? await readLedger({ full: true }) : l;
    if (!all.ok) return leg(false, say("The ledger can't be read to compare this receipt", "មិនអាចអានបញ្ជីដើម្បីប្រៀបធៀបបង្កាន់ដៃនេះបានទេ"), all.why ?? "");
    const entry = all.entries[r.index - all.from], inTree = r.index < all.size ? !!entry && same(entry, seal) : null;
    return h("div", {}, leg(signed, signed ? say("The ledger signed this receipt", "បញ្ជីបានចុះហត្ថលេខាលើបង្កាន់ដៃនេះ") : say("This signature does not verify", "ហត្ថលេខានេះមិនត្រឹមត្រូវទេ"), say("Checked here against the ledger's published receipt key.", "បានពិនិត្យនៅទីនេះធៀបនឹងសោបង្កាន់ដៃដែលបានបោះពុម្ពរបស់បញ្ជី។")),
        inTree === null ? leg(null, say("Not in a published checkpoint yet", "មិនទាន់នៅក្នុង checkpoint ដែលបានបោះពុម្ពទេ"), say("The ledger closes once a month for now. The next close publishes it.", "បញ្ជីបិទម្តងក្នុងមួយខែសម្រាប់ពេលនេះ។ ការបិទបន្ទាប់នឹងបោះពុម្ពវា។"))
            : leg(inTree, inTree ? say("It is in the ledger", "វានៅក្នុងបញ្ជី") : say("It is NOT at that place in the ledger", "វាមិននៅកន្លែងនោះក្នុងបញ្ជីទេ"), say(`Entry ${n(r.index)} was compared with this fingerprint, and the root above was rebuilt from every entry.`, `ធាតុ ${n(r.index)} ត្រូវបានប្រៀបធៀបនឹងស្នាមម្រាមដៃនេះ ហើយឫសខាងលើត្រូវបានសាងសង់ឡើងវិញពីធាតុទាំងអស់។`)));
}
async function ledgerStamps(l: LedgerRead, into: HTMLElement) {
    const s = Math.max(0, ...(l.stamps.tsa ?? []), ...(l.stamps.ots ?? []));
    if (!s) return into.replaceChildren(leg(null, say("Not stamped yet", "មិនទាន់បោះត្រា"), say("The ledger is stamped at each close, once a month for now.", "បញ្ជីត្រូវបានបោះត្រានៅរាល់ការបិទ ម្តងក្នុងមួយខែសម្រាប់ពេលនេះ។")));
    // ⛔ 2026-11-20 (the explorer's ticks): a clock is ticked only over the ledger's OWN signed checkpoint at exactly the stamped size, whose
    //   root is the root of the ledger checked above at that size (client/stamped.ts). stamps/index.json is unsigned: it only says where to look.
    //   It was ticked over whatever text checkpoints/<s> served. A stamp from before this visit's first entry needs every entry read again.
    const rootAt = async (x: number) => { const r = l.rootAt(x); if (r !== undefined) return r; const all = await readLedger({ full: true }); if (!all.ok) throw new Error(all.why); return all.rootAt(x) ?? null; };
    const held = async (x: number) => heldStamp(await ledgerGet(`checkpoints/${x}`).then((b) => (b ? text(b) : null)).catch(() => null), x, ledgerTrust, rootAt);
    const notHeld = (hs: Held & { ok: false }, ...at: Kid[]) => hs.why === "unread" ? leg(false, say("The stamped checkpoint can't be read", "មិនអាចអាន checkpoint ដែលបានបោះត្រាបានទេ"), ...at)
        : leg(false, say("The stamped checkpoint didn't pass its check", "checkpoint ដែលបានបោះត្រាមិនបានឆ្លងការពិនិត្យទេ"), ...at,
            hs.why === "size" ? say(`It holds ${count(hs.size, "entry", "entries")}, not ${n(s)}.`, `វាមាន ${n(hs.size)} ធាតុ មិនមែន ${n(s)} ទេ។`)
            : hs.why === "beyond" ? say("It is longer than the ledger checked above.", "វាវែងជាងបញ្ជីដែលបានពិនិត្យខាងលើ។")
            : hs.why === "root" ? say("Its root isn't the root of the ledger checked above, at that size.", "ឫសរបស់វាមិនមែនជាឫសនៃបញ្ជីដែលបានពិនិត្យខាងលើ នៅទំហំនោះទេ។")
            : say("It isn't the ledger's own signed checkpoint.", "វាមិនមែនជា checkpoint ដែលបញ្ជីបានចុះហត្ថលេខាដោយខ្លួនឯងទេ។"));
    const hs = await held(s), rows: Node[] = [];
    if (!hs.ok) rows.push(notHeld(hs));
    else for (const [name, roots] of Object.entries((trust as any).tsaRoots ?? {})) {
        const tsr = await ledgerGet(`stamps/${s}.${name}.tsr`);
        if (!tsr) continue;
        const got = await checkTimestamp(tsr, hs.body, (roots as string[]).map(unb64)).catch(() => ({ ok: false }));
        rows.push(got.ok ? leg(true, say(`${name} signed it`, `${name} បានចុះហត្ថលេខា`), say(`No later than ${when(got.time)}`, `មិនយឺតជាង ${when(got.time)}`)) : leg(false, say(`${name}'s token does not verify`, `សញ្ញារបស់ ${name} មិនត្រឹមត្រូវទេ`), ""));
    }
    // Bitcoin from the newest state that HAS a proof, and only a proof the index lists (founder 2026-11-12, "fix 1792.ots": the newest
    // state had its authorities' tokens and no Bitcoin proof, so this asked for a file that doesn't exist and the row vanished).
    const otsSizes = l.stamps.ots ?? [], o = otsSizes.includes(s) ? s : Math.max(0, ...otsSizes);
    const ots = o ? await ledgerGet(`stamps/${o}.ots`) : null, ho = o === s ? hs : ots ? await held(o) : null;
    const at = o === s ? "" : say(`At ${count(o, "entry", "entries")}: `, `នៅ ${n(o)} ធាតុ៖ `);
    if (ots && ho?.ok) {
        const a = await anchorOf(ots, new Uint8Array(await crypto.subtle.digest("SHA-256", ho.body as BufferSource)));
        rows.push(a.height !== undefined ? leg(a.checked, "Bitcoin", at, blockLink(a.height), a.time ? say(` · no later than ${when(a.time)}`, ` · មិនយឺតជាង ${when(a.time)}`) : "")
            : leg(null, "Bitcoin", at, say("Waiting for a block. This takes a few hours.", "កំពុងរង់ចាំប្លុក។ វាចំណាយពេលពីរបីម៉ោង។")));
        if (o !== s) rows.push(h("p", { class: "fine" }, say(`The state at ${count(s, "entry", "entries")} gets its Bitcoin proof at the next close.`, `ស្ថានភាពនៅ ${n(s)} ធាតុ ទទួលបានភស្តុតាង Bitcoin នៅការបិទបន្ទាប់។`)));
    } else if (ots && ho && !ho.ok) { if (o !== s) rows.push(notHeld(ho, at)); } // the same checkpoint as the clocks' is said once, above
    else rows.push(leg(null, "Bitcoin", say("The ledger's first Bitcoin proof comes with its next close.", "ភស្តុតាង Bitcoin ដំបូងរបស់បញ្ជីមកជាមួយការបិទបន្ទាប់។")));
    into.replaceChildren(...(hs.ok ? [h("p", {}, say(`The ledger's state at ${count(s, "entry", "entries")} was timestamped outside our control:`, `ស្ថានភាពនៃបញ្ជីនៅ ${n(s)} ធាតុ ត្រូវបានបោះត្រាពេលវេលានៅក្រៅការគ្រប់គ្រងរបស់យើង៖`))] : []), ...rows);
}
async function ledgerPage() {
    const title = head(say("Gratitude ledger", "បញ្ជីការដឹងគុណ"), say("Thanks are private. This page shows only the proofs that the ledger is whole and has never been rewritten, and every check runs in your browser.", "ការអរគុណគឺជាឯកជន។ ទំព័រនេះបង្ហាញតែភស្តុតាងថាបញ្ជីនៅពេញលេញ ហើយមិនដែលត្រូវបានសរសេរឡើងវិញ ហើយការពិនិត្យទាំងអស់ដំណើរការក្នុងកម្មវិធីរុករករបស់អ្នក។"));
    view.replaceChildren(title, card(h("p", { role: "status" }, say("Reading and checking the ledger…", "កំពុងអាន និងពិនិត្យបញ្ជី…"))));
    const l = await readLedger();
    if (route().name !== "ledger") return;
    // ⭐ A662: "check every entry again" — this device forgets what it checked, and the next read checks every entry from the start.
    const again = (label: string) => h("button", { type: "button", class: "btn ghost small", onclick: () => { forget(); ledgerCache = null; void ledgerPage(); } }, label);
    if (l.rewritten) return view.replaceChildren(title, card(leg(false, l.why ?? "",
        say(`This device checked the ledger on ${when(l.rewritten.at)}, at ${count(l.rewritten.size, "entry", "entries")}. The ledger signed now does not grow from that one: either its history changed, or this device's memory of it was damaged. Nothing from it is shown.`,
            `ឧបករណ៍នេះបានពិនិត្យបញ្ជីនៅ ${when(l.rewritten.at)} នៅធាតុ ${n(l.rewritten.size)}។ បញ្ជីដែលបានចុះហត្ថលេខាឥឡូវនេះមិនបន្តពីនោះទេ៖ ប្រវត្តិរបស់វាបានផ្លាស់ប្តូរ ឬការចងចាំរបស់ឧបករណ៍នេះត្រូវបានខូច។ គ្មានអ្វីពីវាត្រូវបានបង្ហាញទេ។`)),
        again(say("Forget it and check every entry again", "បំភ្លេចវា ហើយពិនិត្យធាតុទាំងអស់ម្តងទៀត"))));
    if (!l.ok) return view.replaceChildren(title, card(leg(false, say("The ledger didn't pass its check", "បញ្ជីមិនបានឆ្លងការពិនិត្យទេ"), say("Or it can't be read right now, so nothing from it is shown. ", "ឬមិនអាចអានបានឥឡូវនេះ ដូច្នេះគ្មានអ្វីពីវាត្រូវបានបង្ហាញទេ។ "), l.why ?? "")));
    const ended = new Map(l.pub.filter((e) => e.t === "jubilee").map((e) => [e.n!, e.at!]));
    const stampsBox = h("div", {}, h("p", { role: "status" }, say("Checking the outside clocks…", "កំពុងពិនិត្យនាឡិកាខាងក្រៅ…")));
    let receipts = 0;
    const ta = h("textarea", { rows: "4", class: "ex-receipt", "aria-label": say("A receipt", "បង្កាន់ដៃ"), placeholder: '{"index": …, "seal": "…", "at": "…", "origin": "log.333.eco/ledger", "sig": "…"}' }) as HTMLTextAreaElement, out = h("div", { role: "status" });
    const lastReads = l.pub.filter((e) => e.t === "reads").slice(-1)[0];
    view.replaceChildren(title,
        card(leg(true, say("Its signature, its tree and every entry, checked", "ហត្ថលេខា ដើមឈើ និងធាតុទាំងអស់របស់វា បានពិនិត្យ"), l.before && l.size === l.from ? say(`Signed with the ledger's published key. Nothing was added since this device last checked it (${when(l.before.at)}), and the root this device rebuilt then is the one signed now, so none of its ${count(l.from, "entry", "entries")} has changed. Each entry is a sealed 32-byte fingerprint, or one of the few public entries below. The size is padded every day, so it says only that the ledger ran.`, `ចុះហត្ថលេខាដោយសោដែលបានបោះពុម្ពរបស់បញ្ជី។ គ្មានអ្វីត្រូវបានបន្ថែមទេ ចាប់តាំងពីឧបករណ៍នេះបានពិនិត្យវាចុងក្រោយ (${when(l.before.at)}) ហើយឫសដែលឧបករណ៍នេះបានសាងសង់ឡើងវិញនៅពេលនោះ គឺជាឫសដែលបានចុះហត្ថលេខាឥឡូវនេះ ដូច្នេះគ្មានធាតុណាមួយក្នុងចំណោមធាតុ ${n(l.from)} របស់វាបានផ្លាស់ប្តូរទេ។ ធាតុនីមួយៗជាស្នាមម្រាមដៃ 32 បៃដែលបានបិទត្រា ឬជាធាតុសាធារណៈមួយក្នុងចំណោមធាតុខាងក្រោម។ ទំហំត្រូវបានបំពេញរៀងរាល់ថ្ងៃ ដូច្នេះវាប្រាប់តែថាបញ្ជីបានដំណើរការ។`)
            : l.before ? say(`Signed with the ledger's published key. Its root was rebuilt here from the ${count(l.size - l.from, "entry", "entries")} added since this device last checked it (${when(l.before.at)}), on top of the ${n(l.from)} it checked then, so none of those has changed. Each entry is a sealed 32-byte fingerprint, or one of the few public entries below. The size is padded every day, so it says only that the ledger ran.`, `ចុះហត្ថលេខាដោយសោដែលបានបោះពុម្ពរបស់បញ្ជី។ ឫសរបស់វាត្រូវបានសាងសង់ឡើងវិញនៅទីនេះពីធាតុ ${n(l.size - l.from)} ដែលបានបន្ថែមចាប់តាំងពីឧបករណ៍នេះបានពិនិត្យវាចុងក្រោយ (${when(l.before.at)}) បន្ថែមលើធាតុ ${n(l.from)} ដែលវាបានពិនិត្យនៅពេលនោះ ដូច្នេះគ្មានធាតុណាមួយក្នុងចំណោមនោះបានផ្លាស់ប្តូរទេ។ ធាតុនីមួយៗជាស្នាមម្រាមដៃ 32 បៃដែលបានបិទត្រា ឬជាធាតុសាធារណៈមួយក្នុងចំណោមធាតុខាងក្រោម។ ទំហំត្រូវបានបំពេញរៀងរាល់ថ្ងៃ ដូច្នេះវាប្រាប់តែថាបញ្ជីបានដំណើរការ។`) : say(`Signed with the ledger's published key, and its root rebuilt here from all ${count(l.size, "entry", "entries")}. Each entry is a sealed 32-byte fingerprint, or one of the few public entries below. The size is padded every day, so it says only that the ledger ran.`, `ចុះហត្ថលេខាដោយសោដែលបានបោះពុម្ពរបស់បញ្ជី ហើយឫសរបស់វាត្រូវបានសាងសង់ឡើងវិញនៅទីនេះពីធាតុទាំង ${n(l.size)}។ ធាតុនីមួយៗជាស្នាមម្រាមដៃ 32 បៃដែលបានបិទត្រា ឬជាធាតុសាធារណៈមួយក្នុងចំណោមធាតុខាងក្រោម។ ទំហំត្រូវបានបំពេញរៀងរាល់ថ្ងៃ ដូច្នេះវាប្រាប់តែថាបញ្ជីបានដំណើរការ។`)),
            leg(l.placed, l.placed ? say("Public entries close their day", "ធាតុសាធារណៈបិទថ្ងៃរបស់វា") : say("A public entry is out of place", "ធាតុសាធារណៈមួយនៅខុសកន្លែង"), say("Each sits at the end of its day's entries, so where it falls says nothing about how many thanks came before it.", "ធាតុនីមួយៗនៅចុងធាតុនៃថ្ងៃរបស់វា ដូច្នេះទីតាំងរបស់វាមិនប្រាប់ពីចំនួនការអរគុណមុនវាទេ។")),
            l.before ? again(say("Check every entry again", "ពិនិត្យធាតុទាំងអស់ម្តងទៀត")) : null),
        card(h("h2", {}, say("Seasons", "រដូវ")), ...l.pub.filter((e) => e.t === "season").map((e) => h("div", { class: "ex-leg" },
            h("b", {}, say(`Season ${e.n}`, `រដូវ ${e.n}`)), h("p", {}, say(`Opens ${when(e.start!)} · ends ${when(e.end!)}`, `បើក ${when(e.start!)} · បញ្ចប់ ${when(e.end!)}`)),
            h("p", {}, say("Its rule was committed here before anyone thanked under it. The rule's fingerprint:", "ច្បាប់របស់វាត្រូវបានប្តេជ្ញានៅទីនេះ មុនពេលនរណាម្នាក់អរគុណក្រោមវា។ ស្នាមម្រាមដៃរបស់ច្បាប់៖")), h("p", { class: "ex-mono" }, e.rulesHash!),
            ended.has(e.n!) ? h("p", {}, say(`It ended and reset on ${when(ended.get(e.n!)!)}. Nothing was deleted: the reset is an entry here.`, `វាបានបញ្ចប់ ហើយកំណត់ឡើងវិញនៅ ${when(ended.get(e.n!)!)}។ គ្មានអ្វីត្រូវបានលុបទេ៖ ការកំណត់ឡើងវិញគឺជាធាតុមួយនៅទីនេះ។`)) : null))),
        // 2026-11-07 (founder: "yes"): the two invariants, stated, never ticked: this page cannot see an amount, so it cannot check a sum.
        card(h("h2", {}, say("Two sums that are always zero", "ផលបូកពីរដែលតែងតែស្មើសូន្យ")),
            leg(null, say("Kiitos sums to zero", "Kiitos បូកស្មើសូន្យ"), say("Every thank moves one amount from the person who thanks to the person thanked. It leaves one balance and enters another, so all Kiitos balances together are always zero.", "ការអរគុណនីមួយៗផ្ទេរចំនួនមួយពីអ្នកអរគុណ ទៅអ្នកដែលត្រូវបានអរគុណ។ វាចេញពីសមតុល្យមួយ ហើយចូលទៅសមតុល្យមួយទៀត ដូច្នេះសមតុល្យ Kiitos ទាំងអស់បូកគ្នាតែងតែស្មើសូន្យ។")),
            leg(null, say("Kiitti sums to zero", "Kiitti បូកស្មើសូន្យ"), say("Every entry moves one amount between a person and the thing, plant or animal they care for or thank, so all Kiitti balances together, people's and theirs, are always zero. On 7 January every balance starts again from zero.", "ធាតុនីមួយៗផ្ទេរចំនួនមួយរវាងមនុស្សម្នាក់ និងវត្ថុ រុក្ខជាតិ ឬសត្វដែលគេថែទាំ ឬអរគុណ ដូច្នេះសមតុល្យ Kiitti ទាំងអស់បូកគ្នា ទាំងរបស់មនុស្ស និងរបស់ពួកវា តែងតែស្មើសូន្យ។ នៅថ្ងៃទី ៧ មករា សមតុល្យនីមួយៗចាប់ផ្តើមម្តងទៀតពីសូន្យ។")),
            h("p", { class: "fine" }, say("Both are true by construction, as each entry is written. This page shows no total, because a total would publish how much thanking happens. A proof that anyone can check without seeing any amount is planned for when thanks stop all being the same size.", "ទាំងពីរពិតតាមការសាងសង់ ដូចដែលធាតុនីមួយៗត្រូវបានសរសេរ។ ទំព័រនេះមិនបង្ហាញផលបូកទេ ព្រោះផលបូកនឹងបោះពុម្ពថាការអរគុណកើតឡើងប៉ុន្មាន។ ភស្តុតាងដែលអ្នកណាក៏អាចពិនិត្យបានដោយមិនឃើញចំនួនណាមួយ ត្រូវបានគ្រោងទុកសម្រាប់ពេលដែលការអរគុណលែងមានទំហំដូចគ្នាទាំងអស់។"))),
        card(h("h2", {}, say("Outside clocks", "នាឡិកាខាងក្រៅ")), stampsBox),
        lastReads ? card(h("h2", {}, say("Who opened the rows", "អ្នកណាបានបើកជួរ")), h("p", {}, say(`The ledger keeps a record of every time it opens a private row, and each day that record is locked away; its fingerprint is put here at the next close, so it can't be changed later. The latest is for ${date(lastReads.day!)}.`, `បញ្ជីរក្សាកំណត់ត្រារាល់ពេលដែលវាបើកជួរឯកជន ហើយរៀងរាល់ថ្ងៃកំណត់ត្រានោះត្រូវបានចាក់សោ ស្នាមម្រាមដៃរបស់វាត្រូវបានដាក់នៅទីនេះនៅការបិទបន្ទាប់ ដូច្នេះវាមិនអាចផ្លាស់ប្តូរនៅពេលក្រោយបានទេ។ ចុងក្រោយគឺសម្រាប់ ${date(lastReads.day!)}។`))) : null,
        card(h("h2", {}, say("Check a receipt", "ពិនិត្យបង្កាន់ដៃ")), h("p", {}, say("Paste a receipt from your own export. It is checked on this device and never sent anywhere.", "បិទភ្ជាប់បង្កាន់ដៃពីការនាំចេញរបស់អ្នក។ វាត្រូវបានពិនិត្យនៅលើឧបករណ៍នេះ ហើយមិនដែលផ្ញើទៅកន្លែងណាទេ។")),
            // ⛔ 2026-11-20 (the explorer's ticks): each check clears the last result first, a throw is a failed row, and only the newest check
            //   paints (an older one reading every entry used to land after a newer one, and replace it).
            h("form", { onsubmit: async (e: Event) => { e.preventDefault(); const run = ++receipts; out.replaceChildren(h("p", {}, say("Checking…", "កំពុងពិនិត្យ…")));
                const got = await checkReceipt(ta.value, l).catch(() => notReceipt()); if (run === receipts) out.replaceChildren(got); } }, ta, h("button", { class: "btn", type: "submit" }, say("Check", "ពិនិត្យ"))), out),
        card(h("h2", {}, say("What is never shown here", "អ្វីដែលមិនដែលបង្ហាញនៅទីនេះ")), h("p", {}, say("Who thanked whom, what was given, or how much, or how often anyone thanks. Each entry is sealed before it is counted, and only its sealed fingerprint enters the tree.", "អ្នកណាអរគុណអ្នកណា អ្វីដែលបានផ្ដល់ ឬចំនួនប៉ុន្មាន ឬញឹកញាប់ប៉ុណ្ណា។ ធាតុនីមួយៗត្រូវបានបិទត្រាមុនពេលរាប់ មានតែស្នាមម្រាមដៃដែលបានបិទត្រាប៉ុណ្ណោះចូលក្នុងដើមឈើ។"))),
        card(h("h2", {}, say("Check it yourself, without us", "ពិនិត្យដោយខ្លួនឯង ដោយមិនត្រូវការយើង")), h("p", {}, say("Everything here is public at ", "អ្វីៗទាំងអស់នៅទីនេះជាសាធារណៈនៅ "), link(LEDGER + "checkpoint", "log.333.eco/ledger"), say(". The ledger's key:", "។ សោរបស់បញ្ជី៖")), h("p", { class: "ex-mono" }, ledgerTrust.logVkey)),
        tickNote());
    await ledgerStamps(l, stampsBox);
}

/* ─────────────── Legal (roadmap A709) ───────────────
   ⭐ 2026-11-25 (founder: fix the "known, not urgent" list; the first load stood at 70.8 KB gzip against its 71.1 KB budget): the Legal
   pages and their words are their own chunk (client/legal-page.ts, built as legal-tab.js), imported only when /legal opens, at an
   address that carries its hash (the zone's 4-hour cache, scripts/build.mjs). Its title stays here, since paint() names the page. */
declare const LEGAL_CHUNK: string;
const LEGAL_TITLE = () => say("Legal documents", "ឯកសារច្បាប់");
type LegalPages = ReturnType<typeof import("./legal-page").legalPages>;
let legalPages: LegalPages | null = null, legalLoading: Promise<LegalPages> | null = null;
const loadLegal = () => (legalLoading ??= (import(LEGAL_CHUNK) as Promise<typeof import("./legal-page")>)
    .then((m) => (legalPages = m.legalPages({ view, route, link, head, card, tickNote, blockLink, full, date, when, n, title: LEGAL_TITLE, proofs })))
    .catch((e) => { legalLoading = null; throw e; })); // a failed fetch is tried again on the next paint
async function legalRoute(at: string, open: (p: LegalPages) => Promise<void>) {
    // The words the pages show while they read the index, already this site's (corpusPage), painted at once: a page left empty would
    // read as finished.
    if (!legalPages) view.replaceChildren(head(LEGAL_TITLE()), card(h("p", { role: "status" }, say("Reading the index…", "កំពុងអានសន្ទស្សន៍…"))));
    const p = await loadLegal();
    if (location.pathname === at) await open(p);
}

/* ─────────────── B-Agreement (roadmap A616 M4b) ───────────────
   Its words and rules are ./agreement-words and ./agreement-tab; its page is its own chunk, agreement-tab.js, imported only when /agreement
   opens (the first load stood at its budget), at an address hashed like the Legal tab's. The verifier is handed over, not downloaded twice.
   The held link lives in `agreementHash` (set at load and on a paste or a pasted address, never in the address bar), so a repaint keeps it. */
declare const AGREEMENT_CHUNK: string;
type AgreementPages = ReturnType<typeof import("./agreement-page").agreementPage>;
let agreementPages: AgreementPages | null = null, agreementLoading: Promise<AgreementPages> | null = null;
const loadAgreement = () => (agreementLoading ??= (import(AGREEMENT_CHUNK) as Promise<typeof import("./agreement-page")>)
    .then((m) => (agreementPages = m.agreementPage({ view, card, head, readLog, trust, verifier: { canonical, checkReveal, checkWitnessSignature, readEntries }, n, when,
        hold: (f) => { agreementHash = f; paint(); } })))
    .catch((e) => { agreementLoading = null; throw e; }));
async function agreementRoute() {
    const mine = ++agreementRun;
    const at = agreementHash;
    if (at && !agreementPages) view.replaceChildren(head(say("A B-Agreement", "B-Agreement មួយ")), card(h("p", { role: "status" }, say("Checking…", "កំពុងពិនិត្យ…")))); // while the chunk loads
    const p = await loadAgreement();
    const still = () => route().name === "agreement" && mine === agreementRun;
    if (!still()) return;
    await p.page(at, still);
}

/* ─────────────── B-Studio (roadmap A801) ─────────────── one day's order in B-Studio's search (./studio) or one B-Skill version (./studio-version), their own chunk */
declare const STUDIO_CHUNK: string;
let studioRun = 0;
async function studioRoute(path: string) {
    const mine = ++studioRun, m = await (import(STUDIO_CHUNK) as Promise<typeof import("./studio-page")>);
    await m.studioPage({ view, link, head, card, tickNote, blockLink, full, date, when, proofs, readLog, signerOf }).page(path, () => route().name === "bstudio" && mine === studioRun);
}

/* ─────────────── Pages ─────────────── */
function route(): { name: "origin" } | { name: "bmail" } | { name: "agreement" } | { name: "bstudio"; path: string } | { name: "ledger" } | { name: "legal" } | { name: "legalVersion"; host: string | null; doc: string; id: string | null } | { name: "record"; index: number } | { name: "proof"; index: number } | { name: "view"; src: string; entry: number | null } | { name: "corpus" } | { name: "doc"; slug: string } | { name: "unknown" } {
    const p = location.pathname.replace(/\/+$/, "");
    if (p === "/b-mail") return { name: "bmail" };
    if (p === "/agreement") return { name: "agreement" };
    if (/^\/b-studio(\/|$)/.test(p)) return { name: "bstudio", path: p }; // its chunk reads the rest: a day, or one B-Skill version
    const rec = /^\/origin\/(\d{1,12})$/.exec(p), doc = /^\/corpus\/([a-z0-9-]+)$/.exec(p);
    const prf = /^\/origin\/(\d{1,12})\/proof$/.exec(p);
    if (prf) return { name: "proof", index: Number(prf[1]) };
    if (p === "/view") { const q = new URLSearchParams(location.search), e = q.get("entry"); return { name: "view", src: q.get("src") ?? "", entry: e && /^\d{1,12}$/.test(e) ? Number(e) : null }; }
    if (rec) return { name: "record", index: Number(rec[1]) };
    if (doc) return { name: "doc", slug: doc[1] };
    if (p === "/ledger") return { name: "ledger" };
    if (p === "/legal") return { name: "legal" };
    // A host has a dot and a document's name never does, so /legal/<doc>/<id> (shared by every service, A709 M3/M4) can't be read as a host's.
    const lv = /^\/legal\/(?:([a-z0-9][a-z0-9.-]*\.[a-z]+)\/)?([a-z0-9-]+)(?:\/(\d{4}-\d{2}-\d{2}-[0-9a-f]{6,8}))?$/.exec(p);
    if (lv) return { name: "legalVersion", host: lv[1] ?? null, doc: lv[2], id: lv[3] ?? null };
    if (p === "/corpus") return { name: "corpus" };
    // 2026-11-20: only "/" and "/origin" are the records. Any other address used to paint the records too, so a mistyped link looked like
    // a page and the Safari floor run could not tell /origin from an unknown address. It now says it cannot open that address.
    return p === "" || p === "/origin" ? { name: "origin" } : { name: "unknown" };
}
// Words already used on this site (viewPage, recordPage), so no new translation is introduced.
const CANT_OPEN = () => say("This page can't open that address", "ទំព័រនេះមិនអាចបើកអាសយដ្ឋាននោះបានទេ");
async function unknownPage() { view.replaceChildren(head(CANT_OPEN()), card(h("p", {}, link("/origin", say("All records", "កំណត់ត្រាទាំងអស់"))))); }
/** The tabs whose name is a mark, the same in both languages. */
const MARKS: Record<string, string> = { bmail: "B-Mail", agreement: "B-Agreement", bstudio: "B-Studio" };
function paint() {
    const r = route(), area = areaOf(r, LOG); // ./bmail-tab: /b-mail lights its own tab (A776), where it once lit B-Origin
    document.querySelectorAll<HTMLElement>("[data-nav]").forEach((a) => { if (a.dataset.nav === area) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.title = r.name === "unknown" ? `${CANT_OPEN()} · B-Explorer` : area in MARKS ? `${MARKS[area]} · B-Explorer` : area === "legal" ? `${LEGAL_TITLE()} · B-Explorer` : r.name === "ledger" ? `${say("Gratitude ledger", "បញ្ជីការដឹងគុណ")} · explorer.333.eco` : `${r.name === "view" ? say("A source file", "ឯកសារប្រភព") : r.name === "proof" ? say(`Proof of record #${r.index}`, `ភស្តុតាងនៃកំណត់ត្រា #${r.index}`) : r.name === "record" ? say(`Record #${r.index}`, `កំណត់ត្រា #${r.index}`) : area === "corpus" ? say("Corpus", "សារពើភ័ណ្ឌឯកសារ") : say("Records", "កំណត់ត្រា")} · B-Explorer`;
    const run = r.name === "unknown" ? unknownPage() : r.name === "bmail" ? bmailPage() : r.name === "agreement" ? agreementRoute() : r.name === "bstudio" ? studioRoute(r.path) : r.name === "ledger" ? ledgerPage() : r.name === "legal" ? legalRoute(location.pathname, (p) => p.legalPage()) : r.name === "legalVersion" ? legalRoute(location.pathname, (p) => p.legalVersionPage(r.host, r.doc, r.id)) : r.name === "view" ? viewPage(r.src, r.entry) : r.name === "proof" ? proofPage(r.index) : r.name === "record" ? recordPage(r.index) : r.name === "doc" ? docPage(r.slug) : r.name === "corpus" ? corpusPage() : originPage();
    run.catch((e) => view.replaceChildren(card(leg(false, say("That didn't work", "វាមិនដំណើរការទេ"), String(e.message ?? e)))));
}
function nav(path: string) {
    if (path === "/b-mail") { bmailHash = ""; bmailFiles.length = 0; } // the tab, opened from the menu, starts empty (A776)
    if (path === "/agreement") agreementHash = ""; // so does the B-Agreement tab (A616 M4b)
    history.pushState(null, "", path); window.scrollTo(0, 0); found = null; searchNote = ""; paint();
}
document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.("a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
    // The terms and the privacy policy are static pages beside this app (L90, founder 2026-11-28): the browser loads them.
    if (/^\/(terms|privacy)\/?$/.test(a.pathname)) return;
    e.preventDefault(); nav(a.pathname + a.search);
});
window.addEventListener("popstate", paint);
// A776 (5), 2026-12-02: a check link pasted into the address bar on /b-mail changes only the fragment, so the page never reloads. Held and
// cleared from the address exactly as at load (the beacon records the address), then the same check runs. ⛔ Never pushState.
window.addEventListener("hashchange", () => {
    const f = hashToHold(location.pathname, location.hash);
    if (!f) return;
    history.replaceState(null, "", location.pathname);
    bmailHash = f; bmailFiles.length = 0; paint();
});
// A616 M4b: the same for /agreement, its own listener so /b-mail's stays exactly as it is. ⛔ Never pushState.
window.addEventListener("hashchange", () => {
    const f = hashToHoldAgreement(location.pathname, location.hash);
    if (!f) return;
    history.replaceState(null, "", location.pathname);
    agreementHash = f; paint();
});
const langs = Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-lang]"));
const showLang = () => langs.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.lang === document.documentElement.lang)));
langs.forEach((x) => x.addEventListener("click", () => { document.documentElement.lang = x.dataset.lang!; try { localStorage.setItem("hb_lang", x.dataset.lang!); } catch { /* the choice just isn't kept */ } showLang(); paint(); }));
showLang();
document.getElementById("share")?.addEventListener("click", async () => {
    const data = { title: document.title, url: location.href };
    try { if (navigator.share) return await navigator.share(data); await navigator.clipboard.writeText(location.href); const b = document.getElementById("share")!; const was = b.innerHTML; b.textContent = say("Copied", "បានចម្លង"); setTimeout(() => { b.innerHTML = was; }, 1500); } catch { /* they closed the sheet */ }
});
paint();

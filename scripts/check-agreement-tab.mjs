// The B-Agreement tab (roadmap A616 M4b; founder 2026-12-04: "build Explorer's B-Agreement tab"): its menu item, what a link's fragment holds, which
// fragment the address bar may hand over, every code of the check as a line, its words, and the wiring (the three readers and the order in app.ts).
// Each case has the reason it must hold; the controls run the same cases against careless versions and must see failures, so a passing run means the
// cases can fail. The page itself, in real Chrome over the real log, is driven by scripts/drive.mjs.
//   node scripts/check-agreement-tab.mjs
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

const root = new URL("../", import.meta.url).pathname, client = root + "client/";
let code = 0;
const must = (ok, why) => { console.log(`${ok ? "ok  " : "FAIL"} ${why}`); if (!ok) code = 1; };
const load = async (src) => import("data:text/javascript;base64," + Buffer.from((await build({ stdin: { contents: src, loader: "ts", resolveDir: client }, bundle: true, format: "esm", write: false, platform: "node" })).outputFiles[0].text).toString("base64"));
const html = readFileSync(client + "index.html", "utf8"), app = readFileSync(client + "app.ts", "utf8"), page = readFileSync(client + "agreement-page.ts", "utf8");

// ── the menu: B-Agreement right after B-Mail (the drawings' order), a mark in Latin script, on its own data-nav ────────────────────────────────
const nav = /<nav class="nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? "";
const items = [...nav.matchAll(/<a href="([^"]*)" data-nav="([^"]*)">([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], area: m[2], inner: m[3] }));
must(items.map((x) => x.area).join() === "origin,bmail,agreement,bstudio,ledger,corpus,legal", `the menu reads B-Origin, B-Mail, B-Agreement, B-Studio, Ledger, Corpus, Legal (${items.map((x) => x.area).join()})`);
must(items.find((x) => x.area === "agreement")?.href === "/agreement" && items.find((x) => x.area === "agreement")?.inner === "B-Agreement", "the item links /agreement and reads B-Agreement");

const T = await load(`export * from "./agreement-tab"; export * from "./agreement-hash"; export * from "./agreement-words"; export * from "./agreement-deps"; export { areaOf } from "./bmail-tab";`);
const LOG = "https://log.333.eco/origin/";
must(T.areaOf({ name: "agreement" }, LOG) === "agreement" && T.areaOf({ name: "bmail" }, LOG) === "bmail", "/agreement lights its own tab, and /b-mail still its own");

// ── the proof's two forms in a link: Sign's decoder, ported alone ──────────────────────────────────────────────────────────────────────────
// Vectors made by Sign's own packProof (services/sign/public/bagreement.js) from proofs made up for this file: no real record's opening is here.
const V = JSON.parse(readFileSync(root + "scripts/agreement-vectors.json", "utf8"));
for (const [k, v] of Object.entries(V)) must(T.unpackProof(v.packed) === v.unpacked, `unpackProof: the ${k} proof (${k === "jsonform" ? "plain JSON form" : "compact form, " + Buffer.from(v.packed, "base64url").length + " bytes"}) comes out as Sign's decoder wrote it`);
must(V.sign.compact && V.sandbox.compact && V.sign.unpacked === V.sign.json, "the compact vectors really are the compact form (first byte 0x01) and round-trip to the proof Sign made");
const SIGN = new URL("../../sign.333.eco/services/sign/public/bagreement.js", import.meta.url).pathname;
if (existsSync(SIGN)) {
    const ctx = { TextEncoder, TextDecoder, crypto: webcrypto, atob, btoa, BigInt }; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(readFileSync(SIGN, "utf8"), ctx);
    must(Object.values(V).every((v) => ctx.BAgreement.unpackProof(v.packed) === T.unpackProof(v.packed)), "Sign's own file, run beside this repo, gives the same string on every vector");
    const bent = Buffer.from(V.sign.packed, "base64url"); bent[40] ^= 1; const t = bent.toString("base64url");
    must(ctx.BAgreement.unpackProof(t) === T.unpackProof(t), "and on a compact proof with one byte changed (garbage in, the same garbage out)");
} else console.log("skip Sign's working tree is not beside this repo: the vectors above are the check");
const careless = (t) => { const b = Buffer.from(t, "base64url"); return new TextDecoder().decode(b); };   // reads every proof as JSON text
must(Object.values(V).filter((v) => careless(v.packed) !== v.unpacked).length >= 2, "control: a decoder that reads every proof as JSON fails the compact vectors");
let threw = 0; for (const bad of ["AQ", "!!", Buffer.from("[1]").toString("base64url"), Buffer.from("xyz").toString("base64url")]) { try { T.unpackProof(bad); } catch { threw++; } }
must(threw === 4, "a proof that is neither form, nor a JSON object, throws (4 of 4)");

// ── what a link's fragment holds ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const b64u = (s) => Buffer.from(s).toString("base64url");
const STMT = "b-agreement/v1\ntitle: T\n";
const frag = (o) => new URLSearchParams(o).toString();
const H = (f) => T.handedOf(f, T.unpackProof);
must(H("").kind === "none", "no fragment: the empty tab");
must(H(frag({ s: b64u(STMT), p1: V.sign.packed, p2: V.jsonform.packed })).proofs.length === 2 && H(frag({ s: b64u(STMT), p1: V.sign.packed, p2: V.jsonform.packed })).proofs[0].index === 29, "a statement and both proofs (a compact one and a plain one): both unpacked, the compact one to its record");
must(H(frag({ s: b64u(STMT) })).proofs.length === 0, "a statement alone: no proofs, nothing guessed");
must(JSON.stringify(H(frag({ s: b64u(STMT), p1: "AQ", p2: V.jsonform.packed })).badProofs) === "[1]" && H(frag({ s: b64u(STMT), p1: "AQ", p2: V.jsonform.packed })).proofs.length === 1, "a proof that can't be unpacked is named (party 1), never half-read, and the other still counts");
for (const [why, f] of [["a key we don't read", frag({ s: b64u(STMT), x: "1" })], ["the statement not first", frag({ p1: V.sign.packed, s: b64u(STMT) })], ["a repeated key", `s=${b64u(STMT)}&s=${b64u(STMT)}`], ["not base64url", "s=!!"], ["an empty statement", "s="], ["bytes that are not UTF-8", frag({ s: Buffer.from([0xff, 0xfe, 0x41]).toString("base64url") })]])
    must(H(f).kind === "bad", `a fragment with ${why}: "bad", never half-read`);
// The careless reader keeps what it can: it must read at least the repeated-key and unknown-key cases as agreements.
const lax = (f) => { try { const q = new URLSearchParams(f); return q.get("s") ? "agreement" : "bad"; } catch { return "bad"; } };
must(["x", "dup"].filter((k) => lax(k === "x" ? frag({ s: b64u(STMT), x: "1" }) : `s=${b64u(STMT)}&s=${b64u(STMT)}`) === "agreement").length === 2, "control: a reader that takes whatever `s` it finds accepts both of those");
// A pasted link: the same helper as /b-mail's, handed any link of ours.
must(T.hashToHoldAgreement("/agreement", "#s=abc") === "s=abc" && T.hashToHoldAgreement("/agreement/", "#s=abc") === "s=abc", "address bar: /agreement gaining a fragment: held, without its #");
must(T.hashToHoldAgreement("/b-mail", "#m=abc") === "" && T.hashToHoldAgreement("/origin", "#find=0") === "" && T.hashToHoldAgreement("/agreement", "") === "" && T.hashToHoldAgreement("/agreement", "#") === "", "address bar: another page's fragment, none, or a bare # is not ours");
must(["/b-mail", "/origin"].filter((p) => ((pp, hh) => hh.slice(1))(p, "#m=abc") !== "").length === 2, "control: 'hold any fragment' would take both other pages'");

// ── every code of the check as a line ──────────────────────────────────────────────────────────────────────────────────────────────────────
const W = (l) => T.sayIn(l), num = (n) => String(n);
const parsedP = { parties: [{ i: 1, id: "B:7K3M-9XD2-QH4N", legalName: "Ana Example" }, { i: 2, id: "#examplecafe", legalName: "Example Cafe Co., Ltd.", signer: "@example", signerLegalName: "Ben Example", role: "owner" }] };
const party = (i, record, confirmed, why = null) => ({ i, name: i === 1 ? "B:7K3M-9XD2-QH4N" : "@example", record, confirmed, why });
const rep = (findings, o = {}) => ({ finding: findings[0], findings, parties: [party(1, 61204, true), party(2, 61377, true)], also: [], notChecked: [], ...o });
const rows = (r, l = "en") => T.rowsOf(r, parsedP, W(l), num);
const has = (r, text, l = "en") => rows(r, l).some((x) => (x.title + " " + (x.detail ?? "")).includes(text));
const CASES = [
    ["both-pressed: the §9.6 sentence, a tick", rep(["both-pressed"]), "Both pressed this exact text: B:7K3M-9XD2-QH4N Ana Example (record 61204) · #examplecafe Example Cafe Co., Ltd. (record 61377)", true],
    ["offer-only: the offer, and who has not pressed", rep(["offer-only"], { parties: [party(1, 61204, true), party(2, null, null, "no-press")], offer: { party: 1, record: 61204 } }), "An offer from B:7K3M-9XD2-QH4N Ana Example (record 61204), not yet pressed by #examplecafe Example Cafe Co., Ltd.", null],
    ["withdrawn-before-second: the withdrawal's record", rep(["withdrawn-before-second"], { offer: { party: 1, record: 61204 }, withdrawal: { record: 61290, target: 61204 } }), "An offer from B:7K3M-9XD2-QH4N Ana Example, withdrawn (record 61290) before #examplecafe Example Cafe Co., Ltd. pressed", null],
    ["lapsed: the second press after it closed", rep(["lapsed"], { offer: { party: 1, record: 61204 }, acceptance: { party: 2, record: 61377, inTime: false } }), "An offer from B:7K3M-9XD2-QH4N Ana Example that lapsed; #examplecafe Example Cafe Co., Ltd.'s press came after it closed", null],
    ["one-signer: a cross, never a tick", rep(["one-signer"]), "One passkey or one name pressed both sides: not an agreement between two", false],
    ["unreadable: not an agreement it can read", rep(["unreadable"], { parties: [] }), "Not an agreement this checker can read", false],
    ["unavailable: couldn't be checked just now, never fine", rep(["unavailable"], { parties: [] }), "Couldn't be checked just now", null],
    ["no-press: this exact text, no more", rep(["no-press"], { parties: [] }), "No press of this exact text", null],
];
for (const [why, r, want, ok] of CASES) { const row = rows(r)[0]; must(row.title === want && row.ok === ok, `${why}${row.title === want && row.ok === ok ? "" : ` (got ${JSON.stringify(row)})`}`); }
must(rows(rep(["unavailable"], { parties: [] }))[0].detail === W("en")("x_down_p") && !rows(rep(["unavailable"], { parties: [] })).some((x) => x.ok === true), "unavailable carries the drawing's 'nothing here says it's fine' and no tick anywhere");
const NC = (why) => rows(rep(["not-confirmed"], { parties: [party(1, 61204, true), party(2, 61377, false, why)] }));
must(NC("key-not-listed")[0].title === "Pressed, but not confirmed as @example: …" && NC("key-not-listed")[0].detail === "Its proof names a passkey that page doesn't show.", "not-confirmed: the §9.6 sentence for the unconfirmed party, with the drawing's detail beneath");
must(NC("key-not-listed").filter((x) => x.title.startsWith("Pressed, but not confirmed")).length === 1, "not-confirmed names the one unconfirmed party, not the confirmed one");
const details = new Set(["no-proof", "opening-failed", "key-not-listed", "before-listing", "removed-before", "name-differs", "bad-time"].map((y) => NC(y)[0].detail));
must(details.size === 7 && [...details].every((x) => x && !/valid|verified|exist/i.test(x)), "every reason has its own plain detail (7 of 7), and none says a name doesn't exist");
must(!rows(rep(["not-confirmed"], { parties: [party(1, 61204, true), party(2, 61377, false, "key-not-listed")] })).some((x) => x.ok === true), "a not-confirmed report has no tick");
must(has(rep(["both-pressed"], { also: [{ finding: "withdrawal-after-both", record: 70000, target: 61204, recordStands: true }] }), "A withdrawal came after both pressed (record 70000)"), "also: a withdrawal after both pressed is said, and says the records stand");
must(has(rep(["both-pressed"], { also: [{ finding: "something-new" }] }), "something-new"), "also: a code this page has no words for is named, never dropped");
must(has(rep(["both-pressed"], { notChecked: [{ item: "signer-list", party: 2, tag: "#examplecafe", signer: "@example", why: "until that list is defined" }] }), "Pressed for #examplecafe by @example Ben Example, owner. Whether @example is on #examplecafe's list of people who may press for it: not checked until that list is defined."), "notChecked: a #tag's signer list is 'not checked until that list is defined', the drawing's sentence filled in");
must(has(rep(["both-pressed"], { notChecked: [{ item: "amendment", amends: "ab" }] }), "amends an earlier text") && has(rep(["both-pressed"], { notChecked: [{ item: "waiting-list" }] }), "waiting-list"), "notChecked: an amendment, and any other item, are said");
must(has(rep(["both-pressed"]), "Whether either of them later pressed an end or a notice isn't checked here") && !has(rep(["unavailable"], { parties: [] }), "an end or a notice") && !has(rep(["unreadable"], { parties: [] }), "an end or a notice"), "the ends and notices line is said beside a check that ran, and not where the check couldn't run");
must(rows(rep(["both-pressed"]), "km").every((x) => /[ក-៿]/.test(x.title)) && rows(rep(["both-pressed"]), "km")[0].title.includes("កំណត់ត្រា"), "the same report in Khmer");
must(!rows(rep(["both-pressed"], { parties: [{ ...party(1, 5, true), otherRecords: 4 }, party(2, 6, true)] })).some((x) => /\b4\b/.test(x.title)), "never a count: another record of the same press is not rendered");
// The careless readings: a tick on an unconfirmed or unavailable report, and "no result" read as fine.
const carelessRows = (r) => (r.findings.includes("unavailable") || r.findings.includes("not-confirmed") ? [{ ok: true }] : rows(r));
must(CASES.filter(([, r, , ok]) => carelessRows(r)[0].ok !== ok).length >= 1 && carelessRows(rep(["unavailable"], { parties: [] }))[0].ok === true, "control: a page that ticks an unavailable report is caught by the cases above");

// ── the words ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const { WORDS, NOT_DRAWN } = T;
must(JSON.stringify(Object.keys(WORDS.km).sort()) === JSON.stringify(Object.keys(WORDS.en).sort()) && NOT_DRAWN.every((k) => k in WORDS.en), "both languages carry the same keys, and every NOT_DRAWN key exists");
must(Object.values(WORDS.km).every((v) => /[ក-៿]/.test(v)), "every Khmer line holds Khmer");
const BAN_EN = /\b(valid|validly|binding|verified|verif(y|ies)|kept|broken|contracts?|sign(ed|ing)? in|enforceable|certified|notar\w*|none found)\b/i;
// បានរក្សាទុក is "saved" (a file, the drawings' own x_file), never "kept" as a promise is: the ban holds every other បានរក្សា (2026-12-04).
const BAN_KM = /ត្រឹមត្រូវ|សុពលភាព|ចងកាតព្វកិច្ច|ផ្ទៀងផ្ទាត់|បានរក្សា(?!ទុក)|ខូច|បែក|កិច្ចសន្យា|ចូលគណនី|រកមិនឃើញ/;
must(Object.values(WORDS.en).every((v) => !BAN_EN.test(v)) && Object.values(WORDS.km).every((v) => !BAN_KM.test(v)), "no line says valid, binding, verified, kept, broken, contract or sign in, in either language");
must(["The deal is valid", "Both verified", "This contract is binding"].every((x) => BAN_EN.test(x)) && ["កិច្ចសន្យា", "ផ្ទៀងផ្ទាត់", "បានរក្សាការសន្យា"].every((x) => BAN_KM.test(x)) && !BAN_KM.test("ដែលអ្នកបានរក្សាទុក"), "control: the banned-word rule catches careless lines in both languages");
for (const [k, v] of Object.entries(WORDS.en)) if (/\{0\}/.test(v)) must(!/\b(he|she|his|her|him)\b/i.test(v), `${k}: a party's pronouns are never guessed`);
const BAN_COUNT = /\b(\d+ agreements?|agreements? found|your agreements|search|list of agreements)\b/i;
must(Object.values(WORDS.en).every((v) => !BAN_COUNT.test(v)), "no line names a count, a list or a search of agreements");
// The drawings' own words, byte for byte, when demo.333.eco is beside this repo; the control is a table that was read.
const demo = new URL("../../demo.333.eco/", import.meta.url).pathname;
if (existsSync(demo + "agreement_boards.py")) {
    const DT = JSON.parse(execFileSync("python3", ["-I", "-c", "import sys,json; sys.path.insert(0, sys.argv[1]); import agreement_boards as A; print(json.dumps({l: {**A.COPIED[l], **A.NEW[l]} for l in ('en','km')}, ensure_ascii=False))", demo], { encoding: "utf8" }));
    must(Object.keys(DT.en).length > 200, "CONTROL: the drawings' table was read");
    const off = Object.keys(WORDS.en).filter((k) => !NOT_DRAWN.includes(k)).filter((k) => ["en", "km"].some((l) => DT[l][k] !== WORDS[l][k]));
    must(off.length === 0, `every line not named NOT_DRAWN is the drawings' own, byte for byte, in both languages${off.length ? ` (differs: ${off.join(", ")})` : ""}`);
    must(["en", "km"].every((l) => DT[l].x_nc_p !== undefined) && Object.keys(WORDS.en).length - NOT_DRAWN.length >= 25, "and that is most of them (the rest are named)");
} else console.log("skip demo.333.eco is not beside this repo: the drawings' words are not compared here");

// ── the readers ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const res = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
const names = [];
const look = (f) => T.lookupName(async (u, o) => { names.push([u, o]); return f(u); });
const expectThrow = async (p) => { try { await p; return false; } catch { return true; } };
must((await look(() => res(404, { error: "not_found" }))("@x")).keys.length === 0, "lookup: a 404 is an answer (no keys listed), so the check says 'not listed', not 'unavailable'");
must(await expectThrow(look(() => res(500, {}))("@x")) && await expectThrow(look(() => res(429, {}))("@x")), "lookup: 500 and 429 throw (the check then says unavailable)");
must(await expectThrow(look(() => { throw new TypeError("network"); })("@x")) && await expectThrow(look(() => res(200, null))("@x")) && await expectThrow(look(() => res(200, [1]))("@x")), "lookup: no network, or an answer that isn't an object, throws");
names.length = 0; const one = await look(() => res(200, { name: "@thon", keys: [{ key: "k", since: "a", until: null }] }))("@thon");
must(one.keys.length === 1 && names[0][0] === "https://333.eco/api/v1/names/%40thon" && names[0][1].credentials === "omit" && names[0][1].referrerPolicy === "no-referrer", "lookup: asks 333.eco for that one name, percent-encoded as Sign's press page does, with no credentials and no referrer");
const careless404 = async (u) => { const r = res(500, {}); return r.ok ? r.json() : { name: u, keys: [] }; };   // any failure read as "no keys"
must((await careless404("@x")).keys.length === 0 && !(await expectThrow(careless404("@x"))), "control: a lookup that reads every failure as 'no keys' would never say unavailable (and passes the 404 case alone)");
const E = (index) => Buffer.from(JSON.stringify({ index, t: "record" })).toString("base64");
const waiting = (r) => T.readWaitingStrict(10, async () => r);
must(await expectThrow(waiting(res(503, {}))()) && await expectThrow(waiting(res(200, {}))()) && await expectThrow(waiting(res(200, { entries: [{ index: 12, entry: "!!" }] }))()), "waiting: an answer that isn't ok, isn't a list, or holds a row that can't be read, throws");
must((await waiting(res(200, { entries: [{ index: 12, entry: E(12) }, { index: 3, entry: E(3) }, { index: 13, entry: E(99) }] }))()).length === 1, "waiting: only a row past the log's size whose own index matches counts");
must((await waiting(res(200, { entries: [] }))()).length === 0, "waiting: a list that is empty is empty");
const calls = [];
const spy = async (i, d) => { calls.push([i, d]); return { finding: "x" }; };
const goodLog = { ok: true, size: 32, get: async () => null };
await T.runCheck(spy, { t: 1 }, goodLog, { statement: "S", proofs: [{ a: 1 }] }, async () => res(200, { entries: [] }));
const [i0, d0] = calls[0];
must(i0.statement === "S" && i0.proofs.length === 1 && d0.size === 32 && d0.get === goodLog.get && d0.trust.t === 1 && typeof d0.waiting === "function" && typeof d0.lookup === "function", "runCheck: hands the check the text, the proofs, the log read to its checkpoint's size, the trust, the waiting reader and the lookup");
must(await expectThrow(Promise.resolve().then(() => T.runCheck(spy, {}, { ok: false, size: 0, get: async () => null }, { statement: "S", proofs: [] }))) && calls.length === 1, "runCheck: a log that didn't pass is never run through the check (size 0 would read as 'no press')");
const down = []; await T.runCheck(async (i, d) => { down.push(await expectThrow(d.waiting())); return {}; }, {}, goodLog, { statement: "S", proofs: [] }, async () => res(503, {}));
must(down[0] === true, "runCheck: its waiting reader throws when the list can't be read (the check then says unavailable)");

// ── the wiring: the order in app.ts and what the page may reach ─────────────────────────────────────────────────────────────────────────────
// ⛔ The link is read and cleared from the address by app.ts's first lines (the beacon posts the whole address); the pasted-address listener clears and
// holds too, never pushState; the page reaches the network only through ./agreement-deps, and never runs the check on a log that didn't pass.
const early = app.slice(0, app.indexOf("const view = {"));
const capture = (src) => { const a = src.indexOf('=== "/agreement" ? location.hash.slice(1)'), b = src.indexOf("if (AGREEMENT_HASH) history.replaceState(null, \"\", location.pathname);"); return a > 0 && b > a && /let agreementHash = AGREEMENT_HASH/.test(src); };
must(capture(early), "app.ts: the agreement's fragment is read and cleared from the address in the first lines, before the page's helpers");
must(!capture(early.replace('if (AGREEMENT_HASH) history.replaceState(null, "", location.pathname);', "")) && !capture(early.replace('"/agreement" ? location.hash.slice(1)', '"/agreement" ? ""')) && !capture(app.slice(app.indexOf("const view = {"))), "control: the check refuses a capture that never clears, one that never reads, and one that comes later");
const listener = (src) => {
    const b = /addEventListener\("hashchange", \(\) => \{\s*const f = hashToHoldAgreement[\s\S]*?\n\}\);/.exec(src)?.[0] ?? "";
    const clear = b.indexOf('history.replaceState(null, "", location.pathname)'), hold = b.indexOf("agreementHash = f"), run = b.indexOf("paint()");
    return !!b && /if \(!f\) return;/.test(b) && clear > 0 && hold > clear && run > hold && !/pushState|location\.hash\s*=|location\.(assign|replace)\(/.test(b);
};
const GOOD = /addEventListener\("hashchange", \(\) => \{\s*const f = hashToHoldAgreement[\s\S]*?\n\}\);/.exec(app)?.[0] ?? "";
must(listener(app), "app.ts, on hashchange: asks hashToHoldAgreement, clears the address with replaceState, holds the fragment, runs the check, never pushState");
const CARELESS = [["pushes an entry", GOOD.replace('history.replaceState(null, "", location.pathname)', 'history.pushState(null, "", location.pathname)')], ["leaves it in the address", GOOD.replace('history.replaceState(null, "", location.pathname);', "")], ["never runs the check", GOOD.replace("paint()", "void 0")], ["none", ""]];
must(GOOD && CARELESS.every(([, src]) => !listener(src)), `control: the rule refuses ${CARELESS.length} of ${CARELESS.length} careless listeners`);
must(/if \(path === "\/agreement"\) agreementHash = "";/.test(app) && /agreementHash = f; paint\(\)/.test(app), "app.ts: the tab opened from the menu starts empty, and a pasted link is held and repainted (never in the address)");
const NET = /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bhistory\b|\blocation\b|navigator\./;
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
must(!NET.test(strip(page)) && !NET.test(strip(readFileSync(client + "agreement-tab.ts", "utf8"))) && !NET.test(strip(readFileSync(client + "agreement-hash.ts", "utf8"))), "the page, its rules and its hash rule name no way to reach the network, the address bar or history");
const dep = strip(readFileSync(client + "agreement-deps.ts", "utf8"));
must([...dep.matchAll(/https:\/\/[a-z0-9.-]+/g)].every((m) => ["https://333.eco", "https://sign.333.eco"].includes(m[0]) || /^https:\/\/(sign|sandbox)\.333\.eco$/.test(m[0])) && !/fetch\(\s*["`']http/.test(dep), "the readers name only 333.eco and sign.333.eco (the log is read through app.ts's own, which names log.333.eco)");
must(/runCheck\(checkAgreement, d\.trust, \{ ok: l\.ok, size: l\.size, get: l\.get \}, handed\)/.test(page) && /if \(!l\.ok( \|\| !l\.get)?\) return/.test(page) && page.indexOf("if (!l.ok") < page.indexOf("runCheck("), "the page runs the check only after the log passed its own, and shows that failure otherwise");
must(/catch \{ report = \{ finding: "unavailable"/.test(page), "the page reads any failure of the check as 'unavailable', never as fine");
must(/handedOf\(fragment, unpackProof\)/.test(page), "the page unpacks a link's proofs with Sign's decoder (the compact form too)");
const sloppy = page.replace("if (!l.ok || !l.get) return", "if (false) return"), order = (src) => /if \(!l\.ok( \|\| !l\.get)?\) return/.test(src);
must(order(page) && !order(sloppy), "control: a page that checked a log that didn't pass fails the rule");
const buildSrc = readFileSync(root + "scripts/build.mjs", "utf8");
must(/agreement-tab\.js/.test(buildSrc) && /AGREEMENT_CHUNK/.test(buildSrc) && /app\.js would carry the B-Agreement tab/.test(buildSrc) && /agreement-tab\.js would carry its own copy of the verifier/.test(buildSrc), "the build makes the tab its own chunk and fails if app.js carries it, or the chunk carries a second verifier");
// ── the saved file, .bagreement (founder 2026-12-04, §ruling-15; agreement.333.eco SPEC §24): its layout, Sign's readFile line for line ───────────
{
    const S = "b-agreement/v1\ntitle: Paint\nparty: @anaexample Ana Example\nparty: @benexample Ben Example\nopen-until: 2099-01-15T19:00Z\nlanguage: en\nsalt: 00112233445566778899aabbccddeeff\n\nparty 1 gives, en (1 line):\nPaint the sign.\n\nparty 2 gives, en (1 line):\nUSD 80.\n\nterms, en (0 lines):\n";
    const P1 = V.sign.packed, P2 = V.sandbox.packed, b64 = (t) => Buffer.from(t).toString("base64url");
    const good = [[`b-agreement-file/v1\nproof 1: ${P1}\nproof 2: ${P2}\n\n${S}`, `s=${b64(S)}&p1=${P1}&p2=${P2}`], [`b-agreement-file/v1\n\n${S}`, `s=${b64(S)}`], [`b-agreement-file/v1\nproof 2: ${P2}\n\n${S}`, `s=${b64(S)}&p2=${P2}`]];
    for (const [f, want] of good) must(T.fragmentOfFile(f) === want, `a saved file becomes the fragment a link carries (${want.slice(0, 40)}…)`);
    const bad = ["", `b-agreement-file/v2\n\n${S}`, `b-agreement-file/v1\n${S}`, `b-agreement-file/v1\nproof 2: ${P2}\nproof 1: ${P1}\n\n${S}`, `b-agreement-file/v1\nproof 1: ${P1}\nproof 1: ${P1}\n\n${S}`,
        `b-agreement-file/v1\nproof 3: ${P1}\n\n${S}`, `b-agreement-file/v1\nnote: hi\n\n${S}`, `b-agreement-file/v1\nproof 1: a+b\n\n${S}`, `b-agreement-file/v1\r\n\r\n${S}`, `\uFEFFb-agreement-file/v1\n\n${S}`];
    for (const f of bad) must(T.fragmentOfFile(f) === null, `a file that is not the layout is refused: ${JSON.stringify(f.slice(0, 32))}`);
    const loose = (t) => t.includes("\n\n") ? "s=x" : null;   // CONTROL: a careless reader that takes any file with an empty line
    must(bad.some((f) => loose(f) !== null), "control: a careless reader takes some of those files");
    if (existsSync(SIGN)) {
        const ctx = { TextEncoder, TextDecoder, crypto: webcrypto, atob, btoa, BigInt }; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(readFileSync(SIGN, "utf8"), ctx);
        if (typeof ctx.BAgreement.readFile === "function") {
            for (const [f] of good) { const r = ctx.BAgreement.readFile(f); must(T.fragmentOfFile(f) === `s=${b64(r.text)}${r.p1 ? `&p1=${r.p1}` : ""}${r.p2 ? `&p2=${r.p2}` : ""}`, "Sign's readFile, beside this repo, reads the same file the same way"); }
            for (const f of bad) { let threw = false; try { ctx.BAgreement.readFile(f); } catch { threw = true; } must(threw, `and refuses the same file: ${JSON.stringify(f.slice(0, 32))}`); }
            must(T.fragmentOfFile(ctx.BAgreement.fileOf(S, V.sign.json)) === `s=${b64(S)}&p1=${ctx.BAgreement.packProof(V.sign.json)}`, "a file Sign's own fileOf writes is read here");
        } else console.log("skip Sign's file beside this repo has no readFile yet");
    }
}
process.exit(code);

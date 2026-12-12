// The B-Mail tab (roadmap A776; founder 2026-12-01: "3: approve B-Agreement tab and B-Mail tab"): the menu item, the tab it lights, the
// empty state shown only with no fragment, a pasted link read as the fragment the check already reads, and the empty state's words.
// Each case has the reason it must hold; the controls run the same cases against careless versions and must see failures, so a passing
// run means the cases can fail. The page itself (the field, the paste, nothing sent) is driven in real Chrome by scripts/drive.mjs.
//   node scripts/check-bmail-tab.mjs
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const client = new URL("../client/", import.meta.url).pathname;
let code = 0;
const must = (ok, why) => { console.log(`${ok ? "ok  " : "FAIL"} ${why}`); if (!ok) code = 1; };

// The menu (client/index.html): B-Mail right after B-Origin, a mark in Latin script in both languages, on its own data-nav.
const html = readFileSync(client + "index.html", "utf8"), nav = /<nav class="nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? "";
const items = [...nav.matchAll(/<a href="([^"]*)" data-nav="([^"]*)">([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], area: m[2], inner: m[3] }));
must(items.map((x) => x.area).join() === "origin,bmail,agreement,bstudio,ledger,corpus,legal", `the menu reads B-Origin, B-Mail, B-Agreement, B-Studio, Ledger, Corpus, Legal (${items.map((x) => x.area).join()})`);
const bm = items.find((x) => x.area === "bmail");
must(bm?.href === "/b-mail" && bm.inner === "B-Mail", "the B-Mail item links /b-mail and reads B-Mail, with no language spans (a mark, Latin in both)");

let m = null;
try { m = await import("data:text/javascript;base64," + Buffer.from((await build({ stdin: { contents: `export * from "./bmail-tab";`, loader: "ts", resolveDir: client }, bundle: true, format: "esm", write: false })).outputFiles[0].text).toString("base64")); }
catch (e) { must(false, `client/bmail-tab.ts loads (${String(e.message).split("\n")[0]})`); }
if (m) {
    const LOG = "https://log.333.eco/origin/";
    // Which item a page lights. The careless version is the mapping before A776, where /b-mail lit B-Origin.
    const AREAS = [
        ["/b-mail lights its own tab", { name: "bmail" }, "bmail"],
        ["the records light B-Origin", { name: "origin" }, "origin"],
        ["a record lights B-Origin", { name: "record", index: 3 }, "origin"],
        ["a record's proof lights B-Origin", { name: "proof", index: 3 }, "origin"],
        ["a log file in the viewer lights B-Origin", { name: "view", src: LOG + "checkpoint" }, "origin"],
        ["any other file in the viewer lights Corpus", { name: "view", src: "https://raw.githubusercontent.com/x/y/z.md" }, "corpus"],
        ["a paper lights Corpus", { name: "doc", slug: "x" }, "corpus"],
        ["/b-studio lights its own tab", { name: "bstudio", day: null }, "bstudio"],
        ["the ledger lights Ledger", { name: "ledger" }, "ledger"],
        ["a legal version lights Legal", { name: "legalVersion" }, "legal"],
        ["an unknown address lights nothing", { name: "unknown" }, ""],
    ];
    const before = (r, log) => r.name === "unknown" ? "" : r.name === "ledger" ? "ledger" : r.name === "legal" || r.name === "legalVersion" ? "legal" : r.name === "corpus" || r.name === "doc" || (r.name === "view" && !r.src.startsWith(log)) ? "corpus" : "origin";
    for (const [why, r, want] of AREAS) { const got = m.areaOf(r, LOG); must(got === want, `${why}${got === want ? "" : ` (got ${JSON.stringify(got)})`}`); }
    const lit = AREAS.filter(([, r, want]) => before(r, LOG) !== want).length;
    must(lit >= 1, `control: the mapping before A776 fails ${lit} of ${AREAS.length} cases`);

    // What /b-mail shows. The careless versions show the empty state for a broken link, or the failure row for the bare tab.
    const MAIL = "b-mail/v1\nfrom: A <a@x.test>\nto: b@x.test\nsubject: hi\n\nHello.\n";
    const STATES = [
        ["no fragment at all (the menu tab): the empty state", ["", ""], "empty"],
        ["a fragment that holds no B-Mail: the failure row, never the empty state", ["m=aGVsbG8", "hello"], "no-bmail"],
        ["a fragment that holds nothing readable: the failure row", ["x", ""], "no-bmail"],
        ["a fragment that holds a B-Mail: the check", ["m=…", MAIL], "mail"],
    ];
    const states = (f) => STATES.filter(([, args, want]) => f(...args) !== want).length;
    for (const [why, args, want] of STATES) { const got = m.bmailState(...args); must(got === want, `${why}${got === want ? "" : ` (got ${JSON.stringify(got)})`}`); }
    const a = states((f, t) => (t.startsWith("b-mail/v1\n") ? "mail" : "empty")), b = states((f, t) => (t.startsWith("b-mail/v1\n") ? "mail" : "no-bmail"));
    must(a >= 2 && b >= 1, `control: "no B-Mail means empty" fails ${a}, and "always the failure row" (before A776) fails ${b}, of ${STATES.length} cases`);

    // A pasted link: the whole check link, or only its fragment, as the fragment the check reads.
    const F = "m=YS1tYWls&p=eyJpbmRleCI6MX0";
    const PASTES = [
        ["the full check link", `https://explorer.333.eco/b-mail#${F}`, F],
        ["only its fragment", F, F],
        ["its fragment with the #", `#${F}`, F],
        ["a link a mail app wrapped across lines, with spaces around it", `  https://explorer.333.eco/b-mail#m=YS1t\nYWls&p=eyJp\r\nbmRleCI6MX0 \n`, F],
        ["nothing pasted", "   ", ""],
    ];
    const pastes = (f) => PASTES.filter(([, raw, want]) => f(raw) !== want).length;
    for (const [why, raw, want] of PASTES) { const got = m.fragmentOf(raw); must(got === want, `paste: ${why}${got === want ? "" : ` (got ${JSON.stringify(got)})`}`); }
    const c = pastes((raw) => raw.split("#")[1] ?? "");
    must(c >= 2, `control: "the part after #" alone fails ${c} of ${PASTES.length} cases`);

    // The empty state's words: every one in English and Khmer, and never a count, a list, a search, or "none found".
    const BARRED_EN = /\b(none|nothing|no (b-)?mails?|found|find|search|count|list|inbox|\d+)\b/i, BARRED_KM = /ឃើញ|គ្មាន|ចំនួន|ស្វែងរក|បញ្ជី|[0-9០-៩]/;
    const words = Object.entries(m.EMPTY_WORDS);
    must(words.length >= 4 && words.every(([, [en, km]]) => en && /[ក-៿]/.test(km)), `every word of the empty state is in English and in Khmer (${words.length})`);
    for (const [k, [en, km]] of words) must(!BARRED_EN.test(en) && !BARRED_KM.test(km), `the empty state's ${k} names no count, list, search or "none found"`);
    const careless = [["No mails found", "រកមិនឃើញសំបុត្រទេ"], ["Search your mails", "ស្វែងរកសំបុត្ររបស់អ្នក"], ["3 mails", "សំបុត្រ ៣"]];
    const caught = careless.filter(([en, km]) => BARRED_EN.test(en) && BARRED_KM.test(km)).length;
    must(caught === careless.length, `control: the word rule catches ${caught} of ${careless.length} careless empty states, in both languages`);
    // The Khmer the site already has is reused byte for byte: the emblem sentence and the button.
    const app = readFileSync(client + "app.ts", "utf8");
    must(m.EMPTY_WORDS.lede[1].includes("សូមបើកវាពីនិមិត្តសញ្ញានៅក្នុងសំបុត្រ") && app.includes('"សូមបើកវាពីនិមិត្តសញ្ញានៅក្នុងសំបុត្រ។"'), "the lede reuses the site's own Khmer for \"Open it from the emblem in the mail\"");
    must(app.includes(`say("Check", "${m.EMPTY_WORDS.button[1]}")`) && m.EMPTY_WORDS.button[0] === "Check", "the button reuses the ledger's \"Check\", ពិនិត្យ");
    // ⛔ Ruled 2026-12-02: no "never sent anywhere" line on the tab (a check whose link carries a proof asks 333.eco about the signed-as
    //   name). Absent from the words and from the page's code; the control is the receipt's own line, which the same probe still sees.
    const tab = readFileSync(client + "bmail-tab.ts", "utf8"), NEVER_SENT = /link is read on this device|តំណត្រូវបានអាននៅលើឧបករណ៍នេះ/;
    must(!("fine" in m.EMPTY_WORDS) && !words.some(([, pair]) => pair.some((x) => /never sent|មិនដែលផ្ញើ/.test(x))) && !NEVER_SENT.test(app) && !NEVER_SENT.test(tab), "the tab makes no \"never sent anywhere\" promise, in either language");
    must(/never sent anywhere/.test(app) && /មិនដែលផ្ញើទៅកន្លែងណាទេ/.test(app), "control: the same probe sees the receipt's own \"never sent anywhere\" line");

    // ⛔ The pasted link never reaches the network or the address bar: neither the module nor the page's empty state names a way to.
    const NET = /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bhistory\b|\blocation\b|\bimport\s*\(|navigator\./;
    must(!NET.test(readFileSync(client + "bmail-tab.ts", "utf8").replace(/^\s*\/\/.*$/gm, "")), "client/bmail-tab.ts names no way to reach the network, the address bar or history");
    const empty = /\nfunction bmailEmpty\([\s\S]*?\n\}\n/.exec(app)?.[0] ?? "";
    must(!!empty && !NET.test(empty.replace(/\/\/.*$/gm, "")), "app.ts bmailEmpty (the field and its paste) names none either");
    must(NET.test("history.replaceState(null, '', '#' + x)") && NET.test("fetch(u)"), "control: the same rule sees a write to the address bar, and a fetch");
    must(/area = areaOf\(r, LOG\)/.test(app) && /bmailState\(/.test(app), "app.ts paints with areaOf and decides /b-mail with bmailState");

    // A776 (5), 2026-12-02: a check link pasted into the address bar on /b-mail changes only the fragment (no reload). Held only there.
    const HASHES = [
        ["/b-mail gaining a fragment: held, without its #", ["/b-mail", "#m=YS1t"], "m=YS1t"],
        ["/b-mail/ (a trailing slash) is the same page", ["/b-mail/", "#m=YS1t"], "m=YS1t"],
        ["/b-mail with the fragment taken away: nothing to hold", ["/b-mail", ""], ""],
        ["a bare # holds nothing", ["/b-mail", "#"], ""],
        ["/origin#find=… is not ours: nothing held", ["/origin", "#find=" + "0".repeat(64)], ""],
        ["a record's page: nothing held", ["/origin/3", "#m=YS1t"], ""],
    ];
    for (const [why, args, want] of HASHES) { const got = typeof m.hashToHold === "function" ? m.hashToHold(...args) : "(no hashToHold)"; must(got === want, `address bar: ${why}${got === want ? "" : ` (got ${JSON.stringify(got)})`}`); }
    const holds = (f) => HASHES.filter(([, args, want]) => f(...args) !== want).length;
    const anyRoute = holds((p, h) => h.slice(1)), exact = holds((p, h) => (p === "/b-mail" ? h.slice(1) : ""));
    must(anyRoute >= 2 && exact >= 1, `control: "hold any fragment" fails ${anyRoute}, and "/b-mail exactly" fails ${exact}, of ${HASHES.length} cases`);
    // The listener in app.ts: on hashchange it asks hashToHold, clears the address exactly as at load (replaceState to the path), holds
    // the fragment in bmailHash and repaints; ⛔ never pushState. The careless versions each break one of those and must fail the rule.
    const listens = (src) => {
        const b = /addEventListener\("hashchange", \(\) => \{[\s\S]*?\n\}\);/.exec(src)?.[0] ?? "";
        const clear = b.indexOf('history.replaceState(null, "", location.pathname)'), hold = b.indexOf("bmailHash = f"), run = b.indexOf("paint()");
        return !!b && /const f = hashToHold\(location\.pathname, location\.hash\);\s*if \(!f\) return;/.test(b) && clear > 0 && hold > clear && run > hold && !/pushState|location\.hash\s*=|location\.(assign|replace)\(/.test(b);
    };
    must(listens(app), "app.ts, on hashchange: asks hashToHold, clears the address with replaceState, holds the fragment, runs the check, never pushState");
    const GOOD = /addEventListener\("hashchange", \(\) => \{[\s\S]*?\n\}\);/.exec(app)?.[0] ?? "";
    const CARELESS = [
        ["one that pushes a new entry", GOOD.replace('history.replaceState(null, "", location.pathname)', 'history.pushState(null, "", location.pathname)')],
        ["one that leaves the fragment in the address", GOOD.replace('history.replaceState(null, "", location.pathname);', "")],
        ["one that holds any route's fragment", GOOD.replace("hashToHold(location.pathname, location.hash)", "location.hash.slice(1)")],
        ["one that never runs the check", GOOD.replace("paint()", "void 0")],
        ["no listener at all", ""],
    ];
    const missed = CARELESS.filter(([, src]) => listens(src)).map(([why]) => why);
    must(!!GOOD && missed.length === 0, `control: the rule refuses ${CARELESS.length - missed.length} of ${CARELESS.length} careless listeners${missed.length ? ` (passed: ${missed.join("; ")})` : ""}`);
}
process.exit(code);

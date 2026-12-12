/* The B-Studio tab's page (roadmap A801): one day's order, checked by ./studio. Its own chunk, studio-tab.js, imported by app.js only when
   /b-studio opens (scripts/build.mjs), as the Legal and B-Agreement tabs are. ⛔ Never import app.ts here: the page's helpers are handed in,
   and ./proofs is the page's own copy. ⛔ No name and no count on this page; the list is one link away. The Khmer is our draft. */
import { h, leg, say, type Kid } from "./ui";
import { bindProofs, headerOf } from "./proofs-bound";
import { checkVersionOf, versionAt, versionVerdict, type Signer, type VersionChecked } from "./studio-version";
import { BLOB, DRAND, REPO, SITE, checkDay, dayBeside, isDay, numberAt, pathOf, roundOf, verdict, type Checked, type Get } from "./studio";

export interface StudioDeps {
    view: { replaceChildren(...kids: Kid[]): void };
    link: (href: string, ...kids: Kid[]) => HTMLElement;
    head: (title: string, lede?: string) => HTMLElement;
    card: (...kids: Kid[]) => HTMLElement;
    tickNote: () => HTMLElement;
    blockLink: (height: number) => HTMLElement;
    full: (s: string) => string;
    date: (raw: string) => string;
    when: (iso: string) => string;
    proofs: typeof import("./proofs");
    /** The public log, its checkpoint and tree already checked, and the B-Mail check's finding for one name (app.ts). */
    readLog: () => Promise<{ ok: boolean; size: number; entries: { t: string; index: number }[] }>;
    signerOf: (entry: any, opening: unknown, at: string) => Promise<Signer>;
}
const get: Get = async (url) => { const r = await fetch(url, { credentials: "omit", cache: "no-cache" }); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()); };

export function studioPage({ view, link, head, card, tickNote, blockLink, full, date, when, proofs, readLog, signerOf }: StudioDeps) {
    bindProofs(proofs);
    const checking = () => say("Checking…", "កំពុងពិនិត្យ…");
    const LIST = () => say("The list", "បញ្ជី"), BEFORE = () => say("Fixed before the number", "កំណត់មុនលេខ"), NUMBER = () => say("The number", "លេខ"), ORDER = () => say("The order", "លំដាប់");
    const title = () => head(say("The order in B-Studio's search", "លំដាប់នៅក្នុងការស្វែងរករបស់ B-\u2060Studio"), say("Search in B-Studio is never ranked. A draw puts it in order, from a list fixed before the draw's random number exists. This page checks one day's list and draws it again, in your browser.", "ការស្វែងរកនៅក្នុង B-Studio មិនដែលត្រូវបានចាត់ថ្នាក់ឡើយ។ ការចាប់ឆ្នោតដាក់វាតាមលំដាប់ ពីបញ្ជីដែលបានកំណត់មុនពេលលេខចៃដន្យកើតមាន។ ទំព័រនេះពិនិត្យបញ្ជីនៃថ្ងៃមួយ ហើយចាប់ឆ្នោតម្តងទៀត ក្នុងកម្មវិធីរុករករបស់អ្នក។"));
    const said = (c: Checked): [boolean | null, string] => {
        switch (verdict(c)) {
            case "holds": return [true, say("It holds. The list was fixed before the number existed, and the two give the order thonly.com states.", "វាត្រឹមត្រូវ។ បញ្ជីត្រូវបានកំណត់មុនពេលលេខកើតមាន ហើយទាំងពីរផ្តល់លំដាប់ដែល thonly.com បានបង្ហាញ។")];
            case "fails": return [false, say("It doesn't hold. What failed is marked below.", "វាមិនត្រឹមត្រូវទេ។ អ្វីដែលមិនបានឆ្លងត្រូវបានសម្គាល់ខាងក្រោម។")];
            case "waiting": return [null, say(`The list is fixed. Its number comes out ${when(new Date(numberAt(c.day) * 1000).toISOString())}.`, `បញ្ជីត្រូវបានកំណត់ហើយ។ លេខរបស់វាចេញនៅ ${when(new Date(numberAt(c.day) * 1000).toISOString())}។`)];
            default: return [null, c.list.state === "absent" ? say("No list is kept for this day.", "គ្មានបញ្ជីត្រូវបានរក្សាទុកសម្រាប់ថ្ងៃនេះទេ។") : say("Not everything could be checked just now. What couldn't is said below.", "មិនអាចពិនិត្យអ្វីៗទាំងអស់បានឥឡូវនេះទេ។ អ្វីដែលមិនអាចពិនិត្យត្រូវបាននិយាយខាងក្រោម។")];
        }
    };
    function legs(c: Checked): Node[] {
        const src = link(BLOB + pathOf(c.day), say("The list itself", "បញ្ជីផ្ទាល់")), names = (xs: { name: string }[]) => xs.map((x) => x.name).join(", ");
        if (c.list.state !== "kept") return [c.list.state === "bad" ? leg(false, LIST(), say("The public copy can't be read as that day's list. ", "ច្បាប់ចម្លងសាធារណៈមិនអាចអានជាបញ្ជីនៃថ្ងៃនោះបានទេ។ "), src) : c.list.state === "unread" ? leg(null, LIST(), say("The repository can't be read right now, so nothing was checked.", "មិនអាចអានឃ្លាំងបានឥឡូវនេះទេ ដូច្នេះគ្មានអ្វីត្រូវបានពិនិត្យទេ។"))
            : leg(null, LIST(), say("The public repository keeps no list for this day. ", "ឃ្លាំងសាធារណៈមិនរក្សាបញ្ជីសម្រាប់ថ្ងៃនេះទេ។ "), link(`https://github.com/${REPO}`, REPO))];
        const list = c.rule ? leg(true, LIST(), say("Read from its public copy and hashed here. Which random number it waits for follows from the date, so nobody chose it. ", "អានពីច្បាប់ចម្លងសាធារណៈរបស់វា ហើយបានហាសនៅទីនេះ។ លេខចៃដន្យដែលវារង់ចាំកើតចេញពីកាលបរិច្ឆេទ ដូច្នេះគ្មាននរណាបានជ្រើសរើសវាទេ។ "), src)
            : leg(false, LIST(), say("What its draw uses doesn't all follow from the date, so someone could have chosen it. ", "អ្វីដែលការចាប់ឆ្នោតរបស់វាប្រើមិនសុទ្ធតែកើតចេញពីកាលបរិច្ឆេទទេ ដូច្នេះនរណាម្នាក់អាចបានជ្រើសរើសវា។ "), src);
        const s = c.signed, b = c.bitcoin, proof = link(`${BLOB}${pathOf(c.day)}.ots`, say("The proof", "ភស្តុតាង"));
        const before = s.failed.length ? leg(false, BEFORE(), say(`A timestamp on this list didn't pass its check: ${s.failed.join(", ")}.`, `ត្រាពេលវេលានៅលើបញ្ជីនេះមិនបានឆ្លងការពិនិត្យទេ៖ ${s.failed.join(", ")}។`))
            : s.before.length ? leg(true, BEFORE(), say(`Signed by ${names(s.before)}, the first at ${when(s.before[0].time)}. ${c.number.state === "waiting" ? "The number comes out" : "The number came out"} ${when(new Date(numberAt(c.day) * 1000).toISOString())}.`, `បានចុះហត្ថលេខាដោយ ${names(s.before)} លើកដំបូងនៅ ${when(s.before[0].time)}។ លេខចេញនៅ ${when(new Date(numberAt(c.day) * 1000).toISOString())}។`))
                : s.late.length ? leg(false, BEFORE(), say(`Its earliest timestamp, ${when(s.late[0].time)}, is not before the number, so it can't show this.`, `ត្រាពេលវេលាដំបូងបំផុតរបស់វា ${when(s.late[0].time)} មិនមែនមុនលេខទេ ដូច្នេះវាមិនអាចបង្ហាញរឿងនេះបានទេ។`))
                    : leg(null, BEFORE(), say("No timestamp on this list could be read just now.", "មិនអាចអានត្រាពេលវេលាណាមួយនៅលើបញ្ជីនេះបានឥឡូវនេះទេ។"));
        const btc = b.state === "block" ? b.checked === true ? leg(true, "Bitcoin", blockLink(b.height), ". ", say(`The proof leads from this list to this block, mined ${when(b.time!)}. It keeps the list's date when the authorities are gone. `, `ភស្តុតាងនាំពីបញ្ជីនេះទៅប្លុកនេះ ដែលបានជីកនៅ ${when(b.time!)}។ វារក្សាកាលបរិច្ឆេទនៃបញ្ជី ពេលអាជ្ញាធរលែងមាន។ `), proof)
                : b.checked === false ? leg(false, "Bitcoin", blockLink(b.height), ". ", say("This block's header, as mempool.space serves it, doesn't hold this proof. ", "ក្បាលប្លុកនេះ ដូចដែល mempool.space ផ្តល់ឱ្យ មិនមានភស្តុតាងនេះទេ។ "), proof)
                    : leg(null, "Bitcoin", blockLink(b.height), ". ", say("The proof names this block, which couldn't be read just now. ", "ភស្តុតាងដាក់ឈ្មោះប្លុកនេះ ដែលមិនអាចអានបានឥឡូវនេះ។ "), proof)
            : b.state === "pending" ? leg(null, "Bitcoin", say("Waiting for a block. This takes a few hours. ", "កំពុងរង់ចាំប្លុក។ វាចំណាយពេលពីរបីម៉ោង។ "), proof)
                : b.state === "other" ? leg(false, "Bitcoin", say("The proof beside this list names another fingerprint. ", "ភស្តុតាងនៅជាមួយបញ្ជីនេះដាក់ឈ្មោះស្នាមម្រាមដៃផ្សេង។ "), proof)
                    : leg(null, "Bitcoin", say("No proof could be read just now.", "មិនអាចអានភស្តុតាងបានឥឡូវនេះទេ។"));
        const drand = link(DRAND + roundOf(c.day), `drand · ${roundOf(c.day)}`);
        const number = c.number.state === "read" ? leg(true, NUMBER(), say("Read just now from drand, which many independent organizations run together. ", "បានអានមុននេះបន្តិចពី drand ដែលអង្គការឯករាជ្យជាច្រើនដំណើរការរួមគ្នា។ "), drand)
            : c.number.state === "waiting" ? leg(null, NUMBER(), say("It doesn't exist yet. ", "វាមិនទាន់មាននៅឡើយទេ។ "), drand) : leg(null, NUMBER(), say("drand can't be read right now, so the order wasn't checked. ", "មិនអាចអាន drand បានឥឡូវនេះទេ ដូច្នេះលំដាប់មិនត្រូវបានពិនិត្យទេ។ "), drand);
        const site = link(SITE, "thonly.com");
        const order = c.order === "unfit" ? leg(false, ORDER(), say("This list isn't the one its own commitments were made for.", "បញ្ជីនេះមិនមែនជាបញ្ជីដែលការសន្យារបស់វាត្រូវបានធ្វើឡើងសម្រាប់ទេ។"))
            : c.served === "list" ? leg(false, ORDER(), site, say(" states another list for this day than the one kept here.", " បង្ហាញបញ្ជីផ្សេងសម្រាប់ថ្ងៃនេះ ពីបញ្ជីដែលរក្សានៅទីនេះ។"))
            : c.served === "order" ? leg(false, ORDER(), site, say(" states an order this list and this number don't give.", " បង្ហាញលំដាប់ដែលបញ្ជីនេះ និងលេខនេះមិនផ្តល់ឱ្យ។"))
            : c.served === "search" ? leg(false, ORDER(), say("Search uses an order this list and this number don't give.", "ការស្វែងរកប្រើលំដាប់ដែលបញ្ជីនេះ និងលេខនេះមិនផ្តល់ឱ្យ។"))
            : c.served === "same" ? leg(true, ORDER(), say("Drawn again here from the list and the number, it is the one stated by ", "បានចាប់ឆ្នោតម្តងទៀតនៅទីនេះពីបញ្ជី និងលេខ វាជាលំដាប់ដែលបង្ហាញដោយ "), site, say(".", "។"))
            : c.order === "waiting" || c.served === "waiting" ? leg(null, ORDER(), say("Not drawn yet.", "មិនទាន់ចាប់ឆ្នោតនៅឡើយទេ។"))
            : leg(null, ORDER(), say("It couldn't be compared with thonly.com just now.", "មិនអាចប្រៀបធៀបវាជាមួយ thonly.com បានឥឡូវនេះទេ។"));
        return [list, h("p", { class: "ex-mono" }, full(c.list.sha)), before, btc, number, ...(c.number.state === "read" ? [h("p", { class: "ex-mono" }, full(c.number.value))] : []), order];
    }
    /** One B-Skill version, reached from its page at thonly.com: who signed exactly this text. */
    function versionLegs(c: VersionChecked, name: string, version: number): Node[] {
        const TEXT = () => say("What was signed", "អ្វីដែលបានចុះហត្ថលេខា"), LOG = () => say("In the public log", "នៅក្នុងកំណត់ហេតុសាធារណៈ"), WHO = () => say("Who signed", "អ្នកណាបានចុះហត្ថលេខា");
        const from = link(`${SITE}/${name}/v/${version}`, "thonly.com"), t = c.text;
        if (t.state !== "read") return [t.state === "unread" ? leg(null, TEXT(), say("thonly.com can't be read right now, so nothing was checked.", "មិនអាចអាន thonly.com បានឥឡូវនេះទេ ដូច្នេះគ្មានអ្វីត្រូវបានពិនិត្យទេ។"))
            : t.state === "absent" ? leg(null, TEXT(), from, say(" lists no such version.", " មិនរាយកំណែបែបនេះទេ។"))
            : t.state === "other" ? leg(false, TEXT(), say("The text given for this version is signed for another one. ", "អត្ថបទដែលបានផ្តល់សម្រាប់កំណែនេះត្រូវបានចុះហត្ថលេខាសម្រាប់កំណែផ្សេង។ "), from)
            : leg(false, TEXT(), say("The text given for this version isn't one this format can hold. ", "អត្ថបទដែលបានផ្តល់សម្រាប់កំណែនេះមិនមែនជាអត្ថបទដែលទម្រង់នេះអាចផ្ទុកបានទេ។ "), from)];
        const r = c.record, out: Node[] = [leg(true, TEXT(), say("It names this B-Skill, this version, its terms and every file's fingerprint. Hashed here from ", "វាដាក់ឈ្មោះ B-Skill នេះ កំណែនេះ លក្ខខណ្ឌរបស់វា និងស្នាមម្រាមដៃនៃឯកសារនីមួយៗ។ បានហាសនៅទីនេះពី "), from, say(".", "។")),
            h("p", { class: "ex-mono" }, full(t.sha)), h("details", {}, h("summary", {}, say("Read it", "អានវា")), h("pre", { class: "ex-raw" }, t.statement))];
        out.push(r.state === "found" ? leg(true, LOG(), say("This exact text is ", "អត្ថបទដដែលនេះគឺជា "), link(`/origin/${r.index}`, say(`record #${r.index}`, `កំណត់ត្រា #${r.index}`)), say(`, signed ${when(r.at)}.`, ` បានចុះហត្ថលេខានៅ ${when(r.at)}។`))
            : r.state === "waiting" ? leg(null, LOG(), say("Signed. It joins the public log at its next checkpoint, within the hour.", "បានចុះហត្ថលេខា។ វាចូលរួមក្នុងកំណត់ហេតុសាធារណៈនៅចំណុចត្រួតពិនិត្យបន្ទាប់ ក្នុងរយៈពេលមួយម៉ោង។"))
            : r.state === "none" ? leg(false, LOG(), say("No record in the log is for this exact text.", "គ្មានកំណត់ត្រាណាមួយក្នុងកំណត់ហេតុសម្រាប់អត្ថបទដដែលនេះទេ។")) : leg(null, LOG(), say("The log can't be read right now, so this wasn't checked.", "មិនអាចអានកំណត់ហេតុបានឥឡូវនេះទេ ដូច្នេះនេះមិនត្រូវបានពិនិត្យទេ។")));
        if (r.state === "found" && r.withdrawn) out.push(leg(null, say("Withdrawn", "បានដកវិញ"), say("Its signer later withdrew this record. It stays in the log.", "អ្នកចុះហត្ថលេខារបស់វាបានដកកំណត់ត្រានេះវិញនៅពេលក្រោយ។ វានៅតែក្នុងកំណត់ហេតុ។")));
        const at = t.read.signer ?? t.read.account, page = link(`https://333.eco/${at}`, at), business = t.read.signer ? leg(null, say(`For ${t.read.account}`, `សម្រាប់ ${t.read.account}`), say("Not checked here: whether this person may sign for it. B-Studio checked that at 333.eco when it was listed.", "មិនបានពិនិត្យនៅទីនេះទេ៖ ថាតើមនុស្សនេះអាចចុះហត្ថលេខាឱ្យវាឬអត់។ B-Studio បានពិនិត្យរឿងនោះនៅ 333.eco ពេលវាត្រូវបានចុះបញ្ជី។")) : null;
        if (c.signer) out.push(leg(c.signer.ok, c.signer.text, ...(c.signer.fine ? [c.signer.fine, " "] : []), page));
        else if (r.state === "found") out.push(leg(null, WHO(), say("The text says ", "អត្ថបទនិយាយថា "), page, say(". This version was listed before B-Studio kept the proof of who pressed, so that can't be checked here.", "។ កំណែនេះត្រូវបានចុះបញ្ជីមុនពេល B-Studio រក្សាទុកភស្តុតាងថាអ្នកណាបានចុច ដូច្នេះរឿងនោះមិនអាចពិនិត្យនៅទីនេះបានទេ។")));
        return business && r.state === "found" ? [...out, business] : out;
    }
    async function versionPage(name: string, version: number, still: () => boolean) {
        const heading = () => head(name, say(`Version ${version}: what was signed, and who signed it. Every check runs in your browser.`, `កំណែ ${version}៖ អ្វីដែលបានចុះហត្ថលេខា និងអ្នកណាបានចុះវា។ ការពិនិត្យទាំងអស់ដំណើរការក្នុងកម្មវិធីរុករករបស់អ្នក។`));
        view.replaceChildren(heading(), card(h("p", { role: "status" }, checking())));
        const c = await checkVersionOf(name, version, { get, log: readLog, signer: signerOf, site: SITE });
        if (!still()) return;
        const v = versionVerdict(c), at = c.text.state === "read" ? c.text.read.signer ?? c.text.read.account : "";
        view.replaceChildren(heading(), card(v === "signed" ? leg(true, say(`Signed with ${at}'s passkey`, `បានចុះហត្ថលេខាដោយ passkey របស់ ${at}`), say("Exactly this version: its terms and its files, by their fingerprints.", "កំណែនេះពិតប្រាកដ៖ លក្ខខណ្ឌ និងឯកសាររបស់វា តាមស្នាមម្រាមដៃរបស់ពួកវា។"))
                : v === "fails" ? leg(false, say("It doesn't hold", "វាមិនត្រឹមត្រូវទេ"), say("What failed is marked below.", "អ្វីដែលមិនបានឆ្លងត្រូវបានសម្គាល់ខាងក្រោម។")) : leg(null, say("Not all of it could be checked", "មិនអាចពិនិត្យទាំងអស់បានទេ"), say("What was, and what wasn't, is below.", "អ្វីដែលបានពិនិត្យ និងអ្វីដែលមិនបានពិនិត្យ នៅខាងក្រោម។"))),
            card(...versionLegs(c, name, version)),
            h("div", { class: "card ex-limit" }, h("p", {}, say("What this doesn't show: that the files are safe, that they do what they say, or who wrote them. Before installing, your agent compares each file with its fingerprint.", "អ្វីដែលនេះមិនបង្ហាញ៖ ថាឯកសារមានសុវត្ថិភាព ថាវាធ្វើអ្វីដែលវានិយាយ ឬអ្នកណាបានសរសេរវា។ មុនពេលដំឡើង ភ្នាក់ងាររបស់អ្នកប្រៀបធៀបឯកសារនីមួយៗជាមួយស្នាមម្រាមដៃរបស់វា។"))),
            h("p", {}, link("/b-studio", say("How search is ordered", "របៀបរៀបលំដាប់ការស្វែងរក"))), tickNote());
    }
    /** `path` is the whole address: `/b-studio` (the day search uses now), `/b-studio/<day>`, or one version. `still` is false once the reader
     *  has moved on. */
    async function page(path: string, still: () => boolean) {
        if (!still()) return; // the reader moved on while this chunk loaded
        const one = versionAt(path), asked = path === "/b-studio" ? null : path.slice("/b-studio/".length);
        if (one) return versionPage(one.name, one.version, still);
        view.replaceChildren(title(), card(h("p", { role: "status" }, checking())));
        if (asked && !isDay(asked)) return view.replaceChildren(title(), card(h("p", {}, say("This page can't open that address", "ទំព័រនេះមិនអាចបើកអាសយដ្ឋាននោះបានទេ"))), link("/b-studio", say("Today's order", "លំដាប់ថ្ងៃនេះ")));
        let day = asked;
        if (!day) {
            const b = await get(`${SITE}/data/today.json`).catch(() => null);
            try { day = JSON.parse(new TextDecoder().decode(b!)).day; } catch { /* below */ }
            if (!day || !isDay(day)) day = new Date().toISOString().slice(0, 10);
        }
        const c = await checkDay(day, { get, header: headerOf, now: Date.now() });
        if (!still()) return;
        const [ok, words] = said(c), next = dayBeside(day, 1), last = dayBeside(new Date().toISOString().slice(0, 10), 1);
        view.replaceChildren(title(), card(leg(ok, `${date(day)} (UTC)`, words)), card(...legs(c)),
            h("div", { class: "card ex-limit" }, h("p", {}, say("What this doesn't show: that everyone who should be on the list is on it. Anyone can read the list and see who is.", "អ្វីដែលនេះមិនបង្ហាញ៖ ថាអ្នកដែលគួរនៅក្នុងបញ្ជីសុទ្ធតែមាននៅក្នុងនោះ។ អ្នកណាក៏អាចអានបញ្ជី ហើយឃើញថានរណានៅក្នុងនោះ។"))),
            h("p", {}, link(`/b-studio/${dayBeside(day, -1)}`, say("The day before", "ថ្ងៃមុន")), ...(next <= last ? [" · ", link(`/b-studio/${next}`, say("The day after", "ថ្ងៃបន្ទាប់"))] : [])), tickNote());
    }
    return { page };
}

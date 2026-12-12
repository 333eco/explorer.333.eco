/* The B-Studio tab's page (roadmap A801): one day's order, checked by ./studio. Its own chunk, studio-tab.js, imported by app.js only when
   /b-studio opens (scripts/build.mjs), as the Legal and B-Agreement tabs are. ⛔ Never import app.ts here: the page's helpers are handed in,
   and ./proofs is the page's own copy. ⛔ No name and no count on this page; the list is one link away. The Khmer is our draft. */
import { h, leg, say, type Kid } from "./ui";
import { bindProofs, headerOf } from "./proofs-bound";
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
}
const get: Get = async (url) => { const r = await fetch(url, { credentials: "omit", cache: "no-cache" }); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return new Uint8Array(await r.arrayBuffer()); };

export function studioPage({ view, link, head, card, tickNote, blockLink, full, date, when, proofs }: StudioDeps) {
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
    /** `asked` is the address's day, or null for the one search uses now. `still` is false once the reader has moved on. */
    async function page(asked: string | null, still: () => boolean) {
        if (!still()) return; // the reader moved on while this chunk loaded
        view.replaceChildren(title(), card(h("p", { role: "status" }, checking())));
        if (asked && !isDay(asked)) return view.replaceChildren(title(), card(h("p", {}, say("That isn't a day.", "នោះមិនមែនជាថ្ងៃទេ។"))), link("/b-studio", say("Today's order", "លំដាប់ថ្ងៃនេះ")));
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

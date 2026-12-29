// What the World Map pages made from the game's data share (Infestations, Landmarks, Happenings,
// Province Improvements, Realm Traits): their tabs, cards and unit links, and the tabs (WmTab) and search bar Ancient
// Wonders uses too (Magic Materials, the tabs). Search shows the same cards.
// Style/worldmap.css goes with it.

// entries: {id, label (HTML), count, panel}. A tab's own address is ?type=<id>&, with what else the address asks (the
// Free Cities page's unit=); returns the function that opens a tab
function WmTabs(entries) {
    const tabs = document.getElementById("tabs");
    const page = document.getElementById("panels");
    const rest = [...new URLSearchParams(location.search)].filter(([k]) => k !== "type").map(([k, v]) => k + "=" + encodeURIComponent(v) + "&").join("");
    const open = (id, keepAddress) => {
        tabs.querySelectorAll(".wm-tab").forEach((t) => t.classList.toggle("selected", t.dataset.id === id));
        for (const e of entries) e.panel.hidden = e.id !== id;
        if (!keepAddress) history.replaceState(null, "", "?type=" + id + "&" + rest);
    };
    for (const e of entries) {
        const tab = WmTab(e.id, e.label, e.count);
        tab.onclick = () => open(e.id);
        tabs.append(tab);
        LazyImages(e.panel);
        page.append(e.panel);
    }
    const wanted = new URLSearchParams(location.search).get("type");
    open(entries.some((e) => e.id === wanted) ? wanted : entries[0].id, true);
    HandleExtraTooltips(page);
    // a link to a card (#hp-the-great-flood): the tab holding it, the card in view (ShowAnchor, lookuputils.js)
    ShowAnchor((card) => {
        const holder = entries.find((e) => e.panel.contains(card));
        if (holder) open(holder.id, true);
    });
    return open;
}

// a page's tabs in two rows (.wm-tab-row), the first the larger half, each wrapping on its own in a narrow window: Province
// Improvements' nine (2026-12-23, the maintainer: "rows of 5 and 4"; nine in one row were "a bit cumbersome to navigate"),
// the Happenings page's seven (2026-12-24)
function WmTabRows() {
    const bar = document.getElementById("tabs");
    const tabs = [...bar.querySelectorAll(".wm-tab")];
    const half = Math.ceil(tabs.length / 2);
    for (const row of [tabs.slice(0, half), tabs.slice(half)]) {
        const line = WmElement("div", "wm-tab-row");
        line.append(...row);
        bar.append(line);
    }
}

// a tab (.wm-tab, its id in data-id), for WmTabs and the pages that open their tabs themselves (Ancient Wonders, Magic
// Materials, Realm Traits): its icon, and its words and count (.wm-count) in one line of text, on one baseline, that
// line centred beside the icon. label: HTML, its icon a tag or an <img>
function WmTab(id, label, count) {
    const tab = WmElement("button", "wm-tab", label);
    tab.dataset.id = id;
    const words = [...tab.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE);
    const line = WmElement("span", "wm-tab-words", "");
    line.append(words.map((n) => n.textContent).join("").trim() + " ", WmElement("span", "wm-count", String(count)));
    words.forEach((n) => n.remove());
    tab.append(line);
    return tab;
}

// the search bar of a page WmTabs made: its tabs and their panels, in the same order; .wm-card cards
function WmTabsSearch(placeholder, heads) {
    const panels = document.getElementById("panels").children;
    WmSearchBar([...document.querySelectorAll("#tabs .wm-tab")].map((tab, i) => [tab, panels[i]]), ".wm-card", heads, placeholder);
}

// a search bar under a page's tabs, over the cards of all of them at once (the World Map pages, Ancient Wonders, Realm
// Traits). A card stays while its text holds every word typed, folded parts and its data-search words too (a wonder's
// stories, built only when opened); each tab's count follows, a group heading goes with the last of its cards, and a tab
// with nothing left says so. pairs: [tab, panel] (a tab's count is its .wm-count); cards and heads: selectors in a panel
function WmSearchBar(pairs, cards, heads, placeholder) {
    const filters = WmElement("div", "wm-filters");
    const input = WmElement("input", "wm-search");
    input.type = "search";
    input.placeholder = placeholder;
    filters.append(input);
    document.getElementById("tabs").after(filters);
    const words = (el) => (el.textContent + " " + (el.dataset.search || "")).toLowerCase();
    const panels = pairs.map(([tab, panel]) => {
        const none = WmElement("div", "wm-none", "Nothing here matches.");
        none.hidden = true;
        panel.append(none);
        const items = [...panel.querySelectorAll(cards + (heads ? ", " + heads : ""))].map((el) => ({
            el,
            head: heads ? el.matches(heads) : false,
            words: words(el)
        }));
        return { tab, none, items };
    });
    input.addEventListener("input", () => {
        const typed = input.value.toLowerCase().split(/\s+/).filter(Boolean);
        for (const p of panels) {
            let left = 0;
            let head = null;
            let headLeft = 0;
            // a class, not hidden: a card's own display (grid, flex) outranks the browser's [hidden]
            const closeHead = () => head && head.el.classList.toggle("wm-filtered", !headLeft);
            for (const it of p.items) {
                if (it.head) {
                    closeHead();
                    head = it;
                    headLeft = 0;
                    continue;
                }
                const shown = typed.every((w) => it.words.includes(w));
                it.el.classList.toggle("wm-filtered", !shown);
                if (shown) left++, headLeft++;
            }
            closeHead();
            p.tab.querySelector(".wm-count").textContent = left;
            p.none.hidden = left > 0;
        }
    });
}

// A page of cards in tabs, built once (the Spells and Heroes pages). tabs: [[id, label (HTML)]]; tabsOf: the tabs a thing is
// on, with a card on each. The search (#filterInput) and the rows of choice buttons work across all tabs, whose counts
// follow: a card stays while its text holds every word typed and every row's chosen button passes it.
//   choices: [{holder: element id, buttons: [{label (HTML), title, test (thing => bool), text (a word, not an icon)}]}]
//   sorts:   [{id, label, order (a, b => number), group (thing => {name}): the heading it goes under}], the first at first
// Returns the rows' buttons, so a page can pick one from its address
function WmBoard(tabs, items, { tabsOf, makeCard, choices = [], sorts = [] }) {
    const cards = [];
    const panels = {};
    const entries = tabs.map(([id, label]) => {
        const here = items.filter((e) => tabsOf(e).includes(id));
        const panel = WmElement("div", "sb-panel");
        panels[id] = panel;
        for (const e of here) {
            const card = makeCard(e);
            LazyImages(card);
            cards.push({ e, id, card, words: ((e.name || "") + " " + card.textContent + " " + (card.dataset.search || "")).toLowerCase(), shown: true });
        }
        return { id, label, count: here.length, panel };
    });

    const chosen = choices.map(() => null);
    let typed = [];
    let sort = sorts[0];

    function Lay() {
        for (const [id, panel] of Object.entries(panels)) {
            panel.replaceChildren();
            const here = cards.filter((c) => c.id === id && c.shown);
            if (sort) here.sort((a, b) => sort.order(a.e, b.e));
            const groups = new Map();
            for (const c of here) {
                const name = sort?.group?.(c.e)?.name || "";
                if (!groups.has(name)) groups.set(name, []);
                groups.get(name).push(c.card);
            }
            for (const [name, list] of groups) {
                if (name && groups.size > 1) panel.append(WmElement("div", "wm-group", name));
                const grid = WmElement("div", "sb-cards");
                grid.append(...list);
                panel.append(grid);
            }
            if (!here.length) panel.append(WmElement("div", "sb-none", "Nothing here matches."));
        }
    }

    function Refilter() {
        const left = {};
        for (const c of cards) {
            c.shown = typed.every((w) => c.words.includes(w)) && chosen.every((b) => !b || b.test(c.e));
            if (c.shown) left[c.id] = (left[c.id] || 0) + 1;
        }
        document.querySelectorAll("#tabs .wm-tab").forEach((t) => (t.querySelector(".wm-count").textContent = left[t.dataset.id] || 0));
        Lay();
    }

    Lay();
    WmTabs(entries);
    // one tab is no choice: the page has its search alone
    document.getElementById("tabs").hidden = entries.length < 2;

    document.getElementById("filterInput").addEventListener("input", (event) => {
        typed = event.target.value.toLowerCase().split(/\s+/).filter(Boolean);
        Refilter();
    });
    const rows = choices.map((row, i) => {
        const holder = document.getElementById(row.holder);
        return row.buttons.map((b) => {
            const button = WmElement("button", "wm-choice" + (b.text ? " wm-choice-text" : ""), b.label);
            button.title = b.title || "";
            button.onclick = () => {
                chosen[i] = chosen[i] === b ? null : b;
                holder.querySelectorAll(".wm-choice").forEach((x) => x.classList.toggle("selected", x === button && chosen[i] === b));
                Refilter();
            };
            holder.append(button);
            return button;
        });
    });
    const sortHolder = document.getElementById("sorts");
    if (sortHolder && sorts.length > 1) {
        for (const s of sorts) {
            const button = WmElement("button", "wm-sort" + (s === sort ? " selected" : ""), s.label);
            button.onclick = () => {
                sort = s;
                sortHolder.querySelectorAll(".wm-sort").forEach((b) => b.classList.toggle("selected", b === button));
                Lay();
            };
            sortHolder.append(button);
        }
    } else if (sortHolder) {
        sortHolder.remove();
    }
    return rows;
}

function WmElement(tag, className, html) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (html !== undefined) element.innerHTML = html;
    return element;
}

function WmMarkup(text) {
    return AddTagIconsForStatusEffects(text || "");
}

// a game text on a World Map page: the links in it are the game's own, so an ability's name in plain words stays a word
// ("the Last Legion", "the Fractured Tower", "the Withered Tree": Legion, Tower and Withered are abilities; 112 of the
// 152 names WmMarkup linked on these pages were such words) (the maintainer, 2026-12-25: "Yes, make that change and
// keep the name lists linked"); WmMarkup, which links them, stays for the other menus' texts
function WmGameText(text) {
    return AddTagIconsForStatusEffects(text || "", true);
}

// a dump's text on a hero item's, hero skill's, spell's or tome skill's card, and on their abilities: where the site has
// the game's own version of it (knownGameTexts: RestoreDumpLinks found its words in all.json and put back all its links),
// the game's links alone, as WmGameText: no ability's name in plain words ("Single Melee Strike." on Water Orb was a link to
// Melee Strike, the game's has none); where it hasn't, the site's links by name too (WmMarkup), as the dump drops many of
// the game's links ("Base attacks inflict Wet.") and none of them could come back. Shown: the text as the card shows it
// (the same, but for its line breaks) (the maintainer, 2026-12-26: "Yes, do all three", the House Trades' cards keeping
// only the game's links, the name lists theirs)
function WmCardText(text, shown = text) {
    return AddTagIconsForStatusEffects(shown || "", knownGameTexts.has(text));
}

// a name the site lists (an Ancient Wonders choice's "Gains Stunned"; a Free City's hero class), linked
// by the name, as no game text holds it
function WmNameLink(name) {
    return AddTagIconsForStatusEffects(name || "");
}

// a card: the title's band and icon (HTML), and its picture, the icon alone if it has none
function WmCard(name, { band, icon, note, dlc, picture, iconOnly }) {
    const card = WmElement("div", "wm-card");
    if (band) card.style.setProperty("--band", band);
    const title = WmElement("div", "wm-title", (icon || "") + "<span>" + name.toUpperCase() + "</span>");
    if (dlc) title.append(AddDLCTag(dlc));
    if (note) title.append(WmElement("span", "wm-title-note", note));
    card.append(title);
    if (picture || iconOnly) {
        const img = WmElement("img", "wm-picture" + (picture ? "" : " wm-icon-only"));
        img.src = picture || iconOnly;
        img.alt = "";
        img.onerror = () => img.remove();
        card.append(img);
    }
    return card;
}

// a unit by its name or id, linked if the site lists it
function WmUnit(nameOrId) {
    const unit = jsonUnits.find((u) => u.id === nameOrId || u.name === nameOrId);
    const link = WmElement(unit ? "a" : "span", "wm-unit");
    if (unit) {
        link.href = "/evolved/HTML/Units.html?unit=" + unit.id;
        link.target = "_blank";
        link.innerHTML = GetUnitTierAndName(unit.id);
    } else {
        link.textContent = nameOrId;
    }
    return link;
}

// units under a label, folded away past UNIT_LIST_FOLD (Builder.js) of them: what a spell summons, a structure or landmark unlocks
function WmUnitList(label, units) {
    const part = units.length > UNIT_LIST_FOLD
        ? WmElement("details", "wm-story", "<summary>" + label + " (" + units.length + ")</summary>")
        : WmElement("div", "wm-part", '<div class="wm-label">' + label + "</div>");
    part.append(WmUnits(units));
    return part;
}

function WmUnits(units, others) {
    const holder = document.createElement("div");
    if (units.length) {
        const list = WmElement("div", "wm-units");
        for (const u of units) list.append(WmUnit(u));
        holder.append(list);
    }
    if (others && others.length) holder.append(WmElement("div", "wm-units wm-others", others.map((o) => "<span>" + o + "</span>").join("")));
    return holder;
}

// things under a label, as an artifact's spells are listed (SpellList): icon and name, its card or cards on hover (made
// when first wanted), folded away past UNIT_LIST_FOLD of them unless fold: false. things: [{name, icon, card: () =>
// element or [elements], href (a link, if it has one)}]; by name, unless sorted: false keeps their order. What gives an ability (Data/abilities.js), a
// tome's skills (SbTomeCard: by tier, never folded, as they are what the card is for)
function WmThingList(label, things, { sorted = true, fold: folding = true } = {}) {
    const fold = folding && things.length > UNIT_LIST_FOLD;
    const part = WmElement(fold ? "details" : "div", "unitUnlocks", fold ? "<summary>" + label + " (" + things.length + ")</summary>" : '<div class="unitUnlocksLabel">' + label + "</div>");
    const list = WmElement("div", "unitUnlocksList");
    const plain = (s) => (s || "").replace(/<[^>]+>/g, "").trim();
    if (sorted) things = [...things].sort((a, b) => plain(a.name).localeCompare(plain(b.name)));
    for (const t of things) {
        const entry = WmElement("a", "", (t.icon ? '<img class="unitUnlocksIcon" src="' + t.icon + '" alt="" onerror="this.remove()" />' : "") + t.name);
        if (t.href) {
            entry.href = t.href;
            entry.target = "_blank";
        }
        const tip = document.createElement("span");
        entry.addEventListener(
            "mouseenter",
            () => {
                if (tip.firstChild) return;
                tip.append(...[t.card()].flat());
                LazyImages(tip);
            },
            true
        );
        addTooltipListeners(entry, tip);
        list.append(entry);
    }
    part.append(list);
    return part;
}

function WmEnchantment(e) {
    const div = WmElement("div", "wm-ench");
    if (e.icon) {
        const img = WmElement("img");
        img.src = "/evolved/Icons/CombatEnchantments/" + e.icon;
        img.alt = "";
        div.append(img);
    }
    div.append(WmElement("div", "", '<div class="wm-ench-name">' + e.name + "</div>" + WmGameText(e.description)));
    return div;
}

// the cards of the Infestations, Landmarks and Happenings pages, which Search shows too
const WM_TIER_BAND = { Bronze: "rgb(150, 90, 40)", Silver: "rgb(120, 130, 145)", Gold: "rgb(165, 130, 40)" };
const WM_REWARD_ICON = { Production: "structureprod", Knowledge: "knowledge", Gold: "gold", Food: "food", Mana: "mana" };
// the Happenings page's tabs, in its order (HTML/CosmicHappenings.html, the Oceanic ones' too since 2026-12-24, the
// maintainer: one Happenings page; in the game only the Minor and Major Cosmic ones are Cosmic Happenings): id (its
// ?type=, Happenings.json's tab, worldmap.py's happening_tab), label, icon, the cards' band, which happenings it holds
const WM_HAPPENING_TABS = [
    ["Minor", "Cosmic Minor", "category_icon_cosmic_constellation_icon.png", "rgb(50, 110, 150)", (e) => e.group === "Minor"],
    ["Major", "Cosmic Major", "category_icon_cosmic_major_icon.png", "rgb(150, 90, 40)", (e) => e.group === "Major"],
    // the game's icon for the Oceanic ones is one, its Major ones' too
    ["OceanicMinor", "Oceanic Minor", "category_icon_oceanic_minor_happening_icon.png", "rgb(30, 120, 140)", (e) => e.group === "Oceanic" && e.category === "Minor"],
    ["OceanicMajor", "Oceanic Major", "category_icon_oceanic_minor_happening_icon.png", "rgb(20, 70, 120)", (e) => e.group === "Oceanic" && e.category === "Major"],
    ["Intrigue", "Intrigue", "icon_honor_and_intrigue.png", "rgb(120, 45, 70)", (e) => e.group === "Intrigue"],
    // those a realm trait starts, under their trait (the maintainer, 2026-12-24); the Realm Traits page's icon and colour
    ["RealmTrait", "Realm Traits", "/evolved/Icons/Interface/DropdownIcons/RealmTraits_Continents.png", "rgb(110, 140, 60)", (e) => e.group === "RealmTrait"],
    ["Special", "Special", "icon_blood_moon.png", "rgb(100, 40, 140)", (e) => e.group === "Special"]
];
const WM_HAPPENING_ICONS = "/evolved/Icons/CosmicHappenings/";
// the tab a happening is on
function WmHappeningTab(e) {
    return WM_HAPPENING_TABS.find((t) => t[4](e));
}

function WmInfestation(e) {
    const tag = "infestation" + e.tier.toLowerCase();
    const card = WmCard(e.name, {
        band: WM_TIER_BAND[e.tier],
        icon: "<" + tag + "></" + tag + ">",
        note: e.water ? "On water" : "",
        dlc: e.dlc,
        picture: e.picture ? "/evolved/Icons/StructurePics/" + e.picture + ".png" : ""
    });
    card.id = AnchorId("if", e.name);
    const about = WmElement("div", "wm-about");
    if (e.lore) about.append(WmElement("div", "wm-lore", WmGameText(e.lore)));
    about.append(WmElement("div", "", WmGameText(e.description)));

    const reward = e.reward.resource
        ? "<span><b>Reward:</b> Tier " + e.reward.tier + ", <" + WM_REWARD_ICON[e.reward.resource] + "></" + WM_REWARD_ICON[e.reward.resource] + "> " + e.reward.resource + " and an Item</span>"
        : "";
    about.append(
        WmElement(
            "div",
            "wm-facts",
            "<span><b>Starts with</b> " + e.size.start + " Provinces</span>" +
                "<span><b>Grows to</b> " + e.size.max + " Provinces</span>" +
                "<span><b>Growth:</b> every " + e.size.growth + " <turn></turn> Turns</span>" +
                reward
        )
    );

    // a pool per variant (a Mistwalker Camp's season) and per copy a quest or happening places (a Lost Soul's, "The
    // Blighted Village"), under its name, a line above each after the first; a happening's links to its card
    // (Fiendish Takeover's, on the Intrigue tab). A pool whose den looks its own (a season's) has its picture beside it
    const units = WmElement("div", "wm-part", '<div class="wm-label">Defenders</div>');
    e.pools.forEach((p, i) => {
        const label = WM_HAPPENING_TABS.some((t) => t[0] === p.happening)
            ? '<a href="/evolved/HTML/CosmicHappenings.html?type=' + p.happening + "&#" + AnchorId("hp", p.label) + '" target="_blank">' + p.label + "</a>"
            : p.label;
        const next = i ? " wm-pool-next" : "";
        if (p.picture) {
            const pool = WmElement("div", "wm-pool" + next);
            const img = WmElement("img", "wm-pool-picture");
            img.src = "/evolved/Icons/StructurePics/" + p.picture + ".png";
            img.alt = "";
            img.onerror = () => img.remove();
            const side = WmElement("div", "wm-pool-units");
            if (label) side.append(WmElement("div", "wm-season", label));
            side.append(WmUnits(p.units, p.others));
            pool.append(img, side);
            units.append(pool);
            return;
        }
        if (label || i) units.append(WmElement("div", "wm-season" + next, label));
        units.append(WmUnits(p.units, p.others));
    });
    about.append(units);
    card.append(about);
    return card;
}

function WmLandmark(e) {
    const card = WmCard(e.name, {
        icon: "<landmark></landmark>",
        dlc: e.dlc,
        picture: e.picture ? "/evolved/Icons/StructurePics/" + e.picture + ".png" : "",
        iconOnly: e.icon ? "/evolved/Icons/WorldStructures/" + e.icon : ""
    });
    card.id = AnchorId("lm", e.name);
    const about = WmElement("div", "wm-about");
    if (e.lore) about.append(WmElement("div", "wm-lore", WmGameText(e.lore)));
    const columns = WmElement("div", "wm-columns");
    columns.append(WmElement("div", "", WmGameText(e.adjacent)));
    if (e.city) columns.append(WmElement("div", "", WmGameText(e.city)));
    about.append(columns);
    if (e.enchantments.length) {
        const part = WmElement("div", "wm-part", '<div class="wm-label">Combat Enchantment</div>');
        for (const x of e.enchantments) part.append(WmEnchantment(x));
        about.append(part);
    }
    if (e.units.length) {
        about.append(WmUnitList("Units it unlocks", e.units));
    }
    card.append(about);
    return card;
}

function WmHappening(e) {
    const card = WmCard(WmGameText(e.name).replace(/<[^>]+>/g, "").trim(), {
        band: WmHappeningTab(e)?.[3],
        icon: '<img src="' + WM_HAPPENING_ICONS + e.icon + '" alt="" />',
        // the Minor ones' kind and the Realm Traits' trait are their tab's headings
        note: e.group === "Oceanic" ? (e.category === "Major" ? "Major" : "") : e.group === "Minor" || e.group === "RealmTrait" ? "" : e.category,
        dlc: e.dlc,
        picture: e.image ? WM_HAPPENING_ICONS + e.image : "",
        iconOnly: e.icon ? WM_HAPPENING_ICONS + e.icon : ""
    });
    card.id = AnchorId("hp", e.name);
    const about = WmElement("div", "wm-about");
    // the header repeats the effects on the cosmic ones; on the others it sets the scene
    if (!e.category || e.group === "Intrigue" || e.group === "RealmTrait") about.append(WmElement("div", "wm-lore", WmGameText(e.sub)));
    about.append(WmElement("div", "", WmGameText(e.description)));
    const facts = [];
    if (e.warning) facts.push("<span><b>Foreshadowed</b> " + e.warning + " <turn></turn> Turns ahead</span>");
    if (e.duration) facts.push("<span><b>Lasts</b> " + e.duration + " <turn></turn> Turns</span>");
    if (facts.length) about.append(WmElement("div", "wm-facts", facts.join("")));
    if (e.story) {
        const story = WmElement("details", "wm-story", "<summary>The event</summary>" + e.story.text.map((t) => "<p>" + WmGameText(t) + "</p>").join(""));
        for (const o of e.story.options) story.append(WmElement("div", "wm-story-option", WmGameText(o)));
        about.append(story);
    }
    // an Oceanic one: the units its choices unlock, then its events, each a fold with its choices
    if (e.units?.length) about.append(WmUnitList("Unlocks", e.units));
    for (const ev of e.events || []) {
        const story = WmElement("details", "wm-story", "<summary>" + ev.label + "</summary>" + ev.text.map((t) => "<p>" + WmGameText(t) + "</p>").join(""));
        for (const o of ev.options) story.append(WmChoice(o));
        about.append(story);
    }
    card.append(about);
    return card;
}

// an event's choice: its text, then what it costs and gives (in the Ancient Wonders' words) and the units it unlocks
function WmChoice(o) {
    const row = WmElement("div", "wm-story-option", WmGameText(o.text));
    const resource = (r) => WmGameText(AncientWondersPage.Resource(r));
    const once = (pairs) => [...new Map(pairs.map((p) => [p.join(" "), p])).values()];    // a reward for each case: once
    const notes = [
        ...once(o.costs).map(([r, level]) => '<span class="wm-cost">Costs ' + level + " " + resource(r) + "</span>"),
        ...once(o.rewards).map(([r, level]) => '<span class="wm-reward">' + level + " " + resource(r) + "</span>")
    ];
    if (notes.length) row.append(WmElement("div", "wm-notes", notes.join("")));
    if (o.units.length) {
        const units = WmElement("div", "wm-notes", '<span class="wm-reward">Unlocks</span>');
        units.append(WmUnits(o.units));
        row.append(units);
    }
    // the spells it unlocks (Rays of Winter's Call Arctic Blizzards), their cards on hover: the page loads spellbook.js
    const spells = (o.spells || []).map(WmSpell).filter(Boolean);
    if (spells.length) {
        const part = WmElement("div", "wm-notes", '<span class="wm-reward">Unlocks</span>');
        part.append(WmThingList("", spells, { sorted: false, fold: false }).querySelector(".unitUnlocksList"));
        row.append(part);
    }
    return row;
}

// ------------------------------------------------------------------------------------------------------------- Realm Traits

// Data/GEN/RealmTraits.json, from aow4_diff_tools/realmtraits.py (the game with the mod): the Realm Traits page and Search.
// Each category's colour, for its panel's band and its cards' edge
const WM_REALM_COLORS = ["rgb(110, 140, 60)", "rgb(50, 120, 160)", "rgb(150, 100, 50)", "rgb(140, 50, 90)", "rgb(90, 90, 150)"];

function WmRealmSlug(name) {
    return "rt-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

// a realm trait, drawn as the game's tooltip, a trait's icon from Icons/RealmTraits when the game has one named after it.
// On its page a mutually exclusive trait is a link to its card there; elsewhere (Search: category, the trait's category
// under its name) a link to it on the page
function WmRealmTrait(t, exclusiveLabel, { category } = {}) {
    const card = WmElement("div", "rt-card");
    card.id = WmRealmSlug(t.name);
    card.style.setProperty("--cat", WM_REALM_COLORS[t.category] || "rgb(100, 100, 100)");
    const head = WmElement(
        "div",
        "rt-title",
        (t.icon ? '<img class="rt-icon" src="/evolved/Icons/RealmTraits/' + t.icon + '.png" alt="" />' : "") +
            '<div class="rt-names"><div class="rt-name">' + t.name + "</div>" +
            (category ? '<div class="rt-complexity">' + category.name + "</div>" : "") +
            (t.complexity ? '<div class="rt-complexity">' + t.complexity + "</div>" : "") + "</div>"
    );
    if (t.dlc) head.append(AddDLCTag(t.dlc));
    card.append(head);
    card.append(WmElement("div", "rt-text", WmGameText(t.description)));
    if (t.exclusive.length) {
        const href = (n) => (category ? "/evolved/HTML/RealmTraits.html" : "") + "#" + WmRealmSlug(n);
        card.append(
            WmElement(
                "div",
                "rt-exclusive",
                '<span class="rt-exclusive-label">' + exclusiveLabel + "</span> " +
                    t.exclusive.map((n) => '<a class="rt-exclusive-link" href="' + href(n) + '"' + (category ? ' target="_blank"' : "") + ">" + n + "</a>").join(", ")
            )
        );
    }
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Free Cities

// The Free Cities page: the game's free city upgrade sets (Data/GEN/FreeCities.json, aow4_diff_tools' freecities.py), a
// tab for each kind as the game separates them, the thematic sets under their tiers
const WM_FREE_CITY_KINDS = {
    thematic: ["Thematic", "<minorcity></minorcity>"],
    culture: ["Culture", '<img src="/evolved/Icons/Interface/TabIcons/culture.png" alt="" />'],
    dwelling: ["Dwellings", '<img src="/evolved/Icons/TML/rs_crystal.png" alt="" />']
};
const WM_FREE_CITY_TIERS = ["Initiate", "Initiate or Follower", "Follower", "Follower or Master", "Master"];
// the kinds of upgrade, in freecities.py's order: their names, many and one
const WM_FREE_CITY_PARTS = {
    units: ["Units", "Unit"],
    spells: ["Tactical Spells", "Tactical Spell"],
    enchantments: ["Unit Enchantments", "Unit Enchantment"],
    transformations: ["Transformations", "Transformation"],
    buildings: ["Structures", "Structure"],
    heroes: ["Hero Classes", "Hero Class"]
};

// a set's card: its name (a Pirate Dwelling's with its affinity, FreeCityName), tier and description, the Recruitment
// Points it adds to the Rally of the Lieges, what it always has (each of the game's Mandatory entries, one of its list:
// the game picks) and the upgrades it can gain (its Upgrades), by kind. id "fc-<set id>"
// the tiers of free city a set of a tier can be given to (FreeCities.json's city_tiers), as a tier heading says them:
// "City Tier II–IV"
function WmFreeCityTiers(tiers) {
    if (!tiers?.length) return "";
    const run = tiers.every((t, i) => !i || t === tiers[i - 1] + 1);
    return "City Tier " + (tiers.length > 1 && run ? romanize(tiers[0]) + "–" + romanize(tiers.at(-1)) : tiers.map(romanize).join(", "));
}

function WmFreeCity(set) {
    // a pirate dwelling's name starts with its personality's icon, which stands in the free city icon's place
    const named = FreeCityName(set).match(/^\s*(<([a-z0-9]+)><\/\2>)?\s*([\s\S]*)$/i);
    const card = WmCard(named[3], { icon: named[1] || "<minorcity></minorcity>", dlc: set.DLC });
    card.id = "fc-" + set.id;
    const about = WmElement("div", "wm-about");
    // a culture's lore, which its free cities' sets show, starts with a line break (for the faction creation screen)
    const description = PoText(set.description).replace(/^(\s*<br>(<\/br>)?)+/, "");
    if (description) about.append(WmElement("div", "", WmGameText(description)));
    if (set.rally) {
        about.append(
            WmElement(
                "div",
                "wm-facts",
                WmGameText(
                    "<span>Adds " + set.rally + " <recruitmentPoints></recruitmentPoints> [hyperlink,GLOBAL.RecruitmentPointsConcept]Recruitment Points" +
                        "[/hyperlink] to the [hyperlink,GLOBAL.RequestMilitaryAidConcept]Rally of the Lieges[/hyperlink]</span>"
                )
            )
        );
    }
    const columns = WmElement("div", "wm-columns");
    const always = WmElement("div", "wm-part", '<div class="wm-label">Always</div>');
    for (const entry of set.mandatory) for (const [key, ids] of Object.entries(entry)) always.append(WmFreeCityGroup(key, ids.split(", "), true));
    const upgrades = WmElement("div", "wm-part", '<div class="wm-label">Upgrades</div>');
    for (const entry of set.upgrades) for (const [key, ids] of Object.entries(entry)) upgrades.append(WmFreeCityGroup(key, ids.split(", ")));
    columns.append(always, upgrades);
    about.append(columns);
    if (set.trades) about.append(WmFreeCityTrades(set.trades));
    card.append(about);
    // the units it has, for a unit's link to the sets that rally it (FreeCities.html?unit=)
    card.dataset.units = [...set.mandatory, ...set.upgrades].flatMap((e) => (e.units ? e.units.split(", ") : [])).join(" ");
    return card;
}

// a dwelling's House Trades (FreeCities.json's trades, aow4_diff_tools' freecities.py: what its house offers and what its
// set adds, a Pirate Dwelling personality's), under the bond each takes, in the bonds' order (the Umbral Dwelling's take
// none). Each offer with its card on hover and a link to it, then its cost, and "once" for what can be bought once. The
// page loads spellbook.js, heroes.js and empire.js for the cards
function WmFreeCityTrades(trades) {
    const part = WmElement("div", "wm-part", '<div class="wm-label">House Trades</div>');
    for (const group of trades) {
        const holder = WmElement("div", "wm-fc-group");
        if (group.bond) holder.append(WmElement("div", "wm-fc-kind wm-fc-bond", WmGameText(group.bond)));
        const list = WmElement("div", "unitUnlocksList wm-fc-trades");
        for (const offer of group.offers) {
            const thing = offer.unit ? null : WmTradeThing(offer);
            const shown = offer.unit ? WmUnit(offer.unit) : thing && WmThingList("", [thing], { sorted: false, fold: false }).querySelector("a");
            if (!shown) continue;
            if (offer.item) WmTrimIcon(shown.querySelector("img"));
            if (offer.random) shown.querySelector("img")?.classList.add("wm-fc-affinity");
            const row = WmElement("span", "wm-fc-trade");
            row.append(shown, WmElement("span", "wm-fc-cost", SbAmounts(offer.cost) + (offer.once ? " · once" : "")));
            list.append(row);
        }
        holder.append(list);
        part.append(holder);
    }
    return part;
}

// a picture drawn small in its square, a hero item's (Water Orb's art fills 64% of it, Crystalrunner Mount's 53%), cut to
// its art when it has loaded, so that its art fills the picture's place as the portraits beside it fill theirs (the
// maintainer: "the Water Orb is too small"). Its art's middle stays in the middle
function WmTrimIcon(img) {
    if (!img) return;
    const trim = () => {
        if (img.dataset.trimmed || !img.naturalWidth) return;
        img.dataset.trimmed = "1";
        const [w, h] = [img.naturalWidth, img.naturalHeight];
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [w, h];
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(img, 0, 0);
        const alpha = context.getImageData(0, 0, w, h).data;
        let [left, top, right, bottom] = [w, h, -1, -1];
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (alpha[(y * w + x) * 4 + 3] <= 40) continue;
                left = Math.min(left, x);
                right = Math.max(right, x);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
            }
        }
        if (right < 0) return;
        const side = Math.max(right - left, bottom - top) + 1;
        const out = document.createElement("canvas");
        out.width = out.height = 72; // three times its 24px, sharp on a high-density screen
        out.getContext("2d").drawImage(img, (left + right + 1 - side) / 2, (top + bottom + 1 - side) / 2, side, side, 0, 0, 72, 72);
        img.src = out.toDataURL();
    };
    if (img.complete) trim();
    else img.addEventListener("load", trim, { once: true });
}

// what a House Trade gives, as a thing in a list (WmThingList): a tome's skill with its card or cards (SbTomeSkills) and
// its tome's page, a spell (a Pirate Dwelling's captain), a hero item, an artifact, or a random skill
const wmTradeIcons = new Map();
function WmTradeThing(offer) {
    if (offer.tome) {
        const tome = jsonTomes.find((t) => t.id === offer.tome);
        const skill = () => tome && SbTomeSkills(tome).find((s) => s.name === offer.skill);
        // its icon, its first card's: the tome's cards made once for it, made anew for its card on hover
        const key = offer.tome + "/" + offer.skill;
        if (!wmTradeIcons.has(key)) wmTradeIcons.set(key, skill()?.cards[0].querySelector(".sb-head > img")?.getAttribute("src"));
        if (!tome) return null;
        // without the icon of its kind ("<conduit></conduit> Altar of Marching Gloom"), as a free city's structure: it has its own
        const name = offer.skill.replace(/<[^>]+>/g, "").trim();
        return { name, icon: wmTradeIcons.get(key), card: () => skill()?.cards || [], href: SbTomePage(tome) };
    }
    if (offer.spell) return WmSpell(offer.spell);
    if (offer.item) {
        const item = jsonHeroItemsLocalized.find((i) => i.id === offer.item);
        if (!item) return null;
        return { name: item.name + " " + (item.tier_numerals || ""), icon: "/evolved/Icons/UnitIcons/" + item.icon + ".png", card: () => HbItemCard(item), href: HbItemPage(item) };
    }
    if (offer.artifact) {
        const artifact = EmArtifacts().find((a) => a.id === offer.artifact);
        if (!artifact) return null;
        return { name: artifact.name, icon: "/evolved/Icons/RelicIcons/" + artifact.icon + ".png", card: () => EmArtifactCard(artifact), href: "/evolved/HTML/Artifacts.html#ar-" + artifact.id };
    }
    if (offer.random) return WmTradeRandom(offer.random);
    return null;
}

// a random skill: the skills it can be on hover, by tome, each tome with its tier. Its icon is its affinity's (the
// pictures icons.css gives the affinity tags: Icons/Text/materium.png)
function WmTradeRandom(random) {
    const name = "Random " + (random.affinity ? random.affinity + " " : "") + "Skill";
    const tag = SB_AFFINITIES[random.affinity];
    const icon = tag ? "/evolved/Icons/Text/" + random.affinity.toLowerCase() + ".png" : "";
    const card = () => {
        const tomes = new Map();
        for (const [id, skill] of random.skills) tomes.set(id, [...(tomes.get(id) || []), skill]);
        const made = SbCard({ name, description: "One of these at random:" }, (tag ? "<" + tag + "></" + tag + "> " : "") + "House Trade", icon);
        const part = WmElement("div", "wm-part");
        for (const [id, skills] of tomes) {
            const tome = jsonTomes.find((t) => t.id === id);
            const head = tome ? '<img class="unitUnlocksIcon" src="/evolved/Icons/TomeIcons/' + tome.icon + '.png" alt="" /> ' + tome.name + (tome.tier ? " (Tier " + romanize(tome.tier) + ")" : "") : id;
            part.append(WmElement("div", "wm-fc-random", '<span class="wm-fc-kind">' + head + ":</span> " + skills.join(", ")));
        }
        made.append(part);
        return made;
    };
    return { name, icon, card };
}

// a set's upgrades of one kind under their name: one of them, an entry of what it always has, or all it can gain.
// Units are their links; a spell's, enchantment's or transformation's card on hover is the spell book's (SbSpellCard), else
// the dump's (Raise Zombies, which no player gets); a structure's the Spells pages' (SbStructureCard); a hero class its name
function WmFreeCityGroup(key, ids, oneOf) {
    const [many, one] = WM_FREE_CITY_PARTS[key];
    const group = WmElement("div", "wm-fc-group", '<div class="wm-fc-kind">' + (!oneOf ? many : ids.length > 1 ? one + ", one of" : one) + "</div>");
    if (key === "units") {
        group.append(WmUnits(ids));
    } else if (key === "heroes") {
        group.append(WmElement("div", "", ids.map((id) => WmNameLink(PoText(id))).join(", ")));
    } else {
        const things = ids.map((id) => (key === "buildings" ? WmFreeCityStructure(id) : WmSpell(id))).filter(Boolean);
        group.append(WmThingList("", things, { sorted: false, fold: false }).querySelector(".unitUnlocksList"));
    }
    return group;
}

// a spell in a list (WmThingList): the spell book's card on hover and its page, else the dump's card (Raise Zombies, which
// no player gets). A free city's House Trade, a happening's choice
function WmSpell(id) {
    const spell = jsonSpellBook.spells.find((s) => s.id === id);
    if (spell) return { name: spell.name, icon: "/evolved/Icons/" + spell.icon, card: () => SbSpellCard(spell), href: "/evolved/HTML/Spells.html?spell=" + id };
    const dump = findBy(jsonSpellsLocalized, "resid", findBy(jsonSpells, "id", id)?.resid);
    if (!dump) return null;
    const icon = "/evolved/Icons/SpellIcons/" + dump.icon + ".png";
    return { name: dump.name, icon, card: () => SbCard(dump, dump.spellType, icon) };
}

function WmFreeCityStructure(id) {
    const structure = jsonStructureUpgrades.find((s) => s.id === id && (s.description || s.prediction_description));
    const loc = structure && findBy(jsonStructureUpgradesLocalized, "resid", structure.resid);
    if (!loc) return null;
    // without the icon of its kind ("<conduit></conduit> Channeling Tower"): it has its own
    return { name: loc.name.replace(/<br>/g, " ").replace(/<[^>]+>/g, "").trim(), icon: "/evolved/Icons/UpgradeIcons/" + loc.icon + ".png", card: () => SbStructureCard({ upgrade_slug: id }) };
}

// What the Empire pages share (Pantheon Tree, Destiny Traits, Faction Traits, Artifacts), and Search's cards for them: the
// Spells and Heroes pages' cards and board (SbCard, HbCard, WmBoard). The things are the dump's where it has them (Traits.json:
// form, society and destiny traits), else aow4_diff_tools' files: Relics.json (artifacts.py), FactionCreation.json (ruler types,
// cultures, forms, prophecies: factions.py), TraitExtras.json (what can't go together: factions.py), DestinyTraits.json (a
// destiny trait's event: destinytraits.py) and PantheonTree.json (pantheon.py). Style/empire.css, Data/heroes.js, Data/worldmap.js and Data/spellbook.js go with it.

const EM_AFFINITIES = [
    ["Astral", "arcana", "empirearcana"],
    ["Nature", "nature", "empirenature"],
    ["Shadow", "shadow", "empireshadow"],
    ["Order", "order", "empireorder"],
    ["Chaos", "chaos", "empirechaos"],
    ["Materium", "matter", "empirematter"]
];

function EmText(key) {
    return key ? findBy(jsonAllFromPOLocalized, "id", key) : undefined;
}

function EmIcon(tag) {
    return "<" + tag + "></" + tag + ">";
}

// ------------------------------------------------------------------------------------------------------------- Artifacts

// the Artifacts page's tabs: a DLC's each, those with artifacts (a tab's id is ArtifactTab's, Builder.js), named by the
// DLC but for the Secrets of the Archmages', whose artifacts the game calls secret scrolls
const EM_ARTIFACT_LABELS = { GIANTKINGS: "Giant Kings", RISEFROMRUIN: "Rise from Ruin", SECRETSOFTHEARCHMAGES: "Secret Spells", SILVERSEAS: "Silver Seas" };

// the game's artifacts (Relics.json, aow4_diff_tools' artifacts.py)
function EmArtifacts() {
    return jsonRelics.map((r) => ({
        ...r,
        dlc: r.DLC,
        tab: ArtifactTab(r),
        spells: (r.spell || []).map((s) => s.id),
        units: (r.unit_unlock || []).map((u) => u.id)
    }));
}

// where an artifact comes from, a line of its card's foot: what gives it, and past the dot the realm trait whose region it
// is, the Free Captain who asks for the quest, the Ancient Wonder's story that ends with it
function EmArtifactSource(s) {
    const link = (page, text) => '<a href="/evolved/HTML/' + page + '" target="_blank">' + text + "</a>";
    if (s.kind === "Fated Region") return s.kind + ": " + s.name + " · " + link("RealmTraits.html#" + WmRealmSlug(s.realm_trait), s.realm_trait);
    if (s.kind === "House Trade") return link("FreeCities.html#fc-" + s.dwelling, s.kind + ": " + s.name);
    if (s.kind === "Quest") {
        const captain = jsonFreeCities.find((c) => c.id === s.dwelling);
        return s.kind + (s.name ? ": " + s.name : "") + (captain ? " · " + link("FreeCities.html#fc-" + captain.id, HbPlain(FreeCityName(captain))) : "");
    }
    return SbSource(s) + (s.story ? " · " + s.story : "");
}

function EmArtifactCard(a) {
    const card = HbCard(a.name, "<artifact></artifact> Artifact", "/evolved/Icons/RelicIcons/" + a.icon + ".png", {
        dlc: a.dlc,
        description: a.description,
        markup: WmGameText
    });
    card.classList.add("em-card");
    // what a link to it names (a spell's source, a unit's origin): WmTabs opens its tab and scrolls to it
    card.id = "ar-" + a.id;
    // what it alone gives its owner's units, a menhir's blessing, spelled out
    for (const p of a.properties || []) card.append(EmPassive(p.name, p.text, null, WmGameText));
    if (a.spells.length) card.append(SpellList(a.spells, a.spells.length === 1 ? "Unlocks Spell" : "Unlocks Spells"));
    if (a.units.length) card.append(WmUnitList("Unlocks", a.units));
    if (a.lore) card.append(WmElement("div", "wm-lore em-lore", WmGameText(a.lore)));
    // the bond a quest or a trade takes, and the trade's cost
    const facts = a.sources.flatMap((s) => [
        ...(s.bond ? ["<b>Requires</b> " + s.bond] : []),
        ...(s.cost ? ["<b>Cost</b> " + SbAmounts(s.cost)] : [])
    ]);
    card.append(HbFoot(a.sources.map((s) => '<div class="sb-source"><span>' + EmArtifactSource(s) + "</span></div>").join(""), facts, WmGameText));
    return card;
}

// a named effect in a card, as a hero skill's passive (heroes.css); markup: WmGameText for a text of the game's own
function EmPassive(name, text, icon, markup = WmMarkup) {
    const block = WmElement("div", "hb-passive");
    block.append(WmElement("div", "hb-passive-name", (icon ? '<img src="' + icon + '" alt="" onerror="this.remove()" />' : "") + name));
    block.append(WmElement("div", "", markup(text)));
    return block;
}

function EmArtifactsPage() {
    const artifacts = EmArtifacts();
    const dlcs = [...new Set(artifacts.map((a) => a.dlc))];
    WmBoard(
        dlcs.map((dlc) => [ArtifactTab({ DLC: dlc }), '<img class="em-tab-logo" src="' + dlcMap[dlc]?.src + '" alt="" /> ' + (EM_ARTIFACT_LABELS[dlc] || dlc)]),
        artifacts,
        { tabsOf: (a) => [a.tab], makeCard: EmArtifactCard, sorts: [{ id: "name", label: "Name", order: (a, b) => a.name.localeCompare(b.name) }] }
    );
}

// ------------------------------------------------------------------------------------------------------------- Traits

// the dump's form, society and destiny traits that are in use; the Visions are the Prophecy tab's (EmProphecies)
function EmTraits() {
    return jsonFactionCreation2Localized
        .filter((t) => t.enabled && t.id && !t.id.startsWith("vision_of_"))
        .map((t) => {
            const affinities = [];
            let alignment = 0;
            for (const a of t.affinities || []) {
                const amount = parseInt(a.name, 10);
                const affinity = EM_AFFINITIES.find(([, tag]) => a.name.includes("<" + tag + ">"));
                if (affinity) affinities.push({ name: affinity[0], tag: affinity[1], amount });
                else if (/Alignment/.test(a.name)) alignment = amount;
            }
            return {
                id: t.id,
                name: t.name,
                plain: HbPlain(t.name),
                kind: t.type,
                group: t.group_name || "",
                order: t.display_order,
                points: t.point_cost,
                dlc: (t.DLC || "").trim(),
                icon: "/evolved/Icons/TraitIcons/" + t.icon + ".png",
                lore: t.lore_description,
                effects: (t.effect_descriptions || []).map((e) => e.name),
                bonuses: t.starting_bonuses || [],
                incompatible: IncompatibleNames((t.incompatible_society_traits || []).map((i) => i.name), t.name),
                affinities,
                alignment,
                // the society traits the faction creator doesn't show at first are the Pantheon's (PantheonTree.json has them all)
                pantheon: t.type === "society" && !t.front_end,
                units: jsonStructurePredictions?.traits?.[t.id] || []
            };
        });
}

// a starting bonus: an empire skill or a city structure the trait gives, or its own words
function EmBonus(b) {
    if (b.empire_progression_slug) {
        const skill = findBy(jsonEmpireLocalized, "id", b.empire_progression_slug);
        return "Start with the Empire Skill " + (skill ? "<hyperlink>" + HbPlain(skill.name) + "</hyperlink>" : b.empire_progression_slug);
    }
    if (b.structure_upgrade_slug) {
        const structure = findBy(jsonStructureUpgradesLocalized, "id", b.structure_upgrade_slug);
        return (
            'Start with the <a href="/evolved/HTML/Spells.html?structure=' + b.structure_upgrade_slug + '" target="_blank">' +
            (structure ? HbPlain(structure.name) : b.structure_upgrade_slug) + "</a> structure"
        );
    }
    return b.description || "";
}

function EmBullets(lines) {
    return "<bulletlist>" + lines.map((l) => "<bullet>" + l + "</bullet>").join("") + "</bulletlist>";
}

function EmTraitType(t) {
    if (t.kind === "form") return "<unit></unit> Form Trait · " + t.group;
    if (t.kind === "destiny") return "<questpoints></questpoints> Destiny Trait";
    const affinities = t.affinities.map((a) => EmIcon(a.tag)).join("");
    return (affinities || "<empiregeneral></empiregeneral>") + " Society Trait" + (t.pantheon ? " · <pantheon></pantheon> Pantheon" : "");
}

function EmTraitCard(t) {
    const card = HbCard(t.name, EmTraitType(t), t.icon, { dlc: t.dlc, description: t.lore });
    card.classList.add("em-card");
    if (t.effects.length) card.append(HbPart("Effects", WmMarkup(EmBullets(t.effects))));
    if (t.kind === "destiny") EmDestinyEvent(t, card);
    const bonuses = t.bonuses.map(EmBonus).filter(Boolean);
    if (bonuses.length) card.append(HbPart("Starting Bonus", WmMarkup(EmBullets(bonuses))));
    if (t.incompatible.length) card.append(HbPart("Incompatible With", WmGameText(t.incompatible.join(", ")), "em-incompatible"));
    if (t.units.length) card.append(WmUnitList("Unlocks", t.units));
    const facts = [];
    if (t.kind === "form") facts.push(t.points + (t.points === 1 ? " Point" : " Points"));
    if (t.alignment) facts.push((t.alignment > 0 ? "+" : "") + t.alignment + " Alignment");
    for (const a of t.affinities) facts.push("+" + a.amount + " " + EmIcon(a.tag) + " " + a.name);
    if (facts.length) card.append(HbFoot("", facts));
    return card;
}

// how a destiny trait comes, by Data/GEN/DestinyTraits.json (aow4_diff_tools' destinytraits.py): the race council's event,
// what must hold for it, the other events that give it, and the event itself under a fold, with what its choices give and
// cost, as the Happenings'
function EmDestinyEvent(t, card) {
    const e = jsonDestinyTraits.traits[t.id];
    if (!e) return;
    const part = HbPart("Gained by", "<quest></quest> Event: " + e.title);
    const when = "After the first " + jsonDestinyTraits.first_turns + " turns, when all of these hold:";
    part.append(WmElement("div", "em-needs", when + WmGameText(EmBullets(e.needs))));
    for (const other of e.also) {
        const dlc = dlcMap[other.dlc]?.text.replace(/^Part of the | DLC$/g, "");
        const where = (other.story_realm ? ", in a story realm" : "") + (dlc ? " of " + dlc : "");
        part.append(WmElement("div", "em-needs", "<quest></quest> Also by the event " + other.title + where));
    }
    card.append(part);
    const story = WmElement("details", "wm-story", "<summary>The event and its choices</summary>" + e.text.map((p) => "<p>" + WmGameText(p) + "</p>").join(""));
    for (const o of e.options) {
        const row = WmElement("div", "wm-story-option", WmGameText(o.text));
        const notes = o.notes.map((n) => '<span class="' + (n.good ? "wm-reward" : "wm-cost") + '">' + WmGameText(n.text) + "</span>");
        row.append(WmElement("div", "wm-notes", notes.join("")));
        story.append(row);
    }
    card.append(story);
}

function EmDestinyPage() {
    const traits = EmTraits()
        .filter((t) => t.kind === "destiny")
        .map((t) => ({ ...t, tab: "Destiny" }));
    WmBoard([["All", "Destiny Traits"]], traits, {
        tabsOf: () => ["All"],
        makeCard: (t) => EmFactionCard(t, true),
        sorts: [{ id: "name", label: "Name", order: (a, b) => a.plain.localeCompare(b.plain) }]
    });
}

// ------------------------------------------------------------------------------------------------------------- Prophecies

// the Archon Prophecy's three Visions (society traits) by the affinity each is read as (FactionCreation.json's SubSociety
// entries), under the Vision's name: what the reading gives as it begins, its quest's objectives, the lines the game
// shows on completing it and what those name, from Prophecies.json (aow4_diff_tools' prophecies.py, from the game with
// the mod), and the units its Military Aid drafts (TraitRallyUnits). The Visions have no card of their own (2026-12-17,
// the maintainer's call): their lore and effects said nothing their readings don't, and took a place in each group
function EmProphecies() {
    const visions = ["vision_of_destiny", "vision_of_promise", "vision_of_ruin"];
    const reading = (id) => jsonProphecies?.[id] || {};
    const out = [];
    visions.forEach((id, rank) => {
        const t = findBy(jsonFactionCreation2Localized, "id", id);
        for (const v of jsonFactionCreation.filter((e) => e.type === "SubSociety" && e.requirement === t.name)) {
            const affinity = EM_AFFINITIES.findIndex(([, , empire]) => v.affinity.includes("<" + empire + ">"));
            // its name is the title of its quest's first event: Destiny of Astral, Paradise, Lost
            out.push({
                id: v.id,
                name: v.name,
                plain: v.name,
                vision: t.name,
                rank,
                place: affinity,
                kind: "reading",
                affinity: EM_AFFINITIES[affinity],
                dlc: (v.DLC || "").trim(),
                icon: "/evolved/Icons/FactionCreation/" + v.id + ".png",
                start: (reading(v.id).start || []).map(EmProphecyLine),
                objectives: (reading(v.id).objectives || []).map(EmProphecyLine),
                defenders: reading(v.id).defenders || [],
                rewards: (reading(v.id).rewards || []).map(EmProphecyLine),
                granted: (reading(v.id).granted || []).map((g) => ({ name: HbPlain(RemoveHyperLinks(PoText(g.name))), description: PoText(g.description) })),
                units: TraitRallyUnits(v)
            });
        }
    });
    return out;
}

// an objective or reward line of Prophecies.json: the text prophecies.py filled in with the event's values, else
// all.json's, an objective with its count as the game's own objectives write it ("0/1 City Raised at the Ruins")
function EmProphecyLine(line) {
    return (line.count ? "0/" + line.count + " " : "") + (line.html ?? PoText(line.text));
}

// the armies a reading's quest puts where it sends the player, one row each, "or" between them as the game spawns one
// (Promise of Nature's ruins: Prophecies.json's defenders, by the units' resid), a unit's count before it; folded away,
// as a long unit list is (WmUnitList), at the maintainer's word: three armies made the card the tab's longest
function EmDefenders(armies) {
    const part = WmElement("details", "wm-story", "<summary>Defenders</summary>");
    armies.forEach((army, i) => {
        if (i) part.append(WmElement("div", "wm-season", "or"));
        const row = WmElement("div", "wm-units");
        for (const { unit, count } of army) {
            const link = WmUnit(jsonUnits.find((u) => u.resid == unit)?.id ?? String(unit));
            if (count < 2) {
                row.append(link);
                continue;
            }
            const entry = WmElement("span", "em-army-unit", '<span class="em-count">' + count + "×</span>");
            entry.append(link);
            row.append(entry);
        }
        part.append(row);
    });
    return part;
}

function EmProphecyCard(p) {
    const [affinity, tag] = p.affinity;
    const card = HbCard(p.name, EmIcon(tag) + " " + affinity + " · " + p.vision, p.icon, { dlc: p.dlc });
    card.classList.add("em-card");
    if (p.start.length) card.append(HbPart("Starting Bonus", WmMarkup(EmBullets(p.start))));
    if (p.objectives.length) card.append(HbPart(p.objectives.length > 1 ? "Objectives" : "Objective", WmMarkup(EmBullets(p.objectives))));
    if (p.defenders.length) card.append(EmDefenders(p.defenders));
    if (p.rewards.length) card.append(HbPart("Rewards", WmMarkup(EmBullets(p.rewards))));
    // what the lines name: a Mark, Age of Magic
    for (const g of p.granted) card.append(HbPart(g.name, WmMarkup(g.description)));
    if (p.units.length) card.append(WmUnitList("Rally Units", p.units));
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Ruler types, cultures

// the affinities it gives, with their points ("<empireorder></empireorder>,<empireorder></empireorder>": 2 Order)
function EmAffinities(e) {
    return EM_AFFINITIES.map(([name, tag, empire]) => ({ name, tag, amount: (e.affinity || "").split("<" + empire + ">").length - 1 })).filter((a) => a.amount);
}

function EmFactionIcon(e) {
    return "/evolved/Icons/FactionCreation/" + e.icon + ".png";
}

// a ruler type's types and a culture's sub-cultures, in the game's order
function EmParts(e, type) {
    return jsonFactionCreation.filter((s) => s.type === type && s.requirement === e.name);
}

function EmRulerTypes() {
    return jsonFactionCreation
        .filter((e) => e.type === "Ruler Origin")
        .map((e) => ({
            id: e.id,
            name: e.name,
            plain: e.name,
            dlc: e.DLC || "",
            icon: EmFactionIcon(e),
            description: FactionText(e),
            subtypes: EmParts(e, "SubType"),
            // the classes it can't have
            incompatible: (e.incompatible || []).map((i) => i.name)
        }));
}

// anchored: on the Faction Traits page, a type has its id, which a spell's source links to ("Storm Giant King")
function EmRulerCard(r, anchored) {
    const card = HbCard(r.name, "<unitruler></unitruler> Ruler Type", r.icon, { dlc: r.dlc, description: r.description, markup: WmGameText });
    card.classList.add("em-card", "em-portrait");
    if (r.subtypes.length) {
        const part = HbPart("Types");
        for (const s of r.subtypes) {
            const block = EmPassive(EmAffinities(s).map((a) => EmIcon(a.tag) + " ").join("") + s.name, FactionText(s), "", WmGameText);
            if (anchored) block.id = AnchorId("ft", s.name);
            part.append(block);
        }
        card.append(part);
    }
    if (r.incompatible.length) card.append(HbPart("Incompatible With", WmGameText(r.incompatible.map((name) => HbClassIcon(name) + " " + name).join(", ")), "em-incompatible"));
    return card;
}

function EmCultures() {
    return jsonFactionCreation
        .filter((e) => e.type === "Culture")
        .map((e) => ({
            id: e.id,
            name: e.name,
            plain: e.name,
            dlc: e.DLC || "",
            icon: EmFactionIcon(e),
            affinities: EmAffinities(e),
            description: FactionText(e),
            // the culture's word for them, the game's (Cultures.json): "School", "Oath"
            heading: CultureHeading(e.name),
            subcultures: EmParts(e, "SubCulture"),
            incompatible: (e.incompatible || []).map((i) => i.name)
        }));
}

// anchored: on the Faction Traits page, a sub-culture has its id, which a spell's source links to ("Primal: Ash Sabertooth")
function EmCultureCard(c, anchored) {
    const type = (c.affinities.map((a) => EmIcon(a.tag)).join("") || "<empiregeneral></empiregeneral>") + " Culture";
    const card = HbCard(c.name, type, c.icon, { dlc: c.dlc, description: c.description, markup: WmGameText });
    card.classList.add("em-card");
    if (c.subcultures.length) {
        const part = HbPart(c.heading || "Subcultures");
        for (const s of c.subcultures) {
            const points = EmAffinities(s).map((a) => "+" + a.amount + " " + EmIcon(a.tag));
            const block = EmPassive(s.name + (points.length ? ' <span class="em-points">' + points.join(" ") + "</span>" : ""), FactionText(s), EmFactionIcon(s), WmGameText);
            if (s.incompatible) block.append(WmElement("div", "em-without", WmGameText("Incompatible with " + s.incompatible.map((i) => i.name).join(", "))));
            if (anchored) block.id = AnchorId("ft", c.name + ": " + s.name);
            part.append(block);
        }
        card.append(part);
    }
    if (c.incompatible.length) card.append(HbPart("Incompatible With", WmGameText(c.incompatible.join(", ")), "em-incompatible"));
    card.append(HbFoot('<a href="/evolved/HTML/' + c.name + 'Units.html" target="_blank">' + c.name + " units</a>", c.affinities.map((a) => "+" + a.amount + " " + EmIcon(a.tag) + " " + a.name)));
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Faction Traits page

// what the Faction Traits and Destiny Traits pages show, each with its tab: Search's too, and Spells.html?trait=
function EmFactionThings() {
    const tabs = { form: "Form", society: "Society", destiny: "Destiny" };
    return [
        ...EmTraits().map((t) => ({ ...t, tab: tabs[t.kind] })),
        ...EmProphecies().map((p) => ({ ...p, tab: "Prophecy" })),
        ...EmRulerTypes().map((r) => ({ ...r, tab: "Rulers" })),
        ...EmCultures().map((c) => ({ ...c, tab: "Cultures" }))
    ];
}

// anchored: on its page, the card and its clans or sub-cultures have the ids a link names (AnchorId "ft": a spell's sources)
function EmFactionCard(e, anchored) {
    const card = e.tab === "Prophecy" ? EmProphecyCard(e) : e.tab === "Rulers" ? EmRulerCard(e, anchored) : e.tab === "Cultures" ? EmCultureCard(e, anchored) : EmTraitCard(e);
    if (anchored) card.id = AnchorId("ft", e.name);
    return card;
}

// a thing's words, for Search: its names and texts
function EmFactionWords(e) {
    const texts = (list) => list.map((s) => [s.name, FactionText(s), (s.incompatible || []).map((i) => i.name)]);
    return [
        e.name, e.group, e.vision, e.pantheon && "Pantheon", e.lore, e.description, e.effects, (e.bonuses || []).map(EmBonus), e.incompatible,
        e.start, e.objectives, e.rewards, (e.granted || []).map((g) => [g.name, g.description]),
        (e.defenders || []).flat().map(({ unit }) => jsonUnits.find((u) => u.resid == unit)?.name),
        texts(e.subtypes || []), texts(e.subcultures || [])
    ];
}

function EmFactionPage() {
    const things = EmFactionThings().filter((e) => e.tab !== "Destiny");
    const makeCard = (e) => EmFactionCard(e, true);
    const byName = (a, b) => a.plain.localeCompare(b.plain);
    const groupOf = (e) => {
        if (e.tab === "Form") return { name: e.group + (jsonTraitExtras.form_groups.find((g) => g.name === e.group)?.one ? " (only one)" : "") };
        if (e.tab === "Society") return { name: e.pantheon ? "Pantheon" : e.affinities[0]?.name || "Other" };
        if (e.tab === "Prophecy") return { name: e.vision };
        return { name: "" };
    };
    const place = (e) => {
        if (e.tab === "Form") return jsonTraitExtras.form_groups.findIndex((g) => g.name === e.group) * 100 + e.order;
        if (e.tab === "Society") return e.pantheon ? 99 : EM_AFFINITIES.findIndex(([n]) => n === e.affinities[0]?.name);
        if (e.tab === "Prophecy") return e.rank * 10 + e.place;
        return 0;
    };
    // an affinity a thing has: a trait's, a prophecy reading's, a culture's or one of its sub-cultures', a ruler type's
    const hasAffinity = (e, name) =>
        [...(e.affinities || []), ...[...(e.subcultures || []), ...(e.subtypes || [])].flatMap(EmAffinities)].some((a) => a.name === name) || e.affinity?.[0] === name;
    WmBoard(
        [
            // all in the tabs' bronze: a unit's banner, the general skills' crown, the eye on the game's prophecy quests, a crown
            ["Form", '<img src="/evolved/Icons/Interface/TabIcons/army.png" alt="" /> Form Traits'],
            ["Society", '<img src="/evolved/Icons/Interface/TabIcons/society.png" alt="" /> Society Traits'],
            ["Prophecy", '<img src="/evolved/Icons/Interface/TabIcons/prophecy.png" alt="" /> Prophecies'],
            ["Rulers", '<img src="/evolved/Icons/Interface/TabIcons/presence.png" alt="" /> Ruler Types'],
            ["Cultures", '<img src="/evolved/Icons/Interface/TabIcons/culture.png" alt="" /> Cultures']
        ],
        things,
        {
            tabsOf: (e) => [e.tab],
            makeCard,
            choices: [
                {
                    holder: "affinities",
                    buttons: EM_AFFINITIES.map(([name, tag]) => ({ label: EmIcon(tag), title: name + " Affinity", test: (e) => hasAffinity(e, name) }))
                },
                {
                    holder: "kinds",
                    buttons: [
                        { label: "<pantheon></pantheon>", title: "Unlocked in the Pantheon", test: (e) => e.pantheon },
                        { label: "<goodact></goodact>", title: "Good alignment", test: (e) => e.alignment > 0 },
                        { label: "<evilact></evilact>", title: "Evil alignment", test: (e) => e.alignment < 0 }
                    ]
                }
            ],
            sorts: [
                { id: "group", label: "Group", order: (a, b) => place(a) - place(b) || byName(a, b), group: groupOf },
                {
                    id: "points",
                    label: "Points",
                    order: (a, b) => (a.points ?? 0) - (b.points ?? 0) || byName(a, b),
                    group: (e) => (e.tab === "Form" ? { name: e.points + (e.points === 1 ? " Point" : " Points") } : groupOf(e))
                },
                { id: "name", label: "Name", order: byName }
            ]
        }
    );
}

// ------------------------------------------------------------------------------------------------------------- Pantheon Tree

// the Pantheon's unlocks by kind, the game's (PantheonTree.json, aow4_diff_tools' pantheon.py: what each unlocks, by the links
// it holds; were guessed here from upstream's ids and pictures, which named the Item Forge's armor trinkets):
// [kind, the button's label, what a card calls one]
const EM_PANTHEON_KINDS = [
    ["trait", "Society Traits", "Society Trait"],
    ["origin", "Origins", "Ruler Origin"],
    ["infusion", "Infusions", "Infusion"],
    ["mount", "Mounts", "Mount"],
    ["weapon", "Weapons", "Item Forge Weapon"],
    ["armor", "Armor", "Item Forge Armor"],
    ["trinket", "Trinkets", "Item Forge Trinket"],
    ["outfit", "Outfits", "Outfit"],
    ["banner", "Banners", "Banner Icon"],
    ["realm", "Realms", "Realm"]
];
// the kinds whose card shows their picture large: what they unlock is that look
const EM_PANTHEON_PICTURES = new Set(["weapon", "armor", "trinket", "outfit", "banner"]);
// the game places a node at its Position, in units of which nodes stand 80 to 100 apart, and draws them at 0.42px a unit
// (PantheonItemTreeScreen.xaml); the site at three quarters of a pixel, as upstream's file placed them. Its art, the
// game's (Style/empire.css, --pan-unit), is drawn a little smaller, at 0.625px a unit: a node 50px wide, as before it had
// the game's art (the maintainer, 2026-12-28, of a node of 60px, at the places' own scale: "This is too large")
const EM_PANTHEON_SCALE = 0.75;
const EM_PANTHEON_ART_SCALE = 0.625;
const EM_PANTHEON_GAME_SCALE = 0.42;

function EmPantheonKindName(kind) {
    return EM_PANTHEON_KINDS.find(([k]) => k === kind)?.[2] || kind;
}

// the nodes a tree's lines join, each part apart: [[thing]]
function EmPantheonParts(things) {
    const at = new Map(things.map((p) => [p.id, p]));
    const root = new Map(things.map((p) => [p.id, p.id]));
    const find = (id) => (root.get(id) === id ? id : find(root.get(id)));
    for (const p of things) for (const id of p.next) if (at.has(id)) root.set(find(id), find(p.id));
    const parts = new Map();
    for (const p of things) {
        const r = find(p.id);
        if (!parts.has(r)) parts.set(r, []);
        parts.get(r).push(p);
    }
    return [...parts.values()];
}

// the Pantheon's pages, the game's: [{id, label, things, sections: [{title, fields: [[thing]]}]}]. A page's base game tree is
// drawn a part at a time, from the game's left to its right (where two start at one place, the smaller first: Page 2's two
// banners above its ring), which a window too narrow for them all wraps; its DLC trees after it, side by side in a part of
// their own ("DLC Outfits", as upstream had them; in the game's order, the data's: Dragon Lords, Eldritch Realms, Giant
// Kings, which the game stacks in two columns). The site's card stands for what an unlock gives where it has one: the
// society trait's, the Item Forge's infusion's, the mount's
function EmPantheonPages() {
    const traits = EmTraits();
    const infusions = HbInfusions();
    const items = HbItems();
    const has = (x, id) => (x.ids || [x.id]).includes(id);
    return jsonPantheon.pages.map((page, index) => {
        const id = "Page" + (index + 1);
        const thingsOf = (tree) =>
            tree.nodes.map((n) => ({
                ...n,
                icon: "/evolved/Icons/PantheonTree/" + n.icon,
                page: id,
                trait: n.trait && traits.find((t) => t.id === n.trait),
                infusion: n.infusion && infusions.find((u) => u.pantheon && has(u, n.infusion)),
                item: n.item && items.find((i) => has(i, n.item))
            }));
        const sections = [];
        const dlc = [];
        for (const tree of page.trees) {
            const things = thingsOf(tree);
            if (tree.dlc) {
                dlc.push(things);
                continue;
            }
            const left = (part) => Math.min(...part.map((p) => p.x));
            const top = (part) => Math.min(...part.map((p) => p.y));
            const parts = EmPantheonParts(things).sort((a, b) => left(a) - left(b) || top(a) - top(b) || a.length - b.length);
            for (const part of parts) sections.push({ title: part.every((p) => p.kind === "realm") ? "Realms" : "", fields: [part] });
        }
        if (dlc.length) sections.push({ title: dlc.flat().every((p) => p.kind === "outfit") ? "DLC Outfits" : "DLC", fields: dlc });
        return { id, label: "Page " + (index + 1), things: sections.flatMap((s) => s.fields.flat()), sections };
    });
}

// an unlock's card: the site's card of what it gives, else the game's text of it (its Pantheon tooltip), with its origin's
// loadout, the Pantheon level it needs (a realm), its picture
function EmPantheonCard(p) {
    if (p.trait) return EmTraitCard(p.trait);
    if (p.infusion) return HbInfusionCard(p.infusion);
    if (p.item) return HbItemCard(p.item);
    // an Item Forge type by its category in the forge (One Handed, Shield, Head, Wand)
    const category = p.forge_type && hbItemSources?.forge_types?.[p.forge_type]?.category;
    const type = "<pantheon></pantheon> " + (category ? "Item Forge: " + category : EmPantheonKindName(p.kind));
    const card = HbCard(p.name, type, p.icon, { dlc: p.dlc, description: p.text, markup: WmGameText });
    card.classList.add("em-card");
    if (p.origin) card.append(HbPart(p.origin.name, WmGameText(p.origin.text)));
    // the game's words: "Requires Pantheon level"
    if (p.level) card.append(WmElement("div", "em-pan-level", (EmText("INTERFACE@TEXT")?.required_pantheon_level || "Requires Pantheon level") + " " + p.level));
    if (EM_PANTHEON_PICTURES.has(p.kind)) card.append(WmElement("div", "em-pan-picture", '<img src="' + p.icon + '" alt="" />'));
    return card;
}

// a node of the tree, every kind in the same slot (the kind buttons find a kind), its card on hover
function EmPantheonNode(p, x, y) {
    const node = WmElement("div", "em-pan-node", '<img src="' + p.icon + '" alt="" />');
    node.style.left = x + "px";
    node.style.top = y + "px";
    if (p.dlc && dlcMap[p.dlc]) node.append(WmElement("span", "em-pan-dlc", '<img src="' + dlcMap[p.dlc].src + '" alt="" />'));
    const tip = document.createElement("span");
    tip.append(EmPantheonCard(p));
    node.dataset.search = (p.name + " " + EmPantheonKindName(p.kind) + " " + tip.textContent).toLowerCase();
    addTooltipListeners(node, tip);
    return node;
}

// a tree's nodes where the game places them, joined by the game's lines: a node's to those it opens (its Connections).
// A node is 80 of the game's units across (the room the hover's growth and a DLC badge take round it: PAD)
function EmPantheonField(things) {
    const PAD = 10;
    const NODE = 80 * EM_PANTHEON_ART_SCALE;
    const minX = Math.min(...things.map((p) => p.x));
    const minY = Math.min(...things.map((p) => p.y));
    const at = new Map(things.map((p) => [p.id, { x: (p.x - minX) * EM_PANTHEON_SCALE + PAD, y: (p.y - minY) * EM_PANTHEON_SCALE + PAD }]));
    const field = WmElement("div", "em-pan-field");
    for (const p of things) {
        const from = at.get(p.id);
        for (const id of p.next) {
            const to = at.get(id);
            if (!to) continue;
            const [x1, y1, x2, y2] = [from.x + NODE / 2, from.y + NODE / 2, to.x + NODE / 2, to.y + NODE / 2];
            const line = WmElement("div", "em-pan-line");
            line.style.left = x1 + "px";
            line.style.top = y1 + "px";
            line.style.width = Math.hypot(x2 - x1, y2 - y1) + "px";
            line.style.transform = "rotate(" + Math.atan2(y2 - y1, x2 - x1) + "rad)";
            line.ends = [p.id, id];
            field.append(line);
        }
    }
    for (const p of things) {
        const { x, y } = at.get(p.id);
        p.node = EmPantheonNode(p, x, y);
        field.append(p.node);
    }
    field.style.width = Math.max(...[...at.values()].map((v) => v.x)) + NODE + PAD + "px";
    field.style.height = Math.max(...[...at.values()].map((v) => v.y)) + NODE + PAD + "px";
    return field;
}

// a part of a page, its title if it has one, its trees side by side
function EmPantheonSection(section) {
    const element = WmElement("div", "em-pan-section");
    if (section.title) element.append(WmElement("div", "em-pan-title", section.title));
    const row = WmElement("div", "em-pan-row");
    for (const things of section.fields) row.append(EmPantheonField(things));
    element.append(row);
    return element;
}

// the game's background of the Pantheon screen (MagicBackgroundV, UI/Game/CustomElements/MagicBackgroundView.xaml), a
// moment of it: a radial gradient (#272238 at the middle to #111113 at the edge), swirls (MagicFX_Swirl_A or _B, 512px at
// 1.25 to 2.16 times, turned any way, a fifth opaque at most) and embers (4 to 16px at 0.75 to 1.25 times, 0.4 at most),
// 60 of each on the game's panel (some 2580 by 850 of its pixels at 1080p), a band of black at 66% at either side, all
// tinted #00FF88 (noesis:TintEffect). The game mixes them in linear light, as a screen sends it (sRGB's colours to the
// power of 2.4, roughly), not in the colours themselves, as a browser does: so mixed, the dark gradient takes much more
// of the swirls' blue. The site does the same: each picture is drawn alone on a scratch canvas, turned and sized by the
// browser, and mixed into the light of a grid of cells 3px wide (the backdrop is soft), which the browser stretches over
// the panel. Sizes are the game's pixels at the art's scale (0.625px a unit where the game has 0.42). The game's swirls
// drift and fade; here they hold still, placed by a fixed seed, the same each time and at the same share of the panel when the window changes.
// Pictures: aow4_diff_tools' pantheon.py (Icons/Interface/MagicFX)
let emPantheonFx = null;
function EmPantheonFx() {
    emPantheonFx ??= Promise.all(
        ["MagicFX_Swirl_A", "MagicFX_Swirl_B", "MagicFX_Ember"].map(
            (name) =>
                new Promise((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.onerror = () => resolve(null);
                    img.src = "/evolved/Icons/Interface/MagicFX/" + name + ".png";
                })
        )
    );
    return emPantheonFx;
}

const EM_PANTHEON_LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));

async function EmPantheonBackdrop(board, canvas, seed) {
    const [swirlA, swirlB, ember] = await EmPantheonFx();
    const [w, h] = [board.clientWidth, board.clientHeight];
    if (!w || !h) return;
    const CELL = 3;
    const [cols, rows] = [Math.ceil(w / CELL), Math.ceil(h / CELL)];
    const lin = EM_PANTHEON_LINEAR;
    // a game pixel in the site's pixels, and in cells
    const px = EM_PANTHEON_ART_SCALE / EM_PANTHEON_GAME_SCALE;
    const k = px / CELL;
    // each cell's light (red, green, blue), from the gradient: its colours mixed in linear light
    const light = new Float32Array(cols * rows * 3);
    const [inner, outer] = [[0x27, 0x22, 0x38], [0x11, 0x11, 0x13]].map((c) => c.map((v) => lin[v]));
    for (let y = 0, i = 0; y < rows; y++)
        for (let x = 0; x < cols; x++, i += 3) {
            const d = Math.min(1, Math.hypot(((x + 0.5) / cols) * 2 - 1, ((y + 0.5) / rows) * 2 - 1));
            for (let c = 0; c < 3; c++) light[i + c] = inner[c] + (outer[c] - inner[c]) * d;
        }
    // a fixed sequence of numbers from 0 to 1 (mulberry32)
    let state = seed >>> 0;
    const random = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const scratch = document.createElement("canvas");
    const sctx = scratch.getContext("2d", { willReadFrequently: true });
    const draw = (img, size, opacity, out) => {
        const [cx, cy, angle] = [random() * (cols + 2 * out) - out, random() * (rows + 2 * out) - out, random() * Math.PI * 2];
        if (!img || !opacity) return;
        const reach = (size / 2) * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)));
        const [x0, y0] = [Math.max(0, Math.floor(cx - reach)), Math.max(0, Math.floor(cy - reach))];
        const [x1, y1] = [Math.min(cols, Math.ceil(cx + reach)), Math.min(rows, Math.ceil(cy + reach))];
        if (x1 <= x0 || y1 <= y0) return;
        scratch.width = x1 - x0;
        scratch.height = y1 - y0;
        sctx.imageSmoothingQuality = "high";
        sctx.translate(cx - x0, cy - y0);
        sctx.rotate(angle);
        sctx.drawImage(img, -size / 2, -size / 2, size, size);
        const data = sctx.getImageData(0, 0, x1 - x0, y1 - y0).data;
        for (let y = y0, j = 0; y < y1; y++)
            for (let x = x0, i = (y * cols + x0) * 3; x < x1; x++, i += 3, j += 4) {
                const a = (data[j + 3] / 255) * opacity;
                if (a) for (let c = 0; c < 3; c++) light[i + c] += (lin[data[j + c]] - light[i + c]) * a;
            }
    };
    // as many to a game pixel as on the game's panel; swirls also from up to 300 game pixels outside the panel, a swirl's
    // cloud's reach, so that a panel smaller than the game's is as covered as the middle of the game's
    const many = (out) => Math.round((60 * (cols + 2 * out) * (rows + 2 * out)) / (k * k) / (2580 * 850));
    for (let i = many(300 * k); i--; ) draw(random() < 0.5 ? swirlA : swirlB, 512 * (1.25 + random() * 0.91) * k, random() * 0.2, 300 * k);
    for (let i = many(0); i--; ) draw(ember, (4 + random() * 12) * (0.75 + random() * 0.5) * k, random() * 0.4, 0);
    // the black at either side, and the tint, which multiplies the light: none of its red, all of its green and 40% of its
    // blue for the tint's #88 (measured on the game's screen: its clouds are 1.2 to 1.3 times as blue as green)
    const tint = [0, 1, 0.4];
    const srgb = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(cols, rows);
    for (let y = 0, i = 0, j = 0; y < rows; y++)
        for (let x = 0; x < cols; x++, i += 3, j += 4) {
            const t = (x + 0.5) / cols;
            const side = 1 - 0.66 * (t < 0.33 ? 1 - t / 0.33 : t > 0.66 ? (t - 0.66) / 0.34 : 0);
            for (let c = 0; c < 3; c++) image.data[j + c] = srgb(light[i + c] * side * tint[c]);
            image.data[j + 3] = 255;
        }
    ctx.putImageData(image, 0, 0);
}

// the game's heading: "Pantheon Rewards (found/all)", where the game counts what is owned
function EmPantheonHeading(found, all) {
    return (EmText("INTERFACE@TEXT")?.pantheon_rewards || "Pantheon Rewards") + " (" + found + "/" + all + ")";
}

async function EmPantheonPage() {
    await HbLoadItemSources();
    const pages = EmPantheonPages();
    const things = pages.flatMap((p) => p.things);
    const entries = pages.map(({ id, label, things, sections }, index) => {
        const panel = WmElement("div", "em-pan-page");
        const board = WmElement("div", "em-pan-board");
        board.style.setProperty("--pan-unit", EM_PANTHEON_ART_SCALE + "px");
        const canvas = WmElement("canvas", "em-pan-backdrop");
        const heading = WmElement("div", "em-pan-heading", EmPantheonHeading(things.length, things.length));
        heading.dataset.page = id;
        board.append(canvas, heading);
        for (const s of sections) board.append(EmPantheonSection(s));
        // drawn when the page is shown and again when its panel changes size (a window that wraps its parts otherwise)
        let pending = false;
        new ResizeObserver(() => {
            if (pending) return;
            pending = true;
            requestAnimationFrame(() => {
                pending = false;
                EmPantheonBackdrop(board, canvas, 4 + index);
            });
        }).observe(board);
        // a window too narrow for the tree scrolls it alone, as the Empire Tree's
        const scroll = WmElement("div", "em-pan-scroll");
        scroll.append(board);
        panel.append(scroll);
        return { id, label, count: things.length, panel };
    });
    WmTabs(entries);

    // the search and a kind's button leave what they find as it is and draw the rest as the game's locked nodes and lines;
    // the tabs and the headings count what is found
    let typed = [];
    let kind = null;
    function Light() {
        const asked = Boolean(kind || typed.length);
        const lit = {};
        const found = new Set();
        for (const p of things) {
            const on = (!kind || p.kind === kind) && typed.every((w) => p.node.dataset.search.includes(w));
            p.node.classList.toggle("em-pan-dim", !on);
            if (on) {
                found.add(p.id);
                lit[p.page] = (lit[p.page] || 0) + 1;
            }
        }
        document.querySelectorAll("#tabs .wm-tab").forEach((t) => (t.querySelector(".wm-count").textContent = lit[t.dataset.id] || 0));
        for (const page of pages)
            document.querySelector('.em-pan-heading[data-page="' + page.id + '"]').textContent = EmPantheonHeading(lit[page.id] || 0, page.things.length);
        // a line as the game's unlocked one between two nodes found, else as its locked one
        document.querySelectorAll(".em-pan-line").forEach((l) => l.classList.toggle("em-pan-dim", asked && !l.ends.every((id) => found.has(id))));
    }
    document.getElementById("filterInput").addEventListener("input", (event) => {
        typed = event.target.value.toLowerCase().split(/\s+/).filter(Boolean);
        Light();
    });
    const holder = document.getElementById("kinds");
    for (const [id, label] of EM_PANTHEON_KINDS) {
        const count = things.filter((p) => p.kind === id).length;
        const button = WmElement("button", "wm-choice wm-choice-text", label);
        button.title = count + " " + label.toLowerCase();
        button.onclick = () => {
            kind = kind === id ? null : id;
            holder.querySelectorAll(".wm-choice").forEach((b) => b.classList.toggle("selected", b === button && kind === id));
            Light();
        };
        holder.append(button);
    }
}

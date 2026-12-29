// What the Heroes pages share (Equipment, Item Forge, Ascension Skills, Ambitions, Governance, Skill List), and Search's hero
// cards: the Spells pages' cards and board (SbCard, WmBoard). The things are the dump's (Data/EN: HeroItems,
// ItemForgeUpgrades, ItemForgeTypes, HeroSkills, Destinies, Governance), each the same thing once. Where a skill outside the
// skill trees comes from, and which skills no one can get, is Data/GEN/HeroSkillSources.json, which
// aow4_diff_tools/heroskills.py generates from the game and the mod. Style/heroes.css, Data/worldmap.js and Data/spellbook.js
// go with it.

// the classes, [name, its text icon's tag], in the game's order: martial (Warrior, Defender, Ranger), magic
// (Elementalist, Ritualist, Warlock), hybrid (Battlesaint, Death Knight, Spellblade). HeroSkillSources.json's classes,
// from the game's hero archetypes (aow4_diff_tools/heroskills.py; the maintainer, 2026-12-26: "replace them all with game
// data"; were typed here, martial, hybrid, magic). dataloader.js has the file on every page
function HbClasses() {
    return (window.jsonHeroSkillSources?.classes || []).map((c) => [c.name, c.icon]);
}
// the Tomes menu's order
const HB_AFFINITIES = ["Astral", "Nature", "Shadow", "Order", "Chaos", "Materium"];
const HB_SLOTS = {
    Primary: "Primary Weapon",
    Secondary: "Secondary Weapon",
    Head: "Head",
    Torso: "Torso",
    Legs: "Legs",
    Mount: "Mount",
    Ring: "Ring",
    Miscellaneous: "Miscellaneous"
};

let hbSources = null;
async function HbLoadSources() {
    // dataloader.js has it already, for the signature skills' own texts
    hbSources ??= window.jsonHeroSkillSources ?? (await fetch("/evolved/Data/GEN/HeroSkillSources.json").then((res) => res.json()));
    return hbSources;
}

// where each item comes from (aow4_diff_tools: heroitems.py); an item card shows it once it is loaded
let hbItemSources = null;
async function HbLoadItemSources() {
    hbItemSources ??= await fetch("/evolved/Data/GEN/HeroItemSources.json").then((res) => res.json());
    return hbItemSources;
}

function HbPlain(html) {
    return (html || "").replace(/<[^>]+>/g, "").trim();
}

// one of each: what the dump has twice or more with the same contents (a culture's copy of a starting weapon). Its DLC is
// the copies' if they share one, else none (the base game's and a DLC's)
// each thing once: the copies with the same key merged, the ids of all of them kept (an item's sources are by id)
function HbOnce(list, key) {
    const seen = new Map();
    for (const e of list) {
        const k = key(e);
        if (!seen.has(k)) seen.set(k, { ...e, ids: [e.id] });
        else {
            seen.get(k).ids.push(e.id);
            HbSameDlc(seen.get(k), e);
        }
    }
    return [...seen.values()];
}

function HbSameDlc(kept, copy) {
    if ((kept.DLC || "").trim() !== (copy.DLC || "").trim()) kept.DLC = undefined;
}

function HbAbilityOf(slug) {
    return findBy(jsonUnitAbilitiesLocalized, "slug", slug);
}

// what an ability is, to tell copies apart
function HbAbilityKey(slug) {
    const a = HbAbilityOf(slug);
    return a ? [a.name, a.description, a.damage, a.range, a.accuracy] : [slug];
}

// an ability a skill, item or infusion gives: an active one as on a unit's card (damage, accuracy, range, actions); a
// passive one's text, under its name when it isn't the card's. Not a passive whose text is the card's own, word for word:
// 33 infusions (Caretaker, Army Trainer, Blood Sigil...) say what their passive says, which showed twice. One whose text
// says more stays (Aura of Disease's passive gives the 60% its card leaves out). GameText: its texts with the game's links
// alone where the site has the game's (WmCardText), an item's, a skill's and an infusion's
function HbAbility(slug, cardName, cardText, gameText = false) {
    const ability = HbAbilityOf(slug);
    if (!ability) return null;
    if ("accuracy" in ability) {
        const block = WmElement("div", "hb-ability");
        block.append(GetAbilityToolTip(ability, undefined, { gameText }));
        return block;
    }
    if (cardText && TextWords(ability.description) === TextWords(cardText)) return null;
    const block = WmElement("div", "hb-passive");
    if (ability.name && ability.name.toLowerCase() !== (cardName || "").toLowerCase()) {
        block.append(WmElement("div", "hb-passive-name", '<img src="/evolved/Icons/UnitIcons/' + ability.icon + '.png" alt="" onerror="this.remove()" />' + ability.name));
    }
    block.append(WmElement("div", "", gameText ? WmCardText(ability.description) : WmMarkup(ability.description)));
    return block;
}

// a card as the Spells pages' (SbCard), its text left out when it has none; gameText: its text with the game's links alone
// where the site has the game's (WmCardText), an item's, a skill's, an infusion's and an ambition's; markup: how a text the
// site writes is marked up (a governor's opening line, the game's words, with no link: WmGameText)
function HbCard(name, type, icon, { tier, dlc, description, variant, gameText = false, markup } = {}) {
    const card = SbCard({ name, tier, dlc, variant, description: "" }, type, icon);
    card.classList.add("hb-card");
    const text = card.querySelector(".sb-text");
    // the dump writes a line break as "<br></br>", which a browser reads as two (AddTagIconsForStatusEffects makes it
    // one); and a list already ends its line, so the game's blank line after one (Madcaster's "Increases unit upkeep")
    // needs a single <br>
    const shown = (description || "").replaceAll("</bulletlist><br></br>", "</bulletlist>");
    if (description) text.innerHTML = markup ? markup(shown) : gameText ? WmCardText(description, shown) : WmMarkup(shown);
    else text.remove();
    return card;
}

function HbPart(label, html, className) {
    const part = WmElement("div", "wm-part", '<div class="wm-label">' + label + "</div>");
    if (html !== undefined) part.append(WmElement("div", className || "", html));
    return part;
}

// the foot of a card: what is said of where it comes from on the left, the facts on the right, linked by name (markup), or
// not where a name holds an ability's ("Dragon Lord only": WmGameText)
function HbFoot(left, facts, markup = WmMarkup) {
    const foot = WmElement("div", "sb-foot");
    foot.append(WmElement("div", "sb-sources", left || ""));
    if (facts.length) foot.append(WmElement("div", "sb-costs", markup(facts.map((f) => "<span>" + f + "</span>").join(""))));
    return foot;
}

function HbClassIcon(name) {
    const icon = HbClasses().find(([n]) => n === name)?.[1];
    return icon ? '<span class="hb-class" title="' + name + '"><' + icon + "></" + icon + "></span>" : "";
}

// ------------------------------------------------------------------------------------------------------------- Equipment

// the items a hero can wear: those with a tier (the others are the Item Forge's bases), each once
function HbItems() {
    return HbOnce(
        jsonHeroItemsLocalized.filter((i) => i.tier_numerals),
        (i) =>
            JSON.stringify([
                i.name,
                i.slot,
                i.tier,
                i.description,
                i.ability_slugs.map((a) => HbAbilityKey(a.slug)),
                (i.hero_classes || []).map((c) => c.name),
                (i.hero_types || []).map((c) => c.name),
                i.disabled_slots.map((s) => s.slot_name)
            ])
    );
}

// an item's name and tier, which its card's id is made of (HbAnchoredCard): items of a name differ by tier
function HbItemName(item) {
    return item.name + " " + (item.tier_numerals || "");
}

// the link to an item's card on the Hero Equipment page
function HbItemPage(item) {
    return "/evolved/HTML/HeroEquipment.html#" + AnchorId("hi", HbItemName(item));
}

// an item's tier as a number
function HbTier(item) {
    return { I: 1, II: 2, III: 3, IV: 4, V: 5 }[item.tier_numerals] || 0;
}

function HbItemClasses(item) {
    return (item.hero_classes || []).map((c) => HbPlain(c.name));
}

// who wears it, when not the heroes most items say: a Dragon Lord's claws; all of a kind of ruler's types by the kind's
// name, a Giant King's weapons (HeroSkillSources.json's rulers). Most items say the heroes in human form (Champion,
// Wizard King, Elder Vampire Pureblood), which was typed here
let hbUsualWearers = null;
function HbItemWearers(item) {
    if (hbUsualWearers === null) {
        const count = new Map();
        for (const i of jsonHeroItemsLocalized) {
            const k = (i.hero_types || []).map((t) => t.name).join(", ");
            if (k) count.set(k, (count.get(k) || 0) + 1);
        }
        hbUsualWearers = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
    }
    const types = (item.hero_types || []).map((t) => t.name);
    if (!types.length || types.join(", ") === hbUsualWearers) return "";
    const kind = (window.jsonHeroSkillSources?.rulers || []).find((r) => r.types.length > 1 && r.types.length === types.length && r.types.every((t) => types.includes(t)));
    return kind ? kind.name : types.join(", ");
}

function HbItemCard(item) {
    const card = HbCard(item.name, HB_SLOTS[item.slot] || item.slot, "/evolved/Icons/UnitIcons/" + item.icon + ".png", {
        tier: HbTier(item),
        dlc: item.DLC,
        description: item.description,
        gameText: true
    });
    for (const a of item.ability_slugs) {
        const block = HbAbility(a.slug, item.name, item.description, true);
        if (block) card.append(block);
    }
    if (item.disabled_slots.length) {
        card.append(HbPart("Disabled Slots", item.disabled_slots.map((s) => "<span>" + s.slot_name + "</span>").join(""), "sb-chips"));
    }
    const sources = HbItemSourceLines(item);
    if (sources.length) card.append(HbPart("Obtained From", sources.join(""), "hb-sources"));
    const classes = HbItemClasses(item);
    const wearers = HbItemWearers(item);
    card.append(
        HbFoot(
            classes.length ? '<div class="hb-classes">' + classes.map(HbClassIcon).join("") + "</div>" : "",
            wearers ? ["<unitruler></unitruler> " + wearers + " only"] : [],
            // who wears it, names of kinds of ruler: not "Dragon", an ability, linked in "Dragon Lord only"
            WmGameText
        )
    );
    return card;
}

// where an item comes from, a line for each kind of source (heroitems.py's kinds), in this order, with what it means
const HB_ITEM_SOURCES = {
    Loot: ["Loot", "An item reward: exploration sites, chests, monster lairs, resource nodes, quests"],
    Shop: ["Shop", "A shop on the world map"],
    Dwelling: ["Dwelling", "A dwelling's trade, or its reward when conquered"],
    "Culture Action": ["Culture action", "A culture's action on the world map"],
    "Ancient Wonder": ["Ancient Wonder", "A story of the Ancient Wonder"],
    "Cosmic Happening": ["Cosmic Happening", "A Cosmic Happening's reward"],
    "Oceanic Happening": ["Oceanic Happening", "An Oceanic Happening's reward"],
    Quest: ["Quest", "A quest's reward"],
    Event: ["Event", "An event's reward"],
    "World Crisis": ["World Crisis", "A World Crisis' reward"],
    "Starting Loadout": ["Starting loadout", "A ruler's or hero's starting equipment: a loadout of the Faction Creator, or of a culture's heroes"],
    Blueprint: ["Item Forge blueprint", "A Pantheon hero origin unlocks it as a blueprint in the Item Forge, its own upgrades locked on it"],
    "Culture Default": ["Default gear", "The default equipment of a culture's heroes"],
    "Ruler Default": ["Default gear", "The default equipment of a kind of ruler"],
    "Faction Mount": ["Faction mount", "The mount a faction's heroes ride: its form's, a form trait's (the Faction Creator's Mounts), or a Pantheon unlock's"]
};

function HbItemSourceLines(item) {
    const all = (item.ids || [item.id]).flatMap((id) => hbItemSources?.items[id] || []);
    const lines = [];
    for (const [kind, [label, title]] of Object.entries(HB_ITEM_SOURCES)) {
        let names = [...new Set(all.filter((s) => s.kind === kind).map((s) => s.name))];
        if (!names.length) continue;
        let text;
        if (kind === "Loot" || kind === "Event") text = label;
        else if (kind === "Quest") text = HbQuestText(all.filter((s) => s.kind === kind));
        else if (kind === "Starting Loadout") text = names.includes("Starting loadout") ? label : label + " (Pantheon unlock)";
        else if (kind === "Blueprint") text = label + " (Pantheon: " + names.join(", ") + ")";
        else if (kind === "Ancient Wonder") text = label + ": " + names.map(HbWonderLinks).join(", ");
        else if (kind === "Culture Default") text = label + ": " + names.join(", ") + " culture";
        else text = label + ": " + names.join(", ");
        lines.push('<div class="sb-source" title="' + title + '">' + text + "</div>");
    }
    return lines;
}

// quests by the names the game gives them, their Intro events' titles (aow4_diff_tools' heroskills.Named.quest_of): "Quest:
// Astral Beamforming" (a Free City's), "Hero quest: Ride for Vengeance"; a quest whose title is filled in in play has no
// name ("Hero quest"). Until 2026-12-26 "Quest" or "Hero quest", from the resources' names
function HbQuestText(quests) {
    return [true, false]
        .map((hero) => {
            const names = [...new Set(quests.filter((q) => !!q.hero === hero).map((q) => q.name))];
            if (!names.length) return "";
            return (hero ? "Hero quest" : "Quest") + (names.some(Boolean) ? ": " + names.filter(Boolean).join(", ") : "");
        })
        .filter(Boolean)
        .join("; ");
}

// ------------------------------------------------------------------------------------------------------------- Item Forge

// the Item Forge's kinds of item (2026-12-26, the maintainer: "replace them all with game data"; were typed here, by tag
// patterns, with names of their own): the game's category of each item type, as the forge sorts its items
// (HeroItemSources.json's forge_types, from aow4_diff_tools/heroitems.py: One Handed, Light Ranged, Head...), split where
// the forge offers some of a category's types other infusions than the rest. A kind is a category's types that take the
// same infusions (a blueprint's locked ones don't count, so a Lance is a Two Handed weapon though the Greathammer's
// Earthshaker's Hammer has Quake), named by the category, and by its types too when the category has several kinds ("One
// Handed: Cestus": a Cestus takes an infusion the other One Handed weapons don't). An infusion fits a kind when the forge
// offers it on one of the kind's types (HbForgeFits). A kind's picture is the item its first type forges, the types in the
// game's order. Needs HbLoadItemSources()
let hbForgeTypes = null;
let hbForgeKinds = null;
function HbForgeTypes() {
    if (hbForgeTypes) return hbForgeTypes;
    const offered = jsonItemForgeUpgradesLocalized.filter((u) => HbInfusionUnlock(u.id)?.kind !== "None" && !(HbInfusionUnlock(u.id)?.on || []).length);
    const types = jsonItemForgeTypes
        .map((t) => ({ type: t, tags: t.tags.map((g) => g.tag), sort: hbItemSources?.forge_types?.[t.id] }))
        .filter((t) => t.sort)
        .sort((a, b) => a.sort.order[0] - b.sort.order[0] || a.sort.order[1] - b.sort.order[1]);
    // what the forge offers a type, by the infusions' words: each type has its own copy of an infusion
    for (const t of types) t.offers = [...new Set(offered.filter((u) => HbForgeFits(t, u)).map((u) => u.name + "|" + u.description))].sort().join("\n");
    const categories = new Map();
    for (const t of types) {
        if (!categories.has(t.sort.category)) categories.set(t.sort.category, new Map());
        const kinds = categories.get(t.sort.category);
        if (!kinds.has(t.offers)) kinds.set(t.offers, []);
        kinds.get(t.offers).push(t);
    }
    hbForgeKinds = [];
    for (const [category, kinds] of categories) {
        for (const members of kinds.values()) {
            const names = [...new Set(members.map((t) => t.type.name))];
            // the category's name; where its types take other infusions, with theirs ("Light Ranged: Greatbow"), but the
            // one named as its category is that name alone ("Dragon Claw", beside "Dragon Claw: Warclaw")
            const label = kinds.size > 1 && (names.length > 1 || names[0] !== category) ? category + ": " + HbOrList(names) : category;
            const item = jsonHeroItems.find((i) => String(i.resid) === String(members[0].type.base_hero_item_resid));
            const kind = { id: label.toLowerCase().replace(/[^a-z]+/g, "-"), label, picture: item ? "/evolved/Icons/UnitIcons/" + item.icon + ".png" : "" };
            for (const t of members) t.kind = kind.id;
            hbForgeKinds.push(kind);
        }
    }
    hbForgeTypes = types;
    return hbForgeTypes;
}

// the kinds of item, in the forge's order
function HbForgeKinds() {
    HbForgeTypes();
    return hbForgeKinds;
}

// "A, B or C"
function HbOrList(names) {
    return names.length > 1 ? names.slice(0, -1).join(", ") + " or " + names.at(-1) : names.join("");
}

// a tag filter as the game reads it: "Contains inherited X" holds for X and the tags under it, "Contains X" for X alone
function HbTagFilter(node, tags) {
    const { all, any, tag, under, not } = HbCondition(node.condition);
    if (all) return node.children.every((c) => HbTagFilter(c, tags));
    if (any) return node.children.some((c) => HbTagFilter(c, tags));
    if (!tag) return true;
    return tags.some((t) => t === tag || (under && t.startsWith(under))) !== not;
}
// a condition's words read once: a few hundred, asked of every infusion for every type (0.2s of the Abilities page's 0.9 and
// of Search's, until 2026-12-29)
const hbConditions = new Map();
function HbCondition(words) {
    if (!hbConditions.has(words)) {
        const plain = HbPlain(words);
        const m = plain.match(/^(Contains|Does not contain)( inherited)? (\S+)/);
        hbConditions.set(words, {
            all: plain.startsWith("All of"),
            any: plain.startsWith("One or More"),
            tag: m?.[3],
            under: m?.[2] ? m[3] + "." : "",
            not: m?.[1] === "Does not contain"
        });
    }
    return hbConditions.get(words);
}

// whether the forge offers an upgrade on a type: the upgrade's filter must let the type's tags in, and the type's own filter
// ("Item Forge Tag Filter - Bow") the upgrade's tags. Whirlwind's ("Physical Melee") lets bows in, but its tags are melee
// weapons', so a Bow's ability infusions are its Pantheon ones, Pierce Shot and Pull Shot
function HbForgeFits(type, upgrade) {
    return HbTagFilter(upgrade.tag_filter, type.tags) && HbTagFilter(type.type.upgrade_tag_filter, (upgrade.tags || []).map((g) => g.tag));
}

// an infusion's kind, the game's: its upgrade's Type (HeroItemSources.json's infusion_types), Damage (the game's damage
// channel: it changes the damage the item deals), Ability or Passive. Was told by "damage_channel" in its id, and an
// ability by its having accuracy
function HbInfusionKind(infusion) {
    return hbItemSources?.infusion_types?.[infusion.id] || "Passive";
}

// what unlocks an upgrade the Item Forge doesn't offer by itself (heroitems.py, from the game): Pantheon, an infusion a
// Pantheon unlock adds; Blueprint, one locked on the blueprints of the items Pantheon hero origins unlock (Umbral Demon Slayer
// on the Umbral Bow), which no other item takes; None, one the forge never offers
function HbInfusionUnlock(id) {
    return hbItemSources?.infusions?.[id];
}

// the infusions, each once, with the kinds of item they fit and what unlocks them; not the ones the forge never offers.
// Needs HbLoadItemSources()
function HbInfusions() {
    const types = HbForgeTypes();
    const unlock = (u) => HbInfusionUnlock(u.id)?.kind || "";
    const list = HbOnce(
        jsonItemForgeUpgradesLocalized.filter((u) => unlock(u) !== "None"),
        (u) => JSON.stringify([u.name, u.description, u.point_cost, u.unlock_requirements, (u.abilities || []).map((a) => HbAbilityKey(a.slug)), u.tag_filter, u.tags, unlock(u)])
    );
    // copies with other item types are one card too: a Death Damage for each weapon its words fit. A blueprint's upgrade fits its
    // blueprint's item, whatever its tag filter says (the Umbral Greataxe's Umbral Wake says any weapon)
    const byWords = new Map();
    for (const u of list) {
        const key = JSON.stringify([u.name, u.description, u.point_cost, u.unlock_requirements, (u.abilities || []).map((a) => HbAbilityKey(a.slug)), unlock(u)]);
        const blueprints = HbInfusionUnlock(u.id)?.on || [];
        const fits = blueprints.length
            ? blueprints.map((b) => types.find((t) => t.type.id === b.type)?.kind).filter(Boolean)
            : types.filter((t) => t.kind && HbForgeFits(t, u)).map((t) => t.kind);
        if (byWords.has(key)) {
            const kept = byWords.get(key);
            fits.forEach((k) => kept.fits.add(k));
            if (kept.blueprints) kept.blueprints.push(...blueprints.filter((b) => !kept.blueprints.some((k) => k.name === b.name)));
            HbSameDlc(kept, u);
        } else
            byWords.set(key, {
                ...u,
                kind: HbInfusionKind(u),
                fits: new Set(fits),
                pantheon: unlock(u) === "Pantheon",
                blueprints: blueprints.length ? [...blueprints] : null
            });
    }
    return [...byWords.values()];
}

function HbMaterialIcon(name) {
    const tag = name.toLowerCase().replace(/[^a-z]/g, "");
    return "<" + tag + "></" + tag + ">";
}

// its texts with the game's links alone where the site has the game's, as an item's (the maintainer, 2026-12-26: "Yes,
// switch those three to the game's links": the Item Forge, Ambitions and Governance cards)
function HbInfusionCard(u) {
    const card = HbCard(u.name, u.kind + " Infusion", "/evolved/Icons/UnitIcons/" + u.icon + ".png", { dlc: u.DLC, description: u.description, gameText: true });
    for (const a of u.abilities || []) {
        const block = HbAbility(a.slug, u.name, u.description, true);
        if (block) card.append(block);
    }
    const fits = HbForgeKinds().filter((k) => u.fits.has(k.id));
    if (u.blueprints) {
        // only on a blueprint: the item, by its picture and name
        const picture = (b) => jsonHeroItems.find((i) => i.id === b.item)?.icon;
        card.append(
            HbPart(
                u.blueprints.length > 1 ? "Blueprints" : "Blueprint",
                u.blueprints
                    .map(
                        (b) =>
                            '<span class="hb-blueprint">' +
                            (picture(b) ? '<span class="hb-fit"><img src="/evolved/Icons/UnitIcons/' + picture(b) + '.png" alt="" /></span>' : "") +
                            b.name +
                            "</span>"
                    )
                    .join(""),
                "hb-fits"
            )
        );
        card.dataset.search = u.blueprints.map((b) => b.name + " " + b.origin).join(" ") + " " + fits.map((k) => k.label).join(" ");
    } else if (fits.length) {
        card.append(
            HbPart(
                "Fits",
                fits.map((k) => '<span class="hb-fit" title="' + k.label + '"><img src="' + k.picture + '" alt="' + k.label + '" /></span>').join(""),
                "hb-fits"
            )
        );
        card.dataset.search = fits.map((k) => k.label).join(" ");
    }
    const unlock = (u.unlock_requirements || []).map((r) => "<b>Requires</b> " + r.num_required + " " + HbMaterialIcon(r.token_name) + " " + r.token_name);
    if (u.pantheon) unlock.push("<pantheon></pantheon> Pantheon unlock");
    if (u.blueprints) unlock.push("<pantheon></pantheon> Pantheon unlock: " + [...new Set(u.blueprints.map((b) => b.origin))].join(", "));
    card.append(HbFoot(WmMarkup(unlock.join("<br>")), ["<b>Cost</b> " + u.point_cost + " <infusionpoint></infusionpoint>"]));
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Skills

// the heading of a skill something else gives, by what gives it; a shop's is the shop's name (Training Camp)
const HB_OTHER_KINDS = {
    "Secret Spell": "Secret Spells",
    Quest: "Quests and Adventures",
    "Ancient Wonder": "Quests and Adventures",
    "Cosmic Happening": "Quests and Adventures",
    "Oceanic Happening": "Quests and Adventures",
    Event: "Quests and Adventures",
    "Ruler Background": "Ruler Backgrounds",
    Hero: "Heroes",
    Infusion: "Infusions"
};

let hbSkillByResid = null;
function HbSkillName(resid) {
    hbSkillByResid ??= new Map(jsonHeroSkillsLocalized.map((s) => [String(s.resid), s]));
    return hbSkillByResid.get(String(resid))?.name;
}

// every skill a hero can get, each once (all: every copy, to find one by its id), with its kind: a class's or ruler's tree,
// a signature skill, an affinity skill, an Ascension, or another (what gives it). All from HeroSkillSources.json, the
// game's (aow4_diff_tools/heroskills.py; the maintainer, 2026-12-26: "replace them all with game data"): the tree a skill
// is in, its class or kind of ruler, and the ruler type of a Giant King clan's tree ("Fire Giant King"; was "Giant King:
// Fire Clan", from the dump's group names), were the dump's tree names, typed in; a signature skill's affinities its
// property's (was its name less " Property"); the affinity skills the game's default skill group (was its name). What no
// one can get is left out
function HbSkills(sources, { all = false } = {}) {
    const out = new Set(sources.left_out.map((s) => s.id));
    const affinity = new Set(sources.affinity || []);
    const skills = [];
    for (const s of jsonHeroSkillsLocalized) {
        if (!s.resid || !s.name || out.has(s.id)) continue;
        // keptTo: whose a skill is that only some rulers are offered, by the game's own rule: the Dragon Lords' and Giant
        // Kings' own Ancient of Earth, a Giant King's runes, the Grand Cascading Rune of the Frost Giant King
        const skill = { ...s, from: sources.skills[s.id] || [], keptTo: (sources.kept_to?.[s.resid] || []).join(" or ") };
        const tree = sources.trees?.[s.resid];
        if (tree) {
            skill.kind = tree.kind;
            skill.className = tree.kind === "Class" ? tree.name : null;
            skill.ruler = tree.kind === "Ruler" ? tree.name : null;
            skill.heading = tree.type || tree.name;
        } else if (s.type === "signature") {
            skill.kind = "Signature";
            skill.heading = sources.signature?.[s.resid] || "Other";
        } else if (affinity.has(String(s.resid))) {
            skill.kind = "Affinity";
            skill.heading = "";
        } else if (skill.from.some((f) => f.kind === "Ascension")) {
            skill.kind = "Ascension";
            skill.heading = "";
        } else {
            skill.kind = "Other";
            const by = skill.from[0];
            skill.heading = by?.kind === "Shop" ? by.name : HB_OTHER_KINDS[by?.kind] || "Other";
        }
        skill.active = (s.abilities || []).some((a) => "actionPoints" in (HbAbilityOf(a.slug) || {}));
        skills.push(skill);
    }
    if (all) return skills;
    return HbOnce(skills, (s) =>
        JSON.stringify([s.kind, s.heading, s.name, s.description, (s.abilities || []).map((a) => HbAbilityKey(a.slug)), s.tree_pos_x, s.tree_pos_y])
    );
}

function HbSkillType(s) {
    if (s.kind === "Class") return HbClassIcon(s.className) + " " + s.className + " Skill";
    if (s.kind === "Ruler") return "<unitruler></unitruler> " + s.ruler + " Skill";
    if (s.kind === "Signature") return ["Signature Skill", s.heading !== "Other" && s.heading, s.keptTo].filter(Boolean).join(" · ");
    if (s.kind === "Affinity") return "Affinity Skill" + (s.keptTo ? " · " + s.keptTo : "");
    if (s.kind === "Ascension") return "<pantheon></pantheon> Ascension Skill";
    return "Hero Skill";
}

// a wonder's name as a link to its card on the Ancient Wonders page; a story two wonders tell is "<one> or <other>"
// (aow4_diff_tools' heroskills.Named.wonder: Fractured Tower or Lost Wizard Tower), each its own link
function HbWonderLinks(names) {
    return names
        .split(" or ")
        .map((n) => '<a href="/evolved/HTML/AncientWonders.html#' + AnchorId("aw", n) + '" target="_blank">' + n + "</a>")
        .join(" or ");
}

// a skill's source as a line of its card's foot; a Secret Spell's is its name in the game ("Secret Spell: Fanfare of
// Mercy", heroskills.py's, the trait's own Name)
function HbSkillSourceText(f) {
    if (f.kind === "Ancient Wonder") return "Ancient Wonder: " + HbWonderLinks(f.name);
    if (f.kind.endsWith("Happening") || f.kind === "Shop") return f.kind + ": " + f.name;
    if (f.kind === "Quest") return HbQuestText([f]);
    if (f.kind === "Ruler Background") return "Ruler background: " + f.name;
    if (f.kind === f.name || f.name.startsWith(f.kind + ": ")) return f.name;
    return f.kind;
}

// the tome a skill needs, as a spell's source on the Spells pages (SbSource)
function HbTomeSource(tome) {
    const affinities = Object.entries(SB_AFFINITIES)
        .filter(([, icon]) => (tome.affinities || "").includes("<" + icon + ">"))
        .map(([affinity]) => affinity);
    return SbSource({ kind: "Tome", id: tome.id, name: tome.name, tier: tome.tier, icon: tome.icon, affinities });
}

// the tomes an Ascension needs, any one of them (TomeExtras.json, from aow4_diff_tools/tomes.py: the game's filter)
function HbAscensionTomes(id) {
    return (jsonTomeExtras.ascensions[id] || []).map((t) => jsonTomes.find((x) => x.id === t)).filter(Boolean);
}

function HbAscensionAffinities(id) {
    const affinities = new Set();
    for (const tome of HbAscensionTomes(id)) {
        for (const [affinity, icon] of Object.entries(SB_AFFINITIES)) if ((tome.affinities || "").includes("<" + icon + ">")) affinities.add(affinity);
    }
    return [...affinities];
}

function HbSkillCard(s) {
    const card = HbCard(s.name, HbSkillType(s), "/evolved/Icons/UnitIcons/" + s.icon + ".png", { dlc: s.DLC, description: s.description, gameText: true });
    // a signature skill the dump shows by its passive has its own text from the game (heroskills.py's texts, which
    // dataloader.js makes its description), as the game shows it: in place of the passive, which says the same or less
    const ownText = s.type === "signature" && jsonHeroSkillSources?.texts?.[s.resid];
    for (const a of s.abilities || []) {
        if (ownText && !("accuracy" in (HbAbilityOf(a.slug) || {}))) continue;
        const block = HbAbility(a.slug, s.name, s.description, true);
        if (block) card.append(block);
    }
    const required = (s.required_skills || []).map((r) => HbSkillName(r.resid)).filter(Boolean);
    if (required.length) card.append(HbPart(required.length > 1 ? "Requires one of" : "Requires", required.join(", "), "hb-links"));
    // and what a signature skill unlocks, as the game's tooltip ends: the skills that require it
    if (s.type === "signature") {
        const unlocks = jsonHeroSkillsLocalized
            .filter((x) => x.type !== "signature" && (x.required_skills || []).some((r) => String(r.resid) === String(s.resid)))
            .map((x) => x.name);
        if (unlocks.length) card.append(HbPart("Unlocks", [...new Set(unlocks)].join(", "), "hb-links"));
        // and the affinity the game asks first (HeroSkillSources.json's unlocked_by): Paragon of Materium's "8 Materium
        // Affinity". A skill it asks for is its Requires above
        const needs = (jsonHeroSkillSources?.unlocked_by?.[s.resid] || []).filter((r) => r.text).map((r) => WmMarkup(r.text));
        if (needs.length) card.append(HbPart("Unlocked by", needs.join(", ")));
    }
    const excluded = (s.excluded_skills || []).map((r) => HbSkillName(r.resid)).filter(Boolean);
    if (excluded.length) card.append(HbPart("Can't be taken with", excluded.join(", "), "hb-links"));
    // a spell it unlocks (SpellBook.json's sources: AscensionSpells), as an artifact's spells are listed
    const spells = AscensionSpells(s.id);
    if (spells.length) card.append(SpellList(spells, spells.length > 1 ? "Unlocks Spells" : "Unlocks Spell"));
    // the units it lets the empire's cities draft (StructurePredictions.json, from aow4_diff_tools/citytree.py)
    const units = jsonStructurePredictions?.skills?.[s.id];
    if (units) card.append(WmUnitList("Unlocks", units));
    if (s.kind === "Ascension") {
        const tomes = HbAscensionTomes(s.id);
        const foot = HbFoot("", []);
        if (tomes.length) {
            const sources = foot.querySelector(".sb-sources");
            sources.innerHTML = '<div class="hb-foot-label">' + (tomes.length > 1 ? "One of these tomes researched" : "Tome researched") + "</div>";
            // not through WmMarkup, as a spell's sources (SbSourceList): a tome's name holding a status's linked it ("Tome
            // of the Fey", "Tome of the Damned")
            sources.append(...tomes.map((t) => WmElement("div", "sb-source", HbTomeSource(t))));
        }
        card.append(foot);
    } else if (s.from.length) {
        card.append(HbFoot(s.from.map((f) => '<div class="sb-source">' + HbSkillSourceText(f) + "</div>").join(""), []));
    }
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Ambitions

// the ambitions a hero can have: those the game lets a ruler or a hero take (not Necromancer and Martyr, which are for
// neither: were left out by the "WIP" in their texts)
function HbAmbitions() {
    return jsonHeroAmbitionsLocalized.filter((a) => a.available_to_rulers || a.available_to_non_rulers);
}

// its texts, the goals' and the rewards', with the game's links alone where the site has the game's (WmCardText; since
// 2026-12-26, as the Item Forge's); its Renown line, the site's words, as before
function HbAmbitionCard(a) {
    const who = !a.available_to_rulers ? "Heroes only, not Rulers" : !a.available_to_non_rulers ? "Rulers only" : "";
    const card = HbCard(a.name, "Ambition" + (who ? " · " + who : ""), "/evolved/Icons/AmbitionIcons/" + a.icon + ".png", { description: a.screen_description, gameText: true });
    for (const goal of a.ambitions) {
        const major = goal.type === "major";
        const part = HbPart(major ? "Major Ambition" : "Minor Ambition" + (goal.repeatable ? ", repeatable" : ""));
        part.append(WmElement("div", "hb-goal", WmCardText(goal.screen_description)));
        part.append(WmElement("div", "hb-reward", WmMarkup("+" + goal.reward_renown + " <renown></renown> Renown" + (goal.repeatable ? " each time" : ""))));
        for (const r of goal.reward_properties) {
            const reward = WmElement("div", "hb-passive hb-reward-skill");
            reward.append(WmElement("div", "hb-passive-name", '<img src="/evolved/Icons/AmbitionIcons/' + r.icon + '.png" alt="" onerror="this.remove()" />' + r.name));
            reward.append(WmElement("div", "", WmCardText(AmbitionRewardText(r))));
            part.append(reward);
        }
        card.append(part);
    }
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Governance

// the governors, each once (the dump has the Giant King's for each clan), and whose they are: a ruler type's, or a hero's.
// A ruler's is one HeroSkillSources.json's governors has (a ruler type's template gives it, aow4_diff_tools/heroskills.py;
// the maintainer, 2026-12-26: "replace them all with game data"; were six ids typed here), found by its name and its levels'
// letters, which tell the four Giant King Governors apart; one of those has its ruler type ("Fire Giant King", was "Fire
// Clan", read from its text)
function HbLetters(text) {
    return (text || "").toLowerCase().replace(/\[[^\]]*\]|<[^>]*>/g, "").replace(/[^a-z]/g, "");
}

function HbGovernors() {
    const governors = HbOnce(jsonHeroGovernanceLocalized, (g) => JSON.stringify([g.name, g.level_data]));
    const rulers = window.jsonHeroSkillSources?.governors || [];
    return governors.map((g) => {
        const levels = g.level_data.map((l) => HbLetters(l.effect_description)).filter(Boolean).join("|");
        const ruler = rulers.find((r) => r.name === g.name && r.levels === levels);
        return { ...g, tab: ruler ? "Rulers" : "Heroes", variant: ruler?.type || null };
    });
}

// its levels' texts with the game's links alone where the site has the game's (WmCardText; since 2026-12-26, as the Item
// Forge's); its opening line, which every governor's text in the game opens with, with none, as the game writes it (read
// from one of them, all.json's GOVERNANCE texts; typed here until 2026-12-29)
function HbGovernorCard(g) {
    HbGovernorCard.opening ??= jsonAllFromPOLocalized
        .find((e) => /@GOVERNANCE@/.test(e.id) && /^While Governor.*?:</.test(e.description || ""))
        .description.split("<")[0];
    const card = HbCard(g.name, "Governor", "/evolved/Icons/GovernanceIcons/" + g.icon + ".png", {
        variant: g.variant,
        description: HbGovernorCard.opening,
        markup: WmGameText
    });
    const levels = WmElement("div", "hb-levels");
    for (const level of g.level_data) {
        levels.append(WmElement("div", "hb-level-label", "Renown " + level.level));
        levels.append(WmElement("div", "", WmCardText(level.effect_description)));
    }
    card.append(levels);
    return card;
}

// ------------------------------------------------------------------------------------------------------------- Pages

const HB_BY_NAME = (a, b) => a.name.localeCompare(b.name);

async function HbEquipmentPage() {
    await HbLoadItemSources();
    const tabIcon = (slot) => {
        const kind = { Primary: "onehanded", Secondary: "shield", Head: "head", Torso: "armor", Legs: "legs", Ring: "ring", Miscellaneous: "amulet" }[slot];
        if (kind) return '<img class="hb-tab-pic" src="/evolved/Icons/ItemForge/' + kind + '.png" alt="" />';
        // a light one: a horse is too dark at the size of a tab's icon
        const mount = jsonHeroItems.find((i) => i.slot === "Mount" && i.name === "Celestial Griffon Mount") || jsonHeroItems.find((i) => i.slot === "Mount");
        return '<img class="hb-tab-pic" src="/evolved/Icons/UnitIcons/' + mount.icon + '.png" alt="" />';
    };
    const tier = HbTier;
    WmBoard(
        Object.entries(HB_SLOTS).map(([slot, label]) => [slot, tabIcon(slot) + " " + label]),
        HbItems(),
        {
            tabsOf: (e) => [e.slot],
            makeCard: HbAnchoredCard(HbItemCard, "hi", HbItemName),
            choices: [
                {
                    holder: "classes",
                    buttons: HbClasses().map(([name, icon]) => ({
                        label: "<" + icon + "></" + icon + ">",
                        title: name,
                        test: (e) => !HbItemClasses(e).length || HbItemClasses(e).includes(name)
                    }))
                }
            ],
            sorts: [
                { id: "tier", label: "Tier", order: (a, b) => tier(a) - tier(b) || HB_BY_NAME(a, b), group: (e) => ({ name: "Tier " + e.tier_numerals }) },
                { id: "name", label: "Name", order: HB_BY_NAME }
            ]
        }
    );
}

async function HbInfusionsPage() {
    await HbLoadItemSources();
    // the materials in the Magic Materials page's order: its sets' (the game files'), each set's by name
    // (MagicMaterials.json, from aow4_diff_tools/magicmaterials.py); were typed here, in that page's old order
    const magic = await fetch("/evolved/Data/GEN/MagicMaterials.json").then((res) => res.json());
    const materialNames = magic.sets.flatMap((set) => set.materials.map((key) => magic.materials[key]?.name).filter(Boolean).sort((a, b) => a.localeCompare(b)));
    const infusions = HbInfusions();
    const points = (n) => n + (n === 1 ? " Point" : " Points");
    const materials = [
        { label: "<pantheon></pantheon>", title: "Pantheon unlock", test: (u) => u.pantheon || !!u.blueprints },
        ...materialNames.filter((m) => infusions.some((u) => (u.unlock_requirements || []).some((r) => r.token_name === m))).map((m) => ({
            label: HbMaterialIcon(m),
            title: m,
            test: (u) => (u.unlock_requirements || []).some((r) => r.token_name === m)
        }))
    ];
    const rows = WmBoard(
        [
            ["Damage", "<damagePhysical></damagePhysical> Damage"],
            ["Ability", "<casttactical></casttactical> Ability"],
            ["Passive", "<armor></armor> Passive"]
        ],
        infusions,
        {
            tabsOf: (u) => [u.kind],
            makeCard: HbAnchoredCard(HbInfusionCard, "in"),
            choices: [
                { holder: "materials", buttons: materials },
                {
                    holder: "itemTypes",
                    buttons: HbForgeKinds().filter((k) => infusions.some((u) => u.fits.has(k.id))).map((k) => ({
                        label: '<img src="' + k.picture + '" alt="" />',
                        title: k.label,
                        test: (u) => u.fits.has(k.id)
                    }))
                }
            ],
            sorts: [
                { id: "points", label: "Points", order: (a, b) => a.point_cost - b.point_cost || HB_BY_NAME(a, b), group: (u) => ({ name: points(u.point_cost) }) },
                { id: "name", label: "Name", order: HB_BY_NAME }
            ]
        }
    );
    // ?material=Focus Crystals (from the Magic Materials page) picks that material
    const material = new URLSearchParams(location.search).get("material");
    if (material) rows[0][materials.findIndex((m) => m.title === material || material.startsWith(m.title))]?.click();
}

async function HbAscensionPage() {
    const sources = await HbLoadSources();
    const skills = HbSkills(sources).filter((s) => s.kind === "Ascension");
    for (const s of skills) s.affinities = HbAscensionAffinities(s.id);
    const icons = { Order: "empireorder", Chaos: "empirechaos", Nature: "empirenature", Materium: "empirematter", Astral: "empirearcana", Shadow: "empireshadow" };
    WmBoard(
        HB_AFFINITIES.map((a) => [a, "<" + icons[a] + "></" + icons[a] + "> " + a]),
        skills,
        { tabsOf: (s) => s.affinities, makeCard: HbAnchoredCard(), sorts: [{ id: "name", label: "Name", order: HB_BY_NAME }] }
    );
}

function HbAmbitionsPage() {
    WmBoard([["All", "Ambitions"]], HbAmbitions(), {
        tabsOf: () => ["All"],
        makeCard: HbAnchoredCard(HbAmbitionCard, "ha"),
        sorts: [{ id: "name", label: "Name", order: HB_BY_NAME }]
    });
}

function HbGovernancePage() {
    WmBoard(
        [
            ["Rulers", "<unitruler></unitruler> Rulers"],
            ["Heroes", "<unithero></unithero> Heroes"]
        ],
        HbGovernors(),
        { tabsOf: (g) => [g.tab], makeCard: HbGovernorCard, sorts: [{ id: "name", label: "Name", order: HB_BY_NAME }] }
    );
}

// a page's cards, each with its id by its name, which a link names (AnchorId: "hs" a hero skill, a spell's source; "in" an
// infusion, a unit's origin; "hi" an item by its name and tier, HbItemAnchor, a dwelling's House Trade; "ha" an ambition,
// an ability's source: Conqueror for Summon Devastator Sphere): the first of a name only, as an Ascension skill is in each
// of its affinities' tabs, a ruler's skill in each of its trees and an infusion in a card for each kind of item its words
// differ for
function HbAnchoredCard(make = HbSkillCard, prefix = "hs", nameOf = (s) => s.name) {
    const used = new Set();
    return (s) => {
        const card = make(s);
        const id = AnchorId(prefix, nameOf(s));
        if (!used.has(id)) {
            used.add(id);
            card.id = id;
        }
        return card;
    };
}

async function HbSkillListPage() {
    const sources = await HbLoadSources();
    const skills = HbSkills(sources).filter((s) => s.kind !== "Ascension");
    const classOrder = (s) => HbClasses().findIndex(([n]) => n === s.className);
    const rulerOrder = (s) => (sources.rulers || []).findIndex((r) => r.name === s.ruler);
    const signatureOrder = (s) => {
        const i = HB_AFFINITIES.indexOf(s.heading);
        return i === -1 ? 99 : i;
    };
    const place = (s) => (s.kind === "Class" ? classOrder(s) : s.kind === "Ruler" ? rulerOrder(s) : s.kind === "Signature" ? signatureOrder(s) : 0);
    // a ruler type's own tree after its kind's shared skills, in the game's order of the types (the Giant Kings' clans)
    const typeOrder = (s) => (s.kind === "Ruler" && s.heading !== s.ruler ? 1 + (sources.rulers || []).find((r) => r.name === s.ruler).types.indexOf(s.heading) : 0);
    const byTree = (a, b) =>
        place(a) - place(b) ||
        typeOrder(a) - typeOrder(b) ||
        a.heading.localeCompare(b.heading) ||
        (a.tree_pos_y ?? 0) - (b.tree_pos_y ?? 0) ||
        (a.tree_pos_x ?? 0) - (b.tree_pos_x ?? 0) ||
        HB_BY_NAME(a, b);
    WmBoard(
        [
            ["Class", "<unithero></unithero> Class"],
            ["Ruler", "<unitruler></unitruler> Ruler"],
            // the unit panel's Signature Skill button
            ["Signature", '<img class="hb-tab-icon" src="/evolved/Icons/Interface/SignatureSkill.png" alt="" /> Signature'],
            ["Affinity", "<spellbutton></spellbutton> Affinity"],
            ["Other", "<skillpoint></skillpoint> Other"]
        ],
        skills,
        {
            tabsOf: (s) => [s.kind],
            makeCard: HbAnchoredCard(),
            choices: [
                {
                    holder: "classes",
                    buttons: HbClasses().map(([name, icon]) => ({
                        label: "<" + icon + "></" + icon + ">",
                        title: name + ": its tree, and the skills of the other tabs",
                        test: (s) => s.kind !== "Class" || s.className === name
                    }))
                },
                {
                    holder: "kinds",
                    buttons: [
                        { label: "Active", text: true, title: "Skills that give an ability to use", test: (s) => s.active },
                        { label: "Passive", text: true, title: "Skills that work by themselves", test: (s) => !s.active }
                    ]
                }
            ],
            sorts: [
                { id: "tree", label: "Tree", order: byTree, group: (s) => ({ name: s.heading }) },
                { id: "name", label: "Name", order: HB_BY_NAME }
            ]
        }
    );
}

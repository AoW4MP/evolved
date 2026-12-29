// What the Spells pages share (Strategic, Tactical, Transformations, Enchantments, Siege Projects), and Search's spell and
// siege cards. Everything comes from Data/GEN/SpellBook.json, which aow4_diff_tools/spells.py generates from the game and
// the mod. Style/spellbook.css and Data/worldmap.js go with it.

const SB_AFFINITIES = { Order: "empireorder", Chaos: "empirechaos", Nature: "empirenature", Materium: "empirematter", Astral: "empirearcana", Shadow: "empireshadow" };
// a unit class's bronze icon in Icons/Interface/DropdownIcons, as the Units menu shows it, by its icon tag. Which classes
// the Enchantments page has buttons for, and their order, are the game's (SbBoard, SpellBook.json's unit_classes)
const SB_CLASS_ICONS = {
    unitFighter: "fighter_unit",
    unitShield: "shield_unit",
    unitPolearm: "polearm_unit",
    unitShock: "shock_unit",
    unitMagicFighter: "magic_fighter",
    unitSkirmisher: "skirmisher_unit",
    unitRanged: "ranged_unit",
    unitBattleMage: "battle_mage_unit",
    unitSupport: "support_unit",
    unitScout: "scout_unit",
    unitMythic: "mythic_unit"
};
// a unit type's bronze icon there, by its icon tag. Cavalry and Merfolk aren't in the Units menu: their icons are the
// game's white ones (Icons/TML) in that bronze, as Spider's was before its page took it up. One with none shows its tag's icon
const SB_UNIT_TYPE_ICONS = {
    unitAccursed: "accursed_fiend",
    unitAnimal: "animal",
    unitCavalry: "cavalry",
    unitCelestial: "celestial",
    unitConstruct: "construct",
    unitDragon: "dragon",
    unitElemental: "elemental",
    unitEthereal: "ethereal",
    unitFey: "fey",
    unitFiend: "infernal_fiend",
    unitMerfolk: "merfolk",
    unitPlant: "plant",
    unitSpider: "spider",
    unitUmbral: "umbral_demon",
    unitUndead: "undead"
};
// where a spell's source is listed: the page, the tab and the card, which the page opens and scrolls to (AnchorId)
const SB_TAB = (s) => (s.tab ? "?type=" + s.tab + "&" : "");
const SB_SOURCE_PAGE = {
    "Ancient Wonder": (s) => "AncientWonders.html" + SB_TAB(s) + "#" + AnchorId("aw", s.name),
    Landmark: (s) => "Landmarks.html#" + AnchorId("lm", s.name),
    "Realm Trait": (s) => "RealmTraits.html#" + WmRealmSlug(s.name),
    "Hero Ambition": (s) => "HeroAmbitions.html#" + AnchorId("ha", s.name),
    "Cosmic Happening": (s) => "CosmicHappenings.html" + SB_TAB(s) + "#" + AnchorId("hp", s.name),
    "Oceanic Happening": (s) => "CosmicHappenings.html" + SB_TAB(s) + "#" + AnchorId("hp", s.name),
    Artifact: (s) => {
        const relic = jsonRelics.find((r) => r.name === s.name);
        return "Artifacts.html" + (relic ? "?type=" + ArtifactTab(relic) + "&#ar-" + relic.id : "");
    },
    // the hero skill of a ruler who ascended with a secret scroll
    "Secret Spell": (s) => "HeroSkillsList.html#" + AnchorId("hs", s.name),
    // an Ascension skill's page is Ascension's, by where the skill comes from (HeroSkillSources.json)
    "Hero Skill": (s) => {
        const skill = jsonHeroSkillsLocalized.find((h) => h.name === s.name && !jsonHeroSkillSources?.left_out?.some((o) => o.id === h.id));
        const ascension = (jsonHeroSkillSources?.skills?.[skill?.id] || []).some((f) => f.kind === "Ascension");
        return (ascension ? "HeroSkills.html" : "HeroSkillsList.html") + "#" + AnchorId("hs", s.name);
    },
    // the City Tree the building is on: the Vampire Castle's with Elder Vampire ticked (CityTrees.html's BuildingSettings)
    "City Structure": (s) => {
        const building = jsonStructureUpgrades.find((b) => b.name === s.name);
        return "CityTrees.html" + (building ? "#building=" + building.id : "");
    },
    // the Faction Traits page's card: a sub-culture's in its culture's ("Primal: Ash Sabertooth"), a clan's in its ruler
    // type's ("Storm Giant King"); a destiny trait's the Destiny Traits page's
    Culture: (s) => "FactionCreation.html?type=Cultures&#" + AnchorId("ft", s.name),
    Ruler: (s) => "FactionCreation.html?type=Rulers&#" + AnchorId("ft", s.name),
    Trait: (s) => {
        const plain = (t) => (t || "").replace(/<[^>]+>/g, "").trim();
        const trait = jsonFactionCreation2Localized.find((t) => plain(t.name) === plain(s.name));
        const tab = { form: "Form", society: "Society" }[trait?.type];
        return (trait?.type === "destiny" ? "DestinyTraits.html" : "FactionCreation.html" + (tab ? "?type=" + tab + "&" : "")) + "#" + AnchorId("ft", s.name);
    }
};

async function SbLoad() {
    return jsonSpellBook;
}

function SbAmounts(rows) {
    return rows.map(([amount, icon]) => amount + " <" + icon + "></" + icon + ">").join(" ");
}

function SbSource(s) {
    if (s.kind === "Tome") {
        const icons = (s.affinities || []).map((a) => "<" + SB_AFFINITIES[a] + "></" + SB_AFFINITIES[a] + ">").join("");
        return (
            '<a class="sb-tome" href="/evolved/HTML/Spells.html?tome=' + s.id + '" target="_blank">' +
            '<img src="/evolved/Icons/TomeIcons/' + s.icon + '.png" alt="" /><span>' + s.name + "</span></a>" +
            (s.tier ? '<span class="sb-tome-tier">Tier ' + romanize(s.tier) + "</span>" : "") +
            icons
        );
    }
    const label = s.kind === s.name || s.kind === "Magic Victory" || s.kind === "Secret Spell" ? s.name : s.kind + ": " + s.name;
    const page = SB_SOURCE_PAGE[s.kind];
    return page ? '<a href="/evolved/HTML/' + page(s) + '" target="_blank">' + label + "</a>" : "<span>" + label + "</span>";
}

function SbCard(e, type, icon) {
    const card = WmElement("div", "sb-card");
    const head = WmElement("div", "sb-head");
    head.innerHTML =
        '<img src="' + icon + '" alt="" onerror="this.remove()" />' +
        '<div class="sb-names"><div class="sb-name">' + e.name + (e.variant ? ' <span class="sb-variant">' + e.variant + "</span>" : "") + "</div>" +
        '<div class="sb-type">' + type + (e.tier ? " · Tier " + romanize(e.tier) : "") + "</div></div>";
    if (e.dlc) head.append(AddDLCTag(e.dlc));
    card.append(head);
    // its text with the game's links alone where the site has the game's (WmCardText)
    card.append(WmElement("div", "sb-text", WmCardText(e.description, (e.description || "").replaceAll("<bulletlist></bullet>", "<bulletlist>"))));
    return card;
}

// where a spell comes from, a line each. Not through WmMarkup: a name holding a status's would link it ("Tome of the
// Reaper", "Tome of Zeal", "Pirate Bond", "Wizard Tower": 22 until 2026-12-20, with the status's icon in the name)
function SbSourceList(sources) {
    return WmElement("div", "sb-sources", sources.map((s) => '<div class="sb-source">' + SbSource(s) + "</div>").join(""));
}

function SbFoot(e, facts) {
    const foot = WmElement("div", "sb-foot");
    if (e.sources.length) foot.append(SbSourceList(e.sources));
    foot.append(WmElement("div", "sb-costs", WmMarkup(facts.map((f) => "<span>" + f + "</span>").join(""))));
    return foot;
}

// A unit type a spell affects, a link as in the game: "<unitMerfolk></unitMerfolk> Merfolk". Most are abilities, linked by
// name wherever they stand; Merfolk (a race's transformation) and Fiend (a group of types) are only the game's concepts,
// which plain words don't link to, so a type's words are written as a link where they name one. Not "Tier I": its concept
// is the tier's upkeep
function SbRequisite(r) {
    const type = r.match(/^(<(unit\w+)><\/\2>\s*)(.+)$/);
    if (!type) return RequisiteIcon(r) + WmMarkup(r);
    return WmMarkup(ConceptKeyByName(type[3]) ? type[1] + "<hyperlink>" + type[3] + "</hyperlink>" : r);
}

function SbSpellCard(s) {
    const card = SbCard(s, s.type, "/evolved/Icons/" + s.icon);
    if (s.requisites.length) {
        const part = WmElement("div", "wm-part", '<div class="wm-label">Affected Unit Types</div>');
        part.append(WmElement("div", "sb-chips", s.requisites.map((r) => "<span>" + SbRequisite(r) + "</span>").join("")));
        card.append(part);
    }
    // what an enchantment does only on some terrains, which its text gives only as "based on the terrain" (Resonant
    // Weapons), folded as a summon's spawn chances: under each terrain's names its base effects, a bullet each
    const terrains = EnchantTerrainEffects(s.id);
    if (terrains.length) {
        const details = WmElement("details", "wm-story sb-chances", "<summary>Effects by terrain</summary>");
        for (const t of terrains) {
            const effects = t.effects.map((e) => "<bullet>" + e + "</bullet>").join("");
            details.append(WmElement("div", "", WmMarkup('<bulletList><span class="Test">' + t.terrain + "</span>" + effects + "</bulletList>")));
        }
        card.append(details);
    }
    if (s.units.length) {
        // a long list folds away, or it stretches the row of cards it is on
        card.append(WmUnitList(s.type.includes("Summon") ? "Summons" : "Units", s.units));
    }
    if (s.captain || s.trade) card.append(...SbCaptain(s));
    const chances = SpellSpawnChances(s.id, s.spawns, s.offers);
    if (chances) {
        const details = WmElement("details", "wm-story sb-chances", "<summary>Spawn chances</summary>");
        details.append(...chances);
        card.append(details);
    }
    if (s.requires) card.append(SbRequires(s));
    const facts = [];
    if (s.cost.length) facts.push("<b>Cost</b> " + SbAmounts(s.cost));
    if (s.op) facts.push(s.op + (s.tactical ? " <casttactical></casttactical>" : " <caststrategic></caststrategic>"));
    if (s.upkeep.length) facts.push("<b>Upkeep</b> " + SbAmounts(s.upkeep));
    // a unit enchantment's: its upkeep is added to that of each unit it is on (the game's Unit Enchantment Upkeep)
    if (s.unit_upkeep?.length) facts.push("<b>Upkeep per Unit</b> " + SbAmounts(s.unit_upkeep));
    card.append(SbFoot(s, facts));
    return card;
}

// a Pirate Dwelling's captain spell: the captain it conjures and the House Trade that unlocks it with that captain's
// dwelling (SpellBook.json's captain and trade, aow4_diff_tools' spells.py: house_trade). The captain: its dwelling, a
// link to the dwelling's card on the Free Cities page; the trait it has, with the game's text (the Gold-Cursed has none);
// the hero classes it can be. The trade: the bond it takes and its cost. What else it takes, the Pirate Bond's Conjure
// Pirate Captain, is the spell's source
function SbCaptain(s) {
    const parts = [];
    const set = s.trade && jsonFreeCities.find((c) => c.id === s.trade.dwelling);
    if (s.captain) {
        const part = WmElement("div", "wm-part", '<div class="wm-label">Captain</div>');
        if (set) {
            // its name starts with its personality's icon, outside the link as in a unit's
            const named = FreeCityName(set).match(/^\s*(<([a-z0-9]+)><\/\2>)?\s*([\s\S]*)$/i);
            const line = WmElement("div", "", WmMarkup(named[1] || ""));
            const link = WmElement("a", "", named[3]);
            link.href = "/evolved/HTML/FreeCities.html#fc-" + set.id;
            link.target = "_blank";
            line.append(" ", link);
            part.append(line);
        }
        // the trait's name over its text, which can be the game's general "Unit has:" and a list (Intimidating)
        for (const t of s.captain.traits) {
            part.append(WmElement("div", "", '<span class="wm-fc-kind">Trait</span> ' + t.name));
            part.append(WmElement("div", "", WmMarkup(t.text)));
        }
        if (s.captain.classes.length) {
            part.append(WmElement("div", "wm-fc-kind", s.captain.classes.length > 1 ? "Hero Class, one of" : "Hero Class"));
            part.append(WmElement("div", "sb-chips", s.captain.classes.map((c) => "<span>" + WmMarkup(c) + "</span>").join("")));
        }
        parts.push(part);
    }
    if (s.trade) {
        const part = WmElement("div", "wm-part", '<div class="wm-label">House Trade</div>');
        if (!s.captain && set) part.append(WmElement("div", "", WmMarkup(FreeCityName(set))));
        const facts = [];
        if (s.trade.state) facts.push('<span class="wm-fc-kind">Requires</span> ' + s.trade.state);
        if (s.trade.cost.length) facts.push('<span class="wm-fc-kind">Cost</span> ' + SbAmounts(s.trade.cost));
        part.append(WmElement("div", "", WmMarkup(facts.join(" · "))));
        parts.push(part);
    }
    return parts;
}

// what else a spell needs besides what its sources give (SpellBook.json's requires, aow4_diff_tools' spells.py: a spell
// needs all its unlock properties): a resource and what gives it, Souls for Soul Drain Ritual and Thrall Effigy (the
// maintainer, 2026-12-20: an Eldritch Sovereign has them only with a Souls tome), or with none one of some tomes, an Age
// of's Tier V tome. Each giver written as a source
function SbRequires(e) {
    const part = WmElement("div", "wm-part", '<div class="wm-label">Requires</div>');
    for (const r of e.requires) {
        const many = r.sources.length > 1;
        const head = r.name ? (r.icon ? "<" + r.icon + "></" + r.icon + "> " : "") + r.name + (many ? ", from one of:" : ", from:") : many ? "One of:" : "";
        if (head) part.append(WmElement("div", "", WmMarkup(head)));
        part.append(SbSourceList(r.sources));
    }
    return part;
}

function SbSiegeCard(p) {
    const card = SbCard(p, "<garrison></garrison> Siege Project", "/evolved/Icons/SiegeProjectIcons/" + p.icon);
    if (p.requires) card.append(SbRequires(p));
    const facts = [];
    if (p.damage) facts.push("<b>Fortification Damage</b> +" + p.damage + " <siegehealthdamage></siegehealthdamage>");
    facts.push(p.cost.length ? "<b>Cost</b> " + SbAmounts(p.cost) : "<b>No cost</b>");
    card.append(SbFoot(p, facts));
    return card;
}

// a tome's other unlocks, in the same cards
function SbUnitCard(skill) {
    const unit = findBy(jsonUnits, "id", skill.unit_slug);
    const loc = findBy(jsonUnitsLocalized, "resid", unit.resid);
    const card = SbCard({ name: loc.name, description: skill.description }, "<unit></unit> " + skill.type, "/evolved/Icons/UnitUnlockIcons/" + skill.unit_slug + ".png");
    const part = WmElement("div", "wm-part");
    part.append(WmUnits([skill.unit_slug]));
    card.append(part);
    card.append(SbFoot({ sources: [] }, ["<b>Recruit Cost</b> " + GetCostUnit(skill.unit_slug)]));
    return card;
}

function SbStructureCard(skill) {
    const structure = jsonStructureUpgrades.find((s) => s.id === skill.upgrade_slug && (s.description || s.prediction_description));
    if (!structure) return null;
    const loc = findBy(jsonStructureUpgradesLocalized, "resid", structure.resid);
    const type = "<structure></structure> " + (loc.is_sector_upgrade ? "Province Improvement" : "City Structure");
    const card = SbCard({ name: loc.name.replace(/<br>/g, ""), description: StructureDescription(loc) }, type, "/evolved/Icons/UpgradeIcons/" + loc.icon + ".png");
    card.querySelector(".sb-text").insertAdjacentHTML("beforeend", StructureHelp(loc));
    const unlocks = jsonStructurePredictions?.units?.[String(structure.resid)];
    if (unlocks) card.append(WmUnitList("Unlocks", unlocks));
    if (loc.requirement_description) card.append(WmElement("div", "wm-part", '<div class="wm-label">Requires</div>' + WmMarkup(AsBulletList(loc.requirement_description))));
    if (loc.boost_requirements) card.append(WmElement("div", "wm-part", '<div class="wm-label">Boost Requirements</div>' + WmMarkup(AsBulletList(loc.boost_requirements))));
    card.append(SbFoot({ sources: [] }, ["<b>Build Cost</b> " + loc.cost]));
    return card;
}

// a tome's skills in the game's order. It sorts the list the dump has by tier alone, with a quicksort that doesn't keep the
// order of equals (Delphi's TList.Sort: the pivot is the middle one): nothing else gave the order of the tomes compared
function SbGameOrder(skills) {
    const list = [...skills];
    const tier = (skill) => skill.tier || 0;
    const sort = (left, right) => {
        if (left >= right) return;
        const pivot = tier(list[(left + right) >> 1]);
        let i = left;
        let j = right;
        while (i <= j) {
            while (tier(list[i]) < pivot) i++;
            while (tier(list[j]) > pivot) j--;
            if (i <= j) {
                [list[i], list[j]] = [list[j], list[i]];
                i++;
                j--;
            }
        }
        sort(left, j);
        sort(i, right);
    };
    sort(0, list.length - 1);
    return list;
}

// all a tome unlocks, by tier as in the game, by what the game says comes from it: which of a spell's versions, and what
// its skills have no link to. Each with its card or cards (a spell's versions). On its page the tome, its tier and its DLC
// are said already
function SbTomeSkills(tome) {
    const fromTome = (e) => e.sources.some((s) => s.kind === "Tome" && s.id === tome.id);
    const spells = jsonSpellBook.spells.filter(fromTome);
    const siege = jsonSpellBook.siege.filter(fromTome);
    const shown = new Set();
    const skills = [];
    const add = (skill, list, makeCard) => {
        const cards = [];
        for (const e of list) {
            if (shown.has(e)) continue;
            shown.add(e);
            cards.push(makeCard({ ...e, tier: null, dlc: null, sources: [] }));
        }
        if (cards.length) skills.push({ ...skill, cards });
    };
    for (const skill of SbGameOrder(tome.skills || [])) {
        const named = (e) => e.id === skill.spell_slug || e.id === skill.siege_project_slug || e.name === skill.name;
        // a skill standing for several spells, one per choice the player makes: Pirate Bond's Conjure Pirate Captain is a
        // Conjure … Captain per captain. Its tome's spells with its first and last word and as many words
        const words = skill.name.split(" ");
        const family = (e) => {
            const w = e.name.split(" ");
            return !skill.spell_slug && w.length === words.length && w[0] === words[0] && w.at(-1) === words.at(-1);
        };
        if (skill.unit_slug) skills.push({ ...skill, cards: [SbUnitCard(skill)] });
        else if (skill.upgrade_slug) {
            const card = SbStructureCard(skill);
            if (card) skills.push({ ...skill, cards: [card] });
        } else if (siege.some(named)) add(skill, siege.filter(named), SbSiegeCard);
        else if (spells.some(named)) add(skill, spells.filter(named), SbSpellCard);
        else if (spells.some(family)) add(skill, spells.filter(family), SbSpellCard);
        else if (!jsonSpellBook.left_out.some((e) => e.name === skill.name)) {
            // an Empire Bonus (Mentorship, Dragon Infusion), with the skill's own icon (TomeExtras.json)
            const type = skill.type.includes("Empire Bonus") ? "<empire></empire> Empire Bonus" : skill.type;
            const icon = TomeExtra(tome).skill_icons?.[skill.name];
            const card = SbCard({ name: skill.name, description: skill.description }, type, icon ? "/evolved/Icons/TomeSkillIcons/" + icon + ".png" : "");
            skills.push({ ...skill, cards: [card] });
        }
    }
    for (const e of spells) add({ name: e.name, tier: tome.tier, type: e.type }, [e], SbSpellCard);
    for (const e of siege) add({ name: e.name, tier: tome.tier, type: "Siege Project" }, [e], SbSiegeCard);
    return skills.sort((a, b) => (a.tier || 0) - (b.tier || 0));
}

// the frame the game gives a skill of a kind (TomeOfWondersScreen.xaml); an enchantment's for a unit and anything else
function SbSkillFrame(type) {
    if (/Summon/.test(type)) return "summon";
    if (/Transformation/.test(type)) return "transformation";
    if (/Unit Enchantment/.test(type) || !/cast(strategic|tactical)/.test(type)) return "enchantment";
    return type.includes("casttactical") ? "tactical" : "strategic";
}

// the scroll's medallions, as in the game: a skill's card when the mouse is on it
function SbTomeMedallions(skills, holder) {
    holder.closest(".tome-scroll").hidden = !skills.length;
    for (const skill of skills) {
        const icon = skill.cards[0].querySelector(".sb-head > img")?.getAttribute("src");
        const medallion = WmElement(
            "div",
            "tome-skill",
            '<span class="tome-medallion"><img src="/evolved/Icons/Interface/Tome/frame_' + SbSkillFrame(skill.type) + '.png" alt="" />' +
                (icon ? '<img class="tome-skill-icon" src="' + icon + '" alt="" onerror="this.remove()" />' : "") +
                '<span class="tome-skill-tier">' + romanize(skill.tier || 1) + "</span></span>" +
                '<span class="tome-skill-name">' + skill.name + "</span>"
        );
        const tip = document.createElement("span");
        // several cards side by side, three to a row (.sb-tip-grid): Pirate Bond's six captains and the Architect's six
        // Conjure Elementals, one under another, ran past the screen (the maintainer, 2026-12-20)
        if (skill.cards.length > 2) {
            const grid = WmElement("div", "sb-tip-grid");
            grid.append(...skill.cards);
            tip.append(grid);
        } else tip.append(...skill.cards);
        LazyImages(tip);
        addTooltipListeners(medallion, tip);
        holder.append(medallion);
    }
}

// a tome's own page: its affinity's for a tome of one affinity, Dual Tomes for one of two (each affinity's page lists it too,
// as GetAllTomesWithAffinity has it), the Culture page for a culture's and General Research, Dwelling Tomes for a pact (the
// game's kinds, TomeExtras.json)
const SB_TOME_PAGES = { empirearcana: "AstralTomes", empirechaos: "ChaosTomes", empirematter: "MateriumTomes", empirenature: "NatureTomes", empireorder: "OrderTomes", empireshadow: "ShadowTomes" };
function SbTomePage(t) {
    const { kind, culture } = TomeExtra(t);
    if (kind === "Pact") return "/evolved/HTML/DwellingTomes.html?type=" + t.id + "&";
    if (kind === "General") return "/evolved/HTML/GeneralCultureTomes.html#culture=" + t.id;
    if (kind === "Culture") return "/evolved/HTML/GeneralCultureTomes.html#culture=" + CultureKey(culture) + "&sub=" + t.id;
    const page = t.affinities.includes("2 ") ? SB_TOME_PAGES[t.affinities.match(/<(empire\w+)>/)[1]] : "DualTomes";
    return "/evolved/HTML/" + page + ".html?type=" + t.id + "&";
}

// what a tome is: its affinity pips (a pip per point, as on its page: "2 <empireorder></empireorder> ..." is two; not
// the Tome of the Cosmos' Reputation) and "Tome", a culture's or a pact's
function SbTomeType(t) {
    const { kind } = TomeExtra(t);
    if (kind === "Pact") return "Dwelling Pact";
    if (kind === "Culture") return "Culture Tome";
    if (!t.affinities) return "Tome";
    const pips = t.affinities
        .split(", ")
        .filter((a) => a && !a.includes("reputa"))
        .map((a) => a.split(" ")[1].repeat(a.split(" ")[0]))
        .join("");
    return pips + " Tome";
}

// a tome as Search shows it: its name a link to its page, what it is and its tier, its text (the game's links only, as on
// its page), and what it unlocks in the game's order (SbTomeSkills), each with its card or cards on hover
function SbTomeCard(t) {
    const card = SbCard({ name: '<a href="' + SbTomePage(t) + '" target="_blank">' + t.name + "</a>", tier: t.tier, dlc: t.dlc }, SbTomeType(t), "/evolved/Icons/TomeIcons/" + t.icon + ".png");
    card.querySelector(".sb-text").innerHTML = AddTagIconsForStatusEffects(t.gameplay_description || "", true);
    const skills = SbTomeSkills(t);
    if (skills.length) {
        const things = skills.map((s) => ({ name: s.name, icon: s.cards[0].querySelector(".sb-head > img")?.getAttribute("src"), card: () => s.cards }));
        card.append(WmThingList("Skills", things, { sorted: false, fold: false }));
    }
    return card;
}

// a spell's or siege project's own page
function SbShowCards(cards, divID) {
    const grid = WmElement("div", "sb-cards" + (cards.length === 1 ? " sb-single" : ""));
    grid.append(...cards);
    document.getElementById(divID).append(grid);
}

// a spell's place in a tab sorted by tier
function SbGroup(e) {
    if (e.tier) return { rank: e.tier, name: "Tier " + romanize(e.tier) + " Tomes" };
    return e.sources.some((s) => s.kind === "Tome") ? { rank: 10, name: "Culture and special tomes" } : { rank: 11, name: "Not from a tome" };
}

function SbCost(e) {
    return e.cost.reduce((sum, [amount]) => sum + amount, 0);
}

// the classes a spell's Affected Unit Types name ("<unitShield></unitShield> Shield Unit"), by their icon tag. None: it
// is for a kind of unit of any class (Animal, Tier I), or for any unit
function SbClasses(e) {
    return (e.requisites || []).map((r) => r.match(/^<(unit\w+)><\/\1>\s*.+ Unit$/)?.[1]).filter(Boolean);
}

// the unit types a spell's Affected Unit Types name, the others with an icon tag ("<unitAnimal></unitAnimal> Animal"):
// [tag, name]. Not Magic Origin, Tier I or Units that Evolve, which are no type and have none
function SbTypes(e) {
    return (e.requisites || [])
        .map((r) => r.match(/^<(unit\w+)><\/\1>\s*(.+)$/))
        .filter((m) => m && !/ Unit$/.test(m[2]))
        .map((m) => [m[1], m[2]]);
}

// tabs: [[id, label (HTML)]]. tabsOf: the tabs a thing is on. A thing on two tabs has a card on each. The search and the
// affinity buttons work across all tabs, whose counts follow (WmBoard). units: a button per unit class (in #classes) and
// per unit type the things name (in #types), each keeping what names it among its Affected Unit Types: Empowered Beasts
// is under Animal, not under a class. The classes in the game's army order (unit_classes: Mythic, Shield, Shock...)
function SbBoard(tabs, items, tabsOf, makeCard, { units = false } = {}) {
    const byName = (a, b) => a.name.localeCompare(b.name);
    const icon = (tag) => "<" + tag + "></" + tag + ">";
    const bronze = (file) => '<img class="wm-choice-unit" src="/evolved/Icons/Interface/DropdownIcons/' + file + '.png" alt="" />';
    const affinities = Object.entries(SB_AFFINITIES).map(([name, tag]) => ({
        label: icon(tag),
        title: name,
        test: (e) => (e.affinities || []).includes(name)
    }));
    const choices = [{ holder: "affinities", buttons: affinities }];
    if (units) {
        const classes = new Set(items.flatMap(SbClasses));
        choices.push({
            holder: "classes",
            buttons: jsonSpellBook.unit_classes
                .filter((c) => classes.has(c.tag))
                .map(({ tag, name }) => ({
                    label: SB_CLASS_ICONS[tag] ? bronze(SB_CLASS_ICONS[tag]) : icon(tag),
                    title: name + "s",
                    test: (e) => SbClasses(e).includes(tag)
                }))
        });
        const types = new Map(items.flatMap(SbTypes));
        choices.push({
            holder: "types",
            buttons: [...types]
                .sort((a, b) => a[1].localeCompare(b[1]))
                .map(([tag, name]) => ({
                    label: SB_UNIT_TYPE_ICONS[tag] ? bronze(SB_UNIT_TYPE_ICONS[tag]) : icon(tag),
                    title: name,
                    test: (e) => SbTypes(e).some(([t]) => t === tag)
                }))
        });
    }
    WmBoard(tabs, items, {
        tabsOf,
        makeCard,
        choices,
        sorts: [
            { id: "tier", label: "Tier", order: (a, b) => SbGroup(a).rank - SbGroup(b).rank || byName(a, b), group: SbGroup },
            { id: "name", label: "Name", order: byName },
            { id: "cost", label: "Cost", order: (a, b) => SbCost(a) - SbCost(b) || byName(a, b) }
        ]
    });
}

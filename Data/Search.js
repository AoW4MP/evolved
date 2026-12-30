// Spells, siege projects and the world map's sites come from the files their own pages read, made from the game and the mod
// (aow4_diff_tools: spells.py, ancientwonders.py, magicmaterials.py, worldmap.py); so do the cards shown for them. So do the
// hero skills, equipment, infusions, ambitions and governors: the Heroes pages' things (Data/heroes.js), what no one can
// get left out; and the artifacts, traits, prophecies, ruler types and cultures of the Empire pages (Data/empire.js). The
// tomes are the dump's, with a card of their own (SbTomeCard); the realm traits and status effects their pages' (Realm
// Traits: Data/worldmap.js, Status Effects: Data/abilities.js), only those a player meets. A passive is found with the units
// and heroes' things that have it, but for the few only a culture's heroes have (AbCulturePassives)
let searchBooks = null;

async function LoadSearchBooks() {
    const read = (name) => fetch("/evolved/Data/GEN/" + name + ".json").then((res) => res.json());
    const [book, infestations, landmarks, happenings, realm, , , heroSources] = await Promise.all([
        SbLoad(),
        read("Infestations"),
        read("Landmarks"),
        read("Happenings"),
        read("RealmTraits"),
        AncientWondersPage.Load(),
        MagicMaterialsPage.Load(),
        HbLoadSources(),
        HbLoadItemSources()
    ]);
    // which status effects a player meets; what has each is found when its card is first drawn (Data/abilities.js)
    await AbLoad();
    // the dump's DLC, as the books' own (a trailing space in the dump)
    const withDlc = (list) => list.map((e) => ({ ...e, dlc: (e.DLC || "").trim() || null }));
    searchBooks = {
        spells: book.spells,
        siege: book.siege,
        infestations: infestations.infestations,
        landmarks: landmarks.landmarks,
        happenings: happenings.happenings,
        wonders: AncientWondersPage.All(),
        materials: MagicMaterialsPage.All(),
        heroSkills: withDlc(HbSkills(heroSources)),
        heroItems: withDlc(HbItems()),
        infusions: withDlc(HbInfusions()),
        ambitions: withDlc(HbAmbitions()),
        governors: HbGovernors(),
        artifacts: EmArtifacts(),
        factionTraits: EmFactionThings(),
        tomes: withDlc(jsonTomesLocalized.filter((t) => t.id)),
        realmTraits: realm.traits.map((t) => ({ ...t, categoryEntry: realm.categories.find((c) => c.key === t.category), exclusiveLabel: realm.exclusive_label })),
        statuses: AbStatuses(),
        passives: AbCulturePassives()
    };
}

// the names and texts of the abilities a hero skill, item or infusion gives
function SearchAbilities(slugs) {
    return (slugs || []).map((a) => {
        const ability = HbAbilityOf(a.slug);
        return ability ? [ability.name, ability.description, (ability.modifiers || []).map((m) => [m.name, m.description])] : [];
    });
}

// a thing's text, as words: without links, icons and other markup
function SearchWords(parts) {
    return parts
        .flat(Infinity)
        .filter(Boolean)
        .join(" ")
        .replace(/\[\/?[^\]]*\]|<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .toUpperCase();
}

const SEARCH_WORDS = {
    spells: (e) => [e.name, e.variant, e.type, e.description, e.requisites, e.units, e.sources.map((s) => s.name)],
    siege: (e) => [e.name, e.description, e.sources.map((s) => s.name)],
    infestations: (e) => [e.name, e.tier, e.description, e.lore, e.pools.map((p) => [p.label, p.units, p.others])],
    landmarks: (e) => [e.name, e.lore, e.adjacent, e.city, e.enchantments.map((x) => [x.name, x.description]), e.units],
    happenings: (e) => [e.name, e.category, e.sub, e.description, e.story?.text, e.story?.options, e.events?.map((v) => [v.text, v.options.map((o) => o.text)]), e.units],
    wonders: (e) => [e.name, e.tier, e.description, e.lore, e.units, e.stories.map((s) => [s.title, s.names])],
    materials: (e) => [e.name, e.description, e.lore, e.combat?.name, e.combat?.description, e.set?.name, e.set?.category, e.set?.description],
    heroSkills: (e) => [e.name, e.description, e.heading, e.keptTo, e.className, e.ruler, SearchAbilities(e.abilities), e.from.map((f) => f.name)],
    heroItems: (e) => [e.name, e.description, HB_SLOTS[e.slot], SearchAbilities(e.ability_slugs), HbItemSourceLines(e)],
    infusions: (e) => [e.name, e.description, e.kind, SearchAbilities(e.abilities), (e.unlock_requirements || []).map((r) => r.token_name)],
    ambitions: (e) => [e.name, e.screen_description, e.ambitions.map((g) => [g.screen_description, g.reward_properties.map((r) => [r.name, AmbitionRewardText(r)])])],
    governors: (e) => [e.name, e.variant, e.tab, e.level_data.map((l) => l.effect_description)],
    artifacts: (e) => [e.name, e.description, e.lore, (e.properties || []).map((p) => [p.name, p.text]), e.sources.map((s) => [s.name, s.realm_trait, s.story]), e.spells.map((id) => jsonSpellBook.spells.find((x) => x.id === id)?.name), e.units],
    factionTraits: (e) => EmFactionWords(e),
    // a tome by what its card shows, its skills' names too ("ignite" finds the Tome of Pyromancy); not its lore, which the
    // card doesn't show ("burning" found the Tome of Exaltation by "the burning flame of your wrath")
    tomes: (e) => [e.name, SbTomeType(e), e.gameplay_description, (e.skills || []).map((s) => s.name)],
    realmTraits: (e) => [e.name, e.categoryEntry?.name, e.subcategory, e.complexity, e.description, e.exclusive],
    statuses: (e) => [AbName(e), e.description, e.kinds.map((k) => k + " Status Effect")],
    passives: (e) => [AbName(e), e.description, e.given_by.map((s) => s.name)]
};

function returnFromBook(book, fieldToSearch) {
    if (!fieldToSearch) return [];
    if (DLCCheck(fieldToSearch)) return searchBooks[book].filter((e) => e.dlc === fieldToSearch.toUpperCase());
    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    return searchBooks[book].filter((e) => SearchWords(SEARCH_WORDS[book](e)).includes(search));
}

// a tab of results from a book, its cards in a grid when small
function ShowFromBook(title, list, makeCard, grid) {
    if (list.length === 0) return;
    SetCollapsibleButtonsAndDivs(title, list, "searchBook");
    const holder = document.getElementById(title);
    const cards = list.map(makeCard);
    if (grid) {
        const cardsHolder = WmElement("div", "sb-cards");
        cardsHolder.append(...cards);
        holder.append(cardsHolder);
    } else {
        holder.append(...cards);
    }
    LazyImages(holder);
}

// the switches, by their code in a search's address (?f=): one per section of the menu (Units, Tomes, Spells, World Map,
// Heroes, Empire, Abilities), each for all its tabs of results, and what a unit is found by
const filterMap = {
    unitsCheck: "u",
    tomesCheck: "t",
    spellsCheck: "s",
    worldMapCheck: "wm",
    heroesCheck: "h",
    empireCheck: "e",
    abilitiesCheck: "ab",
    namesCheck: "un",
    abilityNamesCheck: "an",
    abilityDescriptionCheck: "ad",
    resistancesCheck: "r"
};
// Until 2026-11-26 a switch per kind of result: an old link's code turns on the section that kind is in now. Passives &
// Types ("p") is gone: a unit's passives (its type among them) are always searched with its abilities
const OLD_FILTER_CODES = { sg: "s", ws: "wm", ch: "wm", rt: "wm", cs: "wm", hs: "h", hi: "h", ha: "h", hg: "h", i: "h", ft: "e", et: "e", ar: "e", se: "ab" };

const input = document.getElementById("searchInput");
const output = document.getElementById("searchOutput");
const result = document.getElementById("searchResult");

// The DLC icons over the search box, one per DLC in dlcMap: drawn as soon as this file loads, not once the page's data
// is in (they came about a second late). A search asked for before that waits for it (searchData)
let searchWaiting = null;

function SearchDlcButtons() {
    const row = document.getElementById("dlcButtonRow");
    if (!row || row.children.length) return;
    for (const key in dlcMap) {
        const button = document.createElement("button");
        button.className = "dlc-button";
        button.id = key;
        // a tag the stylesheet draws as the DLC's icon
        button.append(document.createElement(key));
        button.onclick = () => {
            input.value = key;
            searchData();
        };
        row.append(button);
    }
}
SearchDlcButtons();
// their names, the game's, once its texts are in
function SearchDlcNames() {
    for (const button of document.querySelectorAll("#dlcButtonRow .dlc-button")) button.title = DlcText(button.id);
}

// the sections searched
const unitsChecked = document.getElementById("unitsCheck");
const tomesChecked = document.getElementById("tomesCheck");
const spellsChecked = document.getElementById("spellsCheck");
const worldMapChecked = document.getElementById("worldMapCheck");
const heroesChecked = document.getElementById("heroesCheck");
const empireChecked = document.getElementById("empireCheck");
const abilitiesChecked = document.getElementById("abilitiesCheck");
// what a unit is found by
const namesChecked = document.getElementById("namesCheck");
const abilityNamesChecked = document.getElementById("abilityNamesCheck");
const abilityDescriptionChecked = document.getElementById("abilityDescriptionCheck");
const resistancesChecked = document.getElementById("resistancesCheck");

function normalizeText(str) {
    return Sanitize(str || "").toUpperCase();
}

function matches(text, keyword) {
    return normalizeText(text).includes(keyword);
}

function isInArray(array, search) {
    return array.indexOf(search) >= 0;
}

async function rememberSearch() {
    // filter settings
    const rawSearch = window.location.search.replace(/&amp;/g, "&");
    let params = new URLSearchParams(rawSearch);
    const filters = (params.get("f") || "").split(",").map((code) => OLD_FILTER_CODES[code] || code);
    if (params.get("f")) {
        for (const [id, code] of Object.entries(filterMap)) {
            const el = document.getElementById(id);
            if (el) el.checked = filters.includes(code);
        }
    }
    // restore keyword too, if you have it
    const keyword = params.get("q") || "";
    if (keyword != "") {
        input.value = keyword;
        searchData(searchKeyword);
    }
}

function getActiveFilters() {
    const active = [];
    for (const [id, code] of Object.entries(filterMap)) {
        const el = document.getElementById(id);
        if (el && el.checked) active.push(code);
    }
    return active.join(",");
}

function searchData(keywords) {
    if (!searchBooks) {
        searchWaiting = keywords ?? input.value;
        result.textContent = "Loading…";
        return;
    }
    result.textContent = "";
    let filter = "";

    output.innerHTML = "";
    if (keywords != undefined) {
        filter = keywords.toUpperCase();
    } else {
        filter = input.value.toUpperCase();
        keywords = input.value;
    }

    let test = filter;
    searchAll(test);
    let currenturl = window.location.href.split("?")[0];

    const params = new URLSearchParams();
    params.set("q", keywords);
    params.set("f", getActiveFilters()); // f = filters
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", newUrl);

    // the links' tooltips, once the cards drawn after a wait of their own (structures', Empire Tree's) are in
    setTimeout(HandleExtraTooltips);
}

// a unit no player meets: one nothing in the game fields, or one kept out by hand (UnitExtras.json's unused,
// aow4_diff_tools' unitextras.py: the Siege Trebuchet, the Siege Vehicle Ballista...; by hand the maintainer's unused
// warships, the Townsman and the Fracture, whose list was here until 2026-12-29), or one
// with the "DEPRECATED UNIT!" passive (AbilityExtras.json's deprecated: the class base units, the old Naga units, Elya...)
function depCheckResID(resid) {
    if ((jsonUnitExtras[resid] || {}).unused) return true;
    let unit = findBy(jsonUnitsLocalized, "resid", resid);
    if (unit != undefined) {
        for (let l = 0; l < unit.primary_passives.length; l++) {
            if (jsonAbilityExtras.deprecated.some((p) => p.slug === unit.primary_passives[l].slug)) {
                return true;
            }
        }
    }
    return false;
}

function DLCCheck(fieldToSearch) {
    return fieldToSearch.toUpperCase() in dlcMap;
}

function DLCAdd(jsonLookup, DLC, type, toArray, depCheck = false) {
    const results = new Set();
    for (const unit of jsonLookup) {
        if ("DLC" in unit) {
            if (unit.DLC.indexOf(DLC) != -1) {
                if (depCheck == true) {
                    if (!depCheckResID(unit.resid)) {
                        if (type == null) {
                            results.add(unit);
                        } else {
                            results.add(unit[type]);
                        }
                    }
                } else {
                    if (type == null) {
                        results.add(unit);
                    } else {
                        results.add(unit[type]);
                    }
                }
            }
        }
    }
    if (toArray) {
        return Array.from(results);
    } else {
        return results;
    }
}

function returnUnitList(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.toLowerCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonUnits, fieldToSearch, "id", false, (depCheck = true));
    }

    // --- Name-based search ---

    for (const unit of jsonUnitsLocalized) {
        const enUnit = findBy(jsonUnits, "resid", unit.resid);
        if (namesChecked.checked) {
            if (unit.name.toLowerCase().includes(search) && !depCheckResID(unit.resid)) {
                let entry;

                if (unit.sub_culture_name && HasSubculture(enUnit)) {
                    entry = `${enUnit.id},${enUnit.sub_culture_name}`;
                } else {
                    entry = enUnit.id;
                }
                results.add(entry);
            }
        }

        // a unit's own Protections, Weaknesses and Immunities, by the game's names ("Frost Protection", "Fire Weakness"):
        // the dump's slugs say "resistance" ("Frost_resistance_4"), which no text of the game does any more
        if (resistancesChecked.checked) {
            if (Array.isArray(unit.resistances)) {
                for (const resistance of unit.resistances) {
                    const name = HbPlain(abilityMap[resistance.slug]?.name) || resistance.slug.replaceAll("_", " ");
                    if (name.toLowerCase().includes(search) && !depCheckResID(unit.resid)) {
                        let entry;
                        if (unit.sub_culture_name && HasSubculture(enUnit)) {
                            entry = `${enUnit.id},${enUnit.sub_culture_name}`;
                        } else {
                            entry = enUnit.id;
                        }
                        results.add(entry);
                    }
                }
            }
        }
    }
    return results;
}

function returnEmpireTreeList(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const results = new Set();

    if (DLCCheck(fieldToSearch)) {
        return DLCAdd(jsonEmpire, fieldToSearch, "id", true);
    }

    for (const spell of jsonEmpireLocalized) {
        const name = spell.name?.toUpperCase() || "";
        const description = Sanitize(spell.description || "").toUpperCase();

        if (name.includes(search) || description.includes(search)) {
            const spellEN = findBy(jsonEmpire, "icon", spell.icon);
            results.add(spellEN.id);
        }
    }

    return Array.from(results);
}

function Sanitize(string) {
    // and a link with its target: '<hyperlink data-global="…">'
    string = string.replace(/<\/?hyperlink\b[^>]*>/g, "");
    return string;
}

// the structures found, by resid (the dump's ids aren't unique). Those of one id with the same card are shown once (the
// Architects' Monuments, one per affinity); with another text or owner each has its own, as in the City Tree (the three
// Oathsworn Paragon Quarters, of which only Strife's showed until 2026-12-29).
// What no player can get is left out: StructurePredictions.json's unobtainable, from aow4_diff_tools' citytree.py (the
// Focus Crystals, Rooms of Recall and Wood Conjurer the game switches off, the Hero Cap buildings, the Woodworker...)
function returnStructure(fieldToSearch) {
    if (!fieldToSearch) return [];

    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();
    const unobtainable = jsonStructurePredictions?.unobtainable || {};
    const results = new Map();
    const sharedIds = new Map();
    for (const { id } of jsonStructureUpgrades) sharedIds.set(id, (sharedIds.get(id) || 0) + 1);
    const add = (structEN) => {
        if (!structEN || String(structEN.resid) in unobtainable) return;
        let key = structEN.id;
        if (sharedIds.get(key) > 1) {
            const loc = findBy(jsonStructureUpgradesLocalized, "resid", structEN.resid);
            key += StructureText(loc) + StructureOwner(loc) + loc.cost;
        }
        if (!results.has(key)) results.set(key, structEN.resid);
    };

    if (DLCCheck(fieldToSearch)) {
        DLCAdd(jsonStructureUpgrades, fieldToSearch, null, true).forEach(add);
        return Array.from(results.values());
    }

    const checkAndAdd = (struct, text) => {
        if (text && text.toUpperCase().includes(search)) add(findBy(jsonStructureUpgrades, "resid", struct.resid));
    };

    for (const struct of jsonStructureUpgradesLocalized) {
        // Name check
        checkAndAdd(struct, struct.name);
        checkAndAdd(struct, struct.owner); // the Throne's, "Throne City"
        checkAndAdd(struct, Sanitize(struct.description || ""));
        checkAndAdd(struct, Sanitize(struct.prediction_description || ""));
    }
    return Array.from(results.values());
}

function searchAll(keyword) {
    var i, textvalue, j, l;

    var fields = keyword.split("+", 3);
    let listSet = new Set();

    // return all DLC stuff

    const listMatchingUnitAbilities = GetAllMatchingAbilities(fields[0]);

    if (unitsChecked.checked) {
        listSet = returnUnitList(fields[0]);
        listSet = returnAbilitiesUnits(fields[0], listSet, listMatchingUnitAbilities);
    }
    let list = Array.from(listSet);

    let listStructures = worldMapChecked.checked ? returnStructure(fields[0]) : "";
    let listEmpireTree = empireChecked.checked ? returnEmpireTreeList(fields[0]) : "";

    var buttonHolder = document.getElementById("buttonHolder");

    buttonHolder.innerHTML = "";
    var dataHolder = document.getElementById("dataHolder");
    dataHolder.innerHTML = "";
    list.sort((a, b) => {
        if (a.toLowerCase() < b.toLowerCase()) return -1;
        if (a.toLowerCase() > b.toLowerCase()) return 1;
        return 0;
    });

    if (list.length > 0) {
        SetCollapsibleButtonsAndDivs("Units", list, "unit");
        SetButtonsAndDivs(list, "Units" + "-button", "searchUnit");
    }
    if (tomesChecked.checked) ShowFromBook("Tomes", returnFromBook("tomes", fields[0]), SbTomeCard, true);
    if (spellsChecked.checked) {
        ShowFromBook("Spells", returnFromBook("spells", fields[0]), SbSpellCard, true);
        ShowFromBook("Siege Projects", returnFromBook("siege", fields[0]), SbSiegeCard, true);
    }
    if (abilitiesChecked.checked) {
        ShowFromBook("Passives", returnFromBook("passives", fields[0]), AbPassiveCard, true);
        ShowFromBook("Status Effects", returnFromBook("statuses", fields[0]), AbStatusCard, true);
    }
    if (listStructures.length > 0) {
        SetCollapsibleButtonsAndDivs("Structures", listStructures, "searchStruct");
    }
    if (worldMapChecked.checked) {
        ShowFromBook("Ancient Wonders", returnFromBook("wonders", fields[0]), AncientWondersPage.Card);
        ShowFromBook("Landmarks", returnFromBook("landmarks", fields[0]), WmLandmark);
        ShowFromBook("Infestations", returnFromBook("infestations", fields[0]), WmInfestation);
        ShowFromBook("Magic Materials", returnFromBook("materials", fields[0]), MagicMaterialsPage.Card);
    }
    if (worldMapChecked.checked) {
        ShowFromBook("Happenings", returnFromBook("happenings", fields[0]), WmHappening);
    }
    if (worldMapChecked.checked) {
        ShowFromBook("Realm Traits", returnFromBook("realmTraits", fields[0]), (t) => WmRealmTrait(t, t.exclusiveLabel, { category: t.categoryEntry }), true);
    }
    if (heroesChecked.checked) {
        ShowFromBook("Hero Skills", returnFromBook("heroSkills", fields[0]), HbSkillCard, true);
        ShowFromBook("Hero Equipment", returnFromBook("heroItems", fields[0]), HbItemCard, true);
        ShowFromBook("Item Forge Infusions", returnFromBook("infusions", fields[0]), HbInfusionCard, true);
    }
    if (listEmpireTree.length > 0) {
        SetCollapsibleButtonsAndDivs("Empire Tree", listEmpireTree, "searchEmpire");
    }
    if (empireChecked.checked) {
        ShowFromBook("Artifacts/Secret Spells", returnFromBook("artifacts", fields[0]), EmArtifactCard, true);
        ShowFromBook("Faction Traits", returnFromBook("factionTraits", fields[0]), EmFactionCard, true);
    }
    if (heroesChecked.checked) {
        ShowFromBook("Hero Ambitions", returnFromBook("ambitions", fields[0]), HbAmbitionCard, true);
        ShowFromBook("Hero Governance", returnFromBook("governors", fields[0]), HbGovernorCard, true);
    }

    SetLevelUpStuff();
    SetCollapsibleStuff();
    DrawCards(dataHolder.children);
}

function GetAllMatchingAbilities(fieldToSearch) {
    let abilitiesList = new Set();
    const search = fieldToSearch.replaceAll("_", " ").toUpperCase();

    for (const ability of jsonUnitAbilitiesLocalized) {
        const matches = (text) => text && text.toUpperCase().includes(search);

        if (abilityNamesChecked.checked && matches(ability.name)) {
            abilitiesList.add(ability.slug);
        }
        if (abilityDescriptionChecked.checked && matches(ability.description)) {
            abilitiesList.add(ability.slug);
        }

        if (abilityDescriptionChecked.checked && Array.isArray(ability.modifiers)) {
            for (const mod of ability.modifiers) {
                if (matches(mod.description) || matches(mod.name)) {
                    abilitiesList.add(ability.slug);
                    break; // stop early if already matched
                }
            }
        }
    }
    return abilitiesList;
}

function returnAbilitiesUnits(fieldToSearch, unitSetToCheckTo, allMatchedAbilitiesList) {
    let returnList = new Set();
    for (const slug of allMatchedAbilitiesList) {
        findUnitWithAbility(slug, returnList);
    }

    for (const unit of returnList) {
        unitSetToCheckTo.add(unit);
    }

    return unitSetToCheckTo;
}

function findUnitWithAbility(ability, results) {
    for (const unit of jsonUnitsLocalized) {
        const enUnit = findBy(jsonUnits, "resid", unit.resid);
        // its abilities and passives, its type among them (Undead, Animal)
        const checkSources = [...(unit.abilities || []), ...(unit.primary_passives || []), ...(unit.secondary_passives || [])];

        if (checkSources.some((source) => source.slug === ability) && !depCheckResID(unit.resid)) {
            const entry =
                unit.sub_culture_name && HasSubculture(enUnit)
                    ? `${enUnit.id},${enUnit.sub_culture_name}`
                    : enUnit.id;

            results.add(entry);
        }
    }
}

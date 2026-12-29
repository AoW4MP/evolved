function cleanTranslation(text) {
    if (!text) return text;

    return (
        text
            // Remove ^fa{[1]}fn{[2]} style markers
            .replace(/\^fa\{\[\d+\]\}fn\{\[\d+\]\}/g, "")
            // Remove any ^ followed by a single letter (e.g. ^m, ^N, ^a)
            .replace(/\^[a-zA-Z]/g, "")
            // Clean up leftover spaces
            .trim()
    );
}

// a spell's icon (a dump entry: Spells.json's, either language), as aow4_diff_tools' spells.py chose it in SpellBook.json:
// the game's, or a capture in Icons/SummonIcons of the unit the game draws in its place (a summon spell with one unit,
// whose icon isn't art made for it: Summon Zealot's is the Pantheon's Berserker's Greataxe). Spells sharing an id have one
// icon. One the book leaves out has the dump's icon, else a capture under its id. Upstream's hand list of the dump icons
// to pass over (incorrectIconOverrideList, 11 spells; the Faction Creator's tome lists never matched it) gave way to it
// on 2026-12-19
let spellIconsById;
function SpellIconSrc(spell) {
    if (!spellIconsById && window.jsonSpellBook) spellIconsById = new Map(jsonSpellBook.spells.map((s) => [s.id, s.icon]));
    const icon = spellIconsById?.get(spell.id);
    if (icon) return "/evolved/Icons/" + icon;
    return spell.icon ? "/evolved/Icons/SpellIcons/" + spell.icon + ".png" : "/evolved/Icons/SummonIcons/" + spell.id + ".png";
}

// a file, asked for again when it doesn't arrive (after 0.4s, then 1.5s): without one of them no page can be drawn, and a
// moment's break in a visitor's connection left it empty (2026-12-29)
async function fetchAgain(filePath) {
    for (const wait of [400, 1500, 0]) {
        try {
            const response = await fetch(filePath);
            if (response.ok) return response;
            if (!wait) throw new Error(`${filePath}: ${response.status}`);
        } catch (error) {
            if (!wait) throw error;
        }
        await new Promise((next) => setTimeout(next, wait));
    }
}

function fetchJsonTexts(filePaths) {
    return Promise.all(
        filePaths.map((filePath) =>
            fetchAgain(filePath).then((response) => {
                // a mod's own resources have resids past what a JS number holds exactly, and nearby ones
                // round to the same number (Bone Dragon Ritual and Bone Horror Ritual): keep those as text.
                // And a quotation mark a text writes with a backslash is the mark alone: Crushing Anguish's "Morale of
                // \"Low\" or worse" showed its backslashes
                return response.text().then((text) =>
                    text
                        .replace(/("resid":\s*)(-?\d{16,})\b/g, (all, key, n) => (Number.isSafeInteger(Number(n)) ? all : key + '"' + n + '"'))
                        .replaceAll('\\\\\\"', '\\"')
                );
            })
        )
    );
}

function fetchJsonFiles(filePaths) {
    return fetchJsonTexts(filePaths).then((texts) => texts.map((text) => JSON.parse(text)));
}
var jsonSiegeProjects;
// "GLOBAL.PROPERTIES.<tag>" → slug, for the abilities a name doesn't tell apart (AddExtraData)
var abilityLinkSlugs = new Map();
// a text RestoreDumpLinks gave the game's links → where each points, by its words (LinkWordsKey): the Umbral
// Mistress's Surrender, "Disables <hyperlink>Fury</hyperlink> and ...", links GLOBAL.PROPERTIES.FURY, her Fury ability,
// not the Fury unit (MentionsUnit)
var gameLinkTargets = new Map();
// the dump's texts whose own version in the game the site has (the same words as a text of all.json, with links or
// without), as RestoreDumpLinks leaves them: every link such a text has is the game's (WmCardText)
var knownGameTexts = new Set();
function LinkWordsKey(words) {
    return words.replace(/<[^>]*>|\[\/?bullet[^\]]*\]|\s+/g, "").toLowerCase();
}

// each DLC's icon, in the order they came out; its key is what the dump's DLC fields hold
const dlcMap = {
    DRAGONLORDS: { src: "/evolved/Icons/Text/DragonDawn.png" },
    EMPIRESANDASHES: { src: "/evolved/Icons/Text/EmpiresAshes.png" },
    PRIMALFURY: { src: "/evolved/Icons/Text/PrimalFury.png" },
    ELDRITCHREALMS: { src: "/evolved/Icons/Text/EldritchRealms.png" },
    HERALDOFGLORY: { src: "/evolved/Icons/Text/herald_of_glory.png" },
    WAYSOFWAR: { src: "/evolved/Icons/Text/waysofwar.png" },
    GIANTKINGS: { src: "/evolved/Icons/Text/GKLogo.png" },
    ARCHONPROPHECY: { src: "/evolved/Icons/Text/ArchonProphecy.png" },
    COSMICWANDERER: { src: "/evolved/Icons/Text/CosmicWanderer.png" },
    THRONESOFBLOOD: { src: "/evolved/Icons/Text/ThronesOfBlood.png" },
    RISEFROMRUIN: { src: "/evolved/Icons/Text/RiseFromRuin.png" },
    SECRETSOFTHEARCHMAGES: { src: "/evolved/Icons/Text/SecretsOfTheArchmages.png" },
    WITCHOFTHEWAVES: { src: "/evolved/Icons/Text/singer_of_storms.png" },
    SILVERSEAS: { src: "/evolved/Icons/Text/the_silver_seas.png" }
};
// a DLC's name as the game has it (all.json's DLC@SILVERSEAS, "Age of Wonders 4: The Silver Seas"; typed here until
// 2026-12-29, two of them wrong), without the game's own name, and the line under its icon
function DlcName(key) {
    return (findBy(jsonAllFromPOLocalized, "id", "DLC@" + key)?.displayname || "").replace(/^Age of Wonders 4:\s*/, "");
}
function DlcText(key) {
    const name = DlcName(key);
    return "Part of " + (name.startsWith("The ") ? "" : "the ") + name + " DLC";
}

async function GetAllData(selectedLang) {
    const basePathEN = `/evolved/Data/EN/`;
    const basePathGen = `/evolved/Data/GEN/`;
    const basePathLocal = `/evolved/Data/${selectedLang}/`;

    const fileNamesGeneric = [
        "UnitEnchantments.json",
        "all_spawnsets.json",
        "BuilderLookup.json",
        "TomeExtras.json",
        "BuilderLookupHero.json",
        "FactionCreation.json",
        "TraitExtras.json",
        "StatusEffects.json",
        "FreeCities.json",
        "DestinyTraits.json",
        "Relics.json",
        "PantheonTree.json",
        "StructurePredictions.json",
        "LinkedAbilities.json",
        "AbilityExtras.json",
        "SpellBook.json",
        "AffinityAttacks.json",
        "UnitExtras.json",
        "TomeUnits.json",
        "HeroSkillSources.json",
        "Prophecies.json",
        "Cultures.json",
        "EmpireTree.json"
    ];
    const fileNames = [
        // ingame dump files
        "HeroItems.json",
        "HeroSkills.json",
        "SiegeProjects.json",
        "Units.json",
        "Traits.json",
        "Tomes.json",
        "Abilities.json",
        "EmpireProgression.json",
        "Spells.json",
        "StructureUpgrades.json",
        "Destinies.json",
        "Governance.json",
        "ItemForgeTypes.json",
        "ItemForgeUpgrades.json",
        // non-ingame-dump-json-files
        "all.json",
        "concept_tooltips.json"
    ];

    // Create file paths
    const filesToFetchGeneric = fileNamesGeneric.map((f) => basePathGen + f);
    const filesToFetchEN = fileNames.map((f) => basePathEN + f);
    const filesToFetchLocal = fileNames.map((f) => basePathLocal + f);

    try {
        // in English the localized files are the English ones: one set, under both names. Until 2026-12-29 each was read
        // twice and every step of AddExtraData taken twice; the two never differed, on any page
        const [dataGen, textsEN, textsLocal, templatesHtml] = await Promise.all([
            fetchJsonFiles(filesToFetchGeneric),
            fetchJsonTexts(filesToFetchEN),
            basePathLocal === basePathEN ? null : fetchJsonTexts(filesToFetchLocal),
            fetchAgain("/evolved/HTML/templates.html").then((res) => res.text())
        ]);
        const dataEN = textsEN.map((text) => JSON.parse(text));
        const dataLocal = textsLocal ? textsLocal.map((text) => JSON.parse(text)) : dataEN;

        const genericTargets = [
            "jsonUnitEnchantments",
            "jsonSpawnTables",
            "jsonBuilderLookUp",
            "jsonTomeExtras",
            "jsonBuilderHeroLookUp",

            "jsonFactionCreation",
            "jsonTraitExtras",
            "jsonStatusEffects",
            "jsonFreeCities",
            "jsonDestinyTraits",
            "jsonRelics",
            "jsonPantheon",
            "jsonStructurePredictions",
            "jsonLinkedAbilities",
            "jsonAbilityExtras",
            "jsonSpellBook",
            "jsonAffinityAttacks",
            "jsonUnitExtras",
            "jsonTomeUnits",
            "jsonHeroSkillSources",
            "jsonProphecies",
            "jsonCultures",
            "jsonEmpireTree"
        ];
        const targets = [
            "jsonHeroItems",
            "jsonHeroSkills",
            "jsonSiegeProjects",
            "jsonUnits",
            "jsonFactionCreation2",
            "jsonTomes",
            "jsonUnitAbilities",
            "jsonEmpire",
            "jsonSpells",
            "jsonStructureUpgrades",
            "jsonHeroAmbitions",
            "jsonHeroGovernance",
            "jsonItemForgeTypes",
            "jsonItemForgeUpgrades",
            "jsonAllFromPO",
            "jsonConceptTooltips"
        ];

        // Assign data to global vars
        genericTargets.forEach((key, i) => {
            window[key] = dataGen[i];
        });

        targets.forEach((key, i) => {
            window[key] = dataEN[i];
            window[key + "Localized"] = dataLocal[i];
        });

        // Inject the template HTML into the page
        const templateContainer = document.createElement("div");
        templateContainer.innerHTML = templatesHtml;
        document.body.appendChild(templateContainer); // or attach to a hidden container
    } catch (error) {
        console.error("Error loading data or templates:", error.message);
        const notice = document.createElement("p");
        notice.className = "no-unit";
        notice.textContent = "The site's data didn't arrive. Check your connection, then reload the page.";
        document.body.appendChild(notice);
        throw error;
    }
}

// The dump's texts lose many of the game's links ("inflicts Seal of Transference, a link effect that lasts for
// 3 <turn></turn> Turns"), which all.json keeps ("inflicts [hyperlink,GLOBAL.PROPERTIES.TRANSFERENCE_SEAL_DEBUFF_GROUP]
// Seal of Transference[/hyperlink] ... [hyperlink,GLOBAL.TurnConcept]Turns[/hyperlink]"). A dump text with the same
// words as a text of all.json gets its links back, as the dump writes them: "<hyperlink>Seal of Transference</hyperlink>".
// A link to an ability that shares its name with another (abilityLinkSlugs) names it by its slug:
// '<hyperlink data-slug="00000497000044D9">Water Shift</hyperlink>'. A link to a concept names it, as its words may
// name something else: Overcharge Cast's "Grant your Spells [hyperlink,GLOBAL.SpellOverchargeConcept]Overcharge" is
// '<hyperlink data-global="GLOBAL.SpellOverchargeConcept">Overcharge</hyperlink>', not the Overcharge ability. A link to
// a unit names it by its DataStoreTag: '<hyperlink data-unit="ARCHON_TITAN">Titan</hyperlink>' (UnitByTag, MentionsUnit).
// So is a link the dump has already. Where each of a text's links points is kept in gameLinkTargets; a text the game has,
// with links or without, in knownGameTexts. A link's tags in any case, as the game reads them: Battlefield Looting's and
// Extracted Essence's "Unit Tier" ends with "[/Hyperlink]" in all.json and "</Hyperlink>" in the dump, where the site
// found no link of theirs and read "Unit Tier ... Units" as one (2026-12-27); the dump's tags written in lower case
const relinkedBy = new WeakMap();
function RestoreDumpLinks(dumps, allFromPO) {
    const HYPERLINK = /\[hyperlink,([^\]]*)\]([\s\S]*?)\[\/hyperlink\]/gi;
    const words = (s) => s.replace(/<[^>]*>|\[\/?bullet[^\]]*\]|\s+/g, "");
    const concept = (key) => (!key.startsWith("GLOBAL.UNITS.") && jsonConceptTooltipsLocalized?.[key] ? key : undefined);
    const unitTag = (key) => (key.startsWith("GLOBAL.UNITS.") ? key.slice("GLOBAL.UNITS.".length) : undefined);
    const openTag = (slug, global, unit) =>
        "<hyperlink" + (slug ? ` data-slug="${slug}"` : "") + (global ? ` data-global="${global}"` : "") + (unit ? ` data-unit="${unit}"` : "") + ">";

    // the texts of all.json with links, by their words; of two with the same words, the one with more links; and the
    // words of those without ("Single Melee Strike."). Made once for an all.json (AddExtraData's three calls read the
    // same one in English), with the texts relinked by it: the two sets of dumps hold the same texts, and many texts
    // more than once (Melee Strike 312 times)
    let made = relinkedBy.get(allFromPO);
    if (!made) {
        made = { linked: new Map(), unlinked: new Set(), relinked: new Map() };
        relinkedBy.set(allFromPO, made);
    }
    const { linked, unlinked, relinked } = made;
    for (const entry of linked.size ? [] : allFromPO) {
        for (const [key, text] of Object.entries(entry)) {
            if (key === "id" || typeof text !== "string") continue;
            if (!text.includes("[hyperlink,")) {
                unlinked.add(words(text));
                continue;
            }
            const links = [...text.matchAll(HYPERLINK)].map((m) => ({ words: m[2].trim(), key: m[1], slug: abilityLinkSlugs.get(m[1]), global: concept(m[1]), unit: unitTag(m[1]) }));
            const k = words(text.replace(HYPERLINK, "$2"));
            // a text that is a link and nothing else ("Defense Mode") is a name: the dump's names stay unlinked
            if (links.length === 1 && words(links[0].words) === k) continue;
            if ((linked.get(k)?.length ?? 0) < links.length) linked.set(k, links);
        }
    }

    function Relink(text) {
        text = text.replace(/<(\/?)hyperlink(?=[\s>])/gi, "<$1hyperlink");
        const k = words(text.replace(/<\/?hyperlink>/g, ""));
        const links = linked.get(k);
        if (!links) {
            if (unlinked.has(k)) knownGameTexts.add(text);
            return text;
        }

        // the text without its tags, each tag one "\0", with where each character stands in the text and the link of
        // the dump that holds it: {start, end (of its opening tag), close (where its closing tag starts)}
        let plain = "";
        const at = [];
        const inLink = [];
        const open = [];
        for (const m of text.matchAll(/<[^>]*>|[^<]+|</g)) {
            if (m[0].length > 1 && m[0].startsWith("<")) {
                // and "<hyperlink.GLOBAL.ExcavationConcept>"
                if (/^<hyperlink\b[^>]*>$/i.test(m[0])) open.push({ start: m.index, end: m.index + m[0].length, tag: m[0] });
                else if (/^<\/hyperlink>$/i.test(m[0]) && open.length) open.pop().close = m.index;
                plain += "\0";
                at.push(m.index);
                inLink.push(open.at(-1) ?? null);
                continue;
            }
            for (let i = 0; i < m[0].length; i++) {
                plain += m[0][i];
                at.push(m.index + i);
                inLink.push(open.at(-1) ?? null);
            }
        }
        at.push(text.length);

        // each link's words in the game's order, after the one before. A link the dump has already gets its concept
        // if it is that link's words and nothing else. Edits in the text's order: [start, end, new text]
        const edits = [];
        let from = 0;
        // whether a link's words aren't where the game has them: the text is known, but not all its links (knownGameTexts)
        let missed = false;
        for (const { words: link, slug, global, unit } of links) {
            const icon = link.match(/^(?:<(\w+)><\/\1>\s*)+/)?.[0].replace(/\s+/g, "") ?? "";
            const name = link.replace(/<[^>]*>/g, "").trim();
            if (!name) continue;
            const found = new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "g");
            found.lastIndex = from;
            const m = found.exec(plain);
            if (!m) {
                missed = true;
                continue;
            }
            from = m.index + name.length;
            const holders = new Set(inLink.slice(m.index, from));
            if (holders.size > 1 || !holders.has(null)) {
                const [own] = holders;
                const ownWords = own && own.close !== undefined && text.slice(own.end, own.close).replace(/<[^>]*>/g, "").trim();
                if ((global || unit) && holders.size === 1 && own.tag === "<hyperlink>" && words(ownWords || "") === words(name)) edits.push([own.start, own.end, openTag(null, global, unit)]);
                continue;
            }
            let start = at[m.index];
            // a link with an icon holds it too: "3<hyperlink><temphp></temphp> Temporary Hit Point</hyperlink>"
            const before = text.slice(0, start).trimEnd();
            if (icon && before.toLowerCase().endsWith(icon.toLowerCase())) start = before.length - icon.length;
            const end = at[from - 1] + 1;
            edits.push([start, start, openTag(slug, global, unit)], [end, end, "</hyperlink>"]);
        }
        // from the last, so each edit's place stands: a link's end before the next link's start at the same place
        for (const [start, end, insert] of edits.reverse()) text = text.slice(0, start) + insert + text.slice(end);
        gameLinkTargets.set(text, new Map(links.map((l) => [LinkWordsKey(l.words), l.key])));
        if (!missed) knownGameTexts.add(text);
        return text;
    }

    // an entry's own name stays as it is ("+2 Resistance", an item forge upgrade); a "name" inside it is often a
    // sentence: a trait's effects ("Cities may build the <conduit></conduit> Altar of Marching Gloom.")
    const NOT_TEXT = new Set(["slug", "id", "resid", "icon"]);
    function Walk(node, entry) {
        if (Array.isArray(node)) node.forEach((n) => Walk(n, false));
        else if (node && typeof node === "object") {
            for (const [key, value] of Object.entries(node)) {
                if (typeof value === "string") {
                    if (!NOT_TEXT.has(key) && !(entry && key === "name") && value.length > 3) {
                        let text = relinked.get(value);
                        if (text === undefined) relinked.set(value, (text = Relink(value)));
                        node[key] = text;
                    }
                } else Walk(value, false);
            }
        }
    }
    dumps.forEach((dump) => dump.forEach((e) => Walk(e, true)));
}

// a culture's sub-cultures, as its faction creation lists them, with their names and icons (Data/GEN/Cultures.json,
// aow4_diff_tools' unitextras.py): none for a culture of one (High, Barbarian, Industrious)
function CultureSubcultures(culture) {
    return jsonCultures[culture]?.subcultures || [];
}

// a culture's word for its sub-cultures, the game's, over its faction creation's list of them (the culture's SubCulture
// Name, Cultures.json): "School", "Oath", "Leading Cult", "Starting Affinity", "Primal Animal"
function CultureHeading(culture) {
    return jsonCultures[culture]?.heading || "";
}

function AddExtraData() {
    const dumps = [
        "jsonHeroItems",
        "jsonHeroSkills",
        "jsonSiegeProjects",
        "jsonUnits",
        "jsonFactionCreation2",
        "jsonTomes",
        "jsonUnitAbilities",
        "jsonEmpire",
        "jsonSpells",
        "jsonStructureUpgrades",
        "jsonHeroAmbitions",
        "jsonHeroGovernance",
        "jsonItemForgeTypes",
        "jsonItemForgeUpgrades"
    ];
    // an ability of LinkedAbilities.json that shares its name with one of the dump's is another thing (the Seamare's
    // Water Shift passive gives the Water Shift ability on Ocean; the Fire Hex ability inflicts the Fire Hex status): a
    // link to it, by the tags the game's texts link it by, carries its slug, as its name alone opens the dump's
    const dumpAbilityNames = new Set(jsonUnitAbilities.map((a) => a.name));
    for (const ability of jsonLinkedAbilities) {
        if (dumpAbilityNames.has(ability.name)) for (const tag of ability.tags || []) abilityLinkSlugs.set("GLOBAL.PROPERTIES." + tag, ability.slug);
    }
    // a description the dump lost words of is the game's (AbilityExtras.json's texts, aow4_diff_tools' abilities.py): Dire
    // Queen's "+25 Hit Points per defending Penguin at the start of combat" lacked its Penguin
    for (const abilities of new Set([jsonUnitAbilities, jsonUnitAbilitiesLocalized])) {
        for (const ability of abilities) ability.description = jsonAbilityExtras.texts[ability.slug] ?? ability.description;
    }
    // one set of the data under both names (GetAllData, English): each step once, and the names stay one set
    const oneSet = jsonUnits === jsonUnitsLocalized;
    RestoreDumpLinks(dumps.map((d) => window[d]), jsonAllFromPO);
    if (!oneSet) RestoreDumpLinks(dumps.map((d) => window[d + "Localized"]), jsonAllFromPOLocalized);
    // the two structures the dump leaves out, Town Hall I and the Throne, as the dump writes the others
    // (StructurePredictions.json's starting, aow4_diff_tools' citytree.py; the maintainer, 2026-12-29: the Throne "isn't in
    // the City Tree actually, or searchable. It's a real structure"), first, so that Search shows the Throne before all that
    // only mentions it
    jsonStructureUpgrades = [...jsonStructurePredictions.starting, ...jsonStructureUpgrades];
    jsonStructureUpgradesLocalized = oneSet ? jsonStructureUpgrades : [...jsonStructurePredictions.starting, ...jsonStructureUpgradesLocalized];
    // the spell book's texts are the dump's
    RestoreDumpLinks([jsonSpellBook.spells, jsonSpellBook.siege], jsonAllFromPOLocalized);

    // a signature skill the dump shows by its ability alone has a text of its own, which the game shows when it is
    // offered (HeroSkillSources.json's texts, from aow4_diff_tools/heroskills.py): Elder of Shadow's +20 Hit Points, +1
    // Defense and +1 Resistance, which its ability leaves out; a Giant King's rune's Mana upkeep, by the rune's slot. And
    // a skill whose dump text has lost a number has the game's: Raise Undead's "revived with 60% of its total Hit Points"
    // (the dump: "with %"; the maintainer, 2026-12-26: "fix Raise Undead")
    for (const skills of new Set([jsonHeroSkills, jsonHeroSkillsLocalized])) {
        for (const skill of skills) {
            const text = jsonHeroSkillSources?.texts?.[skill.resid];
            if (text) skill.description = text;
        }
    }

    // the abilities the game's texts link to that the dump leaves out (Paragon of Strife's Infernal Blaze), from
    // abilities.py in aow4_diff_tools. The dump's texts lose their links ("The Fire Bomb ability"), so one is linked
    // wherever its name stands, as the dump's abilities are, unless the game's own texts use the name unlinked: then
    // it is an everyday word too ("Renew your oath", "Priceless Possession") and linked only where a text links it.
    // So is an ability of the dump named by one verb ("Heal 10 Hit Points", "Restore all Hit Points", "Convert your
    // people"): the game links Restore only where it means the ability ("Gains the Restore ability"). A status or other
    // passive by that name (Fury) is no verb, and keeps its links
    const named1 = (a) => a.name.split("^")[0];
    const passives = new Set(jsonUnitAbilities.filter((a) => !a.actionPoints).map(named1));
    const verbs = new Set(
        jsonUnitAbilities.filter((a) => a.actionPoints && /^[A-Z][a-z]+$/.test(named1(a)) && !passives.has(named1(a))).map(named1)
    );
    const escaped = [...new Set([...jsonLinkedAbilities.map((a) => a.name), ...verbs])].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const named = new RegExp(`\\b(?:${escaped.join("|")})\\b`, "g");
    const unlinked = new Set();
    for (const entry of jsonAllFromPOLocalized) {
        for (const [key, text] of Object.entries(entry)) {
            if (typeof text !== "string" || key === "id" || key.endsWith("name")) continue;
            for (const m of text.replace(/\[hyperlink,[^\]]*\][^]*?\[\/hyperlink\]/g, "").matchAll(named)) unlinked.add(m[0]);
        }
    }
    for (const ability of jsonLinkedAbilities) ability.linkedOnly = unlinked.has(ability.name);
    for (const ability of new Set([...jsonUnitAbilities, ...jsonUnitAbilitiesLocalized])) {
        if (verbs.has(named1(ability)) && unlinked.has(named1(ability))) ability.linkedOnly = true;
    }
    jsonUnitAbilities = [...jsonUnitAbilities, ...jsonLinkedAbilities];
    jsonUnitAbilitiesLocalized = oneSet ? jsonUnitAbilities : [...jsonUnitAbilitiesLocalized, ...jsonLinkedAbilities];

    // the dump gives each affinity version of an Architect unit its abilities' default attack (the Surveyor's Magic Bolts
    // as 10 Lightning), name and text (Conjure Order Tesseract for all six); affinityattacks.py in aow4_diff_tools has
    // the attack, name and text the game gives that affinity
    for (const abilities of new Set([jsonUnitAbilities, jsonUnitAbilitiesLocalized])) {
        for (const ability of abilities) {
            const attack = jsonAffinityAttacks[ability.slug];
            for (const key of ["name", "damage", "description"]) if (attack?.[key]) ability[key] = attack[key];
        }
    }

    // the icons the dump leaves out of a unit's abilities, the game's (UnitExtras.json's ability_icons,
    // aow4_diff_tools' unitextras.py): the Sealbearer's seals, which its sub-culture's plugin makes a Transference,
    // Resonance or Fire Seal
    const abilityIcons = Object.assign({}, ...Object.values(jsonUnitExtras).map((e) => e.ability_icons || {}));
    for (const ability of new Set([...jsonUnitAbilities, ...jsonUnitAbilitiesLocalized])) {
        if (ability.icon == undefined && ability.slug in abilityIcons) {
            ability.icon = abilityIcons[ability.slug];
        }
    }

    // what a form or society trait can't go with, the game's (TraitExtras.json, aow4_diff_tools' factions.py): the dump
    // lists only what the trait names itself, not what names it, nor a culture, nor its own group (one mount at most)
    for (const trait of new Set([...jsonFactionCreation2, ...jsonFactionCreation2Localized])) {
        const others = jsonTraitExtras.incompatible[trait.id];
        if (others) trait.incompatible_society_traits = others;
        else delete trait.incompatible_society_traits;
    }
}

const abilityMap = {};
const abilityNameMap = {};

// the data, asked for as soon as this file has run (Init.js), not once the other scripts have; CheckData waits for it
let dataLoading = null;
function StartData() {
    return (dataLoading ??= GetAllData("EN"));
}

let dataChecked = false;
async function CheckData() {
    if (!dataChecked) {
        dataChecked = true;
        let storedSettings = getUserSettings();
        if (storedSettings === null) {
            setUserSettings({
                tooltipselectable: false,
                fontSize: "16px"
            });
            storedSettings = getUserSettings();
        }
        checkboxTooltip.checked = storedSettings.tooltipselectable;

        checkboxNumbers.checked = storedSettings.isolateNumber;

        let hoverDiv = document.getElementById("hoverDiv");
        let hoverDiv2 = document.getElementById("hoverDiv2");
        if (checkboxTooltip.checked === true) {
            addTooltipListeners(hoverDiv, null);
            addTooltipListeners(hoverDiv2, null, "something");
        } else {
            removeToolTipListeners(hoverDiv);
            removeToolTipListeners(hoverDiv2);
        }
        CheckBoxTooltips();

        await StartData();

        AddExtraData();

        jsonUnitAbilitiesLocalized.forEach((a) => (abilityMap[a.slug] = a));
        jsonUnitAbilitiesLocalized.forEach((a) => (abilityNameMap[a.name] = a));

        // done once the page is drawn, for its links' tooltips (Init.js)
        await HandlePage();
    }
}

const lookupMaps = new Map(); // cache of maps per "array+key" combo

function buildLookupMap(array, key) {
    const mapKey =
        array === jsonUnits
            ? "jsonUnits:" + key
            : array === jsonUnitAbilities
              ? "jsonUnitAbilities:" + key
              : array === jsonUnitAbilitiesLocalized
                ? "jsonUnitAbilitiesLocalized:" + key
                : array === jsonSpells
                  ? "jsonSpells:" + key
                  : array === jsonSpellsLocalized
                    ? "jsonSpellsLocalized:" + key
                    : array === jsonTomes
                      ? "jsonTomes:" + key
                      : array === jsonTomesLocalized
                        ? "jsonTomesLocalized:" + key
                        : array === jsonHeroSkills
                          ? "jsonHeroSkills:" + key
                          : array === jsonAllFromPOLocalized
                            ? "jsonAllFromPOLocalized:" + key
                            : null;

    if (!mapKey) return null; // not a static array we track

    if (!lookupMaps.has(mapKey)) {
        const map = new Map();
        for (const entry of array) {
            if (entry[key] !== undefined) {
                map.set(entry[key], entry);
            }
        }
        lookupMaps.set(mapKey, map);
    }
    return lookupMaps.get(mapKey);
}

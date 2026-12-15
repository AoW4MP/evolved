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

const architectCultureUnits = ["surveyor", "cultivator", "earthbreaker", "guardian", "shademaker", "architect"];

const MountedSpecialList = [
    "pioneer",
    "pathfinder",
    "scout",
    "lightseeker",
    "knight",
    "outrider",
    "dark_knight",
    "tyrant_knight",
    "wildspeaker",
    "houndmaster",
    "spellbreaker",
    "dragoon",
    "spirit_tracker",
    "spellshield"
];

const extraFormUnitsList = [
    "phantasm_warrior",
    "evoker",
    "white_witch",
    "necromancer",
    "zombie",
    "decaying_zombie",
    "skeleton",
    "chaplain",
    "zealot",
    "inquisitor",
    "glade_runner",
    "pyromancer",
    "warbreed",
    "exemplar",
    "transmuter",
    "zephyr_archer",
    "afflictor",
    "stormbringer",
    "constrictor",
    "pyre_templar",
    "monk",
    "shade",
    "wildspeaker",
    "houndmaster",
    "geomancer",
    "paladin",
    "oracle",
    "pain_bringer",
    "blood_cultist",
    "subjugator",
    "lieutenant",
    "warlord",
    "temptress",
    "priest_of_the_weave",
    "flowbinder_archer",
    "wavemaster"
];

const incorrectIconOverrideList = [
    "summon_zealot",
    "summon_lightbringer",
    "conjure_divine_beacon",
    "summon_lesser_snow_spirit",
    "summon_wind_rager",
    "summon_balor",
    "summon_lesser_magma_spirit",
    "summon_horned_god",
    "summon_corrupt_soul",
    "summon_lesser_light_spirit",
    "summon_blessed_soul"
];

const extraAbilities = [];

const extraSkills = [];

function fetchJsonTexts(filePaths) {
    return Promise.all(
        filePaths.map((filePath) =>
            fetch(filePath).then((response) => {
                if (!response.ok) {
                    throw new Error(`Network response was not ok: ${response.statusText}`);
                }
                // a mod's own resources have resids past what a JS number holds exactly, and nearby ones
                // round to the same number (Bone Dragon Ritual and Bone Horror Ritual): keep those as text
                return response.text().then((text) =>
                    text.replace(/("resid":\s*)(-?\d{16,})\b/g, (all, key, n) =>
                        Number.isSafeInteger(Number(n)) ? all : key + '"' + n + '"'
                    )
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

const dlcMap = {
    DRAGONLORDS: {
        src: "/evolved/Icons/Text/DragonDawn.png",
        text: "Part of the Dragon Dawn DLC"
    },
    EMPIRESANDASHES: {
        src: "/evolved/Icons/Text/EmpiresAshes.png",
        text: "Part of the Empires & Ashes DLC"
    },
    PRIMALFURY: {
        src: "/evolved/Icons/Text/PrimalFury.png",
        text: "Part of the Primal Fury DLC"
    },
    ELDRITCHREALMS: {
        src: "/evolved/Icons/Text/EldritchRealms.png",
        text: "Part of the Eldritch Realms DLC"
    },
    HERALDOFGLORY: {
        src: "/evolved/Icons/Text/herald_of_glory.png",
        text: "Part of the Herald of Glory DLC"
    },
    WAYSOFWAR: {
        src: "/evolved/Icons/Text/waysofwar.png",
        text: "Part of the Ways of War DLC"
    },
    GIANTKINGS: {
        src: "/evolved/Icons/Text/GKLogo.png",
        text: "Part of the Giant Kings DLC"
    },
    ARCHONPROPHECY: {
        src: "/evolved/Icons/Text/ArchonProphecy.png",
        text: "Part of the Archon Prophecy DLC"
    },
    COSMICWANDERER: {
        src: "/evolved/Icons/Text/CosmicWanderer.png",
        text: "Part of the Cosmic Wanderer DLC"
    },
    THRONESOFBLOOD: {
        src: "/evolved/Icons/Text/ThronesOfBlood.png",
        text: "Part of the Thrones of Blood DLC"
    },
    RISEFROMRUIN: {
        src: "/evolved/Icons/Text/RiseFromRuin.png",
        text: "Part of the Rise From Ruin DLC"
    },
    SECRETSOFTHEARCHMAGES: {
        src: "/evolved/Icons/Text/SecretsOfTheArchmages.png",
        text: "Part of the Secrets of the Archmages DLC"
    },
    WITCHOFTHEWAVES: {
        src: "/evolved/Icons/Text/singer_of_storms.png",
        text: "Part of the Singer of Storms DLC"
    },
    SILVERSEAS: {
        src: "/evolved/Icons/Text/the_silver_seas.png",
        text: "Part of the Silver Seas DLC"
    }
};

async function GetAllData(selectedLang) {
    const basePathEN = `/evolved/Data/EN/`;
    const basePathGen = `/evolved/Data/GEN/`;
    const basePathLocal = `/evolved/Data/${selectedLang}/`;

    const fileNamesGeneric = [
        "UnitEnchantments.json",
        "all_spawnsets.json",
        "BuilderLookup.json",
        "AscendedInfo.json",
        "BuilderLookupHero.json",
        "FactionCreation.json",
        "StatusEffects.json",
        "ExtraToolTips.json",
        "all_spawnsets_strategic.json",
        "FreeCities.json",
        "DestinyTraits.json",
        "Relics.json",
        "Pantheon_Tree.json",
        "ExtraLookSpellsOrigin.json",
        "StructurePredictions.json",
        "LinkedAbilities.json",
        "SpellBook.json",
        "AffinityAttacks.json",
        "UnitExtras.json",
        "TomeUnits.json",
        "HeroSkillSources.json"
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
        // in English the localized files are the English ones: downloaded once, each read twice, as the two sets are
        // changed apart (AddExtraData restores the links of each)
        const [dataGen, textsEN, textsLocal, templatesHtml] = await Promise.all([
            fetchJsonFiles(filesToFetchGeneric),
            fetchJsonTexts(filesToFetchEN),
            basePathLocal === basePathEN ? null : fetchJsonTexts(filesToFetchLocal),
            fetch("/evolved/HTML/templates.html").then((res) => res.text())
        ]);
        const dataEN = textsEN.map((text) => JSON.parse(text));
        // what nothing changes, all.json and the concepts, read once where the two sets are the same files (English):
        // all.json is 8.6 MB
        const unchanged = new Set(["all.json", "concept_tooltips.json"]);
        const dataLocal = textsLocal
            ? textsLocal.map((text) => JSON.parse(text))
            : textsEN.map((text, i) => (unchanged.has(fileNames[i]) ? dataEN[i] : JSON.parse(text)));

        const genericTargets = [
            "jsonUnitEnchantments",
            "jsonSpawnTables",
            "jsonBuilderLookUp",
            "jsonExtraAscendedInfo",
            "jsonBuilderHeroLookUp",

            "jsonFactionCreation",
            "jsonStatusEffects",
            "jsonExtraTooltips",
            "jsonSpawnSetsStrat",
            "jsonFreeCities",
            "jsonDestinyTriggers",
            "jsonRelics",
            "jsonPantheon",
            "jsonExtraSpellsLookup",
            "jsonStructurePredictions",
            "jsonLinkedAbilities",
            "jsonSpellBook",
            "jsonAffinityAttacks",
            "jsonUnitExtras",
            "jsonTomeUnits",
            "jsonHeroSkillSources"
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
    }
}

// The dump's texts lose many of the game's links ("inflicts Seal of Transference, a link effect that lasts for
// 3 <turn></turn> Turns"), which all.json keeps ("inflicts [hyperlink,GLOBAL.PROPERTIES.TRANSFERENCE_SEAL_DEBUFF_GROUP]
// Seal of Transference[/hyperlink] ... [hyperlink,GLOBAL.TurnConcept]Turns[/hyperlink]"). A dump text with the same
// words as a text of all.json gets its links back, as the dump writes them: "<hyperlink>Seal of Transference</hyperlink>".
// A link to an ability that shares its name with another (abilityLinkSlugs) names it by its slug:
// '<hyperlink data-slug="00000497000044D9">Water Shift</hyperlink>'. A link to a concept names it, as its words may
// name something else: Overcharge Cast's "Grant your Spells [hyperlink,GLOBAL.SpellOverchargeConcept]Overcharge" is
// '<hyperlink data-global="GLOBAL.SpellOverchargeConcept">Overcharge</hyperlink>', not the Overcharge ability. So is
// a link the dump has already. Not a unit's: UnitNameLink and the like find a unit by its link's words
const relinkedBy = new WeakMap();
function RestoreDumpLinks(dumps, allFromPO) {
    const HYPERLINK = /\[hyperlink,([^\]]*)\]([\s\S]*?)\[\/hyperlink\]/g;
    const words = (s) => s.replace(/<[^>]*>|\[\/?bullet[^\]]*\]|\s+/g, "");
    const concept = (key) => (!key.startsWith("GLOBAL.UNITS.") && jsonConceptTooltipsLocalized?.[key] ? key : undefined);
    const openTag = (slug, global) => "<hyperlink" + (slug ? ` data-slug="${slug}"` : "") + (global ? ` data-global="${global}"` : "") + ">";

    // the texts of all.json with links, by their words; of two with the same words, the one with more links. Made once
    // for an all.json (AddExtraData's three calls read the same one in English), with the texts relinked by it: the
    // two sets of dumps hold the same texts, and many texts more than once (Melee Strike 312 times)
    let made = relinkedBy.get(allFromPO);
    if (!made) {
        made = { linked: new Map(), relinked: new Map() };
        relinkedBy.set(allFromPO, made);
    }
    const { linked, relinked } = made;
    for (const entry of linked.size ? [] : allFromPO) {
        for (const [key, text] of Object.entries(entry)) {
            if (key === "id" || typeof text !== "string" || !text.includes("[hyperlink,")) continue;
            const links = [...text.matchAll(HYPERLINK)].map((m) => ({ words: m[2].trim(), slug: abilityLinkSlugs.get(m[1]), global: concept(m[1]) }));
            const k = words(text.replace(HYPERLINK, "$2"));
            // a text that is a link and nothing else ("Defense Mode") is a name: the dump's names stay unlinked
            if (links.length === 1 && words(links[0].words) === k) continue;
            if ((linked.get(k)?.length ?? 0) < links.length) linked.set(k, links);
        }
    }

    function Relink(text) {
        const links = linked.get(words(text.replace(/<\/?hyperlink>/g, "")));
        if (!links) return text;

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
        for (const { words: link, slug, global } of links) {
            const icon = link.match(/^(?:<(\w+)><\/\1>\s*)+/)?.[0].replace(/\s+/g, "") ?? "";
            const name = link.replace(/<[^>]*>/g, "").trim();
            if (!name) continue;
            const found = new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "g");
            found.lastIndex = from;
            const m = found.exec(plain);
            if (!m) continue;
            from = m.index + name.length;
            const holders = new Set(inLink.slice(m.index, from));
            if (holders.size > 1 || !holders.has(null)) {
                const [own] = holders;
                const ownWords = own && own.close !== undefined && text.slice(own.end, own.close).replace(/<[^>]*>/g, "").trim();
                if (global && holders.size === 1 && own.tag === "<hyperlink>" && words(ownWords || "") === words(name)) edits.push([own.start, own.end, openTag(null, global)]);
                continue;
            }
            let start = at[m.index];
            // a link with an icon holds it too: "3<hyperlink><temphp></temphp> Temporary Hit Point</hyperlink>"
            const before = text.slice(0, start).trimEnd();
            if (icon && before.toLowerCase().endsWith(icon.toLowerCase())) start = before.length - icon.length;
            const end = at[from - 1] + 1;
            edits.push([start, start, openTag(slug, global)], [end, end, "</hyperlink>"]);
        }
        // from the last, so each edit's place stands: a link's end before the next link's start at the same place
        for (const [start, end, insert] of edits.reverse()) text = text.slice(0, start) + insert + text.slice(end);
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
    RestoreDumpLinks(dumps.map((d) => window[d]), jsonAllFromPO);
    RestoreDumpLinks(dumps.map((d) => window[d + "Localized"]), jsonAllFromPOLocalized);
    // the spell book's texts are the dump's
    RestoreDumpLinks([jsonSpellBook.spells, jsonSpellBook.siege], jsonAllFromPOLocalized);

    // a signature skill the dump shows by its ability alone has a text of its own, which the game shows when it is
    // offered (HeroSkillSources.json's texts, from aow4_diff_tools/heroskills.py): Elder of Shadow's +20 Hit Points, +1
    // Defense and +1 Resistance, which its ability leaves out; a Giant King's rune's Mana upkeep, by the rune's slot
    for (const skills of [jsonHeroSkills, jsonHeroSkillsLocalized]) {
        for (const skill of skills) {
            const text = jsonHeroSkillSources?.texts?.[skill.resid];
            if (text && !skill.description) skill.description = text;
        }
    }

    // add extra data to the main data set
    jsonHeroSkills = [...jsonHeroSkills, ...extraSkills];
    jsonHeroSkillsLocalized = [...jsonHeroSkillsLocalized, ...extraSkills];

    jsonUnitAbilities = [...jsonUnitAbilities, ...extraAbilities];
    jsonUnitAbilitiesLocalized = [...jsonUnitAbilitiesLocalized, ...extraAbilities];

    jsonUnitAbilities = [...jsonUnitAbilities, ...jsonExtraTooltips];
    jsonUnitAbilitiesLocalized = [...jsonUnitAbilitiesLocalized, ...jsonExtraTooltips];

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
    for (const ability of [...jsonUnitAbilities, ...jsonUnitAbilitiesLocalized]) {
        if (verbs.has(named1(ability)) && unlinked.has(named1(ability))) ability.linkedOnly = true;
    }
    jsonUnitAbilities = [...jsonUnitAbilities, ...jsonLinkedAbilities];
    jsonUnitAbilitiesLocalized = [...jsonUnitAbilitiesLocalized, ...jsonLinkedAbilities];

    // the dump gives each affinity version of an Architect unit its abilities' default attack (the Surveyor's Magic Bolts
    // as 10 Lightning); affinityattacks.py in aow4_diff_tools has the attack and name the game gives that affinity
    for (const abilities of [jsonUnitAbilities, jsonUnitAbilitiesLocalized]) {
        for (const ability of abilities) {
            const attack = jsonAffinityAttacks[ability.slug];
            if (attack) Object.assign(ability, { damage: attack.damage, name: attack.name });
        }
    }

    // the dump leaves out the Sealbearer's seal icons: the game picks them by subculture
    const missingAbilityIcons = {
        magic_seal_ability_0000049000000E8C_0000049700000fb5: "0000049700001068", // Transference Seal
        magic_seal_ability_0000049000000E8C_0000049700000fb2: "0000049700001064", // Resonance Seal
        magic_seal_ability_0000049000000E8C_0000049700000fb8: "000004970000106C" // Fire Seal
    };
    for (const ability of [...jsonUnitAbilities, ...jsonUnitAbilitiesLocalized]) {
        if (ability.icon == undefined && ability.slug in missingAbilityIcons) {
            ability.icon = missingAbilityIcons[ability.slug];
        }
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

        // maps
        HandlePage();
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

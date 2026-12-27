searchParams = new URLSearchParams(window.location.search);
let sorting = searchParams.get("sort");
let currentView = "";

// general const
const errorImage = "/evolved/Icons/Text/exclamationpoint.png";

// settings
const checkboxTooltip = document.getElementById("tooltipCheckbox");
const checkboxNumbers = document.getElementById("numbersCheckbox");

// the text's numbers, not those in its tags and entities (a unit link's data-unit="1234", "&#9776;")
function highlightNumbersInDiv(text) {
    if (!text) return text;

    text = text.replace(/(<[^>]*>|&#?\w+;)|(?<!\d)([+-]?\d+(?:\.\d+)?%?|%\d+(?:\.\d+)?)(?!-)/g, (match, markup, number) =>
        markup ? markup : '<span class="number-highlight">' + number + "</span>"
    );
    return text;
}

// cache maps so we don't rebuild every time
let abilityTagCache = null;
let abilityNamesRegex = null;

function buildAbilityTagCache() {
    abilityTagCache = new Map();

    const underline = '<span style="color:white; text-decoration:underline">';
    const endtag = "</span>";

    for (const ability of jsonUnitAbilitiesLocalized) {
        if (ability.slug === "0000041b000013b4") continue;

        const abilityName = ability.name.split("^")[0];
        if (!abilityName || abilityName.includes("%") || abilityName.includes("+")) continue;

        const tag = abilityName.replaceAll(" ", "_").toLowerCase();
        const tooltipspan = `<span class="statusEffectHandler">${abilityName}</span>`;
        const replacement = `${underline}<${tag}></${tag}>${tooltipspan}${endtag}`;
        // without the status icon: a game link by the name to what gives the status (StatusLinkNamesOther)
        const bare = `${underline}${tooltipspan}${endtag}`;

        abilityTagCache.set(abilityName, { replacement, bare, tag, linkedOnly: ability.linkedOnly });
    }
    StatusIconRules();

    // the names linked wherever they stand, in one pass and the longest first: "Mana Drained" is one link, with no
    // "Drained" link inside it
    const linked = [...abilityTagCache.keys()].filter((name) => !abilityTagCache.get(name).linkedOnly); // "Renew", "Possession": only where a text links them
    const escape = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const inside = new RegExp(`\\b(?:${linked.map(escape).join("|")})\\b`);
    // and a unit's name that holds one is matched whole, and left as it is: the game links no word of it, and "the
    // defending Colossal Penguin" (Dire Queen) linked Penguin, the status; so did Fire Dragon its Dragon, Undead Titan
    // its Undead, Weaver Spider its Weaver and Spider (48 units)
    const units = [...new Set((typeof jsonUnitsLocalized !== "undefined" ? jsonUnitsLocalized : []).map((u) => u.name))].filter(
        (name) => name && !abilityTagCache.has(name) && inside.test(name)
    );
    const names = [...linked, ...units].sort((a, b) => b.length - a.length).map(escape);
    abilityNamesRegex = new RegExp(`\\b(?:${names.join("|")})\\b`, "g");
}

// A status effect named in a text has its icon, the game's (its ability's, Icons/UnitIcons/<icon>.png), wherever its
// name opens it: icons.css had rules for 40 names by hand, so Remorse stood bare beside Weakened in Willbreaker's list,
// as 237 others did. A name that opens something else (the Fire Hex a hero casts) has none, as abilities and passives
// have none in text. Put before icons.css, whose rules win (Dominated's mindcontrolled.png, Hyper-Awareness's badge).
// A name that opens a status is marked (opensStatus), for the game's links by it to something else (StatusLinkNamesOther).
// A status whose picture is a bare emblem in the passives' gold or silver has no icon (StatusEffects.json's emblem,
// aow4_diff_tools' statuseffects.py): Heavy Charge Strike's "Heavy Charges ignore Charge Resistance" had its gold shield,
// large and loose on the line beside Frozen's and Burning's badges, a dark disc each (the maintainer, 2026-12-22: "Charge
// Resistance does not show an icon in-game and it is too large on the website, which looks off"); so had Holy Aura's
// wings, Control Loss Immunity's and Zeal's emblems. icons.css's own badges stay (Steadfast's, Regeneration's)
function StatusIconRules() {
    if (typeof jsonStatusEffects === "undefined") return;
    const statuses = new Set(jsonStatusEffects.effects.map((e) => e.slug));
    const emblems = new Set(jsonStatusEffects.effects.filter((e) => e.emblem).map((e) => e.slug));
    const icons = new Map();
    for (const slug of statuses) {
        const name = findBy(jsonUnitAbilitiesLocalized, "slug", slug)?.name.split("^")[0];
        const entry = abilityTagCache.get(name);
        if (!entry || entry.opensStatus) continue;
        const opened = findBy(jsonUnitAbilitiesLocalized, "name", name);
        if (opened?.icon && statuses.has(opened.slug)) {
            if (!emblems.has(opened.slug)) icons.set(entry.tag, opened.icon);
            entry.opensStatus = true;
        }
    }
    if (document.getElementById("status-icons")) return;
    const style = document.createElement("style");
    style.id = "status-icons";
    style.textContent =
        [...icons.keys()].map((tag) => CSS.escape(tag)).join(",\n") +
        " {\n    max-width: 30px;\n    top: 7px;\n    position: relative;\n    margin-top: -10px;\n}\n" +
        [...icons].map(([tag, icon]) => `${CSS.escape(tag)} { content: url(/evolved/Icons/UnitIcons/${icon}.png); }`).join("\n");
    document.head.prepend(style);
}

// Whether a game link by the name of a status effect (one its name opens: StatusIconRules) names something else of the
// game, what gives the status. Vision of Destiny's "All owned units gain Mark of Shadow" links the auto spell the units
// keep (PROPHECY_MARK_OF_SHADOW_AUTOSPELL), which gives them the Mark of Shadow status, Slippery and Flanker for a turn,
// when an enemy dies; so do Holy Aura's link to its enchantment, Arcfire Weapons' to its spell. Such a link has no
// status icon, as an ability's has none (the game shows none on any link: the other Marks', no statuses, have none). A
// status is linked by the tags of its property, those in it and its descriptions' (StatusEffects.json's tags,
// aow4_diff_tools' statuseffects.py): Stunned's links name STUNNED, the paralysis in its STUNNED_GROUP. Key: the
// link's, "GLOBAL.PROPERTIES.<tag>"; a name with a status the file gives no tags is left as it was
let statusTagsByName;
function StatusLinkNamesOther(name, key) {
    if (!key?.startsWith("GLOBAL.PROPERTIES.") || typeof jsonStatusEffects === "undefined") return false;
    if (!abilityTagCache?.get(name)?.opensStatus) return false;
    if (!statusTagsByName) {
        statusTagsByName = new Map();
        for (const e of jsonStatusEffects.effects) {
            const name = e.name.split("^")[0];
            if (!statusTagsByName.has(name)) statusTagsByName.set(name, new Set());
            const tags = statusTagsByName.get(name);
            if (!e.tags?.length) tags.add(null);
            for (const tag of e.tags || []) tags.add(tag);
        }
    }
    const tags = statusTagsByName.get(name);
    return !!tags && !tags.has(null) && !tags.has(key.slice("GLOBAL.PROPERTIES.".length));
}

function extractHyperlinks(text) {
    const links = [];
    let index = 0;

    // '<hyperlink data-slug="…">': a link to an ability its name doesn't tell apart; data-global="…": the concept the
    // game links to; data-unit="…": the unit, by its DataStoreTag (RestoreDumpLinks); data-key="…": what a game link
    // to an ability names (processConceptHyperlinks)
    text = text.replace(/<hyperlink((?: data-(?:slug|global|unit|key)="[^"]*")*)>(.*?)<\/hyperlink>/g, (_, attrs, inner) => {
        const token = `__HYPERLINK_${index}__`;
        const slug = attrs.match(/data-slug="([^"]*)"/)?.[1];
        const global = attrs.match(/data-global="([^"]*)"/)?.[1];
        const unit = attrs.match(/data-unit="([^"]*)"/)?.[1];
        const key = attrs.match(/data-key="([^"]*)"/)?.[1];
        links.push({ token, inner, slug, global, unit, key });
        index++;
        return token;
    });

    return { text, links };
}

// A link written as "{<hp></hp>}" or "{LOC.CONCEPT@COMBAT_SPEED@NAME}" asks for the concept's own name, as the
// game shows it: "<hp></hp> Hit Point"
function ConceptLinkText(globalName, displayText) {
    const text = displayText.trim();
    const braced = text.match(/^\{([\s\S]*)\}$/);
    if (!braced) return text;
    const concept = jsonConceptTooltipsLocalized?.[globalName];
    if (concept?.displayHtml || concept?.name) return concept.displayHtml || concept.name;
    const icon = /^<(\w+)><\/\1>$/.test(braced[1]) ? braced[1] + " " : "";
    return icon + globalName.split(".").pop().replace(/Concept$/, "").replace(/([a-z])([A-Z])/g, "$1 $2");
}

function RemoveHyperLinks(text) {
    return text.replace(/\[hyperlink,([^\]]+)\]([\s\S]*?)\[\/hyperlink\]/g, (_, globalName, displayText) => {
        const concept = jsonConceptTooltipsLocalized?.[globalName];
        const iconHtml = concept?.icon ? `<${concept.icon}></${concept.icon}> ` : "";
        displayText = ConceptLinkText(globalName, displayText);

        const visible = `${""}${displayText.trim()}`;
        const noTooltip = `<span>${""}${displayText.trim()}</span>`;

        if (!concept) return noTooltip; // no tooltip available, just underline

        return visible;
    });
}

function processConceptHyperlinks(text) {
    return text.replace(/\[hyperlink,([^\]]+)\]([\s\S]*?)\[\/hyperlink\]/g, (_, globalName, displayText) => {
        const concept = jsonConceptTooltipsLocalized?.[globalName];
        const iconHtml = concept?.icon ? `<${concept.icon}></${concept.icon}> ` : "";
        displayText = ConceptLinkText(globalName, displayText);

        const visible = `<span style="color:white;text-decoration:underline">${""}${displayText.trim()}</span>`;
        const noTooltip = `<span style="color:white;">${""}${displayText.trim()}</span>`;

        // a unit's link opens the unit, whether or not the game's libraries give it a line of its own; before abilities,
        // whose names some units share: the Paladin's link opened Paladin, the status its aura gives (so did the
        // Penguin's, Reaper's, Longbow's and Totem of the Wild's)
        const unit = globalName.startsWith("GLOBAL.UNITS.") && (UnitByTag(globalName.slice(13), displayText) ?? UnitByLinkWords(displayText));
        if (unit) return UnitLink(displayText.trim(), unit);

        // a link to an ability ("[hyperlink,GLOBAL.PROPERTIES.INFERNAL_BLAZE]Infernal Blaze[/hyperlink]") opens the
        // ability's tooltip; alltexts.py writes no concept tooltip for one the site has. Written as the dump's links
        // are, so the ability names in plain text are not looked for in it again
        if (!concept && (abilityTagCache?.has(displayText.trim()) || AbilityLinkInOtherWords(displayText.trim()))) {
            const slug = abilityLinkSlugs.get(globalName);
            return `<hyperlink${slug ? ` data-slug="${slug}"` : ""} data-key="${globalName}">${displayText.trim()}</hyperlink>`;
        }
        if (!concept) return noTooltip; // no tooltip available, just underline

        // Hidden handler lets HandleExtraTooltips wire up the tooltip
        const handler =
            `<span class="conceptTooltipHandler" ` + `data-global="${globalName}" style="display:none"></span>`;
        return visible + handler;
    });
}

function processSpellRefs(text) {
    
    return text.replace(/\[spellref,([^\]]+)\]([\s\S]*?)\[\/spellref\]/g, (_, globalKey, displayText) => {
      
        const name = displayText.trim();

        // an ability: linked as the dump's links are, so its name is not linked again inside it
        if (abilityTagCache?.has(name)) return `<hyperlink>${name}</hyperlink>`;

        // Try looking up in your existing ability/spell JSON by name
        const ability = findBy(jsonUnitAbilitiesLocalized, "name", name) ?? findBy(jsonSpells, "name", name); // add whichever JSONs apply
 
        if (ability) {
            
            // Reuse the same statusEffectHandler pattern — gets a free tooltip
            return `<span class="statusEffectHandler">${name}</span>`;
        }
        // No match found yet — render as styled italic with the key stored
        // for future programmatic lookup (data-key is the full GLOBAL.X.Y path)
        return (
            `<span class="spellrefHandler"` +
            `data-key="${globalKey}"` +
            `"style="color:green">${name}</span>`
        );
    });
}

// A concept tooltip's key by the words a link shows: its name, its link wording ("<hp></hp> Hit Point") or their
// plural ("Provinces", "Cities"). A concept of its own (GLOBAL.ProvinceConcept) wins over a property or unit of
// the same name.
let conceptKeysByName = null;
// the icon of a unit type an enchantment affects that the game writes without one but names a passive with one: the
// passive's made white as the types' (Icons/Text, named after its words: Cosmic Overdrive's magic_origin.png; "" for
// Tier I, Units that Evolve), its bronze one, as a unit's card shows it, until it has one. The site's, not the game's,
// as Umbral Demon's: beside the other types' icons its words stood bare and higher. Only an enchantment's Affected Unit
// Types show it (SbRequisite, showSpell): the passive keeps its own icon wherever else it stands
function RequisiteIcon(words) {
    const passive = jsonUnitAbilities.find((a) => a.name === words && a.icon);
    if (!passive) return "";
    const bronze = "/evolved/Icons/UnitIcons/" + passive.icon + ".png";
    const white = "/evolved/Icons/Text/" + words.replaceAll(" ", "_").toLowerCase() + ".png";
    return `<img class="requisite-icon" src="${white}" onerror="this.onerror=null;this.src='${bronze}'" alt="" /> `;
}

function ConceptKeyByName(words) {
    if (!conceptKeysByName) {
        conceptKeysByName = new Map();
        const plural = (w) =>
            /s$/i.test(w) ? w : /[^aeiou]y$/i.test(w) ? w.slice(0, -1) + "ies" : /(x|z|ch|sh)$/i.test(w) ? w + "es" : w + "s";
        const entries = Object.entries(jsonConceptTooltipsLocalized || {}).sort(
            ([a], [b]) => a.split(".").length - b.split(".").length
        );
        for (const [key, c] of entries) {
            for (const name of [c.name, (c.displayHtml || "").replace(/<[^>]+>/g, "").trim()]) {
                if (!name) continue;
                for (const n of [name, plural(name)]) {
                    const k = n.toLowerCase();
                    if (!conceptKeysByName.has(k)) conceptKeysByName.set(k, key);
                }
            }
        }
        // and the wordings all.json links with ("Effects [hyperlink,...]are increased[/hyperlink] for Single Shot",
        // "Heroes"): each wording's most used concept
        const used = new Map();
        for (const e of jsonAllFromPOLocalized || []) {
            for (const v of Object.values(e)) {
                if (typeof v !== "string" || !v.includes("[hyperlink,")) continue;
                for (const m of v.matchAll(/\[hyperlink,(GLOBAL\.[\w.]+)\]([\s\S]*?)\[\/hyperlink\]/g)) {
                    if (!(m[1] in jsonConceptTooltipsLocalized)) continue;
                    const k = m[2].replace(/<[^>]+>/g, "").trim().toLowerCase();
                    const counts = used.get(k) || new Map();
                    counts.set(m[1], (counts.get(m[1]) || 0) + 1);
                    used.set(k, counts);
                }
            }
        }
        for (const [k, counts] of used) {
            if (!conceptKeysByName.has(k)) conceptKeysByName.set(k, [...counts].sort((a, b) => b[1] - a[1])[0][0]);
        }
    }
    return conceptKeysByName.get(words.toLowerCase());
}

// An ability's link in other words than its name: what all.json's links to it say ("Immobile" is
// [hyperlink,GLOBAL.PROPERTIES.IMMOBILIZED]) or the plural a text uses ("Animals", "Battle Mage Units"). Its tooltip, in
// those words
let abilityLinkWordings = null;
function AbilityLinkInOtherWords(words) {
    if (!abilityTagCache) return null;
    if (!abilityLinkWordings) {
        abilityLinkWordings = new Map();
        const byTag = new Map([...abilityTagCache.keys()].map((name) => [name.toLowerCase(), name]));
        for (const entry of jsonAllFromPOLocalized || []) {
            for (const text of Object.values(entry)) {
                if (typeof text !== "string" || !text.includes("[hyperlink,GLOBAL.PROPERTIES.")) continue;
                for (const m of text.matchAll(/\[hyperlink,GLOBAL\.PROPERTIES\.(\w+)\]([^\[]*?)\[\/hyperlink\]/g)) {
                    if (`GLOBAL.PROPERTIES.${m[1]}` in jsonConceptTooltipsLocalized) continue;
                    const name = byTag.get(m[1].replaceAll("_", " ").toLowerCase());
                    const wording = m[2].replace(/<[^>]+>/g, "").trim();
                    if (name && wording && !abilityTagCache.has(wording)) abilityLinkWordings.set(wording, name);
                }
            }
        }
    }
    const one = abilityLinkWordings.get(words) ?? [words.replace(/s$/, ""), words.replace(/ies$/, "y")].find((w) => w !== words && abilityTagCache.has(w));
    if (!one || !abilityTagCache.has(one)) return null;
    return abilityTagCache
        .get(one)
        .replacement.replace(`<span class="statusEffectHandler">${one}<`, `<span class="statusEffectHandler" data-ability="${one}">${words}<`);
}

const UNIT_ROLE_NAMES = [
    "Shock Unit",
    "Shield Unit",
    "Fighter Unit",
    "Magic Fighter Unit",
    "Support Unit",
    "Battle Mage Unit",
    "Skirmisher Unit",
    "Scout Unit",
    "Polearm Unit",
    "Ranged Unit",
    "Mythic Unit",
    "Tower",
    "Siegecraft",
    "Civilian",
    "Settler Unit"
];
// a class's icon: the game's white text icon
function RoleIcon(name) {
    return "/evolved/Icons/Text/" + name.replaceAll(" ", "_").toLowerCase() + ".png";
}
// what a unit moves as, most telling first: a flyer also has Land Movement
const UNIT_MOVEMENT_NAMES = ["Flying", "Floating", "Amphibious", "Water Movement", "Land Movement"];

// A unit by the words of a link to it: its name or their plural ("Decaying Zombies")
let unitsByName = null;
function UnitByLinkWords(words) {
    if (!unitsByName) {
        unitsByName = new Map();
        for (const unit of jsonUnits) {
            const name = (unit.name || "").toLowerCase();
            if (name && !unitsByName.has(name)) unitsByName.set(name, unit);
        }
    }
    const plain = words.replace(/<[^>]+>/g, "").trim().toLowerCase();
    return unitsByName.get(plain) ?? unitsByName.get(plain.replace(/s$/, "")) ?? unitsByName.get(plain.replace(/ies$/, "y"));
}

// A unit by the DataStoreTag a link of the game's names it by ("[hyperlink,GLOBAL.UNITS.ARCHON_ASTRA]", UnitExtras.json's
// tag): of the few units that share one (Champion and Raider RAIDER), the one the link's words name, else one shown
let unitsByTag = null;
function UnitByTag(tag, words) {
    if (!unitsByTag) {
        unitsByTag = new Map();
        for (const unit of jsonUnits) {
            const t = jsonUnitExtras[unit.resid]?.tag;
            if (t) unitsByTag.set(t, [...(unitsByTag.get(t) ?? []), unit]);
        }
    }
    const units = unitsByTag.get(tag) ?? [];
    const named = UnitByLinkWords(words ?? "");
    return units.find((u) => u.id === named?.id) ?? units.find((u) => !depCheckResID(u.resid)) ?? units[0];
}

// the link: underlined, with the handler HandleExtraTooltips wires the tooltip to
function UnitLink(words, unit) {
    return (
        `<span style="color:white;text-decoration:underline">${words}</span>` +
        `<span class="unitTooltipHandler" data-unit="${unit.resid}" style="display:none"></span>`
    );
}

// A unit's tooltip, as the game's: what it is, its attacks, how it moves and its upkeep. Ability links carry their own
// ability, as many share a name ("Melee Strike") with other damage
function UnitTooltip(resid) {
    const unit = jsonUnits.find((u) => String(u.resid) === String(resid));
    const loc = jsonUnitsLocalized.find((u) => u.resid === unit.resid) ?? unit;
    const ability = (entry) => findBy(jsonUnitAbilitiesLocalized, "slug", entry.slug);
    const passives = (unit.secondary_passives || []).map(ability).filter(Boolean);
    const role = passives.find((p) => UNIT_ROLE_NAMES.includes(p.name));
    const movement = UNIT_MOVEMENT_NAMES.map((name) => passives.find((p) => p.name === name)).find(Boolean);
    const about = jsonConceptTooltipsLocalized?.[ConceptKeyByName(loc.name)]?.description;
    const link = (a) =>
        `<span style="color:white;text-decoration:underline"><span class="statusEffectHandler" data-ability="${a.name}" data-slug="${a.slug}">${a.name}</span></span>`;

    const attacks = (unit.abilities || [])
        .map(ability)
        .filter((a) => a && a.name !== "Defense Mode")
        .map(
            (a) =>
                `<div class="unit-tip-attack"><img src="/evolved/Icons/UnitIcons/${a.icon}.png" alt="" />${link(a)}` +
                `<span class="unit-tip-damage">${a.damage || ""}</span></div>`
        )
        .join("");

    const tip = document.createElement("span");
    tip.innerHTML =
        `<div class="unit-tip"><div class="unit-tip-row"><span class="unit-tip-name">${loc.name.toUpperCase()}</span><span>${unit.hp}<hp></hp></span></div>` +
        (role
            ? `<div><img src="${RoleIcon(role.name)}" height="20" alt="" style="vertical-align:middle" /> ${AddTagIconsForStatusEffects(`<hyperlink>${role.name}</hyperlink>`)}</div>`
            : "") +
        (about ? `<div>${AddTagIconsForStatusEffects(about)}</div>` : "") +
        `<div class="unit-tip-stats"><span>Tier ${romanize(unit.tier || 1)}</span><span>${unit.armor}<defense></defense></span><span>${unit.resistance}<resistance></resistance></span></div>` +
        attacks +
        `<div class="unit-tip-row unit-tip-foot"><span>${movement ? link(movement) + ": " : ""}${unit.mp}<mp></mp></span>` +
        (unit.upkeep ? `<span>Upkeep: ${UnitUpkeep(unit) || "0"}</span>` : "") +
        "</div></div>";
    return tip;
}

// main function. onlyGameLinks: the text has all the game's links (a tome's description), so ability names in plain
// text are words, not links ("Heal and support your units", "Convert your people")
function AddTagIconsForStatusEffects(text, onlyGameLinks = false) {
    if (!text) return text;
    if (!abilityTagCache) buildAbilityTagCache();
    const source = text;
    text = processSpellRefs(text);
    text = processConceptHyperlinks(text);

    text = cleanTranslation(text);

    const extracted = extractHyperlinks(text);
    text = extracted.text;

    // a concept link's words stay its own: "Enters Defense Mode" links the concept, not the ability inside it too; so do
    // a unit link's, "Paladin" the unit, not Paladin, the status its aura gives
    const conceptLinks = [];
    text = text.replace(
        /<span style="color:white;text-decoration:underline">[^]*?<\/span><span class="(?:conceptTooltipHandler|unitTooltipHandler)"[^>]*><\/span>/g,
        (link) => `__CONCEPTLINK_${conceptLinks.push(link) - 1}__`
    );
    if (!onlyGameLinks) text = text.replace(abilityNamesRegex, (name) => abilityTagCache.get(name)?.replacement ?? name);
    text = text.replace(/__CONCEPTLINK_(\d+)__/g, (_, i) => conceptLinks[i]);

    for (const link of extracted.links) {
        let restored;
        const unit = link.unit && (UnitByTag(link.unit, link.inner) ?? UnitByLinkWords(link.inner));

        if (unit) {
            // the unit the game links to
            restored = UnitLink(link.inner.trim(), unit);
        } else if (link.global && jsonConceptTooltipsLocalized?.[link.global]) {
            // the concept the game links to, as a link of all.json opens it: "Overcharge" is Overcharged Spell there,
            // not the Overcharge ability
            restored =
                `<span style="color:white;text-decoration:underline">${link.inner.trim()}</span>` +
                `<span class="conceptTooltipHandler" data-global="${link.global}" style="display:none"></span>`;
        } else if (abilityTagCache.has(link.inner)) {
            // Existing: unit ability → status effect tooltip; by its slug where its name is another's too. A status's
            // icon only where the game's link names the status (a dump text's link, by gameLinkTargets)
            const key = link.key ?? gameLinkTargets.get(source)?.get(LinkWordsKey(link.inner));
            const entry = abilityTagCache.get(link.inner);
            restored = StatusLinkNamesOther(link.inner, key) ? entry.bare : entry.replacement;
            if (link.slug) restored = restored.replace('<span class="statusEffectHandler">', `<span class="statusEffectHandler" data-slug="${link.slug}">`);
        } else {
            // the game dump's links carry only their words ("<hyperlink>Provinces</hyperlink>"): find the concept by name
            const key = ConceptKeyByName(link.inner.replace(/<[^>]+>/g, "").trim());
            const unit = (!key || key.startsWith("GLOBAL.UNITS.")) && UnitByLinkWords(link.inner);

            if (unit) {
                restored = UnitLink(link.inner.trim(), unit);
            } else if (key) {
                // as a link of all.json shows: underlined, with the handler HandleExtraTooltips wires the tooltip to
                restored =
                    `<span style="color:white;text-decoration:underline">${link.inner.trim()}</span>` +
                    `<span class="conceptTooltipHandler" data-global="${key}" style="display:none"></span>`;
            } else {
                // Fallback: plain underlined text, no tooltip
                restored = AbilityLinkInOtherWords(link.inner.trim()) ?? `<hyperlink>${link.inner}</hyperlink>`;
            }
        }

        text = text.replace(link.token, restored);
    }

    text = LinksElsewhere(text, source);

    // in their spans whether Highlight Numbers is on or not: the setting's class shows them (style.css)
    text = highlightNumbersInDiv(text);

    text = RebuildBulletLists(text);
    text = text.replaceAll("<br></br>", "<br>");
    text = LinkIconGaps(text);

    return text;
}

// A link that starts with an icon (the game's "<flank></flank> Flanking", 2,500 of them) had the space after it
// underlined: the icon gets a gap of its own instead (.link-icon), as one the game wrote with none does
// ("<crit></crit>Critical Hit Chance" stood against its word). An ability's link, its icon before its tooltip's span,
// has its gap already
function LinkIconGaps(text) {
    return text.replace(
        /(<span style="color:white; ?text-decoration:underline">)<(\w+)><\/\2>(?:\s+|(?=[^<\s]))/g,
        '$1<$2 class="link-icon"></$2>'
    );
}

// A link never opens the text it stands in. An ability's name is linked wherever it stands, so Strengthened's own
// "Strengthened counters Weakened" linked Strengthened again, and a hero skill's "Gain Frost Hex" opened the casting
// ability with the same words, not the Frost Hex it inflicts. A link whose tooltip says what its text says (word for
// word, or nearly when it has the name of the thing the text belongs to: "for 2 Turns" where the other has 3) opens
// another thing of that name whose text differs (Frost Hex's: "a 20% chance of becoming Frozen"), else shows its words
// unlinked, as the game does. checktooltips.py in aow4_diff_tools reports what's left
const LINK_WORDS = /\[hyperlink,[^\]]*\]|\[\/hyperlink\]|\[\/?\w+\/?\]|<<m:|>>|<[^>]*>/g;
function TextWords(text) {
    return String(text || "")
        .replace(LINK_WORDS, " ")
        .replace(/[^\p{L}\p{N}%+-]+/gu, " ")
        .trim()
        .toLowerCase();
}
// how alike two texts read, word order kept: 1 the same, 0 nothing in common
function TextsAlike(a, b) {
    const x = a.split(" "), y = b.split(" ");
    if (!a || !b) return 0;
    let row = new Array(y.length + 1).fill(0);
    for (let i = 1; i <= x.length; i++) {
        const next = [0];
        for (let j = 1; j <= y.length; j++) next[j] = x[i - 1] === y[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]);
        row = next;
    }
    return (2 * row[y.length]) / (x.length + y.length);
}
let linkTargets = null;
function LinkTargets() {
    if (linkTargets?.abilities === jsonUnitAbilitiesLocalized) return linkTargets;
    const words = new Map(); // a text's words, once
    const wordsOf = (text) => {
        if (!words.has(text)) words.set(text, TextWords(text));
        return words.get(text);
    };
    const byName = new Map(); // an ability's name: all of that name, the dump's first
    const owners = new Map(); // a text's words: the names of what it is the text of
    const own = (text, name) => {
        const w = wordsOf(text);
        if (!w || !name) return;
        if (!owners.has(w)) owners.set(w, new Set());
        owners.get(w).add(TextWords(name.split("^")[0]));
    };
    for (const a of jsonUnitAbilitiesLocalized) {
        const name = (a.name || "").split("^")[0];
        if (!byName.has(name)) byName.set(name, []);
        byName.get(name).push(a);
        own(a.description, a.name);
    }
    for (const c of Object.values(jsonConceptTooltipsLocalized || {})) own(c.description, c.name);
    for (const s of jsonSpellsLocalized || []) own(s.description, s.name);
    for (const e of jsonAllFromPOLocalized || []) {
        if (!e.name) continue;
        for (const [key, text] of Object.entries(e)) if (typeof text === "string" && /description/i.test(key)) own(text, e.name);
    }
    linkTargets = { abilities: jsonUnitAbilitiesLocalized, wordsOf, byName, owners };
    return linkTargets;
}
function LinksElsewhere(html, source) {
    if (!html.includes("TooltipHandler") && !html.includes("statusEffectHandler")) return html;
    const { wordsOf, byName, owners } = LinkTargets();
    const mine = wordsOf(source);
    if (!mine) return html;
    const names = owners.get(mine);
    // a tooltip with this name and nearly these words, or these words
    const repeats = (name, text) => {
        const theirs = wordsOf(text);
        if (theirs === mine) return true;
        return !!names?.has(TextWords(String(name).split("^")[0])) && TextsAlike(theirs, mine) >= 0.8;
    };
    const unlinked = (words) => `<span style="color:white;">${words}</span>`;

    html = html.replace(
        /<span style="color:white;text-decoration:underline">([^]*?)<\/span><span class="conceptTooltipHandler" data-global="([^"]+)" style="display:none"><\/span>/g,
        (link, words, key) => {
            const concept = jsonConceptTooltipsLocalized?.[key];
            return concept && repeats(concept.name, concept.description) ? unlinked(words) : link;
        }
    );
    return html.replace(
        /<span style="color:white; ?text-decoration:underline">(?:<([^<>\s\/]+)><\/\1>)?<span class="statusEffectHandler"([^>]*)>([^<]*)<\/span><\/span>/g,
        (link, icon, attrs, words) => {
            const slug = attrs.match(/data-slug="([^"]*)"/)?.[1];
            const name = attrs.match(/data-ability="([^"]*)"/)?.[1] ?? words;
            // as lookupStatusEffect finds it
            const ability = (slug && findBy(jsonUnitAbilitiesLocalized, "slug", slug)) || findBy(jsonUnitAbilitiesLocalized, "name", name);
            if (!ability || !repeats(ability.name, ability.description)) return link;
            const other = (byName.get(ability.name.split("^")[0]) || []).find(
                (a) => a !== ability && wordsOf(a.description) && !repeats(a.name, a.description)
            );
            if (!other) return unlinked(words);
            const attrsElsewhere = attrs.replace(/\s*data-slug="[^"]*"/, "") + ` data-slug="${other.slug}"`;
            return link.replace(`<span class="statusEffectHandler"${attrs}>`, `<span class="statusEffectHandler"${attrsElsewhere}>`);
        }
    );
}

// The game's dump writes a nested list as "<bullet>Outer:<bulletlist></bullet><bullet>a</bullet></bulletlist>",
// closing the outer bullet early and never after its list, and some texts still carry the raw "[bulletlist]" or
// "[bullet/]". Every opening is in the right order, so rebuild the lists from them: a bullet runs until the next
// bullet of its list, its own closing tag or the list's end, and a list opened inside a bullet stays in it.
// A closing tag straight after an opening one is the misplaced kind and is dropped. Correct text is unchanged.
const BULLET_TAG = /(<bulletlist>|\[bulletlist\]|<\/bulletlist>|\[\/bulletlist\]|<bullet>|\[bullet\/\]|<\/bullet>)/i;
const BULLET_TAG_ONLY = new RegExp("^" + BULLET_TAG.source + "$", "i");
function RebuildBulletLists(text) {
    if (!/bullet/i.test(text)) return text;
    const out = [];
    const open = [false]; // per open list, whether a bullet is open in it
    let fresh = false; // just after an opening tag
    for (const part of text.split(BULLET_TAG)) {
        if (!part) continue;
        const tag = BULLET_TAG_ONLY.test(part) ? part.toLowerCase() : null;
        if (tag === null) {
            if (fresh && !part.trim()) continue;
            out.push(fresh ? part.trimStart() : part);
        } else if (tag === "<bulletlist>" || tag === "[bulletlist]") {
            out.push("<bulletlist>");
            open.push(false);
            fresh = true;
            continue;
        } else if (tag === "</bulletlist>" || tag === "[/bulletlist]") {
            if (open.length === 1) continue; // closes no list
            if (open.at(-1)) out.push("</bullet>");
            out.push("</bulletlist>");
            open.pop();
        } else if (tag === "<bullet>" || tag === "[bullet/]") {
            if (open.at(-1)) out.push("</bullet>");
            out.push("<bullet>");
            open[open.length - 1] = true;
            fresh = true;
            continue;
        } else {
            if (fresh) continue; // "</bullet>" straight after an opening: misplaced
            if (open.at(-1)) out.push("</bullet>");
            open[open.length - 1] = false;
        }
        fresh = false;
    }
    while (true) {
        if (open.at(-1)) out.push("</bullet>");
        if (open.length === 1) break;
        out.push("</bulletlist>");
        open.pop();
    }
    // a bullet left empty held a value the game fills in during play; there is none to show
    return out.join("").replaceAll("<bullet></bullet>", "");
}

function lookupStatusEffect(name, slug) {
    const effect = (slug && findBy(jsonUnitAbilitiesLocalized, "slug", slug)) || findBy(jsonUnitAbilitiesLocalized, "name", name);
    if (!effect) return name;
    // an ability a unit uses opens its own tooltip, with its damage, accuracy and actions, as in the game
    if (effect.actionPoints) return GetAbilityToolTip(effect).innerHTML;
    return createStatusEffectTooltip(effect, "status");
}

function createStatusEffectTooltip(effectData, handlerType = "status") {
    const span = document.createElement("span");
    // game-tip: at an ability tooltip's width (style.css); it stays when WireTooltipLinks takes the handler off
    span.className = "statusEffectHandler game-tip";

    let effect = effectData.name;

    // its text with live links, so a stacked tooltip can open from it (AddTagIconsForStatusEffects highlights too)
    let tag = AddTagIconsForStatusEffects(effectData.description);

    // some have no icon
    let image = "";
    if (effectData.icon) {
        const img = document.createElement("IMG");
        img.setAttribute("src", "/evolved/Icons/UnitIcons/" + effectData.icon + ".png");
        img.setAttribute("width", "30");
        img.setAttribute("height", "30");
        // centred on its name, a space before it, as a concept tooltip's: on its baseline it stood high (Hyper-Awareness)
        img.setAttribute("style", "vertical-align:middle");
        image = img.outerHTML + " ";
    }

    tag.replaceAll("<br><br>", "<br>");

    let effectplusColor = '<span style="color:white; text-decoration:underline">' + effect + "</span>";

    span.innerHTML = image + effectplusColor + "<br>" + tag;
    // its bullets 27px apart, as an ability's (BulletStruts), the words after its name
    BulletStruts(span, span.querySelector(":scope > br"));
    GlueTextIcons(span);
    addTooltipListeners(span, name.description, handlerType);
    return span.outerHTML;
}

// A link to a Province Improvement or City Structure ("Cities may build the <conduit></conduit> Altar of Marching
// Gloom") opens the structure's own card, as the game opens the structure's tooltip; null for any other link
function StructureOfLink(globalName, concept) {
    if (!globalName.startsWith("GLOBAL.STRUCTURE_UPGRADES.")) return null;
    const words = (s) => (s || "").replace(/<[^>]+>/g, "").trim().toLowerCase();
    // by name: "_teleporter___teleporter" is also an empty entry
    return jsonStructureUpgradesLocalized.find((s) => words(s.name) === words(concept.name) && s.description) ?? null;
}

function StructureTooltip(structure) {
    const card = structure_card_template.content.cloneNode(true).firstElementChild;
    return showStructure(structure.resid, false, card).firstElementChild;
}

// A link's tooltip, made when it is first opened: make() gives its HTML, or an element whose HTML it is (a tooltip is
// shown by its HTML: TurnOnTooltip, OpenStackedTooltip). Until 2026-11-26 every link's was made at once, two seconds
// after the page had loaded: 0.28s on Active Abilities, whose cards have hundreds
function LazyTooltip(el, make, type) {
    const span = document.createElement("span");
    let made = false;
    // before the tooltip's own listeners, which show it
    el.addEventListener(
        "mouseenter",
        () => {
            if (made) return;
            made = true;
            const content = make();
            span.innerHTML = typeof content === "string" ? content : (content?.innerHTML ?? "");
        },
        true
    );
    addTooltipListeners(el, span, type);
}

function HandleExtraTooltips(specificDiv) {
    const root = specificDiv ?? document;

    root.querySelectorAll(".statusEffectHandler").forEach((el) => {
        LazyTooltip(el, () => lookupStatusEffect(el.dataset.ability ?? el.innerText, el.dataset.slug), "something");
    });

    root.querySelectorAll(".unitTooltipHandler").forEach((el) => {
        if (el.previousElementSibling) LazyTooltip(el.previousElementSibling, () => UnitTooltip(el.dataset.unit), "unit");
    });

    root.querySelectorAll(".conceptTooltipHandler").forEach((el) => {
        const globalName = el.getAttribute("data-global");
        const concept = jsonConceptTooltipsLocalized?.[globalName];
        if (!concept) return;
        // Attach to the visible underlined sibling, not the hidden handler itself
        const visibleSibling = el.previousElementSibling;

        const structure = StructureOfLink(globalName, concept);
        if (structure) {
            if (visibleSibling) LazyTooltip(visibleSibling, () => StructureTooltip(structure));
            return;
        }

        // a text icon ("<hp></hp>"), or the image of a property, structure... the link is to (Seal of Transference)
        const iconHtml = concept.image
            ? `<img src="/evolved/Icons/UnitIcons/${concept.image}.png" width="30" height="30" style="vertical-align:middle"> `
            : concept.icon
              ? `<${concept.icon}></${concept.icon}> `
              : "";
        if (visibleSibling) {
            LazyTooltip(
                visibleSibling,
                () => {
                    // game-tip: at an ability tooltip's width (style.css)
                    const tip = document.createElement("div");
                    tip.className = "game-tip";
                    tip.innerHTML =
                        `<p style="color:#d7c297"><span style="font-size:16px">${iconHtml}${concept.name.toUpperCase()}</span></p>` +
                        // a list already ends its line, so the game's blank line after one needs a single <br>
                        AddTagIconsForStatusEffects(concept.description.replaceAll("</bulletlist><br><br>", "</bulletlist><br>"));
                    // its bullets 27px apart, as an ability's (BulletStruts), the words after its name
                    BulletStruts(tip, tip.firstElementChild);
                    GlueTextIcons(tip);
                    return tip.outerHTML;
                },
                "concept"
            );
        }
    });

}

function GetUnitTierAndName(id, subcultureCheck) {
    for (let i = 0; i < jsonUnits.length; i++) {
        let unit = jsonUnits[i];

        // Check if the ID matches
        if (id !== unit.id) {
            continue;
        }
        // Skip deprecated units
        if (depCheckResID(unit.resid) == true) {
            continue;
        }

        // Check if subculture matches if provided,
        if (subcultureCheck !== undefined && "sub_culture_name" in unit && unit.sub_culture_name !== subcultureCheck) {
            continue;
        }
        let unitLoc = jsonUnitsLocalized.find((entry) => entry.resid === unit.resid);

        // Prepare the unit's name
        let name = unitLoc.name;

        // Add mount special tags if applicable
        if (TakesExoticMount(unit)) {
            name += " <mountSpecial></mountSpecial>";
        }

        // its sub-culture's icon, the game's, as on its card: a list has a sub-culture's unit once for each of its
        // sub-cultures (Immortal: Cult of Tyranny, Cult of Death), which the icon tells apart
        const subculture = SubcultureOf(unit);
        if (subculture) name += ` <img class="subcultureIcon" src="/evolved/Icons/UnitIcons/${subculture.icon}.png" alt="" />`;

        // Return the formatted name and tier (the name's width: .unitListName in style.css)
        return `
            <p class="unitListName" style="overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-transform: none;">
                ${getUnitTypeTag(unit.secondary_passives)} ${name}
            </p>
            <p style="text-align: right; color: white; top: -16px; position: relative;">
                ${romanize(unit.tier)}
            </p>`;
    }
}

// a unit's groups: the game's Logic.RequisiteLogic.UnitType.Group tags it holds, by its own tags, its type's and its
// requisites' (UnitExtras.json's groups, aow4_diff_tools' unitextras.py): Giant, DemiGiant, Undead...
function UnitGroups(unit) {
    return (jsonUnitExtras[unit.resid] || {}).groups || [];
}

// a unit that takes the faction's form and its form traits: the game's Is Player Race Unit (UnitExtras.json's
// player_race), the culture units but the Observer and Magelock Cannon, and the tome units of the faction's people
function CheckIfFormUnit(unit) {
    return !!(jsonUnitExtras[unit.resid] || {}).player_race;
}

// a unit an exotic mount (a race trait's) mounts: the cavalry and the units that become cavalry with one, by the
// game's faction mounts' requisite filters (UnitExtras.json's exotic_mount)
function TakesExoticMount(unit) {
    return !!(unit && (jsonUnitExtras[unit.resid] || {}).exotic_mount);
}

// whether a unit's sub_culture_name is a sub-culture of its own, shown and listed as one: not the Architect's starting
// affinities ("Architects of Order"...), which give units nothing (UnitExtras.json's no_subculture)
function HasSubculture(unit) {
    return "sub_culture_name" in unit && !(jsonUnitExtras[unit.resid] || {}).no_subculture;
}

// its sub-culture as the game has it, its name and icon (Cultures.json, as the culture pages' tabs): none for a unit
// of no sub-culture
function SubcultureOf(unit) {
    return HasSubculture(unit) ? CultureSubcultures(unit.culture_name).find((s) => s.name == unit.sub_culture_name) : undefined;
}

function GetTomeTierAndNameTome(id) {
    let tome = findBy(jsonTomes, "id", id);
    let tomeLoc = findBy(jsonTomesLocalized, "resid", tome.resid);
    if (tome != undefined) {
        // get affinity
        let allAffinity = "";
        if (tome.affinities) {
            let affinitiesdual = tome.affinities.split(", ");

            for (let i = 0; i < affinitiesdual.length; i++) {
                if (affinitiesdual[i].indexOf("reputa") == -1) {
                    let affinities = affinitiesdual[i].split(" ");
                    allAffinity += affinities[0] + affinities[1];

                    allAffinity = expandTags(allAffinity);
                    allAffinity = allAffinity.replaceAll(",", "");
                }
            }
        }

        return allAffinity + " " + romanize(tome.tier) + " - " + tomeLoc.name;
    } else {
        return null;
    }
}

// Units.html?unit=<id>. With no unit, or an id no unit has (a link from before an update took the unit out), it says
// so and where units are found: it stopped on the missing unit, the page left empty under the menu
function ShowUnitFromLink() {
    const unitID = searchParams.get("unit");
    const unit = unitID ? findBy(jsonUnits, "id", unitID) : null;
    if (!unit) {
        document.getElementById("dataHolder").innerHTML =
            '<div class="textblocktitle">' + (unitID ? "No such unit" : "No unit picked") + "</div>" +
            '<p class="no-unit">' +
            (unitID ? "No unit has the id <b>" + unitID.replace(/[<>&"]/g, "") + "</b>. " : "") +
            'Find a unit with <a href="/evolved/HTML/Search.html">Search</a>, or on its page in the Units menu.</p>';
        return;
    }
    const unitLoc = findBy(jsonUnitsLocalized, "resid", unit.resid);

    document.title = "Age of Wonders 4 Evolved - " + (unitLoc ?? unit).name;
    showUnitFromString(unitID, "dataHolder");
}

function ShowSpellFromLink() {
    const paramMap = [
        {
            key: "skill",
            title: "Hero Skill",
            action: showHeroSkillFromString
        },
        {
            key: "spell",
            title: (id) => findBy(jsonSpells, "id", id)?.name ?? "Spell",
            action: showSpellFromString
        },
        {
            key: "siege",
            title: "Siege Project",
            action: showSiegeProjectFromString
        },
        {
            key: "governance",
            title: "Governance",
            action: showHeroGovernanceFromString
        },
        {
            key: "wonder",
            title: "Wonder",
            action: (id) => location.replace("/evolved/HTML/" + SiteLink(jsonSpellBook.sites.find((s) => s.id === id)))
        },
        {
            key: "tome",
            title: "Tome",
            action: showTomeFromString
        },
        {
            key: "structure",
            title: "Structure",
            action: showStructureFromString
        },
        {
            // a society or form trait (Traits.json), or a Vision of Destiny one (FactionCreation.json): a unit's origins link here.
            // Its card is the Faction Traits page's (Data/empire.js)
            key: "trait",
            title: (id) => (findBy(jsonFactionCreation2, "id", id) || findBy(jsonFactionCreation, "id", id))?.name ?? "Trait",
            action: async (id, divID) => {
                const thing = typeof EmFactionThings === "function" && EmFactionThings().find((e) => e.id === id);
                if (thing) return SbShowCards([EmFactionCard(thing)], divID);
                showTrait(id, await spawnSpellCardSingle(id, divID));
            }
        }
    ];

    for (const { key, title, action } of paramMap) {
        const id = searchParams.get(key);
        if (id) {
            const titleText = typeof title === "function" ? title(id) : title;
            document.title = `Age of Wonders 4 Evolved - ${titleText}`;
            action(id, "dataHolder");
            return;
        }
    }
}

function getUnitTypeTag(passivesList) {
    // Mapping slugs to their corresponding HTML tags
    const slugToTag = {
        "000003e300004ea6": "<unitFighter></unitFighter>",
        "000003bd000028b7": "<unitShock></unitShock>",
        "000003e600000492": "<unitSkirmisher></unitSkirmisher>",
        "000003bd000020c0": "<unitSupport></unitSupport>",
        "000003fe00000060": "<unitScout></unitScout>",
        "0000039f000016f1": "<unitRanged></unitRanged>",
        "0000049700003951": "<unitMagicFighter></unitMagicFighter>",
        "000003e300004c86": "<unitBattlemage></unitBattlemage>",
        "0000039f000016f2": "<unitPolearm></unitPolearm>",
        "0000039f000016f0": "<unitShield></unitShield>",
        "0000041b00001910": "<unitTower></unitTower>",
        "000003fe00000020": "<unitSiegecraft></unitSiegecraft>",
        "000003e300004e9f": "<unitMythic></unitMythic>",
        "000003fe000000c6": "<unitSettler></unitSettler>",
        "000003ec000021b1": "<unitCivilian></unitCivilian>"
    };

    // Loop through the passives list and return the appropriate tag
    for (let i = 0; i < passivesList.length; i++) {
        const tag = slugToTag[passivesList[i].slug];
        if (tag) {
            return tag; // Return the tag if found
        }
    }

    // Return an empty string if no matching tag is found
    return "";
}

function AddListView(list, parent) {
    // add list view first
    if (parent != undefined) {
        // but only if its a non-tiered one, if tiered only do the first one
        if (parent.indexOf("Tier") != -1 && parent.indexOf("Tier I ") == -1) {
            return;
        }
    }
    let buttonHolder;
    if (parent === undefined) {
        buttonHolder = document.getElementById("buttonHolder");
    } else {
        buttonHolder = document.getElementById(parent);
    }
    let btn = document.createElement("BUTTON");

    btn.className = "w3-bar-item w3-button tablink listViewButton";
    btn.type = "button";
    btn.innerHTML = "&#9776";
    btn.setAttribute("onclick", 'openDiv(event, "' + list + '")');

    let firstChild = buttonHolder.firstChild;
    buttonHolder.insertBefore(btn, firstChild);
}

function SetButtonsAndDivs(list, parent, cardType, otherParent, subcultureCheck) {
    AddListView(list, parent);
    let buttonHolder;
    let subcultureCheck2;

    for (let i = 0; i < list.length; i++) {
        subcultureCheck2 = subcultureCheck;
        if (list[i].includes(",")) {
            let test = list[i].split(",");

            subcultureCheck2 = test[1];
            list[i] = test[0];
        }
        if (parent === undefined) {
            buttonHolder = document.getElementById("buttonHolder");
        } else {
            buttonHolder = document.getElementById(parent);
        }
        let dataHolder;
        if (otherParent === undefined) {
            dataHolder = document.getElementById("dataHolder");
        } else {
            dataHolder = document.getElementById(otherParent);
        }
        let div = document.createElement("DIV");
        div.className = "w3-container w3-border city";
        if (subcultureCheck2 == undefined) {
            div.setAttribute("id", list[i]);
        } else {
            div.setAttribute("id", list[i] + subcultureCheck2);
        }
        dataHolder.appendChild(div);

        let btn = document.createElement("BUTTON");
        btn.className = "w3-bar-item w3-button tablink";
        btn.type = "button";
        if (subcultureCheck2 == undefined) {
            btn.setAttribute("id", list[i] + "-button");
        } else {
            btn.setAttribute("id", list[i] + subcultureCheck2 + "-button");
        }

        switch (cardType) {
            case "unitTomeIcon":
                let splitIcon = list[i].split(":");
                div.setAttribute("id", splitIcon[0]);
                btn.setAttribute("id", splitIcon[0] + "-button");
                const lookUpTome = findBy(jsonTomes, "id", splitIcon[1]);
                btn.innerHTML =
                    '<img style="float:left;" src="/evolved/Icons/TomeIcons/' +
                    lookUpTome.icon +
                    ".png\" width='25px'\">" +
                    GetUnitTierAndName(splitIcon[0]);
                AddTriangleForDLCUnits("Unit", splitIcon[0], btn);
                showUnitFromString(splitIcon[0], splitIcon[0]);
                btn.setAttribute("onclick", "openDiv(event,'" + splitIcon[0] + "')");
                break;
            case "unit":
                if (subcultureCheck2 == undefined) {
                    showUnitFromString(list[i], list[i]);
                    btn.innerHTML = GetUnitTierAndName(list[i]);
                    btn.setAttribute("onclick", "openDiv(event,'" + list[i] + "',)");
                } else {
                    showUnitFromString(list[i], list[i] + subcultureCheck2, subcultureCheck2);
                    btn.innerHTML = GetUnitTierAndName(list[i], subcultureCheck2);
                    btn.setAttribute("onclick", "openDiv(event,'" + list[i] + subcultureCheck2 + "',)");
                }

                break;
            case "subcultureUnit":
                showUnitFromString(list[i], list[i]);
                btn.innerHTML = GetUnitTierAndName(list[i]);
                btn.setAttribute("onclick", "openDiv(event,'" + list[i] + "',)");
                break;
            case "tome":
                showTomeFromList2(list[i], list[i]);
                btn.innerHTML = GetTomeTierAndNameTome(list[i]);
                btn.setAttribute("onclick", "openDiv(event,'" + list[i] + "',)");
                break;
            case "searchUnit":
                if (subcultureCheck2 != undefined) {
                    //ignore if architect cause its not true subcultures

                    showUnitFromString(list[i], list[i] + subcultureCheck2, subcultureCheck2);
                    btn.innerHTML = GetUnitTierAndName(list[i], subcultureCheck2);
                    btn.setAttribute("onclick", "openDiv(event,'" + list[i] + subcultureCheck2 + "',true)");
                } else {
                    showUnitFromString(list[i], list[i]);
                    btn.innerHTML = GetUnitTierAndName(list[i]);
                    btn.setAttribute("onclick", "openDiv(event,'" + list[i] + "',true)");
                }

                break;
            case "searchSpell":
                showSpellFromString(list[i], list[i]);
                btn.innerHTML = findBy(jsonSpells, "id", list[i]).name;
                btn.setAttribute("onclick", "openDiv(event,'" + list[i] + "')");

                break;
        }

        if (cardType in TIER_LIST_TYPES) {
            btn.dataset.tier = div.dataset.tier =
                cardType === "tome" ? (findBy(jsonTomes, "id", list[i])?.tier ?? 0) : UnitTierOf(list[i].split(":")[0], subcultureCheck2);
        }

        buttonHolder.appendChild(btn);

        AddTriangleForDLCUnits(cardType, list[i], btn);
    }

    if (cardType in TIER_LIST_TYPES && list.length > 1) AddTierFilter(buttonHolder, TIER_LIST_TYPES[cardType]);
}

// the lists with tier buttons: the Units and Tomes pages', and Search's units
const TIER_LIST_TYPES = { unit: "units", unitTomeIcon: "units", subcultureUnit: "units", tome: "tomes", searchUnit: "units" };

function UnitTierOf(id, subculture) {
    const units = jsonUnits.filter((u) => u.id === id && depCheckResID(u.resid) != true);
    return (units.find((u) => subculture === undefined || u.sub_culture_name === subculture) ?? units[0])?.tier ?? 0;
}

// The tier buttons at the top of a Units or Tomes page's sidebar, and of Search's Units: they filter its list and its cards.
// One choice for the page, so it stays when another subculture is picked or another search made (a list made after the
// choice takes it at once); a tier its list doesn't have is greyed out. None for a list with no tiers at all (a pact's tomes)
let tierShown = 0;
function AddTierFilter(holder, kind) {
    const tiers = new Set([...holder.querySelectorAll("[data-tier]")].map((b) => Number(b.dataset.tier)));
    tiers.delete(0);
    if (!tiers.size) return;
    const bar = document.createElement("div");
    bar.className = "tier-filter";
    bar.dataset.kind = kind;
    for (const tier of [0, 1, 2, 3, 4, 5]) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = tier ? romanize(tier) : "All";
        btn.title = tier ? "Tier " + romanize(tier) + " " + kind : "All tiers";
        btn.dataset.filterTier = tier;
        btn.disabled = tier !== 0 && !tiers.has(tier);
        btn.classList.toggle("tier-on", tier === tierShown);
        btn.onclick = () => FilterTier(tier);
        bar.append(btn);
    }
    const none = document.createElement("div");
    none.className = "tier-none";
    none.hidden = true;
    holder.prepend(bar, none);
    if (tierShown) FilterTier(tierShown, true);
}

// keepView: leave the cards showing as they are (a list just made: Search's next search shows all it found)
function FilterTier(tier, keepView) {
    tierShown = tier;
    for (const el of document.querySelectorAll("[data-tier]")) el.classList.toggle("tier-hidden", tier !== 0 && Number(el.dataset.tier) !== tier);
    for (const bar of document.querySelectorAll(".tier-filter")) {
        for (const btn of bar.children) btn.classList.toggle("tier-on", Number(btn.dataset.filterTier) === tier);
        const none = bar.nextElementSibling;
        none.hidden = tier === 0 || bar.parentElement.querySelector(`[data-tier="${tier}"]`) !== null;
        none.textContent = none.hidden ? "" : "No Tier " + romanize(tier) + " " + bar.dataset.kind + " here.";
    }
    if (keepView) return;
    // the card being read isn't of this tier: all that are
    if (document.getElementById(currentView)?.classList.contains("tier-hidden")) {
        document.getElementById(currentView + "-button")?.closest(".w3-bar")?.querySelector(".listViewButton")?.click();
    }
}

// A Units or Tomes page opens on its list's first entry (of the tier shown), not on all its cards: ☰ shows them all
function OpenFirstEntry(holder) {
    (holder.querySelector(".tablink[data-tier]:not(.tier-hidden)") ?? holder.querySelector(".listViewButton"))?.click();
}

function AddTriangleForDLCUnits(type, string, div) {
    let DLCCheck = CheckForDLCContent(type, string);
    if (DLCCheck != null) {
        let triangle = document.createElement("DIV");
        triangle.className = DLCCheck.replace(" ", "") + "triangle";
        div.appendChild(triangle);
    }
}

function CheckForDLCContent(type, string) {
    let unit;
    if (type.toLowerCase().indexOf("unit") != -1) {
        unit = findBy(jsonUnits, "id", string);
    }
    if (type.toLowerCase() == "tome") {
        unit = findBy(jsonTomes, "id", string);
    }

    if (unit != undefined && "DLC" in unit) {
        return unit.DLC;
    }
    return null;
}

function SetCollapsibleButtonsAndDivs(overwrite, list, cardType) {
    let modName,
        description,
        cost,
        type,
        tier,
        i,
        nameString = "";
    let buttonHolder = document.getElementById("buttonHolder");
    let btn = document.createElement("BUTTON");
    btn.type = "button";

    btn.innerHTML = overwrite + " (" + list.length + ")";
    if (cardType != "unit" && cardType.indexOf("search") === -1) {
        btn.setAttribute("onclick", "openDiv(event,'" + overwrite + "')");
        btn.setAttribute("id", overwrite + "-button");
    } else if (cardType.indexOf("search") != -1) {
        btn.setAttribute("onclick", "openDiv(event,'" + overwrite + "',true)");
        btn.setAttribute("id", overwrite + "-button");
    }

    buttonHolder.appendChild(btn);
    let dataHolder;
    if (cardType != "unit" && cardType != "searchUnit") {
        btn.className = "w3-bar-item w3-button tablink";
        dataHolder = document.getElementById("dataHolder");

        let div = document.createElement("DIV");

        div.className = "w3-container w3-border city";
        div.setAttribute("id", overwrite);

        dataHolder.appendChild(div);
    }

    switch (cardType) {
        case "spell":
            showSpellFromList(list, overwrite);
            break;
        case "searchSiege":
            showSiegeProjects(list, overwrite);
            break;
        case "searchEmpire":
            showEmpireTrees(list, overwrite);
            break;
        case "searchStruct":
            showStructures(list, overwrite);
            break;
        case "searchSpell":
            showSpellFromList(list, overwrite);
            break;
        case "tome":
            showTomeFromList2(list, overwrite);
            break;

        case "unit":
            // a sidebar button as the others, which folds the list open (Search's Units)
            btn.className = "w3-bar-item w3-button collapsibleUnits";
            let content = document.createElement("DIV");
            content.setAttribute("id", overwrite + "-button");
            content.className = "contentUnits";
            buttonHolder.append(content);
            break;
    }
}

async function openDiv(evt, cityName, search) {
    if (cityName != undefined) {
        currentView = cityName;
    }

    let i, x, tablinks;
    x = document.getElementsByClassName("city");
    for (i = 0; i < x.length; i++) {
        x[i].style.display = "none";
    }

    closeTabLinks(cityName);

    if (evt != null) {
        evt.currentTarget.classList.add("w3-red");
    }
    if (cityName.indexOf(",") != -1) {
        // the cards beside the clicked ☰ (a subculture page has a dataHolder0, 1, ... per subculture)
        let parentDiv = evt?.currentTarget?.closest(".w3-container")?.querySelector("[id^='dataHolder']");
        if (parentDiv == undefined) {
            parentDiv = document.getElementById("dataHolder");
        }
        if (parentDiv == undefined) {
            parentDiv = document.getElementById("dataHolder1");
        }
        if (parentDiv == undefined) {
            parentDiv = document.getElementById("dataHolder2");
        }

        // Get all direct children of the parent div
        let children = parentDiv.children;

        // Loop through each child and set its display to "block"
        for (let j = 0; j < children.length; j++) {
            children[j].style.display = "block";
        }
    } else {
        let currentEl = document.getElementById(cityName);
        if (currentEl != null) {
            currentEl.style.display = "block";
        }

        let currenturl = window.location.href.split("?")[0];
        let currentadditive = currenturl.split("&")[1];
        if (currentadditive === undefined) {
            currentadditive = "";
        }
        if (search === undefined) {
            window.history.replaceState({}, "foo", currenturl + "?type=" + cityName + "&" + currentadditive);
        }

        if (sorting != undefined) {
            let splits = sorting.split(":");
            setTimeout(function () {
                sortDivs(splits[0], splits[1]);
            }, 50);
        }
    }
}

function closeTabLinks(cityName) {
    tablinks = document.getElementsByClassName("tablink");
    for (i = 0; i < tablinks.length; i++) {
        if (tablinks[i].id != cityName + "-button") {
            tablinks[i].className = tablinks[i].className.replace(" w3-red", "");
        }
    }
}

function addUnitTypeIcon(a, holder, origin) {
    let icontext,
        iconsrc,
        iconName,
        j,
        btn,
        imag,
        spa = "";

    let unitAbilityLoc = jsonUnitAbilitiesLocalized.find((entry) => entry.slug === a);
    let unitAbilityEN = jsonUnitAbilities.find((entry) => entry.slug === a);
    icontext = AddTagIconsForStatusEffects(unitAbilityLoc.description);
    icontext = icontext.replaceAll("<bulletlist></bullet>", "<bulletlist>");
    icontext = icontext.replaceAll("</bullet></bulletlist>", "</bullet></bullet></bulletlist>");
    icontext = icontext.replaceAll("<br></br>", "<br>");

    let unitType = "";
    iconsrc = unitAbilityLoc.icon;
    iconName = unitAbilityLoc.name;

    iconName = iconName.toUpperCase();
    btn = document.createElement("DIV");
    btn.className = "unittype_icon";
    imag = document.createElement("IMG");
    spa = document.createElement("SPAN");
    imag.setAttribute("src", "/evolved/Icons/UnitIcons/" + iconsrc + ".png");
    imag.setAttribute("onerror", "this.setAttribute('src','" + errorImage + "')");
    imag.setAttribute("width", "40");
    imag.setAttribute("height", "40");

    spa.innerHTML =
        '<img style="float:left; height:30px; width:30px" src="/evolved/Icons/UnitIcons/' +
        iconsrc +
        '.png"><p class="abilityHighLighter" style="color: #d7c297;>' +
        '<span  style="font-size=20px;">' +
        iconName +
        "</span></p>" +
        "</br>" +
        icontext;
    iconName = unitAbilityEN.name;

    if (origin !== "") {
        if (UNIT_ROLE_NAMES.includes(iconName)) {
            const unitRole = origin.querySelector("img#unit_role"); // no need for [0]
            const unitType = iconsrc;

            unitRole.setAttribute("src", RoleIcon(unitAbilityEN.name));
        }
    }
    addTooltipListeners(btn, spa);
    btn.appendChild(imag);
    holder.appendChild(btn);

    return unitType;
}

function addAbilityslot(a, holder, list, enchant, uniqueMedal) {
    let abilityName,
        abilityIcon,
        abilityDam,
        abilityAcc,
        abilityRange,
        abilityType,
        abilityNote,
        abilityReq,
        abilityMod = "";

    const abilityEn = jsonUnitAbilities.find((entry) => entry.slug === a);
    const abilityLoc = jsonUnitAbilitiesLocalized.find((entry) => entry.slug === abilityEn.slug);

    abilityDam = "";
    if ("damage" in abilityLoc) {
        abilityDam = abilityLoc.damage;
    }
    // the damage as the card shows it: with a purple * after each number an enchantment changed
    let abilityDamShown = abilityDam;

    abilityType = abilityLoc.actionPoints;

    abilityRange = abilityLoc.range;

    abilityName = abilityLoc.name;

    let abilityHasMedal = false;
    if (GetChampionMedalText(uniqueMedal, abilityEn.name) != null) {
        abilityName += " <champion></champion>";
        // add note about the levelup change
        abilityHasMedal = true;
    }

    abilityIcon = abilityLoc.icon;
    if (abilityIcon == undefined) {
        abilityIcon = "";
    }

    abilityReq = "";
    if ("requisites" in abilityLoc) {
        abilityReq = abilityLoc.requisites;
    }

    if ("modifiers" in abilityLoc) {
        for (let l = 0; l < abilityLoc.modifiers.length; l++) {
            // a diamond doesn't raise the line (a row with them was 49px, one without 40: .unit_abilityslot)
            abilityName += '<span style="color:#addd9e;font-size: 20px;line-height: 1">&#11049</span>';
        }
    }

    // the enchantments on the unit: what they do to this ability (UnitEnchantments.json, by its requisites)
    const enchantAttacks = EnchantAttacksOn(a, list);
    let enchantedAbility = abilityLoc;
    if (enchantAttacks.length > 0) {
        const changed = ApplyEnchantAttacks(abilityLoc, enchantAttacks);
        if (changed.changed || changed.notes.length > 0) {
            abilityDam = changed.damage;
            abilityDamShown = changed.damageMarked;
            // the game's lines for them join the ability's own modifiers, a diamond each as those have, in the
            // enchantments' purple (the maintainer, 2026-11-24: was the own green, and a purple * after them all)
            for (const note of changed.notes) abilityName += '<span style="color:#aa84f6;font-size: 20px;line-height: 1">&#11049</span>';
            enchantedAbility = {
                ...abilityLoc,
                damage: changed.damage,
                range: changed.range,
                accuracy: changed.accuracy,
                enchantMarked: changed.marked,
                modifiers: [...(abilityLoc.modifiers || []), ...changed.notes]
            };
        }
    }
    // its critical hit chance, for its tooltip (after the range, where it is not 0)
    const crit = CritChanceOf(a, enchantAttacks);
    if (crit.total > 0) {
        enchantedAbility = {
            ...enchantedAbility,
            crit: crit.total,
            enchantMarked: { ...(enchantedAbility.enchantMarked || {}), crit: crit.enchanted }
        };
    }

    // add notes

    let Cooldown = "";
    let Once = "";
    // jsonUnitAbilities english;

    if ("notes" in abilityLoc) {
        for (let l = 0; l < abilityLoc.notes.length; l++) {
            if (abilityLoc.notes[l] === undefined) {
            } else {
                if (abilityEn.notes[l].note.indexOf("Cooldown") != -1) {
                    Cooldown = abilityLoc.notes[l].note;
                }
                if (abilityEn.notes[l].note.indexOf("once per") != -1) {
                    Once = abilityLoc.notes[l].note;
                }
            }
        }
    }
    let Melee = "";
    let Magic = "";
    if ("requisites" in abilityLoc) {
        for (let l = 0; l < abilityLoc.requisites.length; l++) {
            if (abilityLoc.requisites[l] === undefined) {
            } else {
                if (
                    abilityEn.requisites[l].requisite.indexOf("Melee") != -1 ||
                    abilityEn.requisites[l].requisite.indexOf("Missile") != -1
                ) {
                    Melee = abilityLoc.requisites[l].requisite;
                }
                if (abilityEn.requisites[l].requisite.indexOf("Magic") != -1) {
                    Magic = abilityLoc.requisites[l].requisite;
                }
            }
        }
    }

    abilityRange = abilityRange + "<range></range>";
    abilityAcc = abilityLoc.accuracy + "<accuracy></accuracy>";

    let tooltipName = document.createElement("SPAN");
    let btn = document.createElement("DIV");
    tooltipName.innerHTML = "test";
    btn.className = "unit_abilityslot";
    let imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";
    let tex = document.createElement("DIV");
    tex.className = "tooltip";
    tex.innerHTML = abilityName;
    tex.setAttribute("style", "color:white");
    let dam = document.createElement("DIV");
    dam.className = "ability_damage";
    dam.innerHTML = abilityDamShown;

    let abilityIconType = "";
    ClipOpaqueAbilityIcon(imag);
    imag.setAttribute("src", "/evolved/Icons/UnitIcons/" + abilityIcon + ".png");

    abilityIconType = GetAbilityBackground(abilityDam);

    imag.setAttribute(
        "style",
        'background-image: url("/evolved/Icons/Interface/' +
            abilityIconType +
            '.png");background-repeat: no-repeat;background-size: 40px 40px'
    );

    imag.setAttribute("onerror", "this.setAttribute('src','" + errorImage + "')");
    imag.setAttribute("width", "40");
    imag.setAttribute("height", "40");
    // the picture with its small icons in its lower corners, their bottoms on its bottom edge, in a box of their own
    // (.unit_ability_pic), centred in the row: from the row's bottom they went down with it when the name or damage
    // took a second line, and a name with diamonds (a 49px row) had them hang 5px below the picture
    const pic = document.createElement("div");
    pic.className = "unit_ability_pic";
    pic.appendChild(imag);
    let imageExtra;
    if (Cooldown != "") {
        imageExtra = document.createElement("IMG");
        imageExtra.setAttribute("src", "/evolved/Icons/Text/turn.png");
        imageExtra.setAttribute("style", " position: absolute; height: 18px; left: 0px;top: 22px;");
        pic.append(imageExtra);
    }

    if (Once != "") {
        imageExtra = document.createElement("IMG");
        imageExtra.setAttribute("src", "/evolved/Icons/Text/once.png");
        imageExtra.setAttribute("style", " position: absolute; height: 18px; left: 0px;top: 22px;");
        pic.append(imageExtra);
    }

    if (Melee != "") {
        imageExtra = document.createElement("IMG");
        imageExtra.setAttribute("src", "/evolved/Icons/Text/armor_small.png");
        imageExtra.setAttribute("style", " position: absolute; height: 15px; left: 30px;top: 24px;");
        pic.append(imageExtra);
    }

    if (Magic != "") {
        imageExtra = document.createElement("IMG");
        imageExtra.setAttribute("src", "/evolved/Icons/Text/resistance_small.png");
        imageExtra.setAttribute("style", " position: absolute; height: 15px; left: 30px;top: 25px;");
        pic.append(imageExtra);
    }

    let spa = GetAbilityToolTip(enchantedAbility, uniqueMedal);

    if (abilityEn.name.indexOf("Defense Mode") > -1) {
        spa.innerHTML =
            '<div class="leftAbility" style="color:#d7c297;"> <p class="abilityHighLighter">' +
            abilityName.toUpperCase() +
            "</p>";
        spa.innerHTML += '<div style="clear:both"> </div>' + "<br>";
        spa.innerHTML += AddTagIconsForStatusEffects(abilityLoc.description);
        BulletStruts(spa, spa.querySelector(":scope > br"));
        GlueTextIcons(spa);
        dam.innerHTML = "";
    }

    if (enchant) {
        btn.setAttribute(
            "style",
            "background-image: linear-gradient(to right, rgb(95 47 162 / 0%), rgb(146 47 162 / 25%), rgb(222 88 228 / 50%), rgb(138 47 162 / 26%), rgb(151 47 162 / 0%));"
        );
        btn.classList.add("unit_enchant_row");
    }

    holder.append(btn);
    btn.ability = abilityEn;
    btn.appendChild(pic);
    // the name and the damage centred in the row, as the picture is
    let divider = document.createElement("div");
    divider.setAttribute("style", "display: flex;justify-content: space-between;align-items: center;width: 100%;");
    divider.append(tex);
    divider.append(dam);
    btn.append(divider);

    addTooltipListeners(tex, spa);
}

// An ability's picture whose art fills its whole square (Ice Nova's: a dark square with a diamond drawn on it, 11 of
// the game's unit icons) is cut to the ability frame's diamond, inside which the others' art lies: its corners hid
// the frame and stood out as a black square. Checked once its picture has loaded, by its corners' alpha at 16px: the
// picture decoded and made small off the page's thread (createImageBitmap), once per picture. Until 2026-11-26 drawn on
// a canvas on it, which decoded it there: 0.1s of a page of cards (the same 8 of the 3152 pictures fill their square)
const opaqueAbilityIcons = new Map();
let abilityIconCanvas = null;
async function AbilityIconFillsSquare(img) {
    try {
        const bitmap = await createImageBitmap(img, { resizeWidth: 16, resizeHeight: 16, resizeQuality: "low" });
        abilityIconCanvas ??= Object.assign(document.createElement("canvas"), { width: 16, height: 16 });
        const ctx = abilityIconCanvas.getContext("2d", { willReadFrequently: true });
        ctx.clearRect(0, 0, 16, 16);
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const data = ctx.getImageData(0, 0, 16, 16).data;
        const alpha = (x, y) => data[(y * 16 + x) * 4 + 3];
        return alpha(0, 0) > 200 && alpha(15, 0) > 200 && alpha(0, 15) > 200 && alpha(15, 15) > 200;
    } catch (e) {
        // a picture the page may not read: left as it is
        return false;
    }
}
function ClipOpaqueAbilityIcon(img) {
    img.addEventListener("load", async () => {
        const src = img.currentSrc || img.src;
        if (!opaqueAbilityIcons.has(src)) opaqueAbilityIcons.set(src, AbilityIconFillsSquare(img));
        img.classList.toggle("ability_icon_clipped", await opaqueAbilityIcons.get(src));
    });
}

function GetAbilityBackground(abilityDam) {
    if (!abilityDam) return "ability_icon";

    const splitDamageString = abilityDam.split(">");
    const damageType = splitDamageString[0].toLowerCase();

    const map = {
        phys: "ability_icon_phys",
        frost: "ability_icon_frost",
        blight: "ability_icon_blight",
        spirit: "ability_icon_spirit",
        fire: "ability_icon_fire",
        lightning: "ability_icon_light"
    };

    // find the first key that matches
    for (const key in map) {
        if (damageType.includes(key)) {
            return map[key];
        }
    }

    return "ability_icon"; // fallback
}

// The champion medal's text for this ability, or null. A medal named after the ability ("Champion Heal") applies whole;
// one for several abilities ("Champion Seals") has a "Name:" section per ability, split by <br></br>, each maybe
// after a subculture icon tag
function GetChampionMedalText(uniqueMedal, abilityName) {
    if (uniqueMedal == null) {
        return null;
    }
    if (uniqueMedal.name.split("Champion ")[1] == abilityName) {
        return uniqueMedal.description;
    }
    const section = uniqueMedal.description
        .split("<br></br>")
        .find((part) => part.replace(/^(<\w+><\/\w+>)+/, "").startsWith(abilityName + ":"));
    return section ?? null;
}

// An ability's tag as a box in its kind's colour, Melee, Missile and Magic with the defence or resistance they go
// against (.ability-tag), that opens the tag's concept on hover, as the game's link of it does (the maintainer,
// 2026-12-22: "Can we return to the squares but have them still show the concepts on hover?"; for a few hours they were
// the game's line of links, "Melee, Base, Single Shot"). The dump writes a tag's words only ("<hyperlink>Single
// Shot</hyperlink>"); its concept is the one the game's text of those words links, which all.json holds as a hyperlink
// (CONCEPT@MELEE_ABILITY "[hyperlink,GLOBAL.MeleeConcept]Melee[/hyperlink]", ABILITYREQ@SINGLE_SHOT's
// EnchantingNonRepeatingConcept, CONCEPT@RANGED_ABILITY's "Missile"): one concept to each of the eleven tags. A tag the
// dump writes without a link (Giant Smash, Blood Drain: an ability's own) is a box that opens nothing
const ABILITY_TAG_KINDS = {
    "GLOBAL.MeleeConcept": ["#3b2826", "<defense></defense>"],
    "GLOBAL.RangedConcept": ["#383125", "<defense></defense>"],
    "GLOBAL.MagicConcept": ["#262f42", "<resistance></resistance>"],
    "GLOBAL.SupportConcept": ["#263b38", ""],
    "GLOBAL.DebuffConcept": ["#3c2642", ""],
    "GLOBAL.SummoningAbilityConcept": ["#422631", ""],
    "GLOBAL.BaseAbilityConcept": ["#5d5d5c", ""],
};
let abilityTagConcepts = null;
function AbilityTag(text) {
    const words = (text || "").replace(/<[^>]+>/g, "").trim();
    if (!words) return "";
    let concept = null;
    if (/^<hyperlink>/.test(text.trim())) {
        if (!abilityTagConcepts) {
            abilityTagConcepts = new Map();
            for (const entry of jsonAllFromPOLocalized) {
                const link = (entry.hyperlink || "").match(/^\[hyperlink,([^\]]+)\]([\s\S]*?)\[\/hyperlink\]$/);
                if (!link || !jsonConceptTooltipsLocalized?.[link[1]]) continue;
                const said = link[2].replace(/<[^>]+>/g, "").trim();
                if (!abilityTagConcepts.has(said)) abilityTagConcepts.set(said, link[1]);
            }
        }
        concept = abilityTagConcepts.get(words) ?? null;
    }
    const [colour, icon] = ABILITY_TAG_KINDS[concept] ?? ["#2e2e28", ""];
    const box =
        `<span class="ability-tag${concept ? " ability-tag-link" : ""}" style="background-color:${colour}">` +
        icon +
        words +
        "</span>";
    // the hidden handler HandleExtraTooltips gives the box before it its concept's tooltip, as a link's
    return concept ? box + `<span class="conceptTooltipHandler" data-global="${concept}" style="display:none"></span>` : box;
}

// gameText: its texts with the game's links alone where the site has the game's (knownGameTexts: WmCardText), a hero
// item's or skill's ability on its card
function GetAbilityToolTip(ability, uniqueMedal, { gameText = false } = {}) {
    const markup = (text) => AddTagIconsForStatusEffects(text, gameText && knownGameTexts.has(text));
    // get template
    const abiltyTemplate = ability_slot_template.content.cloneNode(true);
    const element = abiltyTemplate.firstElementChild;

    // name and damage
    let abilityName = element.querySelector("#abilityName");
    abilityName.innerHTML = ability.name.toUpperCase();

    // a number an enchantment changed with a purple *, as on the card (ApplyEnchantAttacks)
    const marked = ability.enchantMarked || {};
    let abilityDam = element.querySelector("#abilityDamage");
    abilityDam.innerHTML = marked.damage || ability.damage;

    // ability icon
    let abilityIcon = element.querySelector("#abilityIcon");
    ClipOpaqueAbilityIcon(abilityIcon);
    let abilityBackground = GetAbilityBackground(ability.damage);
    abilityIcon.setAttribute("src", "/evolved/Icons/UnitIcons/" + ability.icon + ".png");
    abilityIcon.style.backgroundImage = "url(/evolved/Icons/Interface/" + abilityBackground + ".png";

    // accuracy range and actions
    let accuracy = element.querySelector("#abilityAcc");
    accuracy.innerHTML = ability.accuracy + (marked.accuracy ? ENCHANT_MARK : "") + "<accuracy></accuracy>";

    let range = element.querySelector("#abilityRange");
    range.innerHTML = ability.range + (marked.range ? ENCHANT_MARK : "") + "<range></range>";

    // its critical hit chance after the range, as the game shows it: only where it is not 0 (a unit's ability has it
    // worked out by addAbilityslot; any other its own, CritChanceOf)
    const critChance = ability.crit ?? CritChanceOf(ability.slug, []).total;
    if (critChance > 0) {
        const critSlot = element.querySelector("#abilityCrit");
        critSlot.innerHTML = critChance + "%" + (marked.crit ? ENCHANT_MARK : "") + "<crit></crit>";
        critSlot.style.display = "";
    }

    let actions = element.querySelector("#abilityAction");
    actions.innerHTML = ability.actionPoints;
    let actionPointName = LookUpActionPointsName(ability.actionPoints);
    actions.innerHTML += actionPointName
        ? "<br>" + '<span style="color: lightskyblue; font-size:14px">' + actionPointName + "</span>"
        : "";

    // description

    let descript = element.querySelector("#abilityDescription");
    descript.innerHTML = markup(ability.description);
    BulletStruts(descript);

    let modifierSpan = element.querySelector("#abilityMods");

    // cleanup later
    let abilityMod = "";

    if (Array.isArray(ability.modifiers)) {
        const effects = [];
        for (const modifier of ability.modifiers) {
            abilityName += "&#11049";
            // an enchantment's modifier (ApplyEnchantAttacks) with a purple bullet, as its diamond on the card
            // its name at the description's size, as the game's ("Frozen", "Insanity": .ability-mod-name)
            effects.push(
                (modifier.enchant ? '<bullet class="enchant_bullet">' : "<bullet>") +
                    '<span class="ability-mod-name">' +
                    AddTagIconsForStatusEffects(modifier.name) +
                    "</span><br>" +
                    markup(modifier.description) +
                    "</bullet>"
            );
        }
        // their gaps, to each other and to what is above and under them, style.css's (.ability-mods > bullet): two
        // effects had a blank line between them, which the maintainer found "definitely too large"
        abilityMod = effects.join("");
    }

    let championMedal = GetChampionMedalText(uniqueMedal, ability.name);
    if (championMedal != null) {
        abilityMod +=
            '<br><span style="color:yellow"><medal_champion></medal_champion> Champion Medal ' +
            championMedal +
            "</span><br>";
    }
    // modifiers (.ability-mods: their size)
    if (abilityMod != "") {
        modifierSpan.innerHTML += '<span class="ability-mods">' + abilityMod + "</span>";
    }

    // notes

    // cleanup later
    let abilityNote = "";
    let Cooldown = "";
    let Once = "";

    if ("notes" in ability) {
        for (let l = 0; l < ability.notes.length; l++) {
            if (ability.notes[l] === undefined) {
            } else {
                if (ability.notes[l].note.indexOf("Cooldown") != -1) {
                    Cooldown = ability.notes[l].note;
                } else if (ability.notes[l].note.indexOf("once per") != -1) {
                    Once = ability.notes[l].note;
                } else {
                    abilityNote += (abilityNote ? "<br>" : "") + ability.notes[l].note;
                }
            }
        }
    }

    // with their links as the game's: "Line of Sight" and "Zone of Control" open their concepts (the dump writes
    // "<hyperlink>Line of Sight</hyperlink>", which showed as plain words); no other words linked (onlyGameLinks).
    // Their size and their gap to the text above them, the game's: .ability-notes (they began with a blank line)
    if (abilityNote)
        modifierSpan.innerHTML += '<span class="ability-notes">' + AddTagIconsForStatusEffects(abilityNote, true) + "</span>";

    // its tags, a box each that opens its concept (AbilityTag), in the game's order, which the dump keeps ("Missile,
    // Base" on Shoot Bow, "Base, Magic, Single Shot" on Heat of the Revel)
    const reqs = element.querySelector("#abilityTags");
    const tags = (ability.requisites || []).map((r) => AbilityTag(r.requisite)).filter(Boolean);
    reqs.innerHTML = tags.length ? '<span class="ability-tags">' + tags.join("") + "</span>" : "";

    // cooldowns and once per battle

    let cooldownDiv = element.querySelector("#abilityCooldowns");
    if (Cooldown != "") {
        cooldownDiv.innerHTML = Cooldown;
    }
    if (Once != "") {
        cooldownDiv.innerHTML = "<once></once> Once per battle";
    }
    GlueTextIcons(descript);
    GlueTextIcons(modifierSpan);
    return element;
}

function LookUpActionPointsName(string) {
    if (string != undefined) {
        if (string.indexOf("<repeatingaction>") != -1) {
            return "Repeating";
        }
        if (string.indexOf("<fullaction>") != -1) {
            return "Full Action";
        }
        if (string.indexOf("<fullactioncontinue>") != -1) {
            return "Full Action Continue";
        }
        if (string.indexOf("<freeaction>") != -1) {
            return "Free Action";
        }
        if (string.indexOf("<leaveoneaction>") != -1) {
            return "Leave One";
        }
        if (string.indexOf("<singleuseaction>") != -1) {
            return "Single Action";
        }
    }
}

function addPassiveslot(a, div, enchant) {
    let abilityName, abilityIcon, abilityDescr;

    const ability = jsonUnitAbilitiesLocalized.find((e) => e.slug === a);
    if (ability == undefined) {
        return;
    }

    abilityName = ability.name;
    abilityIcon = ability.icon;

    abilityDescr = ability.description;

    let btn = document.createElement("DIV");
    btn.className = "unit_passiveslot";
    let imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";

    let tex = document.createElement("DIV");
    tex.className = "tooltip";
    tex.setAttribute("onclick", "");
    tex.innerHTML = abilityName;

    imag.setAttribute("src", "/evolved/Icons/UnitIcons/" + abilityIcon + ".png");
    imag.setAttribute("onerror", "this.setAttribute('src','" + errorImage + "')");
    imag.setAttribute("width", "40");
    imag.setAttribute("height", "40");

    if (enchant) {
        btn.setAttribute(
            "style",
            "background-image: linear-gradient(to right, rgb(95 47 162 / 0%), rgb(146 47 162 / 25%), rgb(222 88 228 / 50%), rgb(138 47 162 / 26%), rgb(151 47 162 / 0%));"
        );
        btn.classList.add("unit_enchant_row");
    }

    let spa = CreatePassiveSlotToolTip(abilityIcon, abilityName, abilityDescr);
    div.appendChild(btn);

    btn.appendChild(imag);

    btn.append(tex);
    addTooltipListeners(tex, spa);
}

function CreatePassiveSlotToolTip(abilityIcon, abilityName, abilityDescr) {
    let spa = document.createElement("SPAN");

    abilityDescr = abilityDescr.replaceAll("<bulletlist></bullet>", "<bulletlist>");
    abilityDescr = abilityDescr.replaceAll("</bullet></bulletlist>", "</bullet></bullet></bulletlist>");
    abilityDescr = abilityDescr.replaceAll("<br></br>", "<br>");

    // game-tip: at an ability tooltip's width (style.css)
    spa.innerHTML =
        '<div class="game-tip"><div class="abilityHighLighter"><img style="float:left; position:relative; top:-7px; height:30px; width:30px" src="/evolved/Icons/UnitIcons/' +
        abilityIcon +
        '.png"><p style="color: #d7c297;">' +
        abilityName.toUpperCase() +
        "</p>" +
        "</div>" +
        "<hr>" +
        AddTagIconsForStatusEffects(abilityDescr) +
        "</div>";
    BulletStruts(spa, spa.querySelector("hr"));
    GlueTextIcons(spa);

    return spa;
}

// each bullet's first line as tall with a status effect's icon in it as without (style.css .bullet-strut), so that its
// gap to the bullet above is the same, 27px, in an ability's and a passive's tooltip: Freezing Ray's second, its Frozen
// icon on its first line, stood 7px lower than a plain one; a passive's stood 19px to 30px apart by its icons. Not a
// bullet with no words before it in the text (the text after `start`, or root's): a list the text opens with (Feint,
// Gratitude) stands where its first line of words would, its first bullet 7px lower with a strut
function BulletStruts(root, start) {
    for (const b of root.querySelectorAll("bullet")) {
        const before = document.createRange();
        if (start) before.setStartAfter(start);
        else before.setStart(root, 0);
        before.setEndBefore(b);
        if (before.toString().trim()) b.insertAdjacentHTML("afterbegin", '<span class="bullet-strut"></span>');
    }
    // and the words straight after a list (City Stability's "It drops as the city's Domain grows"), 27px under its
    // last bullet as a bullet under the one above (.list-after-strut): they stood a line under it, 19px; not after a
    // blank line, which stands them farther
    for (const list of root.querySelectorAll("bulletlist")) {
        let next = list.nextSibling;
        while (next?.nodeType === Node.TEXT_NODE && !next.data.trim()) next = next.nextSibling;
        if (!next || ["BR", "BULLET", "BULLETLIST", "DIV", "P", "HR"].includes(next.nodeName)) continue;
        list.insertAdjacentHTML("afterend", '<span class="list-after-strut"></span>');
    }
}

// A text's icon on the line of the word before it, as the game's: it breaks Ghostfire's "Unit sustains 2 Fire Damage and
// 2 Frost Damage each <hourglass>." before "each", where the site broke before the hourglass and left it alone at the
// start of a line with its full stop (the maintainer: "a tooltip where it wraps just for an icon. The game seems to
// wrap sooner"), and Sleet Storm's "for 3 <hourglass> Turns" after it. A browser may break on either side of a picture,
// a space or none, so each icon is in a span that doesn't break (.icon-glue) with the word before it (and the space
// between: "each ", "2", a highlighted "+2"), the punctuation after it, and a status effect's name after its icon (the
// site's, in its link: "<Frozen's icon>Frozen"). A link or name in it breaks between its own words as before
function GlueTextIcons(root) {
    const inline = (n) => n && (n.nodeType === Node.TEXT_NODE || !["BR", "BULLET", "BULLETLIST", "DIV", "P", "HR", "IMG"].includes(n.nodeName));
    const icons = [...root.querySelectorAll("*")].filter((e) => e instanceof HTMLUnknownElement && !e.firstChild && !e.closest(".icon-glue"));
    for (const icon of icons) {
        const parts = [icon];
        let prev = icon.previousSibling;
        if (prev?.nodeType === Node.TEXT_NODE) {
            const word = prev.data.match(/\S+ ?$/);
            if (word) parts.unshift(prev.splitText(prev.data.length - word[0].length));
            else if (prev.data === " " && inline(prev.previousSibling) && /\S$/.test(prev.previousSibling.textContent)) parts.unshift(prev.previousSibling, prev);
        } else if (inline(prev) && /\S$/.test(prev.textContent)) parts.unshift(prev);
        const next = icon.nextSibling;
        if (next?.nodeType === Node.TEXT_NODE) {
            const after = next.data.match(/^[^\s]+/);
            if (after) {
                next.splitText(after[0].length);
                parts.push(next);
            }
        } else if (inline(next) && /^\S/.test(next.textContent)) parts.push(next);
        if (parts.length < 2) continue;
        const glue = document.createElement("span");
        glue.className = "icon-glue";
        parts[0].before(glue);
        glue.append(...parts);
    }
}

function combineDamageStrings(str1, str2) {
    // Split both input strings into arrays of words and numbers
    const arr1 = str1.match(/[+-]?\d+<\w+><\/\w+>/g) || [];
    const arr2 = str2.match(/[+-]?\d+<\w+><\/\w+>/g) || [];

    // Create a dictionary to store tag counts
    const tagCounts = {};

    // Loop through the first array
    for (const item of arr1) {
        const parts = item.trim().match(/([+-]?\d+)<(\w+)><\/\2>/);
        if (parts && parts.length === 3) {
            const count = parseInt(parts[1], 10);
            const tag = parts[2];

            // Add to or subtract from the dictionary
            tagCounts[tag] = (tagCounts[tag] || 0) + count;
        }
    }

    // Loop through the second array
    for (const item of arr2) {
        const parts = item.trim().match(/([+-]?\d+)<(\w+)><\/\2>/);
        if (parts && parts.length === 3) {
            const count = parseInt(parts[1], 10);
            const tag = parts[2];

            // Add to or subtract from the dictionary
            tagCounts[tag] = (tagCounts[tag] || 0) + count;
        }
    }

    // Construct the result string
    const result = [];
    for (const tag in tagCounts) {
        if (tagCounts[tag] !== 0) {
            result.push(`${tagCounts[tag]}<${tag}></${tag}>`);
        }
    }

    return result.join(" ");
}

// enchanted: an enchantment changed it (a purple * after the number, as a stat's)
function addResistanceSlot(a, resistance, defense, holder, enchanted) {
    let abilityName,
        abilityIcon,
        abilityDescr,
        abilityDam = "";

    const ability = findBy(jsonUnitAbilities, "slug", a);
    if (ability == undefined) {
        return;
    }

    abilityName = ability.name;
    // the type's name, the first word of the name's words ("<xpCol>Fire Immunity</xpCol>": an immunity's kept the
    // colour's opening tag, "<xpCol>Fire", which turned the rest of its tooltip green, until 2026-12-27)
    const firstPart = abilityName.replace(/<[^>]*>/g, "").trim().split(" ")[0];
    // an immunity's name, its label on the card ("IMM") and its "IMMUNE" gold, where the game's name has the protections'
    // green (the maintainer, 2026-12-27: "Can we make the "IMM" label and Blight Immunity header also be orange to match
    // the text further down?")
    const immune = a.indexOf("weakness") === -1 && a.indexOf("resistance") === -1;
    const heading = immune ? '<span style="color:gold;">' + abilityName.replace(/<[^>]*>/g, "").trim() + "</span>" : abilityName;

    abilityIcon = ability.icon;
    abilityDescr = ability.description;
    abilityDam = ability.damage;
    let btn = document.createElement("DIV");
    btn.className = "resistance_icon";
    btn.setAttribute("id", abilityName);
    let imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";

    let spa = document.createElement("SPAN");

    // what it does, in the game's words where it has them (the maintainer, 2026-12-27: "the current line is wrong either
    // way. Protections and Weaknesses count for both Defense and Resistance"; upstream's "Added to Resistance to calculate
    // damage sustained from Physical." until then): a protection its type's concept, "Physical Protection reduces
    // <damagePhysical> Physical Damage."; a weakness the same with "Weakness increases" ("Can't we just write "Physical
    // Weakness increases [icon] Physical Damage."?"), as the game has no text for it; an immunity its passive's, "This
    // unit is immune to <damageBlight> Blight Damage."
    const concept = jsonConceptTooltipsLocalized?.["GLOBAL." + firstPart + "ResistanceConcept"]?.description || "";
    const what = immune
        ? jsonUnitAbilitiesLocalized.find((p) => p.name === firstPart + " Immunity" && p.description)?.description || ""
        : a.indexOf("weakness") !== -1
          ? concept.replace(firstPart + " Protection reduces", firstPart + " Weakness increases")
          : concept;
    spa.innerHTML =
        "<p>" +
        '<span style="font-size=20px; text-transform:uppercase; color:#deb887 ;">' +
        heading +
        "</p>" +
        AddTagIconsForStatusEffects(what, true);

    let num = "";
    let split;
    if (a.indexOf("weakness") !== -1) {
        split = a.split("weakness_");
        num = "-" + split[1];
    } else if (a.indexOf("resistance") !== -1) {
        split = a.split("resistance_");
        num = split[1];
    } else {
        split = a.split("resistance_");
        num = "x";
    }

    // the type's picture on the card and its icon in the text, by the slug's first word ("Shock" is Lightning)
    const TYPE_PICTURES = {
        Frost: ["frost_resistance", "defensefrost"],
        Blight: ["blight_resistance", "defenseblight"],
        Physical: ["physical_resistance", "defensephysical"],
        Fire: ["fire_resistance", "defensefire"],
        Spirit: ["spirit_resistance", "defensespirit"],
        Shock: ["lightning_resistance", "defenselightning"]
    };
    const [picture, typeTag] = TYPE_PICTURES[a.split("_")[0]] || [];

    // its damage reduction from the unit's Defense and from its Resistance, each line whole, as the Defense and Resistance
    // tooltips write them: "Physical 41% ( From 3 <defense> +2<defensephysical> )". The type's icon and the ")" came only
    // after the Resistance line, and its name ran into the figure ("Physical34%"), until 2026-12-27 (the maintainer:
    // "Weaknesses and Protections aren't showing an icon under the Defense part"); an immunity's one line, "Fire IMMUNE",
    // was two of "Fire Immune ( From 1 x"
    const damageRedText = findBy(jsonAllFromPOLocalized, "id", "INTERFACE@TEXT");
    const amount = (Number(num) > 0 ? "+" : "") + num + (typeTag ? "<" + typeTag + "></" + typeTag + ">" : "");
    const line = (value, statTag) =>
        firstPart +
        ' <span style="color:white;">' +
        GetDamageReductionPercentage(value, num) +
        '</span> ( From <span style="color:white;">' +
        value +
        "</span> <" +
        statTag +
        "></" +
        statTag +
        "> " +
        amount +
        " )";
    spa.innerHTML +=
        "<br><br>" +
        damageRedText.damage_reduction +
        ":<br>" +
        (num === "x" ? firstPart + ' <span style="color:gold;">IMMUNE</span>' : line(defense, "defense") + "<br>" + line(resistance, "resistance"));

    imag.setAttribute("width", "25");
    imag.setAttribute("height", "25");
    if (picture) imag.setAttribute("src", "/evolved/Icons/Text/" + picture + ".png");

    if (a.indexOf("weakness") !== -1) {
        split = a.split("weakness_");
        abilityDam = '<p class="resistanceNumber" style="color:red;">-' + split[1];
    } else if (a.indexOf("resistance") !== -1) {
        split = a.split("resistance_");
        abilityDam = '<p class="resistanceNumber" style="color:lawngreen;">' + split[1];
    } else {
        split = a.split("resistance_");
        abilityDam = '<p class="resistanceNumber" style="color:gold;">IMM';
    }

    holder.appendChild(btn);
    btn.innerHTML = abilityDam + (enchanted ? ENCHANT_MARK : "");

    btn.appendChild(imag);

    addTooltipListeners(btn, spa);

    return;
}

function addstatusResistanceSlot(a, holder, enchanted) {
    let abilityName,
        abilityIcon,
        abilityDescr,
        abilityDam = "";

    let btn = document.createElement("DIV");
    btn.className = "resistance_icon";
    btn.id = "statusResistance";
    let imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";

    spa = document.createElement("SPAN");

    spa.innerHTML = "<p>" + '<span style="color: #deb887 ;text-transform: uppercase">Status Resistance</span></p>';

    spa.innerHTML +=
        'Reduces the chance that the unit will be affeted by negative status effects. <br><br>Current Chance Reduction :  <span style="color:white;">' +
        GetDamageReductionPercentage(a, undefined) +
        "</span> ";

    imag.setAttribute("width", "25");
    imag.setAttribute("height", "25");

    imag.setAttribute("src", "/evolved/Icons/Text/status_resistance.png");

    abilityDam = a;

    holder.appendChild(btn);
    btn.innerHTML = '<p class="resistanceNumber">' + abilityDam + (enchanted ? ENCHANT_MARK : "");

    btn.appendChild(imag);

    addTooltipListeners(btn, spa);
}

async function showUnitsWithIcon(list) {
    // "unit:tome" entries in tome tier order, a tome's units together and by their own tier
    const tierOf = (json, id) => json.find((x) => x.id == id)?.tier ?? 99;
    const firstOfTome = {};
    list.forEach((entry, i) => (firstOfTome[entry.split(":")[1]] ??= i));
    const sortKey = (entry) => {
        const [unit, tome] = entry.split(":");
        return [tierOf(jsonTomes, tome), firstOfTome[tome], tierOf(jsonUnits, unit)];
    };
    list = [...list].sort((a, b) => {
        const ka = sortKey(a);
        const kb = sortKey(b);
        return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2];
    });
    SetButtonsAndDivs(list, "buttonHolder", "unitTomeIcon");
}

// The "unit:tome" entries of a tome unit page: the units of a DLC's tomes (its key in Tomes.json, "PRIMALFURY") or of the base
// game's tomes of an affinity ("arcana", as GetAllTomesWithAffinity takes it), from Data/GEN/TomeUnits.json, which
// tomeunits.py writes from the game with the mod: the units the tome lets cities recruit (a DLC's tome its province
// improvements' too, of that DLC only), those its combat spells, siege projects and empire bonuses summon, raise or
// reanimate (a random draw of 5 units or fewer), and those its World Map spells summon one a cast (not an army, nor one by
// the land: the spell's card lists those); not what those units summon in turn, nor a city's towers. A DLC's unit is on its DLC's page only, whichever tome gives it
// (the thorned skeletons Necromancy reanimates are on Thrones of Blood's). A unit two tomes give is listed once (a page has a
// card per unit), under one of the page's own tomes if one gives it, else the lower tier. order, the page's, is the order of
// the cards, which the game doesn't have: showUnitsWithIcon puts a tier's tomes in the order their first unit comes, and a
// tome's units of a tier in the order they come. A unit order leaves out comes after those of its tome and tier; without it,
// tomes of a tier are in the Tomes pages' order, the dump's (GetAllTomesWithAffinity)
function TomeUnitsOf(page, order = []) {
    const ofPage = (tome) => (tome.DLC ? tome.DLC.trim() == page : (tome.affinities ?? "").includes("<empire" + page + ">"));
    const dlcOf = (unit) => (findBy(jsonUnits, "id", unit)?.DLC ?? "").trim();
    const tomes = jsonTomes.filter((tome) => tome.id in jsonTomeUnits.tomes).sort((a, b) => ofPage(b) - ofPage(a) || a.tier - b.tier);
    const listed = new Set();
    const at = (entry) => (order.includes(entry.split(":")[0]) ? order.indexOf(entry.split(":")[0]) : order.length);
    return tomes
        .flatMap((tome) =>
            jsonTomeUnits.tomes[tome.id]
                .filter((unit) => (dlcOf(unit) ? dlcOf(unit) == page : ofPage(tome)) && !listed.has(unit) && listed.add(unit))
                .map((unit) => unit + ":" + tome.id)
        )
        .sort((a, b) => at(a) - at(b));
}

async function spawnCard(string, divID) {
    if (divID === undefined) {
        divID = "units";
    }

    let doc = document.getElementById(divID);

    let iDiv = unit_card_template.content.cloneNode(true);
    const element = iDiv.firstElementChild;
    doc.appendChild(element);
    return element;
}

async function showUnitFromString(string, divID, subcultureCheck, resID) {
    let newDiv = await spawnCard(string, divID);
    showUnit(string, subcultureCheck, resID, newDiv);
    LazyImages(newDiv);
}

// A card's images load once it shows, not those of a page's other cards, nor a hover card's before it opens. Set before
// the browser starts on them: in the same run of code as their src
function LazyImages(root) {
    for (const img of root.querySelectorAll("img")) img.loading = "lazy";
}

function SetUpSpawnTable() {
    const coll = document.getElementsByClassName("collapsible");
    const content = document.getElementsByClassName("content");

    for (let j = 0; j < content.length; j++) {
        coll[j].classList.toggle("active");
        if (content[j].style.display === "grid") {
            content[j].style.display = "none";
        } else {
            content[j].style.display = "grid";
        }
    }
}

async function showSiegeProjects(list) {
    if (list === undefined) {
        let newDiv = await spawnSpellCards(jsonSiegeProjects, "dataHolder");
        for (let i = 0; i < jsonSiegeProjects.length; i++) {
            showSiegeProject(jsonSiegeProjects[i].name, true, newDiv[i]);
        }
    } else {
        let newDivList = await spawnSpellCards(list, "Siege Projects");
        for (let i = 0; i < list.length; i++) {
            showSiegeProject(list[i], true, newDivList[i]);
        }
    }
}

async function showStructures(list) {
    let newDivs = await spawnSpellCards(list, "Structures");
    for (let i = 0; i < list.length; i++) {
        showStructure(list[i], true, newDivs[i]);
    }
}

async function showEmpireTrees(list) {
    let cards = await spawnSpellCards(list, "Empire Tree");
    for (let i = 0; i < list.length; i++) {
        showEmpireTree(list[i], cards[i]);
    }
}

async function spawnTomeCards(list, divID) {
    if (divID === undefined) {
        divID = "tome";
    }
    let doc = document.getElementById(divID);

    let iDiv = tome_card_template.content.cloneNode(true);
    let element = iDiv.firstElementChild;

    doc.appendChild(element);
    return element;
}

async function showTomeFromList2(string, divID) {
    let card = await spawnTomeCards(string, divID);

    showTome(string, card);
    LazyImages(card);
}

async function spawnSpellCards(list, divID = "spell") {
    let listOfCreatedDivs = [];
    let doc = document.getElementById(divID);
    const frag = document.createDocumentFragment();

    listOfCreatedDivs = list.map(() => {
        const el = spell_card_template.content.firstElementChild.cloneNode(true);
        frag.appendChild(el);
        return el;
    });

    doc.appendChild(frag);

    return listOfCreatedDivs;
}

async function spawnSpellCardSingle(list, divID) {
    if (divID === undefined) {
        divID = "spell";
    }
    let doc = document.getElementById(divID);

    const fragment = spell_card_template.content.cloneNode(true);
    const element = fragment.firstElementChild;
    doc.appendChild(element);
    return element;
}

async function spawnTomeCardSingle(list, divID) {
    if (divID === undefined) {
        divID = "tome";
    }
    let doc = document.getElementById(divID);

    let iDiv = tome_card_template.content.cloneNode(true);
    let element = iDiv.firstElementChild;
    doc.appendChild(element);
    return element;
}
async function spawnStructureCardSingle(list, divID) {
    if (divID === undefined) {
        divID = "spell";
    }
    let doc = document.getElementById(divID);

    const iDiv = structure_card_template.content.cloneNode(true);
    const element = iDiv.firstElementChild;
    doc.appendChild(element);
    return element;
}

async function showSpellFromList(list, divID) {
    let listOfNewDivs = await spawnSpellCards(list, divID);

    for (let i = 0; i < list.length; i++) {
        showSpell(list[i], true, listOfNewDivs[i]);
    }
}
async function showSpellsWithArgument(argument, argumentType, overwritetext) {
    let list = [];
    list = findSpellsWithArgument(argument, argumentType);

    SetCollapsibleButtonsAndDivs(overwritetext, list, "spell");
}

async function showSpellFromString(string, divID) {
    const found = jsonSpellBook.spells.filter((s) => s.key === string || s.id === string);
    if (found.length) return SbShowCards(found.map((s) => SbSpellCard(s)), divID);
    let newSpellDiv = await spawnSpellCardSingle(string, divID);
    let spellCard = showSpell(string, true, newSpellDiv);
    return spellCard;
}

async function showSiegeProjectFromString(string, divID) {
    const found = jsonSpellBook.siege.filter((p) => p.key === string || p.id === string || p.name === string);
    if (found.length) return SbShowCards(found.map(SbSiegeCard), divID);
    const newSiegeDiv = await spawnSpellCardSingle(string, divID);
    showSiegeProject(string, true, newSiegeDiv);
}

// a governor's card, as on the Hero Governance page (Data/heroes.js); the Giant King's, one for each clan
async function showHeroGovernanceFromString(string, divID) {
    SbShowCards(HbGovernors().filter((g) => g.id === string).map(HbGovernorCard), divID);
}

async function showTomeFromString(string, divID) {
    let card = await spawnTomeCardSingle(string, divID);
    showTome(string, card);
}

async function showStructureFromString(string, divID) {
    let strucDiv = await spawnStructureCardSingle(string, divID);
    showStructure(string, false, strucDiv);
}

// a hero skill's card, as on the Heroes pages (Data/heroes.js): a unit's origins link here
async function showHeroSkillFromString(string, divID) {
    const skill = HbSkills(await HbLoadSources(), { all: true }).find((s) => s.id === string);
    const raw = findBy(jsonHeroSkillsLocalized, "id", string);
    SbShowCards([HbSkillCard(skill || { ...raw, kind: "Other", heading: "", from: [] })], divID);
}

function findEnchantmentsSpells() {
    let enchantmentList = [];
    for (let j = 0; j < jsonSpells.length; j++) {
        if (jsonSpells[j].spellType.indexOf("Unit Enchantment") != -1 && !jsonSpellBook.left_out.some((e) => e.name === jsonSpells[j].name)) {
            enchantmentList.push(jsonSpells[j]);
        }
    }
    return enchantmentList;
}

function findSpellsWithArgument(argumentaffinity, argumentType) {
    let i,
        output,
        affinity,
        textvalue,
        j,
        l,
        k,
        x,
        result = "";

    let finalCheckedList = [];
    if (argumentaffinity === "") {
        // the Empire Tree's Rites are spells in the game's data, but they belong to the Empire Tree, not the spell lists
        const empireTreeIds = new Set(jsonEmpire.filter((entry) => entry.category.includes("Rite")).map((entry) => entry.id));
        for (let j = 0; j < jsonSpells.length; j++) {
            if (
                jsonSpells[j].spellType.indexOf(argumentType) !== -1 &&
                jsonSpells[j].id != "invalid" &&
                !empireTreeIds.has(jsonSpells[j].id)
            ) {
                finalCheckedList.push(jsonSpells[j].id);
            }
        }
    } else {
        let listMod = [];
        for (let i = 0; i < jsonTomes.length; i++) {
            affinity = jsonTomes[i].affinities;

            if (affinity != undefined) {
                if (affinity.toUpperCase().indexOf(argumentaffinity.toUpperCase()) !== -1) {
                    for (let k = 0; k < jsonTomes[i].skills.length; k++) {
                        listMod.push(jsonTomes[i].skills[k].spell_slug);
                    }
                }
            } else {
                if (argumentaffinity === "General Research") {
                    if (jsonTomes[i].name.toUpperCase().indexOf("General Research".toUpperCase()) !== -1) {
                        for (let k = 0; k < jsonTomes[i].skills.length; k++) {
                            listMod.push(jsonTomes[i].skills[k].spell_slug);
                        }
                    }
                }

                if (argumentaffinity === "Culture") {
                    if (
                        jsonTomes[i].name.toUpperCase().indexOf("Mystic".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Primal".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Feudal".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Barbarian".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Dark".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("High".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Industrious".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Reaver".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Oathsworn".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Architect".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Nomad".toUpperCase()) !== -1 ||
                        jsonTomes[i].name.toUpperCase().indexOf("Mercantile".toUpperCase()) !== -1
                    ) {
                        for (let k = 0; k < jsonTomes[i].skills.length; k++) {
                            listMod.push(jsonTomes[i].skills[k].spell_slug);
                        }
                    }
                }
            }
        }

        for (let j = 0; j < jsonSpells.length; j++) {
            for (let x = 0; x < listMod.length; x++) {
                if (listMod[x] === jsonSpells[j].id) {
                    if (jsonSpells[j].spellType.toUpperCase().indexOf(argumentType.toUpperCase()) !== -1) {
                        finalCheckedList.push(jsonSpells[j].id);
                    }
                }
            }
        }
    }
    // Remove duplicate objects from the array
    const uniqueArray = removeDuplicatesFromArray(finalCheckedList);
    return uniqueArray;
}

function removeDuplicatesFromArray(arr) {
    let unique = {};
    return arr.filter((item) => {
        if (!unique[item]) {
            unique[item] = true;
            return true;
        }
        return false;
    });
}

function ClearAffinityExtraTags(input) {
    input = input.replace(" Empire Astral Affinity", "<empireastral></empireastral>");
    input = input.replace(" Empire Nature Affinity", "");
    input = input.replace(" Empire Order Affinity", "");
    input = input.replace(" Empire Materium Affinity", "");
    input = input.replace(" Empire Chaos Affinity", "");
    input = input.replace(" Empire Shadow Affinity", "");
    return input;
}

function showSubDiv(event, id) {
    // Get all divs with the class 'my-div'

    let thisNameAll = document.querySelectorAll(".subCultureName");

    for (let index = 0; index < thisNameAll.length; index++) {
        thisNameAll[index].style.color = "grey";
    }
    let thisName = document.getElementById("subCultureName" + id);
    if (thisName == null) {
        return;
    }
    thisName.style.color = "white";

    // what shows now: a unit's button or the ☰, lit in the subculture it is in
    const shown = document.querySelector(".subDiv .tablink.w3-red");
    const from = shown?.closest(".subDiv");

    let divs = document.querySelectorAll(".subDiv");

    // Hide all divs
    divs.forEach(function (div) {
        div.style.display = "none";
    });

    // Show the specific div with the given id
    let specificDiv = document.getElementById(id);
    if (specificDiv) {
        // the stylesheet's display (its sidebar and cards take their places in the page's grid)
        specificDiv.style.display = "";

        // the subculture showing already: as it is
        if (from === specificDiv) return;

        // the same unit in this subculture, if it has it (the Architect's units are in every affinity, Feudal's Knight
        // in both subcultures), or its ☰ if the list was showing; else the subculture's first unit
        let same = null;
        if (shown?.classList.contains("listViewButton")) {
            same = specificDiv.querySelector(".listViewButton");
        } else if (from && shown.id.endsWith(from.id + "-button")) {
            same = document.getElementById(shown.id.slice(0, -(from.id + "-button").length) + id + "-button");
        }
        if (same && !same.classList.contains("tier-hidden")) {
            same.click();
        } else {
            OpenFirstEntry(specificDiv);
        }
    }
}

function showUnit(unitID, subcultureCheck, resID, divOrigin) {
    let unitEN = jsonUnits.find(
        (entry) =>
            entry.id === unitID &&
            (subcultureCheck === undefined || entry.sub_culture_name === subcultureCheck) &&
            depCheckResID(entry.resid) == false
    );

    if (unitEN == undefined) {
        unitEN = jsonUnitsLocalized.find(
            (entry) =>
                entry.id === unitID &&
                (subcultureCheck === undefined || entry.sub_culture_name === subcultureCheck) &&
                depCheckResID(entry.resid) == false
        );
    }

    if (!unitEN) {
        return;
    }

    // Exit if subcultureCheck is provided and doesn't match
    if (subcultureCheck && unitEN.sub_culture_name !== subcultureCheck) {
        return;
    }

    // Exit if resID is provided and doesn't match
    if (resID !== undefined && unitEN.resid !== resID) {
        return;
    }

    let unitLoc = jsonUnitsLocalized.find((entry) => entry.resid === unitEN.resid);

    let unitCard = document.getElementById("unitCard");
    if (unitCard == undefined) {
        unitCard = document.getElementById("unitCard" + unitEN.id);
    }
    if (unitCard == undefined) {
        unitCard = document.getElementById("unitCard" + unitEN.id + unitEN.sub_culture_name);
    }

    imagelink = unitCard.querySelector("img#vid");
    imagelink.setAttribute("src", "/evolved/PreviewsAvif/" + unitEN.id + ".avif");
    if (imagelink.getAttribute("src") === "/evolved/PreviewsAvif/undefined") {
        imagelink.setAttribute("src", "/evolved/PreviewsAvif/abductor.avif");
    }
    if (subcultureCheck == undefined) {
        unitCard.setAttribute("id", "unitCard" + unitID);
    } else {
        unitCard.setAttribute("id", "unitCard" + unitID + subcultureCheck);
    }

    let activeEnchantList;
    if (!unitCard.hasOwnProperty("activeEnchantList")) {
        activeEnchantList = [];
        unitCard.activeEnchantList = activeEnchantList;
    } else {
        activeEnchantList = unitCard.activeEnchantList;
    }
    unitNameDiv = unitCard.querySelector("span#unitstring");
    // clear
    unitNameDiv.innerHTML = "";
    let name = unitLoc.name;

    unitNameDiv.innerHTML += name.toUpperCase();

    // the name bar's ends: the exotic mount tag at the left, the DLC's at the right (as upstream, 2026-11-19)
    const mountedTag = unitCard.querySelector("div#mounted");
    const dlcTag = unitCard.querySelector("div#DLC");
    mountedTag.innerHTML = "";
    dlcTag.innerHTML = "";
    if ("DLC" in unitEN) {
        dlcTag.append(AddDLCTag(unitEN.DLC));
    }

    // a unit an exotic mount mounts: its tooltip
    if (TakesExoticMount(unitEN)) {
        let newDivForMount = document.createElement("DIV");
        newDivForMount.className = "mountToolTip";

        imag = document.createElement("IMG");
        imag.setAttribute("src", "/evolved/Icons/Text/MountInteraction.png");
        imag.setAttribute("height", "25px");

        spa = document.createElement("SPAN");

        spa.innerHTML =
            "If an <hyperlink>Exotic Mount Trait</hyperlink> is chosen, this unit gains that mount, even if it was not mounted before";

        newDivForMount.appendChild(imag);
        newDivForMount.setAttribute("style", "text-transform: none;height: 20px;");
        addTooltipListeners(newDivForMount, spa);
        mountedTag.append(newDivForMount);
    }

    let hpspan = document.createElement("span");

    const hpText = findBy(jsonAllFromPOLocalized, "id", "CONCEPT@HITPOINTS");
    hpspan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase ">' +
        RemoveHyperLinks(hpText.hyperlink) +
        '</span><br><span>' +
        AddTagIconsForStatusEffects(hpText.description) +
        "</span>";
    let hpTooltip = unitCard.querySelector("div#hp_tt");

    addTooltipListeners(hpTooltip, hpspan);

    let hp = unitCard.querySelector("p#hp");

    let hpvalue = unitEN.hp;
    hp.innerHTML = unitEN.hp;

    const critText = findBy(jsonAllFromPOLocalized, "id", "CONCEPT@CRITICAL_HIT");

    let critspan = document.createElement("span");
    critspan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase;">Critical Hit Chance</span><br><span>' +
        AddTagIconsForStatusEffects(critText.description) +
        "</span>";
    let critTooltip = unitCard.querySelector("div#crit_tt");

    let crit = unitCard.querySelector("p#crit");
    crit.innerHTML = "+" + 0 + "%";

    if ("combat_speed" in unitEN) {
        let critTooltip = unitCard.querySelector("div#crit_tt");
        let crit = unitCard.querySelector("p#crit");
        crit.innerHTML = unitEN.combat_speed;
        const img = document.createElement("img");
        img.setAttribute("src", "/evolved/Icons/Text/combat_speed.png");
        img.className = "unit_stat_icon";
        img.style.width = "25px";
        critTooltip.innerHTML = "";
        critTooltip.appendChild(img);

        critspan.innerHTML =
            '<span style="color:#d7c297;text-transform: uppercase;">Combat Speed</span><br><span>' +
            "How many hexes in combat this unit can move" +
            "</span>";
    }

    addTooltipListeners(critTooltip, critspan);

    // its figures (members), from its formation in the game with the mod (aow4_diff_tools' unitextras.py), with
    // the game's Casualty concept, which tells what losing them does
    const figures = unitCard.querySelector("p#figures");
    const figuresTooltip = unitCard.querySelector("div#figures_tt");
    const figureCount = (jsonUnitExtras[unitEN.resid] || {}).figures;
    figures.style.display = figuresTooltip.style.display = figureCount ? "" : "none";
    if (figureCount) {
        figures.innerHTML = figureCount;
        const casualtyText = findBy(jsonAllFromPOLocalized, "id", "CONCEPT@CASUALTIES");
        const figuresSpan = document.createElement("span");
        figuresSpan.innerHTML =
            '<span style="color:#d7c297;text-transform: uppercase ">' +
            RemoveHyperLinks(casualtyText.hyperlink) +
            "</span><br><span>" +
            AddTagIconsForStatusEffects(casualtyText.description) +
            "</span>";
        addTooltipListeners(figuresTooltip, figuresSpan);
    }

    const damageRedText = findBy(jsonAllFromPOLocalized, "id", "INTERFACE@TEXT");

    const defenseText = findBy(jsonAllFromPOLocalized, "id", "INTERFACE@HUD_GENERAL_INFO");
    //

    let armor = unitCard.querySelector("p#armor");
    let armorValue = unitEN.armor;
    armor.innerHTML = armorValue;

    shield = unitCard.querySelector("p#resistence");
    let shieldValue = unitEN.resistance;
    shield.innerHTML = shieldValue;

    mp = unitCard.querySelector("p#mp");
    mp.innerHTML = unitEN.mp;

    tier = unitCard.querySelector("p#tier");
    //

    prodcost = unitCard.querySelector("p#productioncost");
    prodcost.innerHTML = "Cost: " + unitEN.cost;
    let additionalBlight, additionalShock, additionalFire, additionalSpirit, additionalFrost, additionalPhysical;
    movementDiv = document.createElement("div");

    let unitStat = unitCard.querySelector("div#unitstat");
    unitStat.innerHTML = "";

    let resistanceHolder = unitCard.querySelector("div#resistanceholder");
    resistanceHolder.innerHTML = "";

    let unitType = "";
    for (let j = 0; j < unitLoc.secondary_passives.length; j++) {
        let unitTypeTest = addUnitTypeIcon(unitEN.secondary_passives[j].slug, unitStat, unitCard);
        if (unitTypeTest != "") {
            unitType = unitTypeTest;
        }
    }
    let mpspan = document.createElement("span");
    mpspan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase;">Move Points</span><br>' +
        movementDiv.innerHTML +
        '</p><span>' +
        AddTagIconsForStatusEffects(defenseText.move_points_description) +
        "</span>";
    let mpTooltip = unitCard.querySelector("div#mp_tt");

    addTooltipListeners(mpTooltip, mpspan);

    if (CheckIfFormUnit(unitEN)) {
        btn = document.createElement("DIV");
        btn.className = "unittype_icon";
        imag = document.createElement("IMG");
        span = document.createElement("SPAN");
        imag.setAttribute("src", "/evolved/Icons/FactionCreation/human.png");

        imag.setAttribute("width", "40");
        imag.setAttribute("height", "40");

        span.innerHTML =
            '<img style="float:left; height:30px; width:30px" src="/evolved/Icons/FactionCreation/human.png"><p style="color: #d7c297" class="abilityHighLighter">' +
            '<span style="font-size=20px;">FORM UNIT</span></p>' +
            "<br> This unit will use a Form and Form Traits";

        unitStat.appendChild(btn);

        addTooltipListeners(btn, span);

        btn.appendChild(imag);
    }

    // find enchant button, give it unit data

    let enchantButton = unitCard.querySelector("button#enchantButton");
    let enchantHolder = unitCard.querySelector("div#enchantHolder");

    enchantButton.param = unitType;
    enchantButton.unit = unitEN.id;
    enchantButton.unitData = unitEN;
    enchantButton.originDiv = unitCard;

    enchantButton.activeEnchantList = activeEnchantList;
    enchantButton.addEventListener("click", ShowPossibleEnchantments);

    // make a list on the unit, not on the buttons

    let unitTabHolder = unitCard.querySelector("div#unitabholder");
    unitTabHolder.innerHTML = "";

    const ab = jsonUnitAbilities.find((entry) => entry.slug === unitEN.medal_rewards_5[0].slug);
    // champion upgrade
    let splitName = null;
    if (ab.name.indexOf("Champion") != -1) {
        splitName = ab;
    }

    // the enchantments put on the unit (the Enchant button), from the game with the mod: what they do to its stats,
    // resistances, attacks and abilities, and the passives they show (UnitEnchantments.json)
    const enchantEffects = EnchantEffectsFor(unitEN, activeEnchantList);
    const enchanted = (base, key) =>
        enchantEffects.stats[key] ? Number(base) + enchantEffects.stats[key] + ENCHANT_MARK : base;
    hp.innerHTML = enchanted(unitEN.hp, "hp");
    armor.innerHTML = enchanted(armorValue, "armor");
    shield.innerHTML = enchanted(shieldValue, "resistance");

    // a 1 at a number's end or start as close to the icon beside it as another figure (style.css .stat-ends-in-one):
    // the number font's 1 is as wide as its other figures, with 2.5px of space at its sides (the maintainer, 2026-12-22,
    // of a Rock Giant's model count, "1": its icon "seems slightly more to the right, the spacing seems larger than
    // between the other icons in that row")
    for (const p of unitCard.querySelectorAll(".unit_stats > .stat_num")) {
        p.classList.toggle("stat-ends-in-one", /1$/.test(p.textContent.trim()));
        p.classList.toggle("stat-starts-with-one", /^1/.test(p.textContent.trim()));
    }

    for (let k = 0; k < unitLoc.abilities.length; k++) {
        // check if its got a unique medal

        addAbilityslot(unitEN.abilities[k].slug, unitTabHolder, enchantEffects.attacks, null, splitName);
    }
    for (const { up } of enchantEffects.upgrades) {
        for (const ability of up.abilities || []) addAbilityslot(ability.slug, unitTabHolder, enchantEffects.attacks, true);
    }

    const statusResistance = Number(unitEN.status_resistance) + (enchantEffects.stats.status_resistance || 0);
    if (statusResistance != 0) {
        addstatusResistanceSlot(statusResistance, resistanceHolder, !!enchantEffects.stats.status_resistance);
    }

    // its resistances with the enchantments': a type the unit is immune to stays so
    const resistanceSlugs = unitEN.resistances.map((r) => r.slug);
    for (const [type, value] of Object.entries(enchantEffects.resistances)) {
        const i = resistanceSlugs.findIndex((slug) => slug.startsWith(type + "_"));
        const old = i == -1 ? 0 : Number(ReturnWeaknessOrResistanceNumber(resistanceSlugs[i]));
        if (Number.isNaN(old)) continue;
        const total = old + value;
        const slug = total > 0 ? type + "_resistance_" + total : total < 0 ? type + "_weakness_" + -total : null;
        if (i == -1) {
            if (slug) resistanceSlugs.push(slug);
        } else if (slug) {
            resistanceSlugs[i] = slug;
        } else {
            resistanceSlugs.splice(i, 1);
        }
    }

    // each with the unit's Defense and Resistance as enchanted, for its damage reduction (were the unit's own)
    const enchantedTypes = Object.keys(enchantEffects.resistances);
    for (const slug of resistanceSlugs) {
        addResistanceSlot(
            slug,
            Number(shieldValue) + (enchantEffects.stats.resistance || 0),
            Number(armorValue) + (enchantEffects.stats.armor || 0),
            resistanceHolder,
            enchantedTypes.some((type) => slug.startsWith(type + "_"))
        );
        const upper = slug.toUpperCase();
        if (upper.indexOf("BLIGHT") != -1) {
            additionalBlight = ReturnWeaknessOrResistanceNumber(slug);
        }
        if (upper.indexOf("PHYSICAL") != -1) {
            additionalPhysical = ReturnWeaknessOrResistanceNumber(slug);
        }
        if (upper.indexOf("FIRE") != -1) {
            additionalFire = ReturnWeaknessOrResistanceNumber(slug);
        }
        if (upper.indexOf("FROST") != -1) {
            additionalFrost = ReturnWeaknessOrResistanceNumber(slug);
        }

        // the game's slugs name Lightning "Shock" ("Shock_resistance_6"): looked for as "LIGHTNING", which none has, a
        // Lightning Protection or Weakness was left out of the Defense and Resistance tooltips (upstream's, found 2026-12-27)
        if (upper.indexOf("SHOCK") != -1 || upper.indexOf("LIGHTNING") != -1) {
            additionalShock = ReturnWeaknessOrResistanceNumber(slug);
        }
        if (upper.indexOf("SPIRIT") != -1) {
            additionalSpirit = ReturnWeaknessOrResistanceNumber(slug);
        }
    }

    // "Tier: II  Upkeep: 12 gold", each part with its concept's tooltip; what changes the upkeep below writes its value
    const tierText = findBy(jsonAllFromPOLocalized, "id", "INTERFACE@TEXT");
    const tierConcept = findBy(jsonAllFromPOLocalized, "id", "CONCEPT@UNIT_TIER");
    tier.innerHTML =
        '<span class="unit_tier_part" id="tierlabel">' +
        tierText.tier +
        ': <span class="unit_tier_value">' +
        romanize(unitEN.tier) +
        '</span></span><span class="unit_tier_part" id="upkeeplabel">' +
        tierText.upkeep +
        ': <span id="upkeepvalue"></span></span>';
    const upkeepValue = tier.querySelector("#upkeepvalue");
    // an amount 1px lower than its label and its icon on the text's middle (.unit_tier_value): capitals and figures
    // beside lowercase words read as standing higher though they share the baseline
    const upkeepAmount = (html) => '<span class="unit_tier_value">' + html + "</span>";
    upkeepValue.innerHTML = upkeepAmount(UnitUpkeep(unitEN) || "0");
    const tierSpan = document.createElement("span");
    tierSpan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase ">' +
        tierConcept.name +
        "</span><br><span>" +
        AddTagIconsForStatusEffects(tierConcept.description) +
        "</span>";
    addTooltipListeners(tier.querySelector("#tierlabel"), tierSpan);
    const upkeepSpan = document.createElement("span");
    upkeepSpan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase ">' +
        tierText.unit_upkeep +
        "</span><br><span>" +
        AddTagIconsForStatusEffects(tierText.unit_upkeep_description) +
        "</span>";
    addTooltipListeners(tier.querySelector("#upkeeplabel"), upkeepSpan);

    if (canBeSummoned(unitEN.id)) {
        upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN) || "0");
    }

    for (let x = 0; x < unitEN.primary_passives.length; x++) {
        addPassiveslot(unitEN.primary_passives[x].slug, unitTabHolder);
    }

    // the enchantments' passives, as the game's unit panel shows them; the enchantment itself where it shows none.
    // A cross on each takes the enchantment off the unit (AddEnchantRemover)
    for (const { enchant, up } of enchantEffects.upgrades) {
        const rows = [];
        if (!up.passives || up.passives.length == 0) {
            rows.push(AddEnchantPassiveSlot(enchant, enchant.name, enchant.description, unitTabHolder));
        }
        for (const passive of up.passives || []) {
            if (passive.slug) {
                const before = unitTabHolder.childElementCount;
                addPassiveslot(passive.slug, unitTabHolder, true);
                if (unitTabHolder.childElementCount > before) rows.push(unitTabHolder.lastElementChild);
            } else {
                rows.push(AddEnchantPassiveSlot(enchant, passive.name || enchant.name, passive.text || enchant.description, unitTabHolder));
            }
        }
        for (const row of rows) AddEnchantRemover(row, enchant, unitCard, unitEN);
    }
    // a unit's passives stand in the order of their names, as the game's unit panel has them (the dump's are, on all 407
    // units with more than one): an enchantment's go in among the unit's own (2026-12-25, the maintainer: "The 4 unit
    // card and enchantment issues should also be fixed"). Abilities keep the game's order, which isn't by name
    if (enchantEffects.upgrades.length) {
        const key = (row) => (row.querySelector(".tooltip")?.textContent || "").toLowerCase();
        const rows = [...unitTabHolder.children].filter((row) => row.classList.contains("unit_passiveslot"));
        rows.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)).forEach((row) => unitTabHolder.append(row));
    }

    y = "";

    function createResistanceEntry(type, label, baseResistance, additionalValue, typeOfDef) {
        // Handle immunity special case
        if (additionalValue === "immune") {
            return `${label} : <span style="color:gold;">IMMUNE</span><br>`;
        }

        let totalReduction = GetDamageReductionPercentage(baseResistance, additionalValue);
        let valueText = additionalValue != null ? (additionalValue > 0 ? `+${additionalValue}` : additionalValue) : "";
        let tagName = `defense${type.toLowerCase()}`;
        let typeDef;
        if (typeOfDef == "Defense") {
            typeDef = "<defense></defense>";
        } else {
            typeDef = "<resistance></resistance>";
        }

        return `${label} : <span style="color:white;">${totalReduction}</span> 
        ( From <span style="color:white;">${baseResistance}</span> 
        ${typeDef}${valueText ? ` ${valueText}<${tagName}></${tagName}>` : ""}
        )<br>`;
    }

    function generateResistanceHTML(unitEN, resistances, type) {
        let base;
        if (type == "Defense") {
            base = unitEN.armor;
        } else {
            base = unitEN.resistance;
        }

        let resistanceHTML = "";

        for (const res of resistances) {
            resistanceHTML += createResistanceEntry(res.type, res.label, base, res.value, type);
        }

        return resistanceHTML;
    }

    // each damage type, its icon and its Protection's (defense<type>: Lightning's is <defenselightning>, not "shock"); Fire's
    // label lacked its ">", which ate the " : " and the value's colour after it (upstream's, until 2026-12-27)
    const resistances = [
        { type: "physical", label: "<damagePhysical></damagePhysical>", value: additionalPhysical },
        { type: "blight", label: "<damageBlight></damageBlight>", value: additionalBlight },
        { type: "lightning", label: "<damageLightning></damageLightning>", value: additionalShock },
        { type: "fire", label: "<damageFire></damageFire>", value: additionalFire },
        { type: "spirit", label: "<damageSpirit></damageSpirit>", value: additionalSpirit },
        { type: "frost", label: "<damageFrost></damageFrost>", value: additionalFrost }
    ];

    // Create the tooltip content
    // resistance
    const resistanceDiv = document.createElement("div");
    resistanceDiv.innerHTML = generateResistanceHTML(unitEN, resistances, "Resistance");

    const resistanceSpan = document.createElement("span");
    resistanceSpan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase;">Resistance</span><br><span>' +
        AddTagIconsForStatusEffects(defenseText.resistance_description) +
        "<br><br>" +
        damageRedText.damage_reduction +
        ":<br>" +
        resistanceDiv.innerHTML +
        "</span>";

    const resistanceTooltip = unitCard.querySelector("div#resistence_tt");
    addTooltipListeners(resistanceTooltip, resistanceSpan);

    // armor
    const armorDiv = document.createElement("div");
    armorDiv.innerHTML = generateResistanceHTML(unitEN, resistances, "Defense");
    let armorspan = document.createElement("span");

    let armorTooltip = unitCard.querySelector("div#armor_tt");

    // as the Resistance tooltip: a blank line after the text ("...Missile attacks.Damage Reduction :" ran on, until 2026-12-27)
    armorspan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase ">Defense</span><br><span>' +
        AddTagIconsForStatusEffects(defenseText.armor_description) +
        "<br><br>" +
        damageRedText.damage_reduction +
        ":<br>" +
        armorDiv.innerHTML +
        "</span>";

    addTooltipListeners(armorTooltip, armorspan);
    addLevelUpInfo(unitEN, unitID, unitCard);
    // backtrack origin;
    backtrackUnitOrigins(unitEN, unitEN.name, unitCard);
}

function canBeSummoned(id) {
    if (findParentByNested(jsonSpells, "summoned_units", "slug", id) != undefined) {
        return true;
    }
    return false;
}

// a unit's upkeep: its tier's as its own upkeep modifiers (Low Maintenance -20%, High Maintenance, Faithful...) change
// it, in the game with the mod: UnitExtras.json's upkeep (aow4_diff_tools' unitextras.py) where it isn't the dump's;
// "" for none (the City Barge's)
function UnitUpkeep(unit) {
    return jsonUnitExtras[unit.resid]?.upkeep ?? unit.upkeep;
}

// a unit's upkeep when summoned: its tier's Upkeep Cost (Summoned) in the game with the mod, as its own upkeep
// modifiers change it (aow4_diff_tools' unitextras.py; the mod's Tier IV and V take 5 and 10 Imperium, upstream's
// table here had the game's 3 and 7)
function getSummonedUpkeep(unit) {
    return jsonUnitExtras[unit.resid]?.summoned_upkeep ?? "";
}

function createFoundUnitInHereIcon(parent, imgSrc, imgFallbackSrc, link, tooltipText, overIcon) {
    let btn = document.createElement("DIV");
    btn.className = "unittype_icon";
    let imag = document.createElement("IMG");
    let spa = document.createElement("SPAN");

    spa.innerHTML = tooltipText;
    imag.setAttribute("src", imgSrc);
    imag.setAttribute("onerror", "this.setAttribute('src','" + errorImage + "')");
    imag.setAttribute("width", "60");
    imag.setAttribute("height", "60");

    btn.appendChild(imag);

    let wrap = btn.innerHTML;
    btn.innerHTML = `<a href="${link}" target="_blank">${wrap}</a>`;

    addTooltipListeners(btn, spa);
    parent.appendChild(btn);
}

// where a unit comes from: its culture, the tomes, spells, structures, traits, wonders and the rest that give it, and the
// texts that link to it (MentionsUnit)
function backtrackUnitOrigins(unitData, name, holder) {
    const GetAllMatchingAbilities = CheckIfMatchingAbility(unitData);

    let holderOrigin = holder.querySelectorAll("div#originHolder")[0];
    holderOrigin.innerHTML = "";
    let culture = "thing";
    if ("culture_name" in unitData) {
        culture = unitData.culture_name.toLowerCase();
    }

    if (culture != "thing") {
        const capitalized = culture.charAt(0).toUpperCase() + culture.slice(1);
        const tooltipText = `Culture Unit from <hyperlink>${capitalized}</hyperlink>`;
        const imgSrc = `/evolved/Icons/Text/${culture}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/${capitalized}Units.html`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    // its sub-culture, by the game's name and icon (Cultures.json, as the culture pages' tabs)
    const subculture = SubcultureOf(unitData);
    if (subculture) {
        const tooltipText = `Subculture Unit from <hyperlink>${subculture.name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/UnitIcons/${subculture.icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, null, tooltipText);
    }

    let tomes = CheckIfInTomes(unitData.id);
    for (let x = 0; x < tomes.length; x++) {
        const tooltipText = `Unit production unlocked from Tier <hyperlink>${romanize(tomes[x].tier)} - ${showAffinitySymbols(tomes[x])} ${tomes[x].name}</<hyperlink>`;
        const imgSrc = `/evolved/Icons/TomeIcons/${tomes[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?tome=${tomes[x].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let spells = CheckIfInSpells(unitData);

    for (let x = 0; x < spells.length; x++) {
        const tomeSource = spells[x].sources.find((s) => s.kind === "Tome");
        const tome = tomeSource ? findBy(jsonTomes, "id", tomeSource.id) : null;
        let tooltipText =
            tome && tome.tier
                ? `Unit mentioned in Spell: <hyperlink>${spells[x].name}</hyperlink> <br>in Tier <hyperlink>${romanize(tome.tier)} - ${showAffinitySymbols(tome)} ${tome.name}</hyperlink>`
                : tome
                  ? `Unit mentioned in Spell: <hyperlink>${spells[x].name}</hyperlink> <br>in <hyperlink>${tome.name}</hyperlink>`
                  : `Unit mentioned in Spell: <hyperlink>${spells[x].name}</hyperlink>`;

        const imageSRC = "/evolved/Icons/" + spells[x].icon;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?spell=${spells[x].id}`;
        const miniIcon = document.createElement("div");
        miniIcon.className = "MiniIconCheck";
        if (spells[x].tactical == true) {
            miniIcon.innerHTML = "<casttactical></casttactical>";
        } else {
            miniIcon.innerHTML = "<caststrategic></caststrategic>";
        }

        createFoundUnitInHereIcon(holderOrigin, imageSRC, imgFallbackSrc, link, tooltipText);
        holderOrigin.appendChild(miniIcon);
    }

    let siege = CheckIfInSiege(unitData);
    for (let x = 0; x < siege.length; x++) {
        const tooltipText = `Unit mentioned in Siege Project <hyperlink>${siege[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/SiegeProjectIcons/${siege[x].icon}`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?siege=${siege[x].key}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let struc = CheckIfInStructure(unitData);
    for (let x = 0; x < struc.length; x++) {
        const tooltipText = `Unit mentioned in Structure <hyperlink>${struc[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/UpgradeIcons/${struc[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?structure=${struc[x].id}`;
        const miniIcon = document.createElement("div");
        miniIcon.className = "MiniIconCheck";
        miniIcon.innerHTML = "<structure></structure>";
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
        holderOrigin.appendChild(miniIcon);
    }

    let traitFound = CheckIfInTraits(unitData);
    for (let x = 0; x < traitFound.length; x++) {
        // a Vision's reading: "Vision of Destiny: Destiny of Order", the reading by the game's name (AddExtraData)
        const tooltipText = `Unit added by Faction Trait <hyperlink>${traitFound[x].requirement}: ${traitFound[x].name}</hyperlink>`;
        // if from GEN, use FACTIONCREATION folder
        const imgSrc = `/evolved/Icons/FactionCreation/${traitFound[x].id}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?trait=${traitFound[x].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    for (const trait of CheckIfInSocietyTraits(unitData.id)) {
        const traitLoc = findBy(jsonFactionCreation2Localized, "icon", trait.icon) || trait;
        const tooltipText = `Unit production unlocked by Society Trait <hyperlink>${traitLoc.name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/TraitIcons/${trait.icon}.png`;
        const link = `/evolved/HTML/Spells.html?trait=${trait.id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, null, link, tooltipText);
    }

    for (const relic of CheckIfInArtifacts(unitData.id)) {
        const tooltipText = `Unit production unlocked by Artifact <hyperlink>${relic.name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/RelicIcons/${relic.icon}.png`;
        const link = `/evolved/HTML/Artifacts.html?type=${ArtifactTab(relic)}&#ar-${relic.id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, null, link, tooltipText);
    }

    let wonder = CheckIfInAncientWonder(unitData.id);
    for (let x = 0; x < wonder.length; x++) {
        // if landmark different text:
        let tooltipText = "";
        const miniIcon = document.createElement("div");
        miniIcon.className = "MiniIconCheck";

        if (wonder[x].type == "Landmark") {
            miniIcon.innerHTML = "<landmark></landmark>";

            tooltipText = `Unit unlocked from <landmark></landmark> <hyperlink>${wonder[x].type}</<hyperlink> : <hyperlink>${wonder[x].name}</<hyperlink>`;
        } else if (wonder[x].type == "Oceanic Happening" || wonder[x].type == "Cosmic Happening") {
            // a choice in it lets cities draft the unit (Mating Season's Seamare; The Last Legion's Clay Defender, a Special one)
            miniIcon.innerHTML = "";
            const kind = wonder[x].type == "Oceanic Happening" ? "Oceanic Happening" : "Happening";
            tooltipText = `Unit production unlocked by a choice in ${kind} <hyperlink>${wonder[x].name}</hyperlink>`;
        } else {
            miniIcon.innerHTML = "<rally></rally>";
            tooltipText = `Rally Unit unlocked from <hyperlink>${wonder[x].type}</<hyperlink> : <hyperlink>${wonder[x].name}</<hyperlink>`;
        }
        if ("other_unlock" in wonder[x]) {
            tooltipText = `Unit available in <hyperlink>${wonder[x].type}</<hyperlink> : <hyperlink>${wonder[x].name}</<hyperlink>`;
        }
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const imgSrc = wonder[x].image ? `/evolved/Icons/${wonder[x].image}` : imgFallbackSrc;
        const link = `/evolved/HTML/${SiteLink(wonder[x])}`;

        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText, wonder[x]);
        holderOrigin.appendChild(miniIcon);
    }

    let tree = CheckIfInEmpireTree(unitData);
    for (let x = 0; x < tree.length; x++) {
        const tooltipText = `Unit mentioned in <hyperlink>${tree[x].category} ${tree[x].required_level}</<hyperlink> : <hyperlink>${tree[x].name}</<hyperlink>`;
        const imgSrc = `/evolved/Icons/EmpireProgressionIcons/${tree[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/EmpireTree.html`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    const unitAbility = CheckIfFromAbility(GetAllMatchingAbilities);

    for (const [ability, units] of unitAbility) {
        const unitNames = [...new Set(units.map((u) => u.name))];
        const tooltipText = `Unit mentioned in Ability <hyperlink>${ability.name}</hyperlink> of ${unitNames.length > 1 ? "Units" : "Unit"} ${unitNames.map((n) => `<hyperlink>${n}</hyperlink>`).join(", ")}`;
        const imgSrc = `/evolved/Icons/UnitIcons/${ability.icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Units.html?unit=${units[0].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let infusion = OncePerName(CheckIfFromInfusion(unitData, GetAllMatchingAbilities));

    for (let x = 0; x < infusion.length; x++) {
        const tooltipText = `Unit mentioned in Infusion <hyperlink>${infusion[x].name} </<hyperlink>`;
        const imgSrc = `/evolved/Icons/UnitIcons/` + infusion[x].icon + `.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Infusions.html#${AnchorId("in", infusion[x].name)}`;
        const miniIcon = document.createElement("div");
        miniIcon.className = "MiniIconCheck";
        miniIcon.innerHTML = "<bindingessence></bindingessence>";
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
        holderOrigin.appendChild(miniIcon);
    }

    // the skills that let cities draft the unit (StructurePredictions.json's skills) first, then those that mention it
    const draftSkills = Object.keys(jsonStructurePredictions?.skills || {}).filter((id) => jsonStructurePredictions.skills[id].includes(unitData.id));
    const skillsDrafting = draftSkills.map((id) => findBy(jsonHeroSkills, "id", id)).filter(Boolean);
    let heroSkill = OncePerName([...skillsDrafting, ...CheckIfFromHeroSkill(unitData, GetAllMatchingAbilities)]);
    for (let x = 0; x < heroSkill.length; x++) {
        const tooltipText = draftSkills.includes(heroSkill[x].id)
            ? `Unit production unlocked by Hero Skill <hyperlink>${heroSkill[x].name}</hyperlink>`
            : `Unit mentioned in Hero Skill <hyperlink>${heroSkill[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/UnitIcons/${heroSkill[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?skill=${heroSkill[x].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let governance = CheckIfFromGovernance(unitData);
    for (let x = 0; x < governance.length; x++) {
        const tooltipText = `Unit mentioned in Governance <hyperlink>${governance[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/GovernanceIcons/${governance[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?governance=${governance[x].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let evolve = CheckIfEvolveTarget(unitData.id);
    if (evolve != "") {
        const tooltipText = `Evolved/Promoted from Unit <hyperlink>${evolve.name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/Text/evolve.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Units.html?unit=${evolve.id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let freecity = CheckIfInFreeCitySets(unitData.id);
    if (freecity.length > 0) {
        let tooltipText = `Unit is a possible Rally unit from Free Cities: `;
        for (let x = 0; x < freecity.length; x++) {
            tooltipText += "<bullet>" + FreeCityName(freecity[x]) + "</bullet>";
        }
        const imgSrc = `/evolved/Icons/Text/free_city.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/FreeCities.html?unit=${unitData.id}`;
        const miniIcon = document.createElement("div");
        miniIcon.className = "MiniIconCheck";
        miniIcon.innerHTML = "<rally></rally>";

        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
        holderOrigin.appendChild(miniIcon);
    }
}

function showAffinitySymbols(tomes) {
    if (tomes.affinities === undefined) {
        return "";
    }
    let affinitiesdual = tomes.affinities.split(", ");

    let allAffinity = "";

    for (let i = 0; i < affinitiesdual.length; i++) {
        let affinities = affinitiesdual[i];
        if (affinitiesdual[i].indexOf("reputation") == -1) {
            allAffinity += affinities;
        }
    }
    allAffinity = ClearAffinityExtraTags(duplicateTags(allAffinity));
    allAffinity = allAffinity.replaceAll(",", "");

    return allAffinity;
}

// whether a text links to the unit. A link of the game's names it by its DataStoreTag (UnitExtras.json's tag), as
// RestoreDumpLinks writes it ('<hyperlink data-unit="ARCHON_ASTRA">Astra</hyperlink>') or a text the tools filled in
// has it ("[hyperlink,GLOBAL.UNITS.ARCHON_ASTRA]Astra[/hyperlink]"); of units that share a tag, the one its words name.
// A link of the dump's own, its target unknown, names it by its words (its name or their plural). Words that are no
// link, and a link to an ability or a concept, are no mention ("Architect" links the culture, the Trade Route concept
// is no Trade Route unit), but where they say the unit is summoned, spawned or raised (SummonedInWords). A link the
// game's text points elsewhere (gameLinkTargets) is none whatever its words: the Umbral Mistress's Surrender
// "Disables Fury and Gratitude", her Fury ability. Without: what of the text says nothing of where the unit comes from
function MentionsUnit(text, unit, without) {
    if (!text) return false;
    const targets = gameLinkTargets.get(text);
    if (without) text = text.replace(without, "");
    for (const m of text.matchAll(ANY_LINK)) {
        const words = m[2] ?? m[4];
        const target = m[1] === "" ? targets?.get(LinkWordsKey(words)) : undefined;
        const key = m[3] ?? target;
        const tag = key !== undefined ? (key.startsWith("GLOBAL.UNITS.") ? key.slice(13) : null) : m[1].match(/data-unit="([^"]*)"/)?.[1];
        const linked = tag ? UnitByTag(tag, words) : m[1] === "" && !target ? UnitByLinkWords(words) : null;
        if (linked?.id === unit.id) return true;
    }
    return SummonedInWords(text).some((u) => u.id === unit.id);
}
const ANY_LINK = /<hyperlink((?: data-[a-z]+="[^"]*")*)>([\s\S]*?)<\/hyperlink>|\[hyperlink,([^\]]*)\]([\s\S]*?)\[\/hyperlink\]/g;

// the units a text says, in words of its own outside its links, that it summons, spawns or raises: "Spawns an Iron
// Golem" (Golem Mine), "Summons Living Vines" (Wild Eruption), an infusion's name "Summon Primal Mammoth". The
// capitalized words after the verb, less the last ones till they name a unit ("Summon Rose Knight Guards")
const summonedInWords = new Map();
function SummonedInWords(text) {
    if (summonedInWords.has(text)) return summonedInWords.get(text);
    const plain = text.replace(ANY_LINK, " | ").replace(/<[^>]*>/g, " ");
    const units = [];
    summonedInWords.set(text, units);
    for (const m of plain.matchAll(/\b(?:[Ss]ummons?|[Ss]pawns?|[Rr]aises?)\s+(?:(?:a|an|one|two|three|\d+)\s+)?((?:[A-Z][\w'-]*\s+)*[A-Z][\w'-]*)/g)) {
        const words = m[1].split(/\s+/);
        for (let n = words.length; n > 0; n--) {
            const unit = UnitByLinkWords(words.slice(0, n).join(" "));
            if (unit) {
                units.push(unit);
                break;
            }
        }
    }
    return units;
}

function CheckIfInSpells(unit) {
    // the versions of a spell count once
    const seen = new Set();
    return jsonSpellBook.spells.filter((s) => {
        if (seen.has(s.id) || !(s.units.includes(unit.id) || MentionsUnit(s.description, unit))) return false;
        seen.add(s.id);
        return true;
    });
}

// the abilities whose text links to the unit; what a unit can't become is no origin: "cannot be transformed into a
// Decaying Zombie"
function CheckIfMatchingAbility(unit) {
    return new Set(
        jsonUnitAbilities.filter((a) => MentionsUnit(a.description, unit, /cannot be [^.]*\./gi)).map((a) => a.slug)
    );
}

// the matching abilities and passives, each once by name, with the units that have it: [ability, units]
function CheckIfFromAbility(matchingList) {
    const byName = new Map();

    for (const unit of jsonUnits) {
        for (const { slug } of [...unit.abilities, ...unit.primary_passives]) {
            if (!matchingList.has(slug)) continue;
            const ability = findBy(jsonUnitAbilities, "slug", slug);
            if (!byName.has(ability.name)) byName.set(ability.name, [ability, []]);
            const units = byName.get(ability.name)[1];
            if (!units.includes(unit)) units.push(unit);
        }
    }

    return Array.from(byName.values());
}

// a thing with several versions (a hero skill per hero type, an infusion per item) is one mention
function OncePerName(list) {
    const seen = new Set();
    return list.filter((entry) => !seen.has(entry.name) && seen.add(entry.name));
}

function CheckIfFromHeroSkill(unit, matchingList) {
    return jsonHeroSkills.filter(
        (skill) => (skill.abilities ?? []).some((ability) => matchingList.has(ability.slug)) || MentionsUnit(skill.description, unit)
    );
}

function CheckIfFromGovernance(unit) {
    return jsonHeroGovernance.filter((g) => MentionsUnit(g.screen_description, unit));
}

function CheckIfInSiege(unit) {
    return jsonSpellBook.siege.filter((p) => MentionsUnit(p.description, unit));
}

// the free cities whose set has the unit, those with Recruitment Points: a Rally of the Lieges can draft it
function CheckIfInFreeCitySets(unitName) {
    return jsonFreeCities.filter((set) => set.rally && [...set.mandatory, ...set.upgrades]
        .some((entry) => entry.units?.split(", ").includes(unitName)));
}

// the structures whose text links to the unit, or that let cities draft it (StructurePredictions.json's units: the
// Archon Gate's Titan)
function CheckIfInStructure(unit) {
    return jsonStructureUpgrades.filter(
        (s) => MentionsUnit(s.description, unit) || jsonStructurePredictions?.units?.[String(s.resid)]?.includes(unit.id)
    );
}

function CheckIfInTomes(unitID) {
    let tome = new Set();

    for (let i = 0; i < jsonTomes.length; i++) {
        if (jsonTomes[i].skills) {
            for (let k = 0; k < jsonTomes[i].skills.length; k++) {
                if ("unit_slug" in jsonTomes[i].skills[k]) {
                    if (unitID === jsonTomes[i].skills[k].unit_slug) {
                        tome.add(jsonTomes[i]);
                    }
                }
            }
        }
    }
    return Array.from(tome);
}

function CheckIfFromInfusion(unit, matchingAbilities) {
    return jsonItemForgeUpgrades.filter(
        (entry) =>
            (entry.abilities ?? []).some((a) => matchingAbilities.has(a.slug)) ||
            MentionsUnit(entry.description, unit) ||
            SummonedInWords(entry.name).some((u) => u.id === unit.id)
    );
}

function CheckIfInEmpireTree(unit) {
    return jsonEmpire.filter((e) => MentionsUnit(e.description, unit));
}

// the units a unit evolves (or is promoted) into: UnitExtras.json's evolves_into (unitextras.py, from the game with the
// mod), else the dump's evolve_target, which names only the first of the units the game draws one of: the Wyvern
// Fledgling becomes a Fire, Frost, Gold or Obsidian Wyvern, the Morning Sprite a Spring or Summer Fairy, the Evening
// Sprite an Autumn or Winter Fairy
function EvolveTargetsOf(unit) {
    return (jsonUnitExtras[unit.resid] || {}).evolves_into || (unit.evolve_target ? [unit.evolve_target] : []);
}

// the unit that evolves into this one ("" for none)
function CheckIfEvolveTarget(unitID) {
    return jsonUnits.findLast((u) => EvolveTargetsOf(u).includes(unitID)) || "";
}

// the faction traits whose completion gives a Military Aid that drafts the unit for the Rally of the Lieges (the
// Visions of Destiny's readings: Mark of Order's Astra, Titan and Righteous Judge), by Prophecies.json's military_aid
// and UnitExtras.json's (aow4_diff_tools' prophecies.py and unitextras.py)
function CheckIfInTraits(unit) {
    const aid = jsonUnitExtras[unit.resid]?.military_aid ?? [];
    return jsonFactionCreation.filter((trait) => TraitMilitaryAid(trait).some((id) => aid.includes(id)));
}

function TraitMilitaryAid(trait) {
    return jsonProphecies?.[trait.id]?.military_aid ?? [];
}

// the units a faction trait's Military Aid drafts for the Rally of the Lieges (see CheckIfInTraits), each once
function TraitRallyUnits(trait) {
    const aid = TraitMilitaryAid(trait);
    const units = jsonUnits.filter((u) => !depCheckResID(u.resid) &&
        (jsonUnitExtras[u.resid]?.military_aid ?? []).some((id) => aid.includes(id)));
    return [...new Set(units.map((u) => u.id))];
}

// the society traits that let cities draft the unit (Tidecallers' water units: StructurePredictions.json's traits)
function CheckIfInSocietyTraits(unitID) {
    return Object.entries(jsonStructurePredictions?.traits || {})
        .filter(([id, units]) => units.includes(unitID))
        .map(([id]) => findBy(jsonFactionCreation2, "id", id))
        .filter(Boolean);
}

// the artifacts that let cities draft the unit (Heart of the Maer's Ghost Ship)
function CheckIfInArtifacts(unitID) {
    return jsonRelics.filter((relic) => relic.unit_unlock?.some((u) => u.id === unitID));
}

// the Artifacts page's tab of an artifact, by its DLC
function ArtifactTab(relic) {
    const tabs = { GIANTKINGS: "Giants", RISEFROMRUIN: "Fractured", SECRETSOFTHEARCHMAGES: "Secret", SILVERSEAS: "SilverSeas" };
    return tabs[(relic.DLC || "").trim()] || "Giants";
}

// a wonder's, landmark's or happening's page (SpellBook.json's sites), at its card (AnchorId)
function SiteLink(site) {
    if (!site) return "AncientWonders.html";
    const prefix = site.type === "Landmark" ? "lm" : site.type.endsWith(" Happening") ? "hp" : "aw";
    return site.link + "#" + AnchorId(prefix, site.name);
}

function CheckIfInAncientWonder(unitID) {
    return jsonSpellBook.sites.filter((site) => site.units.includes(unitID));
}

function ReturnWeaknessOrResistanceNumber(slug) {
    let abilityDam;
    if (slug.indexOf("weakness") !== -1) {
        let split = slug.split("weakness_");
        abilityDam = "-" + split[1];
    } else if (slug.indexOf("resistance") !== -1) {
        let split = slug.split("resistance_");
        abilityDam = split[1];
    }
    // immunitylist
    else {
        abilityDam = "immune";
    }

    return abilityDam;
}

function GetDamageReductionPercentage(number, additionalNumber) {
    if (additionalNumber === undefined) {
        additionalNumber = 0;
    }
    let combinedDefense = parseInt(number) + parseInt(additionalNumber);
    let defensePercentage = 0;
    if (combinedDefense >= 0) {
        defensePercentage = 1 - Math.pow(0.9, combinedDefense);
    } else {
        defensePercentage = -(1 - Math.pow(0.9, -combinedDefense));
    }

    let percentage = Math.round(defensePercentage * 100);
    if (percentage > 0) {
        percentage = '<span style="color:lawngreen">' + percentage + "%</span>";
    }
    if (percentage < 0) {
        percentage = '<span style="color:red">' + percentage + "%</span>";
    }

    if (additionalNumber === "x") {
        percentage = "Immune";
    }
    return percentage;
}
// the medals, the experience each needs after the one before and its rewards: the unit's tier's Medal Experience in the
// game with the mod (UnitExtras.json's medal_xp, each in all, from aow4_diff_tools' unitextras.py). An evolving tier
// (Evolve - Tier 1...) needs less for the Legend medal, where the unit evolves, which has no rewards then
function addLevelUpInfo(units, a, holder) {
    const levelup = holder.querySelector("div#levelup");
    levelup.innerHTML = "";

    const xp = jsonUnitExtras[units.resid]?.medal_xp ?? [];
    const evolveTargets = EvolveTargetsOf(units);

    const medals = [
        { name: "Soldier", icon: "medal_soldier", rewards: units.medal_rewards_2 },
        { name: "Veteran", icon: "medal_veteran", rewards: units.medal_rewards_3 },
        { name: "Elite", icon: "medal_elite", rewards: units.medal_rewards_4 },
        { name: "Champion", icon: "medal_champion", rewards: units.medal_rewards_5 },
        { name: "Legend", icon: "medal_legend", rewards: units.medal_rewards_6 }
    ];

    medals.forEach((medal, i) => {
        addMedalEntry(medal.name, medal.icon, (xp[i] ?? 0) - (xp[i - 1] ?? 0), levelup);
        addRewards(medal.rewards, levelup);
    });

    // If the unit evolves, show evolution link: to each it can become (the Wyvern Fledgling's four Wyverns)
    if (evolveTargets.length) {
        const links = evolveTargets.map((id) => `<hyperlink><a href="/evolved/HTML/Units.html?unit=${id}" target="_blank">${lookupUnit(id)}</a></hyperlink>`);
        // a comma before the "or" of three or more: "Fire Wyvern, Frost Wyvern, Gold Wyvern, or Obsidian Wyvern"
        const into = links.length > 1 ? links.slice(0, -1).join(", ") + (links.length > 2 ? ", or " : " or ") + links.at(-1) : links[0];
        levelup.append(NewLevelUpEntry(`<bullet> Evolves/Promotes into ${into}</bullet>`));
    }
}

function addMedalEntry(name, icon, xp, container) {
    const levelText = `<p style="color: #aadb9c;"> <${icon}></${icon}> ${name} - ${xp}<xp></xp></p>`;
    container.append(NewLevelUpEntry(levelText));
}

function addRewards(rewards = [], container) {
    for (const reward of rewards) {
        const name = lookupSlug(reward.slug);

        // a value ("+10<hp></hp>") says it all; a named reward ("Champion Medal: Brawler") links to what it does
        if (name.startsWith("+")) {
            container.append(NewLevelUpEntry(`<bullet>${name}</bullet>`));
        } else {
            const full = lookupSlugFull(reward.slug);
            const entry = NewLevelUpEntry(`<bullet><span class="levelup_medal">${name}</span></bullet>`);
            // one (Champion Graceful Rain) has no icon of its own
            const tooltip = CreatePassiveSlotToolTip(full.icon ?? "../Text/medal_champion", name, full.description);
            addTooltipListeners(entry.querySelector(".levelup_medal"), tooltip);
            container.append(entry);
        }
    }
}

function NewLevelUpEntry(spanEntry) {
    let newEntryDiv = document.createElement("div");
    newEntryDiv.innerHTML = spanEntry;
    return newEntryDiv;
}

function lookupUnit(id) {
    return findBy(jsonUnits, "id", id).name || "Couldn't find this";
}

function lookupSlug(slug) {
    return (
        findBy(jsonUnitAbilitiesLocalized, "slug", slug).name.replaceAll("<br></br>", "<br>") || "Couldn't find this"
    );
}

function lookupSlugFull(slug) {
    return findBy(jsonUnitAbilitiesLocalized, "slug", slug) || "Couldn't find this";
}

function showSiegeProject(id, showOrigin, divOrigin) {
    const siegeProject = findBy(jsonSiegeProjects, "name", id) || findBy(jsonSiegeProjects, "id", id);
    if (!siegeProject) {
        return;
    }
    const siegeLoc = findBy(jsonSiegeProjectsLocalized, "resid", siegeProject.resid);

    const description =
        "<hr>" +
        siegeLoc.description +
        "<br>Fortification Damage:<br> +" +
        siegeLoc.siege_health_damage +
        " <siegehealthdamage></siegehealthdamage> Fortification Damage";

    populateGenericCard(divOrigin, {
        name: siegeLoc.name,
        description: AddTagIconsForStatusEffects(description),
        tier: "<garrison></garrison> Siege Project",
        cost: "Cost:" + siegeLoc.cost,
        icon: "/evolved/Icons/SiegeProjectIcons/" + siegeProject.icon + ".png"
    });

    // everything below here is the unique logic for this card type
    const tierSpell = backtraceTomeOriginAndTier(siegeProject, showOrigin, divOrigin);
    const modName = divOrigin.querySelector("#modname");

    if (tierSpell) {
        const [tierNum] = tierSpell.split(",");
        modName.innerHTML += `<span class="spell_tier" style="color:white;font-size:15px"> Tier ${romanize(tierNum)}</span>`;
        if ("DLC" in siegeProject && showOrigin) {
            modName.append(AddDLCTag(siegeProject.DLC));
        }
    } else {
        modName.innerHTML += `<span class="spell_tier" style="color:white;font-size:15px"> Tier -</span>`;
    }
}

function showTome(a, divOrigin) {
    let modName,
        description,
        cost,
        type,
        tier,
        k,
        j,
        l,
        descriptionDiv = "";
    let found = false;

    let tomeEN = jsonTomes.find((entry) => entry.id === a);
    if (tomeEN === undefined) {
        return;
    }
    let tomeLoc = jsonTomesLocalized.find((entry) => entry.resid === tomeEN.resid);

    modName = divOrigin.querySelector("#tomename");
    modName.innerHTML = "";

    modName.innerHTML += tomeLoc.name;
    // its own line under the tier, as in the game
    const dlc = "DLC" in tomeEN && dlcMap[tomeEN.DLC.replaceAll(" ", "")];
    if (dlc)
        divOrigin.querySelector("#tomedlc").innerHTML =
            '<img src="' + dlc.src + '" alt="" /><span>Age of Wonders 4: ' + dlc.text.replace(/^Part of the | DLC$/g, "") + "</span>";

    descriptionDiv = divOrigin.querySelector("#tomedescription");
    description = tomeLoc.gameplay_description;
    // the game's links only: RestoreDumpLinks gave it them all, and its ability names are words ("Heal and support")
    descriptionDiv.innerHTML = AddTagIconsForStatusEffects(description, true);

    // a pip per point of affinity: "2 <empireorder></empireorder> ..." is two. A tome no one researches has no tier: a
    // culture's is unlocked from the start, a pact's spells come from a Dwelling
    const affinityIcons = (tomeEN.affinities || "")
        .split(", ")
        .filter((a) => a && a.indexOf("reputa") == -1)
        .map((a) => a.split(" ")[1].repeat(a.split(" ")[0]))
        .join("");
    if (tomeEN.tier)
        divOrigin.querySelector("#tometier").innerHTML = affinityIcons + "<span>Tier " + romanize(tomeEN.tier || 1) + "</span>";

    let loreDescription = tomeLoc.lore_description;
    loreDescription = loreDescription.replace(String.fromCharCode(92), "");
    loreDescription = loreDescription.replace(String.fromCharCode(92), "");

    if (tomeLoc.lore_author) loreDescription += "<br> - " + tomeLoc.lore_author;
    let descriptionLoreDiv = divOrigin.querySelector("#tomeloredescription");
    descriptionLoreDiv.innerHTML = loreDescription;

    let unitTypesDiv = divOrigin.querySelector("#initialBonusList");

    let div = document.createElement("DIV");

    if ("affinities" in tomeLoc) {
        let affinitiesdual = tomeLoc.affinities.split(", ");

        let allAffinity = "";
        for (let i = 0; i < affinitiesdual.length; i++) {
            if (affinitiesdual[i].indexOf("reputa") == -1) {
                let affinities = affinitiesdual[i].split(" ");
                // add a new line for each additional affinity
                if (i !== 0) {
                    allAffinity += "<br>";
                }
                // example output: +1 <empirenature></empirenature> Nature Affinity
                allAffinity += `+${affinities[0]} ${affinities[1]} <hyperlink>${affinities[3]} ${affinities[4]}</hyperlink>`;
            }
        }
        div.innerHTML = AddTagIconsForStatusEffects(allAffinity);
        unitTypesDiv.appendChild(div);
    }
    // tome passives
    l = "";
    if ("passives" in tomeLoc) {
        for (let l = 0; l < tomeLoc.passives.length; l++) {
            let div = document.createElement("DIV");
            div.className = "initialBonusText";

            div.innerHTML = "<unit></unit>" + tomeLoc.passives[l].name;

            let spa = document.createElement("SPAN");
            // its kind above the text ("Tome Passive"); a culture's has none in the dump (the Primal Dens, Astral Echoes)
            const kind = tomeLoc.passives[l].type;
            spa.innerHTML = (kind ? kind + "<br>" : "") + tomeLoc.passives[l].description;

            addTooltipListeners(div, spa);

            unitTypesDiv.appendChild(div);
        }
    }
    //  special province improvements

    if ("initial_upgrades" in tomeEN) {
        // a structure with a version per Affinity is listed once for each (an Architect's Monuments)
        const initialUpgrades = [...new Set(tomeEN.initial_upgrades.map((u) => u.upgrade_slug))];
        for (let l = 0; l < initialUpgrades.length; l++) {
            let div = document.createElement("DIV");
            div.className = "initialBonusText";
            let structureEntryLoc = GetStructure(initialUpgrades[l]);
            let name = structureEntryLoc.name;
            div.innerHTML = name;

            let spa = document.createElement("SPAN");
            spa.innerHTML =
                '<span style="color: #deb887 ;text-transform: uppercase">' +
                name +
                "</span><br>" +
                StructureDescription(structureEntryLoc);

            unitTypesDiv.appendChild(div);

            addTooltipListeners(div, spa);

            unitTypesDiv.appendChild(div);
        }
    }

    // the Ascensions whose tomes it is one of (TomeExtras.json: the game's filter of each), and a Primal sub-culture's
    // Avatar, which its tome's hero skill group holds (the dump's hero_skills) and its Primal Communion quest gives, by the
    // quest's name in the game (heroskills.py: its Intro event's title, "Pack Runner"; was "Primal Communion quest")
    for (const id of TomeAscensions(tomeEN)) AddTomeHeroSkill(unitTypesDiv, id, "<pantheon></pantheon>", "Ascension Skill");
    for (const { slug } of tomeEN.hero_skills || []) {
        const quest = jsonHeroSkillSources?.skills?.[slug]?.find((f) => f.kind === "Quest");
        AddTomeHeroSkill(unitTypesDiv, slug, "<hero></hero>", "Hero Skill" + (quest ? ", from " + (quest.name ? "the " + quest.name + " quest" : "a quest") : ""));
    }

    // the casting points researching it gives (TomeExtras.json); none for a culture's tome, a pact, General Research
    const points = TomeExtra(tomeEN).casting_points;
    if (points) {
        div = document.createElement("DIV");
        div.className = "initialBonusText initialBonusCastingPoints";
        div.innerHTML = "+" + points.tactical + "<casttactical></casttactical>" + "+" + points.strategic + "<caststrategic></caststrategic>";
        unitTypesDiv.appendChild(div);
    }

    SbTomeMedallions(SbTomeSkills(tomeEN), divOrigin.querySelector("#tomeskills"));
    if (!unitTypesDiv.textContent.trim()) divOrigin.querySelector(".InitialBonus").hidden = true;

    let imagelink = divOrigin.querySelector("#tomeicon");
    imagelink.setAttribute("src", "/evolved/Icons/TomeIcons/" + tomeEN.icon + ".png");
    imagelink.setAttribute("id", "tomeicon" + a);

}

function ShowPossibleEnchantments(evt) {
    let unitType = evt.currentTarget.param;
    let activeEnchantList;
    let holder = evt.currentTarget.originDiv.querySelectorAll("div#enchantHolder")[0];
    if (!evt.currentTarget.originDiv.hasOwnProperty("activeEnchantList")) {
        activeEnchantList = evt.currentTarget.activeEnchantList;
        holder.activeEnchantList = activeEnchantList;
    } else {
        activeEnchantList = evt.currentTarget.originDiv.activeEnchantList;
    }

    // what the game lets this unit take (UnitEnchantments.json: each enchantment's unit filter, the unit's requisites)
    const unitData = evt.currentTarget.unitData;
    let compatibleList = findEnchantmentsSpells().filter(
        (enchant) => EnchantUpgradesFor(enchant, unitData).length > 0 && !isInArray(activeEnchantList, enchant)
    );

    // sort list alphabetically
    compatibleList = compatibleList.sort((a, b) => {
        const nameA = a.name.toUpperCase(); // Convert names to uppercase for case-insensitive comparison
        const nameB = b.name.toUpperCase();

        if (nameA < nameB) {
            return -1;
        }
        if (nameA > nameB) {
            return 1;
        }

        return 0; // Names are equal
    });

    holder.innerHTML = "";

    for (let i = 0; i < compatibleList.length; i++) {
        let enchantEntry = createTooltipForEnchant(compatibleList[i]);

        enchantEntry.addEventListener("click", SetEnchantment);
        enchantEntry.enchant = compatibleList[i];
        enchantEntry.activeEnchantList = activeEnchantList;
        enchantEntry.originDiv = evt.currentTarget.originDiv;
        enchantEntry.unitData = unitData;

        holder.appendChild(enchantEntry);
    }
}

// Unit enchantments, from the game with the mod (Data/GEN/UnitEnchantments.json, aow4_diff_tools' enchantments.py): for
// each one its unit upgrades, each with the unit requisites it asks (filter: any of, none of, all of) and what it does;
// for each unit and ability, its requisites that some filter names
function MeetsRequisiteFilter(filter, have) {
    return (
        (filter.any.length == 0 || filter.any.some((r) => have.includes(r))) &&
        !filter.none.some((r) => have.includes(r)) &&
        filter.all.every((r) => have.includes(r))
    );
}

// the upgrades of an enchantment (a spell of Spells.json) the unit takes: none, it can't have it
function EnchantUpgradesFor(enchant, unit) {
    const upgrades = jsonUnitEnchantments.enchantments[enchant.id];
    const have = jsonUnitEnchantments.units[unit.resid];
    if (!upgrades || !have) return [];
    return upgrades.filter((up) => MeetsRequisiteFilter(up.filter, have));
}

// a damage string ("12<damagefrost></damagefrost> ") with each number times n
function ScaleDamage(damage, n) {
    return damage.replace(/(\d+)(<\w+><\/\w+>)/g, (all, num, tag) => Math.floor(Number(num) * n + 1e-9) + tag);
}

// what the enchantments on a unit do to it, added up. An ability it gives that deals more for each tier of the unit
// (Ice Focus' Ice Nova: +4 past the first) takes that as an attack change of its own, for the unit's tier
function EnchantEffectsFor(unit, enchants) {
    const out = { upgrades: [], stats: {}, resistances: {}, attacks: [] };
    const tierCount = (perTier) => Number(unit.tier) - (perTier.skip_first ? 1 : 0);
    for (const enchant of enchants || []) {
        for (const up of EnchantUpgradesFor(enchant, unit)) {
            out.upgrades.push({ enchant: enchant, up: up });
            for (const [k, v] of Object.entries(up.stats || {})) out.stats[k] = (out.stats[k] || 0) + v;
            for (const [k, v] of Object.entries(up.resistances || {})) out.resistances[k] = (out.resistances[k] || 0) + v;
            for (const attack of up.attacks || []) {
                const a = { ...attack };
                if (a.per_tier && tierCount(a.per_tier) > 0) {
                    a.damage = combineDamageStrings(a.damage || "", ScaleDamage(a.per_tier.damage, tierCount(a.per_tier)));
                    a.existing = a.existing || a.per_tier.existing;
                }
                out.attacks.push({ enchant: enchant, attack: a });
            }
            for (const ability of up.abilities || []) {
                if (ability.per_tier && tierCount(ability.per_tier) > 0) {
                    out.attacks.push({
                        enchant: enchant,
                        attack: {
                            slug: ability.slug,
                            damage: ScaleDamage(ability.per_tier.damage, tierCount(ability.per_tier)),
                            existing: ability.per_tier.existing,
                            tier: true
                        }
                    });
                }
            }
        }
    }
    // the unit's own damage multipliers (a Mythic unit's x1.1 to weapon attacks), which an enchantment's damage takes
    // too: only with an enchantment on it, as the dump's damage has them already
    if (out.attacks.length > 0) {
        for (const own of jsonUnitEnchantments.multipliers[unit.resid] || []) {
            out.attacks.push({ own: true, attack: { filter: own.filter, multiplier: own.multiplier } });
        }
    }
    // its own critical hit chance (a Fiend's 20%), with an enchantment on it or not: the dump has none of it
    for (const own of (jsonUnitEnchantments.crit || {})[unit.resid] || []) {
        out.attacks.push({ own: true, attack: { filter: own.filter, crit: own.crit, ability_type: own.ability_type } });
    }
    return out;
}

// the enchantments' attack changes an ability takes: by its requisites, or its own (an ability one gives)
function EnchantAttacksOn(slug, enchantAttacks) {
    if (!Array.isArray(enchantAttacks) || enchantAttacks.length == 0) return [];
    const have = jsonUnitEnchantments.abilities[slug];
    // a modifier for Repeating or Single Action attacks only (Frenzying Imbuement's Life Steal: 5, 10)
    const ability = jsonUnitAbilities.find((e) => e.slug === slug);
    const repeating = ((ability && ability.actionPoints) || "").includes("repeatingaction");
    const typeFits = (t) => !t || (t == "Repeating") == repeating;
    return enchantAttacks.filter((x) =>
        x.attack.slug
            ? x.attack.slug == slug
            : have != undefined && MeetsRequisiteFilter(x.attack.filter, have) && typeFits(x.attack.ability_type)
    );
}

// after a number an enchantment changed: a stat on the card, an attack's damage, range, accuracy or crit chance
const ENCHANT_MARK = '<span style="color:#aa84f6">*</span>';

// an ability's critical hit chance in percent, as the game's tooltip shows it after the range: the sum of its own
// (an item's Trueshot), the unit's (a Fiend's) and the enchantments' (Fateful Imbuement's) that apply to it
// (UnitEnchantments.json's ability_crit, crit, attacks); enchanted: an enchantment adds to it
function CritChanceOf(slug, attacks) {
    let total = ((typeof jsonUnitEnchantments != "undefined" && jsonUnitEnchantments.ability_crit) || {})[slug] || 0;
    let enchanted = false;
    for (const { own, attack } of attacks || []) {
        if (!attack.crit || attack.terrain) continue;
        total += attack.crit;
        if (!own) enchanted = true;
    }
    return { total: total, enchanted: enchanted };
}

// a damage string's numbers by type ("22<damagephysical></damagephysical> 4<damageblight></damageblight>")
function DamageParts(damage) {
    const out = {};
    for (const m of (damage || "").matchAll(/(\d+)<(\w+)><\/\2>/g)) out[m[2]] = (out[m[2]] || 0) + Number(m[1]);
    return out;
}

// what an enchantment does to an attack on some terrains, in words, an effect each: its extra damage as the game words
// it, then the game's lines (Resonant Weapons on Sub-Tropical, Temperate and Tropical: "+2 <damageblight></damageblight>
// Blight Damage.", "Base 90% chance of inflicting Poisoned for 3 Turns.", the game's links in them). []: it only
// multiplies (Sailor's +10% in water), which its passive says
function TerrainEffects(attack) {
    return [
        ...Object.entries(DamageParts(attack.damage)).map(([tag, n]) => {
            const type = tag.replace(/^damage/, "").replace(/^\w/, (c) => c.toUpperCase());
            return `+${n} <${tag}></${tag}> [hyperlink,GLOBAL.${type}DamageConcept]${type} Damage[/hyperlink].`;
        }),
        ...(attack.notes || []).map((note) => note.text)
    ];
}

// what an enchantment (a spell's id) does only on some terrains (UnitEnchantments.json's attacks' terrain), for its
// card: [{terrain: "Dungeon, Sunless, Underground", effects: [...]}], the game's order; [] for one without (all but
// Resonant Weapons). Its base effects only, as an enchantment's text has them: its text says "Effects are increased for
// Single Shot attacks", and a unit's card shows a Single Shot's
function EnchantTerrainEffects(id) {
    const ups = (typeof jsonUnitEnchantments != "undefined" && jsonUnitEnchantments.enchantments[id]) || [];
    const out = [];
    for (const up of ups) {
        for (const attack of up.attacks || []) {
            if (!attack.terrain || attack.filter.all.includes("Single Shot")) continue;
            const effects = TerrainEffects(attack);
            if (effects.length) out.push({ terrain: attack.terrain.join(", "), effects: effects });
        }
    }
    return out;
}

// an ability's damage, range and accuracy with those changes, as the game works them out: damage bonuses add up
// (a Mythic unit's +10%, Empowered Beasts' +20%: x1.3) on the damage before any, the enchantments' extra damage
// included, and the result is rounded up. The dump's damage has the unit's own bonuses: the number before them is
// the whole one they round up from (a Kraken's 22 is 20 x 1.1, its 29 is 26 x 1.1). The game's Kraken with
// Empowered Beasts and Force of Nature: Melee Strike 20 x 1.3 = 26 and Blight 4 x 1.3 = 5.2, 6; Tentacle Vortex
// 26 x 1.3 = 33.8, 34. The game's own lines for them (Dissonant, Savage Strike) join the ability's modifiers
function ApplyEnchantAttacks(ability, attacks) {
    let damage = ability.damage || "";
    let range = ability.range;
    let accuracy = ability.accuracy;
    const marked = { damage: damage, range: false, accuracy: false };
    // the unit's own multipliers (its own crit chance, also among them, has none)
    const own = attacks.filter((x) => x.own).reduce((sum, x) => sum + (x.attack.multiplier || 1) - 1, 0);
    let bonus = 0;
    let changed = false;
    const notes = [];
    const before = (d) => {
        if (own == 0) return d;
        let r = Math.floor(d / (1 + own) + 1e-9);
        if (r * (1 + own) <= d - 1 + 1e-9) r = d / (1 + own);
        return r;
    };
    const raw = Object.fromEntries(Object.entries(DamageParts(damage)).map(([tag, d]) => [tag, before(d)]));
    // "the types it deals" (Adding Mode 2: Ice Focus' Ice Nova damage per tier) are the ability's own, not those
    // another enchantment adds: else the order they were picked in decided it (+12 Blight and Fire on Ice Nova)
    const ownTypes = Object.keys(raw);
    for (const { enchant, attack, own: isOwn } of attacks) {
        if (isOwn) continue;
        // what applies only on some terrains (Resonant Weapons, whose text says only "based on the terrain"): no
        // number changes, as the card has no terrain, but a line of its own named for them
        if (attack.terrain) {
            const text = TerrainEffects(attack).join(" ");
            if (text) notes.push({ name: attack.terrain.join(", "), description: text, enchant: true });
            continue;
        }
        for (const note of attack.notes || []) {
            if (!notes.some((n) => n.name == note.name && n.description == note.text)) {
                notes.push({ name: note.name, description: note.text || "", enchant: true });
            }
        }
        if (attack.damage && damage != "") {
            const parts = Object.entries(DamageParts(attack.damage)).filter(([tag]) => !attack.existing || ownTypes.includes(tag));
            for (const [tag, n] of parts) raw[tag] = (raw[tag] || 0) + n;
            if (parts.length > 0) changed = true;
        }
        if (attack.multiplier && damage != "") {
            bonus += attack.multiplier - 1;
            changed = true;
        }
        if (attack.range && range != undefined) {
            range = parseInt(range) + attack.range;
            changed = marked.range = true;
        }
        if (attack.accuracy && accuracy != undefined) {
            accuracy = parseInt(accuracy) + attack.accuracy + "%";
            changed = marked.accuracy = true;
        }
    }
    if (damage != "" && changed) {
        // each number with a purple * where it differs from the attack's own (a type an enchantment adds, too)
        const before = DamageParts(damage);
        const after = Object.entries(raw).map(([tag, r]) => [tag, Math.ceil(r * (1 + own + bonus) - 1e-9)]);
        damage = after.map(([tag, n]) => n + "<" + tag + "></" + tag + ">").join(" ");
        marked.damage = after
            .map(([tag, n]) => n + (n != before[tag] ? ENCHANT_MARK : "") + "<" + tag + "></" + tag + ">")
            .join(" ");
    }
    // no line of its own per enchantment in the tooltip (the maintainer, 2026-11-24): the enchantment shows in the
    // unit's list, and its effects in the attack's numbers and among its modifiers (purple diamonds and bullets)
    return {
        damage: damage,
        damageMarked: marked.damage,
        marked: marked,
        range: range,
        accuracy: accuracy,
        changed: changed,
        notes: notes
    };
}

// an enchantment's passive on a unit, as the game's unit panel shows it, with the enchantment's icon
function AddEnchantPassiveSlot(enchant, name, text, holder) {
    const btn = document.createElement("DIV");
    btn.className = "unit_passiveslot unit_enchant_row";
    btn.setAttribute(
        "style",
        "background-image: linear-gradient(to right, rgb(95 47 162 / 0%), rgb(146 47 162 / 25%), rgb(222 88 228 / 50%), rgb(138 47 162 / 26%), rgb(151 47 162 / 0%));"
    );
    const imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";
    imag.setAttribute("src", "/evolved/Icons/SpellIcons/" + enchant.icon + ".png");
    imag.setAttribute("onerror", "this.setAttribute('src','" + errorImage + "')");
    imag.setAttribute("width", "40");
    imag.setAttribute("height", "40");
    const tex = document.createElement("DIV");
    tex.className = "tooltip";
    tex.setAttribute("onclick", "");
    tex.innerHTML = name;
    const spa = document.createElement("SPAN");
    // game-tip: at an ability tooltip's width (style.css)
    spa.innerHTML =
        '<div class="game-tip"><div class="abilityHighLighter"><img style="float:left; position:relative; top:-7px; height:30px; width:30px" src="/evolved/Icons/SpellIcons/' +
        enchant.icon +
        '.png"><p style="color: #d7c297;">' +
        name.toUpperCase() +
        "</p></div><hr>" +
        AddTagIconsForStatusEffects(text || "") +
        "</div>";
    holder.appendChild(btn);
    btn.appendChild(imag);
    btn.append(tex);
    addTooltipListeners(tex, spa);
    return btn;
}

function createTooltipForEnchant(item) {
    let span = document.createElement("span");
    let enchantEntry = document.createElement("Button");
    enchantEntry.className = "enchantButton";
    const image = document.createElement("img");
    let text = document.createElement("div");
    image.setAttribute("width", "20");
    image.setAttribute("height", "20");
    image.setAttribute("src", "/evolved/Icons/SpellIcons/" + item.icon + ".png");
    text.textContent = item.name;
    text.className = "tooltip";
    text.setAttribute("style", "padding:0px");

    span.innerHTML = AddTagIconsForStatusEffects(item.description);

    addTooltipListeners(enchantEntry, span);

    enchantEntry.appendChild(image);
    enchantEntry.appendChild(text);

    return enchantEntry;
}

function SetEnchantment(evt) {
    const entry = evt.currentTarget;
    if (!isInArray(entry.originDiv.activeEnchantList, entry.enchant)) {
        entry.originDiv.activeEnchantList.push(entry.enchant);
        entry.remove();
    }
    ReshowUnit(entry.unitData);
}

// a unit's card drawn again, that unit's (a unit has a card per sub-culture: by its id alone the first one's was)
function ReshowUnit(unit) {
    showUnit(unit.id, unit.sub_culture_name, unit.resid);
}

// a cross on an enchantment's entry in a unit's list (on hover; always on a touch screen) that takes the enchantment
// off the unit: the list shows what is on it, the cross takes it off (was a second row of its icons beside the
// picture, each taking it off)
function AddEnchantRemover(row, enchant, unitCard, unit) {
    if (!row) return;
    const x = document.createElement("button");
    x.type = "button";
    x.className = "unit-enchant-x";
    x.title = "Remove " + enchant.name;
    x.setAttribute("aria-label", "Remove " + enchant.name);
    x.addEventListener("click", (evt) => {
        evt.stopPropagation();
        const list = unitCard.activeEnchantList || [];
        const i = list.indexOf(enchant);
        if (i != -1) list.splice(i, 1);
        ReshowUnit(unit);
    });
    row.appendChild(x);
}

function GetAbilityInfo(ability) {
    let spa;
    if ("accuracy" in ability) {
        let abilityReq = "";
        let abilityName = ability.name.toUpperCase();
        if (ability.requisites === undefined) {
            abilityReq = "";
        } else {
            abilityReq = ability.requisites;
        }

        let abilityMod = "";

        if (ability.modifiers) {
            for (let l = 0; l < ability.modifiers.length; l++) {
                abilityName += "&#11049";
                abilityMod += "<bullet>" + AddTagIconsForStatusEffects(ability.modifiers[l].name) + "<br>"; // AddTagIconsForStatusEffects(ability.modifiers[l].name) + "<br>";
                abilityMod += ability.modifiers[l].description + "</bullet><br>";
            }
        }

        // add notes

        let abilityNote = "";
        let Cooldown = "";
        let Once = "";

        for (let l = 0; l < ability.notes.length; l++) {
            if (ability.notes[l] === undefined) {
            } else {
                if (ability.notes[l].note.indexOf("Cooldown") != -1) {
                    Cooldown = ability.notes[l].note;
                } else if (ability.notes[l].note.indexOf("once per") != -1) {
                    Once = ability.notes[l].note;
                } else {
                    abilityNote += "<br>" + ability.notes[l].note;
                }
            }
        }

        let abilityEncht = "";

        abilityRange = ability.range + "<range></range>";
        abilityAcc = ability.accuracy + "<accuracy></accuracy>";

        let abilityIconType = GetAbilityBackground(ability.damage);
        spa = GetAbilityToolTip(ability);
    } else {
        spa = CreatePassiveSlotToolTip(ability.icon, ability.name, ability.description);
    }
    return spa;
}

function GetStructure(structureID) {
    let struc = findBy(jsonStructureUpgradesLocalized, "id", structureID);
    let strucNameLoc;
    // if it cant find the EN one, try loc directly
    if (struc == undefined) {
        strucNameLoc = findBy(jsonStructureUpgradesLocalized, "id", structureID);
        return strucNameLoc || "Not found + " + structureID;
    } else {
        strucNameLoc = findBy(jsonStructureUpgradesLocalized, "resid", struc.resid);
    }

    return strucNameLoc || "Not found + " + structureID;
}

function GetHeroSkillName(skillID) {
    // ?. so a skill the dump lacks is left out instead of breaking the tome
    return findBy(jsonHeroSkills, "id", skillID)?.name || undefined;
}

function GetHeroSkillDescription(skillID) {
    let array = ["", ""];

    for (let j = 0; j < jsonHeroSkills.length; j++) {
        if (jsonHeroSkills[j].id == skillID) {
            if ("abilities" in jsonHeroSkills[j]) {
                for (let k = 0; k < jsonUnitAbilities.length; k++) {
                    if (jsonUnitAbilities[k].slug.indexOf(jsonHeroSkills[j].abilities[0].slug) != -1) {
                        array[0] = jsonUnitAbilities[k];
                    }
                }
            }
            array[1] = jsonHeroSkills[j];

            return array;
        }
    }
}

function populateGenericCard(divOrigin, { name, description, tier = "", cost = "", icon = "", upkeep = "" } = {}) {
    divOrigin.querySelector("#modname").innerHTML = name.toUpperCase();
    divOrigin.querySelector("#moddescription").innerHTML = description;
    divOrigin.querySelector("#modtier").innerHTML = tier;
    divOrigin.querySelector("#modcost").innerHTML = cost;
    divOrigin.querySelector("#modupkeep").innerHTML = upkeep;
    const img = divOrigin.querySelector("#modicon");
    if (icon) img?.setAttribute("src", icon);
}

// A structure's text in one piece: its description, then those effects the game predicts that it doesn't say
// itself. No prediction at all where the structure's Show Prediction is off, as in the game
// (Data/GEN/StructurePredictions.json, from aow4_diff_tools/citytree.py): Merchants' Guild's would list its
// Bargain Price a second time, unit type by type. Elsewhere the prediction mostly repeats the description
// ("+15 Draft income" after "+15 Draft."), but some effects are only in it (a Town Hall's +1 Province Annex Range).
// One text for the versions of a structure that differ in a few lines, one version per Affinity (an Architect's Monuments
// III and IV): the lines they all have, then what each has besides. Lines are matched by their text, not their place:
// a version can have one line fewer (the mod's Materium Zenith has no Protection). null for any other structure, and
// where each version has a card of its own (alone: the Province Improvements page, a Monument's under its Affinity)
function StructureVersions(structure) {
    const texts = [...new Set(jsonStructureUpgradesLocalized.filter((s) => s.id === structure.id && s.name === structure.name).map((s) => s.description))];
    if (texts.length < 2) return null;
    const parts = texts.map((t) => (t || "").match(/^([\s\S]*?)<bulletlist>([\s\S]*)<\/bulletlist>([\s\S]*)$/));
    if (parts.some((p) => !p || p[1] !== parts[0][1] || p[3] !== parts[0][3])) return null;
    const lines = parts.map((p) => [...p[2].matchAll(/<bullet>([\s\S]*?)<\/bullet>/g)].map((m) => m[1].replace(/\.\s*$/, "")));
    const shared = lines[0].filter((line) => lines.every((l) => l.includes(line)));
    const own = lines.map((l) => l.filter((line) => !shared.includes(line)));
    if (!shared.length || own.some((o) => !o.length)) return null;
    const bullets = (list) => "<bulletlist>" + list.map((b) => "<bullet>" + b + ".</bullet>").join("") + "</bulletlist>";
    return (
        parts[0][1] + bullets(shared) +
        '<div style="margin-top: 1em">By Affinity:</div>' + bullets(own.map((o) => o.join(", "))) +
        parts[0][3]
    );
}

function StructureDescription(structure, { alone = false } = {}) {
    // the dump writes a line break as "<br></br>", which a browser reads as two; and a list already ends its
    // line, so the game's blank line after one ("Mutually exclusive with …") needs a single <br>
    const description = ((!alone && StructureVersions(structure)) || structure.description || "")
        .replaceAll("<br></br>", "<br>")
        .replaceAll("</bulletlist><br><br>", "</bulletlist><br>");
    const hidden = jsonStructurePredictions?.hidden?.includes(String(structure.resid));
    const prediction = hidden ? "" : structure.prediction_description || "";
    if (!description || !prediction) return description + prediction;

    // compared as words: no icons, links or "income", no punctuation
    const plain = (s) =>
        s.replace(/<[^>]+>/g, " ").toLowerCase().replace(/income/g, " ").replace(/[.,:;!]/g, " ").replace(/\s+/g, " ").trim();
    const said = plain(description);
    const own = plain(structure.name || "");
    const covered = (line) => {
        const n = plain(line);
        if (!n || said.includes(n)) return true;
        // "Grants Warcamp to every Friendly Unit", "Grants Misty to every Unit" where provinces become Misty
        const grant = n.match(/^grants? (?:(.*?) )?to every /);
        if (grant) return !grant[1] || grant[1] === own || said.includes(grant[1]);
        // "Unlock Ballista Towers"
        const unlock = n.match(/^unlocks? (.*)$/);
        return !!unlock && unlock[1].startsWith(own);
    };
    const lines = [...prediction.matchAll(/<bullet>([\s\S]*?)<\/bullet>/g)].map((m) => m[1]);
    const added = (lines.length ? lines : [prediction]).filter((l) => !covered(l));
    if (!added.length) return description;
    // a list already ends its line
    return description + (description.endsWith("</bulletlist>") ? "" : "<br>") +
        "<bulletlist>" + added.map((l) => "<bullet>" + l + "</bullet>").join("") + "</bulletlist>";
}

// A structure's Help Text, the yellow line at the foot of its tooltip in the game ("Use mana to cast Spells"), or
// "" for one without: Data/GEN/StructurePredictions.json names its text (the dump leaves it out), all.json has it
function StructureHelp(structure) {
    const text = PoText(jsonStructurePredictions?.help?.[String(structure.resid)] || structure.help);
    return text ? '<div class="structure-help">' + AddTagIconsForStatusEffects(text) + "</div>" : "";
}

// a game text by its msgid ("CULTURE_FEUDAL@SUBCULTURE@MONARCHY@TOME_NAME"), "" if none: all.json's entry is the
// msgid less its last part, the field that part in lower case
function PoText(msgid) {
    if (!msgid) return "";
    const at = msgid.lastIndexOf("@");
    return findBy(jsonAllFromPOLocalized, "id", msgid.slice(0, at))?.[msgid.slice(at + 1).toLowerCase()] ?? "";
}

// A requirement text as a list: most come as one, but a single requirement is often plain text, some on two lines
// ("Must be built on an annexed Province.<br></br><br></br>Requires City Tier II."): a bullet for each line
function AsBulletList(text) {
    if (!text || text.includes("<bullet>")) return text;
    const lines = text.split(/(?:<br>(?:<\/br>)?\s*)+/).filter((l) => l.trim());
    return "<bulletlist>" + lines.map((l) => "<bullet>" + l.trim() + "</bullet>").join("") + "</bulletlist>";
}

// a is a structure's id, or its resid where the id is not unique: "_teleporter___teleporter" is the Province Improvement
// and also an empty entry that comes first
function showStructure(a, showOrigin, divOrigin) {
    const structureEN = jsonStructureUpgrades.find((entry) => (typeof a === "number" ? entry.resid : entry.id) == a);
    if (structureEN === undefined) {
        return;
    }
    a = structureEN.id;

    const structureLoc = jsonStructureUpgradesLocalized.find((entry) => entry.resid == structureEN.resid);

    let modcard = divOrigin;
    let modName = divOrigin.querySelector("#modname");
    let nameString = "";
    nameString = structureLoc.name.toUpperCase();

    if (nameString.indexOf("<br>")) {
        nameString = nameString.replace("<br>", "");
        nameString = nameString.replace("<br>", "");
    }

    modName.innerHTML = nameString;
    // backtracktome
    let tomeNameandTier = backtraceStructureToTomeNameAndTier(structureEN.id);
    modName.className = "mod_name";
    let descriptionDiv = divOrigin.querySelector("#moddescription");
    let description = "";
    if (structureLoc.requirement_description != "") {
        description += "<yellowText>Requirement: </yellowText><br>";
        // a list already ends its line
        description += AsBulletList(structureLoc.requirement_description) + "<br>";
    }

    description += "<yellowText>Description: </yellowText><br>";
    description += StructureDescription(structureLoc);

    let imagelink = divOrigin.querySelector("#modicon");

    if (a.startsWith("_")) {
        a = a.replace("_", "");
    }

    imagelink.setAttribute("src", "/evolved/Icons/UpgradeIcons/" + structureLoc.icon + ".png");
    if (a.indexOf("town_hall_iii_") != -1) {
        description += "<br><br> Unlocks T3 Culture Units";
    }
    if (a.indexOf("town_hall_ii_") != -1) {
        description += "<br><br> Unlocks T2 Culture Units";
    }

    descriptionDiv.innerHTML = AddTagIconsForStatusEffects(description) + StructureHelp(structureLoc);

    descriptionDiv.setAttribute("id", "modicon" + a);

    let unitTypesDiv = divOrigin.querySelector("#affectUnitTypes");
    unitTypesDiv.setAttribute("style", "float: left;display: grid;grid-template-columns: 200px 200px;font-size: 15px;");

    let tier = divOrigin.querySelector("#modtier");
    if (structureLoc.is_sector_upgrade) {
        if (tomeNameandTier != "") {
            if (tomeNameandTier[1] != 0) {
                tier.innerHTML = "<br> Tier " + romanize(tomeNameandTier[1]) + " - " + tomeNameandTier[0] + "<br>";
            } else {
                tier.innerHTML = "<br>" + tomeNameandTier[0] + "<br>";
            }
            // the tome's icon under its name; a culture's improvements come from its culture tome ("Nomad - Conquerors").
            // Only on a structure card: a tome's own page draws its improvements on spell cards, where the icon
            // would land on the picture, and the tome is the page itself
            const tomeIcon = findBy(jsonTomes, "id", tomeNameandTier[2])?.icon;
            if (tomeIcon && divOrigin.querySelector(".structure_image_holder")) tier.innerHTML += '<img class="structure_tome_icon" src="/evolved/Icons/TomeIcons/' + tomeIcon + '.png" alt="" />';
        }
        modName.innerHTML += "<br> <hyperlink><structure></structure> Province Improvement</hyperlink>";
    } else {
        tier.innerHTML = "<hyperlink><structure></structure> City Structure</hyperlink>";
    }

    let cost = divOrigin.querySelector("#modcost");
    cost.classList.add("spell_cost"); // beside structure_cost, which places it
    cost.innerHTML = "Build Cost: " + structureLoc.cost;

    if ("DLC" in structureEN) {
        let newDivForMount = AddDLCTag(structureEN.DLC);
        modName.append(newDivForMount);
    }

    // the units a province improvement unlocks (Data/GEN/StructurePredictions.json, from aow4_diff_tools/citytree.py)
    const unlocks = jsonStructurePredictions?.units?.[String(structureEN.resid)];
    if (unlocks) descriptionDiv.append(UnitUnlocksMenu(unlocks));
    found = true;

    return modcard;
}

// a card's list of units folds away past this many of them, on every page (WmUnitList); not a wonder's Rally of the Lieges
const UNIT_LIST_FOLD = 4;

// the units something lets cities draft, as the Spells pages' cards list them: under a label, folded away past
// UNIT_LIST_FOLD of them
function UnitUnlocksMenu(units, label = "Unlocks") {
    const fold = units.length > UNIT_LIST_FOLD;
    const part = document.createElement(fold ? "details" : "div");
    part.className = "unitUnlocks";
    part.innerHTML = fold ? `<summary>${label} (${units.length})</summary>` : `<div class="unitUnlocksLabel">${label}</div>`;
    const list = document.createElement("div");
    list.className = "unitUnlocksList";
    list.innerHTML = units
        .map((id) => `<a href="/evolved/HTML/Units.html?unit=${id}" target="_blank">${GetUnitTierAndName(id)}</a>`)
        .join("");
    part.append(list);
    return part;
}

// spells by id under a label, as UnitUnlocksMenu lists units: the spell book's icon and name, a link to the spell's card,
// and that card on hover
function SpellList(ids, label = "Spells") {
    const fold = ids.length > UNIT_LIST_FOLD;
    const part = document.createElement(fold ? "details" : "div");
    part.className = "unitUnlocks";
    part.innerHTML = fold ? `<summary>${label} (${ids.length})</summary>` : `<div class="unitUnlocksLabel">${label}</div>`;
    const list = document.createElement("div");
    list.className = "unitUnlocksList";
    for (const id of ids) {
        const spell = jsonSpellBook.spells.find((s) => s.id === id);
        const link = document.createElement("a");
        link.href = "/evolved/HTML/Spells.html?spell=" + id;
        link.target = "_blank";
        link.innerHTML = (spell?.icon ? `<img class="unitUnlocksIcon" src="/evolved/Icons/${spell.icon}" alt="" />` : "") + (spell?.name ?? id);
        // the card's contents, not the 500px card: as the Faction Creator's tooltips
        const card = document.createElement("span");
        card.innerHTML = spell_card_template.content.firstElementChild.firstElementChild.innerHTML;
        showSpell(id, false, card);
        addTooltipListeners(link, card);
        list.append(link);
    }
    part.append(list);
    return part;
}

function showEmpireTree(a, divOrigin) {
    let modName,
        description,
        cost,
        type,
        tier,
        nameString = "";
    let found = false;

    const treeEntry = findBy(jsonEmpire, "id", a);

    if (treeEntry == undefined) {
        return;
    }
    let treeEntryLoc = findBy(jsonEmpire, "icon", treeEntry.icon);
    if (treeEntryLoc == undefined) {
        treeEntryLoc = treeEntry;
    }
    modName = divOrigin.querySelector("#modname");
    nameString = "";
    nameString = treeEntryLoc.name.toUpperCase();
    nameString += "<br>" + treeEntryLoc.category;

    modName.innerHTML = nameString;
    // backtracktome

    modName.className = "mod_name";
    let descriptionDiv = divOrigin.querySelector("#moddescription");
    description = "<hr>";

    description += treeEntryLoc.description;

    let imagelink = divOrigin.querySelector("#modicon");

    if (a.startsWith("_")) {
        a = a.replace("_", "");
    }

    imagelink.setAttribute("src", "/evolved/Icons/EmpireProgressionIcons/" + treeEntry.icon + ".png");

    descriptionDiv.innerHTML = description;

    tier = divOrigin.querySelector("#modtier");
    tier.innerHTML = "XP required: " + treeEntry.required_xp + treeEntry.required_affinity;

    cost = divOrigin.querySelector("#modcost");

    cost.innerHTML = "Cost: " + treeEntry.cost;
}

function GetCostUnit(id) {
    return findBy(jsonUnits, "id", id)?.cost;
}

// The chances of a spell that summons a unit at random, a list per land or tier; null for the others. Which spells and
// which lists is the game's (SpellBook.json's spawns, aow4_diff_tools/spells.py): the categories its summons draw from,
// not every one of its name, as the game keeps those no effect uses (with the mod, Raise Undead Army's Low and Mid). A
// spell whose player picks from all its units (Call Young Dragon) or gets the one of a tier (Crystallize Essence) has none.
// spawns, offers: a card's own, as the cards sharing an id can differ; offers, of the lists a recruit draws from (spells.py)
function SpellSpawnChances(id, spawns, offers) {
    if (!spawns) ({ spawns, offers } = jsonSpellBook.spells.find((s) => s.id === id) || {});
    if (!spawns?.length) return null;
    // several resources can share a category, as the game adds them up: all their items together
    const results = [];
    for (const entry of jsonSpawnTables) {
        if (!spawns.includes(entry.category)) continue;
        let existing = results.find((r) => r.category === entry.category);
        if (!existing) results.push((existing = { category: entry.category, items: [] }));
        existing.items.push(...entry.items);
    }
    if (!results.length) return null;
    // a spell's only list needs no heading (its units show their tier on the card); several are what the land or tier
    // they're for says after the start most of them share: SUMMON_WILD_ANIMAL_UNDERGROUND_ICE_CAT is Underground Ice,
    // FIGHT_FOR_POWER_II_CAT II, and SUMMON_GREATER_GREATER_ANIMAL_CAT, among SUMMON_GREATER_WILD_ANIMAL_*, Default
    const categories = results.map((r) => r.category);
    let start = "";
    for (const words of categories.map((c) => c.split("_"))) {
        for (let k = 1; k < words.length - 1; k++) {
            const prefix = words.slice(0, k).join("_");
            const shared = categories.filter((c) => c.startsWith(prefix + "_")).length;
            if (shared * 2 > categories.length && prefix.length > start.length) start = prefix;
        }
    }
    const heading = (category) => {
        if (results.length === 1) return null;
        const rest = !start ? category : category.startsWith(start + "_") ? category.slice(start.length + 1) : "";
        const words = rest.replace(/(^|_)CAT$/, "").split("_").filter(Boolean);
        if (!words.length) return "Default";
        // a tier keeps its numeral: II, T3
        return words.map((w) => (/^[IVX]+$|\d/.test(w) ? w : w[0] + w.slice(1).toLowerCase())).join(" ");
    };
    // the default land first, tiers in their order (II before III, which the names' order puts after it), lands by name
    const TIERS = ["I", "II", "III", "IV", "V"];
    const rank = (h) => (h === "Default" ? "0" : TIERS.includes(h) ? "1" + TIERS.indexOf(h) : "2" + h);
    return results
        .map((entry) => ({ entry, heading: heading(entry.category) }))
        .sort((a, b) => rank(a.heading ?? "").localeCompare(rank(b.heading ?? "")))
        .map(({ entry, heading }) => ConvertSpawnTable(entry, heading, offers?.[entry.category]));
}

function showSpell(a, showOrigin, divOrigin) {
    let spellFoundEN = findBy(jsonSpells, "id", a);
    // if it cant find th EN one, try loc one
    if (spellFoundEN == undefined) {
        spellFoundEN = findBy(jsonSpellsLocalized, "id", a);
    }

    if (spellFoundEN != undefined) {
        let spellFound = findBy(jsonSpellsLocalized, "resid", spellFoundEN.resid);
        let modCard = divOrigin;

        let modName = modCard.querySelector("#modname");

        modName.innerHTML = spellFound.name.toUpperCase();
        let description = "<hr>";
        let descriptionDiv = modCard.querySelector("#moddescription");

        let upkeep = modCard.querySelector("#modupkeep");
        if ("upkeep" in spellFoundEN) {
            upkeep.innerHTML = "Upkeep: " + spellFoundEN.upkeep;
        }

        description += spellFound.description.replaceAll("<bulletlist></bullet>", "<bulletlist>");
        description = AddTagIconsForStatusEffects(description);

        let unitTypesDiv = modCard.querySelector("#affectUnitTypes");

        if (spellFound.enchantment_requisites != undefined) {
            // its own block, so as far below a description that ends in text as one that ends in a list
            description += '<div style="margin-top: 1em"><greenText>Affected Unit Types: </greenText></div>';

            for (let l = 0; l < spellFound.enchantment_requisites.length; l++) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                const requisite = spellFound.enchantment_requisites[l].requisite;
                div.innerHTML = "<bullet>" + RequisiteIcon(requisite) + requisite + "</bullet>";
                unitTypesDiv.appendChild(div);
            }
        }
        if ("summoned_units" in spellFound) {
            description += '<div style="margin-top: 1em">Summoned Units:</div>';

            for (let x = 0; x < spellFound.summoned_units.length; x++) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                div.innerHTML =
                    '<a href="/evolved/HTML/Units.html?unit=' +
                    spellFound.summoned_units[x].slug +
                    '" target="_blank">' +
                    GetUnitTierAndName(spellFoundEN.summoned_units[x].slug) +
                    "</a>";
                unitTypesDiv.appendChild(div);
            }
        }
        descriptionDiv.innerHTML = description;

        const chances = SpellSpawnChances(a);
        if (chances) {
            const info = document.createElement("DIV");
            info.innerHTML =
                '<button type="button" class="collapsible"onclick="SetUpSpawnTable()">SPAWN CHANCES</button>';
            let collapsibleC = document.createElement("DIV");
            collapsibleC.classList = "content";
            collapsibleC.append(...chances);
            info.append(collapsibleC);
            descriptionDiv.append(info);
        }

        let tier = modCard.querySelector("#modtier");
        tier.innerHTML = spellFound.spellType;

        let cost = modCard.querySelector("#modcost");
        cost.innerHTML = "Cost: " + spellFoundEN.casting_cost;

        if (spellFound.tactical === true) {
            cost.innerHTML += " " + spellFoundEN.operation_point_cost + "<casttactical></casttactical>";
        } else {
            cost.innerHTML += " " + spellFoundEN.operation_point_cost + "<caststrategic></caststrategic>";
        }

        let imagelink = modCard.querySelector("#modicon");
        imagelink.setAttribute("src", SpellIconSrc(spellFound));
        let tierSpell = backtraceTomeOriginAndTier(spellFoundEN, showOrigin, modCard);

        if (tierSpell != undefined) {
            let splitspell = tierSpell.split(",");
            if (Number(splitspell[0])) {
                modName.innerHTML +=
                    '<span class="spell_tier" style="color:white;font-size:15px">  Tier ' +
                    romanize(splitspell[0]) +
                    "</span>";
            }
            if ("DLC" in spellFound && showOrigin) {
                let newDivForMount = AddDLCTag(spellFound.DLC);
                modName.append(newDivForMount);
            }
        } else {
            modName.innerHTML += '<span class="spell_tier" style="color:white;font-size:15px"> Tier - </span>';
        }
        return modCard;
    }
}

function GetCultureUnitsOf(cultureName, subCultureName) {
    const SCOUT_SLUG = "000003fe00000060"; // scout

    // Build a lookup map once for O(1) access
    const unitMap = new Map(jsonUnits.map((u) => [u.id, u]));

    // Collect unique IDs for the culture
    const idSet = new Set();
    for (const unit of jsonUnits) {
        if (unit.culture_name === cultureName && unit.id != "") {
            if (subCultureName != undefined) {
                if ("sub_culture_name" in unit && unit.sub_culture_name == subCultureName) {
                    idSet.add(unit.id);
                }
            } else {
                idSet.add(unit.id);
            }
        }
    }

    // Convert to array of unit objects
    const units = Array.from(idSet).map((id) => unitMap.get(id));

    // Sort: special slug units first, then by tier
    units.sort((a, b) => {
        const aSpecial = a.secondary_passives?.some((p) => p.slug === SCOUT_SLUG) ? 1 : 0;
        const bSpecial = b.secondary_passives?.some((p) => p.slug === SCOUT_SLUG) ? 1 : 0;

        if (aSpecial !== bSpecial) {
            return bSpecial - aSpecial; // put "special" units first
        }
        return a.tier - b.tier;
    });

    // Return only IDs
    return units.map((u) => u.id);
}

// what the game says of a tome that the dump leaves out (TomeExtras.json, from aow4_diff_tools/tomes.py): its casting
// points, its kind (Culture, Pact, General: none for a tome of affinities), its culture and sub-culture, its skills' icons
function TomeExtra(tome) {
    return jsonTomeExtras.tomes[tome.id] || {};
}

// a culture's key in the Culture page's address and its emblem's file (Icons/Text/feudal.png): its name, in lower case
function CultureKey(name) {
    return name.toLowerCase();
}

// a Dwelling's pact, which has no affinity either: Crystal Pact, Eldritch Pact, and the Pirate Dwelling's Pirate Bond (the
// game's TomeOfWonders.Tomes.Special tag, which General Research has with TomeOfWonders.Tomes.General)
function IsDwellingPact(tome) {
    return TomeExtra(tome).kind === "Pact";
}

// the Ascensions a tome is one of the tomes of (TomeExtras.json): one of them researched, the game offers heroes the skill
function TomeAscensions(tome) {
    return Object.keys(jsonTomeExtras.ascensions).filter((id) => jsonTomeExtras.ascensions[id].includes(tome.id));
}

// the spells an Ascension gives, and the Ascension that gives a spell: SpellBook.json's sources (aow4_diff_tools/spells.py),
// a "Hero Skill" by the skill's name (Ascension: Shadowshaper's Summon Willthief)
function AscensionSpells(id) {
    const name = id in jsonTomeExtras.ascensions && jsonHeroSkills.find((s) => s.id === id)?.name;
    if (!name) return [];
    return [...new Set(jsonSpellBook.spells.filter((e) => e.sources.some((s) => s.kind === "Hero Skill" && s.name === name)).map((e) => e.id))];
}
function AscensionOfSpell(spellId) {
    const names = (jsonSpellBook.spells.find((e) => e.id === spellId)?.sources || []).filter((s) => s.kind === "Hero Skill").map((s) => s.name);
    return names.length ? jsonHeroSkills.find((s) => names.includes(s.name) && s.id in jsonTomeExtras.ascensions) : undefined;
}

// a hero skill on a tome card's Initial Bonus list: its name, and its ability's card on hover, else its passive's
function AddTomeHeroSkill(list, id, icon, label) {
    const name = GetHeroSkillName(id);
    const skill = GetHeroSkillDescription(id);
    if (!name || !skill) return;
    const div = document.createElement("DIV");
    div.className = "initialBonusText";
    div.innerHTML = icon + name;
    const tip = skill[0] != "" ? GetAbilityInfo(skill[0]) : CreatePassiveSlotToolTip(skill[1].icon, skill[1].name, skill[1].description);
    const title = document.createElement("SPAN");
    title.setAttribute("style", "color:#deb887 ");
    title.innerHTML = skill[1].name.toUpperCase() + "<br>" + label + "<br><br>";
    tip.prepend(title);
    addTooltipListeners(div, tip);
    list.appendChild(div);
}

function GetAllTomesWithAffinity(affinity, dualOnly) {
    let arrayResultPlain = [];
    let arrayResultDual = [];
    for (const tome of jsonTomes) {
        if ("affinities" in tome) {
            if (dualOnly != undefined) {
                if (tome.affinities.indexOf("1") != -1) {
                    arrayResultDual.push(tome);
                }
            } else {
                if (tome.affinities.indexOf(affinity) != -1) {
                    if (tome.affinities.indexOf("2") != -1) {
                        arrayResultPlain.push(tome);
                    } else {
                        arrayResultDual.push(tome);
                    }
                }
            }
        } else if (affinity == "dwelling" && IsDwellingPact(tome)) {
            // no affinities: the Dwellings' pacts (the culture tomes and General Research have their own page)
            arrayResultPlain.push(tome);
        }
    }
    if (affinity != "dwelling") {
        arrayResultPlain.sort((a, b) => a.tier - b.tier);
        arrayResultDual.sort((a, b) => a.tier - b.tier);
    } else {
        arrayResultPlain.sort((a, b) => a.name.localeCompare(b.name));
    }

    const merged = arrayResultPlain
        .concat(arrayResultDual) // put them together
        .map((a) => a.id); // take only the `id` field

    return merged;
}

// by tier, and within a tier by release: the base game, then the DLCs in dlcMap's order (their release order)
function compareUnitsByTierAndRelease(a, b) {
    const dlcOrder = Object.keys(dlcMap);
    const released = (unit) => dlcOrder.indexOf(String(unit.DLC ?? "").trim()); // -1 for the base game
    return a.tier - b.tier || released(a) - released(b);
}

// the units the test takes, by tier and release, each id once (the dump writes a culture unit once per sub-culture),
// leaving out the units no one meets (depCheckResID)
function FindUnitsWhere(test) {
    const ids = jsonUnits
        .filter((u) => u.id && test(u) && !depCheckResID(u.resid))
        .sort(compareUnitsByTierAndRelease)
        .map((u) => u.id);
    return [...new Set(ids)];
}

// the Tome Form page: the tome units that take the faction's form (CheckIfFormUnit) and are no culture's, the Evoker,
// both zombies, the skeletons...: a unit a tome gives (TomeUnits.json: the thorned skeletons, which the game tags as no
// tome's) or one the game tags a tome unit (UnitExtras.json's tome_unit: the Wavemaster of the Pirate Dwelling); not the
// Trade Route, the supply routes' caravan, nor an unused Siege Trebuchet
function FindFormUnits() {
    const fromTomes = new Set(Object.values(jsonTomeUnits.tomes).flat());
    return FindUnitsWhere(
        (u) => !("culture_name" in u) && CheckIfFormUnit(u) && (fromTomes.has(u.id) || (jsonUnitExtras[u.resid] || {}).tome_unit)
    );
}

// the units of any of the game's groups: the Demi-Giant page's Giant and DemiGiant (its tag filter "All Giants and
// Demigiants Units")
function FindUnitsInGroups(groups) {
    return FindUnitsWhere((u) => UnitGroups(u).some((g) => groups.includes(g)));
}

function FindUnitsWithSecondaryPassive(trait) {
    // lookup slug
    const ability = jsonUnitAbilities.find((entry) => entry.name.replaceAll(" ", "_").toLowerCase() === trait);
    // need to find a way to check tiers as well
    let unitsList = [];

    for (let i = 0; i < jsonUnits.length; i++) {
        for (let j = 0; j < jsonUnits[i].secondary_passives.length; j++) {
            if (jsonUnits[i].secondary_passives[j].slug === ability.slug && !depCheckResID(jsonUnits[i].resid)) {

                unitsList.push(jsonUnits[i]);
            }
        }
    }

    // Sort the units list by tier
    unitsList.sort(compareUnitsByTierAndRelease);

    // Define the maximum length of each subarray
    const maxLength = 10;

    // Split the array into smaller arrays by tier
    let splitArrays = [];
    let currentArray = [];

    let skip = false;
    if (unitsList.length > maxLength) {
        unitsList.forEach((item, index) => {
            currentArray.push(item);

            // Check if it's the last item or the tier changes
            if (index === unitsList.length - 1 || unitsList[index + 1].tier !== item.tier) {
                // Check if there's a gap of more than 1 in the tier
                if (index < unitsList.length - 1 && unitsList[index + 1].tier - item.tier > 1) {
                    // Insert "empty" entry
                    const gap = unitsList[index + 1].tier - item.tier;
                    for (let i = 1; i < gap; i++) {
                        splitArrays.push(currentArray);
                        currentArray = [];
                    }
                }

                splitArrays.push(currentArray);
                currentArray = [];
            }
        });
    } else {
        splitArrays.push(unitsList);
    }

    let sortedUnitListArray = [];

    for (let z = 0; z < splitArrays.length; z++) {
        let unitsSorted = [];

        for (let x = 0; x < splitArrays[z].length; x++) {
            if (HasSubculture(splitArrays[z][x])) {
                let newEntry = splitArrays[z][x].id + "," + splitArrays[z][x].sub_culture_name;

                if (!isInArray(unitsSorted, newEntry)) {
                    unitsSorted.push(newEntry);
                }
            } else {
                if (!isInArray(unitsSorted, splitArrays[z][x].id)) {
                    unitsSorted.push(splitArrays[z][x].id);
                }
            }
        }
        sortedUnitListArray.push(unitsSorted);
    }

    return sortedUnitListArray;
}

function showTraitSetup(currentTrait, divOrigin, loc) {
    const originalTrait = currentTrait;
    if (loc == "loc") {
        const traitLoc = findBy(jsonFactionCreation2Localized, "icon", currentTrait.icon);
        currentTrait = traitLoc;
    }

    let modName = divOrigin.querySelector("#modname");
    modName.innerHTML = currentTrait.name.toUpperCase();

    let descriptionDiv = divOrigin.querySelector("#moddescription");

    descriptionDiv.innerHTML = "";

    let div = document.createElement("DIV");

    // build up description:

    // under the name with no rule between them, as the site's cards have it (a bronze <hr> until 2026-12-18)
    if ("lore_description" in currentTrait) {
        descriptionDiv.innerHTML += '<span class="loreText">' + currentTrait.lore_description + "</span>";
    }

    if ("effect_descriptions" in currentTrait) {
        descriptionDiv.innerHTML += '<br><br><span class="mod_name">EFFECTS: </span><bulletlist>';

        for (let k = 0; k < currentTrait.effect_descriptions.length; k++) {
            descriptionDiv.innerHTML += "<bullet>" + currentTrait.effect_descriptions[k].name + "</bullet>";
        }
        descriptionDiv.innerHTML += "</bulletlist>";
    }

    if (originalTrait.type == "destiny") {
        const trigger = findBy(jsonDestinyTriggers, "id", originalTrait.id);
        if (trigger != undefined) {
            const questTitle = findBy(jsonAllFromPOLocalized, "id", trigger.quest).title;

            descriptionDiv.innerHTML += "<br><span class='mod_name'>TRIGGERS: </span><br>";
            descriptionDiv.innerHTML += "<quest></quest> " + "<span class='loreText'> Quest: " + questTitle + "</span>";
            descriptionDiv.innerHTML += "<br><span class='loreText'><bulletlist>Need all of the following: </span><br>";
            for (const entry of trigger.trigger) {
                descriptionDiv.innerHTML += "<bullet>" + entry.entry + "</bullet>";
            }
        }
    }

    if ("description" in currentTrait || "extraLookup" in currentTrait) {
        if ("extraLookup" in currentTrait) {
            const valueLookup = findBy(jsonAllFromPOLocalized, "id", currentTrait.extraLookup);
            if ("hyperlink" in valueLookup) {
                modName.innerHTML = RemoveHyperLinks(valueLookup.hyperlink).toUpperCase();
            } else if ("name" in valueLookup) {
                modName.innerHTML = RemoveHyperLinks(valueLookup.name).toUpperCase();
            }
            const valueLookup2 = "extraLookup2" in currentTrait ? findBy(jsonAllFromPOLocalized, "id", currentTrait.extraLookup2) : undefined;
            if (valueLookup2) {
                if ("hyperlink" in valueLookup2) {
                    modName.innerHTML = RemoveHyperLinks(valueLookup2.hyperlink).toUpperCase();
                } else if ("name" in valueLookup2) {
                    modName.innerHTML = RemoveHyperLinks(valueLookup2.name).toUpperCase();
                }
            }
            // a culture's and a sub-culture's texts as the Faction Traits page's culture card has them (empire.js; the
            // maintainer, 2026-12-18): a culture's bio, then its lore as a paragraph of its own, then its bullets (here the
            // lore came first and the bio ran on after it: "…arcane prowess.They have integrated…"; the game shows no bio);
            // a sub-culture's full text, the faction creation's shorter one only where there is no other (Mercantile's)
            if (typeof EmCreatorText === "function" && originalTrait.type === "Culture") {
                descriptionDiv.innerHTML += EmCreatorText(originalTrait);
            } else if (originalTrait.type === "SubCulture") {
                descriptionDiv.innerHTML += valueLookup.description || valueLookup.fpg_description || "";
            } else {
                if ("description_short" in valueLookup) {
                    descriptionDiv.innerHTML += "<br>" + valueLookup.description_short;
                }
                if ("lore" in valueLookup) {
                    descriptionDiv.innerHTML += valueLookup.lore;
                }
                if ("bio" in valueLookup) {
                    descriptionDiv.innerHTML += valueLookup.bio;
                }
                if ("fpg_description" in valueLookup) {
                    descriptionDiv.innerHTML += valueLookup.fpg_description;
                } else if ("description" in valueLookup) {
                    descriptionDiv.innerHTML += valueLookup.description;
                }
                if (valueLookup2) {
                    if ("lore" in valueLookup2) {
                        descriptionDiv.innerHTML += valueLookup2.lore;
                    }
                    if ("fpg_description" in valueLookup2) {
                        descriptionDiv.innerHTML += valueLookup2.fpg_description;
                    } else if ("description" in valueLookup2) {
                        descriptionDiv.innerHTML += valueLookup2.description;
                    }
                }
            }
        } else {
            descriptionDiv.innerHTML += currentTrait.description;
        }
    }

    if ("DLC" in currentTrait) {
        let newDivForMount = AddDLCTag(currentTrait.DLC);
        modName.append(newDivForMount);
    }

    if ("starting_bonuses" in currentTrait) {
        descriptionDiv.innerHTML += '<br><br><span class="mod_name">STARTING BONUS: </span><bulletlist>';

        for (let k = 0; k < currentTrait.starting_bonuses.length; k++) {
            if ("structure_upgrade_slug" in currentTrait.starting_bonuses[k]) {
                descriptionDiv.innerHTML +=
                    "<bullet>" + currentTrait.starting_bonuses[k].structure_upgrade_slug + "</bullet>";
            }
            if ("empire_progression_slug" in currentTrait.starting_bonuses[k]) {
                descriptionDiv.innerHTML +=
                    "<bullet>" + currentTrait.starting_bonuses[k].empire_progression_slug + "</bullet>";
            }
            if ("description" in currentTrait.starting_bonuses[k]) {
                descriptionDiv.innerHTML += "<bullet>" + currentTrait.starting_bonuses[k].description + "</bullet>";
            }
        }
        descriptionDiv.innerHTML += "</bulletlist>";
    }

    if ("incompatible_society_traits" in currentTrait) {
        descriptionDiv.innerHTML += '<br><br><span class="mod_name">INCOMPATIBLE WITH: </span><bulletlist>';

        for (let k = 0; k < currentTrait.incompatible_society_traits.length; k++) {
            descriptionDiv.innerHTML += "<bullet>" + currentTrait.incompatible_society_traits[k].name + "</bullet>";
        }
        descriptionDiv.innerHTML += "</bulletlist>";
    }


    const rallyUnits = TraitRallyUnits(currentTrait);
    if (rallyUnits.length) descriptionDiv.append(UnitUnlocksMenu(rallyUnits, "Rally Units"));

    let tier = divOrigin.querySelector("#modtier");
    tier.innerHTML = "";
    if ("affinity" in currentTrait) {
        let splitAff = currentTrait.affinity.split(",");
        let j = "";
        for (j in splitAff) {
            tier.innerHTML += splitAff[j];
        }
    }

    let cost = divOrigin.querySelector("#modcost");
    cost.innerHTML = "";
    if (currentTrait.type == "form") {
        cost.innerHTML = "Form- " + currentTrait.point_cost + " Points";
    } else if (currentTrait.type == "society") {
        cost.innerHTML = "Society";
    }

    let imagelink = divOrigin.querySelector("#modicon");
    let iconLink = currentTrait.icon;
    if ("extraLookup" in currentTrait || iconLink == undefined) {
        // fallback
        iconLink = currentTrait.id;
        imagelink.setAttribute("src", "/evolved/Icons/FactionCreation/" + iconLink + ".png");
    } else {
        if (iconLink.startsWith("_")) {
            iconLink = iconLink.split("_").slice(1).join("_");
        }
        imagelink.setAttribute("src", "/evolved/Icons/TraitIcons/" + iconLink + ".png");
    }
    descriptionDiv.innerHTML = AddTagIconsForStatusEffects(descriptionDiv.innerHTML);
    // the units a society trait lets cities draft (Data/GEN/StructurePredictions.json, from aow4_diff_tools/citytree.py),
    // added after the text is set, which would drop the button's handler
    const traitUnits = jsonStructurePredictions?.traits?.[originalTrait.id];
    if (traitUnits) descriptionDiv.append(UnitUnlocksMenu(traitUnits));

    imagelink.setAttribute("style", "background-image:none");
    imagelink.setAttribute("onerror", "this.setAttribute('src','" + errorImage + "')");
}

function showTrait(a, divOrigin) {
    let modName,
        description,
        cost,
        type,
        tier = "";
    let found = false;

    for (let i = 0; i < jsonFactionCreation2.length; i++) {
        if (jsonFactionCreation2[i].id === a) {
            let currentTrait = jsonFactionCreation2[i];

            showTraitSetup(currentTrait, divOrigin, "loc");
        }
    }
    for (let i = 0; i < jsonFactionCreation.length; i++) {
        if (jsonFactionCreation[i].id === a) {
            let currentTrait = jsonFactionCreation[i];
            showTraitSetup(currentTrait, divOrigin);
        }
    }
}

// a free city's name (Data/GEN/FreeCities.json, aow4_diff_tools' freecities.py), with its affinity for the sets the
// game names alike: the dwellings' personalities. The Free Cities page builds the cards (worldmap.js' WmFreeCity)
function FreeCityName(set) {
    return PoText(set.name) + (set.affinity ? " (" + set.affinity + ")" : "");
}

// an ambition's reward trait's text: the game's, with what it gives where the dump has only its general "Unit has:"
// (HeroSkillSources.json's ambition_rewards, aow4_diff_tools' heroskills.py: Demolitionist's Summon Devastator Sphere,
// Intimidating's Intimidating Aura and Vicious Killer; the maintainer, 2026-12-18: "Demolitionist has no text")
function AmbitionRewardText(reward) {
    return jsonHeroSkillSources?.ambition_rewards?.[reward.name] ?? reward.screen_description;
}

function showHeroTrait(a, divOrigin) {
    let modName,
        description,
        cost,
        type,
        tier = "";
    let found = false;
    let i = "";

    let thisAmbition = jsonHeroAmbitions.find((entry) => entry.id === a);
    let thisAmbitionLoc = jsonHeroAmbitionsLocalized.find((entry) => entry.icon === thisAmbition.icon);

    modName = divOrigin.querySelector("#modname");
    modName.innerHTML = thisAmbitionLoc.name.toUpperCase();

    let descriptionDiv = divOrigin.querySelector("#moddescription");

    // under the name with no rule between them, as the site's cards have it (a bronze <hr> until 2026-12-18)
    descriptionDiv.innerHTML = "";
    if (thisAmbition.available_to_rulers == false) {
        descriptionDiv.innerHTML = "<helpText>Only Available to Heroes</helpText><br><br>" + thisAmbitionLoc.screen_description;
    } else {
        descriptionDiv.innerHTML = thisAmbitionLoc.screen_description;
    }

    tier = divOrigin.querySelector("#modtier");
    tier.innerHTML = "";

    let imagelink = divOrigin.querySelector("#modicon");
    imagelink.setAttribute("src", "/evolved/Icons/AmbitionIcons/" + thisAmbition.icon + ".png");
    imagelink.setAttribute("style", "background-image:none");

    let unitTypesDiv = divOrigin.querySelector("#affectUnitTypes");

    unitTypesDiv.setAttribute("style", "position: relative;display: block");
    // get ambitions
    for (let j = 0; j < thisAmbition.ambitions.length; j++) {
        // major ambition:
        if (thisAmbition.ambitions[j].type == "major") {
            let dis = document.createElement("div");

            let rewardProperty = "";

            for (let f = 0; f < thisAmbition.ambitions[j].reward_properties.length; f++) {
                rewardProperty =
                    '<span style="color:#deb887" >' +
                    thisAmbitionLoc.ambitions[j].reward_properties[f].name.toUpperCase() +
                    "</span><hr><span>" +
                    // with its links made, as the game's ("Summon Devastator Sphere" opens the ability)
                    AddTagIconsForStatusEffects(AmbitionRewardText(thisAmbitionLoc.ambitions[j].reward_properties[f])) +
                    "</span>";
            }

            dis.innerHTML +=
                "<bulletlist><yellowText>Major Ambition</yellowText><bullet>" +
                thisAmbitionLoc.ambitions[j].screen_description +
                "</bullet><bullet>Reward: " +
                thisAmbitionLoc.ambitions[j].reward_renown +
                "<renown></renown> Renown</bullet><br>" +
                "<greenText>Skill reward</greenText><br>" +
                rewardProperty +
                "</bullet></bulletlist><br><br>";
            unitTypesDiv.appendChild(dis);
        }

        // Minor Ambition
        if (thisAmbition.ambitions[j].type == "minor") {
            let dis = document.createElement("div");

            dis.innerHTML +=
                "<bulletlist><yellowText>Minor Ambition</yellowText><bullet>" +
                thisAmbitionLoc.ambitions[j].screen_description +
                "<br></bullet><bullet>Reward: " +
                thisAmbitionLoc.ambitions[j].reward_renown +
                "<renown></renown> Renown(repeatable)</bullet></bulletlist>";
            unitTypesDiv.appendChild(dis);
        }
    }

    found = true;
}

function AddDLCTag(dlcname) {
    let newDivForMount = document.createElement("DIV");
    dlcname = dlcname.replaceAll(" ", "");
    newDivForMount.className = "mountToolTip";

    imag = document.createElement("IMG");
    imag.setAttribute("height", "25px");

    spa = document.createElement("SPAN"); // Trim spaces just in case
    const dlcKey = (dlcname || "").trim();
    const dlcInfo = dlcMap[dlcKey];

    if (dlcInfo) {
        imag.setAttribute("src", dlcInfo.src);
        spa.innerHTML = dlcInfo.text;
    }
    newDivForMount.appendChild(imag);

    addTooltipListeners(newDivForMount, spa);
    newDivForMount.setAttribute(
        "style",
        "text-transform: none;width: 1px;left: -32px;position: relative;margin-left: 30px;height: 20px;float: left;"
    );
    return newDivForMount;
}

function backtraceTomeOriginAndTier(spell, showorigin, modCard) {
    let tomespells = findParentByNested(jsonTomes, "skills", "name", spell.name);
    if (tomespells != undefined) {
        if (showorigin) {
            const tomeOriginAff = modCard.querySelector("#originTomeAffinities");
            const tomeOriginName = modCard.querySelector("#originTomeName");
            const originTomeTier = modCard.querySelector("#originTomeTier");
            if ("affinities" in tomespells) {
                tomeOriginAff.innerHTML = showAffinitySymbols(tomespells);
            }
            originTomeTier.innerHTML += romanize(tomespells.tier);
            tomeOriginName.innerHTML += tomespells.name;

            const tomeOriginIcon = modCard.querySelector("#originTomeIcon");
            tomeOriginIcon.setAttribute("src", "/evolved/Icons/TomeIcons/" + tomespells.icon + ".png");
            const wrap = tomeOriginName.innerHTML;
            tomeOriginName.innerHTML =
                '<a href="/evolved/HTML/Spells.html?tome=' + tomespells.id + '" target="_blank">' + wrap + "</a>";

            return tomespells.tier + "," + tomespells.id;
        } else {
            return tomespells.tier + "," + tomespells.id;
        }
    }

    let artifactSpells = findParentByNested(jsonRelics, "spell", "id", spell.id);
    if (artifactSpells != undefined) {
        if (showorigin) {
            const tomeOriginAff = modCard.querySelector("#originTomeAffinities");
            const tomeOriginName = modCard.querySelector("#originTomeName");
            const originTomeTier = modCard.querySelector("#originTomeTier");
            tomeOriginAff.innerHTML = "Artifact";

            tomeOriginName.innerHTML += artifactSpells.name;

            const tomeOriginIcon = modCard.querySelector("#originTomeIcon");
            tomeOriginIcon.setAttribute("src", "/evolved/Icons/RelicIcons/" + artifactSpells.icon + ".png");
            const wrap = tomeOriginName.innerHTML;
            tomeOriginName.innerHTML = '<a href="/evolved/HTML/Artifacts.html?type=' + ArtifactTab(artifactSpells) + "&#ar-" + artifactSpells.id + '">' + wrap + "</a>";

            return " ," + artifactSpells.id;
        } else {
            return " ," + artifactSpells.id;
        }
    }
    let ascendedSpells = AscensionOfSpell(spell.id);
    if (ascendedSpells != undefined) {
        if (showorigin) {
            const tomeOriginAff = modCard.querySelector("#originTomeAffinities");
            const tomeOriginName = modCard.querySelector("#originTomeName");
            const originTomeTier = modCard.querySelector("#originTomeTier");

            let ascendedSpellsName = findBy(jsonHeroSkills, "id", ascendedSpells.id);
            tomeOriginName.innerHTML += ascendedSpellsName.name;

            const tomeOriginIcon = modCard.querySelector("#originTomeIcon");
            tomeOriginIcon.setAttribute("src", "/evolved/Icons/UnitIcons/" + ascendedSpellsName.icon + ".png");
            const wrap = tomeOriginName.innerHTML;
            tomeOriginName.innerHTML = '<a href="/evolved/HTML/HeroSkills.html#' + AnchorId("hs", ascendedSpellsName.name) + '">' + wrap + "</a>";

            return ascendedSpells.id;
        } else {
            return ascendedSpells.id;
        }
    }
    let ExtraSpellsLookup = findParentByNested(jsonExtraSpellsLookup, "spell", "id", spell.id);
    if (ExtraSpellsLookup != undefined) {
        if (showorigin) {
            const tomeOriginAff = modCard.querySelector("#originTomeAffinities");
            const tomeOriginName = modCard.querySelector("#originTomeName");
            const originTomeTier = modCard.querySelector("#originTomeTier");

            tomeOriginName.innerHTML += ExtraSpellsLookup.name;

            const tomeOriginIcon = modCard.querySelector("#originTomeIcon");
            tomeOriginIcon.setAttribute("src", "/evolved/Icons/" + ExtraSpellsLookup.icon + ".png");
            // tomeOriginName.innerHTML =
            //     '<a href="/evolved/HTML/Landmarks.html">' + wrap + "</a>";

            return ExtraSpellsLookup.id;
        } else {
            return ExtraSpellsLookup.id;
        }
    }
}

function backtraceStructureToTomeNameAndTier(structure) {
    let tome =
        findParentByNested(jsonTomesLocalized, "initial_upgrades", "upgrade_slug", structure) ||
        findParentByNested(jsonTomesLocalized, "skills", "upgrade_slug", structure);
    if (tome != undefined) {
        let array = [];
        if ("affinities" in tome) {
            array.push(
                ClearAffinityExtraTags(duplicateTags(tome.affinities)).replaceAll(",", "") + "<br> " + tome.name
            );
        } else {
            array.push(tome.name);
        }
        array.push(tome.tier);
        array.push(tome.id);

        return array;
    } else {
        return "";
    }
}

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

        abilityTagCache.set(abilityName, { replacement, linkedOnly: ability.linkedOnly });
    }

    // the names linked wherever they stand, in one pass and the longest first: "Mana Drained" is one link, with no
    // "Drained" link inside it
    const names = [...abilityTagCache.keys()]
        .filter((name) => !abilityTagCache.get(name).linkedOnly) // "Renew", "Possession": only where a text links them
        .sort((a, b) => b.length - a.length)
        .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    abilityNamesRegex = new RegExp(`\\b(?:${names.join("|")})\\b`, "g");
}

function extractHyperlinks(text) {
    const links = [];
    let index = 0;

    // '<hyperlink data-slug="…">': a link to an ability its name doesn't tell apart; data-global="…": the concept the
    // game links to (RestoreDumpLinks)
    text = text.replace(/<hyperlink((?: data-(?:slug|global)="[^"]*")*)>(.*?)<\/hyperlink>/g, (_, attrs, inner) => {
        const token = `__HYPERLINK_${index}__`;
        const slug = attrs.match(/data-slug="([^"]*)"/)?.[1];
        const global = attrs.match(/data-global="([^"]*)"/)?.[1];
        links.push({ token, inner, slug, global });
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

        // a link to an ability ("[hyperlink,GLOBAL.PROPERTIES.INFERNAL_BLAZE]Infernal Blaze[/hyperlink]") opens the
        // ability's tooltip; alltexts.py writes no concept tooltip for one the site has. Written as the dump's links
        // are, so the ability names in plain text are not looked for in it again
        if (!concept && (abilityTagCache?.has(displayText.trim()) || AbilityLinkInOtherWords(displayText.trim()))) {
            const slug = abilityLinkSlugs.get(globalName);
            return `<hyperlink${slug ? ` data-slug="${slug}"` : ""}>${displayText.trim()}</hyperlink>`;
        }
        // a unit's link opens the unit, whether or not the game's libraries give it a line of its own
        if (globalName.startsWith("GLOBAL.UNITS.") && UnitByLinkWords(displayText)) return UnitLink(displayText.trim(), UnitByLinkWords(displayText));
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
 console.log("name here " + name + " " + globalKey);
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
        (unit.upkeep ? `<span>Upkeep: ${unit.upkeep}</span>` : "") +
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

    // a concept link's words stay its own: "Enters Defense Mode" links the concept, not the ability inside it too
    const conceptLinks = [];
    text = text.replace(
        /<span style="color:white;text-decoration:underline">[^]*?<\/span><span class="conceptTooltipHandler"[^>]*><\/span>/g,
        (link) => `__CONCEPTLINK_${conceptLinks.push(link) - 1}__`
    );
    if (!onlyGameLinks) text = text.replace(abilityNamesRegex, (name) => abilityTagCache.get(name).replacement);
    text = text.replace(/__CONCEPTLINK_(\d+)__/g, (_, i) => conceptLinks[i]);

    /* for (const link of extracted.links) {
        let restored = `<hyperlink>${link.inner}</hyperlink>`;
        if (abilityTagCache.has(link.inner)) {
            restored = abilityTagCache.get(link.inner).replacement; // updated to get just the replacement
        }
        text = text.replace(link.token, restored);
    }*/

    for (const link of extracted.links) {
        let restored;

        if (link.global && jsonConceptTooltipsLocalized?.[link.global]) {
            // the concept the game links to, as a link of all.json opens it: "Overcharge" is Overcharged Spell there,
            // not the Overcharge ability
            restored =
                `<span style="color:white;text-decoration:underline">${link.inner.trim()}</span>` +
                `<span class="conceptTooltipHandler" data-global="${link.global}" style="display:none"></span>`;
        } else if (abilityTagCache.has(link.inner)) {
            // Existing: unit ability → status effect tooltip; by its slug where its name is another's too
            restored = abilityTagCache.get(link.inner).replacement;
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
                // restored = `<span style="color:grey;">${link.inner}</span>`;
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
    span.className = "statusEffectHandler";
    // span.innerHTML = maybeHighlight(effectData.description);

    let effect = effectData.name;

    // let tag = jsonUnitAbilitiesLocalized[i].description;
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
    addTooltipListeners(span, name.description, handlerType);
    return span.outerHTML;
}

/*function HandleExtraTooltips(specificDiv) {
    // Add event listeners after elements exist in the DOM
    if (specificDiv != undefined) {
        specificDiv.querySelectorAll(".statusEffectHandler").forEach((el) => {
            let spantest = document.createElement("span");
            spantest.innerHTML = lookupStatusEffect(el.innerText);
            addTooltipListeners(el, spantest, "something");
        });
    } else {
        document.querySelectorAll(".statusEffectHandler").forEach((el) => {
            let spantest = document.createElement("span");
            spantest.innerHTML = lookupStatusEffect(el.innerText);
            addTooltipListeners(el, spantest, "something");
        });
    }
}*/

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
                () =>
                    `<p style="color:#d7c297"><span style="font-size:16px">${iconHtml}${concept.name.toUpperCase()}</span></p>` +
                    // a list already ends its line, so the game's blank line after one needs a single <br>
                    AddTagIconsForStatusEffects(concept.description.replaceAll("</bulletlist><br><br>", "</bulletlist><br>")),
                "concept"
            );
        }
    });

    //// ← new: concept tooltips
    //root.querySelectorAll(".conceptTooltipHandler").forEach((el) => {
    //    const key = el.getAttribute("data-concept");
    //    const concept = jsonConceptTooltips[key];
    //    if (!concept) return;
    //
    //    const iconHtml = concept.icon
    //        ? `<${concept.icon}></${concept.icon}> ` : "";
    //    const tooltipEl = document.createElement("span");
    //    tooltipEl.innerHTML =
    //        `<p style="color:#d7c297"><span style="font-size:20px">${iconHtml}${key.toUpperCase()}</span></p>`
    //        + concept.description;
    //
    //    // Attach listener to the visible sibling span (the one with underline), not the hidden handler
    //    const visibleSibling = el.previousElementSibling;
    //    if (visibleSibling) {
    //        addTooltipListeners(visibleSibling, tooltipEl, "concept");
    //    }
    //});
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
        if (MountedSpecialList.includes(id) || CheckIfOptionalCavalry(id)) {
            name += " <mountSpecial></mountSpecial>";
        }

        /* if('DLC' in unit){
              name += " <" + unit.DLC + "></" + unit.DLC + ">";
        }*/

        // Add subculture tags if available
        if ("sub_culture_name" in unit) {
            let subculture = unit.sub_culture_name.toLowerCase().replaceAll(" ", "_");
            name += `<${subculture}></${subculture}>`;
        }

        // Return the formatted name and tier
        return `
            <p style="width: 160px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-transform: none;">
                ${getUnitTypeTag(unit.secondary_passives)} ${name}
            </p>
            <p style="text-align: right; color: white; top: -16px; position: relative;">
                ${romanize(unit.tier)}
            </p>`;
    }
}

function makeNameTag(content) {
    return `<p style="width:160px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-transform:none;">${content}</p>`;
}
function GetSpellTierAndName(spell) {
    const s = findBy(jsonSpells, "id", spell);
    if (!s) return "";
    return makeNameTag(findBy(jsonSpellsLocalized, "resid", s.resid)?.name ?? "");
}

function GetStructureTierAndName(spell) {
    for (let i = 0; i < jsonStructureUpgradesLocalized.length; i++) {
        let unit = jsonStructureUpgradesLocalized[i];

        // Check if the ID matches
        if (unit.id.indexOf(spell) == -1) {
            continue;
        }

        // let spellLoc = jsonStructureUpgradesLocalized.find((entry) => entry.resid === unit.resid);
        // Prepare the unit's name
        let name = unit.name;

        // Return the formatted name and tier
        return `
            <p style="width: 160px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-transform: none;">
                ${name}
            </p>`;
    }
}

function makeTooltipTitle(name) {
    return `<p style="color:#d7c297;"><span style="font-size:20px;">${name.toUpperCase()}</span></p>`;
}

function CheckIfFormUnit(unit) {
    if (MountedSpecialList.includes(unit.id) || extraFormUnitsList.includes(unit.id) || "culture_name" in unit) {
        if (unit.id !== "observer" && unit.id != "magelock_cannon") {
            return true;
        }
    } else {
        return false;
    }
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
        console.log("couldn't find tome " + id);
        return null;
    }
}

function ShowUnitFromLink() {
    let unitID = searchParams.get("unit");
    let unitName = findBy(jsonUnits, "id", unitID);
    let unitNameLoc = findBy(jsonUnitsLocalized, "resid", unitName.resid);

    document.title = "Age of Wonders 4 Evolved - " + unitNameLoc.name;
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
            action: (id) => location.replace("/evolved/HTML/" + (jsonSpellBook.sites.find((s) => s.id === id)?.link || "AncientWonders.html"))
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
        if (parent.indexOf("Tier") != -1) {
            // tiered
            if (parent.indexOf("Tier I ") != -1) {
                // do nothing;
                console.log("parent has tier1");
            } else {
                console.log("parent has no tier1");
                return;
            }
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
    //console.log(list);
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
                    // div.setAttribute("id", list[i] + subcultureCheck);
                    //ignore if architect cause its not true subcultures

                    showUnitFromString(list[i], list[i] + subcultureCheck2, subcultureCheck2);
                    btn.innerHTML = GetUnitTierAndName(list[i], subcultureCheck2);
                    btn.setAttribute("onclick", "openDiv(event,'" + list[i] + subcultureCheck2 + "',true)");
                } else {
                    //  div.setAttribute("id", list[i]);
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
    //console.log(DLCCheck);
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
        case "freeCity":
            showFreeCityUpgradeSetFromList(list, overwrite);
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
        evt.currentTarget.className += " w3-red";
    }
    if (cityName.indexOf(",") != -1) {
        console.log("is array");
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
            // console.log(cityName);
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

function CheckIfOptionalCavalry(name) {
    let optional = false;
    const unit = findBy(jsonUnits, "id", name);

    if (unit != undefined) {
        // optional cavalry slug = 000003eb0000073f
        const part = findBy(unit.secondary_passives, "slug", "000003eb0000073f");
        if (part != undefined) {
            optional = true;
        }
    }
    return optional;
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

    // console.log(abilityEn);
    //  console.log(abilityLoc);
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
        console.log("missing icon link for : " + abilityEn.name);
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
            /* let modName = abilityLoc.modifiers[l].name.split("^")[0];

            let modDesc = abilityLoc.modifiers[l].description;
            abilityMod += "<bullet>" + AddTagIconsForStatusEffects(modName) + "<br>";
            abilityMod += AddTagIconsForStatusEffects(modDesc) + "</bullet><br>";*/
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

    //  abilityNote = "";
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
                } /* else {
                    abilityNote += "<br>" + abilityLoc.notes[l].note;
                }*/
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

    //  abilityDam = jsonUnitAbilities[j].damage;
    abilityRange = abilityRange + "<range></range>";
    abilityAcc = abilityLoc.accuracy + "<accuracy></accuracy>";

    let tooltipName = document.createElement("SPAN");
    let btn = document.createElement("DIV");
    /// tooltipName.style.fontSize = "20px";
    tooltipName.innerHTML = "test";
    btn.className = "unit_abilityslot";
    // if (n === true) {
    //   btn.style.backgroundColor = "rgb(73, 0, 80)";
    //}
    let imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";
    //  let spa = document.createElement("SPAN");
    let tex = document.createElement("DIV");
    tex.className = "tooltip";
    tex.innerHTML = abilityName;
    tex.setAttribute("style", "color:white");
    // tex.setAttribute('onclick', '');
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

function IncreaseDamageValue(input, percentage) {
    // Extract the number value and tag
    // Split the input string into individual entries
    const entries = input.split(/\s+/);

    // Initialize an array to store the updated entries
    const updatedEntries = [];

    // Process each entry
    entries.forEach((entry) => {
        // Extract the number value and tag
        const match = entry.match(/(\d+)<(\w+)><\/\2>/);
        if (match && match.length === 3) {
            const originalValue = parseInt(match[1], 10);
            const tag = match[2];

            // Increase the value by 20%
            const increasedValue = originalValue * percentage;

            // Construct the updated entry
            const updatedEntry = `${increasedValue.toFixed(0)}<${tag}></${tag}>`;

            updatedEntries.push(updatedEntry);
        } else {
            // If the entry doesn't match the expected format, add it as is
            updatedEntries.push(entry);
        }
    });

    // Join the updated entries back together
    const newString = updatedEntries.join(" ");
    return newString;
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

function GetAbilityToolTip(ability, uniqueMedal) {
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
    descript.innerHTML = AddTagIconsForStatusEffects(ability.description);

    let modifierSpan = element.querySelector("#abilityMods");

    // cleanup later
    let abilityMod = "";

    if (Array.isArray(ability.modifiers)) {
        for (const modifier of ability.modifiers) {
            abilityName += "&#11049";
            // an enchantment's modifier (ApplyEnchantAttacks) with a purple bullet, as its diamond on the card
            abilityMod += (modifier.enchant ? '<bullet class="enchant_bullet">' : "<bullet>") + AddTagIconsForStatusEffects(modifier.name) + "<br>";
            abilityMod += AddTagIconsForStatusEffects(modifier.description) + "</bullet><br>";
        }
    }

    let championMedal = GetChampionMedalText(uniqueMedal, ability.name);
    if (championMedal != null) {
        abilityMod +=
            '<br><span style="color:yellow"><medal_champion></medal_champion> Champion Medal ' +
            championMedal +
            "</span><br>";
    }
    // modifiers
    if (abilityMod != "") {
        modifierSpan.innerHTML += '<span style="color:#addd9e;font-size: 14px">' + abilityMod + "</span>";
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
                    abilityNote += "<br>" + ability.notes[l].note;
                }
            }
        }
    }

    // with their links as the game's: "Line of Sight" and "Zone of Control" open their concepts (the dump writes
    // "<hyperlink>Line of Sight</hyperlink>", which showed as plain words); no other words linked (onlyGameLinks).
    // 14px (the maintainer, 2026-11-24: was 13)
    modifierSpan.innerHTML +=
        '<span style="color:#a4a4a6; font-size: 14px">' + AddTagIconsForStatusEffects(abilityNote, true) + "</span>";

    let reqs = element.querySelector("#abilityTags");
    reqs.innerHTML = "";

    // by their words: the dump writes "<hyperlink>Melee</hyperlink>", all.json "[hyperlink,GLOBAL.MeleeConcept]Melee[/hyperlink]"
    const words = (s) => (s || "").replace(/\[\/?hyperlink[^\]]*\]|<[^>]+>/g, "").trim();
    const Melee = words(findBy(jsonAllFromPOLocalized, "id", "CONCEPT@MELEE_ABILITY").hyperlink);

    const Magic = words(findBy(jsonAllFromPOLocalized, "id", "CONCEPT@MAGIC_ABILITY").hyperlink);
    const PhysicalRanged = words(findBy(jsonAllFromPOLocalized, "id", "CONCEPT@RANGED_ABILITY").hyperlink);

    if (Array.isArray(ability.requisites)) {
        for (const requisite of ability.requisites) {
            let newReq = document.createElement("DIV");
            const req = words(requisite.requisite);

            newReq.setAttribute("style", "background-color:#2e2e28");
            if (req == "Support") {
                newReq.setAttribute("style", "background-color:#263b38");
            }
            if (req == Melee) {
                newReq.innerHTML += "<defense></defense>";
                newReq.setAttribute("style", "background-color:#3b2826");
            }
            if (req == PhysicalRanged) {
                newReq.innerHTML += "<defense></defense>";
                newReq.setAttribute("style", "background-color:#383125");
            }
            if (req == Magic) {
                newReq.innerHTML += "<resistance></resistance>";
                newReq.setAttribute("style", "background-color:#262f42");
            }
            if (req == "Debuff") {
                newReq.setAttribute("style", "background-color:#3c2642");
            }
            if (req == "Summoning") {
                newReq.setAttribute("style", "background-color:#422631");
            }
            if (req == "Base") {
                newReq.setAttribute("style", "background-color:#5d5d5c");
            }
            newReq.className = "requisiteSlot";
            newReq.innerHTML += requisite.requisite;
            reqs.appendChild(newReq);
        }
    }

    // cooldowns and once per battle

    let cooldownDiv = element.querySelector("#abilityCooldowns");
    if (Cooldown != "") {
        cooldownDiv.innerHTML = Cooldown;
    }
    if (Once != "") {
        cooldownDiv.innerHTML = "<once></once> Once per battle";
    }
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
        console.log(" couldn't find ability " + a);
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

    //tex.appendChild(spa);

    btn.append(tex);
    addTooltipListeners(tex, spa);
}

function CreatePassiveSlotToolTip(abilityIcon, abilityName, abilityDescr) {
    let spa = document.createElement("SPAN");

    abilityDescr = abilityDescr.replaceAll("<bulletlist></bullet>", "<bulletlist>");
    abilityDescr = abilityDescr.replaceAll("</bullet></bulletlist>", "</bullet></bullet></bulletlist>");
    abilityDescr = abilityDescr.replaceAll("<br></br>", "<br>");

    spa.innerHTML =
        '<div class="abilityHighLighter"><img style="float:left; position:relative; top:-7px; height:30px; width:30px" src="/evolved/Icons/UnitIcons/' +
        abilityIcon +
        '.png"><p style="color: #d7c297;>' +
        '<span style="font-size=20px;">' +
        abilityName.toUpperCase() +
        "</p>" +
        "</div>" +
        "<hr>" +
        AddTagIconsForStatusEffects(abilityDescr);

    // abilityHighlighter.appendChild(spa);

    return spa;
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
        console.log(" couldnt find ability " + a);
        return;
    }

    abilityName = ability.name;
    let firstPart;
    if (abilityName.indexOf("Immu") != -1) {
        firstPart = abilityName.split(" ")[0];
    } else {
        let nameclean = abilityName.split(">")[1];
        firstPart = nameclean.split(" ")[0];
    }

    abilityIcon = ability.icon;
    abilityDescr = ability.description;
    abilityDam = ability.damage;
    let btn = document.createElement("DIV");
    btn.className = "resistance_icon";
    btn.setAttribute("id", abilityName);
    let imag = document.createElement("IMG");
    imag.className = "unit_ability_icon";

    let spa = document.createElement("SPAN");

    spa.innerHTML =
        "<p>" +
        '<span style="font-size=20px; text-transform:uppercase; color:#deb887 ;">' +
        abilityName +
        "</p>" +
        "Added to Resistance <resistance></resistance> to calculate damage sustained from " +
        firstPart +
        ".";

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

    const damageRedText = findBy(jsonAllFromPOLocalized, "id", "INTERFACE@TEXT");

    spa.innerHTML +=
        "<br><br>" +
        damageRedText.damage_reduction +
        ": <br> " +
        firstPart +
        ' <span style="color:white;">' +
        GetDamageReductionPercentage(defense, num) +
        '</span> ( From <span style="color:white;">' +
        defense +
        "</span> <defense> </defense>";
    if (num != undefined) {
        if (num > 0) {
            spa.innerHTML += "+";
        }
        spa.innerHTML += num;
    }
    spa.innerHTML +=
        "<br>" +
        firstPart +
        GetDamageReductionPercentage(resistance, num) +
        '</span> ( From <span style="color:white;">' +
        resistance +
        "</span> <resistance> </resistance>";
    if (num != undefined) {
        if (num > 0) {
            spa.innerHTML += "+";
        }
        spa.innerHTML += num;
    }

    imag.setAttribute("width", "25");
    imag.setAttribute("height", "25");

    if (a.indexOf("Frost") !== -1) {
        imag.setAttribute("src", "/evolved/Icons/Text/frost_resistance.png");
        spa.innerHTML += "<defensefrost></defensefrost>";
    }
    if (a.indexOf("Blight") !== -1) {
        imag.setAttribute("src", "/evolved/Icons/Text/blight_resistance.png");
        spa.innerHTML += "<defenseblight></defenseblight>";
    }
    if (a.indexOf("Physical") !== -1) {
        imag.setAttribute("src", "/evolved/Icons/Text/physical_resistance.png");
        spa.innerHTML += "<defensephysical></defensephysical>";
    }
    if (a.indexOf("Fire") !== -1) {
        imag.setAttribute("src", "/evolved/Icons/Text/fire_resistance.png");
        spa.innerHTML += "<defensefire></defensefire>";
    }
    if (a.indexOf("Spirit") !== -1) {
        imag.setAttribute("src", "/evolved/Icons/Text/spirit_resistance.png");
        spa.innerHTML += "<defensespirit></defensespirit>";
    }

    if (a.indexOf("Shock") !== -1) {
        imag.setAttribute("src", "/evolved/Icons/Text/lightning_resistance.png");
        spa.innerHTML += "<defenselightning></defenselightning>";
    }

    if (a.indexOf("weakness") !== -1) {
        split = a.split("weakness_");
        abilityDam = '<p class="resistanceNumber" style="color:red;">-' + split[1];
    } else if (a.indexOf("resistance") !== -1) {
        split = a.split("resistance_");
        abilityDam = '<p class="resistanceNumber" style="color:lawngreen;">' + split[1];
    } else {
        split = a.split("resistance_");
        abilityDam = '<p class="resistanceNumber">IMM';
    }

    spa.innerHTML += ")";

    holder.appendChild(btn);
    btn.innerHTML = abilityDam + (enchanted ? ENCHANT_MARK : "");

    btn.appendChild(imag);

    // btn.append(spa);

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

    // btn.append(spa);

    addTooltipListeners(btn, spa);
}

async function showUnitsFromList(list, overwritetext) {
    SetCollapsibleButtonsAndDivs(overwritetext, list, "unit");
    SetButtonsAndDivs(list, overwritetext + "-button", "unit");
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
        //  let content = this.nextElementSibling;
        if (content[j].style.display === "grid") {
            content[j].style.display = "none";
        } else {
            content[j].style.display = "grid";
        }
    }
}

function SetUpCombatEnc(event) {
    console.log("click");
    this.classList.toggle("active");

    // Get the next sibling element (which should be the content)
    let contentElement = this.nextElementSibling;

    // Toggle the display style of the content element
    if (contentElement.style.display === "grid") {
        contentElement.style.display = "none";
    } else {
        contentElement.style.display = "grid";
    }
    /*
    // Get all collapsible elements
    let collapsibles = document.getElementsByClassName("collapsible");

    // Iterate over each collapsible element
    for (const collapsible of collapsibles) {
        // Attach event listener to each collapsible
        collapsible.addEventListener("click", function () {
            // Toggle the "active" class on the current collapsible
          
        });
    }
    */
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

async function showTomeFromList(list, divID, overwritetext) {
    SetButtonsAndDivs(list, undefined, "tome");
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

async function spawnStructureCards(list, divID) {
    if (divID === undefined) {
        divID = "spell";
    }

    let listOfNewDivs = [];
    let doc = document.getElementById(divID);
    for (let i = 0; i < list.length; i++) {
        const iDiv = structure_card_template.content.cloneNode(true);
        const element = iDiv.firstElementChild;
        doc.appendChild(element);

        listOfNewDivs.push(element);
    }
    return listOfNewDivs;
}

async function showSpellFromList(list, divID) {
    let listOfNewDivs = await spawnSpellCards(list, divID);

    for (let i = 0; i < list.length; i++) {
        showSpell(list[i], true, listOfNewDivs[i]);
    }
}
async function showFreeCityUpgradeSetFromList(list, divID) {
    let cards = await spawnSpellCards(list, divID);

    for (let i = 0; i < list.length; i++) {
        showFreeCityUpgrade(list[i].id, cards[i]);
    }
}

async function showStructuresWithArgument(argument, divID, argumentType, includeProvince) {
    let list = [];
    list = findStructuresWithArgument(argument, argumentType, includeProvince);

    let newDivs = await spawnStructureCards(list, divID);

    for (let i = 0; i < list.length; i++) {
        showStructure(list[i], true, newDivs[i]);
    }
}

async function showFreeCityUpgradeSets() {
    let list = [];
    list = findFreeCitySets();

    SetCollapsibleButtonsAndDivs("Free City Sets", list, "freeCity");
}

async function showSpellsWithArgument(argument, argumentType, overwritetext) {
    let list = [];
    list = findSpellsWithArgument(argument, argumentType);

    /* if (overwritetext.indexOf(">") != -1) {
        overwritetext = overwritetext.split("/")[1];
        overwritetext = overwritetext.split(">")[1];
    }*/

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

function findFreeCitySets() {
    let finalCheckedList = [];

    for (let j = 0; j < jsonFreeCities.length; j++) {
        if (!isInArray(finalCheckedList, jsonFreeCities[j])) {
            finalCheckedList.push(jsonFreeCities[j]);
        }
    }

    // Remove duplicate objects from the array
    const uniqueArray = finalCheckedList.filter((item, index) => {
        return index === finalCheckedList.findIndex((obj) => obj.id === item.id && obj.name === item.name);
    });

    return uniqueArray;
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

// the resids of the structures found: an id can belong to more than one
function findStructuresWithArgument(income, argumentType, includeprovince) {
    let output,
        affinity,
        textvalue,
        result = "";

    let finalCheckedList = [];
    if (argumentType != "") {
        for (let j = 0; j < jsonStructureUpgrades.length; j++) {
            if (jsonStructureUpgrades[j].name.toUpperCase().indexOf(argumentType.toUpperCase()) !== -1) {
                if (includeprovince === jsonStructureUpgrades[j].is_sector_upgrade) {
                    finalCheckedList.push(jsonStructureUpgrades[j].resid);
                }
            }
        }
    }
    if (income != "") {
        for (let k = 0; k < jsonStructureUpgrades.length; k++) {
            if (jsonStructureUpgrades[k].id.toUpperCase().indexOf(income.toUpperCase()) !== -1) {
                if (includeprovince === jsonStructureUpgrades[k].is_sector_upgrade) {
                    finalCheckedList.push(jsonStructureUpgrades[k].resid);
                }
            }
        }
    }

    return finalCheckedList;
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

        // the subculture's first unit
        OpenFirstEntry(specificDiv);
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
        console.warn(`Couldn't find unit: ${unitID}`);
        return;
    }

    // Exit if subcultureCheck is provided and doesn't match
    if (subcultureCheck && unitEN.sub_culture_name !== subcultureCheck) {
        console.log("subcult check but wrong");
        return;
    }

    // Exit if resID is provided and doesn't match
    if (resID !== undefined && unitEN.resid !== resID) {
        return;
    }

    let unitLoc = jsonUnitsLocalized.find((entry) => entry.resid === unitEN.resid);
    // console.log(unitLoc.name);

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
    // }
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

    // if in the list of mounted, add tooltip
    if (MountedSpecialList.includes(unitID) || CheckIfOptionalCavalry(unitID)) {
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
        /*if (unitEN.secondary_passives[j].slug.indexOf("floating") != -1) {
            movementDiv.innerHTML =
                'Movement Abilities :  <span style="color:white;"> <bullet>Floating</bullet></span><br>';
        }
        if (unitEN.secondary_passives[j].slug.indexOf("flying") != -1) {
            movementDiv.innerHTML =
                'Movement Abilities :  <span style="color:white;"> <bullet>Flying</bullet></span><br>';
        }*/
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

        if (upper.indexOf("LIGHTNING") != -1) {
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
    upkeepValue.innerHTML = upkeepAmount(unitEN.upkeep);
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

    let summonInfo = canBeSummoned(unitEN.id);
    if (summonInfo == true) {
        upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN, ""));
    }

    let critChance = 0;
    let lowUpkeep = false;
    let faithfulUpkeep = false;
    for (let y = 0; y < unitEN.secondary_passives.length; y++) {
        if (unitEN.secondary_passives[y].icon == "findMgicOrinIcon") {
            if (lowUpkeep === true) {
                upkeepValue.innerHTML = upkeepAmount(getSummonedUpkeep(unitEN, 0.75));
            } else if (faithfulUpkeep === true) {
                upkeepValue.innerHTML = upkeepAmount(getSummonedUpkeep(unitEN, 0.9));
            } else {
                upkeepValue.innerHTML = upkeepAmount(getSummonedUpkeep(unitEN, ""));
            }

            if (summonInfo.length > 0) {
                for (let p = 0; p < summonInfo.length; p++) {
                    let castcost = "";
                    if (summonInfo[p].tactical === true) {
                        castcost = summonInfo[p].operation_point_cost + "<casttactical></casttactical>";
                    } else {
                        castcost = summonInfo[p].operation_point_cost + "<caststrategic></caststrategic>";
                    }
                    prodcost.innerHTML = "<br> Spell: " + summonInfo[p].casting_cost + castcost;
                }
            }
        }
    }

    for (let x = 0; x < unitEN.primary_passives.length; x++) {
        addPassiveslot(unitEN.primary_passives[x].slug, unitTabHolder);

        if (unitEN.primary_passives[x].icon == "findlowmaintenanceicon") {
            if (unitEN.upkeep.indexOf("influence") != -1) {
                upkeepValue.innerHTML = upkeepAmount(ReduceUpkeepPercentage(unitEN.upkeep, 0.75) + "*");
            } else {
                upkeepValue.innerHTML = upkeepAmount(ReduceUpkeepPercentage(unitEN.upkeep, 0.75) + ">*");
            }
            let lowUpkeep = true;

            if (summonInfo.length > 0) {
                upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN, 0.75) + "*");
            }
        }

        if (unitEN.primary_passives[x].slug.indexOf("high_maintenance") != -1) {
            if (unitEN.upkeep.indexOf("influence") != -1) {
                upkeepValue.innerHTML = upkeepAmount(ReduceUpkeepPercentage(unitEN.upkeep, 1.5) + "*");
            } else {
                upkeepValue.innerHTML = upkeepAmount(ReduceUpkeepPercentage(unitEN.upkeep, 1.5) + ">*");
            }

            let lowUpkeep = true;

            if (summonInfo.length > 0) {
                if (unitEN.upkeep.indexOf("influence") != -1) {
                    upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN, 1.5) + "*");
                } else {
                    upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN, 1.5) + ">*");
                }
            }
        }

        if (unitEN.primary_passives[x].slug.indexOf("faithful") != -1) {
            if (unitEN.upkeep.indexOf("influence") != -1) {
                upkeepValue.innerHTML = upkeepAmount(ReduceUpkeepPercentage(unitEN.upkeep, 0.9) + "*");
            } else {
                upkeepValue.innerHTML = upkeepAmount(ReduceUpkeepPercentage(unitEN.upkeep, 0.9) + ">*");
            }

            let faithfulUpkeep = true;

            if (summonInfo.length > 0) {
                if (unitEN.upkeep.indexOf("influence") != -1) {
                    upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN, 0.9) + "*");
                } else {
                    upkeepValue.innerHTML += "<br> Summoned: " + upkeepAmount(getSummonedUpkeep(unitEN, 0.9) + ">*");
                }
            }
        }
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

    y = "";

    function createResistanceEntry(type, label, baseResistance, additionalValue, typeOfDef) {
        // Handle immunity special case
        if (additionalValue === "immune") {
            return `${label} : <span style="color:gold;">IMMUNE</span><br>`;
            //return `${label}: Immune<br>`;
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

    // Define your resistance types and values here
    const resistances = [
        { type: "physical", label: "<damagePhysical></damagePhysical>", value: additionalPhysical },
        { type: "blight", label: "<damageBlight></damageBlight>", value: additionalBlight },
        { type: "shock", label: "<damageLightning></damageLightning>", value: additionalShock },
        { type: "fire", label: "<damageFire></damageFire", value: additionalFire },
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

    armorspan.innerHTML =
        '<span style="color:#d7c297;text-transform: uppercase ">Defense</span><br><span>' +
        AddTagIconsForStatusEffects(defenseText.armor_description) +
        damageRedText.damage_reduction +
        " : " +
        "<br>" +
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

// a unit's upkeep when summoned: its tier's Upkeep Cost (Summoned) in the game with the mod (aow4_diff_tools'
// unitextras.py; the mod's Tier IV and V take 5 and 10 Imperium, upstream's table here had the game's 3 and 7)
function getSummonedUpkeep(unit, lowMaintenance) {
    const base = (jsonUnitExtras[unit.resid] || {}).summoned_upkeep;
    if (!base) return "";

    return lowMaintenance ? ReduceUpkeepPercentage(base, lowMaintenance) : base;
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

    /* if(overIcon != undefined){
        // add icon type
         let imagOver = document.createElement("IMG");
          imagOver.setAttribute("src", overIcon);
          imagOver.setAttribute("width", "60");
    imagOver.setAttribute("height", "60");
        btn.appendChild(imagOver);
        
        
    }*/
    let wrap = btn.innerHTML;
    btn.innerHTML = `<a href="${link}" target="_blank">${wrap}</a>`;

    addTooltipListeners(btn, spa);
    parent.appendChild(btn);
}

function backtrackUnitOrigins(unitData, name, holder) {
    if (name == "Guardian" || name == "Astra") {
        name = name + " ";
    }

    const GetAllMatchingAbilities = CheckIfMatchingAbility(name);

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

    let subculture = "";
    if ("sub_culture_name" in unitData && !architectCultureUnits.includes(unitData.id)) {
        subculture = unitData.sub_culture_name.toLowerCase().replaceAll(" ", "_");
        if (culture == "primal") {
            subculture = "primal_" + subculture;
        }
    }
    if (subculture != "") {
        const capitalized = subculture.charAt(0).toUpperCase() + subculture.slice(1);
        const tooltipText = `Subculture Unit from <hyperlink>${capitalized}</hyperlink>`;
        const imgSrc = `/evolved/Icons/Text/${subculture}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        //  const link = `/evolved/HTML/${capitalized}Units.html`;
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

    let spells = CheckIfInSpells(unitData.id, name);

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

    let siege = CheckIfInSiege(name);
    for (let x = 0; x < siege.length; x++) {
        const tooltipText = `Unit mentioned in Siege Project <hyperlink>${siege[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/SiegeProjectIcons/${siege[x].icon}`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?siege=${siege[x].key}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let struc = CheckIfInStructure(unitData.id, name);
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

    let traitFound = CheckIfInTraits(unitData.id);
    for (let x = 0; x < traitFound.length; x++) {
        const tooltipText = `Unit added by Faction Trait <hyperlink>${traitFound[x].name}</hyperlink>`;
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
        const link = `/evolved/HTML/Artifacts.html?type=${ArtifactTab(relic)}&`;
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
        } else if (wonder[x].type == "Oceanic Happening") {
            // a choice at its end lets cities draft the unit (Mating Season's Seamare)
            miniIcon.innerHTML = "";
            tooltipText = `Unit production unlocked by a choice in Oceanic Happening <hyperlink>${wonder[x].name}</hyperlink>`;
        } else {
            miniIcon.innerHTML = "<rally></rally>";
            tooltipText = `Rally Unit unlocked from <hyperlink>${wonder[x].type}</<hyperlink> : <hyperlink>${wonder[x].name}</<hyperlink>`;
        }
        if ("other_unlock" in wonder[x]) {
            tooltipText = `Unit available in <hyperlink>${wonder[x].type}</<hyperlink> : <hyperlink>${wonder[x].name}</<hyperlink>`;
        }
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const imgSrc = wonder[x].image ? `/evolved/Icons/${wonder[x].image}` : imgFallbackSrc;
        const link = `/evolved/HTML/${wonder[x].link}`;

        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText, wonder[x]);
        holderOrigin.appendChild(miniIcon);
    }

    let tree = CheckIfInEmpireTree(name);
    for (let x = 0; x < tree.length; x++) {
        const tooltipText = `Unit mentioned in <hyperlink>${tree[x].category} ${tree[x].required_level}</<hyperlink> : <hyperlink>${tree[x].name}</<hyperlink>`;
        const imgSrc = `/evolved/Icons/EmpireProgressionIcons/${tree[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/EmpireTree.html`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    const unitAbility = CheckIfFromAbility(name, GetAllMatchingAbilities);

    for (const [ability, units] of unitAbility) {
        const unitNames = [...new Set(units.map((u) => u.name))];
        const tooltipText = `Unit mentioned in Ability <hyperlink>${ability.name}</hyperlink> of ${unitNames.length > 1 ? "Units" : "Unit"} ${unitNames.map((n) => `<hyperlink>${n}</hyperlink>`).join(", ")}`;
        const imgSrc = `/evolved/Icons/UnitIcons/${ability.icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Units.html?unit=${units[0].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let infusion = OncePerName(CheckIfFromInfusion(name, GetAllMatchingAbilities));

    for (let x = 0; x < infusion.length; x++) {
        const tooltipText = `Unit mentioned in Infusion <hyperlink>${infusion[x].name} </<hyperlink>`;
        const imgSrc = `/evolved/Icons/UnitIcons/` + infusion[x].icon + `.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Infusions.html`;
        const miniIcon = document.createElement("div");
        miniIcon.className = "MiniIconCheck";
        miniIcon.innerHTML = "<bindingessence></bindingessence>";
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
        holderOrigin.appendChild(miniIcon);
    }

    // the skills that let cities draft the unit (StructurePredictions.json's skills) first, then those that mention it
    const draftSkills = Object.keys(jsonStructurePredictions?.skills || {}).filter((id) => jsonStructurePredictions.skills[id].includes(unitData.id));
    const skillsDrafting = draftSkills.map((id) => findBy(jsonHeroSkills, "id", id)).filter(Boolean);
    let heroSkill = OncePerName([...skillsDrafting, ...CheckIfFromHeroSkill(name, GetAllMatchingAbilities)]);
    for (let x = 0; x < heroSkill.length; x++) {
        const tooltipText = draftSkills.includes(heroSkill[x].id)
            ? `Unit production unlocked by Hero Skill <hyperlink>${heroSkill[x].name}</hyperlink>`
            : `Unit mentioned in Hero Skill <hyperlink>${heroSkill[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/UnitIcons/${heroSkill[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?skill=${heroSkill[x].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let governance = CheckIfFromGovernance(name);
    for (let x = 0; x < governance.length; x++) {
        const tooltipText = `Unit mentioned in Governance <hyperlink>${governance[x].name}</hyperlink>`;
        const imgSrc = `/evolved/Icons/GovernanceIcons/${governance[x].icon}.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Spells.html?governance=${governance[x].id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let evolve = CheckIfEvolveTarget(unitData.id);
    if (evolve != "") {
        const tooltipText = `Evolved/Promoted from Unit <hyperlink>${evolve.name}</<hyperlink>`;
        const imgSrc = `/evolved/Icons/Text/evolve.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/Units.html?unit=${evolve.id}`;
        createFoundUnitInHereIcon(holderOrigin, imgSrc, imgFallbackSrc, link, tooltipText);
    }

    let freecity = CheckIfInFreeCitySets(unitData.id);
    if (freecity.length > 0) {
        let tooltipText = `Unit is a possible Rally unit from Free Cities: `;
        for (let x = 0; x < freecity.length; x++) {
            const lookup = findBy(jsonAllFromPOLocalized, "id", freecity[x].lookup);
            tooltipText += "<bullet>" + lookup.name + "</bullet>";
        }
        const imgSrc = `/evolved/Icons/Text/free_city.png`;
        const imgFallbackSrc = `/evolved/Icons/Text/mp.png`;
        const link = `/evolved/HTML/FreeCities.html`;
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

// a link naming the unit, in a dump's text or in one the tools filled in
function UnitNameLink(unitName) {
    const escapedName = escapeRegex(unitName.trim()).replace(/\s+/g, "\\s+");
    return new RegExp(`<hyperlink\\b[^>]*>\\s*${escapedName}\\s*<\\/hyperlink>|\\]\\s*${escapedName}\\s*\\[\\/hyperlink\\]`, "i");
}

function CheckIfInSpells(unitID, unitName) {
    const regex = UnitNameLink(unitName);
    // the versions of a spell count once
    const seen = new Set();
    return jsonSpellBook.spells.filter((s) => {
        if (seen.has(s.id) || !(s.units.includes(unitID) || regex.test(s.description))) return false;
        seen.add(s.id);
        return true;
    });
}

function CheckIfMatchingAbility(unitName) {
    const ability = new Set();

    const escapedName = escapeRegex(unitName.trim()).replace(/\s+/g, "\\s+");
    // Match <hyperlink> NAME </hyperlink> with flexible spaces around name
    const regex = new RegExp(`<hyperlink\\b[^>]*>\\s*${escapedName}\\s*<\\/hyperlink>`, "i");

    for (let i = 0; i < jsonUnitAbilities.length; i++) {
        if (unitName === "Fire Runestone") {
            unitName = "Runestone";
        }

        // what a unit can't become is no origin: "cannot be transformed into a Decaying Zombie"
        const description = jsonUnitAbilities[i].description.replace(/cannot be [^.]*\./gi, "");

        if (description.indexOf(unitName + "s") != -1) {
            ability.add(jsonUnitAbilities[i].slug);
        }

        if (regex.test(description)) {
            //   if (jsonUnitAbilities[i].description.indexOf(unitName) != -1) {
            ability.add(jsonUnitAbilities[i].slug);
        }
    }

    // console.log(unitslugLookup);
    return ability;
}

// the matching abilities and passives, each once by name, with the units that have it: [ability, units]
function CheckIfFromAbility(unitName, matchingList) {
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

function CheckIfFromHeroSkill(unitName, matchingList) {
    let resultslist = new Set();

    const escapedName = escapeRegex(unitName.trim()).replace(/\s+/g, "\\s+");
    // Match <hyperlink> NAME </hyperlink> with flexible spaces around name
    const regex = new RegExp(`<hyperlink\\b[^>]*>\\s*${escapedName}\\s*<\\/hyperlink>`, "i");

    let j = 0;
    for (const skill of jsonHeroSkills) {
        if ("abilities" in skill) {
            for (const ability of skill.abilities) {
                if (matchingList.has(ability.slug)) {
                    resultslist.add(skill);
                }
            }
        }

        if (regex.test(skill.description)) {
            resultslist.add(skill);
        }
    }
    //  console.log(resultslist);
    //  console.log(Array.from(resultslist));
    return Array.from(resultslist);
}

function CheckIfFromGovernance(unitName) {
    let governance = new Set();

    const escapedName = escapeRegex(unitName.trim()).replace(/\s+/g, "\\s+");
    // Match <hyperlink> NAME </hyperlink> with flexible spaces around name
    const regex = new RegExp(`<hyperlink\\b[^>]*>\\s*${escapedName}\\s*<\\/hyperlink>`, "i");

    for (let i = 0; i < jsonHeroGovernance.length; i++) {
        if (jsonHeroGovernance[i].screen_description.indexOf(unitName) != -1) {
            governance.add(jsonHeroGovernance[i]);
        }
    }
    return Array.from(governance);
}

function CheckIfInSiege(unitName) {
    const regex = UnitNameLink(unitName);
    return jsonSpellBook.siege.filter((p) => regex.test(p.description));
}

function CheckIfInFreeCitySets(unitName) {
    let freecity = new Set();
    for (let i = 0; i < jsonFreeCities.length; i++) {
        for (const entry of jsonFreeCities[i].mandatory) {
            if ("units" in entry) {
                //   showSpellsWithArgument;

                const entriesNoSpace = entry.units.replaceAll(" ", "");
                const entries = entriesNoSpace.split(",");

                for (const unit of entries) {
                    //  console.log(unit + " " + unitName);
                    if (unit == unitName) {
                        freecity.add(jsonFreeCities[i]);
                    }
                }
            }
        }
        for (const entry of jsonFreeCities[i].upgrades) {
            if ("units" in entry) {
                const entriesNoSpace = entry.units.replaceAll(" ", "");
                const entries = entriesNoSpace.split(",");

                for (const unit of entries) {
                    //  console.log(unit + " " + unitName);
                    if (unit == unitName) {
                        freecity.add(jsonFreeCities[i]);
                    }
                }
            }
        }
    }
    return Array.from(freecity);
}

function CheckIfInStructure(id, unitName) {
    let structure = new Set();
    let i = 0;
    if (unitName == "Architect") {
        // skip architect as a word
        return [];
    }

    const escapedName = escapeRegex(unitName.trim()).replace(/\s+/g, "\\s+");
    // Match <hyperlink> NAME </hyperlink> with flexible spaces around name
    const regex = new RegExp(`<hyperlink\\b[^>]*>\\s*${escapedName}\\s*<\\/hyperlink>`, "i");
    if (unitName == "Titan") {
        const archonGate = findBy(jsonStructureUpgrades, "id", "_teleporter___archon_gate");
        structure.add(archonGate);
        return Array.from(structure);
    }

    for (let i = 0; i < jsonStructureUpgrades.length; i++) {
        if (jsonStructureUpgrades[i].description.indexOf(unitName) != -1) {
            structure.add(jsonStructureUpgrades[i]);
        }

        if (jsonStructureUpgrades[i].description.indexOf(unitName) != -1) {
            structure.add(jsonStructureUpgrades[i]);
        }

        if (jsonStructurePredictions?.units?.[String(jsonStructureUpgrades[i].resid)]?.includes(id)) {
            structure.add(jsonStructureUpgrades[i]);
        }
    }

    return Array.from(structure);
}

function CheckIfInTomes(unitID) {
    let tome = new Set();

    if (unitID == "young_frost_dragon" || unitID == "young_obsidian_dragon" || unitID == "young_golden_dragon") {
        unitID = "young_fire_dragon";
    }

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

function CheckIfFromInfusion(unitName, matchingAbilities) {
    let infusions = new Set();

    for (const entry of jsonItemForgeUpgrades) {
        // check the descriptions
        if ("abilities" in entry) {
            for (const slug of entry.abilities) {
                if (matchingAbilities.has(slug.slug)) {
                    infusions.add(entry);
                }
            }
        }

        if (entry.name.indexOf(unitName) != -1) {
            infusions.add(entry);
        }

        if (entry.description.indexOf(unitName) != -1) {
            infusions.add(entry);
        }
    }

    return Array.from(infusions);
}

function CheckIfInEmpireTree(unitName) {
    let tree = new Set();

    const escapedName = escapeRegex(unitName.trim()).replace(/\s+/g, "\\s+");
    // Match <hyperlink> NAME </hyperlink> with flexible spaces around name
    const regex = new RegExp(`<hyperlink\\b[^>]*>\\s*${escapedName}\\s*<\\/hyperlink>`, "i");

    for (let i = 0; i < jsonEmpire.length; i++) {
        if (regex.test(jsonEmpire[i].description)) {
            tree.add(jsonEmpire[i]);
        }
    }

    return Array.from(tree);
}

function CheckIfEvolveTarget(unitID) {
    let evolve = "";

    for (let i = 0; i < jsonUnits.length; i++) {
        if ("evolve_target" in jsonUnits[i]) {
            if (unitID === jsonUnits[i].evolve_target) {
                evolve = jsonUnits[i];
            }
        }
    }
    return evolve;
}

function CheckIfInTraits(unitID) {
    let wonder = new Set();
    for (let i = 0; i < jsonFactionCreation.length; i++) {
        if ("unit_unlocks" in jsonFactionCreation[i]) {
            for (let k = 0; k < jsonFactionCreation[i].unit_unlocks.length; k++) {
                if (unitID === jsonFactionCreation[i].unit_unlocks[k].slug) {
                    wonder.add(jsonFactionCreation[i]);
                }
            }
        }
    }
    return Array.from(wonder);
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

function CheckIfInAncientWonder(unitID) {
    return jsonSpellBook.sites.filter((site) => site.units.includes(unitID));
}

function ReduceUpkeepPercentage(value, percentage) {
    let number = value.split("<");
    let reducedUpkeep = Math.round(percentage * parseInt(number[0]));
    let comb = reducedUpkeep + "<" + number[1] + "<" + number[2];
    if (number.length > 2) {
        comb += "<" + number[3] + "<" + number[4];
    }

    return comb;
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
function addLevelUpInfo(units, a, holder) {
    const levelup = holder.querySelector("div#levelup");
    levelup.innerHTML = "";

    const xpByTier = {
        1: 40,
        2: 60,
        3: 80,
        4: 80,
        5: 100
    };

    // Add medal sections
    let xpNeeded = xpByTier[units.tier] || 0;

    const evolveTarget = units.evolve_target;

    const medals = [
        { name: "Soldier", icon: "medal_soldier", xp: 1, rewards: units.medal_rewards_2 },
        { name: "Veteran", icon: "medal_veteran", xp: 2, rewards: units.medal_rewards_3 },
        { name: "Elite", icon: "medal_elite", xp: 3, rewards: units.medal_rewards_4 },
        { name: "Champion", icon: "medal_champion", xp: 4, rewards: units.medal_rewards_5 },
        {
            name: "Legend",
            icon: "medal_legend",
            xp: evolveTarget ? 4 : 10,
            rewards: evolveTarget ? [] : units.medal_rewards_6
        }
    ];

    for (const medal of medals) {
        addMedalEntry(medal.name, medal.icon, xpNeeded * medal.xp, levelup);
        addRewards(medal.rewards, levelup);
    }

    // If the unit evolves, show evolution link
    if (evolveTarget) {
        const levelText = `<bullet> Evolves/Promotes into <hyperlink><a href="/evolved/HTML/Units.html?unit=${evolveTarget}" target="_blank">${lookupUnit(evolveTarget)}</a></hyperlink></bullet>`;
        levelup.append(NewLevelUpEntry(levelText));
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
        console.log("couldn't find siege project " + id);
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

function showExtraTomeSkill(skill, showOrigin, divOrigin) {
    let upkeep = divOrigin.querySelector("#modupkeep");

    upkeep.innerHTML = "";

    let modName = divOrigin.querySelector("#modname");
    modName.innerHTML = skill.name.toUpperCase();
    let descriptionDiv = divOrigin.querySelector("#moddescription");
    let description = "<hr>" + skill.description;

    let imagelink = divOrigin.querySelector("#modicon");

    let imageLinkName = skill.name.replaceAll(" ", "_").toLowerCase();
    imagelink.setAttribute("src", "/evolved/Icons/SpellIcons/" + imageLinkName + ".png");

    descriptionDiv.innerHTML = description;

    let tier = divOrigin.querySelector("#modtier");

    tier.innerHTML = "Missing Skill Data";

    let cost = divOrigin.querySelector("#modcost");
    cost.innerHTML = "";
}

function showEmpireUpgrade(skill, showOrigin, divOrigin) {
    let upkeep = divOrigin.querySelector("#modupkeep");

    upkeep.innerHTML = "";

    let modName = divOrigin.querySelector("#modname");
    modName.innerHTML = skill.name.toUpperCase();
    let descriptionDiv = divOrigin.querySelector("#moddescription");
    let description = "<hr>" + skill.description;

    let imagelink = divOrigin.querySelector("#modicon");

    let imageLinkName = skill.name.replaceAll(" ", "_").toLowerCase();
    imagelink.setAttribute("src", "/evolved/Icons/ExtraIcons/" + imageLinkName + ".png");

    descriptionDiv.innerHTML = description;

    let tier = divOrigin.querySelector("#modtier");

    tier.innerHTML = "<empire></empire> Empire Upgrade";

    let cost = divOrigin.querySelector("#modcost");
    cost.innerHTML = "";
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
        console.log("Couldn't find tome: " + a);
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
            spa.innerHTML = tomeLoc.passives[l].type + "<br>";
            spa.innerHTML += tomeLoc.passives[l].description;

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

            //  div.appendChild(spa);
            unitTypesDiv.appendChild(div);

            addTooltipListeners(div, spa);

            unitTypesDiv.appendChild(div);
        }
    }

    for (let l = 0; l < jsonExtraAscendedInfo.length; l++) {
        // remove duplicates

        if (jsonExtraAscendedInfo[l].description.indexOf(tomeEN.name) != -1) {
            let div = document.createElement("DIV");
            div.className = "initialBonusText";
            let name = GetHeroSkillName(jsonExtraAscendedInfo[l].id);
            div.innerHTML = "<pantheon></pantheon>" + name;

            let heroSkillIconAndDesc = GetHeroSkillDescription(jsonExtraAscendedInfo[l].id);

            if (heroSkillIconAndDesc != undefined) {
                let spa2;
                // its a ability
                if (heroSkillIconAndDesc[0] != "") {
                    spa2 = GetAbilityInfo(heroSkillIconAndDesc[0]);
                } else {
                    // its a passive
                    spa2 = CreatePassiveSlotToolTip(
                        heroSkillIconAndDesc[1].icon,
                        heroSkillIconAndDesc[1].name,
                        heroSkillIconAndDesc[1].description
                    );
                }
                let title = document.createElement("SPAN");
                title.innerHTML = heroSkillIconAndDesc[1].name.toUpperCase();
                title.setAttribute("style", "color:#deb887 ");

                title.innerHTML += "<br>" + "Ascension Skill" + "<br><br>";

                spa2.prepend(title);
                //div.appendChild(spa2);
                addTooltipListeners(div, spa2);
                unitTypesDiv.appendChild(div);
            }
        }
    }

    // casting points
    div = document.createElement("DIV");
    div.className = "initialBonusText initialBonusCastingPoints";
    let amount = "";
    if (tomeEN.tier != 0) {
        amount = 5;
    }

    if (amount != "") {
        div.innerHTML =
            "+" + amount + "<casttactical></casttactical>" + "+" + amount + "<caststrategic></caststrategic>";
    }

    unitTypesDiv.appendChild(div);

    SbTomeMedallions(SbTomeSkills(tomeEN), divOrigin.querySelector("#tomeskills"));
    if (!unitTypesDiv.textContent.trim()) divOrigin.querySelector(".InitialBonus").hidden = true;

    let imagelink = divOrigin.querySelector("#tomeicon");
    imagelink.setAttribute("src", "/evolved/Icons/TomeIcons/" + tomeEN.icon + ".png");
    imagelink.setAttribute("id", "tomeicon" + a);

    // backtraceTomeOriginAndTier(jsonSpells[j].id);
}

function ShowPossibleEnchantments(evt) {
    let unitType = evt.currentTarget.param;
    let activeEnchantList;
    let holder = evt.currentTarget.originDiv.querySelectorAll("div#enchantHolder")[0];
    if (!evt.currentTarget.originDiv.hasOwnProperty("activeEnchantList")) {
        activeEnchantList = evt.currentTarget.activeEnchantList;
        holder.activeEnchantList = activeEnchantList;
    } else {
        console.log("already has list");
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
    spa.innerHTML =
        '<div class="abilityHighLighter"><img style="float:left; position:relative; top:-7px; height:30px; width:30px" src="/evolved/Icons/SpellIcons/' +
        enchant.icon +
        '.png"><p style="color: #d7c297;">' +
        name.toUpperCase() +
        "</p></div><hr>" +
        AddTagIconsForStatusEffects(text || "");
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

    //   unitTypesDiv.appendChild(div);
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
    // ?. so a skill the game has renamed (AscendedInfo.json) is left out instead of breaking the tome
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
// a version can have one line fewer (the mod's Materium Zenith has no Protection). null for any other structure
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

function StructureDescription(structure) {
    // the dump writes a line break as "<br></br>", which a browser reads as two; and a list already ends its
    // line, so the game's blank line after one ("Mutually exclusive with …") needs a single <br>
    const description = (StructureVersions(structure) || structure.description || "")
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
    const id = jsonStructurePredictions?.help?.[String(structure.resid)] || structure.help;
    if (!id) return "";
    const at = id.lastIndexOf("@");
    const entry = findBy(jsonAllFromPOLocalized, "id", id.slice(0, at));
    const text = entry?.[id.slice(at + 1).toLowerCase()];
    return text ? '<div class="structure-help">' + AddTagIconsForStatusEffects(text) + "</div>" : "";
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
        console.log("Couldn't find structure: " + a);
        return;
    }
    a = structureEN.id;

    const structureLoc = jsonStructureUpgradesLocalized.find((entry) => entry.resid == structureEN.resid);

    //populateGenericCard(divOrigin, {})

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

    //let name = backtraceTomeOriginAndTier(structureEN, showOrigin);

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

function getEventStructureNameByPrefix(obj, prefix) {
    return Object.entries(obj)
        .filter(([key]) => key.startsWith(prefix + "_"))
        .map(([_, value]) => value);
}

function getStoryParts(obj, prefix, lookup) {
    return Object.entries(obj)
        .filter(([key]) => key.startsWith(prefix + "_story"))
        .map(([_, value]) => value);
}

function processStoryEventText(text) {
    return text;
}

function FindCombatEnchantment(combatID) {
    let info = document.createElement("DIV");
    info.style.width = "400px";

    let collapsibleC = document.createElement("DIV");
    //collapsibleC.className = "combatEnchantment";
    let name;
    let description;

    const valueLookup = findBy(jsonAllFromPOLocalized, "id", combatID);
    // console.log(combatID);
    if ("description" in valueLookup) {
        description = AddTagIconsForStatusEffects(valueLookup.description);
    }
    if ("name" in valueLookup) {
        name = valueLookup.name;
    }

    const combatsplit = combatID.split("@");
    // console.log(combatsplit);
    const imagelink = combatsplit[combatsplit.length - 1];

    let div = document.createElement("DIV");
    div.innerHTML =
        '<img style="float:left; height:80px; padding:10px" src="/evolved/Icons/CombatEnchantments/' +
        imagelink.toLowerCase() +
        '.png"><p style="color: #aa84f6;>' +
        '<span style="font-size=20px;">' +
        name +
        "</p>" +
        "</br>" +
        description;

    collapsibleC.append(div);
    info.appendChild(collapsibleC);
    return info;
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
        console.log("couldnt find empire tree " + a);
        return;
    }
    let treeEntryLoc = findBy(jsonEmpire, "icon", treeEntry.icon);
    if (treeEntryLoc == undefined) {
        console.log("couldnt find empire tree loc " + a);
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

function showUnitUnlock(a, divOrigin) {
    const unitEN = findBy(jsonUnits, "id", a.unit_slug);
    const unitLoc = findBy(jsonUnitsLocalized, "resid", unitEN.resid);
    let modName = divOrigin.querySelector("#modname");
    modName.innerHTML = unitLoc.name.toUpperCase();
    let descriptionDiv = divOrigin.querySelector("#moddescription");

    let description = "<hr>" + a.description;

    let imagelink = divOrigin.querySelector("#modicon");

    let unitTypesDiv = divOrigin.querySelector("#affectUnitTypes");

    if (a.name === "Young Dragon") {
        let alldragons = ["young_fire_dragon", "young_frost_dragon", "young_obsidian_dragon", "young_golden_dragon"];

        for (let i = 0; i < alldragons.length; i++) {
            let div = document.createElement("DIV");
            div.innerHTML =
                "<bullet>" +
                '<a href="/evolved/HTML/Units.html?unit=' +
                alldragons[i] +
                '" target="_blank">' +
                GetUnitTierAndName(alldragons[i]) +
                "</a>" +
                "</bullet>";
            unitTypesDiv.appendChild(div);
        }
    }

    imagelink.setAttribute("src", "/evolved/Icons/UnitUnlockIcons/" + a.unit_slug + ".png");

    descriptionDiv.innerHTML = description;

    // a single unit: its link on the line under the description, instead of in the card's grid below
    if (a.name !== "Young Dragon") {
        let div = document.createElement("DIV");
        div.style.marginTop = "8px";
        div.innerHTML =
            '<a href ="/evolved/HTML/Units.html?unit=' +
            a.unit_slug +
            '" target="_blank">' +
            GetUnitTierAndName(a.unit_slug) +
            "</a>";
        descriptionDiv.appendChild(div);
    }

    let tier = divOrigin.querySelector("#modtier");

    tier.innerHTML = "<unit></unit> " + a.type;

    modName.innerHTML += '<span style="color:white;font-size:15px">  Tier ' + romanize(a.tier) + "</span>";

    let cost = divOrigin.querySelector("#modcost");
    cost.innerHTML = "Recruit Cost: " + GetCostUnit(a.unit_slug);

    let upkeep = divOrigin.querySelector("#modupkeep");
    upkeep.innerHTML = "";
}

const SpellDuplicateExclusionList = []; // [4514010629343, 4514010628856];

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
        // description = description.replaceAll("</bullet></bulletlist>", "</bullet></bullet></bulletlist>");
        //  description = description.replaceAll("<br></br>", "<br>");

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

        let imageLinkName = "";
        let imageSRC;
        if (spellFound.icon != undefined && !incorrectIconOverrideList.includes(spellFoundEN.id)) {
            imageLinkName = spellFound.icon;
            imageSRC = "/evolved/Icons/SpellIcons/" + imageLinkName + ".png";
        } else {
            imageLinkName = spellFound.id;
            imageSRC = "/evolved/Icons/SummonIcons/" + imageLinkName + ".png";
        }

        imagelink.setAttribute("src", imageSRC);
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
    } else {
        console.log("couldn't find spell " + a);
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

// a Dwelling's pact, which has no affinity either: Crystal Pact, Eldritch Pact, and the Pirate Dwelling's Pirate Bond
function IsDwellingPact(tome) {
    return tome.id.endsWith("_pact") || tome.id == "pirate_bond";
}

function GetAllTomesWithAffinity(affinity, dualOnly) {
    let arrayResultPlain = [];
    let arrayResultDual = [];
    let arrayResultGeneral = [];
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
        } else if (affinity == "general" || affinity == "dwelling") {
            // no affinities: General Research and the culture tomes, or the Dwellings' pacts
            if (tome.id != "" && IsDwellingPact(tome) == (affinity == "dwelling")) {
                arrayResultPlain.push(tome);
            }
        }
    }
    if (affinity != "general" && affinity != "dwelling") {
        arrayResultPlain.sort((a, b) => a.tier - b.tier);
        arrayResultDual.sort((a, b) => a.tier - b.tier);
    } else {
        // General Research first, then by name, which keeps a culture's tomes ("Dark - ...") together
        arrayResultPlain.sort((a, b) => (b.id == "general_research") - (a.id == "general_research") || a.name.localeCompare(b.name));
    }
    console.log(arrayResultPlain);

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

function FindFormUnits() {
    let unitsList = [];

    for (let i = 0; i < jsonUnits.length; i++) {
        if (extraFormUnitsList.includes(jsonUnits[i].id)) {
            if (!isInArray(unitsList, jsonUnits[i].id)) {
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
        let x = 0;
        for (x in splitArrays[z]) {
            unitsSorted.push(splitArrays[z][x].id);
        }
        sortedUnitListArray.push(unitsSorted);
    }

    return sortedUnitListArray;
}

function FindUnitsWithSecondaryPassive(trait) {
    // lookup slug
    const ability = jsonUnitAbilities.find((entry) => entry.name.replaceAll(" ", "_").toLowerCase() === trait);
    // need to find a way to check tiers as well
    let unitsList = [];

    for (let i = 0; i < jsonUnits.length; i++) {
        for (let j = 0; j < jsonUnits[i].secondary_passives.length; j++) {
            if (jsonUnits[i].secondary_passives[j].slug === ability.slug && !depCheckResID(jsonUnits[i].resid)) {
                //  if (!isInArray(unitsList, jsonUnits[i])) {

                unitsList.push(jsonUnits[i]);
                //  }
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
            if ("sub_culture_name" in splitArrays[z][x] && !architectCultureUnits.includes(splitArrays[z][x].id)) {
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
        if (traitLoc == undefined) {
            console.log(currentTrait);
        }
        currentTrait = traitLoc;
    }

    let modName = divOrigin.querySelector("#modname");
    modName.innerHTML = currentTrait.name.toUpperCase();

    let descriptionDiv = divOrigin.querySelector("#moddescription");

    descriptionDiv.innerHTML = "";

    let div = document.createElement("DIV");

    // build up description:

    if ("lore_description" in currentTrait) {
        descriptionDiv.innerHTML += '<hr> <span class="loreText">' + currentTrait.lore_description + "</span>";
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
        if ("requirement" in currentTrait) {
            if (currentTrait.requirement.indexOf("Vision of Destiny") != -1) {
                // vision trait setup
                if ("rewards" in currentTrait) {
                }
                descriptionDiv.innerHTML += "Earn 500 points by:<br>";
            }
        }
        if ("extraLookup" in currentTrait) {
            const valueLookup = findBy(jsonAllFromPOLocalized, "id", currentTrait.extraLookup);
            // console.log(currentTrait.extraLookup);
            if ("hyperlink" in valueLookup) {
                modName.innerHTML = RemoveHyperLinks(valueLookup.hyperlink).toUpperCase();
            } else if ("name" in valueLookup) {
                modName.innerHTML = RemoveHyperLinks(valueLookup.name).toUpperCase();
            }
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

            if ("extraLookup2" in currentTrait) {
                const valueLookup2 = findBy(jsonAllFromPOLocalized, "id", currentTrait.extraLookup2);
                // console.log(valueLookup2);
                if ("hyperlink" in valueLookup2) {
                    modName.innerHTML = RemoveHyperLinks(valueLookup2.hyperlink).toUpperCase();
                } else if ("name" in valueLookup2) {
                    modName.innerHTML = RemoveHyperLinks(valueLookup2.name).toUpperCase();
                }
                if ("lore" in valueLookup2) {
                    descriptionDiv.innerHTML += valueLookup2.lore;
                }
                if ("fpg_description" in valueLookup2) {
                    descriptionDiv.innerHTML += valueLookup2.fpg_description;
                } else if ("description" in valueLookup2) {
                    descriptionDiv.innerHTML += valueLookup2.description;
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

    if ("objective" in currentTrait) {
        descriptionDiv.innerHTML += "<br><hr><span style='color:beige'>Objective: </span><br>";
        const valueLookup = findBy(jsonAllFromPOLocalized, "id", currentTrait.objective);
        if (valueLookup) {
            descriptionDiv.innerHTML += valueLookup.objective_1 + "<br>";
            descriptionDiv.innerHTML += valueLookup.objective_2 ? valueLookup.objective_2 + "<br>" : "";
            descriptionDiv.innerHTML += valueLookup.objective_3 ? valueLookup.objective_3 + "<br>" : "";
        }
    }

    if ("rewards" in currentTrait) {
        descriptionDiv.innerHTML += "<br><hr><span style='color:beige'>Rewards: </span><br>";
        for (let i = 0; i < currentTrait.rewards.length; i++) {
            //console.log(currentTrait.rewards[i]);
            const valueLookup = findBy(jsonAllFromPOLocalized, "id", currentTrait.rewards[i]);
            if (valueLookup) {
                descriptionDiv.innerHTML += valueLookup.city_cap_buff
                    ? "<bullet>" + valueLookup.city_cap_buff + "</bullet>"
                    : "";
                descriptionDiv.innerHTML += valueLookup.throne_city_buff
                    ? "<bullet>" + valueLookup.throne_city_buff + "</bullet>"
                    : "";
                descriptionDiv.innerHTML += valueLookup.unit_reward
                    ? "<bullet>" + valueLookup.unit_reward + "</bullet>"
                    : "";
                descriptionDiv.innerHTML += valueLookup.war ? "<bullet>" + valueLookup.war + "</bullet>" : "";

                descriptionDiv.innerHTML += valueLookup.war_houses
                    ? "<bullet>" + valueLookup.war_houses + "</bullet>"
                    : "";
                descriptionDiv.innerHTML += valueLookup.name ? "<bullet>" + valueLookup.name + "<br>" : "";
                descriptionDiv.innerHTML += valueLookup.description ? valueLookup.description + "</bullet>" : "";
            }
        }
    }

    if ("unit_unlocks" in currentTrait) {
        descriptionDiv.append(UnitUnlocksMenu(currentTrait.unit_unlocks.map((u) => u.slug), "Rally Units"));
    }

    // descriptionDiv.innerHTML =  AddTagIconsForStatusEffects(descriptionDiv.innerHTML);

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

    // imagelink.setAttribute("src", "/evolved/Icons/TraitIcons/" + iconLink + ".png");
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

function showFreeCityUpgrade(a, divOrigin) {
    let thisFreeCity = jsonFreeCities.find((entry) => entry.id === a);

    const modName = divOrigin.querySelector("#modname");
    // lookup name and description from lookup

    const valueLookup = findBy(jsonAllFromPOLocalized, "id", thisFreeCity.lookup);
    console.log(valueLookup, thisFreeCity);
    let description = valueLookup.description;

    modName.innerHTML = valueLookup.name.toUpperCase();
    const tier = divOrigin.querySelector("#modtier");
    tier.innerHTML = "";

    const descriptionDiv = divOrigin.querySelector("#moddescription");

    descriptionDiv.innerHTML = description;
    const typesDiv = divOrigin.querySelector("#affectUnitTypes");
    typesDiv.style.display = "block";
    typesDiv.style.float = "none";

    typesDiv.innerHTML = "Mandatory: <hr><br>";

    GetFreecityLines(thisFreeCity.mandatory, typesDiv);
    typesDiv.innerHTML += "Upgrades: <hr><br>";
    GetFreecityLines(thisFreeCity.upgrades, typesDiv);
}

function GetFreecityLines(thisFreeCityPart, typesDiv) {
    for (const entry of thisFreeCityPart) {
        if ("units" in entry) {
            const entriesNoSpace = entry.units.replaceAll(" ", "");
            const entries = entriesNoSpace.split(",");
            typesDiv.innerHTML += "One of: <hr>";
            for (const unit of entries) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                div.innerHTML =
                    '<a href="/evolved/HTML/Units.html?unit=' +
                    unit +
                    '" target="_blank">' +
                    GetUnitTierAndName(unit) +
                    "</a>";
                typesDiv.appendChild(div);
            }
        }

        if ("enchantments" in entry) {
            const entriesNoSpace = entry.enchantments.replaceAll(" ", "");
            const entries = entriesNoSpace.split(",");
            typesDiv.innerHTML += "One of: <br>";
            for (const unit of entries) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                div.innerHTML =
                    '<a href="/evolved/HTML/Spells.html?spell=' +
                    unit +
                    '" target="_blank">' +
                    GetSpellTierAndName(unit) +
                    "</a>";
                typesDiv.appendChild(div);
            }
        }
        if ("spells" in entry) {
            const entriesNoSpace = entry.spells.replaceAll(" ", "");
            const entries = entriesNoSpace.split(",");
            typesDiv.innerHTML += "One of: <br>";
            for (const unit of entries) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                div.innerHTML =
                    '<a href="/evolved/HTML/Spells.html?spell=' +
                    unit +
                    '" target="_blank">' +
                    GetSpellTierAndName(unit) +
                    "</a>";
                typesDiv.appendChild(div);
            }
        }
        if ("transformations" in entry) {
            const entriesNoSpace = entry.transformations.replaceAll(" ", "");
            const entries = entriesNoSpace.split(",");
            typesDiv.innerHTML += "One of: <br>";
            for (const unit of entries) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                div.innerHTML =
                    '<a href="/evolved/HTML/Spells.html?spell=' +
                    unit +
                    '" target="_blank">' +
                    GetSpellTierAndName(unit) +
                    "</a>";
                typesDiv.appendChild(div);
            }
        }
        if ("buildings" in entry) {
            const entriesNoSpace = entry.buildings.replaceAll(" ", "");
            const entries = entriesNoSpace.split(",");
            typesDiv.innerHTML += "One of: <br>";
            for (const unit of entries) {
                let div = document.createElement("DIV");
                div.setAttribute("style", "margin-right: 20px;");
                div.innerHTML =
                    '<a href="/evolved/HTML/Spells.html?structure=' +
                    unit +
                    '" target="_blank">' +
                    GetStructureTierAndName(unit) +
                    "</a>";
                typesDiv.appendChild(div);
            }
        }
    }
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
    console.log(thisAmbition + " " + a);
    let thisAmbitionLoc = jsonHeroAmbitionsLocalized.find((entry) => entry.icon === thisAmbition.icon);

    modName = divOrigin.querySelector("#modname");
    modName.innerHTML = thisAmbitionLoc.name.toUpperCase();

    let descriptionDiv = divOrigin.querySelector("#moddescription");

    descriptionDiv.innerHTML = "";
    if (thisAmbition.available_to_rulers == false) {
        descriptionDiv.innerHTML =
            "<hr>" + "<helpText>Only Available to Heroes</helpText><br><br>" + thisAmbitionLoc.screen_description;
    } else {
        descriptionDiv.innerHTML = "<hr>" + thisAmbitionLoc.screen_description;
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
                    thisAmbitionLoc.ambitions[j].reward_properties[f].screen_description +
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
            tomeOriginName.innerHTML = '<a href="/evolved/HTML/Artifacts.html">' + wrap + "</a>";

            return " ," + artifactSpells.id;
        } else {
            return " ," + artifactSpells.id;
        }
    }
    let ascendedSpells = findBy(jsonExtraAscendedInfo, "extraspell", spell.id);
    if (ascendedSpells != undefined) {
        if (showorigin) {
            const tomeOriginAff = modCard.querySelector("#originTomeAffinities");
            const tomeOriginName = modCard.querySelector("#originTomeName");
            const originTomeTier = modCard.querySelector("#originTomeTier");
            //  tomeOriginAff.innerHTML = "";

            let ascendedSpellsName = findBy(jsonHeroSkills, "id", ascendedSpells.id);
            tomeOriginName.innerHTML += ascendedSpellsName.name;

            const tomeOriginIcon = modCard.querySelector("#originTomeIcon");
            tomeOriginIcon.setAttribute("src", "/evolved/Icons/UnitIcons/" + ascendedSpellsName.icon + ".png");
            const wrap = tomeOriginName.innerHTML;
            tomeOriginName.innerHTML = '<a href="/evolved/HTML/HeroSkills.html">' + wrap + "</a>";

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
            //  tomeOriginAff.innerHTML = "";

            tomeOriginName.innerHTML += ExtraSpellsLookup.name;

            const tomeOriginIcon = modCard.querySelector("#originTomeIcon");
            tomeOriginIcon.setAttribute("src", "/evolved/Icons/" + ExtraSpellsLookup.icon + ".png");
            // const wrap = tomeOriginName.innerHTML;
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

function backtraceTomeNameAndTier(spell) {
    return findParentByNested(jsonTomesLocalized, "skills", "spell_slug", spell) || "";
}

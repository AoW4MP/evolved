# Evolved vs. upstream

This site is a fork of [MinionsArt/aow4db](https://github.com/MinionsArt/aow4db), adapted for the Evolved mod.
The two repositories share no git history.

**Direction:** Evolved is gradually becoming its own site and no longer follows upstream as a whole.
Every file, shared ones such as `HTML/header.html` and `Style/*.css` included, is Evolved's to change.
Upstream is a source to pick from: take a fix or feature when it is wanted
(see [Taking changes from upstream](#taking-changes-from-upstream)), rather than syncing everything.
The sections below list where Evolved already differs, so a change taken from upstream doesn't undo them.

Last full sync with upstream: `6db93706` (2026-10-20)

## Renames

Every upstream text file goes through these replacements:

| Upstream | Evolved |
| --- | --- |
| `/aow4db/` (paths) | `/evolved/` |
| `Age of Wonders 4 Database` (page titles, headings, `document.title`) | `Age of Wonders 4 Evolved` |
| `minionsart.github.io/aow4db` (site address in the downloaded edit-key file, `Data/src/settings.js`) | `aow4mp.github.io/evolved` |
| `Aow4db_EditKey.txt` (name of the downloaded Faction Creator edit-key file, `Data/src/settings.js`) | `evolved_EditKey.txt` |
| `# aow4db` (`README.md`) | `# evolved` |

`HTML/Donate.html` is Evolved's own: "Support the AoW 4 Evolved Mod", the maintainer's message and a Buy Me a Coffee
button (buymeacoffee.com/aowevolved) instead of upstream's Ko-fi widget.

## Code changes for the mod

`Data/Faction.js`: the Faction Creator's form trait budget (10 points with the mod, 5 without) is the game's since 2026-12-29: `TraitExtras.json`'s
`form_points`, from the game settings' Num Form Trait Points (aow4_diff_tools' `factions.py`). Upstream types 5 in four places (`getPoints() < 5`, `< 6`, `> 5` twice).

`HTML/header.html`: the "Updated:" date tracks Evolved's own game dumps, not upstream's: `update_site.bat` in aow4_diff_tools sets it to the day it runs
(`sitedate.py`, 2026-12-27). The header is drawn after the
game's world-map HUD (the sheet, `INTERFACEASSETS` atlas 13, comes out of the game with aow4_diff_tools' `hudimages.py`; the copy in the site, `TopBar.png`, went on 2026-12-29), in three bands:
- the game's top strip (`.hud-strip`, `Icons/Interface/HudStrip.jpg`: the sheet's marble on dark teal, a gold line
  under it): the dataset's name ("Silver Seas Dataset") and the "Updated:" date on the left, where the game shows resources; Settings (the
  game's gear icon, `Icons/TML/autocombat.png`; its two settings are `.toggleChip`s), before it Changes (2026-12-27, to [the changes page](#changes-page), the
  game's icon for mods, `Icons/TML/mod.png`), and Donate (to `HTML/Donate.html`,
  which links to Buy Me a Coffee) on the right, as the game's info and settings buttons. On a computer (over 800px) it
  stays at the window's top as the page scrolls, as the game's top bar does, so Settings is always at hand (2026-11-09):
  fixed, with `.header-img` keeping its room, so nothing below moves. What sticks to the window's top stops below it,
  with the page's 8px margin between, as at the window's sides (`--sticky-top`: `--hud-strip-height`, 36px, plus 8px;
  0 on a phone): the Units and Tomes sidebar `.w3-bar`, and `scroll-padding-top`. The layers
  over the page: the menu 1000 (a hovered item 1001), the strip 1002, the Faction Creator's and Hero Builder's
  pick-lists (`.selectionsHolder`) 1003, tooltips 1004 (`--tooltip-z`; were 1000, 999 for the pick-lists), and a
  tooltip opened from another one level higher each (`OpenStackedTooltip`, `tooltips.js`: was 1000 + its level, which
  put it under the tooltip it opened from once those were at 1004);
- the banner (`--banner-height`, 100px): the title on the picture, which darkens towards the menu, and under it the
  current DLC's logo, as upstream shows it (`.dlc-logo`, `Icons/Text/SilverSeasLogo.png`, 250px wide, 170px on a phone).
  The banner was 80px with the title alone; at 100px the tallest page that fit a 1260px-high window still does
  (Culture Tomes, 1245px with a subculture's tome). Change the logo with the
  dataset's name when a new DLC comes out;
- the menu on the game's stone bar (`Icons/Interface/HudStoneBar.png`: the sheet's bar with its gem at both ends), its
  labels in the game's Header font; the dropdowns on the cards' panel, a group (Culture ▸) in gold, a page in blue.
  The stylesheet gives these colours: upstream's inline `style="color: burlywood"` on the groups and `coral` on Search
  are removed from `header.html`.
  Every menu item is a round medallion in one frame, the world-map HUD's Research/Empire frame
  (`ResearchButton_Frame`, from the game's TopBar atlas: `INTERFACEASSETS` atlas 13, exported with aow4_diff_tools'
  `hudimages.py export`), 44px and centred on the stone, the frame 86% of the image. In `Icons/Interface/Header/`:
  - `TomesHudIcon.png`, `SpellsHudIcon.png`, `EmpireHudIcon.png` and `ForgeHudIcon.png` (Builds/Planners) are the HUD's
    own Research, Spells, Empire and Item Forge buttons: their picture and glass from the same atlas, the picture
    enlarged 25% so the glyph is as big as the others'. Upstream: `TomesIcon.png`, `SpellsIcon.png`, the grey
    `EmpireIcon.png` and the info "i".
  - `HeroesIcon.png` (upstream: `HeroIcon.png`) is the HUD's own Heroes button in its normal state,
    `TopBar_Heroes_DEFAULT` (72px, from the same atlas), rebuilt to the others' glyph size: its glass with the helmet
    painted out, inside the shared frame, and the game's sharper helmet `RadialMenu_Heroes` smaller on it, coloured
    with the default icon's grey-to-teal gradient.
    `SearchIcon.png` (upstream: the light green `search.png`) is a teal-green glass with `Icons/TML/inspect.png`.
  - `UnitsIcon.png`, `WorldMapIcon.png` and `AbilitiesIcon.png` (upstream: the Tome Units star, the Structures hammer
    and the ability diamond) are the game's `unit`, `province` and `casttactical` text icons (`Icons/TML/`) in the
    medallions' beige, on a blank dark sphere made from the site's other medallions.
  Each glyph Evolved draws is centred in its sphere; the four HUD buttons keep the game's own placement.
  The dropdowns' icons are a little larger than upstream's (art about 18px): a 33px image (32px on a phone) with the art
  24px, in 30px rows in a 210px panel with a thin grey line (`#555`; black vanished against the dark page), not upstream's 9-slice border and its thick grey bars.
  `header.html` takes them from `Icons/Interface/DropdownIcons/`, copies of the originals with their art trimmed, scaled
  to 93px and centred in 128px, as the originals' art fills 72-100% of theirs. Solid ones (a tome's disc: over 72% of
  their box opaque) are 85px, 22px on screen, as they look bigger than a glyph; those with a ring like the buttons'
  (`CultureUnitsIcon`, `TomeUnitsIcon`, `WildlifeUnitsIcon`, `ItemForge`) 104px. A new menu icon needs such a copy. The originals went from the site on 2026-12-29 (git has them).
  The home page's cards show the same pictures, all 32px (2026-12-04): the affinity discs, the DLC logos, Siege
  Projects' and Province Impr.'s were 23-24px by a rule from before these copies (when they filled their squares),
  so the discs, already made smaller here, stood smallest of all. The cultures' medallions (and Tome Form's) are 38px
  there, as their dark rims fade into the card and their figures are dark: at 32px they stood smaller than the rest.
  Since 2026-12-25 (the maintainer: "there's room to increase the icon and text size a bit more, as things are
  sometimes hard to read or click on", the menu cards only) 35px and the medallions 41px, the names 17.5px (were 16),
  the headings 17.5px with 77px icons (16, 70), 6.5px between rows (5); the grid is up to 1300px wide (1200) with
  columns of at least 267px, a card 257px, where Secrets of the Archmages still fits on one line: four cards to a row
  from about 1150px, three from about 860, two from about 570 (checked in Edge from 360 to 1720px: no name wraps,
  nothing scrolls sideways). The same day they were 19px with 38px icons (45px medallions, 84px heading icons, 8px
  between rows), which was too much (the maintainer: "let's go with roughly half of it instead").
  `ItemForge.png` is the HUD's own button, `TopBar_ItemForge_DEFAULT`. The rest of the Heroes menu is the game's own
  art for each kind of page, not one item's or skill's icon (were the TML item chest, Ascended Artificer, Challenger,
  Eldritch Governor and Piercing Shot):
  - `HeroEquipment.png` and `HeroSkills.png` (Skill List) are the hero panel's Equipment and Skills buttons
    (`Inventory_All_DEFAULT`, `Inventory_LevelUp_DEFAULT`; 70px, ringed: 104px).
  - `Ascension.png` is the crown of the Pantheon's Ascend button (`AscensionButton_Default`), since hero Ascensions
    are Pantheon skills. The game draws it half transparent in a dark bronze, so it is made opaque and recoloured to
    the beige of the two glyphs below it.
  - `Ambitions.png` is the Ambition Reward property's star (`UnitProperties_AmbitionReward`, Gameplay_Icons.clb).
  - `Governance.png` is the Governor property's castle (`UnitProperties_Governance`). Both are 64px sources.
  The UI atlases are packed by outline, so the box `hudimages.py export` cuts catches its neighbours' edges. These
  were masked to the margins the box's record holds (fields 14 and 15: each side's, as minus twice its fraction of
  the box), and the pieces left hugging the box's edge were removed. The Skill List's `SignatureSkill.png` was cut the
  same way.
  The Empire menu's are made the same way, where the game has art for the kind of page (were the Info "i", Mark of the
  Owl, the Adaptable trait and a blue secret scroll):
  - `Pantheon.png` and `Artifacts.png` are the game's text icons for the Pantheon (`[pantheon/]`, the laurel) and
    for Artifacts (the Artifact concept's own icon, the vase), 64px, as glyphs (93px).
  - The game has no icon for destiny or faction traits. `DestinyTraits.png` is a destiny mark whole
    (`RacialDestinyTrait_MarkofOwl`, Gameplay_Icons.clb, 256px), at 108px as its circle is a thin frame (112 by the
    title); `FactionTraits.png` is the faction creator's Human form (`Form_Human`), ringed (104px).
  The Abilities menu's are the combat unit panel's own art for each kind (were Scrap Hermit's Acid Spray, Accursed Body
  and Wet; 2026-11-18), cut as above (`hudimages.py export`, the shape kept without its neighbours' scraps):
  - `ActiveAbilities.png` is an active ability's slot, the diamond (`Active_Default`, `TCUnitPanel.xaml`), its glass
    lightened 30%, with the game's action point (`Icons/TML/actionpoint.png`) in it, as an ability costs one; ringed
    (104px).
  - `Passives.png` is a passive's slot, the circle (`Passive_DEFAULT`), lightened 60%, with the empty action point
    (`actionpointempty`, lightened to show on the glass): a passive costs none. The game's ring is notched, in
    segments of a bronze that lightened from peach to olive, and read as broken at 20px and 40px, so it is redrawn
    whole, 3.5px round the glass's black rim, in the diamond's gold (`#C0A261`, the average of its frame; 2026-11-19).
  - `StatusEffects.png` is the unit banner's two arrows for a status effect, the green one up over the red one down
    (`Warning_Positive`, `Warning_Negative`, `TCUnitBanner.xaml`; the text icons `<warningpositive>` and
    `<warningnegative>` are the same arrows), as a glyph (93px; 104px by the title).
  The "Updated:" date is 14px (11px on a phone), a size under the dataset's name; both have a hard shadow, as a soft
  one blurs the Header font's thin lowercase.
No Other Database dropdown: Evolved keeps no other databases. On a phone the strip holds just the dataset and date,
and Changes, Settings and Donate are at the foot of the ☰ menu, a drawer on the cards' panel.

`Style/style.css`: on desktop (wider than 800px) the menu bar wraps onto a second line when the window is too narrow
for it (a second stone bar), and the header grows to fit, instead of the menu forcing a page-wide scrollbar. Its items are centred. The empty `#menuExtras` item (Settings and Donate's place in the ☰ menu) is hidden on desktop.
The page body (`.w3-container`: sidebar and content) is at most 1600px wide and centred, so on an ultrawide screen
the sidebar stays beside the content; a page with a sidebar 1620px (`calc(1120px + 2 * var(--sidebar-width))`), so
its middle column is as wide as at 1600px with the 240px sidebar and a unit's card stands as far from the list as
before (122px, from a 1620px window up). Phones keep the ☰ menu.

The left sidebar (`#buttonHolder`) is 250px wide on every page (`--sidebar-width` in `Style/style.css`; upstream: 200px,
240px on the Tome Units pages; Evolved's 240px until 2026-12-18, the maintainer: when a list scrolls its 10px scrollbar
takes that much from every name, and "Aspirant Knight" with its mount and sub-culture icons was cut short). 285px, where
every unit's name fits and 7 tome names wrap instead of 52 (38 at 250px), was tried the same day and was too wide (the
maintainer). The tome page's book, centred under the page's title, follows it (`Style/spellbook.css`). A
page with a sidebar has `class="w3-container sidebarPage"`, a grid: the title (`.textblocktitle`, as high as its text or icons, 16px above what follows)
across the top, then in the middle column any filter box, sort buttons, subculture picker or Search form (`.pageHead`)
above the cards (`#dataHolder`), and the sidebar on the left, level with the first card. On desktop an empty column as
wide as the sidebar on the right keeps the middle column, and so the title, filters and cards, centred on the page.
Unit cards and a tome's cards are centred in it. A tome's cards have less space around and inside their frames and
476px content instead of 500px, with as much space between their two columns as between their rows, and its banner is as wide as they are (1006px instead of 1075px), so it leaves room beside the sidebar, and its icon, lore and initial bonus are one centred row under its name and description
(`templates.html`). Upstream pulled the cards
up beside the sidebar with a negative `margin-top` (in the HTML and set again by `Builder.js` and `lookuputils.js`
whenever the sidebar changed). Those margins are gone, as are the 200px and 250px left margins Search gave its cards.
Search's heading is a `.textblocktitle` like the other pages', and its form is as wide as a unit card. On a subculture
page every subculture's sidebar and cards take the same places in the grid (`.subDiv` is `display: contents`), and
`showSubDiv` clears a subculture's `display` instead of setting `block`. On a phone a subculture picker
(`.subcultureHolder`) wraps onto more rows (2026-12-07): it ran off the screen, Primal's seven 771px wide on a 420px
phone. Pages whose sidebar stays empty keep the old layout.

`Data/Builder.js`: `AddTagIconsForStatusEffects` rebuilds a text's bullet lists (`RebuildBulletLists`) instead of
upstream's two string patches. The game's dump writes a nested list as `<bullet>Outer:<bulletlist></bullet>…</bulletlist>`,
and the patches closed the outer list after the first nested one, so an item after a nested list fell out of its list
(about 110 texts in Spells, Abilities, Tomes and others). It also turns a raw `[bulletlist]`, `[/bulletlist]` or `[bullet/]` into a list
and leaves out empty bullets. The concept tooltip's title is 16px instead of upstream's 20px.

`Data/Builder.js`: a structure card (`showStructure`, every page and Search) and the City Tree show one Description
(`StructureDescription`) instead of upstream's "Full Description" and "Base Income Description". It is the
structure's description, then only those lines of the game's prediction it doesn't say itself (a Town Hall's
+1 Province Annex Range, not Warcamp's "+15 Draft income" or "Grants Warcamp to every Friendly Unit"). A structure
whose Show Prediction is off gets no prediction, as in the game: `Data/GEN/StructurePredictions.json`, which
`citytree.py` writes, lists them (Merchants' Guild, Workers' Guild and 59 more); `dataloader.js` loads it.
Since 2026-12-29 (the maintainer, of the Town Halls: "The cards I find in Search and the ones in the Empire Tree don't match. Both are missing texts the other has")
both take the whole text from one function, `StructureText`: the description, with "Unlocks Tier IV and V Units" first for a Town Hall, the game's help text, then
"Requirements:" and "[Boost] Requirements:". Search's cards lacked the Boost Requirements, the City Tree the units' line. Both also say whose the building is
(`StructureOwner`): its tome, else its culture or sub-culture ("Feudal: Monarchy"), from `StructurePredictions.json`'s `cultures`; and the City Tree shows the units it
unlocks as Search does. The Tomes pages' and wonders' small structure cards (`SbStructureCard`) have the Boost Requirements too. Search shows a card for each building of a name whose text or
owner differs (`returnStructure`: the three Oathsworn Paragon Quarters, both Shrines of Fulfilled Promise), where it showed the first. All 215 buildings of the City
Tree are found in Search with the same card. Three Town Halls no city builds, the plain II to IV every culture has its own in place of, are now in `unobtainable`
(`only_replaced` in `citytree.py`), 43 in all.
Town Hall I and the Throne, the two structures a city starts with, are on the site since later that day (the maintainer: "Throne isn't in the City Tree actually, or
searchable. It's a real structure, but only one City (the Throne City) gets it. It should at least show up in Search."). The dump leaves both out; `citytree.py` writes
them as the dump writes the others (`StructurePredictions.json`'s `starting`: name, picture, text with all the game's tooltip says, no cost) and `AddExtraData`
puts them first in the structure lists, so every page has them: Search finds them ("Throne City" too, the Throne's owner), and the Throne stands in the City
Tree's Fortifications, under the Palisade Walls (the maintainer: "Please move it to Fortifications"; it was the first building of the Wizard's Tower for a few hours), linked to nothing: the
buildings for the Throne City alone say so in their requirements, tomes' as well as the tower's ("There are other structures that state "Can only be built in the
Throne City". For that reason I did not want the Throne to link as a prerequisite"). The City Tree draws both as any building
(`StructureNode`); its own code for Town Hall I's income (`RootNode`) is gone, and both cards read as the game's tooltips do (the
maintainer's screenshots): the walls' line about sieges and +10 Fortification Health on the Throne, then the income in the tooltip's order, then the text. A card without a cost has no "Build Cost:" line.

`Data/Builder.js`: `GetChampionMedalText` finds a unit's Champion medal effect for an ability. Upstream only matched a
medal named after the ability ("Champion Heal"); the Sealbearer's one medal for all three seals ("Champion Seals") has
a "Transference Seal:" section and so on, and each seal now shows its own section. `Data/src/dataloader.js`:
`AddExtraData` gives the three seal abilities the icons the dump leaves out, the game's: the ability plugin of each
sub-culture that makes the seal a Transference, Resonance or Fire Seal names its icon (`UnitExtras.json`'s
`ability_icons`, aow4_diff_tools' unitextras.py, since 2026-12-17 in place of a hand-kept list of the three);
`Icons/UnitIcons/0000049700001064`, `…68` and `…6C.png` are the game's, which the tool writes where one is missing.

`Data/src/dataloader.js`: `RestoreDumpLinks` puts back the links the dump's texts lose. A dump text with the same words
as a text of `all.json` gets that text's links, written as the dump writes them ("inflicts
`<hyperlink>Seal of Transference</hyperlink>`, a link effect that lasts for 3 `<turn></turn> <hyperlink>Turns</hyperlink>`";
about 3,000 links in 1,800 texts, the Paragon abilities' links to Infernal Blaze and the others among them; the spell book's texts too, which are the dump's, so Mark of Tyranny links Cult of Tyranny). An
entry's own `name` stays unlinked; a `name` inside an entry (a trait's effect lines) is relinked.
A link's tags are read in any case, as the game reads them (2026-12-27): Battlefield Looting's and Extracted Essence's
"Unit Tier" ends with `[/Hyperlink]` in all.json and `</Hyperlink>` in the dump, so the site found none of their links
and read "Unit Tier ... Units" as one plain link; the dump's tags are written in lower case as they are relinked.
A link to a concept (one of `concept_tooltips.json`, not a unit's) carries it, on a link the dump has already too:
`<hyperlink data-global="GLOBAL.SpellOverchargeConcept">Overcharge</hyperlink>`, and `AddTagIconsForStatusEffects` opens
that concept first, as it does for a link of all.json. Before (until 2026-11-12) a dump's link was looked up by its
words, so Overcharge Cast's "Grant your Spells Overcharge" and the Wizard King rituals' "become Overcharged" opened the
Overcharge ability and the Overcharged status, not Overcharged Spell. Of about 19,800 such links, 185 open another
tooltip now, each the game's: Defense Mode, First Strike, Control Loss Immunity and Hero their concepts (the same
words), Souls, Tomes, Wizard Kings and Affinities their game concepts, not the lore ones, "War" War, not an Umbral
Dwelling's, a Bounty the Ruler's quest, not the Bounty ability, Rising Fury its animal's, Magic Strike its concept, and
Evasion as a bonus in % ("+10% Evasion": hero skills, Living Shadows, Leafskin) its concept, not the status that stacks.
Moon and Shadow's "Gain 3 Evasion" is stacks of the status, which the game links to the concept too: `SITE_LINKS` in
`alltexts.py` links it to the status (`GLOBAL.PROPERTIES.EVASION`, as Observe's).

`Data/GEN/LinkedAbilities.json` (`abilities.py` in aow4_diff_tools) holds the abilities the game's texts link to that
the dump leaves out, as no unit has them from the start (Infernal Blaze, Sprint, Fire Bomb: 68), and two unit
enchantments give that it has no copy of (Staves of Mending's Mending Touch, Tuning Kits' Overcharge), in `Abilities.json`'s
format, with the DataStoreTags texts link them by (`tags`); their icons are in `Icons/UnitIcons`. `dataloader.js` adds them to the abilities. The dump's texts lose their
links ("The Fire Bomb ability"), so they are linked wherever their name stands, as the dump's abilities are, except
those the game's own texts use as everyday words ("Renew your oath", "Priceless Possession"), marked `linkedOnly`:
linked only where a text links them. So are the dump's active abilities named by one word that the game's texts use
unlinked: they are verbs there ("Heal 10 Hit Points", "Restore all Hit Points", "Convert your people"), and the game
links Restore only where it means the ability ("Gains the Restore ability"). About 50 of them (Heal, Restore, Convert,
Revive, Smite, Curse, Chaos...); a name a passive has too (Fury) keeps its links, as do statuses (Bleeding, Burning).
Seven share their name with a passive of the dump: the Seamare's and Sand Scorpion's Water Shift and Sand Shift passives
give the Water Shift and Sand Shift abilities ("Move to target hex"), and the Fire, Frost and Necro Hex, Arcfire Weapons and
Channel Power abilities give a passive of their own name. `abilities.py` skips only a name the dump has as an active
ability. A link to one of these (`abilityLinkSlugs`, from `GLOBAL.PROPERTIES.<tag>`) carries its slug, as its name alone
opens the dump's passive: `RestoreDumpLinks` writes it `<hyperlink data-slug="00000497000044D9">Water Shift</hyperlink>`,
and a link of all.json's the same way; `AddTagIconsForStatusEffects` hands the slug to the tooltip. Before, the passive's
"Unit gains Water Shift" linked the passive itself.
Upstream's `Data/GEN/ExtraToolTips.json`, twelve tooltips typed by hand (Expert Channeling, Mindrend, Manipulator, the
three Hexes...), is gone (2026-12-29): the texts' links to those names open the game's own (`concept_tooltips.json`, which
`alltexts.py` left out while the file had them), and the Hexes and Arcfire Weapons are among the abilities above.
`Data/Builder.js`: a link to an ability a unit uses opens its own tooltip (damage, accuracy, actions, requisites), as
in the game, not only its description; a game text's link to an ability with no concept tooltip opens the ability.
Ability names in plain text are linked in one pass, the longest first, outside the links a text already has, so no
link is made inside another ("Mana Drained" is one link, with no "Drained" link in it; "Chaos Affinity" no Chaos one).
A requisite is matched by its words, so Melee, Missile and Magic get their colors and icons whether written as the
dump writes them (`<hyperlink>Melee</hyperlink>`) or as `all.json` does.
An ability's icon tag is its name in lower case, spaces as underscores (`buildAbilityTagCache`): Hyper-Awareness's is
`<hyper-awareness>`, which `icons.css` styled as `hyperawareness`, with a file that wasn't there; since 2026-12-04 it has
its status badge (`UnitIcons/0000049700002A38.png`, as Distracted's, which it counters), not the passive's bare eye.
Its `watchful` rule went: no ability is named Watchful (a form trait is), so nothing made that tag.
An ability's or status's tooltip has its icon centred on its name, a space after it, as a concept's
(`createStatusEffectTooltip`, 2026-12-04): on the name's baseline it stood high.
A link that starts with an icon (the game's "<flank></flank> Flanking", about 2,500 of them: Hit Points, Experience,
Accuracy...) had the space after it underlined: the icon has a gap of its own instead (`LinkIconGaps`, the last step
of `AddTagIconsForStatusEffects`, and `.link-icon`, 0.25em), as one the game wrote with none has ("<crit></crit>Critical
Hit Chance", Range and Allegiance stood against their words; 2026-12-04). An ability's link keeps its own gap.
A number set against the icon of the word after it gets a space there too (2026-12-28, the maintainer: "Mark of the Dove
and Butcher have no space between their +10/-10 and the alignment icon"): the game writes "+10<reputation8></reputation8>
Alignment" so in some 350 texts (nearly all of the Governance page's, many hero skills'), with a space in thousands. An
amount alone, as a cost's "50<gold></gold> 20<mana></mana>", stays as it is.
A concept tooltip with an `image` (a property, structure, special operation... the link names) shows that icon by its
title. A link to a Province Improvement or City Structure (`GLOBAL.STRUCTURE_UPGRADES.…`) opens the structure's own card
(`StructureTooltip`); in a tooltip the card's build cost sits below its description.
A link never opens the text it stands in (`LinksElsewhere`, at the end of `AddTagIconsForStatusEffects`). Ability names
being linked wherever they stand, a status effect's own name in its text linked itself: Strengthened's "Strengthened
counters Weakened", Burning, Chilled, Flying, Dragon and 50-odd more. A link whose tooltip has the words of its text, or
nearly (word order kept, 80%) with the name of what the text is of (an ability, concept, spell or all.json entry), opens
another of that name with other words, else shows its words unlinked, as the game does. So a hero skill's "Gain Frost
Hex" opens the Frost Hex its enemies get (20% chance of becoming Frozen), not the casting ability of the same words that
`findBy`'s name lookup gives (its lookup map keeps the last of a name, `LinkedAbilities.json`'s; left as it is, units and
spells rely on it); Fire Hex, Necro Hex, Arcfire Weapons and Volatile Summon the same. One link of the game's own goes:
the Tooltip concept's tutorial text links itself ("you can string together tooltips endlessly").
`checktooltips.py` in aow4_diff_tools runs every text the site holds through this in Edge and lists the links whose
tooltip still repeats its text: none on 2026-11-04 (121 before).
The World Map pages' game texts keep the game's links only (`WmGameText` in `Data/worldmap.js`, `onlyGameLinks`;
2026-12-25, the maintainer: "Yes, make that change and keep the name lists linked"): their links are all in the text, so
an ability's name in plain words stays a word. Rendering every text on those pages with and without the plain-text step
(Edge, every tab, every Ancient Wonders story opened) found 152 names linked only by it: 112 wrong, a word in a name or
an ordinary word ("Tower" in the Fractured Tower and the Lost Wizard Tower, 23; "Legion" in The Last Legion, 14; the
Withered Tree, 13; "Fey", 11; the Entwined Thralls, 9; "Dragon", "Empower", "Rally"...), 23 meaning what they link but
with no link in the game ("Undead units", "Mana Starved creatures", "the Gorgon's Curse"), and 17 lists of names. Nothing
else in a text changes. Kept linked: a name the site lists (`WmNameLink`): an Ancient Wonders choice's "Gains Stunned"
(8 names), a Free City's hero class. Not changed: `WmMarkup`, which the Spells, Heroes, Empire, Abilities and Builds
pages use, so the other menus' cards on a World Map page keep their links (Conjure Pirate Captain's class chips, a House
Trade's tome skill card). The City Tree's tooltips (the page's own code, `HTML/CityTrees.html`) keep the game's links
only too (2026-12-25, the maintainer: "Yes, the City Tree's two links should be fixed as well"): with every culture and
sub-culture, Elder Vampire on, three were the plain-text step's, "Bolstering" in the Bolstering Matrix and "Spider" in
the Tunneling Spider Den (wrong), and "Undead units drafted in this city" (no link in the game).
The hero item, hero skill, spell and tome skill cards (a House Trade's on hover, and the same cards on their own pages and
in Search) keep the game's links only where the site has the game's own text (2026-12-26, the maintainer: "Yes, do all
three, then push.", after the House Trades' cards linked words the game doesn't): `WmCardText` in `Data/worldmap.js`,
for the card's text (`SbCard`, `HbCard` with `gameText`), a passive's (`HbAbility`) and an ability's text and effects
(`GetAbilityToolTip`'s `gameText`). A dump text whose words `RestoreDumpLinks` found in all.json, with links or without,
and whose links it put back (all of them), is in `knownGameTexts` (`Data/src/dataloader.js`); it is shown as
`WmGameText` (Water Orb's "Single Melee Strike." links nothing, where Melee Strike was; Construct Pirate Cove links
Infestation alone, not the Pirate Cove). A text the game hasn't word for word (a value the dump writes otherwise) keeps the
site's links by name, as the dump drops many of the game's ("Base attacks inflict Wet.", Infusions: 51 such links on
2026-12-26) and none could come back without them. Also: the tomes an Ascension needs aren't through `WmMarkup`, as a
spell's sources aren't ("Tome of the Fey" linked Fey); an item's wearers ("Dragon Lord only") are `WmGameText` ("Dragon"
was a link). Kept: the name lists (class chips, an infusion's unlock line, requirements). The Item Forge, Ambitions and
Governance cards followed the same day (the maintainer: "Yes, switch those three to the game's links"): an infusion's text
and its abilities', an ambition's text, goals and rewards, a governor's levels, with their cards wherever they show
(Search, the Abilities page's infusions, Builds' ambitions, the Pantheon tree's infusions, a link to one governor's card,
`?governance=<id>`). Six
links went, none the game has: Spider in Spawn Hatchling's summon, Umbral Demon in Summon Umbral Demon's, Melee Strike in
Assassin's Strike ("Single Melee Strike."), Condemned in Inflict Condemned ("Base attacks inflict Condemned."), Fey and
Evolve in Shepherd's goals. Of the texts, the site has the game's for 238 of the 390 infusions (the weapon damage infusions'
"Change damage to mixed ..." aren't word for word), all 22 ambitions, 44 goals and 76 governor levels, and 16 of the 20
ambition rewards (Demolitionist's and Intimidating's are `heroskills.py`'s); the rest keep the links by name. A governor's
opening line, the site's copy of the game's words ("While Governor, the governed city gains benefits based on the Renown
level of this Hero:", which the game writes with no link), is `WmGameText` (`HbCard`'s `markup`); the Renown line under an
ambition's goal is the site's and keeps `WmMarkup`. Not changed: the Empire, Abilities and Builds cards' own texts
(`HbCard` without `gameText`).
A status effect's icon by its name in a text is its tag's rule in `Style/icons.css` (`<bleeding></bleeding>`). Chilled
had none, so it stood bare wherever it's named, as in Afflicted's list among five with icons:
`Icons/StatusEffects/chilled.png` is its ability icon (`0000049700004447`), as upstream's there are (2026-11-09).
Since 2026-12-14 every status effect has its icon by its name, the game's (its ability's, `Icons/UnitIcons/<icon>.png`):
`StatusIconRules` (`Builder.js`, with `buildAbilityTagCache`) writes a rule for each tag from `Data/GEN/StatusEffects.json`,
277 of them, in a `<style id="status-icons">` before `icons.css`, whose rules by hand still won for the 40 names they
covered. Since 2026-12-29 those are the game's too, the same pictures (but Ghostfire's, which was an older one), and
`icons.css` keeps two: Steadfast's badge (its own picture is a bare emblem) and Hyper-Awareness's (its name opens a passive
first); Rally keeps its white text icon. The other 237 stood bare: Remorse
beside Weakened in Willbreaker's list ("When this unit kills..."), Soulbound, Life Steal... A name gets the icon of what it opens:
one that opens an ability or passive of the same name (the Fire Hex a hero casts) has none, as abilities and passives have
none in text; Life Steal and Sniper's Focus, two statuses each with other icons, have the icon of the one their tooltip shows.
Static Charge's rule was `staticcharge`, a tag nothing makes: it is `static_charge`, so its icon shows again.
A status whose picture is a bare emblem in the passives' gold or silver has no icon in text (2026-12-22, the maintainer:
"Charge Resistance does not show an icon in-game and it is too large on the website, which looks off"): Heavy Charge
Strike's "Heavy Charges ignore Charge Resistance" had its gold shield, large and loose on the line where Frozen's and
Burning's badges have a dark disc each. `StatusEffects.json`'s `emblem` (aow4_diff_tools' statuseffects.py, by the
picture's colours: under 3% of its pixels in another colour than its gold, where the badges' teal rings and coloured
squares, hexagons and pictures have 4.5% and more) marks 73 statuses (62 pictures): Charge Resistance, Holy Aura, Control
Loss Immunity, Zeal, Life Steal, Natural Regeneration, Aimed, the Spirit Summons, Elemental Infusion's gold coin...
`icons.css`'s own badges stay (Steadfast's and Hyper-Awareness's, each a dark disc).
An affinity's icon in text (`<order>`, `<shadow>`, `<chaos>`...) is no wider than 22px (2026-12-22, the maintainer, on
Affinity Incarnate: "the Order and Shadow icons are too large. Chaos is also slightly larger"): at their 20px height
Order's sun stood 32px wide, Shadow's eye 29.5 and Chaos's antlers 23, where Astral, Materium and Nature stand 14 to 16,
Order's two and a half times their size. Order and Shadow are now 22px by 14 or 15, Chaos 22 by 19, each with its middle
where a 20px one's is (`top`). 20px was tried: Order's sun looked flattened. The empire affinities' icons (a tome's tier
line's) are other tags, unchanged.
An icon in a tooltip's text stays on the line of the word before it, as the game's (2026-12-22, the maintainer, on
Ghostfire: "a tooltip where it wraps just for an icon. The game seems to wrap sooner"; "I don't want to remove any
icons"): Ghostfire's "Unit sustains 2 Fire Damage and 2 Frost Damage each <hourglass>." broke before the hourglass, which
stood alone at the start of the next line with its full stop; the game breaks before "each", and so does the site.
A browser may break on either side of an icon, with a space or without, and a non-breaking space doesn't stop it, so
`GlueTextIcons` (Builder.js) puts each icon in a span that doesn't break (`.icon-glue`) with the word before it and the
space between ("each ", "2", a highlighted "+2"), the punctuation after it, and a status effect's name after its icon
(the site's icons before a status's name, in its link: Sleet Storm's Chilled and Wet). The words of a link or name in
it still break between them (`.icon-glue > *`), and a link in it opens its tooltip as before. In an ability's
description and effects, a passive's, a status effect's and a concept's tooltip, and a Hero Builder skill's text
(`SkillTooltipHtml`). Of 3,078 tooltips opened, none runs past its edge.
A game link by a status's name has its icon only where it names the status (`StatusLinkNamesOther`, 2026-12-17), by
the tags the game links it by (`StatusEffects.json`'s `tags`, aow4_diff_tools' statuseffects.py: its property's, those
inside it and its descriptions', and those of a group that holds nothing it doesn't, Hyper-Awareness's passive):
Vision of Destiny's "All owned units gain Mark of Shadow" links the auto spell the units keep
(`PROPHECY_MARK_OF_SHADOW_AUTOSPELL`), which gives them the Mark of Shadow status, Slippery and Flanker for a turn, when
an enemy dies; it had the status's 30px icon, as the other Marks, no statuses, have none, and the game shows none on
any link (the maintainer). So too the links to Holy Aura's enchantment, the Umbral Mistress's Fury ability, Command:
Retreat's skill, Visions of Woe's spell, Inexorable Cast's and Reckless Rage's abilities, Whiteout's weather and Stalwart's
Fearless: 11 links in the game's texts (`processConceptHyperlinks` passes the link's target as `data-key`) and 5 in the
dump's (`gameLinkTargets`). A link's tag often isn't the status's group's: Stunned's texts link `STUNNED`, the paralysis inside
`STUNNED_GROUP`, and keep the icon.
Highlight Numbers (Settings) changes what is shown when it's switched: `AddTagIconsForStatusEffects` puts a text's
numbers in `span.number-highlight` whether it's on or not, and `CheckBoxTooltips` puts the class `highlight-numbers` on
the page, which colours them gold in brackets (`style.css`). Upstream wrapped them only with it on, brackets in the
text, so the switch changed nothing on a page until it was reloaded (2026-11-09).

`Data/src/tooltips.js`: with Selectable Tooltips on, a link inside a tooltip opens a new tooltip on top (as the game
does), the ones under it stay; each closes once the mouse is on neither it, one above it, nor the link that opened it.
Upstream had two boxes, the second replaced each time. Concept and status effect tooltips keep their links for this.
A selectable tooltip overlaps the bottom 2px of what it is for (`PlaceBelow`, gap -2; upstream left 3px between): moving
the mouse down to it across a list (a unit's abilities) crossed the next entry in that gap, whose tooltip replaced it and
went below that entry. A spell card in a tooltip (an artifact's spells, the Faction Creator's traits) loses the
template's empty affected-types row, whose -6px margin made the text 6px too tall and gave every trait a scroll bar,
and its 500px name and cost rows take the tooltip's width (`style.css`, `.tooltiptextnew`).
A tooltip that grows after it is placed, as its pictures load, is moved back where it now runs off the screen
(`tooltipGrowth`, a ResizeObserver on the two base tooltips; 2026-12-20: a tome medallion's six cards grew 64px and ran
past the window's foot), and the screen is the window less its scroll bars (`ViewportSize`: `innerWidth` counts the
page's, so a tooltip at the right edge went under it and the page scrolled sideways). A tome medallion with more than
two cards (Pirate Bond's Conjure Pirate Captain, the Architect's Conjure Elemental: six each) shows them three to a
row, two in a window under 1340px, one on a phone (`.sb-tip-grid`, `SbTomeMedallions`; the maintainer, 2026-12-20),
as tall as the window: one under another they ran far past it.

Secret spells are always shown: the Show Secret Spells setting, its blur ("Click to reveal") and the "???" unit names
are removed (`checkSecretSpell`, `secretSpellsList`).

### English only

Evolved is exported in English only, so the other languages are removed:

- `Data/DE`, `ES`, `FR`, `JA`, `KO`, `PL`, `RU` and `ZH` are deleted.
- `HTML/header.html`: the language dropdown (`<select id="languageSelect">`) is removed.
- `Data/Builder.js`: the `languageSelect` lookup is removed.
- `Data/src/settings.js`: `CheckBoxTooltips` and `SwitchToBeta` no longer save `language`.
- `Data/src/dataloader.js`: `CheckData` no longer saves a `language` default. `LocalizeUI` and the menu labels it read
  (`Data/EN/UI.json`, `Data/GEN/UI.json`) are deleted: they only translated the menu, and in English every label was
  the menu's own text. `index.html` no longer calls it. `GetAllData` downloads the English files once for both the
  English and the "localized" sets (`fetchJsonTexts`), reading each twice, as `AddExtraData` changes the two apart;
  upstream fetched every file twice at once, about 14 MB more on a first visit. `all.json` and `concept_tooltips.json`,
  which nothing changes, are read once for both (see Loading).

### One dataset

The website's own dump in `Data/EN` is of the game the mod is played on, a beta when there is one (the Manta beta until
it went live with the Silver Seas DLC on 2026-11-03), so there is no switch to upstream's `Data/BETA`, which is deleted:

- `HTML/header.html`: upstream's "Switch To … Beta Dataset" checkbox is replaced by a plain notice on the left of the top strip (`.hud-facts`), "Silver Seas Dataset". Update the name in it when the game's version or beta changes, and its `data-dataset` ("Silver Seas"), which the Builds List records with each build (see Builds/Planners pages).
- `Data/Builder.js`: the `showBetaTooltip` lookup is removed.
- `Data/src/settings.js`: `showBeta` is no longer saved and `SwitchToBeta()` is removed.
- `Data/src/dataloader.js`: `CheckData` always calls `GetAllData("EN")`, even if a visitor's browser still has `showBeta` saved, and `GetAllData` has no `Data/BETA` path (2026-12-04).

### Loading

Every page loads the site's scripts and all its data, makes the data ready (`AddExtraData`), then draws itself. Two passes
made that faster, each page's data and markup checked the same before and after. The first, 2026-11-26:

- `Data/Init.js`: the seven scripts (`SITE_SCRIPTS`) are downloaded all at once with the header, as `Init.js` runs
  (`<link rel="preload">`), and run in their order once the header is in (`async = false`; `Builder.js` reads its
  settings boxes as it runs). They were asked for one after another, each when the one before had run, and never came
  from the browser's cache: `jQuery.getScript` gives each a new address every time (`?_=<time>`), about 0.46 MB on every
  page. Now they are cached as the rest of the site is (on GitHub Pages for 10 minutes, so a page may run the previous
  scripts for up to 10 minutes after a push, as it may the previous data and styles).
- `Data/src/dataloader.js`: the data is asked for as soon as `dataloader.js` has run (`StartData`), not once the last
  script has; `CheckData` waits for it (`dataChecked` says it has run, as `jsonSiegeProjects` did).
- `RestoreDumpLinks` makes its lookup of `all.json`'s linked texts once (its three calls read the same `all.json`) and
  relinks each text once (`relinkedBy`): the two sets of dumps hold the same texts, many more than once (Melee Strike
  312 times). `AddExtraData` went from about 0.25s to 0.13s.
- `Data/Builder.js`: a link's tooltip (status effect, unit, concept, structure: `HandleExtraTooltips`) is made when it
  is first opened (`LazyTooltip`), not every link's at once two seconds after the page loaded: 0.28s on Active
  Abilities, a long pause on every page of many cards. A tooltip is shown by its HTML (`TurnOnTooltip`,
  `OpenStackedTooltip`), so the made-later one shows the same, as compared for every kind of link.
- An ability picture is checked for filling its square (`ClipOpaqueAbilityIcon`) off the page's thread: decoded and
  made small by `createImageBitmap`, not drawn on a canvas (0.1s of a page of cards). Both ways pick the same pictures,
  8 of the 3,152 the browser reads. The first time one of them shows, it is clipped a moment after it appears.

The second, 2026-12-29 (the maintainer: "Let's ensure everything loads correctly (and speedily). Make sure that nothing is
slowed down by errors or bits of code that go nowhere."): all 119 addresses opened and their tabs clicked gave no script
error, warning or missing file, before and after.

- One data set. The "localized" names (`jsonUnitsLocalized`...) are the English ones themselves: the site has one language,
  and the two sets, parsed and made ready apart, were equal on every page. A page showing texts in another language would
  need `GetAllData` to read `textsLocal` again (it does when given another folder than EN).
- A Units or Tomes page draws a card when it is opened (`DrawCard`; `SetButtonsAndDivs` gives each div its `drawCard`), not
  its whole list to show one: Animals drew 88. ☰'s list and Search's units, all shown, are drawn a few at a time
  (`DrawCards`), the first at once; the page used to stand still until the last (Search "heal" 1.5s). Code that looks for a
  card in the page must open it first.
- A link's tooltip works as soon as the page is drawn: `Init.js` calls `HandleExtraTooltips` after `CheckData`, `DrawCard`
  for its card, Search after a search. It was two seconds later; `Init.js` still makes that pass, for what a page
  draws after a wait of its own. `LazyTooltip` wires an element once a kind, so a second pass adds nothing.
- Pictures load when they come near the screen (`LazyImages`, called in the same run of code as their src): Happenings,
  Landmarks, Infestations, Ancient Wonders, Magic Materials, Realm Traits, the City Tree and Search asked for every tab's
  at once (Happenings 32 MB, the City Tree 34 MB).
- A data file that fails is asked for twice more (`fetchAgain`); if it still doesn't come, the page says so instead of
  staying empty.
- `all.json` is asked for with the scripts (`rel="preload"`), not once `dataloader.js` has run.
- jQuery is gone (102 pages loaded it, some twice; only Search used it), as are the functions, cases and styles nothing
  used and `Style/NUMBER.ttf`, a copy of `HEADER.ttf`.

On the local server, until drawn: Animals 1.04s to 0.38s, Feudal 0.64s to 0.39s, Active Abilities 0.90s to 0.72s, the home
page 0.35s to 0.33s. Left as they are: a page's own cards (Active Abilities, Passives, Hero Equipment and Skill List draw
0.3-0.5s of cards, every tab's, as their search works across tabs), the Builds List's wait for its store (1.5-2.4s, Google
Apps Script), `all.json`'s size (1.7 MB as sent) and the pictures' (tome icons are 512px, shown at 22-167px).

Google Analytics is gone from every page (2026-12-29, the maintainer: "Yes, remove Google Analytics"): its id was
upstream's, so it counted the visits in that site's account. A page taken from upstream has it at its top (`gtag`): leave
it out.

### City Tree

`HTML/CityTrees.html` is Evolved's own page, replacing upstream's (same URL and menu link):

- The links between buildings come from `Data/GEN/CityTreeLinks.json`, which `citytree.py` in aow4_diff_tools generates from the live game plus the mod.
  It holds only resids, keys and text ids; names, icons, costs and texts come from `Data/EN/StructureUpgrades.json`, `Tomes.json` and `all.json`.
- One culture and sub-culture at a time, with toggles for the Elder Vampire's castle and tome buildings. The cultures are a row
  of emblems (`.iconPicker`), the sub-cultures the units pages' picker (`.subcultureHolder`), the toggles `.toggleChip`s; the
  first and last are shared classes in `Style/style.css`. The title names the culture ("Feudal City Tree").
- Upstream's `HTML/CityTest.html`, `HTML/CityTreesNew.html` and `Data/GEN/CityTree.json` are deleted, as is the `CityTree.json` / `jsonCityTreeNodes` pair in `Data/src/dataloader.js`.
- What `citytree.py` used to tell by names it reads from the game (2026-12-23, the maintainer: "Let's move on to the City Tree"), and the tree is the same: the Affinity row is the throne's buildings that need an Affinity (their Required Hero Attribute, one whose Requisites hold Affinity Requisite: the Bolstering Matrices and Amplifier Lenses; was three building names); the Elder Vampire's buildings are those a ruler type puts in place of the Wizard's Tower's (a `THeroMainType`'s StructureUpgradeReplacementList, the Elder Vampire's and the Vampire Hybrid's: Foundation, Chambers, High Halls, Apex...) and those a ruler template's Side Properties unlock (Vampire Castle - Side Unlock: Desecration Chambers, Laboratory), the Wizard's Tower's those they replace (were the names "Vampire Castle" and "Wizard's Tower" and the Thrones of Blood pack); a sub-culture's own buildings are those unlocked by the player property its giver gives (its Unlock Property: Primal's temples, Oathsworn's Paragon Quarters; was its name matched to the game's texts). A culture's and sub-culture's icon is the game's, its giver's (`Icons/UnitIcons/<id>.png`, the art of upstream's `Icons/Text` emblems, which `citytree.py` writes for the twelve cultures as `unitextras.py` does the sub-cultures'; was the emblem by key, a hand-kept map for four and none for Oathsworn's, which the page found by name). The sub-cultures stand in the game's order, as the Units menu's culture pages and the faction creation have them (Cult of Tyranny, Monarchy, Cartel, Attunement, Scavengers, Righteousness, Mire Crocodile, Imperial first; was by key). A sub-culture's key, in the address, is its giver's telemetry name as the others' were: Primal's `primal_crocodile` (was `primal_mire_crocodile`...), Oathsworn's `oathsworn_righteousness`, `oathsworn_wisdom` (Harmony) and `oathsworn_bravery` (Strife); an old address opens the culture's first. Checked: with and without the mod, every building's section, row, variant, parents and cultures are as before but for the nine renamed keys; in Edge, Primal, Oathsworn and Dark with Elder Vampire, a Vampire Castle link, every emblem loading, no page errors. Still told by names or packs, not looked into: the outposts, `(Unused)`, Hero Cap and Hut buildings left out by name prefix and the special city types by pack (`SKIP_PACKS`), a tome's or culture's building by its pack's name, City Core by name, the two roots' properties (`ROOTS`), the rows' families (`LINES`), and the page's row and affinity labels.
- Later that day (the maintainer: "Do all six, starting with the left-off buildings") `citytree.py` stopped telling by names and packs, and the tree is the same with and without the mod but for one building. What no player can get is left out as Search leaves it out (`unobtainable`: the Hero Cap buildings, the Focus Crystals, Rooms of Recall and Wood Conjurer, the Forager's Market, the "(Unused)" Hero's Quarters, the Outpost Teleporter; were name prefixes and the Unreachable test), and what no city's building list offers (City Core's, found as the city type with a list; was by name): an outpost's Watch Tower, the dwellings' own (Lithorite Walls, Volatile Runes, Sanctuary Expansions, Rift Towers), Vision of Promise's shrines (were left out by their packs). A tome building's tome is the one whose skill gives what it needs (Convent: Tome of Faith's Skill 6, by property id, as each tome has its own "Skill 6 - Player Property"; was its pack's name); a culture's building is on its City Settings, else unlocked by what its giver gives (Affinity Obelisks, Fortified Harbor, Shrine to the Spirits), else needs what only that culture's buildings give (Shrine of the Wargod, Bastion's Barricade, Solar Nexus: their culture's Town Hall III; was its pack's name). The roots are read from the game: Town Hall I is City Core's Starting Upgrades, the Throne the Global Settings' Throne City Upgrade, each keyed by its resid (were `town_hall_i_town_center` and `throne`; the page finds the city's by its `section`), and Town Hall I's card has the game's icon (`Icons/UpgradeIcons/000003AD00002DC7.png`, CityUpgrades_GenericCity_TownCenter: a grey castle under clouds; upstream's `Icons/ExtraIcons/town_hall_i_town_center.png` was another picture, deleted 2026-12-25 as nothing used it). The one building more: the Architects' Affinity Effigies, a city building built again and again once a province holds a Monument IV, which the Archon Prophecy pack's rule had kept off; it stands in their Special row from Town Hall I, with the game's texts (its Requirement Description is empty). Its parent is Town Hall I (the maintainer, 2026-12-23: "Monuments do not appear in the City Tree, nor should they. They are SPIs"): what only a province improvement grants makes no link in the tree; the data had named the six Monument IVs, which the page passed over. Checked: with and without the mod, every other building's section, row, tome, variant, parents and cultures as before; in Edge, all twelve cultures with Town Hall I's icon and no broken image, the Effigies only for the Architects and at `#building=affinity_effigies`, a tome link (Convent), no page errors.
- The city's rows are the game's upgrade chains ("Tier 1 - Gold", "Tier 2 - Gold"...: `citytree.py`'s `lines`), in the game's order (the maintainer, 2026-12-23, chose it over the site's): those yielding one resource in the resources' Display Order, Food, Production, Draft, Gold, Mana, Knowledge, Stability, then Ocean, Lava and Trade, where City Core's building list has their first (was Gold, Mana, Knowledge, Food, Production, Draft, Ocean, Lava, Stability, Trade). The words and colours stay the site's (the maintainer: "Keep the site's words"), keyed by the resource's icon tag (`structureprod`, `unitprod`, `happiness`) or the structure type the game tags the chain's buildings with (`coastal`, `lava`, `trade_route_upgrade`; were `ocean` and `trade_structure`, from the chain's property name, until later on 2026-12-23); a row the game adds is named by the game's name of the resource it yields (`lines`' `name`, its Name text without the icon), else by its key. A building starting two chains (the Workshop, Militia Barracks...) is in the one whose resource it yields most, Production, as it was. The tome groups' words are the game's, each affinity's short hyperlink text without its icon ("Astral", "Materium"; the maintainer kept the short words), and a tome's affinities are matched by the affinities' own empire tags; the groups keep their order. Checked in Edge: Feudal, Architect, Reaver with Elder Vampire, every building in its row as before, the same tome groups, no page errors.
- Later still on 2026-12-23 (the maintainer: "Let's handle #2", the City Tree's last name rules) `citytree.py` reads no property's name, and the tree is the same, with and without the mod, but for the two row keys above. A building's Town Hall tier is that of the town halls giving what it needs, a town hall being one the game marks a City Tier Upgrade, its tier its Worldmap.Tier tag (were three name patterns, "Tier 2 - Town Hall"...; the culture one missed Mage's Plaza, whose name the game writes in quotes, which changed nothing as the Mystic Spire's own tier is III). A culture's building on its own town hall (Shrine of the Wargod) is one needing what only that culture's town halls give. A fortification is a building with the game's Defense tag (was also two names, which every one of them has). The upgrade chains are found by which building needs what another gives (were the "Tier N - X" names: Stability and Trade link by "Tavern - ID", "Trade Post - ID" properties anyway), and of two requirements on one chain only the further counts (Soul Forge). What a town hall or the Throne gives every city (the culture's units, the walls' siege towers, not unlocks on a card) comes from the same town halls (were the names Town Hall and Throne City). The switched-off buildings (Focus Crystals, Rooms of Recall, Wood Conjurer) are found because nothing gives the property they need, the unused Hero's Quarters only forbidding it (was its name, "Unreachable"); still the same 40 left out with the mod, 38 without. Checked in Edge: Feudal, Architect, Reaver with Elder Vampire, Barbarian, Mystic, every row with its words and colour, no page errors.

### Magic Materials

`HTML/MagicMaterials.html` is Evolved's own page, replacing upstream's (same URL and menu link, `?type=<set key>`), laid out as Ancient Wonders is:

- A tab per set in the game files' order, Plants, Liquids, Ores, Void Stones (2026-12-24, the maintainer: "use the files' order"; it was Ores, Liquids, Plants, Void Stones, typed into `Data/magicmaterials.js`): `magicmaterials.py` writes them so, by id, as the game's data gives the sets no order of its own (its Magic Materials screen orders and colours them in code). The page keeps only their colours, the title bands' (`SET_COLOUR`). Each has its bonus and requirement on top and a large card per material under it: picture, lore, global effect, local income, combat enchantment and infusions. The bonus and requirement are a grid, labels in a row and texts in the next, each row by its text's baseline: an icon in the bonus's first line (Mana's) would push its text below the requirement's.

- Sets, their bonuses and requirements, and each material's texts, local income and combat enchantment come from `Data/GEN/MagicMaterials.json`, which `magicmaterials.py` in aow4_diff_tools generates from the live game plus the mod.
  Pictures come by the material's key, the infusion count from `Data/EN/ItemForgeUpgrades.json`. The combat enchantment's picture is the JSON's `icon`: the site's, named after the enchantment or (an older one) its text id, else the game's icon, written to `Icons/CombatEnchantments/` (as `ancientwonders.py` does). Until 2026-11-12 the page guessed by name and then by text id, so Blood Glass's Parasitic Contamination (`parasitic_infection.png`) asked for a missing `parasitic_contamination.png` first.
- Each material card links to `HTML/Infusions.html?material=<name>`, which picks that material's filter.
- A material's icon (`Icons/WorldStructures/<key>.png`, the game's since 2026-12-28) is 256×208 with its art to the edges; Pale Tidebloom's and Blood Glass's came 256×256 with 26px of nothing above and under it, so at the title's 30px they stood a fifth smaller (the maintainer's screenshot). Cut to 256×208 on 2026-12-17. The title's icon is 25px, as big as a DLC's badge, as the World Map cards' (it was 30px; `.mm-icon`).
- No text over the tabs (until 2026-11-12 the game's tutorial page on Magic Materials, `TUTORIAL@MAGICMATERIALS@PAGE01`, "You have selected a magic material..."; Infestations had a line of its own, not the game's). The game has tutorial texts for few of the World Map and Spells pages (Ancient Wonders, Infestations, Enchantments, Transformations, Special Improvements), written for when they pop up ("You have just researched..."), and concept texts for most but not Cosmic or Oceanic Happenings, Realm Traits or Strategic Spells: no page has one, so they stay alike.
- `Data/Builder.js`: a concept link written as `{<hp></hp>}` shows the concept's own name ("Hit Point"), on every page.
- `Data/Builder.js`: an ability's notes in its tooltip have their links as the game's (`GetAbilityToolTip`, 2026-11-24,
  the maintainer): "Affected by Line of Sight rules" (445 abilities) and "Cannot be used when within an enemy Zone of
  Control" (710) open those concepts, which no page showed; the dump's `<hyperlink>Line of Sight</hyperlink>` showed
  as plain white words. Only the game's links: no other words in them are linked.
- `Data/Builder.js`: an ability's tags are a box each in its kind's colour, Melee and Missile with the defence icon and
  Magic with the resistance icon, 4px from its word, that opens the tag's concept on hover and lights up under the
  pointer (`AbilityTag`, `.ability-tag`, `.ability-tag-link`; 2026-12-22, the maintainer: "Can we return to the squares
  but have them still show the concepts on hover? ... We can still make the squares smaller than before (and add
  spacing between the shield icon and "Melee"). As they were previously a bit too big. Sometimes the website design is
  better than what's in-game"). The box is 25px tall at the description's 16px: it was 33px (`.requisiteSlot`, 3px of
  frame and 4px of padding), the icon touched the word and lowered it 2px. The words stand in the box's middle, 6.5px
  above their capitals and below their line (they had 4.5 and 8.75, a line's room for descenders), and the icon on the
  middle of their capitals: centred on the box's line it stood 2px lower (the maintainer: "The Magic icon seems to sit a
  bit lower than the text itself, the same with Missile and Melee"). The colours are the old ones, now by the
  tag's concept rather than its English words. For a few hours of 2026-12-22 the tags were the game's last line of
  links, "Melee, Base, Single Shot", smaller and grey (the maintainer, "Link to the concepts", then: "one reason the
  text sizes bother me now is because the old labels were larger and more clear"). In the game's order, which the dump
  keeps ("Missile, Base" on Shoot Bow, "Melee, Base" on Melee Strike). The dump writes a tag's words only
  (`<hyperlink>Single Shot</hyperlink>`); its concept is the one the game's text of those words links, all.json's
  hyperlinks: one to each of the eleven tags, Single Shot's `EnchantingNonRepeatingConcept` and Missile's
  `RangedConcept` among them. A tag the dump writes without a link (Giant Smash, Blood Drain: an ability's own, 11
  abilities) is a box that opens nothing, as the game's is words that open nothing. Inside a tooltip a box opens its
  concept with Selectable Tooltips on, as a link there does. On unit cards, the Abilities page and hero cards.
- `Data/Builder.js`, `HTML/templates.html`: an ability's effects and notes are 15px and an effect's name 16px, the
  description's (2026-12-22, the maintainer: "the tooltip text on the website is a bit small for extra effects,
  sub-text, and tags"; `.ability-mods`, `.ability-mod-name`, `.ability-notes`). They were 14px. Measured on the
  maintainer's screenshots of the game's Blizzard Smash and Heat of the Revel: an effect's name is as tall as the
  description, its text and the notes about 0.9 of it, in a box a third wider than the site's 440px, so at 14px they
  stood smaller for the box than the game's. The cooldown is 16px, as it always was (it was 15px for a few hours: the
  maintainer, "the text "Cooldown" appears smaller"). The cooldown ("Cooldown: 2", "Once per battle") had a line of its
  own above the tags for a while, as the game's Blizzard Smash; it is at the right of the tags' line again, on their
  words' baseline (the maintainer, 2026-12-22: "I would prefer the Cooldown text to be back in the bottom right again,
  it reads nicer"; `.ability-foot`, the template's row of `#abilityTags` and `#abilityCooldowns`). With the words in
  the boxes' middle the cooldown is in it too, and its hourglass on the middle of its words' capitals, 1.5px lower than
  in other text (the maintainer: ""Cooldown" might also not be aligned with the tags": it stood 2px above the boxes'
  middle). The notes' lines stand 21px apart, not 18 (the maintainer, on Cosmic Bolts: "There should be a bit more
  spacing between "Affected by" and "Cannot be used""; the game's 31px is twice its notes' capitals, as 21px is the
  site's), the gaps above and below them as they were. The notes stand 9px
  in from the description, as the game's always do (the maintainer: "The indents are always present it seems, we can
  copy that behaviour"; 12px at the game's 556px on its Arcanist's Cosmic Bolts, Rock Giant's Heavy Charge Strike and
  Skald's Heat of the Revel): `.ability-notes` is a block for it. The tags' boxes start at the description's edge. The
  effects keep their green.
- The gaps in an ability's tooltip are the game's distances at the site's width (2026-12-22, the maintainer: "match both
  gaps to the game's spacing", then: "even for Cosmic Bolts you have far less spacing than the game does, making things
  look like they're too glued together"). Measured on the maintainer's screenshots of the game's Cosmic Bolts, Heavy
  Charge Strike, Blizzard Smash and Sleet Storm, from the top of a line's capitals to the next line's, times 440/554
  (the game's ability tooltip is 554px wide), and the site's lines measured the same way:
  - one part under another about 36px: the notes under the description (game 35px; `.ability-notes`), an effect's list
    under it (37px; `#abilityMods > .ability-mods > bullet:first-child`), the tags under the notes or a bullet (36px;
    `.ability-tags`);
  - the description's bullets 27px, as the first under its opening words, not the game's 36px
    (`bullet:has(> .bullet-strut)`): at 36px they were "much too spaced out" (the maintainer, on Heavy Charge
    Strike, the first bullet's 27px "good"), as the site's words are smaller, about 0.8 of the game's at the same width;
    at 30px for a few hours, the effects' gap, the maintainer asked for 27 ("it is all plain text in that specific
    instance"; an effect is "text followed by a bullet and often carries icons", and 30px looks right there). Each
    bullet's first line is as tall with a status effect's icon in it as without (`BulletStruts` puts a `.bullet-strut`,
    20px above the line as an icon, at the start of each), so a bullet with an icon on its first line stands as far
    from the one above as a plain one: Freezing Ray's "Has a base 120% chance of becoming Frozen" stood 7px lower (the
    maintainer: "The gap between these 2 lines of text is too large, but if they had carried icons it would likely be
    fine"). A bullet's later lines with an icon still stand lower than plain ones (26px to 19), so that the icon meets
    nothing above it. About 490 abilities have such a list. A passive's tooltip's bullets are the same 27px apart and
    under their opening words (the maintainer: "Match the passive tooltips' bullets to 27px too"; `BulletStruts` in
    `CreatePassiveSlotToolTip` and Defense Mode's tooltip): they stood 19px to 30px apart by their icons (Defense Mode:
    Warding's 21, Legion's 21 and 26, Affinity Incarnate's 26), each line its own height. On unit cards, the level-up
    medals, the Faction Creator's and the Hero Builder's tooltips, over their own gaps. A Hero Builder skill's own list
    (a skill with a text of its own, Raise Undead's "Target:", the Pirate Ascension's) the same 27px (the maintainer:
    "Match the Hero Builder lists to 27px too"; `BulletStruts` over the skill's text in Hero.js's `SkillTooltipHtml`;
    measured on Demonslayer's "This unit has:" and Sap Strength's "The caster gains:", Pantheon hero skills the site
    leaves out, as nothing gives them as skills: they come with an item's forge upgrade, on the Equipment page with
    their values): its first bullet stood 19px under its words and the next 24px, or 31px with an icon, by the
    skill tooltips' own 5px (builds.css's `.hbb-tip bullet + bullet`). Not the Passives page's cards. A status
    effect's and a concept's tooltip's bullets the same 27px (the maintainer: "Match the status effect and concept
    tooltips to 27px too"; `BulletStruts` in `createStatusEffectTooltip` and the concept tooltip of
    `HandleExtraTooltips`): Afflicted's stood 26px apart and its first 30 under its words, Morale's 19 and 30, Tome's
    19 and 23, Oath of Harmony's 19 to 30. A bullet with no words before it, a list the text opens with (Feint, Dark
    Rites, the ability Gratitude, the status Chilled, the concept Oath of Harmony),
    has no strut: it stands where the text's first line would, 38px under a passive's name and 37px under an
    ability's header (with a strut it stood 7px lower, Gratitude's since the strut came in). Words straight after a
    list stand 27px under its last bullet, as a bullet under the one above (`BulletStruts` puts a `.list-after-strut`,
    21px, before them, and the list loses its own bottom gap, `bulletlist:has(+ .list-after-strut)`): City Stability's
    "It drops as the city's Domain grows" and Tome's "Tomes can contain:" stood a line under it, 19px (the maintainer,
    on City Stability: "It sits too close to the bulletlist above it"). Words after a blank line keep it;
  - the notes or the tags' row under an effect 40px (game 40px to 41px; `.ability-mods + .ability-notes`, the
    `.ability-foot` rules after an effect);
  - a list's first bullet under its opening words 27px (game 27px, Heavy Charge Strike: "A Heavy Charge attack:");
  - two effects 30px, a little more than the game's 26px (the maintainer, on Sleet Storm: "I think the gap between the
    underlined "Turns" and "Wet" is a little too small in-game. But ours is definitely too large as well": they had a
    blank line, 37px; `#abilityMods > .ability-mods > bullet + bullet`).

  For a few hours the gaps were the game's as a share of a line (the notes 0.55 of a line under an effect, 0.4 under
  the description; bullets a third of a line apart): the site's lines stand closer than the game's (19px to its 27px
  at the same width), so those gaps were a third smaller than the game's distances. An effect's name has the height of
  a status effect's icon with or without one (`.ability-mod-name::before`, 20px above the line), so that Assassin's
  Strike's Flanker and Fatal Strikes, without icons, are as far apart as Sleet Storm's Chilled and Wet. The effects'
  gaps are by `#abilityMods`, over a card's own (`worldmap.css`'s `.itemAbility bullet + bullet` set them to none on
  the Abilities page). The cooldown's hourglass (or Once per battle's icon, 20px) does not raise the row's line
  (`margin-top: -8px`). `GetAbilityToolTip` no longer puts line breaks between the effects, after them or before the
  notes, and an ability without notes has no empty notes block. Not copied: the game leaves about a line and a half
  between Heavy Charge Strike's last bullet and its tags (61px at the site's width), as if an empty line stood there.
  Checked in Edge, beside the game's screenshots at its width: those four abilities, Earthquake Smash, Heat of the
  Revel, Dagger of the Rite (Once per battle), Assassin's Strike and Shoot Bow on the Abilities and Hero Equipment
  pages; the boxes opening their concepts on the Units and Abilities pages; no page errors on nine pages.
- A status effect's, a concept's and a passive's tooltip is as wide as its words, up to the width at which the game's
  wrap (2026-12-22, the maintainer, on screenshots of the game's Frost Giant: "I think they have a specific width before
  they wrap onto the next line. Shorter ones scale to the text length"): Fearless 382px, Demolisher 490px, Unstoppable
  Juggernaut and Control Loss Immunity wrapped at 574px, where the game's ability tooltips are 556px; so 454px in all
  here at most, at the site's ability tooltip's 440px, with 10px at the sides as an ability's (`.game-tip`, which
  `createStatusEffectTooltip`, the concept links of `HandleExtraTooltips`, `CreatePassiveSlotToolTip` and
  `AddEnchantPassiveSlot` put round their text; no 300px least width). Fearless is now 271px, Demolisher 333px, Gold
  384px. They were 440px for a day (the maintainer: "use the game's width"), and before that 340px to 440px with 20px at
  the sides. A phone's stays full width. Checked in Edge: the four abilities of the screenshots with the game's tags
  and concepts, the tags opening their concept on the Abilities, Hero Equipment and Hero Skills pages, the Frost Giant's
  six passives, concepts on the Free Cities page and statuses on the Combat Spells page as wide as their words up to
  454px, ability tooltips 440px, the cooldown on the tags' baseline, no page errors.

### World Map pages

`HTML/Spawners.html` (Infestations), `HTML/Landmarks.html`, `HTML/CosmicHappenings.html` and `HTML/ProvinceImprovements.html` are Evolved's own pages, replacing upstream's (same URLs and menu links, `?type=<tab>`). They share `Data/worldmap.js` and `Style/worldmap.css`: tabs and large cards, as on Ancient Wonders.

- `worldmap.py` in aow4_diff_tools generates `Data/GEN/Infestations.json`, `Landmarks.json` and `Happenings.json` from the live game plus the mod. Every Infestation card's picture is its den's 3D model, rendered from the game's libraries by `modelpic.py` in aow4_diff_tools in the look of upstream's model-viewer pictures (from above at 40 degrees on its dark red glow), and written over upstream's file in `Icons/StructurePics` (named by the card's key since 2026-12-29) (2026-12-23, the maintainer: "please update all the images to the new standard, now that your renderer is 'smarter'"). It began with the Spawning Shoal, which upstream has no picture of (the maintainer: "Are you certain you cannot extract the model or something like that?"), then Mistwalker Camp and Crusader Host, upstream's screenshots of the map ("update the other Infestations that have in-game screenshots with the correct model"). A den is drawn with what the game places with it: its model, its ground decals (the dirt patches) and its architecture components (the Crusader Host's portal, statues and banners, as its structure has no model of its own). A den on water stands in the sea, the part below fading into the water. The materials' own settings are read where they decide the look: leaves cut out, banners see-through, tints, what glows (the banners, the Wild Hunt's eyes, the Derelict Workshop's lava), light that adds rather than covers (the Lithorine crystals' glow, the Astral Rift's nebula, the Crusader portal's shimmer), the Fractured glow's streaks (its vertices' alpha), and terrain meshes fading into the ground round them as they blend into the land in play (the Fractured plate). Billboards, cards the game turns to face the camera, are drawn so too: the Spawning Shoal's coral fronds, standing at its back with their feet under the water, and the Haunted Graveyard's candle flames (2026-12-24, the maintainer: "Are you sure you can't get the seaweed onto the Spawning Shoal? Or whatever it was that didn't render."). Not normal maps or bloom; particles (the Astral Rift's beam) are left out. The picture is centred on the den and shows it whole, with ground round it, while the bones, gravel and barrels strewn round a camp run off its edges, as on upstream's; a den mostly of land, which fades into the ground at the edges (the Fractured ones, the Astral Rift, the Dragon's Lair, the Graveyard's mound), keeps a closer framing (2026-12-24, the maintainer: "you have zoomed in too much on most Bronze and Silver pictures. The Gold ones are all good. Fractured Infestation, Great Bird's Nest, Fleeting Fractured Infestation, and Haunted Graveyard are fine. Small Monster Den seems to be placed too high in the frame": the barricades, crystals, trees, banners, towers and rings had been cut at the edges; the Bird Nest, Forsaken Cove and Large Monster Den are a little further out for the same rule). The stakes lying flat far beyond the Brigand Camp's barricade are strewn too, so the camp fills its picture, centred (the maintainer: "Brigand Camp looks very bad now. Everything else is good."). A picture is redrawn only when the game, the mod or the renderer changes. A landmark's picture is named by its card's key, a happening's is the game's own (its scene; Toll of Seasons' is upstream's); until 2026-12-29 both went through upstream's `WorldStructures.json` and `CosmicHappenings.json`. Landmarks keep upstream's screenshots of the map (the maintainer, 2026-12-24: "Keep the landmark screenshots"): the 14 with a model were rendered so and compared, and a landmark is mostly what its model lacks, the land round it, water, lava, light and particles, so Cascade Falls came out as its cliffs alone, the Fountain of Creation as its column, the Broken Wizard's Throne as a grey heap; the Tempestuous Vortex is particles only, and the Perishing Archnemesis has no model.
- Infestations: a tab per tier, with defenders (a Mistwalker Camp's per season), size, growth and reward. A card is the den the random map places (an RMG structure definition in a primary structure pick list). A copy that a quest or a happening places under the same name, with other units, adds them as a group named by what places it (2026-12-23, the maintainer: "Add the quest units as extra groups, keep City Ruins on Prophecy"; they were left out by name). These are the Small Monster Den's "The Blighted Village", the Haunted Graveyard's "Where My Bones Rest" and the Ritual Circle's "Blood And Soul": the Lost Souls quests', each by the title of the event that gives it, the only name the game gives such a quest, as the Prophecies' readings are named. Then the Ritual Circle's Fiendish Takeover, the intrigue's quest den, which links to its card on the Cosmic Happenings page's Intrigue tab (the pool's `happening`), and the Dragon's Lair's Colonnade Garden, the handcrafted region's, which normal realms have. A copy with the same units adds nothing: the Umbral Nest that Eldritch Realms' and Archon Prophecy's second story realms place, which leaves a Beacon of Light when destroyed. Nor does one a story realm places with other units. Vision of Promise's guarded City Ruins are a city's ruins, not a den: the Prophecy card has their defenders. The Unholy Procession has no tier, and its Lost Souls quest is deprecated. A line stands above each group after the first, a Mistwalker Camp's seasons' too (2026-12-23, the maintainer: "Add a divider line above each group"; `.wm-pool-next`). Each Mistwalker Camp season's group has its season's model beside it, 100px (2026-12-23, the maintainer: "Yes, show each season's model with its group"; `.wm-pool`): the game has a den per season, with its own leaves (Spring's green, Summer's light green, Autumn's red, Winter's snow) and runes; a pool's `picture` is set only where the dens' meshes differ, so the Lost Soul copies, the same models, have none.
- Landmarks: a tab per DLC, with no All tab, as the other World Map pages have none (an old `?type=All` opens the first). The units a landmark unlocks are those its threshold property allows. A story realm's landmark is left out: one a random map gives no name. A map names each landmark it places by one of its random map definition's Structure Names (the Chained Demon's four: Chained Hellion...), and a story realm's copy has none. These are the Leviathan's Eyes, Tail and Tentacles, which only Secrets of the Archmages' first story realm wakes, through its Leviathan Happening (2026-12-14, the maintainer's call; left out by their story realm's script until 2026-12-25), so the Astral Wisp's, Serpent's and Siphoner's cards no longer name them (`unit_sites` in `spells.py` takes the landmarks from `Landmarks.json`); they had no picture on the site. And Perishing Archnemesis (The Great Adversary), the Obbadoth story realm's copy of the Chained Hellion, with its look and effects and other lore (2026-12-25, the maintainer: "Chained Hellion and Perishing Archnemesis are the same, I think one of them is from the Story Realm."; the game's note on it: "Version specifically used in the Obbadoth Story Realm"). So the Landmarks page has 15.
- Happenings (`HTML/CosmicHappenings.html`, upstream's Cosmic Happenings page's URL; called Happenings since 2026-12-24, the Oceanic ones' page folded in: the maintainer, answering whether these are all Cosmic, chose one Happenings page; in the game only the Minor and Major Cosmic ones are Cosmic Happenings, turned on by the world setting of that name, the Intrigue ones have their own setting and tag, the Realm Traits' are typed Region Happenings, Warped Seasons a Unique Campaign Event): seven tabs in two rows (`WmTabRows`, shared with Province Improvements), Cosmic Minor, Cosmic Major, Oceanic Minor, Oceanic Major, then Intrigue (with their opening event), Realm Traits and Special (`WM_HAPPENING_TABS`; a tab's `?type=` is `worldmap.happening_tab`'s: Minor, Major, OceanicMinor, OceanicMajor, Intrigue, RealmTrait, Special). The World Map menu has one Happenings entry, and Search one Happenings section. `HTML/OceanicHappenings.html` only sends an old link on to its tab, its card's `#` kept. Which tab is the game's tags (`worldmap.happening_group`, 2026-12-24, the maintainer: "replace them with game data"; it was the names of the happenings and their types): one the random draw can pick carries its scope and family itself (Minor or Major, Cosmic or Oceanic; a Cosmic one's family words its category, "Weather", "Chain Ender"), an Intrigue one's type is tagged Intrigue, and the rest are those something in a game starts, found by what names it in the game's data. Realm Traits (2026-12-24, the maintainer: "perhaps we should make a separate tab for Realm Traits"; `RealmTrait`, the Realm Traits page's icon and green; its icon drawn 32px as a menu picture, `.wm-tab-pic`, since its emblem fills less of its square: at 24px it stood smaller than the other tabs', the maintainer's screenshot) has those a realm trait starts, under the trait's name as the Minor ones are under their kind (`realm_trait_of`: the trait whose pack holds what starts it, or holds what gives the player property that names): Crystal Dwelling's The Cosmic Conclave, Echoes of The Fracturing's The Devouring Winds, Legends of Myrrida's Thagnokar's Heir, The Last Legion and Return of the Kjörnoe, and Warped Seasons'. The Giant Kings' four (new to the site that day, the maintainer: "Add them") start when a player completes an artifact set whose bonus is in its trait's pack (Heirs of the Giant Kings, Glory of Myrrida, Sins of the Traitor Kings; Crystalline Knowledge, Eternal). Special has the others: the Visions of Ruin's Age of Magic and Age of Death (their quests' closing events), Blood Moon (the Blood Moon Ritual spell's effect) and Toll of Seasons (on Major until 2026-12-24, the maintainer's call: the random draw never picks it), which a world setting of its name turns on, as Cosmic and Intrigue Happenings are; its realm trait, the Fey Invasion, is deprecated. Age of War, the Chaos Vision of Ruin's age, is a card too (2026-12-24, the maintainer: "Add a card"), though the game makes no happening of it: its quest's closing event gives the age's effects itself (all rulers and free cities at war, Power from Slaughter, Experience 50% faster), so its card is that event's title, header and lines, with the icon the game has for it and links nowhere (`EVENT_HAPPENINGS`). Every happening's icon is drawn from the game by worldmap.py (2026-12-25, the maintainer: "Yes, replace the list."): the Cosmic Minor, Cosmic Major and Oceanic ones show their kind's icon (Constellation, Asteroid, Entity, Planet Phase, Weather; Major; Oceanic), the others their own. The six Cosmic kinds' icons and Toll of Seasons' were upstream's files, picked by a list of the game's icon names: the same pictures, now `Icons/CosmicHappenings/category_icon_cosmic_*_icon.png` and `icon_toll_of_seasons.png`; the Cosmic Minor and Major tabs' icons are the first two. The page title's and menu's Asteroid icons (`Icons/Interface/TitleIcons`, `DropdownIcons`) are the menu's own. The Magic Victory spells' ages (Age of Astral, Chaos...) share no name with these. Left out: what only a story realm starts (Archon Prophecy's Rings of Emnora; Secrets of the Archmages' checkpoints, which are tagged Cosmic but which the random draw never picks, and its Leviathan Happening), and the handcrafted regions' Region Happenings (Colonnade Garden, Mount Godkeep...: a note each, its name, a line and a paragraph of the region's story, no events or effects; the maintainer has never met them in play, 2026-12-24). A Minor, Major or Special one has its events as the Oceanic ones do (Foreshadowing, Beginning, End), each a fold with its choices; one those words don't name is labelled by its turn in the schedule (Thagnokar's Heir's two Invasion Start events, one for the heir and one for the others, "After 3 Turns"); an intrigue keeps its opening event alone, its others being one random war event over and over. Their pictures are the game's, as the Oceanic ones' (below): every Minor and Major one, Blood Moon, and Warped Seasons' own (`UNLINKED_PICTURES`: the game has it but links it nowhere); upstream's copies of the same art are gone. Toll of Seasons keeps upstream's (no picture linked to it in the game). The Devouring Winds has the one Echoes of the Fracturing's intro event shows, "Echoes of the Fracturing: Devouring Winds" (2026-12-24, the maintainer: add the intro picture; `INTRO_EVENTS`, as the data ties the two only by their realm trait), the calm Fracturing Winds scene, the top half of a 2048px texture (the later events' scenes, one rift and many, are the other texture's two halves). Age of Magic, Age of Death and Age of War had the Visions of Ruin's picture (2026-12-24, the maintainer: "Are there really no icons for the other ones? Not even a snipper of art from an intro event or something?"): each age starts when its quest (Desolations of Magic, of War, of Death) ends, and that quest's intro event shows it, the bottom half of `DLC7_Prophecy_Event_1` (`worldmap.opening_tags`); the Visions of Promise show its top half. The game ties no other picture to them: the closing event that starts an age has no picture tag, so in play it shows the capital's backdrop. One picture three times was not nice (2026-12-25, the maintainer: "Having 3 the same one isn't nice"; then "Use the Endailon backdrops for all three Ages."), so each shows the game's Endailon backdrop of its quest's affinity, as the quest's icon names it: Age of Magic the Astral one (a blue swirl), Age of War the Chaos one (a red cloud), Age of Death the Shadow one (a purple swirl) (`worldmap.CHOSEN_PICTURES`, by the backdrops' tags, Modularity.EndailonAstral, EndailonChaos, EndailonShadow). A 2048px event picture holds two 2:1 pictures, one above the other, and the scene shows the half its UV transform names (`worldmap.scene_picture`: a city's backdrop is the bottom half at tiers 1-2, the top at 3-4). A 2:1 picture is cut to the square holding most of its light, not its middle (`worldmap.square`): an event's backdrop keeps one side dark for its text, and the Visions of Ruin's star is on the right; The Devouring Winds' picture was cut again so, its clouds whole. The intrigues and the Giant Kings' four have none in the game (the maintainer asked, 2026-12-24): their events show a scene the game builds in play, a figure before a backdrop of the place, by its culture and climate (Scene: Intrigue Happening, Scene: Generic ClimeCity Scene). The only picture their tags name is a plain backdrop in an affinity's colour, a nebula with nothing in it: Chaos for Fiendish Takeover and Dawn of Calamity, Order for Day of Judgment, Shadow for Game of Death, Materium for Thagnokar's Heir and The Last Legion; Honor and Intrigue, Voice of the People and The Cosmic Conclave name none. They show stand-ins chosen by theme (`worldmap.STAND_IN_PICTURES`; 2026-12-24, the maintainer, of the Giant Kings' four: "Let's add all 4. We can use 2d, 3a and 4b", then "Can we also find pictures for the Intrigue Events?"). The Giant Kings' four come from their DLC's own event art, which holds only four pictures, each two halves (the Crystal Dwelling's, the Giant's Throne's, the Lava Prison's and an underground one), besides five ruler backdrops, a realm picture and small lore cards: The Cosmic Conclave the Crystal Dwelling's event backdrop, Thagnokar's Heir the Giant's Throne explored, The Last Legion the underground backdrop, Return of the Kjörnoe the Lava Prison explored. Ways of War has no event art of its own, so each intrigue has a picture of the one who takes the throne, or of the plot: Dawn of Calamity a fire dragon over an army (the War loading screen), Day of Judgment a radiant figure of Order (an Archon Prophecy story realm's), Fiendish Takeover a Balor (Secrets of the Archmages' Balor boss scene; 2026-12-24, the maintainer: "I think Fiendish B might work better, that's a Balor whilst the other one is not. The current one also has Karissa on the image"), Game of Death a graveyard (the Dead realm's), Honor and Intrigue a council at its table and Voice of the People a crowd under red banners (both the base campaign's briefings). The only intrigue art the game has is the faint line drawing on an intrigue's parchment window (`Parchment_Deco_IntrigueHappening`, two hooded figures bowing to a crowned arch), not a card picture. A picture over 1024px is halved twice (the loading screen's square, 2160px, to 540).
- Free Cities (`HTML/FreeCities.html`, in the World Map menu since 2026-12-17, after Ancient Wonders; upstream's page was in no menu, reached only by a unit's rally icon; its menu and title icon, `DropdownIcons/free_city.png` and `TitleIcons/free_city.png`, is the game's free city icon, `Icons/TML/minorcity.png`, with its own pixels on a larger image, the tower 70% of its height as the Ancient Wonders' temple is: the game's image alone stood taller than the other entries, the maintainer's screenshot): the upgrade sets of `FreeCities.json` (see Units below), a tab for each kind the game has, Thematic (under a heading per tier, Initiate to Master, as the game names a set's, and the free cities it goes to, "City Tier II–IV", written as a card's text, 15px with its shadow (`WmFreeCityTiers`, `.wm-group-note`, `FreeCities.json`'s `city_tiers`, 2026-12-17, the maintainer's call; the card no longer says its tier). A set is one list whatever its tier, which says only what free cities can be given it: each city tier's House Tier Setting lists the set tiers it takes, Tier I Initiate and Initiate or Follower, Tier II Follower and both "or" tiers, Tier III those and Master, Tier IV Master and Follower or Master; a culture's or dwelling's set is ALL), Culture and Dwellings, with the free city tag's icon, a culture's and a crystal's. A card (`WmFreeCity` in `worldmap.js`) has the free city icon before its name, or a pirate dwelling's personality icon, which the game's name starts with (the maintainer: not both); the set's description (a culture's lore, whose game text starts with a line break for the faction creation screen, without it), the Recruitment Points it adds to the Rally of the Lieges (the game's concepts linked), then two parts side by side: Always, the set's Mandatory entries (the game picks one from each list: "Unit, one of"), and Upgrades, what the city can gain, by kind (`WM_FREE_CITY_PARTS`: Units, Tactical Spells, Unit Enchantments, Transformations, Structures, Hero Classes). Units are `WmUnits`, the rest `WmThingList`'s icon and name with their card on hover (a name 15px as a unit's, `.unitUnlocksList a` in `style.css`, 2026-12-17: it was a link's 14px, there as in an artifact's spells and an ability's list of what has it): a spell's the Spells pages' (`SbSpellCard`), its name a link to its page since 2026-12-20 (`WmSpell`, a happening's choice's too), or, for Raise Zombies, which no tome gives and the spell book leaves out, the dump's (`SbCard`); a structure's `SbStructureCard`, its name without the game's small kind icon. The words Always and Upgrades, "one of" and the tab icons are the site's: the game's file holds no picture or icon for a set and no words for how it plays. `?unit=<id>` shows only the sets a Rally of the Lieges can draft that unit from (`CheckIfInFreeCitySets`), its tabs only those with any, under a line naming the unit with a link to all; `WmTabs` keeps an address's other parameters when it switches tabs, so the unit stays. Upstream's cards (`showFreeCityUpgradeSets`, `showFreeCityUpgrade`, `FREE_CITY_PARTS` in `Builder.js`, and `GetSpellTierAndName`/`GetStructureTierAndName`, which only they used) are gone.
- A dwelling's card on the Free Cities page has its House Trades (2026-12-21, the maintainer: "Start with the House Trades on the Free Cities page"): `FreeCities.json`'s `trades` (aow4_diff_tools' freecities.py, `Trades`), what the dwelling's house offers and what its set adds (a Pirate Dwelling personality's seven: a random skill per bond, its captain, its Bottled Ship, its unit), under the bond each takes, in the game's order of bonds (Salt, Gold, Blood, Life Bond; Truce, Stone, Crystal, Eternal Pact; the Umbral Dwelling's take none), each its icon and name with its card on hover and a link to it, then its cost in white, "· once" for what can be bought once (`WmFreeCityTrades`, `WmTradeThing`, `.wm-fc-trade`, `.wm-fc-cost`): a tome's skill has the Spells pages' card or cards (`SbTomeSkills`) and its tome's page, a captain spell its spell's card and page (`WmSpell`), a hero item `HbItemCard` and its card on Hero Equipment (`HbItemPage`), an artifact `EmArtifactCard` and its card on Artifacts, a unit is `WmUnit`. A random skill (`WmTradeRandom`, "Random Materium Skill", its affinity's picture) has on hover the skills it can be, by tome with each tome's tier: the game's filter, its affinity and none of units, structures and world summons, of skills of a Tier in a range (1-2 for the Salt Bond's...), which is not their tomes' tier (Order's Salt Bond: Tier I and II tomes and Oathsworn Righteousness; Shadow's: the Eldritch Pact's skills too). The game's own slip, with and without the mod: Nature's Wrath's Frenzying Focus requires Astral affinity, so the Astral pirates' Life Bond can give it and the Nature pirates' can't. The Umbral Dwelling's trades can be paid otherwise too (Allow Alternative Payment), which the game's data doesn't say how; the site doesn't say it. The page loads `heroes.js`, `empire.js` and their styles for the cards, and the items' sources (`HbLoadItemSources`) before it draws. Checked in Edge: 160 offers on the eight dwellings, every item's and artifact's link landing on its card, no page errors. A bond's trades stand in even columns, three to a card, 8px by 24px apart (`.wm-fc-trades`, a grid of columns of 300px or more; one on a phone), as in one wrapping run they lined up with nothing and stood 14px apart (the maintainer: "Particularly with the Crystal Dwelling the icons seem slightly unaligned and too close together"): each name starts 28px from its column's edge, its icon to its left, its cost after its last word, a long name ("Bottled Ship of the Bloodthirsty Captain II", in a narrow window) going on under itself (`.wm-fc-trade`'s hanging indent). A unit's type icon is beside its name, not on its line, which had put the name and cost 5px under the others', in the others' 24px; a tome skill's name is without the icon of its kind ("Altar of Marching Gloom", as a free city's structure), whose space was underlined. Checked in Edge: all 160 names 28px in, names, costs and icons of a row within a pixel, every kind's card on hover, one column at 420px wide. A bond over its trades is a heading, 17px with its icon 24px and 10px further from the trades above (`.wm-fc-bond`; the maintainer: "the icons and text for the Bonds is equal to the items listed, but should be slightly larger as it is a heading"). A hero item's picture is cut to its art when it has loaded (`WmTrimIcon`: its art filled 53% to 91% of its square, Water Orb's 64%; the maintainer: "the Water Orb is too small"), its art's middle in the middle; a random skill's affinity, a bright ring to its picture's edge, is 20px in the others' 24px (`.wm-fc-affinity`; "The Materium affinity icon is also too large"). The card's text is the size of the other cards' (15px, the titles 18px, the labels 14px, as on Landmarks, the Happenings, Artifacts and Hero Equipment). Checked in Edge: the 45 item pictures cut on a first visit, a second and a reload, sharp at twice the pixels, every kind's card on hover, no page errors. The maintainer on the random pools: Oathsworn skills from a Pirate trade seen in play, Eldritch Pact ones not known; Frenzying Imbuement (once an Astral tome's skill) reported to Paradox by the maintainer; the Umbral Dwelling's other payment perhaps a quest, left out.
- Oceanic Happenings (the Happenings page's Oceanic Minor and Oceanic Major tabs; their own page, `HTML/OceanicHappenings.html`, Evolved's, until 2026-12-24): the Silver Seas' 20, a tab for the Minor ones and one for the two Major ones (The Nevermoor, The Cursed Gold; the game's type and icon for them are the Minor ones', only their tags tell). They are `Happenings.json`'s group `Oceanic`. A card has the picture the game shows behind the happening's events (`Icons/CosmicHappenings/image_<key>.png`, exported by `worldmap.py` from `InterfaceAssets_SilverSeas.clb` at 512px), the units its choices unlock, then each event as a fold (Beginning, End, a contest's two prizes) with its choices: what each costs and gives, in the Ancient Wonders' words (`AncientWondersPage.Resource`, so the page loads `ancientwonders.js` too), and the units it lets cities draft (Mating Season's Feed the Spawning Shoals: Nimu, Seamare...). A choice names the spells it unlocks, under Unlocks, each its icon and name with the Spells pages' card on hover and a link to its page (`WmChoice`, `WmSpell`; `Happenings.json`'s option `spells`, 2026-12-20, the maintainer: "go on with the Oceanic Happenings choices"): Light of the Depths' Glittering Waters and Requiem of the Damned, Lamenters' Call's Requiem, The Great Flood's Banish Waters and Deluge, Paragon of the Seas' Merfolk Transformation; on the Cosmic Happenings page too (Rays of Winter's Call Arctic Blizzards, the four Signs'...). Both pages load `spellbook.js` and `spellbook.css` for the cards; the row is centred (`.wm-notes:has(> .unitUnlocksList)`), as a spell's link has its baseline at its icon's foot. An event's texts name what its script puts in its variables, as the game does: "Learn the power of Arctic Blizzards" (was "Enchantment"), "Curse Melenis" (was "Player"), Stone Spirits and Astral Serpents (were "enemies"); not Invading Sylviculture's, a world effect with no name. The menu and title icons were made from the game's 72px icon (`category_icon_oceanic.png`), deleted 2026-12-25 once the page had none (the maintainer: "Yes, delete the unused icons"). The countdown two of them show is the number it starts at, the game's (Paragon of the Seas "After 12 Turns", The Thalassan Hunt 10; its variable's name until 2026-12-29).
- A card title's icon, a text icon (a landmark's, an infestation's, a free city's), stands centred on the title (`.wm-title`, 2026-12-17): it kept the 3px it stands lower in text, and stood that much under the name (the maintainer's screenshot). The icon and a DLC's badge after the name are both 25px, AddDLCTag's size, as on the Ancient Wonders' and Magic Materials' cards (the maintainer's call: a text icon was 20px, a happening's icon and every badge 30px). The cards with a large picture on the left (Province Improvements, Realm Traits, the Spells, Heroes and Empire pages) had 25px badges already.
- A card's list of units folds away past 4 of them (`UNIT_LIST_FOLD` in `Builder.js`, `WmUnitList` in `worldmap.js`): what a spell summons, a structure, landmark, trait, artifact, skill or happening unlocks. A wonder's Rally of the Lieges doesn't (five units at most, on one wonder), nor do defenders. A unit in it (`WmUnit`, `.wm-unit`) has its tier numeral on its name's baseline (2026-12-04): centred, the name stood lower, its class icon making its line taller; and that icon keeps its offset (it lost it with the name's paragraph's, standing 3px high), 2px lower than in text as in a chip. The link's underline doesn't run under the space before the name, nor before an exotic mount's tag after it: the name's icons and words are flex items, which drops the spaces between them, and a 4px margin takes each one's place (none before a subculture's tag, which had none).
- Province Improvements: a tab per kind, grouped by where they come from; the search and resource buttons work across the tabs, whose counts follow. The texts stay the dump's. The kinds are the game's (2026-12-23, the maintainer: "add Beacon of Unity and the Monuments"): `Data/GEN/StructurePredictions.json`'s `improvements` (aow4_diff_tools' `citytree.py`), the kind the game gives each province improvement (its Specialization Property), in the order the game made them: Farms, Foresters, Quarries, Mines, Conduits, Research Posts, Teleporters, Beacon of Unity and Monuments (the Architects'). A tab has the game's name for its kind and its icon, as more than one (`KindLabel`: "Research Posts", "Quarries"); the game's text icon named as the kind where its name has none (Monument); and a kind the game gives no name, Victory Structure, is named as the one improvement in it, Beacon of Unity, the Expansion Victory's. It holds what a player can build: not the Magic Victory structures, its Seeds, Roots and Hearts, which nothing in the game names (the maintainer: "Seeds/Roots/Hearts are all old mechanics"; a Magic Victory is now won by binding enough Gold Ancient Wonders and casting an Age spell, losing a bound wonder cancelling it), nor the ruins, which have no kind. Upstream's page and this one until then found their tabs by words in the dump's ids ("farm", "research", "teleporter_"), which missed the Monuments and the Beacon; the menu link is the page alone (was `?type=Foresters`), an old `?type=` opening the first tab. What a choice starts stands under that choice, after the tome groups (`improvements`' `lines`): Monument I: Foundation is built dedicated to an Affinity the empire has 3 of, and each of the six Affinities has its own Monument II, III and IV, under the game's name for the choice ("Dedicate to Order Affinity", its concept linked), in the game's order of the choices (Order, Chaos, Astral, Materium, Nature, Shadow), the steps in order. A Monument's card has its own text (`StructureDescription(loc, { alone: true })`), not the six versions' as one (`StructureVersions`, which the City Tree and Search keep). A search no longer leaves a tab its count alone: it set the tab's first span, which holds its words too since `WmTab` (2026-12-17), and "maw" showed "0 0 1 0..."; it sets the tab's `.wm-count`. Checked in Edge: nine tabs, Monuments 19 with Monument I and six groups of three, Beacon of Unity's card, "zenith" leaving Monuments 6, no page errors. The tabs stand in two rows, the first the larger half (`.pi-tab-row`, 2026-12-23, the maintainer: "rows of 5 and 4, since the last 4 also have longer names"; nine in one row were "a bit cumbersome to navigate"): Farms to Conduits, then Research Posts to Monuments, the rows about as wide (702 and 706px at 1600px); each row wraps on its own in a narrow window.
- A search bar under the tabs of Infestations, Landmarks, Happenings, Ancient Wonders and Realm Traits (`WmSearchBar` in `worldmap.js`, `WmTabsSearch` for a page `WmTabs` made; Ancient Wonders and Realm Traits load `worldmap.js` and `worldmap.css` for it). It searches all tabs at once: a card stays while its text holds every word typed, in any order, closed folds included and a wonder's stories too (`data-search`, as a story is built only when opened); each tab's count follows, a group heading (a Minor happening's kind, a realm trait's subcategory) goes with the last of its cards, and an emptied tab says "Nothing here matches.". It hides with a class (`.wm-filtered`), as a card's own display outranks the browser's `[hidden]`.
- Realm Traits: a story realm's are left out, as before, but by the game rather than by their names (2026-12-23, the maintainer: "I don't care about Story Realm only information"; the list is the same). A trait filed in a story realm's pack (`inplay.py`'s `STORY_PACK`) is left out: Rings of Fate, Harbinger's Hive, Urrath's Grasp, and Secrets of the Archmages' Devastated Pangea, Lava Drenched Realm and Burrowed Realm. So is a copy of another trait that only story realms' worlds hold: the base game's Nature story realm's ("Nature Mission") Islands, and Low Population (Campaign Version). Highlands, which nothing uses, is still left out by the "OLD" its editor name ends in, the developers' mark, as `inplay.py` reads DEPRECATED.
- A realm trait's card and its category's colour are `WmRealmTrait` and `WM_REALM_COLORS` in `worldmap.js`, its styles in `worldmap.css` (until 2026-11-26 the Realm Traits page's own), as Search shows the same card. `RealmTraits.html#rt-<trait>` opens on that trait's card, under its tab, and lights it up, as a link to a mutually exclusive trait does on the page; Search's links go there.
- A card's text, these cards' and the Spells, Heroes and Empire pages' (`.sb-card`), stands in lines 22px apart, each the same, and its bullets 5px apart, as the Hero Builder's tooltips space them after the game's (a third of a line) (`worldmap.css`, 2026-12-16/17; the maintainer's screenshots of the Prophecy cards: "certain text is just too close together"). A text icon (15-20px; a status's 30px, 10px of it given up above) stood on its line's baseline and made that line 25px high, while a line without one stood 17px under the one before: Cultivators' "Gain Population" had room above, "0/8 Increase Nature Affinity" none under it, and a bullet with no icon stood flush under the one before. Each icon now stands centred on the text's middle, inside its line (`inline-block`, `vertical-align: middle`); an ability's tag with no icon (`<slippery></slippery>`, empty) takes no room. Since 2026-12-28 it stands 2px higher (the maintainer, on the Destiny Traits: "icons in general aren't aligned with the text here, like they are on other pages"): the browser's middle is the small letters', so the 15-20px icons had their middle 1.7px under that of the capitals and numbers beside them, where a unit card's stand up to 2px over it; now they are within half a pixel of it. A status's icon, 3px over it by the margin it gives up, keeps its place (`--card-top` in `icons.css` and `Builder.js`), and gold's 3px to the right (`left` in `icons.css`), which put it against its word, is undone here. The text is a description (`.sb-text`), a part's (`.wm-part > div`), a passive's, a Renown level's, a World Map card's and its stories'; the name and type, a part's label, the lore, the foot, unit lists and an ability shown as on a unit's card keep their spacing. The game's own lines are further apart than the site's were (35px lines for letters 21px high).

### Spells pages

`HTML/StrategicSpells.html`, `HTML/CombatSpells.html` (Tactical Spells), `HTML/TransformationSpells.html`, `HTML/EnchantmentSpells.html` and `HTML/SiegeProjects.html` are Evolved's own pages, replacing upstream's (same URLs, `?type=<tab>`). They share `Data/spellbook.js` and `Style/spellbook.css`, on top of `Data/worldmap.js` and `Style/worldmap.css`.

- `spells.py` in aow4_diff_tools generates `Data/GEN/SpellBook.json`: costs, upkeep, kinds and where a spell comes from from the live game plus the mod, the texts from the dump (the game fills in its own values there). The dump's texts have a few repairs: a value it lost ("a -hex radius"), a number run into an icon ("+1Range"), one form for any count ("3 Turn").
- A tab per kind; a Damage/Debuff Spell is on both tabs. Search and the affinity buttons work across the tabs, whose counts follow (a card stays while its text holds every word typed, in any order); sorted by tier, the cards are grouped by tome tier. The tabs, search, buttons and sorts are `WmBoard` in `Data/worldmap.js`, which the Heroes pages use too (`SbBoard` gives it the affinities and sorts). A list of more than 4 units folds away (see World Map pages).
- Enchantments has the same affinity buttons, its tabs by where an enchantment comes from (`spell_tabs` in `spells.py`): Tomes (General Research and the affinities' tomes; "Generic" for a few hours on 2026-11-12), Cultures, Dwellings (a pact, as `IsDwellingPact` has it) and Happenings. Until 2026-11-12 it had a tab per affinity instead, and no buttons; an old `?type=Order` link opens the first tab, as any tab the page doesn't have. Under the search, affinity and sort buttons, a row of its own (`.wm-break`) has unit class and unit type buttons, each keeping what names it among its Affected Unit Types: Empowered Beasts is under Animal, under no class (until 2026-11-12 a class kept what named no class too). The classes are those the enchantments name, in the game's army order (2026-12-20, the maintainer: "use the game's order"): `SpellBook.json`'s `unit_classes`, which `spells.py` writes from the game's unit classes by their Stack Order Priority, the order it sorts an army's units in: Mythic, Shield, Shock, Polearm, Magic Fighter, Fighter, Skirmisher, Battle Mage, Ranged, Support, Scout. Until then a hand-typed list (`SB_UNIT_CLASSES`) had the same 11 melee first (Fighter, Shield, Polearm, Shock...); only their icons stay typed in (`SB_CLASS_ICONS`). The types are those the enchantments name (`SbTypes`: Animal, Undead, Umbral Demon...; not Magic Origin, Tier I or Units that Evolve, which are no type). Their icons are the Units menu's bronze ones (`Icons/Interface/DropdownIcons`, `SB_CLASS_ICONS` and `SB_UNIT_TYPE_ICONS`), the affinities' in colour as there. Cavalry, Merfolk and Spider aren't in the menu: their `cavalry.png`, `merfolk.png` and `spider.png` are the game's white text icons (`Icons/TML/unitcavalry.png`...) scaled 0.86 about their centre and their grey multiplied by a top-to-bottom gradient fitted on Undead's white and bronze icons (the rebuilt Undead is within 19 of 255 of the menu's). In text, though, every unit class's and type's icon tag is the game's white text icon, Plant, Construct, Fey, Dragon and Animal too, which were the menu's bronze (2026-12-04, the maintainer's call). Each is cropped to its art in `Icons/Text` (`shield_unit.png`, `elemental.png`...: the game's 128px `Icons/TML/unit*.png` cut to where their alpha isn't 0), as the classes' were from upstream; the types' were the uncropped squares until 2026-12-04, whose empty edges made them a size smaller than the classes' at the same 20px (Mirror Veil's beside Cosmic Overdrive's). Settler's and Civilian's, 128px squares too, are cropped as well. Force of Nature's white Cavalry, Spider and Merfolk stood beside bronze Dragon, Plant, Animal and Fey; all bronze for a day, they read worse, whether the menu's pictures (their wide empty edges and dark outline made them smaller than the white ones and higher than the text) or the white ones coloured bronze (they blended with the purple). The game has no icon for `<unitUmbral>` (Cosmic Overdrive's): `Icons/Text/umbral_demon.png` is the menu's Umbral Demon made white as the others (its dark outline off, its brightness on theirs, a thin dark outline as theirs), cropped as they are. The types' were `tmlicons.css`'s, which `tmlicons.py` writes only for tags no other stylesheet styles: `icons.css` styles them all. In a chip they stand 2px lower than in text (`.sb-chips`, `top` 5px): 20px beside 15px underlined words, they stood above their middle. Its Magic Origin the game writes with no icon at all (its requisite's Screen Name is plain "Magic Origin", Elemental's "[unitElemental/] Elemental"): since 2026-12-04 the card gives it its passive's, made white as the types' (`Icons/Text/magic_origin.png`, made as Umbral Demon's from the passive's 64px bronze `Icons/UnitIcons/0000049300001440.png` scaled to 128px: the bronze's luminance from 55 to 100 its alpha, its brightness mapped onto the white icons' (median about 225), a black outline of the art grown 2px and faded; the bronze one a unit's card shows stood out among the white types for a few hours). `RequisiteIcon` gives one to a requisite without an icon that names a passive with one (Tier I or Units that Evolve name none): the white icon named after its words in `Icons/Text`, the passive's bronze one if there is none. 20px as a type's (`img.requisite-icon`), on its card and the older one (`showSpell`: the Faction Creator's tooltips), and nowhere else: the passive keeps its own bronze icon on a unit's card. Its words stood 2px higher than the others' too: the chips line up by their words' baseline (`.sb-chips`), an icon making a chip's line taller.
- Siege Projects' tabs are Generic (what anyone has; `Everyone` until 2026-11-12, then "Available to All"), Tomes ("From Tomes") and Other, as Enchantments' are named.
- Every page's tabs are `WmTab`'s (`Data/worldmap.js`, `Style/worldmap.css`): `WmTabs` and the pages that open their tabs themselves, Ancient Wonders, Magic Materials and Realm Traits (its tabs edged in their categories' colours), whose own copies of the tab and its style are gone (until 2026-11-12; they missed the changes below, and their search stopped at the first tab).
- A tab's words and count are one line of text (`WmTab`: `.wm-tab-words`, the count `.wm-count`, which the searches and buttons update; in the Number font of unit stats, 13px (15px was too large) and lighter, as Minion's old-style figures were small and dim at a glance), so the count stands on the words' baseline, and that line is centred beside the icon. Centred apart, the smaller count stood higher; on one baseline with the icon, the words stood above it.
- Every spell page's tab has an icon. The game's spell type icons (upstream's `Icons/Text/spelltype_*.png`, removed 2026-12-28 as the tabs' copies replaced them) are one flat dark bronze that hardly showed on the purple: the tabs' (`<summonspell>`, `<healingspell>`... in `Style/icons.css`, used nowhere else) are `Icons/Interface/TabIcons`, their shape filled with the Units menu's bronze gradient (the one Cavalry's icon has, see Enchantments). Enchantments: Knowledge's book for Tomes, the Units menu's Culture helmet without its ball and ring (`TabIcons/culture.png`, as Faction Traits' Cultures: cut from `Header/CultureUnitsIcon.png` inside the ring, its alpha from how much warmer than the grey ball a pixel is, red over blue, an edge pixel coloured as the nearest solid one, 85% of a square's height (filling it, it stood larger than the other tabs' icons); until 2026-11-12 both had the empire point's crown, `<empirepoint>`, which the game doesn't show for cultures), and the header menu's Dwelling and Cosmic Happenings icons; Siege Projects: the menu's Siege icon for Generic, the book for Tomes, and Hero Skills' Other icon (`<skillpoint>`). A menu picture (`Icons/Interface/DropdownIcons`) has wide empty edges: in a tab it is `wm-tab-pic`, 32px with a -4px margin, its art as large as a 24px text icon's without making the tab taller. Pantheon Tree (Page 1, Page 2) has none.
- Realm Traits' tabs have the realm setup's own category buttons (`RealmTraitButton_Default_Geography`, `_Clime`, `_Inhabitants`, `_Presence`, `_Misc`: `[INTERFACEASSETS]TXA\6?619`, `618`, `620`, `622`, `621`, `hudimages.py export RealmTraitButton`), a map, a sun and snowflake, a helmet, three crowns and a cog, picked by the category's key (`CATEGORY_ICONS`); until 2026-11-14 they had none. `TabIcons/geography.png`... are cut as the Heroes menu's were: masked to their record's margins (fields 14 and 15), the parts crossing that edge (a neighbour's) dropped. The game draws them in a dark bronze at about half alpha, the helmet's horns and the worn spots fainter: opaque from alpha 48, a fainter part darker (to 60%), and filled with the spell tabs' bronze rows (`army.png`'s), 44px on their longer side as theirs.
- A tome source's affinity icons stand with their middle on the capitals' of its name and tier (2026-12-22, the
  maintainer: "the affinity icon at the bottom of spell cards in Search is not aligned horizontally"): they stood 5px
  low, as `icons.css`'s 3px down for a line of text added to the source row's own centring, on the words' box with its
  descenders' room (`.sb-source > :is(empire...)`, `top: -2px`, in `spellbook.css`; the browser puts them on a whole
  pixel, and -3px stood them 0.7px high). On the Spells pages, Search and the Ascension Skills page's
  tome sources, one to six icons (Tome of the Cosmos).
- A spell's source is where its unlock property is given: a tome, a hero skill, an artifact, an adventure, a happening, a building...
- A source has the game's name, read where the game shows it (2026-12-20, the maintainer: "proceed to Spells"). A
  happening is the one whose events give the property, by the happening's own name (`Sources.happening_of`, from
  `worldmap.py`'s `story_events`, which `Happenings.json` is made by): an Oceanic one's prizes too, so the Silver Seas'
  are sources now, linked to their tab of the Oceanic Happenings page (`SB_SOURCE_PAGE`): Lamenters' Call and Light of
  the Depths give Requiem of the Damned, Light of the Depths Glittering Waters, The Great Flood Deluge and Banish
  Waters, Paragon of the Seas the Merfolk Transformation. The first four had no source; by the event's file name, as
  the Cosmic ones were found, The Great Flood's events say "The Great Flooding". What a pack holding one happening alone
  holds is that happening's (`happening_of_pack`): the Fey Invasion's scripts, Toll of Seasons, which `spells.py` had
  typed in. A sub-culture is "<culture>: <sub-culture>" by their names in the game ("Primal: Mire Crocodile",
  "Reaver: Imperial", "Mercantile: Cartel"; were "Primal: Crocodile", "Imperial Reaver Subculture"); a ruler its main
  type's name ("Storm Giant King", was "Giant King: Storm"); an Ancient Wonder's structure its own name, so Pearltide
  Bomb's Pearltide Dome and Wizard's Bombardment's Lost Wizard Tower (were "Pearltide Dome - Ancient Wonder" and
  "Wizard Tower") link to their Gold tab. The Magic Victory research is named by its skill (2026-12-21, the
  maintainer agreed): the six Age of spells' "Age of Affinity", Bind Gold Ancient Wonder's "Bind Gold Ancient Wonder"
  (`Sources.skill_of_sub`, the skill listing the sub-skill that gives the property); all seven were "Magic Victory
  research", the site's words. Enchantments' Dwellings tab takes a tome whose Tags make it a Pact
  (`tomes.tome_kind`, as `TomeExtras.json`'s `kind`), where `spells.py` told them by id (`_pact`, `pirate_bond`,
  `general_research`); the same tomes. A spell needing several unlock properties needs them all (Conjure Elemental: its tome's skill and that affinity dominant), so its sources are what gives the most of them (`Sources.of`): Soul Drain Ritual and Thrall Effigy are the Eldritch Sovereign's (Enthralling Presence) and the Elder Vampire's (Vampire Castle: Foundation) only, as the maintainer knew from play; they listed Heart of the Maer too, which gives only their Soul Unlock, and the Artifacts page's Heart of the Maer listed them (`Relics.json`: an artifact's spells are those it gives all the properties of). What else a spell needs is a Requires part above its sources (`SbRequires`, `SpellBook.json`'s `requires`; the maintainer, 2026-12-20: an Eldritch Sovereign has the two only with a Souls tome, seen in a game of theirs): Soul Drain Ritual and Thrall Effigy "<souls> Souls, from one of:" the six tomes that give Souls when researched and Heart of the Maer; each Age of "One of:" the Tier V tomes of its affinity, the Tome of the Cosmos among them. The words are the site's. A card's sources are no longer run through the status markup (`SbSourceList`): a name holding a status's linked it, with its icon inside the name, on 22 source lines (Tome of the Reaper, Tome of Zeal, Tome of the Construct, Tome of Fey Mists, Pirate Bond, Wizard Tower...).
- An artifact source links to its own tab of the Artifacts page, its card in view (`SB_SOURCE_PAGE`, `#ar-<id>`, which `WmTabs` scrolls to since the next day's change below; the maintainer, 2026-12-20: "clicking on Heart of the Maer doesn't link to the correct page"): it opened the first tab, Giant Kings, where only the Soulcursed artifacts are. A secret spell has two sources since 2026-12-28, the artifact ("Artifact: Secret Scroll of Yaka") and the hero skill that gives it too ("Secret Spell: Yaka", its card on the Hero Skills page); until then one line, "Secret Spell", which opened the Secret Spells tab. A unit's artifact origin (Heart of the Maer's Ghost Ship) has the card's anchor too.
- Every source links to the card it names, on its page and tab, which opens there in view (2026-12-20, the maintainer: "everything should scroll to the location on the page of a link, rather than just the tab it is contained within"; the Culture, Trait and Ruler sources had no link). A sub-culture ("Primal: Ash Sabertooth", "Reaver: Imperial", "Mercantile: Cartel") is its part of its culture's card on the Faction Traits page's Cultures tab, a Giant King clan ("Storm Giant King") its part of the Giant King's card under Ruler Types, a trait its card under Form or Society Traits (a destiny trait's would be the Destiny Traits page's), a hero skill its card on Hero Skills, an Ascension skill's (by `HeroSkillSources.json`) on Ascension, a happening, wonder or landmark its card. A building opens the City Tree it is on (the maintainer: "Vampire Castle links should open the City Tree with Vampire enabled"): `CityTrees.html#building=<the dump's id>`, which ticks Elder Vampire for the Vampire Castle's, picks the culture of a culture's building and shows the tome buildings for a tome's (`BuildingSettings`), and scrolls to it; the address then holds the tree's settings as before. Recall Ruler is no longer listed (2026-12-21, the maintainer: "Recall Ruler was part of the Room of Recall, but in the Evolved mod I have made it inaccessible by linking it to a property the player cannot obtain. It is present only in vanilla"): both Rooms of Recall, its only givers, are switched off by the mod (`Wizard Tower - Unreachable Player Property`, as `citytree.py` leaves them off the City Tree), so `spells.py` counts no switched-off building as a source and leaves out a spell only such buildings give, as it leaves out one nothing gives (`SpellBook.json`'s `left_out`). Mass Recall stays. Bind Leviathan Landmark and Cosmic Wake are not listed either (2026-12-21, the maintainer agreed): the Leviathan Happening's, which Secrets of the Archmages' first story realm runs, and nothing gives their unlock properties, which only the spells hold (Cosmic Wake the happening's own script casts); they were on the Strategic page with no source. `spells.py` leaves out a spell or project one of whose properties is held by nothing but what needs it (`Sources.given_by_none`), whatever the property's name; no other spell has none.
- A link to a card on a page with tabs opens the tab holding it and scrolls to it (lookuputils.js: `AnchorId` makes a card's id of its kind and name, so the link and the page write the same: `hp-` a happening, `lm-` a landmark, `if-` an infestation, `aw-` an Ancient Wonder, `ft-` a Faction Traits or Destiny Traits card or a clan's or sub-culture's part of one, `hs-` a hero skill, `in-` an infusion, `hi-` a hero item by its name and tier (`HbItemName`, `HbItemPage`, 2026-12-21: items of a name differ by tier; a dwelling's House Trade links one); `ar-` an artifact and `fc-` a free city set by their ids, `rt-` a realm trait as before). `ShowAnchor` finds it, opens its tab (`WmTabs`, so every page built on `WmTabs` or `WmBoard`; the Ancient Wonders page its tier), opens a fold holding it, scrolls it to the middle of the window (its top under the pinned strip if it is taller than most of it) and outlines it for two seconds (`.anchor-flash` in `style.css`, as the Realm Traits page's cards flash; an outline, which no card has of its own); again when only the `#` part of the address changes, which loads no page. On a page showing a skill or infusion more than once (an Ascension skill under each of its affinities) the first has the id (`HbAnchoredCard`). The Free Cities page's and the Artifacts page's own scrolling went into it. Links with the card's id: a spell's sources (`SB_SOURCE_PAGE`); a unit's origins at a wonder, landmark or Oceanic happening (`SiteLink`, also Search's) and in an infusion; a hero item's or hero skill's Ancient Wonder (`HbWonderLinks`: "Fractured Tower or Lost Wizard Tower", a story both tell, is a link to each); the old spell card's artifact and Ascension origins. Checked in Edge: the 77 source links of the five Spells pages, each in a newly opened page; the unit origins of the Plague Serpent, Fractured Evoker, Bone Dragon, Hoarfrost Manta and Ghost Ship; the hero items' eight wonders.
- Spells sharing an id with different texts each have their card (`Ancestral Harmony` for each animal); the old pages showed the first's text on every copy.
- What no one can get is left out (`left_out` in the file, with the reason): the property that unlocks it is given by nothing, such as the Empire Tree's Rites, Elemental Bane and Raise Zombies. A story realm's spells are left out too, as are those the data can't tell are unused (`NOT_SPELLS` in `spells.py`, from the maintainer): Construct Population and Signet of Loyalty (not in use), Move Portal (a button that moves a Shrouded Isles portal), Bone Horror Ritual (an old mod spell) and Astral Wisp Ritual (replaced by Astral Keeper Ritual). The Fey Invasion's relic spells and siege projects, which the dump lacks, are in, their texts filled by the tool.
- Upkeep comes from the spell's cost data, so Corrupt Pact, Tyrannical Exploitation and Faithful Whispers show theirs, which the dump leaves out.
- A unit enchantment's card has its Upkeep per Unit (2026-12-17, the maintainer: all Unit Enchantments show their
  upkeep; `SpellBook.json`'s `unit_upkeep`): its own cost data has none (Mage Armor's carries a developer's "Former Upkeep
  3"), as the game charges it on each unit it is on, the game's Unit Enchantment Upkeep ("added to the Unit Upkeep of
  each Unit that is using it"): the Upkeep Link of the unit upgrades it gives (`TUnitUpgradeUpkeep`, "Unit Enchantment
  Upkeep - Cheapest (2/0 per unit)"...), the same for all of one spell's. All 133: 2 Mana (44), 3 Mana (36), 2 Gold 3
  Mana (36), 3 Gold 4 Mana (11), 5 Gold 5 Mana (5), Undead Resentment 2 Gold 1 Souls; the mod changes 9 (Cosmos
  Awakening, Infernal Focus...). "Upkeep per Unit" is the site's label (the game's own is "Base Upkeep per Unit" for a
  unit's); an amount after a gold icon stands 3px further on (`.sb-costs gold + .number-highlight`), as the icon is
  drawn 3px right of its place. A thrall cost is 20px tall as the other resources' (`thralls` in `icons.css`,
  `max-height`, `top` 3px): sized by its width, the 52x66 icon stood 25px tall and pushed its line's words 3px lower
  than the casting points' beside it (Blood Moon Ritual, the maintainer's screenshot).
- Which City and World spells have upkeep with no "Sustained" in their kind (checked for the maintainer's reports to
  Paradox, 2026-12-17; the game's own, the mod changes none): City Spell Shadow Negotiations (3 Gold), Training Regimen
  (10 Mana), Tyrannical Exploitation (3 Mana); World Spell Desecrate Structure (8 Mana), Forest Awareness (20 Mana); and
  the Terraforming Spells Enchanted Bloom (15), Marching Winter (12) and the four Runesteles (5), a kind with no
  sustained form. The other way, Sustained with no upkeep: Covenant of the Faith, Harvest Population, Transmute
  Resources (City), Summon Avatar of the Cosmos and Bind Gold Ancient Wonder (World). The site shows each kind as the
  dump writes it.
- A spell's icon is `SpellBook.json`'s, which `spells.py` chooses (2026-12-19, the maintainer: "go through the Spells
  menu, starting with the icons"), and every page reads it: the spell pages, Search, and through `SpellIconSrc`
  (`Data/src/dataloader.js`) the Faction Creator's tome lists and spell buttons and the old spell card (`showSpell`). It is
  the dump's, the game's own, except where the game draws the unit a spell summons in its place: a summon spell with one
  unit (the maintainer checked in game: Summon Zealot, Balor, Banshee and Lesser Tide Spirit show their unit; a choice,
  Flame Incarnate or Sprite, its icon). No game file holds that picture, as the game draws it from the unit's model; the
  site's are captures of it in `Icons/SummonIcons/<id>.png`, upstream's, a few added with each DLC. The capture is shown
  where the spell's own icon isn't art made for it, which `spells.py` tells by the image's name (`art_for`): 17 have no
  image, most of the others an unset one, Summon Zealot's and Conjure Divine Beacon's is the Pantheon's Berserker's
  Greataxe, Summon Balor's Summon Irregulars' art, Summon Banshee's RaiseZombie; 71 spells. Art made for the spell stays,
  though the game draws the unit (the maintainer prefers it): Summon Lesser Tide Spirit, Animate Flora, Call Militia,
  Conjure Astral Ward, Conjure Elemental, Conjure Orb of Desire, Conjure Weaver Spiders, Vine Prison. `spells.py` warns
  of a spell that wants a capture it doesn't have (a new DLC's summons). Until 2026-12-19 an upstream list of 11 ids
  chose (`incorrectIconOverrideList`; `WRONG_ICON` in `spells.py`), the choice copied in four places: Summon Banshee, not
  on it, showed Raise Zombie's art though its capture was there, and the Faction Creator's tome lists, whose check never
  matched, showed the dump's (Summon Zealot the greataxe).
- The Enchantments page is titled "Enchantments" (upstream: "Unit Enchantments").
- Affected Unit Types are links (`SbRequisite`, `Data/spellbook.js`): most are abilities, which a name links wherever it
  stands, but Merfolk (Silver Seas: a race's Merfolk Transformation) and Fiend are only the game's concepts
  (`GLOBAL.PROPERTIES.MERFOLK`, `.FIEND`), so a type with its icon tag that names a concept is written as a link. Before,
  they had no tooltip (Force of Nature, Cosmic Overdrive, Demonic Siphon; 2026-11-09). "Tier I" stays plain: its concept
  is the tier's upkeep, and Tier IV and V have none.

### Heroes pages

`HTML/HeroEquipment.html`, `HTML/Infusions.html` (Item Forge), `HTML/HeroSkills.html` (Ascension Skills), `HTML/HeroAmbitions.html`, `HTML/HeroGovernance.html` and `HTML/HeroSkillsList.html` (Skill List, titled Hero Skills) are Evolved's own pages, replacing upstream's (same URLs, `?type=<tab>`). They share `Data/heroes.js` and `Style/heroes.css`, on top of the Spells pages' cards (`SbCard`) and board (`WmBoard`): tabs, a search bar, rows of choice buttons and sorts that work across the tabs.

- The things are the dump's, each once: copies with the same contents are one card (a culture's starting Greatsword, five of them), with their DLC if they share one, else none (the base game's copy and a DLC's). A skill's, item's or infusion's ability is drawn as on a unit's card; a passive one is its text, left out where the card's own text says the same word for word (`HbAbility`, since 2026-12-14: 33 infusions say what their passive says, Caretaker, Army Trainer, Blood Sigil, the Runes..., and showed it twice). A passive whose text says more stays: Aura of Disease's gives the 60% its card leaves out, Crowmaster's that its crow lasts 3 turns.
- Equipment: a tab per slot, the items with a tier (the others are the Item Forge's bases): 418 cards for 453 items. Class buttons keep what a class can wear (an item naming no class is anyone's). A card has the item's abilities, its disabled slots, where it comes from (since 2026-12-26 by the game's names, the maintainer: "Yes, do all three, then push.": a quest by its Intro event's title, "Quest: Astral Beamforming" (a Free City's, the Astral Visor set's five, which were "Quest"), "Hero quest: Ride for Vengeance" (the 19 mounts), Where My Bones Rest, Last Symphony, Nuptial Demise (were "Event"); a shop by the item groups it sells, so the Beast Wrangler's 14 Tier 1 Mounts, a group no shop sells in the game, with the mod or without, are no longer "Shop: Beast Wrangler", and the Crocodile, Sabertooth and Skeleton Horse Mounts have no source; on the Skill List a Secret Spell's source is its game name, "Secret Spell: Fanfare of Mercy", the Primal Avatars' "Quest: Pack Runner"..., the Training Camp's "Shop: Training Camp", Inspiring Presence's "Hero quest" (its title is filled in in play); `aow4_diff_tools/heroskills.py`, `heroitems.py`), the classes, and who alone wears it ("Dragon Lord only", "Giant King only": a whole kind of ruler is named by its kind, the game's category name; since 2026-12-26 the heroes most items name, the most common list in the dump, are the ones a card leaves unsaid, where it was the typed `HB_HUMAN_HEROES`, "Champion, Wizard King, Elder Vampire Pureblood", and a whole kind read "Giant Kings"). Sorted by tier, under headings, or by name. Where it comes from is `Data/GEN/HeroItemSources.json` (aow4_diff_tools' `heroitems.py`, by item id; a merged card has all its copies'), a line for each kind, with what it means on hover: Loot (the general item rewards: sites, chests, lairs, resource nodes, quests), a shop (Beast Wrangler, Training Camp, Mystical Seer), a dwelling (Crystal Dwelling, the Free Captain: its trade or its reward when conquered), a culture action (Prospect Province), an Ancient Wonder, happening, quest, event or world crisis, a starting loadout (a ruler type's, a culture's heroes', a Pantheon unlock's), an Item Forge blueprint (the 23 Pantheon hero origins', naming the origin: the Umbral Bow, Giantslayer's Spear...; since 2026-12-07), a culture's or ruler type's default gear (the culture weapons upstream called unobtainable: the game's T1 Unobtainable Items set, which nothing uses), and a faction mount (by form, form trait or Pantheon). 14 cards have none: NPC-only gear (the Free Captain's captains' weapons), class defaults, Camel and Sand Scorpion Mount. A slot's tab picture is drawn larger than a text icon (`hb-tab-pic`), and a class button's icon is centred (icons.css' class icons have a margin-top). Its menu link is the page alone (was `?type=Primary%20Weapon&sort=tier:true`). The site's `deromanize` counts from 0 ("I" is 0): `HbTier` reads an item's tier.
- Item Forge: a tab per kind of infusion, the upgrade's own Type in the game (since 2026-12-26, `infusion_types` in `HeroItemSources.json`; the maintainer: "replace them all with game data"): Damage is the game's damage channels ("Change damage to…"); Ability gives an ability to use; Passive is the rest, True Damage and "+10% Magic Damage" included (upstream counted every name ending in "Damage"). Until then the site told them by `damage_channel` in the id and an ability's having accuracy, which put the four Defense Modes (Shield Wall, Protective Wall, Stone Wall, Nullify), abilities to use with no attack, in Passive. What an infusion fits is read as the game's two filters (`HbForgeFits`): its tag filter against the Item Forge's item types' tags, and each type's own (`upgrade_tag_filter`, "Item Forge Tag Filter - Bow") against the infusion's tags (`HbTagFilter`: "Contains inherited X" holds for X and the tags under it, "Contains X" for X alone). The second came in on 2026-12-07: Whirlwind's filter ("Physical Melee") lets bows and crossbows in, but its tags are melee weapons', so Whirlwind, Power Cleave, Provoke, Assassin's Strike, Consume Chaos and Wail of the Banshee fitted them, and a Bow or Crossbow's ability infusions are only the Pantheon's Pierce Shot and Pull Shot. The kinds of item are the game's Item Forge categories, in its order (since 2026-12-26, `forge_types` in `HeroItemSources.json`, by `heroitems.py`: a type's base item's Sort Category, its name and Display Order): One Handed, Shield, Two Handed, Polearm, Light Ranged, Heavy Ranged, Magical Orb, Grimoire, Staff, Magic Strike Weapons, Other Weapons, Dragon Claw, Eldritch Relic, Giant Weapons, Head, Torso, Legs, Ring, Wand and Trinket (Mounts take none), each with the game's icon of the item its first type forges. A category whose types the forge offers other infusions is a kind for each list, named by its types (`HbForgeTypes`): "One Handed: Cestus", "Light Ranged: Greatbow", "Other Weapons: Pistol and Sword, Sword and Whip or Sword and Crossbow", "Dragon Claw" beside "Dragon Claw: Warclaw", the Giant Weapons' three; 27 kinds, the same types in each as before. Until then they were the hand list `HB_FORGE_KINDS` (a type the first kind one of its tags matches), named by the site ("One-Handed Weapon", "Melee and Thrown Weapon", "Crossbow, Carbine, Magelock or Floating Daggers"...), with upstream's pictures from `Icons/ItemForge` (the Crossbow's `crossbow.png` was upstream's unused `rangedphysical.png`; the Eldritch Relic's the Cosmos relic's die, `UnitIcons/0000049700000A23.png`, at the game's scale, until 2026-11-14 a 128px crop that stood far larger than the other weapons); the Equipment tabs keep seven of those, and the other 16 (`armoredclaw.png`... `warhammer.png`, the two above included) were deleted on 2026-12-26 (the maintainer: "Yes, do all three, then push."). A kind holds only types the forge offers the same infusions, a blueprint's locked ones not counted (a Lance is a Two-Handed Weapon: it lacks only the Quake, Fatal Strikes and Berserker's Rage locked on Pantheon blueprints of Two-Handed Weapons), since 2026-12-07: Ranged Weapon held four lists (Bow and Blowpipe, Crossbow, Carbine, Magelock and Floating Daggers, the Greatbow, and Sword and Crossbow, Pistol or Whip, which have crossbow tags too); and the Javelin, Shatterblades, Sword and Kunai, Net or Throwing Daggers and the Short Spear (a One-Handed Weapon's list), tagged with the bare family name, were in no kind. Copies differing only in what they fit are one card fitting all of it (Death Damage for each claw). What the Pantheon unlocks is the game's, since 2026-12-07 (`infusions` in `HeroItemSources.json`, by `heroitems.py`; it was upstream's hand list `HB_PANTHEON_INFUSIONS`, which marked blueprints' upgrades as infusions, lacked the Giant Kings' and the Fractured Orb's, and held Protective Wall, a Tranquility Pool infusion, and Innate Spell Jammer, not in the dump): an upgrade the forge doesn't offer by itself ("Is Unlockable by default" off) is a Pantheon infusion (14: Bless, Fearless..., "Pantheon unlock"), or locked on a Pantheon hero origin's blueprint, which no other item takes (21: Umbral Demon Slayer on the Umbral Bow, Crowmaster, Giant Hunter...; the card names the blueprint, with its item's picture, and the origin, and fits the blueprint's kind, not what its tag filter lets in), or offered by nothing (Raise Undead, `staff_of_necromancy_equipment_upgrade`: the Staff of Necromancy's blueprint has another), left out. In the game the forge's Blueprints list has these 23 under Pantheon (checked 2026-12-07). An infusion and a blueprint's upgrade with the same words are two cards (Inspiring Presence: the Pantheon's and the Captain's Shield's). Buttons for the materials, in the Magic Materials page's order (its sets in the files' order, each set's materials by name, read from `Data/GEN/MagicMaterials.json` since 2026-12-26, where it was the typed `HB_MATERIALS`), with the Pantheon's (its infusions and blueprints' upgrades), and for the kinds of item; sorted by points, under headings, or by name. `?material=<name>` (the Magic Materials page's link) picks a material.
- Ascension Skills: a tab per affinity of the tomes an Ascension needs (the game's: `Data/GEN/TomeExtras.json`'s `ascensions`, see Tomes; a dual tome's skill on both, Cosmos Chosen on all six). A card lists the tomes as the Spells pages list a tome source, the spell it unlocks as an artifact's spells are listed (`SpellList`; SpellBook.json's "Hero Skill" source by the skill's name, `AscensionSpells`), and the units it lets cities draft.
- Ambitions: one list (the tab bar hides when there is one tab): the major and minor ambition's goal and Renown, the skill the major one gives. Those the game offers neither rulers nor heroes are left out (Necromancer, Martyr: the dump's `available_to_rulers` and `available_to_non_rulers` are both false; since 2026-12-26, where the site looked for "WIP" in their text). A skill whose text is the game's general "Unit has:", which the dump gives alone, lists what it gives under it, linked (2026-12-18, the maintainer: "Demolitionist has no text"; `HeroSkillSources.json`'s `ambition_rewards`, from aow4_diff_tools' heroskills.py, the trait's Unit Properties; `AmbitionRewardText`): Conqueror's Demolitionist Summon Devastator Sphere, Fearmonger's Intimidating the Intimidating Aura and Vicious Killer. The Faction Creator's ambition tooltip and Search have them too.
- Governance: Rulers (Champion, Wizard King, Dragon Lord, Eldritch Sovereign, Giant King, Elder Vampire: the game gives a ruler type's governor with it) and Heroes (the other ten); the benefits by Renown level. The dump has the Giant King's four times, one per clan, each enabling its own giants: four cards, named by their ruler type ("Fire Giant King"). Which are a ruler's is the game's since 2026-12-26 (`governors` in `HeroSkillSources.json`, by `heroskills.py`: those a ruler type's Lord Type Template gives, found in the dump by name and their levels' letters, `HbGovernors`), where it was six ids typed in `HB_RULER_GOVERNORS` and the clan read from the level text ("Fire Clan").
- Skill List: tabs Class (by class, in the game's order: Warrior, Defender, Ranger, Elementalist, Ritualist, Warlock, Battlesaint, Death Knight, Spellblade), Ruler (by kind of ruler in the game's order; the Giant King's shared skills, then each ruler type's own under its name, Storm, Frost, Rock and Fire Giant King), Signature (by the property that offers it: Astral…; its icon is the unit panel's Signature Skill button, `Icons/Interface/SignatureSkill.png` from `SignatureSkill_DEFAULT`, drawn at 28px as `hb-tab-icon`), Affinity and Other (Training Camp, the shop's name, since 2026-12-26 a source's kind Shop; Secret Spells, Quests and Adventures, Ruler Backgrounds), sorted by tree (under headings, in the tree's rows) or name. Class buttons keep a class's tree and the other tabs' skills; Active and Passive go by the ability a skill gives. A card names the skills it requires (any one of them, as the Hero Builder reads `required_skills`) and those it can't be taken with. Ascensions are on their own page. `heroskills.py` in aow4_diff_tools writes `Data/GEN/HeroSkillSources.json`: what gives a skill outside the trees, and the 85 the dump has that no one can get (the Invalid Hero Skills group, the old Ritualist and Wizard King I-III chains, nameless ones, 13 Pantheon skills now the Pantheon weapons' infusions), which upstream's list showed. Inspiring Presence is in the Invalid group but an event gives it (the Shrouded Arcanum, a hero quest), so it is in. Its wonder was "Cinren's Arcanum" until 2026-12-21, a name made from the event's, which linked to no card (the maintainer: "Cinren's Arcanum should be a variant of the Shrouded Arcanum"): Cinren's Arcanum is one of the names the Shrouded Arcanum's story Cinren's Carousal appears as, and `heroskills.py` now finds a site event's wonder as the game ties them, by the wonder's adventure sets, so the link opens the Shrouded Arcanum's card.
  A signature skill's card has its own text where the dump gives it none, in place of its passive, and names the skills
  it unlocks, as the Hero Builder's tooltip (2026-12-15, below); the dump's line break after a list loses one `<br>`
  there too (`HbCard`). So a Giant King's first-tier rune is two cards, one per slot: 10 Mana and 20, unlocking other
  skills (Reflecting Rune: Warding Aura and Lightning Strikes; Phaselock and Blink). A dedication skill's card says the
  affinity it is unlocked by ("Unlocked by: 8 Materium Affinity"); one unlocked by another skill has it as Requires.
  Since 2026-12-26 (the maintainer: "Yes, replace them all with game data and fix Raise Undead") the trees are the
  game's, from `HeroSkillSources.json` (`heroskills.py`): `classes` (the hero archetypes with a skill tree of their own,
  by Display Order, with the class icon tag their name carries; `HbClasses`, also the Equipment page's and the Builds
  list's class buttons and chips), `rulers` (the kinds of ruler the Faction Creator offers, by Display Order, and their
  types), `trees` (a tree skill's class or ruler and ruler type), `signature` (a signature skill's heading: its
  property's affinities, the same headings as before) and `affinity` (the skills the game's Affinity skill group
  holds, the same 52). These were typed lists and name rules: `HB_CLASSES` (the classes and their icons, martial and
  magic ones mixed), a class tree told by the class tag in its name, `HB_RULERS` (a tree's name to its ruler), a Giant
  clan read from the group's name ("Giant King: Fire Clan"), the signature heading from the property's name ("Astral
  Property") and the affinity skills by their group's name. A dump text that lost a number is the game's too
  (`LOST_VALUE` in `heroskills.py`, put on the skill at load by `dataloader.js`): Raise Undead read "revived with % of
  its total Hit Points", which is 60% in the game, on its card, the Hero Builder and Search.
- `Spells.html?skill=` and `?governance=` (a unit's origins link there) show these cards; the Giant King's governance its four.
- Upstream's hero cards and lists are gone from `Data/Builder.js` (`showItem`, `showSkill`, `showHeroGov`, `showInfusionListEntrySmall`, `findItemsWithArgument` and the like); `showHeroTrait` stays for the Faction Creator's ambition tooltips.

### Empire pages

`HTML/PantheonTree.html`, `HTML/DestinyTraits.html`, `HTML/FactionCreation.html` (Faction Traits) and `HTML/Artifacts.html` are Evolved's own pages, replacing upstream's (same URLs, `?type=<tab>`); the Empire Tree is its own (above). They share `Data/empire.js` and `Style/empire.css`, on the Heroes pages' cards (`HbCard`, `Data/heroes.js`) and the board (`WmBoard`), and have title icons made from their menu icons (above), as the Heroes pages' are.

- The traits are the dump's (`Traits.json`): those in use (`enabled`), each once. Their pictures are the dump's `Icons/TraitIcons`. Ruler types with their clans, bloodlines and dragons, cultures with their sub-cultures, forms, hero classes and the prophecies' readings are `Data/GEN/FactionCreation.json`'s, the game's since 2026-12-28 (below); a reading's objectives, rewards and what they grant are the game's (`Data/GEN/Prophecies.json`, below); artifacts are `Relics.json` (`artifacts.py`).
- Faction Traits: tabs Form Traits (by group: Offense, Defense, Utility, Mounts, Adaptations, Flaws; or by points), Society Traits (by affinity, the Pantheon's last), Prophecies, Ruler Types and Cultures. Affinity buttons work across the tabs (a trait's, a reading's, a culture's), and buttons for the Pantheon's traits and the good and evil ones. A card has the trait's effects, starting bonus (an empire skill or structure by name), what it can't be taken with, its units (`StructurePredictions.json`), and its points, alignment and affinities at its foot. The 16 society traits the faction creator doesn't show at first (`front_end` false) are the Pantheon's: `PantheonTree.json` has every one.
- What a faction is made of comes from the game with the mod (2026-12-28, the maintainer: "start on Faction Traits"): `Data/GEN/FactionCreation.json` is written by aow4_diff_tools' `factions.py` (`update_site.bat`), in place of upstream's hand-typed file of the same name. Its 104 entries keep their ids (share links, pictures and the page's anchors go by them, found again by `resid`), and are in the game's order. Each has its own texts, filled in with the game's values (`bio`, `lore`, `description`; `FactionText` in `Data/Builder.js` joins them for the cards, tooltips and `Spells.html?trait=`), where the old file named the ids of up to three texts. What was wrong: the Architect had no DLC badge (Archon Prophecy) and its six affinities were told in the site's words; Mystic's Attunement had the game's text, not the mod's; Reaver's Federate had an old text the game no longer shows, without "Start with +5 Recruitment Points and some culture units available in Rally of the Lieges" (its resource names `…@FEDERATED@DESCRIPTION`, not `…@FEDERATE@DESCRIPTION`; both are the game's, the mod changes neither); the Simian form had no bio; the Giant King's card began with a paragraph no screen shows; a dragon had one claw of its three, called "Astral dragon claw item" (now "Dragon Claw, Armored Claw or Warclaw").
- What can't go together is the game's too (`Data/GEN/TraitExtras.json`, the same script: for each trait of the dump, the traits, cultures and sub-cultures it can't go with), from both ways the game says it, a trait's Incompatible Race Traits and its tag filter; the dump has only the first. So Mounts say Children of the Waves, Primal says five Adaptations (not the Hunters), Oathsworn: Righteousness the seven evil traits, Mercantile: Cartel the Chosen Uniters, White Wolf Mounts Pack Tactics; and a ruler type says the classes it can't have (a Dragon Lord or Giant King is no Ranger; an Eldritch Sovereign no Warrior, Defender, Ranger, Death Knight or Spellblade), which the Faction Creator had typed in. "Fabled Hunters" on Mystic and Oathsworn was wrong. A list that is a whole group is told as one: "Other Mounts", "All Mounts" (`IncompatibleNames`). What only a sub-culture can't have stands under it (`.em-without`).
- The five tabs' icons are all in the tabs' bronze (2026-12-28, the maintainer: "The icons on the tabs are now a bit mixed, both silver and gold."): Form Traits' banner is `TabIcons/army.png` (was the silver `<unit>`), Ruler Types' crown `TabIcons/presence.png`, and Society Traits' `TabIcons/society.png` the general skills' crown in its ball (`TML/empiregeneral.png`), the ball a disc in `army.png`'s bronze rows with the crown cut out, 40px in 48.
- The groups of form traits, their order and which allow only one ("Mounts (only one)": Adaptations, Mounts, Flaws) are the game's (`TraitExtras.json`'s `form_groups`), in place of a typed list. A culture's and a sub-culture's own affinity point stands at its name or foot ("+1 [order]"), and the affinity buttons find a culture by its sub-cultures' and a ruler type by its types' as well.
- The ruler and culture cards' texts keep the game's own links alone (`WmGameText`), as the Heroes cards do: the site's linking of words made "Dragon" of "Dragon Claw" a link to the Dragon ability.
- Prophecies: each Vision's readings (6, 3 and 3) by affinity, under the Vision's name: starting bonus, objectives, defenders, rewards, what a reward grants, Rally units. A reading's name is the game's, the title of its quest's first event, the only name the game gives it (its quest's Name is empty; `Prophecies.json`'s `name`, 2026-12-17, the maintainer: game data for all): Destiny of Nature..., Promise of Paradise (Order), Paradise, Lost (Nature), Foundations of Paradise (Materium), Desolations of Magic, of War, of Death. `FactionCreation.json` has it (`factions.py`, since 2026-12-28; `AddExtraData` until then), so the faction creator's reading button and a unit's Vision icon ("Unit added by Faction Trait Vision of Destiny: Destiny of Order") say it too; upstream's names ("Visions of Destiny : Nature Affinity: Cultivators", "Visions of Promise : Nature") are in no game text. The Visions (society traits) have no card of their own since 2026-12-17 (the maintainer's call): their lore and three effects told nothing the readings don't, and each took a place in its group, leaving the Vision of Destiny's seven cards a row with two gaps. A reading's card is the game's quest (`Data/GEN/Prophecies.json`, aow4_diff_tools' prophecies.py, 2026-12-16; `EmProphecies`, `EmProphecyLine`): its objectives as the quest screen words them ("0/500 Nature Flourished", "0/8 Increase Nature Affinity": the count the objective asks, its text the objective's, the intro event's or its kind's), its rewards the lines the quest's closing event shows, with the numbers that event passes (Cultivators' "All cities gain Mana income equal to 50% of their Food income", Ruin of Chaos' "Experience 50% faster": all.json fills such shared texts with one value, 20), and a block for each property or world crisis a reward gives, with its name and text (Mark of Nature, Age of Magic, Age of Death). Above its objectives, its Starting Bonus (2026-12-17, the maintainer's changes sheet had them and the site nowhere): the lines its button on the Vision's opening event and its quest's intro event show, those of the macros they run too (`start`): the affinity it gives (+2 for a Vision of Destiny's, +1 for the others'), Ruin of Astral's "Gain 10 Mana per turn.", Chaos' 20 Draft in the Throne City, Shadow's 5 Souls per turn, Promise of Materium's 10 City Stability per Magic Material, and Promise of Order's and Nature's unit, "You gain a Paladin of the {EventRace}." (a Glade Runner). The event's names stay as the site's event texts leave them, `{PlayerLeader}` and `{EventRace}` in event colour, not spaced as all.json's ("Player Leader", "You gain a Event Unit of the Event Race."). Not the Vision's offer of the path ("The Prophecy will set your {EventRace} on a path to Nature.") or why a button is unavailable. The game's Vision of Promise trait lists none of it in its three effects; its fourth text (`EFFECT_4`: "Order Affinity: Gain a Paladin", Materium's Stability, Nature's Glade Runner) is the game's but in no resource. Under the objectives, Promise of Nature's Defenders (`defenders`, `EmDefenders`): the three armies its intro event can spawn at the ruins, one by a roll of 0 to 2: a Fire Dragon, 3 Fire Wyverns and 2 Bone Wyverns; a Balor, a Nightmare, 2 Inferno Hounds and 2 Gremlins; a Horned God, an Entwined Scourge, an Entwined Protector, a Nymph and 2 Entwined Thralls. A row each, "or" between them, a count before a unit there is more than one of (`.em-count`), folded away as a long unit list is (a `details`, at the maintainer's word). Upstream's hand-written `objective`, `rewards` and `amount` (Cultivators had no Mana reward, Nature's objective no affinity) are gone from FactionCreation.json, and `showTraitSetup`'s old blocks for them from `Data/Builder.js`. Its tab's icon (`TabIcons/prophecy.png`) is the eye with a star for a pupil on the game's prophecy quests (`Parchment_Deco_ProphecyTraitQuest`, `[INTERFACEASSETS]TXA\8?218`): its almond alone (inside two circles through its corners and lids, as the rune ring crosses its corners), its 1-2px lines thickened (a 5px max filter) to read at a tab's size, in the spell tabs' bronze rows, 44px wide. The game has no prophecy icon of its own (no eye, nor any other); until 2026-11-14 the tab had the quest points' yellow star (`<questpoints>`), which still marks a destiny trait's card. A ruler type's card lists its dragon types, clans or bloodlines; a culture's its sub-cultures, under the culture's own word for them (School, Oath, Leading Cult, Starting Affinity, Primal Animal: the game's, `Cultures.json`'s `heading`; "Subcultures" until 2026-12-18, the maintainer's call), each with its text (`description`, else the faction creation's `fpg_description`: Mercantile's Cartel and Barony have only that one, which the card didn't read until 2026-12-18, so they were names on one line), the Architect's six, which the data has no text for, by name on one line; and links its units page.
- Destiny Traits: the eight marks, each with the race council's event that gives it, what must hold for the event to come, and the event under a fold with what each choice gives and costs, as a Happening's (`EmDestinyEvent`; `Data/GEN/DestinyTraits.json`, aow4_diff_tools' `destinytraits.py`, 2026-12-28, the maintainer: "move on to Destiny Traits"). Until then the conditions were upstream's, typed by hand, and called the event a quest; the game calls it an event ("they approach the race keeper in an event"). Read from the events' scripts, they differ in these: the Mark of the Dove asks for no war you *declared* (upstream: no war), so one declared on you doesn't stop it; the Butcher's recent battles are those of the last 7 turns; none can come in a game's first 13 turns; the Butcher is also given by an event of a story realm (Secrets of the Archmages' Mayhem Begets Carnage). The Wildspeaker's "25% of your units are animals" is gone: the game divides all units by the animals instead, which always passes. A "High" amount of Imperium or Knowledge is no fixed number: the game starts from a flat base and adds shares of your income, army and cities, so the card says so; the choices' High, Medium and Low costs are of the same kind, as on the Happenings. The council's own words name your race with a value only play knows, "(your race)" in event colour. `Data/Builder.js`' `showTrait` had the old conditions too, on a card nothing opened; they are gone from it.
- Artifacts: a tab per DLC with its logo, made from the DLCs the data has (named by the DLC, `DlcName`, but for the Secret Spells, `EM_ARTIFACT_LABELS`); the tab ids are the old page's (`Giants`, `Fractured`, `Secret`, `SilverSeas`), which a unit's origins link to (`ArtifactTab`). A menhir's blessing is spelled out, then the spells (`SpellList`), units and lore. The menu links the page alone (was `?type=Giants&`). All of it is the game's since 2026-12-28 (the maintainer: "start on Artifacts"; `Data/GEN/Relics.json`, aow4_diff_tools' `artifacts.py`), in place of upstream's hand-typed list, whose 38 artifacts, names, texts, pictures and DLCs all proved right. New is where each comes from (`EmArtifactSource`), at the foot of its card: a fated region and the realm trait that brings it (Echoes of The Fracturing, Legends of Myrrida), a Free Captain's quest and the bond it needs, the Crystal Dwelling's House Trades with bond and cost, the Shrouded Arcanum's story, the Oceanic happening; each links to its card. A quest whose name the game fills in part of (Curse of the {TreasureName}) is only "Quest". Three come from story realms alone (Ysariel's and Thulyana's scrolls, the Horn of Mercy), which their cards name; their spells can be had in any realm through the Pantheon's Secret Spells. A spell named in a text is white, not a link (`text_of` in aow4_diff_tools): it was underlined with nothing behind it, and the card links the spell below. The Horn of Mercy is no Secret Scroll, so every card says Artifact.
- Pantheon Tree: the game's trees (`Data/GEN/PantheonTree.json`, aow4_diff_tools' `pantheon.py`, 2026-12-28, the maintainer: "start the Pantheon Tree"; until then upstream's hand-made `Pantheon_Tree.json`, its kinds guessed here from its ids and pictures and its cards found by name): the game's two pages as tabs, each unlock where the game places it (at three quarters of the game's units, as upstream's file had them), with the game's lines to the ones it opens, the realms' too (upstream's had none). A page's base game tree is drawn a part at a time (the nodes its lines join: Page 1's realms, left tree, Item Forge tree and right tree; Page 2's two banners, its main tree and the one on the right), from the game's left to its right, which a window too narrow for them wraps; the DLC trees (Dragon Lords, Eldritch Realms, Giant Kings: outfits) after them, side by side under "DLC Outfits", on Page 1, where the game's screen shows them (its Page 1 counts 190 rewards, 173 + 17: the maintainer's screenshots of 2026-12-28), in its order. Each page is the game's panel (since 2026-12-28, the maintainer, with screenshots of the game's two pages: "Can we reproduce the art as well?"), scrolling alone where the window is narrow: its heading, "Pantheon Rewards (190/190)" in the game's letters and colour with its glow (the site counts what is found, the game what is owned), its gold frame, and its background, drawn as the game's (`EmPantheonBackdrop`, on a canvas under the trees): a dark radial gradient, swirls and embers, black at either side, tinted teal. The game mixes them in linear light, not in the colours as a browser does, which gives its clouds their blue, so the site mixes them so too, on a grid of 3px cells the browser stretches (some 100ms for Page 1; again when the panel changes size). It is a still moment of the game's drifting swirls, placed by a fixed seed. Measured on the screenshots: the tint keeps 40% of the blue light (the game's clouds are 1.2 to 1.3 times as blue as green; ours now within a few levels of the game's, whole panel); a panel smaller than the game's (its is some 2580 by 850 pixels at 1080p) also takes swirls from round it, so it is as covered as the middle of the game's. Its pictures are the game's (MagicFX_Swirl_A, _B, MagicFX_Ember: `Icons/Interface/MagicFX/`, from `pantheon.py`). Every node, of whatever kind, is the game's (`.em-pan-node`, PantheonItemTreeScreen.xaml, its sizes in its units, `--pan-unit`, 0.625px each: `EM_PANTHEON_ART_SCALE`): a disc of #002233 to black with a rim of cyan to light blue, 50px across, its picture 44px, rising and growing on hover as the game's; the lines its unlocked ones, cyan on dark blue; a DLC's badge at its bottom left as the game's. The art was first drawn at the places' own scale (0.75px, a node of 60px) and went back to the node's old 50px the same day (the maintainer: "I'd rather have the previous, smaller, scale. This is too large."). Until 2026-12-28 a node was lighter at its middle (a grey-blue radial gradient) with a ring in the lines' blue, on the Empire Tree's panel. Until 2026-11-14 a node had upstream's frame for its kind, nine colours and pictures borrowed from elsewhere (a blue disc for an origin, a green one for a mount, a red square for an infusion, a black shield for a banner...), with a swatch of it on each kind button, and a weapon's and an outfit's were black discs their dark icons were lost on. Its picture is the game's (`Icons/PantheonTree/`, written by `pantheon.py`). Hovering one shows the card of what it gives where the site has one: the society trait's, the Item Forge's infusion, the mount's item (the dump's, by the game's links); else the game's tooltip of it: its name, kind (an Item Forge type by its category in the forge: "Item Forge: One Handed", "Item Forge: Wand") and text, the values the game fills in filled ("Unlock Tyrant's Sword and Shield. Unlocks the Tyrant's Shield blueprint in the Item Forge."), an origin's loadout under its name ("Ruler starts with: ..."), a realm's Pantheon level (the game's "Requires Pantheon level"), and a cosmetic's or Item Forge type's picture large. Innate Spell Jammer, which the dump lacks, has the game's text. The kind buttons are the game's kinds; Armor is new (the Item Forge's head, torso and legs, which upstream called trinkets). The search and a kind's (text) button leave what they find as it is and draw the rest as the game's locked nodes (a dark rim, the picture at a third) and lines (dark grey), a line staying lit between two nodes found; the tabs and the headings count what is found. Until 2026-12-28 they ringed what they found in gold (`.em-pan-lit`) and faded the rest to 20%.
- `Spells.html?trait=` (a unit's origins) shows the Faction Traits page's card. Upstream's cards and lists for these are gone from `Data/Builder.js` (`showRelic`, `showAllRelics`, `showDestinyTrait`, `showTraitsWithArgument` and their finders); `showTrait` stays for the Faction Creator's tooltips and anything the new lists lack.

### Abilities pages

`HTML/Abilities.html` (Active Abilities), `HTML/Passives.html` and `HTML/StatusEffects.html` are Evolved's own pages, replacing upstream's lists (same URLs, `?type=<tab>`; 2026-11-18). They share `Data/abilities.js` and `Style/abilities.css`, on the Heroes pages' cards (`HbCard`) and the board (`WmBoard`), with title icons made from their menu icons (above). Upstream's Abilities page had no header.

- The abilities are the dump's (`Abilities.json`) and the 70 of `LinkedAbilities.json` (no unit has them from the start: Fire Bomb, Sprint), each once; not the unit card's resistance lines (an entry per level, "Frost Protection" with no text, which a unit's `resistances` name) or the deprecated unit's placeholder.
- Only what a player meets in the game, not what is only in its files (2026-11-18): what a unit in play has (not a deprecated one), a hero skill the Hero Skills page lists, a hero item (one with a tier, or a base item the Item Forge makes: the Eldritch Relics' Mind Spike, the Grimoires' Steel Spike), an infusion, or a unit's medal; else what the game gives in play by other means, which `inplay.py` in aow4_diff_tools traces (`Data/GEN/AbilitiesInPlay.json`, its `left_out` with why). It follows what holds an ability's or a status effect's id up to something the site judges (a unit, skill, item, infusion, spell of the spell book, tome, structure) or to the top: a status effect through its descriptions, a unit's dynamic property data through the group it names, an ability an in-play plugin shows by its name (the Puppeteer signature skill turns Enthrall into Puppeteer's Domination) or whose tag an in-play skill names (the Eldritch Sovereign's Forbidden Tome skills give Fire Hex, Mass Plague, Renew... by tag). A reference under a filter, an immunity, a requisite or an opposing status effect only names a thing. It is left out when every way up ends in a hero skill or spell no one can get, a deprecated unit, a story realm (a `StoryRealm` or `Base_<Affinity>Realm` pack; the handcrafted regions' `TSR_` packs are normal realms'), a resource named DISABLED, Invalid, DEPRECATED, Test or Cheat Script, or in a part nothing holds; an event, happening, map site or trigger at the top is a way into the game ("Dummy" is no sign of unused: the Forgotten Temple's Doomed is a "Dummy Property"). Copies on one card count if one of them is in play.
- Every card says what has the ability: units (folded past 4), hero skills, hero items and infusions (those a player can get, as the Heroes pages list them: icon and name, its card on hover), and for a medal's the units whose medal it is. The list is `WmThingList` in `worldmap.js` (was `AbThingList` here; a tome's skills in Search use it too). The map of what has each ability (`AbUsers`, about 90ms) is made when a card first wants it: `AbLoad` reads only what the lists need, which Search waits for.
- And what gives it (2026-12-25, the maintainer: "please have it mention the Enchantments (also for Overcharge and any others). All Abilities that are duplicated should clearly name their source"): Unit Enchantments, the spells of the spell book whose upgrades give it (`UnitEnchantments.json`'s abilities: Tuning Kits' Overcharge, Staves of Mending's Mending Touch, the Dormant Enchantment's Awaken, Bounty Hunter's Writ's Assign Bounty; 15 cards), as a tome's spells are listed (`SpellList`, the spell's card on hover). Of what no unit has from the start, what `inplay.py` traces it up to (`AbilitiesInPlay.json`'s `given_by`, 50 abilities): the hero skill (a Forbidden Tome signature skill for Fire Hex, the four Disciplines for Lesser Evocation, Ascension: Frost Reaper and Ice Focus for Ice Nova), "Gained in play by" the units that gain it (the Peacebringer's Arrow of Harmony as a Sworn Paragon, the Brewer Ogre's Frigid Belch after Drink, the Sand Scorpion's Sand Shift, the Seamare's Water Shift, the Calamity Dragon's Rip Mask of Calamity), and "Champion medal of" for Sprint (a unit type's medal reward, Champion Medal: Sprint, by its 57 units' medals). And "Given by" what the site shows as a source as a spell's are (`SbSource`, the same links: kind, name, its page's card), which `inplay.py` names on the way up (`given_by` entries with a `name`; the maintainer, 2026-12-25: "The "something in play gives it" abilities should be fixed, you already have the sources for each"): Realm Trait: The Ashen War for the Reshaper dragons' three gifts (their properties are in its pack), Ancient Wonder: Archon Observatory for Free Their Souls (its event's script), Trait: Herbivore for Consume Flora, Trait: Ritual Cannibals and Ancient Wonder: Uncharted Harbor for Corpse Eating, Ruler: Eldritch Sovereign for Eldritch Mind Control, Hero Ambition: Conqueror for Summon Devastator Sphere (its Victorious Throne Siege ambition rewards the Demolitionist trait), and Oceanic Happening: Procession of the Drowned beside the Seamare for Water Shift. The links Realm Trait (`RealmTraits.html#rt-<name>`) and Hero Ambition (`HeroAmbitions.html#ha-<name>`, whose cards now have anchors, `HbAnchoredCard`) are new in `SB_SOURCE_PAGE`. On an ability card they are the lists' size and colour (15px), not a spell card's foot. No card says "No unit has it from the start: something in play gives it" any more; it is left for one whose source the site can't name. A hero skill whose name other skills a player can get share has its heading after it, as two cards are: Curse (Death Knight) and Curse (Warlock), Raise Undead (Death Knight) and Raise Undead (Warlock). So every pair of cards with one name now names a different source (43 names have more than one card; Mending Touch and Overcharge, the hero skill's and the enchantment's, named none on the second).
- Active Abilities: a tab per kind, by the game's requisites (Melee, Ranged for Missile, Magic, Support, Debuff, Summoning, Movement or Teleport; Other has none), as the game's concepts name them (Debuff, Summoning, Movement Ability). A card is the ability as on a unit's card (`GetAbilityToolTip`). The dump has an ability once per unit or item that has it (Melee Strike 312 times): copies the same but for what their owner adds are one card, which shows the effects all of them have, the icon most have, and the damage when all deal the same, else from the least to the most of any kind with the kinds' icons ("14–33" and six for Charge Strike; "Some units and items add more effects to it"). Damage and action buttons; sorted by name, most damage or range. Left out: the abilities of old hero skills nothing gives (HS - Artillerist, HS - Mage - Channel Power and Temporal Plague, HS - Sanctify, the old Ritualist's Conjure Astral Ward, Conjure Wildgrowth and Undying Loyalty, the old signature skills' Draining Blade, Mass Rejuvenation, Restoration and Summon Elemental: spells of those names are on the Spells pages), Inspiring Resistance (a hero trait nothing gives), the Battlesaint's old Bless and Empowering Bond (skills Hero Skills leaves out) and Magic Rebuke (the Fracture's).
- Passives: tabs Units (a unit's own passives, and its movement, terrain walks, camouflage, size, origin: Floating, Forest Walk, Large Target, Cannot be Displaced, Magic Origin, Cavalry), Heroes (a skill's, item's or infusion's) and Champion Medals (a unit's medal reward that names it: Champion Heal and the like; not the +10 Hit Points every unit's medals give). A passive on several is on each tab. Sorted by name or by how many units have it. A unit's type and class aren't listed (`unit_types` and `unit_classes` in `AbilityExtras.json`: the secondary passives the game writes in one group of texts, `UPGRADES_CORE_UNITPROPERTIES@`, the types Animal, Undead, Fiend... Spider and Penguin, the classes the Units menu's Class pages with Settler and Civilian): the Units menu's Types and Class pages group the units by them, and a unit card's icon for each, or a link to one, shows its text. For a few hours on 2026-11-18 they had tabs of their own, Unit Types and Unit Classes. Until then Unit Types held all secondary passives, and an Other tab what nothing in play has: the Dragon Lords' Auras (only their old "HS - <Affinity> Aura - DISABLED" skills hold them), Cull the Weak and Resistance Training (an "Invalid" and a "DISABLED" skill's), and the seven Primal Communions, the Primal subcultures' enchantments' passives, which the dump has only for the invalid "HS - Primal Fury" skills: the enchantments are on the Enchantments page, as no other enchantment's passives are here.
- Status Effects: the dump's own list (`Data/EN/StatusEffects.json`, 320; upstream's hand-made `Data/GEN/StatusEffects.json` had 245 and lacked Bleeding, Chilled, Doomed...), tabs Negative and Positive as the game counts them. `statuseffects.py` in aow4_diff_tools writes `Data/GEN/StatusEffects.json` (now its own, read as `jsonStatusEffects`: `{effects: [{slug, name, tags, kinds, stacks, counters, dispellable}]}`) from the game's status effect descriptions (`TMagicStatusEffectDescription`): AI Is Positive (what the dispels' Positive Filter reads), Max Stacks, Opposing Status Effect Descriptions (what it counters) and the type "Status Effect - Dispelable" that dispels and cleanses remove. Refuged and Gilded are described both ways and are on both tabs; the mind control effects (Dominated, Possessed, Final Ultimatum) have no description and are negative. The flag is left at its default (positive) on a few that read as negative: Yearning for the Song (a Morale loss) and the handcrafted regions' events' Decreased Defense, Slowed Movement and Soaked (the maintainer is reporting them to Paradox; the site keeps the game's word). Left out (`inplay.py`, 27 cards): the affinity hero traits (Elevated, Withered, Lucky... the Affinity Cost and Reward actions are "[DEPRECATED]"; the rest story realms' and cheat scripts'), Inspired and Traumatized, the Empire Tree's Rites (Rite of Fanaticism, Rite of Stoic Defense: spells no one can get), Channel Power and Fortified Summons (old hero skills'), Hyper-Awareness's status copy (units and the infusion have its passive), the statuses spells applied before they changed (Earth Shatter, Wrath of the Emperor, Static Shields), and Evolved's own copies nothing applies (`8D1FD0C9…`: Destructive Regrowth, Earth Shatter, Retaliating Growths, Shifting Phase, Static Shields, Wrath of the Emperor; the game's copies of Destructive Regrowth and Retaliating Growths are applied, and Final Ultimatum is Evolved's copy, the game's being unused). A card has the units that have it from the start, its stacks, whether it is dispellable, and what it counters where its text doesn't say (28 of 32 say it: "Strengthened counters Weakened"; not Encouraged and Demoralized, Lamenters' Song and Yearning for the Song). Buttons for Stacking, Dispellable, Not dispellable and Has a counter. `HTML/Synergies.html` (not in the menu) read the new file until it was removed (2026-12-04). The tabs' and cards' arrows are the game's text icons `<warningnegative>` and `<warningpositive>` (`Icons/TML`), the unit banner's: `tmlicons.py` cut their atlas boxes whole, with the white edges of their neighbours around them, and now clears the empty margins the atlas gives each image (2026-11-18; no other text icon has any).
- What the pages took from hand-typed lists is the game's (2026-12-29, the maintainer: "Let's move on to the Abilities menu."): `Data/GEN/AbilityExtras.json`, written by `abilities.py` in aow4_diff_tools, has what an ability costs to use (`actions`: "Full Action (Continue)", "Leave One Point"; the action buttons' and a card's action's words on hover, some of which were wrong: a Full Action Continue "can still move", a Repeating attack "can be used again while Action Points last"), the medal ranks' names, which passives are a unit's class or type or mark a deprecated unit (`depCheckResID`, `getUnitTypeTag`, `IsUnitClass`; `inplay.py` reads them too), and the description of an ability the dump lost words of (`texts`: Dire Queen's "+25 Hit Points per defending Penguin" was "per defending at the start of combat").
- Status effects that share a name name what gives them (2026-12-29): `given_by` has the 16 in play that share theirs with one of other words (Doomed, Elemental Infusion, Focused Aim, Inexorable Cast, Mastered Focus, Sharpened Conjure Weapon), so Elemental Infusion's four cards say Discipline of Earth, Flames, Frost or Storms. Only those: no other status lists what inflicts it.
- And what same-named cards still didn't tell apart (2026-12-29): a unit that differs by sub-culture has it after its name where not all its copies have the ability (Seal Bolts: Sealbearer (Righteousness), (Harmony) or (Strife); an Animist's Primal animal; `AbSubcultures`), and an affinity or signature skill only some rulers are offered says which on its own card, and here where that tells it from another of its name (`HeroSkillSources.json`'s `kept_to`, `heroskills.py`: the Dragon Lord's or Giant King's Ancient of Earth, the Eldritch Sovereign's or Elder Vampire's Ancient One). So the four Cascading Runes and Grand Cascading Runes name their Giant King (the maintainer: "I believe the 4 Cascading Runes are tied to the Giant King types."): "Signature Skill · Astral · Frost Giant King", "Grand Cascading Rune (Frost Giant King)"; the Infernobreath that inflicts Ghostfire is the Shadow Dragon's, the Frostbreath that does the Chaos Dragon's, where two cards of each said nothing of whose they were; and each of the six Primal Dragons is its own dragon's ("Every Dragon type has the Primal option"). The Transformations, Aspects and Elders are any Dragon Lord's, whatever their affinity: for a day (a6cc56a4) each was said to be one dragon's.
- A passive both units and heroes have is a "Unit and Hero Passive" (it said "Unit Passive" on the Heroes tab too). An ability the game has no picture for has none on a unit's card either (`AbilityIconSrc`: the City Barge's Moving City and Palisade Walls had a red exclamation mark). `RoleIcon` finds the Settler's icon by its class's name as the others', so `settler.png` is `settler_unit.png`: the City Barge's was a broken picture.
- A quotation mark five abilities' texts and others write with a backslash (Crushing Anguish's "Morale of \"Low\" or worse") is the mark alone: `fetchJsonTexts` (`dataloader.js`), for every file it reads.
- Restore (Overflowing) is gone from Active Abilities (2026-12-29, the maintainer: "Overflowing Restoration no longer exists afaik. It most definitely doesn't come from Reclaiming Attacks..."): the ability of a Ritualist skill the Griffon Update's rework of the class took out of the tree. Reclaiming Attacks has the old skill's internal tag, which `inplay.py` read as naming it.
- The game's own slips stay as they are: about 26 texts say "for 3 Turn", and Frost's Sharpened Conjure Weapon "Have a base 60% Frozen".
- A spell's or siege project's card on hover has its tier from the spell book, as its own card does, and none where there is none (it said "Tier -"). Upstream's `ExtraLookSpellsOrigin.json` (rulers' spells typed by hand) and `backtraceTomeOriginAndTier` are gone.
- `Icons/Text/civilian.png` (the wagon) is the Civilian class's icon (`RoleIcon`); the tag `<unitCivilian>`, which no text uses, went on 2026-12-29.

### Builds/Planners pages

`HTML/FactionList.html` (Builds List), `HTML/FactionCreator.html` and `HTML/HeroBuilder.html` are Evolved's own pages
(same URLs; 2026-11-19). They share `Style/builds.css`; the Builds List and the Faction Creator's publish form are
`Data/builds.js`, on the Heroes and Empire pages' cards and the board (`WmBoard`). The menu's are the game's art (were
Druidic Terraformers, Arcane Surge and the Sprint medal, which are gone from `DropdownIcons`), cut as the Heroes menu's,
with title icons: `FactionCreator.png` is the creator panel's own shield and symbol (`Icons/Interface/Sigil.png`,
`symbol.png`), drawn as the panel draws them, 85px as it is solid; `HeroBuilder.png` the radial menu's Heroes glyph, the
winged helmet (`RadialMenu_Heroes`, `[INTERFACEASSETS]TXA\32?14`; a neighbour's edge at its left cut away, trimmed at
alpha 60 as its shadow fills the box), 93px; `BuildsList.png` the Lore button's quill, lit
(`Button_Lore_OVER`, `[INTERFACEASSETS]TXA\6?664`: whiter than `_DEFAULT`'s, as the shield and helmet beside it), ringed, 104px; for a
few hours on 2026-11-19 it was the Tomes screen's bookshelf (`Tome_bookshelf_default`), whose small dark books were a
smudge at 20px. Those are the menu's sizes; the titles' are by eye beside the other pages' (2026-11-19): the shield
90px and the helmet 92px, as their bright solid shapes looked larger than the rings (they were 102 and 106), and the
quill 112px, as its dark glass vanishes on the black page and it looked smaller (was 104). The menu's "Faction
Builder" is "Faction Creator", as its page.

- **Builds List: Evolved's own store.** Until 2026-11-19 the list read MinionsArt's (a Google Apps Script web app over a
  Google Sheet, `script.google.com/macros/s/AKfycbz5r36…/exec`) and the Faction Creator published there: 3,597 builds,
  all but 6 of them the base game's, linking to MinionsArt's site; its read handed out every build's edit key, so anyone
  could delete anyone's. The 6 Evolved ones (2026-10-26, test names, nothing of Silver Seas in them) weren't carried over.
  Evolved's store is `Server/builds.gs`, a web app over a sheet in the maintainer's Google account, and `BD_API` in
  `Data/builds.js` is its address (deployed 2026-11-19); empty, the list and the publish form say the list isn't open yet. Setting it up:
  1. A new Google Sheet; Extensions > Apps Script; replace the sample code with `Server/builds.gs`; save.
  2. Deploy > New deployment > Web app: execute as Me, who has access Anyone. Allow its access (Google calls a script of
     one's own "unverified": Advanced > Go to the project). `@OnlyCurrentDoc` keeps that access to this sheet.
  3. The web app's address (`https://script.google.com/macros/s/…/exec`) in `BD_API`. The first call makes the sheet's
     tab "Builds" with its columns.
  A change to the script: Deploy > Manage deployments > edit > Version: New version, which keeps the address.
  - The sheet has a row per build: Id, Created, Updated, Dataset, Name, Code (the Faction Creator's `?u=`), Tags, Notes,
    Views, Owner, Hidden, found by their headings (columns can be moved, or added: a column of the maintainer's own is
    kept). Pruning a build: delete its row, or type anything in Hidden to keep it out of the list. Owner is a SHA-256 hash
    of the publisher's edit key (salted with `evolved-builds:`, `BdOwner` and `Owner` alike), so no key is stored or shown;
    the list knows a visitor's own builds by hashing theirs. A key publishes at most 100 builds, not the same build twice;
    a name is 80 characters at most, notes 5,000, the tags those of `BD_TAGS`, whatever their case (the first deployment
    spelled PvP "PVP"; the site and the script read either as PvP). Writes are POSTs (a form's body, so
    nothing asks first) under a lock; the list is a GET.
  - **A new DLC or beta:** change the top strip's `data-dataset` (One dataset, above). Each build keeps the dataset it was
    published or last saved on: the list opens on the current one's builds (its tab named after it, with the DLC's icon),
    and those of older ones are under Older Versions (by dataset, sorted Newest), marked in the creator as "made on an
    older version of the game". My Builds holds the visitor's own of any dataset.
  - A build's card (`BdCard`): its name, or its culture, form and class ("Dark Elfkin Warlock"; the old list's "Dark
    Warlock of Eldritch Sovereign"), with the culture's emblem (the ruler types' portraits are dark scenes, alike at that
    size) and the DLCs it needs; its affinities as the creator counts them (`GetAffinityTotalFromList`, its extra points
    added); rows for its ruler (type, dragon type, clan or bloodline, class, Ascension, ambition), race (form, traits),
    culture (subculture, society traits) and tome path, each thing its card on hover (the Faction Traits page's for a
    trait, ruler type and culture, the Heroes pages' for an Ascension and an ambition, a small one for a tome or form);
    the ruler's and race's names; tags; notes, folded; its dataset, date and views; Edit and Delete for the visitor's own.
    `BdDecode` reads a code as `reversLookUp` in `Faction.js` does, the old codes' subculture-only culture and
    weapon-for-class too (`OldLoadoutClass`, below). The ruler types its buttons list are the game's
    (`FactionCreation.json`), and any type a code names is kept (2026-12-29; both were typed lists). Search, buttons for a main affinity (its most and those one fewer), ruler type, culture and
    tag; sorted Newest, Most Viewed or Name.
  - Notes are plain text: a line starting with "# " a heading, `**bold**`, `[hp]` a game icon (a tag the browser knows no
    element of; `[img]` and `[script]` stay text), everything else escaped (`BdNotes`). The old form saved a rich-text
    box's HTML and drew it as HTML, other people's included. Notes aren't run through the site's links: "Tome of Zeal"
    linked the Zeal status effect.
  - The edit key is the old one (`localStorage` "editKey", made by `getOrCreateUserEditKey`): a panel to show, copy, save
    to a file or replace it (`BdKeyPanel`, on the list and the publish form).
- **Faction Creator:** its choices and overview keep `Faction.js`; the page is in the cards' frames, buttons and labels
  (its own `<style>` stays, `.fc-page`'s rules in `builds.css` win). Randomise, the link field and Copy Share Link (which
  makes the link and copies it: were Make Share Link and Copy), and Builds List over it. Under them three tabs (`FcTabs`
  in the page, `WmTab`s), one shown at a time, so that nothing pushes anything aside and the page needn't scroll (it
  fits a 1700x1280 window whole, the sheet 575-620px tall): Faction, Overview (its count the overview's entries,
  followed as it is made again: a `MutationObserver`) and Publish. Until 2026-11-19 the overview stood beside the
  choices, pushing them aside, and the publish form under them, a scroll away.
  - Faction: one sheet, at most 960px wide and centred, redrawn on 2026-11-19 (the old page's markup and its layout
    rules are gone; its ids stay, as `Faction.js` draws into them). Its head is on the columns' grid, a column each
    (`.fc-hcol`), each field its label over it, the labels on one line, the fields 32px tall: Ruler Name and Race Name
    (were in the columns' heads) as wide as the Ruler row; Affinity (an icon and its number kept together) as the
    Physical Form row, six on a line; Extra Affinity Points in a row across the Culture row's width, beside the
    affinity they add to, in a box as the names' fields (border #555; with the rows' fainter #3c3c3c it looked the
    shorter at the same 32px) (each a 19px icon and its number as the affinity's line has them, its arrows stacked 3px after them (1 until
    2026-11-19, too close), 6px before the next icon,
    cut from their 26x43 pictures to 12x13, the one at the top of its half of the box and the other at the foot of
    its, 3px apart, each half the box's height to hit (were 10x12 and touching, and the page's own `.AddSubtract:hover`
    moved them 2px left; now they brighten); the number 2px lower for Minion's descent). Under 560px, or on any touch
    screen (`pointer: coarse`), each is a stepper a finger can hit, two to a line: a 36x32 button for one less, the
    icon and its number, one for one more. Until 2026-11-19 a line of
    fields of their own widths, none at a column's edge, the extra points' numbers under their icons (a box 60px tall),
    after the old page's sigil: a shield with a symbol nothing set (`SelectSymbol`'s pick-list was never opened, nor
    is it in the link; it and its 138 sigils in `Icons/Symbols` went on 2026-12-04), removed on 2026-11-19 at the maintainer's call, its room given to the sixth affinity and the
    extra points' row. Under 1000px (where a third is under 290px, a point's arrows nearer the next icon than their own number) the
    affinity beside the names,
    the extra points under them at their own width; under 560px a column. Under it three columns of rows: the ruler (Ruler, its Dragon/Giant/Vampire Type, Hero
    Class, Starting Tome, Ascension, Ambition), the race (Physical Form, Form Traits) and the culture (Culture, its
    sub-choice, Society Traits), a row and the next 8px apart (5 until 2026-11-19; the sheet had the room); then the
    tome path as tiles (the tome, its affinities at the top, its tier and DLC at
    the foot; a red border for one whose requirements aren't met). A row is a framed choice: its picture, the game's
    word for it over its name, its tags (affinities, DLC) at its end. `FcRows` in the page wraps `SetButtonInfo` so
    every way a slot is filled (a pick, Randomise, a link) goes through `FcDress`, which makes the row; pick-list
    entries are left alone. The captions are the game's words: "Physical Form", "Starting Tome", "Hero Class", "Society
    Traits", and each culture's own word for its sub-choice, the culture's SubCulture Name (Leading Cult, Authority,
    School, Government, Tradition, Organization, Oath, Starting Affinity, Primal Animal: `Cultures.json`'s `heading`,
    `CultureHeading`, since 2026-12-18; until then typed into the page, with "Affinity" and "Primal Spirit" for the
    Architect's and Primal's, whose texts weren't found); the ruler types' ("Dragon Type"...) are the site's, as the
    game has none. A culture's tooltip has the texts of its card on the Faction Traits page (`FactionText`, 2026-12-18,
    the maintainer: "the Faction Creator follows those cards"): its bio, its lore as a paragraph of its own, its bullets;
    it had the lore first and the bio run on after it ("…arcane prowess.They have integrated…"). The game shows no bio.
    A sub-culture's tooltip has the card's text too.
    What can't be chosen beside the rest is red in the pick-lists by the game's data (`incompatibleCheck`, `CantGoWith`, 2026-12-28: classes, society and form traits, cultures and sub-cultures, whichever of the two lists the other), in place of typed lists of which cultures have sub-cultures, which traits have readings, which are the Pantheon's (four were missing, two ids wrong) and which classes a ruler can't have. A choice's first part (a dragon type, a sub-culture, a reading) is the first in the game's order that fits. Randomise picks each choice to go with those before it, the sub-culture included, which it never checked. A tooltip's name and type stand on its own background, with the text right under them (2026-12-18, the maintainer: no other card has them): upstream's template set them on a purple-blue band with a faint line along its top and foot (`.spellStatsHighLighter`, which the old spell card's tooltips share), and a trait's lore and an ambition's text began with a bronze rule. Names lose the caption's prefix ("Hero
    Class: ", "Ascension: "); a dragon type is its own name (the claw ability's text gave it "✦ … - Dragon Claw"); a
    form trait's points are a ring at its end (a flaw's red). A choice that follows from another (a dragon type, a
    culture's sub-choice, a Vision's reading) is a step in, with a line from the one above. A traits group or an
    Ascension or Ambition without a choice is a dashed row (the latter two with their label; a cross removes one).
    A choice that doesn't apply takes no row (`:empty`). A row's affinity icons are 20px, as its DLC tag (the text's
    15px were small beside it). Minion Pro's deep descent sets words about 3px high in a box: the names' fields have
    more padding at the top, A cross that removes (an Ascension's, an Ambition's, a
    path tome's on its tile, Clear All's) is `.fc-x`, a crisp cross drawn in CSS in a dark ring, its red brighter
    under the mouse; until 2026-11-19 the game's CloseX orb (dark red glass) at 15-16px, a muddy dot (the pick-list's
    close keeps it, larger). and Clear All (the site's button, `wm-sort`, since 2026-11-19; was small red words) has
    4px more room over its words, its cross raised 2px to their middle; an affinity icon's own 3px drop (icons.css)
    is undone in the extra points, where it ran into the number. The sheet is on whole pixels, so a ring's number is
    centred on its ring: borders are drawn snapped to whole pixels and words aren't, so a box at a fraction of a pixel
    has its words off its border by that fraction. The page's left margin is rounded down (`round()`; auto margins put
    it half a pixel over in a window of odd width), the columns are 296px (a 17px gap; 16 made them 296.67), and the
    ring's number is a quarter pixel left (`padding: 2px 3.25px 0 2.75px`), as it's drawn that much right at 1x. Before,
    a number sat up to a pixel right in a window of even width. A choice picked from its pick-list shows without the list's
    "+" (`selectOrigin` drew the slot as a list entry: "Dominator +"; a build opened from a link never had it).
  - Overview: Reset and Show/Hide non-★ over the groups, in balanced columns (`columns: 240px`), the entries 15px
    (were 13px, smaller than the site's lists).
  - Publish: Publish to the Builds List (`BdPublishPanel`): name, tags, notes with a preview, the edit key; Publish, or
    Save Changes for the visitor's own build. Its heading is in Minion Pro Semibold (`MINIONPRO-SEMIBOLD.OTF`, loaded
    by builds.css as "Minion Semibold"; the site loads Medium alone) in its own case, over "Share this faction with
    other players of the Evolved mod." and a line as the sheet's head's; until 2026-11-19 the Header face in capitals,
    large and thin, over a sentence on what publishing does.
  - The pick-lists: a tome's entry is as wide as it needs, at least the 200px all had (`.list-button-long`, a fixed
    200px: the picture, the affinities drawn over it but taking their room, the name and the plus came to 211px, so
    "I: Hydromancy" took two lines). A tome's entry (`SetTomePathInfo`) is its picture in a box of its size, its
    affinities in a row at the picture's foot (wrapping upward: Cosmos has six) and its DLC at its corner, then its
    name, then its plus, all at the same place on every entry (`.tome-pick-*`); until 2026-11-19 the affinities were
    moved over the picture by 58px from where the name's length put them, the name centred in what was left. An
    entry's plus (a form trait's Toggle) picks it, as a tap on the entry shows its tooltip on a phone; under the mouse
    it has a gold frame as a row's (was bright green: the page's `background-color: green`, brightness 2). From 801px wide the list and its window don't scroll sideways: when a list's own
    scrollbar came, the browser added a sideways one that stayed after the window had widened for it, with nothing to
    scroll. A phone's lists are wider than its screen and keep theirs.
  - A random build (a load with no link, and Randomise: `SetRandomStart`) takes its form traits from those that still
    fit, by the points left and `checkCompatibilityTraits`, till it has 10; a set that can't reach 10 starts over
    (2026-12-17). Upstream's drew from all the traits till one fitted, and at 9 points, with Sharp Eyes and a Flaw taken
    and the Adaptations closed (a Primal culture, or one already taken), none could: the loop never ended and the tab
    froze (the maintainer's report; 1 load in 25 in a test). Its first pick skipped the check, so a Primal build could
    have an Adaptation.
  A build opened from the list (`?u=…&b=<id>`) counts a view and shows its name and facts on a line over the tabs, its
  notes folded under them (`#bdShown`); the visitor's own fills the form, another's leaves it empty, as what they
  publish is theirs. On a phone the columns are under each other. `RebuildFromParam` no longer posts a view to
  MinionsArt's store by the link. Gone with the old form: its notes editor, tag dropdown, `&edit`, and settings.js' key
  helpers, `buildTags` and `patchDates` (the old list named a build's patch by its date), and upstream's
  "Faction Creator contributors" line (2026-11-19, the maintainer's call).
  - What a tome asks for is the game's since 2026-12-29 (the maintainer: "Let's move on to Builds/Planners."):
    `TomeExtras.json`'s `tiers` (how many tomes come before one of the tier, and how many of it an empire can have: one
    of tier V), each tome's `requirement` (the affinities it asks for, together or each) and `waivers` (what an
    Empire of the Cosmos can have instead: 1, 2 or 3 of every affinity for tiers III, IV and V), from `tomes.py`; `TierFull`, `TomeAffinityMet` and `GetNextSetOfTomes` in `Faction.js` read them.
    They were typed: the tomes and affinity each tier asks for, and exceptions for the Cosmos. The tomes
    offered are the same (80 factions made at random, 880 lists). A tile that can't be had says which rule it breaks in
    the game's terms: "Needs 2+ each of ... or 6+ of any 3" for the Tome of the Cosmos, "Only 1 tome of tier V".
  - Which hero skills are Ascensions and Secret Spells is `HeroSkillSources.json`'s kinds, and the culture's tome in the
    overview `TomeExtras.json`'s `culture` and `sub_culture` (both went by names).
  - The overview lists the two spells the dump's tome has no link for, which it left out: the Tome of Dragons' Call young
    Dragon and the Architect's Conjure Elemental (`TomeSpellId`). A spell with several versions shows its tome's
    (`TomeSpell`): every Primal culture's Ancestral Harmony named the Tunneling Spider, and Conjure Elemental summons the
    spirit of the Architects' affinity.
  - The overview's cards on hover are the site's own since 2026-12-29 (the maintainer: "The cards in the Overview section
    don't look right."; Call young Dragon's units ran into their tiers): the Spells pages' for a spell, siege project and
    structure, one in the same frame for a passive (`OverviewEntry`), its tome as its source at the foot. They were the
    old spell card and texts with neither picture, type nor cost; a Monument's gave Shadow's bonuses to every Architect.
    A unit's (`OverviewUnitCard`) is its class, stats, types, abilities and passives, its cost and upkeep, with the
    picture its tome shows it by or its class's. The whole entry opens it (a spell's only did over its icon).
  - An old link holds the ruler's weapon where the class is now. `OLD_LOADOUT_CLASSES` in `Faction.js` says which class
    each stood for, a record of old links and not of the game. One that named a starting weapon and no class (a fire orb,
    a greataxe) showed the ruler type as the class ("Ruler Origin, Elder Vampire") until 2026-12-29.
- **Hero Builder:** the ruler type, the dragon type or clan, and the class are rows of buttons (`HbbPickers` in the
  page). What a ruler starts with and is offered is the game's since 2026-12-29 (the maintainer: "Let's move on to
  Builds/Planners."): `HeroSkillSources.json`'s `builder`, from `heroskills.py`: the skill points, and for each ruler, dragon
  and clan the free skills, an Elder Vampire's by class, whether the starting skill can be refunded, the signature
  skills of each of the four levels, and a dragon's breaths (`BuilderRuler` in `Hero.js`); whose tree a skill is in is
  its `trees`, and the types and classes and which go together `FactionCreation.json`'s. These were lists of ids and names
  typed in `Hero.js` and the page (its hidden selects too, which are gone). The trees, signature skills, points and
  tooltips are the same for all 15 rulers and 9 classes, but for lines drawn twice over each other in three Giant Kings'
  trees. The types and classes are in the game's order, so a Dragon Lord opens as Astral and a Giant King as Storm (were
  Order and Fire; a link that names no type still opens as those), and a class the new ruler type can't be gives way to
  the first it can. Four Elementalist skills need all of their required skills, not any (`needs_all`).
  After the six ruler types, Hero: a hero who isn't the ruler (`?u=Hero,…`; 2026-11-19, the maintainer's word on
  the game) has the Champion's tree without the ruler's own skills, Command and those that require it (Coordinated and
  Decisive Command: what the Champion's tree has and its tree for heroes doesn't, `lacks`),
  no skill to start with, and the base game's signature skills, as the Champion.
  Skill points are the game's (2026-11-19; were 24, the starting skill taken off): `Global Hero Settings` gives 1 a
  level and its level table goes to 20 (the game's default most; none at level 1), so 19 (`points`). A
  signature skill (levels 4, 8, 12, 16, by the signature paths) costs none, and each one picked gives a point, for one
  of the two skills behind it (the maintainer's word on the game; the game records that a signature skill gave its
  point, `FGaveSkillPoint`): 23 with all four. For a few hours on 2026-11-19 the builder took a signature skill to cost
  the point its level gave, and stayed at 19. The pick-list of a slot with one has Remove (a point less); removing or
  replacing one takes the skills chosen behind it with it, their points back (they stayed spent, though their nodes
  went). A share link names the signature skills by slot, an empty one empty (`c9::cb`), and reading one empties the
  slots first: they were listed without the empty ones, so a removed slot's followers came back a slot early, and Copy
  Share Link, which reads its own link back, left a slot the link left empty as it was. Old links read as before. The Champion's, Wizard King's and Dragon
  Lord's starting skills are on their ruler's unit and Enthralling Presence in every Eldritch Sovereign's loadout, none
  of which can be refunded ("Can Be Respecced" false): free (`free`). An Elder Vampire's is its
  class's (the "Vampire Lord - Starting Hero Skill Script" learns it with `LearnRespeccableSkill`: Draining Bite for the
  classes tagged `HeroClassRange.MeleeClass`, Warrior, Defender, Death Knight and Spellblade, Siphon Blood for the
  others; until then the builder gave the Elder Vampire none), preset, a point, and can be deselected, a refund. A Giant
  King's is its loadout's, by its weapon (an obelisk's Conjure Sword, an axe's or warhammer's Hurl), and an Eldritch
  Sovereign's loadout gives a second skill (Delirium, Eldritch Rituals, Eldritch Phase I or Desperate Anguish): both can
  be refunded, and as the builder doesn't know the loadout they are left to be chosen, a point each (the Giant King's
  clan's Conjure Sword was preset until 2026-11-19). Those three rulers, whose starting skill can be refunded, have its
  point too, from level 1: 20 (`refund`; `StartingPoint`, 2026-12-06, the maintainer's word on the game; they had 19, the
  Elder Vampire's starting skill taken off them). The points are counted from
  what is chosen (`RecountSkillPoints`), each skill once: the old count by steps took the starting skill twice, and a
  share link named it twice. Level Required, beside the skill points (2026-12-06, `RequiredLevel`): the lowest level the
  build can be had at, a level for each point it spends from level 2, less the starting skill's point and the signature
  skills' points, and no lower than the level of the last signature slot it uses. A Champion, Wizard King, Dragon Lord
  or hero takes its first skill at level 2, a Giant King, Eldritch Sovereign or Elder Vampire its first (the starting
  skill, when the builder presets it) at level 1. `HbbSync` shows on the
  buttons what `Hero.js` holds and greys the classes a ruler type can't be, for a hero opened from a link too. Under them the
  build: one box of its skill points left and the level it requires, its name beside it. The rows' names are short, near one
  length: Ruler (Hero is at the end of its row), Affinity (a
  Dragon Lord's) or Clan (a Giant King's), Class, Build. Each row's name is in a column before it,
  right-aligned and level with its buttons' words, so the rows start at one edge, the whole centred (2026-12-06; each
  row was centred by itself, its name over it, so the names and rows started at different places, and the skill
  points, level and name were three boxes under names of their own); on a phone the names are over their rows. The trees are headed by what they are ("Chaos Dragon Skills", "Warrior Skills", "Signature
  Skills": upstream's "Affinity Skills"), centred in a frame on the game's skill tree background (the old pickers were
  placed at fixed spots up to 1,400px, and the page overflowed even at 1920). A ruler's or class's tree starts 10-155px
  into its column, by the skills' places in the data: `HbbTrim` pulls each column in by that, less 10px, after every
  build of the trees (the page wraps `UpdatePage`), and the signature column is 200px (was 350: its slots are 215-285px
  in, the skills they unlock from 95px, to their left), the two together centred under its heading (for a few hours on
  2026-11-19 the slots alone were, which pushed the unlocked skills out to the left): the trees are 1,415-1,765px wide
  by ruler type (were 1,660-1,930). The signature column's top is measured (`HbbTrim`): the first slot's first unlocked
  skill level with the class tree's first row. Their
  tops are trimmed the same way: they start 50-65px down and the page put them 20px lower still (70-85px under their
  headings, the signature slots 123px), so the three columns are pulled up alike, the first row 10px under its heading;
  the frame's 120px under the trees is 24px, and the signature column, whose nodes are placed absolutely (it had no
  height of its own), is as tall as what it shows: measured each time the trees are made and a signature skill is
  picked or removed (`HbbSigRoom`; the page wraps `setSignatureSelection`), its lowest node or picture (a picked skill's
  100px picture overhangs its node) and 7px. A fixed room missed that the slots' holders are inline blocks, each a line
  lower than the last, so a fourth slot's lower skill hung out of the frame with a scroll bar (Still as Stone).
  A Dragon Lord's breaths (Lesser, Cone, Line, Comet) read as its dragon type's (`ReturnSkillItself`; the texts are
  `heroskills.py`'s since 2026-12-29, `breaths`, by the game's plugins, where the damage, status and chance were typed): the dump has the
  Materium ones alone (Physical, Bleeding), and the game's plugins for each type ("Cone Breath - Order Plugin"...)
  deal the same damage in their type's channel (Astral Lightning, Chaos Fire, Nature Blight, Order Spirit, Shadow Frost)
  and inflict its status at the Materium one's chance (60% for the Lesser, 90% for the others): Electrified, Burning,
  Poisoned, Chilled, and Order's Distracted 30 points lower and for 1 turn. Until 2026-11-19 every type read as Materium:
  the rewrite matched slugs the dump no longer has (`..._000003BD00002895`), and it gave Shadow Slowed and Order 90%.
  Every node is centred on the same point whatever its shape (`BuildSkillTreeEntry`, by its final shape): a diamond
  (90px) 5px left and 10px up, a square (59px, its border in it: `builds.css`) 10.5px right and 5.5px down, a round or
  shield one (70px) 5px right. A round one wasn't moved (its centre 5px left of the others': Purging Strikes over Still
  as Stone), a skill made a shield for its name (Defense, Vigor, Resistance) kept a square's or diamond's moves
  (Adaptive Vigor 15px off), and a square drew 57px (its 2px border thinner), 1.5px off. Checked on 2026-11-19 with
  every signature skill of every slot of every ruler type, dragon type and clan (458 picks, 832 skills behind them, each
  100px left of its slot and 50px above or 40px below) and every column and row of the 23 trees (within 0.6px). `HbbFit`
  then zooms them to the room, down to 60% (1000px wide fits most ruler types; a phone scrolls them by themselves). For
  the zoom `resizeParentToFitChildren` in `Hero.js` measures the nodes by their places in their tree (`offsetLeft`...),
  which `zoom` leaves as they are: by their boxes on screen, as it did, the zoomed trees came out too narrow and
  overlapped (the lines were always placed by `offsetLeft`). The summary panel, which nothing filled (`CreateSummary`
  wasn't called; it and the three functions only it called went on 2026-12-04), is gone.
  A signature skill's tooltip is the game's (2026-12-15): the skill's own text, then "Unlocks:" and the skills that
  require it, under a line (`SignatureUnlocksText`). 61 signature skills the dump shows by their passive alone have a
  text of their own, which the game shows when one is offered: `heroskills.py` writes them into
  `HeroSkillSources.json` (`texts`, by resid, each filled in with the skill's own values) and `dataloader.js` makes them
  their description. Elder of Shadow's passive says only "Whenever a unit is slain, this unit heals for 10 Temporary Hit
  Points", its text the +20 Hit Points, +1 Defense and +1 Resistance it gives too; a Giant King's rune's says its Mana
  upkeep, 10 in the first slot and 20 in the third (a rune's two skills share their text). As the game shows them, slips
  included: Paragon of Materium's links the Materium Dedication's text, not its own (+1 Retaliation Attack), and reads
  "+ Defense, this effect stacks" without a number, as in the game, which fills it from the skill's own resources only
  (the maintainer's screenshot; not the mod's doing). The dump's line break after a list loses one `<br>`
  (`</bulletlist><br></br>`), as `StructureDescription`'s does: Madcaster's upkeep line stood two blank lines under its
  list, the game's one. A skill's abilities are blocks with a blank line between (`GetSkillData`): Nightsworn's
  Increased Upkeep stood against Night Creature's text, as a passive's text ends inside its line.
  The skills it unlocks are links, as the game's (later that day): with Selectable Tooltips on, a name opens that skill's
  tooltip on top (`SkillLinkHtml`, a `skillTooltipHandler` that `WireTooltipLinks` in `tooltips.js` wires to
  `HeroSkillTooltip`; a tooltip is `SkillTooltipHtml`). Under them "Unlocked by:" and what the hero needs first, in the
  game's red (`HeroSkillSources.json`'s `unlocked_by`, from the skill's Unlock Requirements): an affinity's level, the
  Initiate, Adept, Master and Paragon skills 1, 3, 6 and 8 of theirs ("8 Materium Affinity" with its icon), or another
  skill, as a link (Cosmic Caster's Madcaster). A skill's tooltip is spaced as the game's, measured on its screenshots
  (`.hbb-tip` in `builds.css`): the text on the line under the name, where a blank line stood; each bullet after the
  first and the text after a list a third of a line lower (Reaper's "Triggers once per turn."); the Unlocks list close
  together and less indented, with room above and under its line as the game's, measured against the letters, as the
  site's lines are closer than the game's (it stood cramped against the text, the maintainer said: Initiate of Materium),
  and further down after abilities' blocks, which end with room under their text in the game (Dreadful's and
  Nightsworn's Increased Upkeep). Profane Body Mastery and Fury Rune gave Athletics, a form trait, for Very Fast Movement
  (Game data: a tag several resources share).

### Search

Spells, siege projects and the world map's sites come from the files their own pages read (`SpellBook.json`, `AncientWonders.json`, `Landmarks.json`, `Infestations.json`, `MagicMaterials.json`, `Happenings.json`) and show those pages' cards: `Data/ancientwonders.js` and `Data/magicmaterials.js` hold their pages' code as modules for this, and `Data/worldmap.js` the Infestation, Landmark and Happening cards. Happenings has its own filter, and the Oceanic ones their own tab of results, by their events' texts too. Artifacts, and the traits, prophecies, ruler types and cultures, are the Empire pages' (`Data/empire.js`), searched by their texts (an artifact's spells and units too, a Pantheon trait by "pantheon"), with those pages' cards. Hero skills, equipment, infusions, ambitions and governors are the Heroes pages' (`Data/heroes.js`), searched by their texts and their abilities' (equipment by where it comes from too: "beast wrangler"), with those pages' cards; what no one can get isn't found. Governance is new to Search.

The DLC icons over the search box are drawn as soon as `Data/Search.js` loads (`SearchDlcButtons`, from `dlcMap`), not once the page's data is in: they came about a second late (0.75s locally, more online). Their names on hover follow with the data (`SearchDlcNames`). A search asked for before then, by an icon, Submit or Enter, says "Loading…" and runs when the data is in (`searchWaiting`).

Tomes, Status Effects and Realm Traits are in Search too (2026-11-26), each with its own tab, and the DLC icons find a DLC's tomes and realm traits. A tome (the dump's, all 122 but an empty entry) is found by what its card shows: its name, kind, text and its skills' names ("ignite" finds the Tome of Pyromancy); not its lore, which the card doesn't show (for a day "burning" found the Tome of Exaltation by "the burning flame of your wrath") and has a card of its own (`SbTomeCard` in `Data/spellbook.js`): its name a link to its page (`SbTomePage`: its affinity's page, Dual Tomes, the Culture page or Dwelling Tomes), its affinity pips and tier as on that page (`SbTomeType`; a culture's "Culture Tome", a pact's "Dwelling Pact"), its text with the game's links only, and its skills in the game's order (`SbTomeSkills`), never folded, each with its card on hover (`WmThingList`). A status effect is the Status Effects page's (`AbStatuses`, `AbStatusCard`; Search loads `Data/abilities.js` and `Style/abilities.css`), a realm trait the Realm Traits page's card (`WmRealmTrait`) with its category under its name and its mutually exclusive traits linked on that page. The Units switch Resistances is Protections & Weaknesses: it matched the dump's slugs ("Frost_resistance_4"), so "frost protection" found nothing; it matches the game's names now ("Frost Protection", "Fire Weakness", "Blight Immunity"), `f=r` as before.

The switches are one per section of the menu (2026-11-26), "Search in:" Units, Tomes, Spells, World Map, Heroes, Empire and Abilities, each for all its tabs: Spells the spells and siege projects; World Map the structures, Ancient Wonders, Landmarks, Infestations, Magic Materials, happenings and realm traits; Heroes the skills, equipment, infusions, ambitions and governors; Empire the artifacts, faction traits and Empire Tree; Abilities the status effects. Then "Units by:" Name, Ability & Passive Names, Ability & Passive Texts and Protections & Weaknesses, greyed out while Units is off. 11 switches where there were 22 (one per kind of result), and no Toggle All, which with so few had little use; the tabs of results are as they were. Passives & Types is gone: it only widened the two ability switches (alone it found nothing), and a unit's passives, its type among them, are always searched with its abilities. Their codes are `u`, `t`, `s`, `wm`, `h`, `e`, `ab`, `un`, `an`, `ad`, `r`; an older link's turn on the section their kind is in now (`OLD_FILTER_CODES`: `hs` Heroes, `sg` Spells...).

Search's structures are those a player can get (2026-12-21, the maintainer: "All unobtainable structures should be excluded"; "Wood Conjurer is disabled even in vanilla"): `Data/GEN/StructurePredictions.json`'s `unobtainable`, {resid: why} from `citytree.py` in aow4_diff_tools, are left out, by text and by DLC icon. A structure needing a property nothing gives (`Wizard Tower - Unreachable Player Property`, how the game and the mod switch one off: the six Focus Crystals, both Rooms of Recall, the Wood Conjurer; `Hero Cap Structure Unlock - Player Property`, which only the four Hero Cap buildings hold), and a city building nothing names (the game offers them by lists: the Woodworker, Forester's Guild, Forager's Market, the unused Hero's Quarters, Eldritch Walls, the Outpost Teleporter, whose operation builds the Teleporter improvement, the Feudal Keep and the Nomad Commune): 21 with the mod, 19 without (the Rooms of Recall are vanilla's). Upstream's hand list of the six Focus Crystals (`excludeListStructures`) went with it. A province improvement nothing names is left out too (2026-12-23: the game offers each one a player builds by an unlock): the 18 Magic Victory structures, its Seeds, Roots and Hearts, old mechanics (the maintainer); until then a province improvement was never counted as named by nothing, as the site took them to be placed by their Requisites. Magic Ruins, which pillaging one leaves, is left out by the maintainer's word (2026-12-23: "leave Magic Ruins out of Search"), as the operation says what it pillages in a script the data can't tell: `citytree.py`'s hand-kept `UNOBTAINABLE`, by the dump's id. 40 with the mod in all, 38 without. Checked in Edge: "seed of", "root of", "heart of" and "magic ruins" find no structure, "beacon" Beacon of Unity and its ruins. A result is a resid, one for each of the dump's ids, which aren't unique, the first a search finds: "teleporter" showed the Outpost Teleporter's empty card (the first of `_teleporter___teleporter`), now the Teleporter improvement's, and "castle" the Nomad Commune's for Town Hall II: Castle, now the one with its text. Checked in Edge: "recall", "woodworker" and "crystal" find no structure, "hero" no Hero Cap building, "wall" no Eldritch Walls.

### Tomes

- A tome's page is laid out as the game's Tomes screen (`TomeOfWondersScreen.xaml`): the book in its rune circle, its name, tier and text, the skills as medallions by tier on a scroll, the Initial Bonus on a smaller scroll, then the lore. Its sizes and places are the game's, in one unit (`--u`, by the card's width, so a page with a sidebar and one without come out the same; only the book is smaller than the game's 230 units, at 180, and the medallions larger than its 135, at 165): the art is a fixed background whose centre is 150 units above the screen's middle, and everything else is one column centred on that middle, so a tome holding more has its book higher in the circle, while the circle stays. The stage is the game's screen trimmed to what the circle and the fullest tome need, so every tome's card is the same height. Beside a sidebar the tome stands under the page's title rather than in the middle of its card, from 1200px wide. The skills' scroll is in the page's middle with always three columns, the bonus beside it, centred on its height. Links in the tome's text and the bonus's affinities are made as everywhere else (`AddTagIconsForStatusEffects`), but the text has the game's links only (`onlyGameLinks`): `RestoreDumpLinks` gives it all of them (each tome's text is in all.json), and the ability names left in it are words, which linked the Heal ability to Tome of Faith's "Heal and support your units" and Convert to Tome of Exaltation's "Convert your people". Its skills are in the game's order (`SbGameOrder`): by tier, and within a tier as the game's unstable quicksort leaves the dump's list, which reproduces all 6 tomes compared with the game's screen; the data has no order of its own for them. A tome no one researches shows no tier: a culture's is unlocked from the start, a pact's spells come from a Dwelling. A medallion's frame goes by the skill's kind, as the game's does (`SbSkillFrame`), and hovering shows its card, the only place a tome's page shows it. The art is in `Icons/Interface/Tome`, exported with `hudimages.py` (`Scroll_Research`, `Scroll_Vertical`, their `_End`s, `ReserchSkillFrame_*`, `UnitPanelBackground_Lines`): the frames are cut at 86% of their height, as the atlas's next image shows below them, and the lines are lightened, which the game does itself. `ReserchSkillFrame_Tier*` and `UnitPanelBackground_Runes` export as the wrong part of their atlas, so the tier is text in the frame's ring and the runes are `Runecircle.png`.
- The medallions' cards are the Spells pages' (`SbTomeSkills` in `Data/spellbook.js`, also for units, structures and empire bonuses): which of a spell's versions is by the game's own link to the tome, so Storm Crow's Ancestral Harmony speaks of Storm Crow, and spells the dump's tome has no link for (Call young Dragon, Conjure Elemental) are there too. `Spells.html?spell=`, `?siege=` and `?tome=` draw the same cards; a spell's id shows all its versions. The old `showSpell` card stays only for what is left out and in a few tooltips (the Artifacts page's spells).
- The dump lists an Architect's Monuments II, III and IV six times each, a version per Affinity. A tome's Initial Bonus lists each once. II's six are the same; III's and IV's differ in their Protection and Affinity, which `StructureVersions` shows as a "By Affinity" list in the one text, wherever a structure's text is drawn. It matches the lines by their text, not their place: with the mod, the Materium III has no Protection line, one fewer than the others (by place, the six didn't line up and only the first, Frost, showed).
- What the dump leaves out of a tome is the game's, with the mod (2026-12-17, the maintainer: the Tomes menu's hand-kept parts replaced): `Data/GEN/TomeExtras.json`, which `tomes.py` in aow4_diff_tools writes (`update_site.bat`), read through `TomeExtra(tome)` in `Data/Builder.js`. The Initial Bonus's casting points are the tome's own (its Initial Side Properties' token givers: +5 Combat and +5 World Map for every tier, none for a culture's tome, a pact or General Research), where the site had +5/+5 typed in for any tome with a tier. Its Ascensions are those whose filter takes one of its tags (`TomeAscensions`), in place of upstream's `AscendedInfo.json`, which matched a tome's name in a list typed by hand; six differ, as the game has them with and without the mod: Warlord Commands is on the five tomes tagged as the Warlord's (Tomes of the Warlord, Chaos Channeling, Devastation, Revelry and the Horde; the list had the Warlord alone), Ascended Warlord on those and the Chaos Lord, Ascended Pyromancer on Pyromancy and the Cleansing Flame (not Chaos Channeling), Ascended Subjugator on the Cleansing Flame too, Ascended Hunter on Nature's Wrath too, and Ascended Deathcaller no longer on the Eternal Lord. A Primal sub-culture's tome lists its Avatar (Avatar of the Sylvan Wolf...), the hero skill its group holds (the dump's `hero_skills`), with `<hero>` and "Hero Skill, from the Primal Communion quest" on its card (HeroSkillSources.json); no card showed it before. Both through `AddTomeHeroSkill`. Whether a tome is a culture's, a Dwelling's pact or General Research is its tags (`kind`; `IsDwellingPact`, `SbTomePage`, `SbTomeType`), not its id (`_pact`, `pirate_bond`, `general_research`). An Empire Bonus's card (Mentorship, Skeleton Reanimation, Bone Horror Reanimation, Blessing of Paradise, Dragon Infusion), and the Faction Creator's tome tooltip, have the skill's own icon (`skill_icons`, `Icons/TomeSkillIcons`), the same art as upstream's five `Icons/ExtraIcons` pictures by name, which are gone (its `town_hall_i_town_center.png`, the City Tree's, went on 2026-12-25). `SbUnitCard`'s four young dragons for a "Young Dragon" skill, which no tome has, went too. The old `showSpell` card finds an Ascension's spell's origin by SpellBook.json's source (`AscensionOfSpell`).
- A tome passive's card has its kind above its text ("Tome Passive"), and none where the dump gives it none: the 12 of the culture tomes (the Primal Dens, Astral Echoes, Scout Prospecting, Ritual of Alacrity, Alignment Agenda) began with an empty line until 2026-12-17 (the maintainer's screenshot).
- `HTML/GeneralCultureTomes.html` (the menu's Culture) picks as the City Tree does: a row of culture emblems, then the subcultures, with General Research as an emblem of its own, the first, which the page opens on when its address names no culture (the maintainer, 2026-12-17; until then Feudal, the City Tree's own start, which stays). Its address is `#culture=<key>&sub=<tome>`, as the City Tree's (the key is the culture's name in lower case, `CultureKey`, as its emblem's file is named); an old `?type=<tome>` still opens that tome. Its cultures are the game's, by the culture or sub-culture whose tome each is (`TomeExtras.json`'s `culture` and `sub_culture`), and its tabs are the culture pages' of the Units menu, from `Cultures.json`: the game's names, icons and order as the faction creation shows them (since 2026-12-17: until then grouped by the tome's id, named from the dump's tome name after " - ", in alphabetical order, with `Icons/Text` emblems by id and a hand-kept map for four of them; "School of Attunement" is "Attunement" now, "Federated" "Federate", and Monarchy, Cult of Tyranny, Cartel, Scavengers, Righteousness and Mire Crocodile come first). The cultures' emblems in the row stay upstream's (`Icons/Text/<key>.png`), as on the Units menu's culture pages.

### Units

The Empire Tree is centred, with a title icon from `DropdownIcons/EmpireIcon.png`; its lines are placed in pixels, so all of it is enlarged together with `zoom` where the window has the room, and a narrow window scrolls the tree alone. A general skill's requirement has the game's general text icon after its points (`<general>`, `TML/empiregeneral.png`, 2026-12-04; its `EmpireProgressionIcons/general.png` wasn't there). The dump of 2026-12-10 (and every one back to at least 11-04) still had an old Evolved Nature Rite at level 10 with no name or id (the maintainer's former Call Primordial Animal, icon `8D1FD0C90000052A`), drawn over Complete Harmony as an empty node; the mod has no such skill now (its `Evolved Empire Tree.rpk` holds no empire skill), so the entry is taken out of `Data/EN/EmpireProgression.json` and its icon deleted (2026-12-26), as the next dump will do. Since 2026-12-27 the tree is the game's `Skill Tree` (`TEmpireProgressionSkillTreeR`, `Data/GEN/EmpireTree.json`, aow4_diff_tools' `empiretree.py`; the maintainer: "Yes, start with the Empire Tree"), the same with or without the mod: its seven paths in the game's order round the tree (their Sorting index), General first, then Materium, Chaos, Shadow, Astral, Order and Nature (upstream's columns were General, Nature, Chaos, Astral, Materium, Order, Shadow), each headed by the skill at its start (an "Affinity Dummy", the path's emblem); each path's skills by the tier they join it at, which is the affinity they need; each on the side of its path the game draws it on, as one walks the path outward. The page runs every path down, so the walker's left is the page's right: the General skills, whose path runs down, are right of it and Expanded Governance and the Rite of the Last Stand left, as in the game; the A skills of Materium, Chaos and Shadow are on the left and those of Astral, Order and Nature on the right, as the game's tree mirrors its two halves (upstream put the dump's first skill of a level on the right). A lock is drawn between the two skills of a tier that are mutually exclusive: a skill's requirements of the second kind name its partner, always both ways (43 pairs); the skill's tooltip names its partner. A skill's tooltip is laid out as the game's (`EmpireSkillTooltip`, 2026-12-27, by the maintainer's screenshots of Competitive Markets, Fruitful Integration and Pacification: "Looks like your spacing is off in various ways, and we have no hyperlinks"): its name, its kind, its text with the game's links (`knownGameTexts`, as a card's); "Cost:" and a bullet, "500 [icon] Imperium", the resource a link to its concept; then under a gold line "Incompatible skills:" in the game's grey and the partner as a link to its own tooltip (`.empireSkillTooltipHandler`, wired by `WireTooltipLinks` as the Hero Builder's skills are), in the game's words (all.json's `INTERFACE@TEXT` `cost`, `incompatible_skills`; until then "Mutually exclusive with:", the `EMPIRE_DEVELOPMENT` text the game doesn't show here). Its gaps are the game's measured against its letters (capitals 14px high there, 10 here): 33px from the text to "Cost:", 31 from its bullet to the requirement, the line 21px under that and "Incompatible skills:" 14px under the line; a bullet's diamond 3px in, as the game's. An icon the text has straight after a number or word ("500<bindingessence></bindingessence>", the Rite of the Armorer's; "-2<turn></turn>", "+5" before a link's icon) stands a space's width from it (`EtIconGaps`, `.et-icon-gap`, 0.25em, as `LinkIconGaps`' after a link's icon; the maintainer, 2026-12-28: "The icons are not spaced correctly from the text in front of them"), and one straight before a word ("<medalGold></medalGold>Rank", Seeing Stones' Free Cities) as far from it, but a link's own icon and a status effect's before its name, which have their gap; not at a line's start nor after "non-" (Summoning Bonds' Magic Origin, whose site icon shows nothing): 37 icons in 25 skills. (On 2026-12-27 I read the maintainer's "the spacing seems wrong compared to all others", on the Rite, as its lines' spacing and made every icon no taller in its line; reverted, it wasn't that.) Where the game shows the turns until a skill is available by the player's affinity ("Turns until available: 4 (0 / 15 [icon])"), which the site can't know, it shows the affinity the skill needs, "Requires: 15 [icon]" (`INTERFACE@TEXT` `requires`), in the game's icon for the path (`EMPIRE_DEVELOPMENT@ORDER`'s `requirement`, `<empireorder>`), 17px there, a little larger than the 15px of other texts (the maintainer: "the affinity icons are ever so slightly too small within those cards"; the game's are 1.2 to 1.4 times its capitals), lowered by `vertical-align` so the line stays as tall; these lines in the game's grey, as its counter and "Incompatible skills:" (the maintainer: "That aligns with the in-game unlock counter"); a rite's cooldown in the same, as the game's "On cooldown: 75 [turns] (0 / 150 [icon])" (the maintainer's screenshot of the Rite of the Armorer, taken once, 2026-12-27): its tier's experience and 50 for each time it has been taken (all 19 rites' Repeat Settings: Add Skill Cost To Cooldown, Extra Cooldown Per Repeat 50; the dump's `cooldown` is the tier's part, its `repeat_cooldown_increase` the 50), so "Cooldown: 150" after the first take, "Repeat Cooldown Increase: 50", and the Imperium each repeat adds to its cost (175, then 225 in the game). Expanded Governance has no cooldown. Until then upstream's: the name, kind and text with the dump's links unlinked, then "Cost:", "Requirement:", "Repeat Cost Increase:" and "Cooldown:", each over a bullet in aquamarine, and the partner's name in words. A path's emblem's tooltip is its name. The tiers' experience is at either side (the Empire Progression Global Settings' XP Per Tier, 15 to 600, which the dump gives each skill as `required_xp`). Until then upstream's: the dump's skills by category and level, less three by name (Wizard King, and Mana Extraction and Indomitable Defenders, in no dump), a lock between any two skills of a level that neither repeats (the same 43), and the tiers' experience typed in. The tree's 133 skills are those the page had; the two the dump has and the tree doesn't, Advanced Seafaring and Wizard King, have no place in it. A skill's texts, cost and requirement stay the dump's, found by its icon (no two skills share one). A path's points and the XP Per Tier read as a link to "?" in the tools' decoder until then (a list of values has a link's field ids, its count where a link keeps its id): `decode.py`'s `value_list` reads them. A Units or Tomes page's sidebar starts with tier buttons (`AddTierFilter`, for the lists of `SetButtonsAndDivs` named in `TIER_LIST_TYPES`): they filter the list and the cards, the choice holds for the whole page, across its subcultures, and a tier the list doesn't have is greyed out. A list with no tiers (the pacts) has none, and the Culture page's tomes have no tier and no such list. Search's Units have them too (2026-11-26, at the top of the Units fold): they filter its list and the unit cards, not the other tabs' cards; the choice holds for the next search, whose list takes it when made (`FilterTier(tier, true)`, which leaves Search showing all it found), and Search still opens on all it found, not its first unit. The Units fold is a sidebar button as the result tabs under it (`w3-bar-item w3-button`, 2026-11-26), with ▼, ▲ while open, placed apart and centred on the right (floated in the text, it drew the text 4px higher than the others'); until then its own white text, wider frame and teal while open, and ▼ always (`.collapsibleUnits:after` outranked the global `.active:after`). A unit's mentions keep to its card: more than six start a second column, a source with several versions (a hero skill per hero type, an infusion per item, an ability on many units) is one icon, and what a unit cannot become is no mention (the Soulbound immunity's "cannot be transformed into a Decaying Zombie" gave Decaying Zombie 31 of them). A link to a unit opens the unit's tooltip, as the game's (`UnitTooltip`, all texts through `AddTagIconsForStatusEffects`): name, Hit Points, role, tier, Defense and Resistance, attacks, movement, upkeep; by the words of the link, name or plural. A link in other words than an ability's name opens that ability, unless a concept has those words (`AbilityLinkInOtherWords`): what all.json's links to it say ("Immobile" is `GLOBAL.PROPERTIES.IMMOBILIZED`), or its plural ("Animals", "Battle Mage Units"). A medal's named rewards link to what they do (`addRewards`); its values don't.

`Units.html`, a unit's own page (`?unit=<id>`, where a card's links go), with no unit or an id no unit has (a link
from before an update took the unit out) says so under the menu, "No unit picked" or "No such unit", and that Search or
the unit's page in the Units menu has it (`ShowUnitFromLink`, `.no-unit`, 2026-12-14). It stopped on the missing unit,
the page empty under the menu, with nothing said.

The 17 Tome Units pages (Astral Tome Units..., one per affinity for the base game's tomes and one per DLC for its tomes)
list the units from the game with the mod (2026-12-14): `Data/GEN/TomeUnits.json`, which `tomeunits.py` in
aow4_diff_tools writes, read by `TomeUnitsOf(<affinity or DLC key>, <order>)` in place of each page's hand-kept
`unitarray` (127 units then, 139 now). By the maintainer's rule, the units that can be summoned, drafted or are summoned
during combat: those a tome lets cities recruit; those its combat spells, siege projects (Unleash the War Hounds),
empire bonuses and reanimation summon, raise or bring back (a random summon counts when it draws from 5 units or fewer all told:
Explosive Manifestation's Astral Serpent or Astral Siphoner); and those its World Map spells summon one a cast: a unit,
the player's pick (Summon Young Dragon) or one at random (Summon Flame Incarnate's Fire Dragon or Herald of War), as
Summon Phase Beast or Abyssal Flames' Magma Spirit (as Earth Shatter's Stone Spirit). Not on the pages, but on the
spell's card (its Spawn chances or its text): a World Map spell's army (Awaken the Forest's and Raise Undead Army's six
summons a cast), its summon by the land (Summon Elemental's spirits), and what it summons in combat through a status or
bonus (Celestial Guardians, Fortress of Vines, Gremlin Ambushers). What a unit summons in turn is not its tome's (Totem
of the Wild's animals, the Balor's Inferno Puppies and Hounds, the Titan's light spirits), nor is an evolution, nor
is a city's tower (the maintainer's call: what a city structure's defense places, `TStructureTacticalDefenseProperty`:
Healing Spire, Necrotic Spire, Artisan Fortification's Bolt Repeater Tower). A siege project's siegecraft, which the same
property places, is listed: the Bolt Repeater and Earthshatter Engine on Materium's page, the Devastator Sphere on
Chaos', the Great Bombard on Empires & Ashes' (leaving siegecraft out too was tried and dropped, 2026-12-15). A
DLC's tome gives its special province improvement's units of its own DLC, those it recruits and those it summons, as
the hand lists had it: Wyvern Eyrie the Gold and Obsidian Wyverns (not the base game's Fire and Frost ones), the
Spider's Nest the Weaver Spider Matriarch, the Necropolis the Undead Titan (not the skeletons), Archon Gate the Titan,
the Clay Forge the Clay units, the Shrine of Prosperity its Blessed Dragon, Radiant Guardian and Righteous Judge,
Accursed Grave the Accursed Lamenter it summons into a fight (not the Accursed Wisp the Lamenter summons). All of them,
base units too, was tried (2026-12-14) and dropped: it put the base spiders on Secrets of the Archmages' page and the
skeletons and Corrupt Soul on Archon Prophecy's. The base game's (Demon Gate, Frostspire, Wildlife Sanctuary,
Ritual Pyre, Great Foundry) give none: their cards show their units, and they recruit the same in the base game as
with the mod; so a DLC's unit only a base SPI recruits (Frostspire's Polar Bear, Mammoth, Hoarfrost Manta) is on no
page. A DLC's unit is on its DLC's page only, whichever tome gives it: the thorned skeletons of Necromancy's
reanimation (one in four) are on Thrones of Blood's, Chaos Channeling's Herald of War on Empires & Ashes'. A unit two
tomes give is listed once (a page has a card per unit), under the page's own tome if one gives it, else the lower
tier. The order of
the cards is no game data, so it stays the maintainer's: each page gives `TomeUnitsOf` its order of units (its former
list's, with the maintainer's changes of 2026-12-14: the thorned skeletons before the Blood Cultist, the Wyverns before
the Young Dragons, the Abjurer Pylon, Tier II, after the Tier I sprites), which decides the order of a tier's tomes and
of a tome's units of a tier; a unit it leaves out (a new one) comes after those of its tome and tier, and a page whose
order the game's lists already give passes none (Empires & Ashes, Primal Fury, Rise from Ruin, Silver Seas), its tomes
of a tier then in the Tomes pages' order, the dump's (`GetAllTomesWithAffinity`). It only orders: a unit it names that
the game's lists don't have is not shown. New on the pages: the Decaying Zombie in the Zombie's place (Necromancy's
Necrotize and the rest raise the Decaying Zombie; the Zombie comes from The Collector, Undead Servant, Melenis' Kiss
and hero skills), Abyssal Flames' Magma Spirit, Explosive Manifestation's Astral Siphoner, the thorned skeletons, and
the Gold and Obsidian Wyverns and the Weaver Spider Matriarch.

The Penguin page (`HTML/PenguinUnits.html`, in the Types menu after Accursed Fiend since 2026-12-17, the maintainer's
word: the game's unit type the site had no page for) lists the units with the game's Penguin passive, as the other type
pages do theirs (`FindUnitsWithSecondaryPassive("penguin")`): the Direcaster and the Colossal Penguin. Not yet the
Dire Penguin: the game gives it the type (its Penguin - Requisite) and the DataStoreTag PENGUIN, but the mod's copy of
it (`Penguin - Unit`, made before the game added them, with 10 Hit Points more) lacked both, and the Secret Spell -
Penguin Unlock structure property Nimue's Secret Scroll and secret spell give, in the Dec 10 dump the site has. The
maintainer re-made the copy on 2026-12-17 (the game's, 10 Hit Points more), so the next dump lists it here. The
Dire Queen's "per defending Penguin" link (`GLOBAL.UNITS.PENGUIN`) opens it already where the site writes the game's
text itself (the Shrouded Arcanum's story, `AncientWonders.json`): `UnitExtras.json`, made from the re-made mod on
2026-12-17, has its tag (`UnitByTag`). The Dire Queen status card's text is the dump's, which the game wrote with no unit
of that tag: both its Penguin links are missing words ("+25 Hit Points per defending at the start of combat",
"Whenever a defending dies"; the maintainer's screenshot), until the next dump. Its "the defending Colossal Penguin",
plain in the game, linked Penguin, the status (the ability names linked wherever they stand): a unit's name that holds
one is matched whole and left plain (`buildAbilityTagCache`, `abilityNamesRegex`; 2026-12-17, the maintainer), as the
game links no word of it: 48 units, Fire Dragon's Dragon, Undead Titan's Undead, Celestial Griffon's Celestial, Weaver
Spider's Weaver and Spider. A name standing alone ("a Spider", "Undead unit") is still linked. Its menu icon (`DropdownIcons/penguin.png`) and title icon (`Header/penguin.png`) are the game's type icon
(`UnitIcons/0000049700003D60.png`), made as the others are: the title's a copy, the menu's art trimmed, 93px and
centred in 128px.

The Spider page (`HTML/SpiderUnits.html`, in the Types menu after Penguin since 2026-12-17, the maintainer's word) is
the game's Spider type (Spider - Group, `FindUnitsWithSecondaryPassive("spider")`): the five spiders, their Matriarchs
and the Primal Spider, 11. Its title icon is the game's type icon (`UnitIcons/000004150000025C.png`); its menu icon is
the bronze one made for the Enchantments page's type buttons (`DropdownIcons/spider.png`). The game's other unit types
have a page each, but Merfolk, which only a form transformation gives (Naga, Children of the Waves), so no unit has it
as the dump writes units.

The Demi-Giant and Tome Form pages, and a unit card's Form Unit badge and exotic mount marker, read the game with the
mod too (2026-12-15): `UnitExtras.json`'s `groups`, `player_race`, `tome_unit`, `exotic_mount` and `no_subculture`
(`unitextras.py`), in place of four hand lists (the Demi-Giant page's `unitarray`, `extraFormUnitsList`,
`MountedSpecialList` and `architectCultureUnits` in `dataloader.js`). A unit's groups are the game's
`Logic.RequisiteLogic.UnitType.Group` tags it holds, by its own tags, its type's and its requisites' (`UnitGroups`).
The Demi-Giant page lists the Giant and DemiGiant groups (`FindUnitsInGroups`), the game's "All Giants and Demigiants
Units", which the Giant Kings' menhirs use: the four giants and nine demigiants, 13 against the list's 14, as the
Accursed Ogre is an Accursed Fiend (on that page) and no demigiant. The Form Unit badge (`CheckIfFormUnit`) is the
game's Is Player Race Unit, the units of the faction's people, which take its form and form traits: the culture units
but the Observer and Magelock Cannon, whose ids the badge's code left out by hand, and the tome units of the faction's
people. Not the RacialUnit tag, which the Magewright and the Decaying Zombie lack, though both take the form and its
traits in play (the maintainer). The badge is new on the eight skeletons (Necromancy's and the thorned ones), the Tome
of Piracy's Swashbuckler and the Great Bombard, and on the Trade Route (the supply routes' caravan). The Tome Form page lists the units of the faction's people that are no culture's and are tome units
(`FindFormUnits`): a tome gives them (`TomeUnits.json`) or the game tags them so (`tome_unit`, a
`TomeOfWonders.Units` tag, which its "All Racial Tome Units" filter reads: the Wavemaster's, of the Pirate Dwelling).
45 units: the 35 of the list's 36 ids that name a unit (`skeleton` named none, as the mount list's `dark_knight`), the
eight skeletons, the Swashbuckler and the Great Bombard; not the Trade Route. The exotic mount marker (`TakesExoticMount`) shows on the units an exotic mount (a race trait's
faction mount) can mount, by its requisite filter: Cavalry Requisite or Can Be Cavalry Requisite, not Has Flying
Mount. It was the list's units and the Optional Cavalry passive's; the Aspirant Knight, Dunerider, Peacebringer, Rose
Knight and Wayfarer, cavalry the list lacked, have it now. A list button's unit name is as wide as the button leaves
beside its tier, 200px in the 250px sidebar, 190 when the list scrolls (`.unitListName`; 160px at first, 186 and 190
in the 240px sidebar until 2026-12-18, 180 when it scrolled), as the mount and subculture icons take some of it: at
160px "Aspirant Knight" was cut short once its mount icon came, and with both icons at their list size it needs 186px.
A tome page's button, whose tome icon stands before the name, leaves 171px. Measured with the list's scrollbar showing
(Playwright's headless browser hides scrollbars unless told not to), a few long names still lose their last letters:
Animated Lightning Sword by 10px, Thorned Skeleton Warrior by 3, Vampire Spider Matriarch and Hatchling by 2 and 1 on
the class and type pages; on the tome pages the Thorned Skeletons (up to 22px), Ancient Hoarfrost Manta (16), Weaver
Spider Matriarch (14), Young Obsidian Dragon (9) and Flowbinder Archer (3). The Architect's units are one card each on the type and class pages and in Search, with no subculture on their
card (`HasSubculture`), as they were by the list: the dump's "Architects of Order"... are its six starting affinities,
sub-cultures that give units no requisite, appearance or research, as every other sub-culture does.

A unit nothing in the game fields is not shown (`depCheckResID`, from `UnitExtras.json`'s `unused`, aow4_diff_tools'
unitextras.py): no resource holds its id and nothing but a unit names its tag, or it is one of `UNUSED_UNITS`
(citytree.py, the maintainer's). The Siege Trebuchet and the Siege Vehicle Ballista were on the Siegecraft page, and
the Ram Warship and Ballista Warship in Search; the class base units, old Naga units and formation tests it flags
too were hidden already. The Onager is the game's Siege Catapult, which Construct Onagers fields, with the Trebuchet
figure (the Catapult Tower's too): its preview was the Ballista's and the unused Siege Trebuchet's (figure Ballista)
was the Onager's, swapped back (`PreviewsAvif/onager.avif`, `trebuchet.avif`).

The rest of a unit card's game numbers and sources come from the game with the mod too (2026-12-16; the maintainer:
"replace them all with game data"), each from aow4_diff_tools:
- Upkeep: the tier's, as the unit's own upkeep modifiers change it (`UnitUpkeep`, `UnitExtras.json`'s `upkeep` where it
  isn't the dump's, `summoned_upkeep` for the Summoned line; the unit link's tooltip too). The dump's is the tier's
  alone, and upstream's code that multiplied it (0.75 Low Maintenance, 1.5 High, 0.9 Faithful) looked for passive names
  the dump's hex slugs never had, so it never ran: 123 units showed the tier's upkeep. Low Maintenance is -20% (the 88
  animals have it by their Animal requisite), High Maintenance +40% (the dragons) or +2 Gold (Honor Blade, Mercenary),
  Faithful -10%, the Militia -4 Gold, the Reaper and Fallen Angel half the Gold and 5 Souls, the City Barge none. Rounded
  half up, as upstream's; whether the game rounds so is the maintainer's to check (a Scout: 6.4).
- Medals (`addLevelUpInfo`): the experience each medal needs after the one before, from the tier's Medal Experience
  (`UnitExtras.json`'s `medal_xp`, each in all), in place of upstream's 40/60/80/80/100 by tier times 1, 2, 3, 4 and 10
  (4 for an evolving unit's Legend). Tier IV starts at 100 and Tier V at 120 in the game (80 and 100 here); an evolving
  tier's Legend step is the game's (the Satiated Abductor Tower is on one too). A Legend medal's rewards are the dump's
  (`medal_rewards_6`, empty for an evolving unit, which upstream's code emptied itself).
- A Visions of Destiny trait's Rally Units (its card, the Prophecy tab of the Faction Traits page, the unit's trait icon:
  `TraitRallyUnits`, `CheckIfInTraits`, `TraitMilitaryAid`) are the units of the Military Aid its quest's closing event
  gives (`Prophecies.json`'s `military_aid`, `UnitExtras.json`'s `military_aid`), in place of the hand-kept
  `unit_unlocks` in `Data/GEN/FactionCreation.json`, gone: Order's are the Titan, Astra and Righteous Judge (not the
  Light Spirit and Blessed Soul), Chaos' the Balor, Chaos Eater and Infernal Juggernaut (not the Inferno Hound and
  Nightmare), Astral's add the Mirror Mimic, Materium's the Rock Giant, Nature's the Druid of the Cycle. The reward's
  text still names the base game's (Order's "Light Spirit, Blessed Soul, Astra"): the mod changed the sets, not the
  text; the card shows both as the game has them.
- The free cities' upgrade sets (`Data/GEN/FreeCities.json`, aow4_diff_tools' freecities.py, in place of upstream's
  hand-made file of 37 sets): all 78, on the Free Cities page (see World Map pages) in a tab each for the game's kinds:
  Thematic (38: Initiates of the Umbral Abyss is new), Culture (32, a culture's or sub-culture's free city, the
  Architect's per starting affinity) and Dwellings (Crystal, Umbral, and the Pirate Dwellings' two per personality, named
  with their affinity, `FreeCityName`). Names and texts by msgid (`PoText`, also behind `StructureHelp`). The hand file named spells by ids the dump no longer has
  (Frost Blades, Fiery Arrows... are Frost Infusion, Fiery Imbuement...), so their links went nowhere. The unit's rally
  icon lists the sets with Recruitment Points that have it (16 units more: Accursed Lamenter, Caustic Worm, the two
  Spider Matriarchs, Infernal Juggernaut, Knight, Liege Guard, Longbow, Mammoth, Pestilence Crocodile, Phoenix, Roving
  Furnace, Sabertooth, Swashbuckler, Wavemaster, Zephyr Archer; `CheckIfInFreeCitySets`, by an entry's units, so a unit
  of no name isn't in every entry that has none); the dwellings have none. The icon opens the Free Cities page on
  those sets (`FreeCities.html?unit=<id>`).
- Origins (`backtrackUnitOrigins`): a text mentions a unit by the game's link to it (`MentionsUnit`): `RestoreDumpLinks`
  writes the link's DataStoreTag, `<hyperlink data-unit="ARCHON_TITAN">` (`UnitExtras.json`'s `tag`; `UnitByTag` picks
  by the words where units share one, Champion and Raider), which the text's unit link opens as well (an all.json
  text's `[hyperlink,GLOBAL.UNITS.PALADIN]` too, before abilities and kept whole from the ability names linked in
  plain text, `processConceptHyperlinks`, 2026-12-17: the Paladin's link opened Paladin, the status its aura gives, and
  so did the Reaper's, Longbow's and Totem of the Wild's; a unit link the site can't name by its tag, the Glade
  Runner's, which has none, by its words; the Dire Queen's Penguin is the Dire Penguin's tag, which the mod's copy of the
  unit lacked till 2026-12-17: it opened the Penguin status till `UnitExtras.json` was made from the re-made mod); a link of the
  dump's own by its words; and words that say the thing summons, spawns or raises the unit ("Spawns an Iron Golem",
  `SummonedInWords`; an infusion's name "Summon Primal Mammoth"). Upstream's checks for the name anywhere in the text,
  and their fixes for it (Guardian and Astra with a space, Fire Runestone as Runestone, the Architect skipped, the Titan
  given the Archon Gate, the young dragons as the Young Fire Dragon), are gone. Lost: the Trade Route's 19 structures (the
  trade route concept), the Arbalest's and Defender's Clay Forge and Silent Barracks (Clay units'), the Crocodile's,
  Mammoth's and Sabertooth's Primal temples and Summon Primal infusions, the Knight's Rose Knight infusion and Rosebound
  Noble, Banshee's and Berserker's infusions named after them, the Zombie's Undead Retinue (Decaying Zombies), the Blood
  Exarch's own ability ("other Blood Exarchs"). Gained: Accursed Blade (Ritual of Calamity), Decaying Zombie
  (Battlefield Reanimation), Living Vine (Living Wildgrowth), Onager (Construct Onagers, and Construct Bolt Repeaters'
  "unlike Onagers"). A link the game's text points at something else is no mention whatever its words
  (`gameLinkTargets`, which `RestoreDumpLinks` fills with each restored link's target, by its words: `LinkWordsKey`):
  the Umbral Mistress's Surrender "Disables Fury and Gratitude" links her Fury ability, and had made her an origin of
  the Fury unit. The origin column starts 140px down the card (`#originHolder`, `HTML/templates.html`, was 150), so a
  sixth icon ends 10px above its edge, as the first stands from its side: the Decaying Zombie's met the edge.

A Units or Tomes page whose address names no entry opens on its list's first (`OpenFirstEntry`, from `SetLevelUpStuff`), and a subculture on its first unit, as the Tomes menu's links name a tome; upstream's Units menu links named a unit, which Evolved's left out, so those pages opened on all their cards. ☰ still shows them all. A card's images load once it shows (`LazyImages`, set in the same run of code as their `src`), as do a tome medallion's card's: the other cards are still built, but no longer download their pictures (Astral Tomes about 17 MB of them). Highlight Number (`highlightNumbersInDiv`) leaves numbers in tags and entities alone: it wrapped a unit link's `data-unit` id, and the link's tooltip failed (Blessed Soul's medallion).

A culture page's sub-culture picker is the game's (2026-12-17, the maintainer: game data for all; `ShowSubcultureUnits`,
`CreateParts`): the culture's sub-cultures (those its Unlock Settings list) in the order the game's faction creation
shows them, highest Display Order first (the maintainer's screenshots of every culture, 2026-12-17), with their names
and icons (`Data/GEN/Cultures.json`, aow4_diff_tools' unitextras.py; the icons `Icons/UnitIcons/<id>.png`, which the
tool writes), the dump's `sub_culture_name`. Eight pages had them by hand. Mystic's said "School of Attunement" and
Oathsworn's "Oath of Harmony", which no game text does; Dark's Cult of Tyranny, Oathsworn's Righteousness, Nomad's
Scavengers, Mercantile's Cartel and Reaver's Imperial now come first, and Primal's seven start with the Mire Crocodile
(Mire Crocodile, Storm Crow, Glacial Mammoth, Ash Sabertooth, Dune Serpent, Tunneling Spider, Sylvan Wolf), as in the
game. The Unlock Settings' own list is in another order for Dark, Oathsworn, Nomad and Mercantile; the site used it for
an hour. A unit card's sub-culture icon is the same picture,
its tooltip the game's name ("Subculture Unit from Cult of Death": it said "Cult_of_death", from the picture's file
name, upstream's copies in `Icons/Text`). So is the icon after a unit's name in a unit list (2026-12-18, the maintainer:
"take the list icons from Cultures.json"; `GetUnitTierAndName`, `SubcultureOf`, `img.subcultureIcon` in
`Style/icons.css`): upstream's were a CSS rule for each sub-culture's name, 15 of them, and the eight sub-cultures
added since had none: Imperial, Federate, Cartel, Barony, Scavengers, Conquerors, Cult of Tyranny and Cult of Death
units showed no icon. A class or type page lists such a unit once for each of its sub-cultures, so its copies looked
the same: the Shock page's two Immortals (Cult of Tyranny, Cult of Death). The pictures are the same art as
upstream's, a space after the name as the mount icon has (upstream's had none, the maintainer's screenshot: too close);
the Architect's starting affinities still show none. In a list button both icons are larger than in text, centred on
the name (2026-12-18, the maintainer: hard to read beside the button's 16px name and class icon): the mount's 24px, the
sub-culture's 26px, as their pictures are framed (`style.css`, `button.tablink > .unitListName`); 28px cut "Aspirant
Knight" short. A card's unit list (Free Cities, a spell's summons) keeps them at 20px, with the same 4px before the
sub-culture's, which touched the name there too (`.wm-unit`, `Style/worldmap.css`).

The Faction Creator's sub-culture pick-list, the Faction Traits page's culture cards and the Builds List's small card
have the same names and order (2026-12-17, the maintainer: "fix the order and make corrections"): FactionCreation.json's,
which `factions.py` writes so since 2026-12-28 (`AddExtraData` set them on upstream's file until then). Upstream's names were its own ("Mystic - School of Attunement", "Oathsworn - Oath of Strife", "Reaver -
Federated"): the culture cards showed "School of Attunement", "Oath of Strife", "Federated", the Builds List the whole;
the pick-list showed the game's text and was right. Its order was the file's: `GetAllSubCultureSetups`
sorted by `a.id - b.id`, ids of words, which leaves them as they are. Picking a culture picks its first sub-culture as
the game lists them (`GetAllSubCultureSetups`, the first that goes with the traits chosen), not the file's last (Aristocracy, Harmony, Sylvan Wolf...). The
overview's culture tome is the culture's whose name starts with the culture's and holds the sub-culture's ("Reaver -
Federated" for Federate), or the culture's own (Architect): by the whole name, Oathsworn's three ("Oathsworn - Strife"
is no "Oathsworn - Oath of Strife") and the Architect's six found none, and their culture skills were missing from it.
The entries' affinities and DLCs agree with the game's (its sub-cultures' Hero Affinities, checked 2026-12-17).

The Architect page has a subculture picker of the six starting affinities (2026-12-07), each with its versions of the
units, whose attacks' damage types differ (`AffinityAttacks.json`, see [Game data](#game-data)): the game's
sub-cultures of the Architect, "Architects of Order"..., whose buttons give the affinity alone (`ShowSubcultureUnits`'
`label`). Upstream's page has one list, which shows each unit's first version, Order's. An address that names a unit
without its subculture, from before a page had them (`?type=surveyor&`), opens it in the first subculture
(`SetLevelUpStuff`). Picking another subculture on any culture's page keeps the unit showing if that subculture has it
too (every Architect unit, Feudal's Knight), or the ☰ list, else opens its first unit (`showSubDiv`; it always opened
the first, so a picked affinity showed the Surveyor); picking the one showing changes nothing. A sidebar button clicked
twice is lit once (`openDiv`): it took the class twice, and kept one beside the next button lit.

A unit's origins read the new data: `CheckIfInSpells` and `CheckIfInSiege` the spell book, so a spell no one can get is no origin and the Fey Invasion's are; `CheckIfInAncientWonder` the book's `sites`, made from `AncientWonders.json` and `Landmarks.json`, whose links go to those pages. Upstream's list was wrong on some (Haunted Battlefield's skeletons).

What lets cities draft a unit comes from the game (a unit's Required Structure Properties, see aow4_diff_tools'
CLAUDE.md): `StructurePredictions.json`'s `units` (structures by resid: province improvements, and city structures such
as the Vampire Castle: Soul Forge's bats; not the Shipyard's Ram Warship nor the Grand Wharf's Ballista Warship, which no
player can get: `UNUSED_UNITS` in `citytree.py`), `town_halls` (the unit tiers each town hall lets its city recruit), `traits` (Tidecallers' 13 water units) and `skills`
(Ascension: Living Spider Nest's five spiders, Rosebound Noble, Nimue's secret spell), from `citytree.py`, and
`Relics.json`'s `unit_unlock` (Heart of the Maer, Head of Ceaseless Laments, Nimue's Secret Scroll), from `artifacts.py`.
An artifact's spells are such a list too (`SpellList`: the spell book's icon and name, a link to the spell, its card on
hover); upstream put each spell's 500px card in the text, which stood out of a narrower card (Search).
The card of each lists them (`UnitUnlocksMenu`) as the Spells pages' cards list a spell's units: an "Unlocks" label
over the links, folded away past 4 ("Unlocks (13)"), in `style.css` as `.unitUnlocks` since not every page loads
`worldmap.css`; upstream's button with a black list (`.unitUnlocksMenu`) is gone, and a Vision of Destiny's "Rally
Units" use the same list. A unit's origins name them: "Unit production unlocked by Society Trait / Artifact / Hero
Skill" (`CheckIfInSocietyTraits`, `CheckIfInArtifacts`). `Spells.html?trait=` shows a trait (upstream linked there with
nothing to show it). The Artifacts page has a Silver Seas Artifacts tab (`ArtifactTab` names a DLC's tab).
An Oceanic happening whose choices unlock a unit is one of its origins, through the spell book's `sites` ("Unit production
unlocked by a choice in Oceanic Happening Mating Season"), and so is a Cosmic one since 2026-12-24 ("... in Happening The
Last Legion", the animated and clay units; Thagnokar's Heir's ogres, trolls and Karagh), linked to its card on its tab.

An ability's small icons on its picture (Cooldown, Once per battle, Weapon or Magic) stand in the picture's lower corners,
their bottoms on its bottom edge, in a box with the picture (`.unit_ability_pic`, `addAbilityslot`, 2026-11-24):
upstream placed them from the row's bottom, so they went down when the name or damage took a second line (the
maintainer: many damage types from enchantments), and a name with diamonds had them hang 5px below the picture. Every
ability's row is as high (48px, more where the name or damage takes two lines), its picture and name centred in it:
a name's diamonds made its row 49px with the picture at its top, one without 40, so Defense Mode stood against the row
under it (the maintainer: Ice Nova "sticking" to it); the diamonds no longer raise the line. A picture
whose art fills its whole square (Ice Nova's: a dark square with a diamond drawn on it, 11 of the game's 3,156 unit
icons) is cut to the frame's diamond once loaded, by its corners' alpha (`ClipOpaqueAbilityIcon`, read off the page's
thread: see Loading), on the card and in the tooltip: it stood out as a black square.

A unit's card shows its figures (members) after Combat Speed (2026-11-24, as upstream's of 2026-11-19, with its
`Icons/Text/figure_count.png`, its art moved up to the middle of the image: upstream's had a transparent top fifth,
so it stood lower than the row's other icons; 30px tall, 28 wide, as its art has more space round it than the others':
at their 25 it looked smaller, 2026-11-24, the maintainer), with the game's Casualty concept as tooltip, which tells what losing them does. The number
is the positions of the unit's formation in the game with the mod (`Data/GEN/UnitExtras.json`'s `figures`, by
resid, from `unitextras.py`; see Game data), not upstream's `figure` field: theirs is vanilla (Evolved moves Gremlin, Zealot and
Daylight Spear from 7 figures and five units from 8), and the dump gave 4 for the 7 of "Special 4 3 staggered", which
upstream corrected by hand. A faction mount or a transformation can change it in play (an exotic mount's 2 or 3, Angelize's
Positions (Small)): the card shows the unit as it is drafted. The stat row is a centred flex row (`.unit_stats`), as six
stats no longer fit the floats' fixed start. A number's 1 at its end or start stands as close to the icon beside it as
another figure (2026-12-22, the maintainer, of a Rock Giant's model count, "1": its icon "seems slightly more to the
right, the spacing seems larger than between the other icons in that row"): the Number font's figures are all 11.5px
wide at 18px, its 1 with 2.5px of space at its right and 2px at its left, so the model count's icon stood about 3px farther
from its 1 than the others from their numbers, and the 1 as much farther from the Critical Hit icon before it.
`Builder.js` marks such a number (`.stat-ends-in-one`, `.stat-starts-with-one`), which CSS draws that much closer; the
font has no proportional figures for it. The model count's icon stands 2px nearer its number (`#figures_tt`; the
maintainer, the same day: "the unit model count still looks too far spaced out compared to all the other icons on the
card, even when looking at a larger number such as 3 or 6"): its left 5px is only the thin point of its hex, its figures
beyond it, 9px or 10px from the number where another icon's ink stands 3.5px to 5px. Its point is now 2.5px off, a
little nearer than another icon's edge as it is thinner; at 3px nearer it met a 1. The name bar, the tier line and the stat row are centred on the panel under them
(2026-11-24): the name bar stood 4.5px right of it (`margin-right` 12.5px, was 8), the stat row's band 16px left of it and its
stats 4px right (`left` -4px, was -16, and its stats without their 5% offset). The tier line reads "Tier: II  Upkeep: 12 gold", the game's words for each
(`INTERFACE@TEXT` `tier`, `upkeep`), close together and centred on the panel: upstream spread Tier and the upkeep to the
panel's ends. "Tier: II" has the Unit Tier concept as tooltip, "Upkeep:" the game's Unit Upkeep text; the upkeep (`UnitUpkeep`, see above) and the
Summoned line write into `#upkeepvalue`, each amount through `upkeepAmount`. The Summoned line's upkeep is the unit's
tier's Upkeep Cost (Summoned) in the game with the mod (`getSummonedUpkeep`, `UnitExtras.json`'s `summoned_upkeep`):
upstream's table by tier had the game's 3 and 7 Imperium for Tier IV and V, the mod's are 5 and 10 (2026-11-24).
A unit's evolution, on its card's medals list ("Evolves/Promotes into", its links at the list's size: `#levelup a`, as
a link is 14px elsewhere) and as the "Evolved/Promoted from" icon on
what it becomes, names every unit it can become (`EvolveTargetsOf`, `UnitExtras.json`'s `evolves_into`, which
`unitextras.py` reads from the game with the mod; 2026-12-14): the game draws one of its evolve category's units, and
the dump's `evolve_target` names only the first. So the Wyvern Fledgling evolves into a Fire, Frost, Gold or Obsidian
Wyvern ("Evolves/Promotes into Fire Wyvern, Frost Wyvern, Gold Wyvern, or Obsidian Wyvern", a comma before the "or" of
three or more), and each of the four shows it evolved from the Fledgling (only the Fire Wyvern did); the
Morning Sprite into a Spring or Summer Fairy, the Evening Sprite into an Autumn or Winter Fairy. The "from" icon's
tooltip closes its link again (`</<hyperlink>` before). The medals list and the Enchant list are 1px larger, as they
were hard to read (2026-12-15): the list's rewards 14px (`.contentLevelup`, upstream's 13px), an enchantment's name
14.33px (`#enchantHolder .enchantButton`, a button's own 13.33px), so some names now take two lines. The amounts stand 1px below their labels'
baseline and the tier's numeral 0.5px (`.unit_tier_value`, 2026-11-24, the maintainer's call; the numeral by
`transform`, as a relative offset's half pixel is drawn as a whole one, which looked too low): beside lowercase words
(Tier, Upkeep's descending p's) capitals and figures on the same baseline read as standing higher. An amount's icon
stands about its figures' middle: Mana 5px down (its middle on theirs, measured at 6x), Gold 5px (1px above theirs: on
it, it looked low); both stood 3px above it, sitting on the baseline at twice a figure's height. Gold has 3px after it: its `left: 3px`
(`icons.css`) took them from the space after it, so Imperium stood 3px closer to it than to Mana (Kraken). Imperium, a short icon,
keeps its place (2px, 3 with the span's 1). The name bar has an exotic mount's tag at its left end and the DLC's at its right
(`#mounted`, `#DLC`), the mount's 25px (was 35), as upstream's; they lie over the bar (`.unit_name_tag`, absolute) as the
tags did, where upstream gave them columns of their own, which wrapped a longer name (Ancient Hoarfrost Manta).

The Defense and Resistance tooltips (hover the card's Defense or Resistance) list each damage type's reduction with the
unit's protection or weakness and its icon (`<defensefrost>`...). Lightning's was left out on every unit until 2026-12-27
(the maintainer: "Weaknesses and Protections aren't showing an icon under the Defense part"), upstream's bug: the card
looked for "LIGHTNING" in the slugs, which say "Shock" (`Shock_resistance_6`), and its tag would have been
`<defenseshock>`, which has no icon; the Storm Rune Crab's +6 now shows (77% from 8 Defense, was 57%), as the Accursed
Wisp's -4 (-34%, was 0). Fire's label lacked its ">", which ate the " : " and the value's colour (an immunity's gold
"IMMUNE"). The Defense tooltip has the Resistance tooltip's blank line before "Damage Reduction:" (it ran on after
"Missile attacks."). The tooltip of a protection's, weakness's or immunity's own icon in the card's stat row
(`addResistanceSlot`), which the maintainer meant (the screenshots of the Phantasm Warrior's Physical Protection and
Spirit Weakness), has each line whole: "Physical 41% ( From 3 <defense> +2<defensephysical> )", then the same from its
Resistance. The type's icon and the ")" came only after the Resistance line, so the Defense line had neither, and the
type's name ran into the figure ("Physical34%"); an immunity's is one line, "Fire IMMUNE" in gold (was two of "Fire
Immune ( From 1 x"), and its type's name no longer turns the text after it green (the name's colour tag came with it).
Its first line says what the type does, where upstream's "Added to Resistance to calculate damage sustained from
Physical." held for neither (the maintainer, 2026-12-27: "Well, the current line is wrong either way. Protections and
Weaknesses count for both Defense and Resistance. Can't we just write "Physical Weakness increases [icon] Physical
Damage."?"): a protection has the game's concept text, "Physical Protection reduces <damagePhysical> Physical Damage."
(`GLOBAL.PhysicalResistanceConcept`, Lightning's for Shock); a weakness the same with "Weakness increases", which the
game has no text for; an immunity its passive's text, "This unit is immune to <damageBlight> Blight Damage."; each with
the game's icon and link to the damage type. A weakness's name is red, as its number (the maintainer, 2026-12-27: "it should be changed to match the color of the numbers as the
protections do"; a protection's name and number are both lawngreen): the game's `fireCol` style, which `Style/style.css`
had twice, red and, from 2026-10-24, orange (#ff9a3c) after it, which won; the orange rule is gone. It colours the game's
other negatives as well ("-20", "Cannot afford the costs of this trade!"). The game's own colours (its
`TGCNoesisTMLColorTag`s, written #AABBGGRR): fireCol #FF4534, xpCol #00AA00. An immunity's label on the card ("IMM") and its
tooltip's heading are gold, as its "IMMUNE" (the maintainer, 2026-12-27: "Can we make the "IMM" label and Blight Immunity
header also be orange to match the text further down?"): the game's name has the protections' green (`xpCol`), and the
label was white.

A unit's card's Enchant button works again (2026-11-24), from the game with the mod (`Data/GEN/UnitEnchantments.json`,
`enchantments.py`; see Game data). It offers what the game lets the unit take: each enchantment's unit upgrades with their
requisite filters (any of, none of, all of) against the unit's requisites (`EnchantUpgradesFor`): Brutal Mark not to
Barbarian units, Dormant Enchantment's variant by class. Upstream's hand-coded culture exclusions (one for a Signet of
Knighthood the game no longer has) and its check against the dump's class list are gone. A picked one changes the card
as the game does (`EnchantEffectsFor`): Hit Points, Defense, Resistance, Status Resistance and a type's protection or
weakness, each with a purple `*` (the last two since 2026-11-24, the maintainer: Mage Armor, Mighty Meek, Undead
Resentment, Shaper's Touch; a protection made 0 goes, as in the game), a protection's damage reduction from the Defense
and Resistance as enchanted (were the unit's own) (the dump's slug for the new value; another of that type names it
where none has it: `addResistanceSlot`), the abilities it gives, its passive as the game's unit panel shows it (the property's own text in
`all.json`, `GameText`, with the enchantment's icon: `AddEnchantPassiveSlot`; the enchantment's own name and text where
the game shows none), and the attacks whose requisites its ability modifiers ask (`EnchantAttacksOn`,
`ApplyEnchantAttacks`): extra damage first (only to the types an attack deals, for those that say so), then the
multipliers as the game works them out: the bonuses add up, with the unit's own (`UnitEnchantments.json`'s
`multipliers`: a Mythic unit's +10% to weapon attacks, which the dump's damage has: the card takes it out first), on
the damage before any, and the result is rounded up. The maintainer's Kraken with Empowered Beasts and Force of Nature:
Melee Strike 20 x 1.3 = 26 and its +4 Blight 5.2, 6; Tentacle Vortex 26 x 1.3 = 33.8, 34 (as in the game); a Warg's 14
is 17. The modifiers an enchantment gives an attack join its own, each with a purple diamond after the attack's name and
a purple bullet in its tooltip (`enchant_bullet`), its own ones green: upstream's purple `*` after the name of a changed
attack is gone (2026-11-24, the maintainer: it went with its lines in the tooltip). A number an enchantment changed has
a purple `*` after it instead (`ENCHANT_MARK`), as a stat has: each damage type that differs from the attack's own or is
new, on the card and in the tooltip, and the tooltip's range and accuracy (36 of the enchantments' attack effects only
change the damage, with no modifier: Cosmos Awakening, Siege Magic). An attack's critical hit chance shows in its
tooltip after the range, only where it is not 0, as in the game (the maintainer's screenshot: a Peacebringer's Shoot
Bow with Artisan Armaments and Fateful Imbuement, 50%): the sum of its own (an item's Trueshot, 20), the unit's (the
twelve Fiends', 20, from the dump's Infernal Fiend group: in the game too, the maintainer's Skald's Heat of the
Revel) and the enchantments' that apply to it (`CritChanceOf`; `UnitEnchantments.json`'s `ability_crit`, `crit` and
the attacks' `crit`), with a purple `*` where an enchantment adds to it. The dump has none of it. Accuracy, range and
crit chance stay on one line, as the game's (the crit chance wrapped below "Always Hits"), in an ability's tooltip as
wide as the game's for its text, with less room at the sides (`.tooltiptextnew:has(#abilityAcc)`: 440px in all, 10px
at the sides; was 360, 20px, and "Single Action" broke in two beside them; a phone's stays full width). An ability or passive an enchantment gives stands 4px from the entries round it
(`.unit_enchant_row`; its purple band touched them). No line of its own per enchantment
in the tooltip (dropped 2026-11-24, the maintainer: the enchantment shows in the unit's list, and its effects in the
numbers and among the modifiers). Extra
damage "only to the types it deals" (Ice Focus' Ice Nova damage per tier) goes to the attack's own types, not to
those another enchantment adds: else the order they were picked in decided it. A modifier for Repeating or Single Action
attacks only (its Ability Type Filter: Frenzying Imbuement's Life Steal, 5 and 10) goes to those by the attack's action.
An enchantment on a unit is taken off by the cross on its entries in the unit's list (`AddEnchantRemover`: the Faction
Creator's cross, shown on hover, always on a touch screen); upstream's row of its icons beside the picture
(`#activeEnchants`), which took it off when clicked, is gone: it showed the enchantments twice. Picking or removing one
draws that unit's card again (`ReshowUnit`: by id, sub-culture and resid; by id alone the first sub-culture's card was
drawn: an Arcanist of the second school enchanted the first's). The attack's tooltip also has the game's own lines for the
enchantments' ability modifiers, among its modifiers, each with its numbers (Ciphers of Dissonance's Dissonant: "Inflict
a stack of Dissonance" on a repeating attack, 2 on a Single Shot; Savage Strike, Bounty Hunter): what the game's ability
tooltip shows, conditional ones too, those it keeps out of it not (Frost Infusion's damage only changes the number). An
ability an enchantment gives that deals more per tier of the unit has it for the card's unit (Ice Focus' Ice Nova: 16,
+4 for each tier past the first: a Tier II Warlock's is 20). The Enchant list keeps a name on two lines left-aligned
beside its icon (a button centred it). Single Shot attacks have their own modifiers in the game (Frost Infusion: +4 Frost to them, +2 to the others), not
upstream's doubling. What applies only to some hits or targets (Savage Strike on a critical hit, +10% against the Frozen)
changes no number: the passive says it. What applies only on some terrains changes no number either (the card has no
terrain), but has a line of its own in the attack's tooltip, named for them, with its extra damage as the game words
it and the game's lines (2026-12-04; `UnitEnchantments.json`'s attacks' `terrain`, from the dynamic group's versions
that the hex's terrain alone decides): Resonant Weapons' text says only "based on the terrain". A repeating attack gets
+2 Physical and a 90% chance of Bleeding on Dungeon, Sunless and Underground; +2 Blight and 90% Poisoned on Sub-Tropical,
Temperate and Tropical; +2 Fire and 90% Burning on Desert, Desolate, Desolate Underground and Lava; +2 Lightning and 90%
Electrified on Gloom (the game's name for the Shadowlands), Ocean and Water; +2 Frost and 60% Chilled on Arctic, Arctic
Underground and Highlands. A Single Shot gets +4, the status for sure (Chilled 90%). One that only multiplies has no
line (Raiders of the Sea's Sailor, +10% in water): its passive says it. The enchantment's own card (`SbSpellCard`: a
tome's tooltip, the Enchantments page, Search, its page) has them too, in an "Effects by terrain" fold under its
Affected Unit Types, as a summon's Spawn chances: under each set of terrains its base effects, a bullet each, as an
enchantment's text has them ("+2 Physical Damage.", "Base 90% chance of inflicting Bleeding for 3 Turns."); its text
says they are increased for Single Shot attacks, and a unit's card shows those (`EnchantTerrainEffects`, the wording
`TerrainEffects`, the unit card's too). For a few hours on 2026-12-04 each set had a line for "Other attacks" and one
for "Single Shot attacks" (the maintainer: drop them). A fold's group headings are gold (`.sb-chances .Test`, a
summon's lands too: in white the fold was a wall of text). Upstream's hand-made `Data/GEN/EnchantmentTables.json` (90 enchantments, the
game's numbers before the mod) and the commented-out code that read it are gone; the card hadn't used them.

An enchanted unit's passives stand in the order of their names, the enchantments' among the unit's own, as the game's
unit panel has them (2026-12-25, the maintainer: "The 4 unit card and enchantment issues should also be fixed"; the
dump has all 407 units with more than one passive in that order): a Lesser Light Spirit with Staves of Mending lists
Control Loss Immunity, Inspiring Killer, Status Effect Immunity: Blinded, Staves of Mending, Zeal (they came after the
unit's own, in the order picked). Abilities keep the game's order, which isn't by name. The same day the card got the
four abilities enchantments give that it lacked: the Dormant Enchantment's Awaken and Bounty Hunter's Writ's Assign
Bounty, which the dump has under its name slugs (`enchantments.py` maps those to the game's ability), and Staves of
Mending's Mending Touch (+15 Temporary Hit Points) and Tuning Kits' Overcharge (a Construct, range 1), the enchantments'
own copies, which the dump lacks: its abilities of those names are the hero skills' (+25; any non-hero unit, range 2).
`abilities.py` writes them to `LinkedAbilities.json` (70 now), with their tags, as a link by the tag opens them in the
game (the lowest id): Staves of Mending's and Tuning Kits' texts open their own. They are cards of their own on the
Abilities page. An item's ability has the critical hit chance the item's own ability modifiers give it (`ability_crit`):
Bloody Edge's Charge Strike 50% (its Ability Modifier, the Item Forge's Charge Strike being shared), Parley's Blast Shot
and Melee Strike 20%, Deadwater Trident's Melee Strike and Monster Slayer's Shoot Bow 10% (their Critical Chance: Base
Attack properties). The game forbids no combination of enchantments (checked 2026-12-25): no side property's Disable
Upgrade Filter or upgrade's Tag Filter is set, and no upgrade's requisites name one another enchantment gives (the
Dormant traits, For the Monarch); 24 have a Stack Requirement, by culture or tome (the Pledges, Primal Communions).

### Changes page

`HTML/Changes.html` (2026-12-27) lists everything the mod changes, next to the game without it, in 14 tabs. It replaces the maintainer's Google Sheet and looks
like it: no icons or summaries, its columns, colours and order, red for added, blue for removed and orange for edited text, dark colours for who has a dark
system or Dark Reader. It is written by `changes/update.py` in aow4_diff_tools, the last step of `update_site.bat`, from the site's own dump, one made with the
mod off, the game's files and the released mod (Steam's Workshop copy: edits not released yet stay out): never edit it by hand. Its layout is `changes/template.html` there; the sheet's sections, row order, tome colours and
line breaks are `Server/changes_order.json` here (no page loads it). It stands alone, without the site's header or styles, and links back to the home page at the
bottom right. Its address names the tab or section shown (`Changes.html#tomes`), so either can be linked to.

### Old lists

Pictures too dark where they are half transparent (2026-12-28, the maintainer: "You can also look into the icons, I don't know if they need to be replaced anywhere."): the game keeps its interface atlases' colour multiplied by its alpha (premultiplied), so a picture saved as it is loses its glow and its thin rims. aow4_diff_tools' `tmlicons.py` and `hudimages.py` now divide it out (`tmlicons.straight`). The site's pictures were compared with the game's own: some 5200 (units, spells, traits, structures, the Pantheon's...) are the game's pixel for pixel. Put right:
- the text icons (`Icons/TML`, 384; at 20px hardly a difference) and 14 atlas cuts in `Icons/Text` and `Icons/Interface`;
- upstream's copies of the icon libraries' pictures, darkened the same way: the 31 artifacts (`Icons/RelicIcons`, now the game's `TSRArtifact_*`), 86 forms, cultures and subcultures (`FactionCreation`, `Text`, `TraitIcons`: their thin gold ring shows again), the menus' and header's 10 culture emblems, and the 11 magic materials (`Icons/WorldStructures`, now the game's `MagicMaterials_*`, all 256x208: nine of upstream's were stretched to 258).

Left as they are: the header's and menus' glyphs recoloured or put together by hand (no visible difference), the pictures with no original among the game's icons, and the tome pages' frames and scrolls (`Icons/Interface/Tome`), whose ornaments would be fainter on the parchment.

`showWorldStructure`, `showCosmicHappening` and the like are gone, and since 2026-12-29 so are upstream's `Data/GEN/WorldStructures.json` and `CosmicHappenings.json`, typed lists `worldmap.py` still found pictures through: a landmark's and an infestation's picture is now named by its card's key, as a wonder's (19 renamed in `Icons/StructurePics`: `volcano.png` is `infernal_volcano.png`). Removed as nothing read them (2026-11-24, with the maintainer's leave): upstream's `CombatEnchantments.json`, `SpawnTables.json` and `item_forge.json`, old copies of `ItemForgeTypes.json` and `ItemForgeUpgrades.json` in `Data/GEN` (the site reads the dump's in `Data/EN`), and the unlinked `HTML/HeroBuilderBeta.html` with its `Data/HeroBeta.js`. Removed on 2026-12-04 (the maintainer asked for a check), 267 files no page, script, stylesheet, data file or tool named, none of them the game dump's: the unlinked `HTML/ItemForge.html` with its `Data/Forge.js` and the pictures only it used (`Infusions.html` is the Item Forge), upstream's test pages `TestLength.html` and `TestingParse.html`, `Synergies.html` (a status effect's mentions; Search finds them), `GeneralUnits.html` and `OtherUnits.html` (the Ram and Ballista Warships, which the game no longer has, and the Ghost Ship, which Mythic Units lists), the Planetfall mock-ups `ItemCard.html` and `unitcard.html`, an old copy of the home page at `HTML/index.html`; pictures no data names any more (38 combat enchantments, the old Pantheon traits' 34, 48 status effects `icons.css` doesn't style, seven realm traits' icons the page leaves out, from an earlier `realmtraits.py` run, Faction Creation icons under their old names), the menu's replaced pictures (upstream's `TomesIcon.png`, `SpellsIcon.png`, `HeroIcon.png`, the Heroes menu's old Challenger, Eldritch Governor...), loose pictures at the top of `Icons/`, the eight Minion Pro weights and `REGULAR.ttf` no stylesheet loads, and four Photoshop files (`Icons/landmarks.psd`...). Kept though unused, until 2026-12-29: the originals the menu's trimmed copies were cut from, and `Icons/TML`'s tags the site styles itself. `Data/Builder.js` lost what nothing called the same day: 16 functions (`showUnitUnlock`, `showExtraTomeSkill`, `showEmpireUpgrade`, `IncreaseDamageValue`, `showStructuresWithArgument` and the two only it called...), `FindCombatEnchantment`, and its commented-out code (an old concept tooltip loop, `HandleExtraTooltips`, `console.log`s); `Data/Faction.js` its own `ClearAffinityExtraTags`, which `Builder.js`'s, loaded after it, always replaced. The other scripts followed: `Faction.js`, `Hero.js`, `Search.js` and `Data/src`'s `dataloader.js`, `lookuputils.js` and `tooltips.js` lost 31 functions and variables nothing reached (`SelectSymbol` with the sigils in `Icons/Symbols` only it showed, and the Faction Creator's list of their numbers; `ShowHeroSkillsOverview`, `GetCultureFromID`, `SetFullPreview`; the Hero Builder's `CreateSummary`, the hero classes' weapon lists; `Search.js`'s empty `restoreFiltersFromURL`; `lookuputils.js`'s `Unblur`, `addSpoiler`, `findByFuzzy`...), `Hero.js` its own `decimalToHex` and `hexToDecimal` (`Faction.js`'s, the same, load after it), and their commented-out code. On 2026-12-05 the 35 `console.log`s in the scripts and pages went too, and `showUnit`'s `console.warn`, which only a browser's console showed; `dataloader.js` keeps its `console.error`, the one trace of data that fails to load. Code taken from upstream may call one of them. `Data/GEN/Relics.json` is now written by `spells.py`, with the game's names and spells, keeping upstream's ids and pictures. An old `Spells.html?wonder=` link goes to the wonder's page. Removed on 2026-12-28 (the maintainer: "please delete all unused data we have since replaced for the Menus"), 309 files no page, script, stylesheet or loaded data file names: upstream's `Data/GEN/Pantheon_Tree.json` and its 243 pictures in `Icons/Pantheon/` (replaced by `PantheonTree.json` and `Icons/PantheonTree/`); upstream's spell type icons `Icons/Text/spelltype_*.png` (13, replaced by `Icons/Interface/TabIcons`) and `Icons/Text/settler_unit.png` (the game's white text icon since 2026-12-04); `Icons/UnitUnlockIcons/young_dragon.png` (unused since the pages were rebuilt on game data, 2026-11-01); 9 `Icons/CombatEnchantments` pictures (upstream's Berserk, Hastened Enemies, Sundered Armor, Sundered Resistance and Weakened army icons; Eldritch Gaze, Lure and Wake, unused since the tome unit pages' hand lists went, 2026-12-15; a `prop_name.png` a generator once wrote); and 41 pictures of things older dumps had and the current one doesn't (39 in `Icons/UnitIcons`, 2 of them unused since upstream's `CombatEnchantments.json` went; one each in `Icons/SpellIcons` and `Icons/TraitIcons`).

Removed on 2026-12-29 (the maintainer: "Can you also ensure that all unused data is cleaned up? Anything the website no longer uses can be removed."), 386 files, about 25 MB. Each picture folder was held against the exact names the scripts build its paths from, not only against the words the data has:
- `Data/GEN/all_spawnsets_strategic.json`, which every page downloaded and none read (`spawnsets.py` no longer writes it; `ancientwonders.py` still reads the pools from the game);
- 119 of `Icons/TML`, the tags `Style/icons.css` styles with the site's own pictures (`tmlicons.py` writes only the others, and those a page names by their path);
- 109 of `Icons/FactionCreation`: form and society traits, shown from `Icons/TraitIcons` by the dump's icon ids;
- 47 originals in `Icons/Interface/Header`, `TopBar.png` (7 MB) and 8 more in `Icons/Interface`; 51 in `Icons/Text`, mostly sub-cultures', whose icons are the game's now;
- 13 of `Icons/TomeIcons`, 6 of `Icons/UnitUnlockIcons`, 8 combat enchantments, 11 spells' and siege projects', and a few others under old names, nameless (`.png`) or kept twice; two previews of no unit;
- two card templates nothing asked for and the empty parts of the structure card's (`HTML/templates.html`); some 70 rules of `Style/style.css` and `Style/icons.css` nothing matched; the last unused variables and `HideAll`;
- fields no script read: an Ancient Wonder enchantment's `positive`, and `HeroItemSources.json`'s `unsourced` (`heroitems.py --verbose` lists those items).

Each removed file was in git, so an old one can be taken back. A generator writes a picture only where something shows it: all of those that write any were run again, and none brought one back. What a page doesn't show but stays: the reasons in the `left_out` lists (`why`), which say why a thing isn't on the site, `Data/EN/StatusEffects.json` (the dump's, read by `statuseffects.py`) and `Server/changes_order.json` (read by the changes page's writer).

On a phone a sidebar page has no column for its sidebar: it comes above the cards, and a card wider than the page (a unit's) scrolls by itself. A long page title wraps between its two icons.

The Spells, World Map, Heroes and Empire pages have the same icon either side of their title as their entry in the menu, at 40px. `Icons/Interface/TitleIcons` holds them, made from `Icons/Interface/DropdownIcons` so each takes up about the same space on the page, 27-28px by eye, whatever its shape, centred on its weight: by the box its art fills, not its painted area, which leaves spiky and narrow shapes small. The affinity Tomes and Tome Units pages' icons are 30px to match; a culture's medallion is 44px. The Empire Tree's dark-ringed disc is 32px of its 40.

### Silver Seas

The DLC as Evolved shows it, not upstream's pages (2026-11-03):

- `HTML/MercantileUnits.html` (Culture ▸ Mercantile: Barony and Cartel) and `HTML/SilverSeasUnits.html` (Tomes ▸ The
  Silver Seas) are the other culture and Tome Units pages' layout. Their menu icons, `DropdownIcons/mercantile.png` and
  `SilverSeas.png`, are made as above (93px art). The City Tree and the Culture tomes page pick Mercantile up from the
  data; `CityTrees.html` falls back to a culture's key when it has no icon yet.
- The dump tags the DLC `SILVERSEAS`; upstream's theorycrafting tag `THESILVERSEAS` and its four placeholder tomes in
  `Data/Faction.js` are gone. A Silver Seas unit or tome has upstream's blue corner in a sidebar (`.SILVERSEAStriangle`,
  `Style/style.css`).
- `IsDwellingPact` (`Data/Builder.js`): the Pirate Dwelling's Pirate Bond is a pact though its id doesn't end in `_pact`;
  the Dwelling and Culture tome pages both ask it.
- A tome skill with no spell of its own that stands for several (Pirate Bond's Conjure Pirate Captain: a Conjure …
  Captain per captain) shows them on one medallion (`family` in `SbTomeSkills`). `spells.py` gives those six spells
  Pirate Bond as their source: a skill outside a tome's grid that requires a property one of the tome's skills gives.
- Each of those six cards has the captain it conjures and the House Trade that unlocks it (2026-12-19, the maintainer:
  "add the captain and House Trade to the cards"): SpellBook.json's `captain` and `trade`, by `spells.py`'s
  `house_trade` from the Pirate Dwelling's upgrade set, whose Mandatory entries hold its captain's hero definitions
  and its trade options. Under Captain: the dwelling (its name, a link to its card on the Free Cities page:
  `FreeCities.html#fc-<set id>` opens the card's tab and scrolls to it), the captain's trait with the game's text
  (Lucky, Cunning, Intimidating, Vicious Killer, Hero of the Meek; the Gold-Cursed has none), and the hero classes
  it can be, the game's names (Archetype - Mage is Elementalist). Under House Trade: the bond it takes (Life Bond)
  and its cost (500 Gold). The tome skill it also takes, Conjure Pirate Captain, stays the source line. Drawn by
  `SbCaptain` (`Data/spellbook.js`), on the Tactical Spells page, the Pirate Bond page's medallion and in Search.
- Pictures upstream made by hand are upstream's (unit previews, unlock icons, relics, structures, culture emblems).
  `UnitUnlockIcons/wavemaster.png`, which upstream lacks, is cut from its preview in the others' purple ring.
  `BuilderLookup.json` and `BuilderLookupHero.json` began as upstream's. Upstream's hand-made
  `AscendedInfo.json` (an Ascension's tomes by name, and three Ascensions' spells) gave way to the game's on 2026-12-17
  (`TomeExtras.json`, see Tomes).
- A Faction Creator share link holds each choice's place in `BuilderLookup.json`, so a choice whose id isn't there
  makes no link (`decimalToHex(undefined)`). Two entries are renamed in place to the game's ids, keeping their places
  and old links: 0x557 `hoarfrost_manta_mount` to `hoarfrost_manta_mounts`, and 0x9 `bannerlords` (which old links
  use) to `_pantheon___bannerlords__goodact__`, the game's only Bannerlords (2026-11-11). New entries go at the end: `builderlookup.py` in aow4_diff_tools (`update_site.bat`, since 2026-12-04) adds there the ids of `Traits.json`, `FactionCreation.json`, `Tomes.json`, `HeroSkills.json` and `Destinies.json` it lacks, and `BuilderLookupHero.json` (the Hero Builder's, by `resid`) the hero skills', so a new choice can go in a link; it moves nothing. It ports upstream's Node scripts `Data/ParseFactionCreatorData.js` and `ParseHeroCreatorData.js`, which nothing ran (removed).

### Ancient Wonders

`HTML/AncientWonders.html` is Evolved's own page, replacing upstream's (same URL and menu link, `?type=Bronze|Silver|Gold`):

- A tab per tier, a card per wonder, and under it the wonder's adventures, one open at a time: the story, each option with its cost, reward, affinity check and enchantments (their text on hover), the defenders and the aftermath. The side lists the Combat Enchantments with their text: "Always active" (the event's own, and those every way into the battle adds, as Dark Whispers: the game writes it on each option) and "Depends on your choice" (the rest, a failed check's included).
- Everything but the pictures comes from `Data/GEN/AncientWonders.json`, which `ancientwonders.py` in aow4_diff_tools generates from the live game plus the mod.
- A card's tier icon (`<bronzewonder>`, `<silverwonder>`, `<goldwonder>`, upstream's `Icons/Text/bronze.png`, `silver.png`, `goldWonder.png`; the game has no text icon for them) is 25px as the DLC's badge and centred on the title (`.aw-title`, 2026-12-17; it was 20px and 3px low, as in text). Silver's had no dark rim, as bronze's and gold's have, and was hard to see on the tabs and the card's grey band (the maintainer's screenshot). All three now have the same rim, made from the temple's own outline (its colours, less the old rim's black: spread 2px, blurred 2.2px, 1.3 times as dark), the one silver got first, which the maintainer kept over bronze's and gold's thinner ones; and the temple stands in the middle of its 66px image, where gold's stood 2px low and bronze's and gold's 1px right, so the tabs' three match. Upstream's hand-kept lists are gone from this page, and with them the stale incomes and enchantments; Breached and Shrouded Arcanum are listed.
- Stories read as if your leader enters, the game's own variant. What only play decides is worded generally ("your Hero", "Hero Item") in the event colour, so no `{EventHero}` placeholders remain.
- The wonders are those with a tier, less those only a story realm places (`ancientwonders.story_only`, 2026-12-24; it was a list of names): the Golden Ziggurat's copy as the Archon Observatory, whose structure definition is in no pick list of the random map, so only Archon Prophecy's story event, in a story realm's pack, puts it down. A card's "Counts as" (Farm, Mine...) is the improvement kind whose sector property the wonder gives, named by the kind's own text in the game's "Counts as" line (`counts_as`; it was a list of property names).
- `Icons/CombatEnchantments/` gets the game's icons from the same tool, under the name `Data/Builder.js` looks for. Five showed without one until 2026-12-25 (the maintainer: "Yes, do both: fix the icon reader"), as the tool didn't read the library their icons are in, the status icons': Burning (Castle Ruins' Smoke and Ruins), Defenseless Defenders and Vulnerable Defenders (Sundered Defense's and Sundered Resistance's icons), Defensive Attackers (Bolstered Defense's) and Advanced Lightning Protection (Bolstered Resistance's ankh, the World Tree's Thundered Timber). Free Their Souls has no icon in the game and shows without one (the tool warns about it).

## Game data

Most of `Data/EN/*.json` comes from Evolved's own game dumps (the game's DUMPALL, with the mod loaded), with mod balance values and mod-only content.
Examples: Specialized Troops is −40% instead of −25%, and `EN/Spells.json` has spells upstream lacks, such as Astral Keeper Ritual, Bone Horror Ritual and Bone Dragon Ritual.
`Data/EN/all.json`, the game's texts, is Evolved's own too: `alltexts.py` in aow4_diff_tools writes it from the live game's EN.MO with the mod's `.po`, filled in with the values of the resources that show each text (mod values included: Tranquility Pool −5%, Infrastructure −33%).
It started from upstream's copy and keeps its entries and order; texts the game added are appended, and texts it no longer has are kept, as pages may still look them up.
A text several resources show with different values takes the values most of them have; a value those leave out takes the one another of them types in (2026-11-16): Consecrating Firestorm's spell types in its 3 turns, its tome skill nothing, and with the placeholder the spell's text no longer matched the dump's, which lost its link to the province property. 35 texts got numbers this way (the Tempestuous Vortex's +5 Mana and 3 turns, Lucky Ring's +5%).
A value the game only knows in play, or whose tag no resource holds, stays a placeholder, `<eventColor>{key}</eventColor>`. A value several versions of an effect share a tag for, with nothing to tell which the text means, shows the lowest of those the text's own resources link to, else of all, as the game does until one applies to a unit (Cult of Tyranny's 60% and 5 Temporary Hit Points; a Single Shot attack uses the higher 90% and 10). Of its own first (2026-11-24): Ice Focus' text has its two Chilled checks, 60 and 90, of the five sharing CHILLED_RESISTANCE (30 to 120), and reads 60% as the game's does; it read 30%, the lowest of all. 86 texts changed so, 48 of them now as the dump's. A value it had to guess so (of several, or found by links rather than as the text's own, or the most common of the different values the resources showing a text type in) takes the numbers of the game's own rendering of the same words in the dump, where it has them (the one, else the lowest): the shared status texts read the lowest chance an ability has (Diseased 60%, not 30% no ability has), a spell's Single Shot-increased effect its base one, as the game's text (Lightning Focus, Inquisitor's Mark: 60%). Of the 2697 texts the dump also renders, 135 differed from it, 43 now, the chance texts among them being other texts with the same words or of another shape. An enchantment's passive on a unit's card and the lines its modifiers add to an attack's tooltip were checked as well: the 52 passives with a % show the percentages of the spell's own text, the 50 lines of a modifier named for its chance ("Chilled - Extra Effect (60)") that chance, a repeating attack's for a repeating one, a Single Shot's for a Single Shot. Never take `all.json` from upstream: it has vanilla numbers, older texts and broken bullets.
`Data/EN/concept_tooltips.json`, the concept tooltips, is written by the same tool: every concept the game's tooltip libraries name (Title, icon, Hyperlink wording, Description), 228 more than upstream's copy had (On Fire, Province, Hero), and the properties, structures and the like texts link to, 424 of them with their icon (`image`, exported to `Icons/UnitIcons`). These include every one a resource types into a text's link (2026-11-16): a landmark names its combat enchantment that way (the Tempestuous Vortex's `{combatproperty}` is `{GLOBAL.PROPERTIES.VORTEX_STORM.Hyperlink}`), and the three Leviathan landmarks share one text, each with its own (Eldritch Gaze, Wake and Lure), which `Landmarks.json` shows but all.json keeps only one of. Before, such a link had no tooltip and was named after its tag's words ("Vortex storm", "Sunlight geyser property" for the Soothing Shrine). A pickup a text links to is named by the game's name for it ("Abandoned Egg Clusters", "Galleon Wreckages"), not its tag's words ("Water egg pickup guardeds").
A link to a tag several resources share is named as the game names it (2026-12-15): of the library's kind (a property for `GLOBAL.PROPERTIES`, a unit for `GLOBAL.UNITS`), the one with the lowest id (`Texts.in_group`). It took the first in the game's packs: `VERY_FAST_MOVEMENT` read Athletics, a form trait sharing it, in 43 texts (Profane Body Mastery, Sign of the Vanguard), where the game shows Very Fast Movement, and its tooltip said Athletics' "Grants 5 Combat Speed" for 6. 22 link names changed, every one the dump shows now as the dump's: Mind-Controlled for Final Ultimatum (Charm and Dominate texts), War Hound for Houndmaster, Lightning Evocation for Lightning Evoker, Farsight for Orb of Seeing, Wind Barrier, Animate Flora.
An item's name is its own, from its Screen Name Link (2026-12-28): "Berserker's Greataxe", "Umbral Sword", "Fearless" were made of the tag's words ("Berserker greataxe", "Lasher sword", "Fearless upgrade"), in the Pantheon Tree, wonders and hero skills. A tag with a hyphen or an apostrophe (`PactOfVassalageLvl-1Concept`, `ARCTICA'S_ICE_AGE`) is read whole: its links, values and icons (`<rs_vassalage-1>`, `<devotion-1>`) were left out or left as the text's code (Rapid Evolution's 15 Experience, Bhajif Arcanum's +2 Resistance).
A few words the game names without a link are linked by the site, in `SITE_LINKS` (`alltexts.py`), to the resource with that DataStoreTag, whose tooltip the same tool makes: Mercantile Barony's "Advanced Work Camp" opens the Improved Work Camp (`GLOBAL.STRUCTURE_UPGRADES.OUTPOST_EXTRACTION_CAMP`), which no text of the game links. The wording stays the game's.
Both follow the game's grammar more closely than the game's own texts do: a word the game counts agrees with the number before it ("for 1 Turn", "3 Turns").
The world map's unit pools, which events link to, are read by `spawnsets.py` too, until 2026-12-29 into `Data/GEN/all_spawnsets_strategic.json` (659 pools; upstream's had 416, some under garbled names). Since 2026-12-10 a pool's units include those an entry names by the unit's own tag (`Contains 'Logic.DLC11.Seamare'`), as the game adds DLC units to base game pools and that day switched 11 entries to (the Vaultsphere rewards' dragons, the Mating Spawner's Griffons): 76 entries, each the unit it is named for, listed after the units the pool names, so an Ancient Wonder's event text keeps calling its enemy what it did (Secret Temple: the Sun Priest). Other filters written in an entry (roles, groups, Modularity tags) are still left out. Since 2026-12-29 there is no such file, as no page ever read it; `spawnsets.py`'s `build_pools` gives the pools to `ancientwonders.py`, for the Ancient Wonders page's defenders.
A summon spell's Spawn chances (`SpellSpawnChances`, `Data/Builder.js`) are the game's: SpellBook.json's `spawns`
(`spawn_categories` in `spells.py`), the unit categories its summon effects name, for a spell that summons a unit at random.
Upstream's hand-made list of six spells and their name prefixes is gone (2026-11-09). Not every category of a spell's name
in `all_spawnsets.json` is its own: the game keeps some no effect uses. With the mod, Raise Undead Army summons from T3
alone (its Low and Mid were shown, the game's own spell), Awaken the Forest from Mid alone; Summon Elemental's Signature
category is no part of the spell either. Explosive Manifestation, Fight for Power and Summon Flame Incarnate have theirs
now (nine spells). None for a spell whose player picks from all its units (a recruit offering as many as it has: Call
Young Dragon, Summon Sprite) or that gives the one unit of a tier (Crystallize Essence). Several lists are headed by the
land or tier their names give after the start most share (Underground Ice, II; Call Greater Animal's
`SUMMON_GREATER_GREATER_ANIMAL_CAT` is Default), Default first, tiers in order; a spell's only list has no heading, its
units' tiers being on the card. Resources sharing a category's name are still added up: the game adds them, as a DLC's
"Evolution Extension" does to Call Wild Animal's default and water animals.
A summon's chance is a unit's share of its list (repeats make it likelier). A recruit (Call Wild Animal, Call Greater
Animal, Fight for Power) offers a few of its list to choose from, so its chances are of being offered (`ConvertSpawnTable`,
`OfferedChances` in `Data/src/lookuputils.js`; 2026-11-09, were the shares): SpellBook.json's `offers` give how many (Num
Recruit Options, 3 by default; Call Wild Animal's default land 4) and the pick weights of its Recruitment Settings
(`pick_weights` in `spells.py`: Call Wild Animal's Tier II animals 75, those that Evolve 40, the others 100). A list no
longer than the offer is offered whole, 100% each (Call Greater Animal's lands but the default, 75% there). How the game
draws them is not in the data: the site takes them one by one, a unit not twice, each by share × weight. That a unit is
not offered twice was tried in the game (2026-11-09): Call Greater Animal on water offers its Kraken and Storm Rune Crab
once each, two cards for its three options, and no cast of it or Call Wild Animal showed a unit twice.
Totem of the Wild's card has its Spawn chances (2026-12-14): the spell summons the totem, and the totem summons a random
Tier I or II animal (its auto spell, a `TUnitAutoSpellProperty`), so `spawn_categories` takes a summoned unit's own random
summons as the spell's. Its pool, `TOTEM_OF_THE_WILD_CAT`, is its own four animals and its Sub Categories', every land's
Summon Wild Animal list: `spawnsets.py` adds a category's Sub Categories to its sets (`category_sets`), which only it,
Conjure Animal's and Reincarnate's categories have, so their lists in `all_spawnsets.json` grew.
A tooltip's background is scaled to the box (`background-size: cover`, as the cards'): tiled at its 650px, a taller one
(Call Greater Animal's spawn chances) began the picture's lighter top again near its foot.
`Data/GEN/LinkedAbilities.json` (`abilities.py`): the abilities texts link to that the dump leaves out (see above);
`AbilityExtras.json` (the same): action costs, medal ranks, unit classes and types, deprecated passives (Abilities pages).
`Data/GEN/RealmTraits.json` and `Icons/RealmTraits/` (`realmtraits.py`) feed `HTML/RealmTraits.html`, in the World Map menu, a tab per category (`?type=Geography`): upstream's page was never linked and picked texts by id.
Every file in `Data/GEN` is written by aow4_diff_tools (below); none is typed or upstream's any more.

### What is still typed by hand

On 2026-12-29 every script, page and generator was searched for things typed by hand (the maintainer: "I want to confirm that ALL menus are fully sourced from the
game files unless the information is literally unobtainable or we need to manually exclude something that is incorrect"). All 27 generators were run again and gave the
committed files, and the mod as released was compared with the one the dump was made with: the same. Found and replaced that day:
- the DLCs' names (`DlcName`, `DlcText` in `Data/src/dataloader.js`, from all.json's `DLC@` entries); two were wrong: The Silver Seas, Rise from Ruin;
- the form trait budget (above), and which rulers have types (`GetAllSubTypes`, was three names in `Data/Faction.js`);
- the tooltips of a unit card's Status Resistance and Combat Speed, now the game's concepts, and a governor's opening line, now read from the game's texts;
- a Town Hall's "Unlocks T3 Culture Units", typed for II and III by the building's id: the unit tiers the game lets a city recruit from that Town Hall on
  (`StructurePredictions.json`'s `town_halls`; a unit's tier has a Required City Tier, "Recruitable in cities with Town Hall III" in the game). Town Hall IV has
  its line now: Tier IV and V. It is every unit of the tier, not the culture's alone;
- `invalidUnitCheckList` (`Data/Search.js`), the Fracture and the Townsman, now `UNUSED_UNITS` in `citytree.py` with the reason. Neither is a unit to a player: the Townsman is a story event's
  face, the Fracture the rift itself on the Crackling Mesa, a marker standing on the region's map that sets off its events as an army comes near. They stay hidden (the maintainer: "I've never seen this unit");
- upstream's `WorldStructures.json` and `CosmicHappenings.json`, and `showSpellsWithArgument`, `findSpellsWithArgument` (every culture's name typed),
  `removeDuplicatesFromArray`, `ShowAllDivsWithFilters` and `escapeRegex`, which nothing called.

What stays typed, and why:
- **Left out by hand**: `UNUSED_UNITS`, `UNOBTAINABLE` (`citytree.py`), `NOT_SPELLS` (`spells.py`) and the happenings of handcrafted regions
  (`REGION_TYPE`, `worldmap.py`): things the game's data has that no player gets, or that the maintainer left out. `SITE_LINKS` (`alltexts.py`) adds links the game's texts lack.
- **Not in the game's data**: how much a point of Defense, Resistance or Status Resistance takes off (10%, compounding: the engine's code), the values a text only gets in
  play (`WORDS`, `PLAY` and the like in the generators), the captions of a ruler's types ("Dragon Type"), pictures of happenings whose scene is built in play
  (`STAND_IN_PICTURES`, chosen with the maintainer), and two links between an event and its happening (`EVENT_HAPPENINGS`, `INTRO_EVENTS`).
- **Pictures upstream made**: units' previews, landmarks (kept at the maintainer's word), culture emblems.
- **The site's own**: menus, page titles, tab names and icons, the order of cards where the game has none (the tome unit pages), explanations of where an item
  comes from (`HB_ITEM_SOURCES`), "Form Unit" and "Exotic mount" (which units: the game's), the tables that keep old links and share codes working.

DUMPALL also writes the icon folders `AmbitionIcons`, `EmpireProgressionIcons`, `GovernanceIcons`, `SiegeProjectIcons`, `SpellIcons`, `TomeIcons`, `TraitIcons`, `UnitIcons` and `UpgradeIcons`.
The other folders under `Icons/` are made by hand. An icon they lack can be taken from the game's content libraries with `clbicons.py` in aow4_diff_tools (`find` a name, then `export … --crop`, which gives the hand-made icons' size); combat enchantments are named after the enchantment (`umbral_ramblings.png`).

When syncing, any data conflict is resolved in favour of the local dump. Non-conflicting upstream data changes are accepted; the next game dump corrects them if the mod overrides them.

The site shows the mod as released (the maintainer, 2026-12-27: "let's ensure the website always reads the Workshop copy"): upload the mod first, then make the
dump, and let Steam download the release. Every step below reads the copy in Steam's Workshop folder (`live_mod` in `aow4diff.py`), never the Mods folder's, whose
edits may not be out yet.

After copying a new dump into `Data/EN`, double-click `update_site.bat` in aow4_diff_tools. It runs `abilities.py` (`Data/GEN/LinkedAbilities.json`, `AbilityExtras.json`), `alltexts.py` (`Data/EN/all.json`, `concept_tooltips.json`), `spawnsets.py` (`Data/GEN/all_spawnsets.json`), `tmlicons.py` (`Icons/TML`, `Style/tmlicons.css`), `realmtraits.py`, `citytree.py` (`Data/GEN/CityTreeLinks.json`, `StructurePredictions.json`), `magicmaterials.py` (`Data/GEN/MagicMaterials.json`), `ancientwonders.py`, `worldmap.py`, `spells.py`, `tomeunits.py` (`Data/GEN/TomeUnits.json`), `affinityattacks.py` (`Data/GEN/AffinityAttacks.json`), `unitextras.py` (`Data/GEN/UnitExtras.json`), `enchantments.py` (`Data/GEN/UnitEnchantments.json`), `heroskills.py` (`Data/GEN/HeroSkillSources.json`), `heroitems.py` (`Data/GEN/HeroItemSources.json`), `statuseffects.py` (`Data/GEN/StatusEffects.json`), `inplay.py` (`Data/GEN/AbilitiesInPlay.json`) and `builderlookup.py` (`Data/GEN/BuilderLookup.json`, `BuilderLookupHero.json`), in that order: `alltexts.py` leaves the abilities `abilities.py` writes out of the concept tooltips.
Then `python checktooltips.py` there lists tooltip links that open the text they are in (see `LinksElsewhere` above).
A new culture's emblem or a DLC's relic and landmark pictures have to be on the site before `citytree.py`, `spells.py`
and `worldmap.py` run, as they look for them: run those three again after adding them.
The dump gets the Architect units' attacks wrong: it writes each affinity version with the ability's default attack
(the Surveyor's Magic Bolts as 10 Lightning), not the affinity's plugin the game uses (Spirit Bolts, 6 Spirit). So it
does the names and texts of the Architect's Conjure Nature Tesseract (Conjure Order Tesseract for all six) and the
Cultivator's Cultivate Nature Affinity (Cultivate Affinity, giving Affinity Incarnate, not Nature Incarnate; 2026-12-29).
`affinityattacks.py` writes the game's attacks, names and texts to `Data/GEN/AffinityAttacks.json`, by ability slug, and
`AddExtraData` (`Data/src/dataloader.js`) puts them on the abilities.
`after_update.bat` (the mod reports) can't do this: it runs before the patched game has made the new dump.

## Taking changes from upstream

For a single fix or feature:

1. Fetch upstream: `git fetch https://github.com/MinionsArt/aow4db.git main:refs/remotes/upstream/main`
2. Look at the change (`git log upstream/main -- <path>`, `git show <commit>`) and apply only the files or hunks wanted,
   by hand or with `git diff <commit>^ <commit> -- <path> | git apply -3`. Upstream commits are not renamed,
   so apply the [renames](#renames) to what comes in.
3. Check it doesn't undo anything listed above, and that no `aow4db` references remain.

A full sync is rarely worth it now, since Evolved's own pages and changes keep growing. The procedure is kept below
for reference.

### Full sync (as done on 2026-10-22)

1. Fetch upstream as above.
2. In a temporary worktree, check out the last synced upstream commit, apply the [renames](#renames), and commit (the base).
3. Replace the worktree's contents with `upstream/main`, apply the renames again, and commit on top of the base.
4. On `main`, `git cherry-pick --no-commit <that commit>`. Git merges it three-way against the renamed base, so the customizations above survive.
5. Resolve each conflict hunk, not whole files: `git checkout --ours <file>` throws away upstream's other changes in that file too.
   For data, take the local side of the conflicting hunks; for code, merge by hand.
   Then check that no `aow4db` references remain, commit to `main`, and update the "Last full sync" commit above.
   Upstream changes to the deleted language folders arrive as "deleted by us" conflicts: keep them deleted (`git rm -r -q Data/DE Data/ES Data/FR Data/JA Data/KO Data/PL Data/RU Data/ZH`).
   A brand-new upstream language folder would arrive without a conflict, so check `Data/` for one.
   `HTML/CityTrees.html`, `HTML/MagicMaterials.html`, `HTML/AncientWonders.html`, `HTML/Spawners.html`, `HTML/Landmarks.html`, `HTML/CosmicHappenings.html` and `HTML/ProvinceImprovements.html`, `HTML/StrategicSpells.html`, `HTML/CombatSpells.html`, `HTML/TransformationSpells.html`, `HTML/EnchantmentSpells.html` and `HTML/SiegeProjects.html`, `HTML/GeneralCultureTomes.html`, `HTML/HeroEquipment.html`, `HTML/Infusions.html`, `HTML/HeroSkills.html`, `HTML/HeroAmbitions.html`, `HTML/HeroGovernance.html`, `HTML/HeroSkillsList.html`, `HTML/Abilities.html`, `HTML/Passives.html` and `HTML/StatusEffects.html` are the files to keep whole: discard upstream's changes to them (`git checkout --ours` on each).
   Keep `HTML/CityTest.html`, `HTML/CityTreesNew.html` and `Data/GEN/CityTree.json` deleted, and don't let `CityTree.json` back into `dataloader.js`.

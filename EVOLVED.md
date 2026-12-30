# The Evolved website

The database of the AoW 4 Evolved mod: https://aow4mp.github.io/evolved/ (GitHub Pages serves `main`). It began as a fork of
[MinionsArt/aow4db](https://github.com/MinionsArt/aow4db) ("upstream") and is now its own site: every file is Evolved's to
change, and upstream is only a source to pick from (see [Taking changes from upstream](#taking-changes-from-upstream)).

This file holds what a change needs to know and the code doesn't say. Comments in the code say why a rule is as it is. Until
2026-12-29 this file also told how each part came to be, with the maintainer's words: `git show 2b2702f0:EVOLVED.md`.

## Rules

- **Data comes from the game with the mod**: the dump in `Data/EN`, and `Data/GEN`, written by the aow4_diff_tools scripts
  (`update_site.bat` there; its `CLAUDE.md` and `README.md` say what writes what). Don't type game data into a page; fix the
  script. [What is still typed by hand](#what-is-still-typed-by-hand) lists the exceptions. Ask the maintainer before
  removing a list of theirs.
- The site shows the **released** mod, never local edits.
- List only what a player can meet in play, in the game's categories and order.
- Accurate, but easy to read first: don't copy the game's layout where it reads worse on a page.
- Game bugs and typos stay as the game has them; tell the maintainer, who reports them to Paradox.
- An ability or status sharing its name with another must name its source.
- Plain JavaScript, no build step, no libraries, no analytics. LF line endings.
- Test on a local server that serves the repository's parent folder, as every path starts with `/evolved/`.

## How a page works

`Data/Init.js` (the only script a page names) fetches `HTML/header.html`, runs the site's scripts in order (`SITE_SCRIPTS`), and the
page's own `HandlePage()` once the data is in. A page that needs more files loads them itself.

- `Data/src/dataloader.js`: `StartData` asks for the data as soon as it runs. `GetAllData` puts each file of `Data/EN` and
  `Data/GEN` in a global (`jsonUnits`...; the `...Localized` names are the same objects). `AddExtraData` completes them: adds
  `LinkedAbilities.json`'s abilities and the two structures the dump lacks (`starting`), puts back the links the dump's texts
  lose (`RestoreDumpLinks`), fills in icons. `CheckData` waits for all that, then calls `HandlePage`.
- `Data/Builder.js`: cards, tooltips, text icons and links, the sidebar. `Data/src/lookuputils.js`: lookups, folds, a page's
  address (`?type=`). `Data/src/tooltips.js`: opening and placing tooltips. `Data/src/settings.js`: the header's settings.
- `HTML/templates.html`: the unit, structure, spell, ability and tome cards' markup.
- Menus' own scripts and styles: `Data/worldmap.js`, `spellbook.js`, `heroes.js`, `empire.js`, `abilities.js`, `builds.js`,
  `Hero.js`, `Faction.js`, `Search.js`, `magicmaterials.js`, `ancientwonders.js`, each with its sheet in `Style/`.

### Loading

- A Units or Tomes page draws a card when it is opened (`DrawCard`; `SetButtonsAndDivs` gives each div its `drawCard`). ☰'s
  list and Search's units are drawn a few at a time (`DrawCards`). Code that looks for a card must open it first.
- A link's tooltip is made when it is first opened (`LazyTooltip`). `HandleExtraTooltips(root)` wires the links under an
  element: call it on what a page draws later (`Init.js` runs it once the page is drawn, and again after two seconds).
- Call `LazyImages(root)` in the same run of code that sets the pictures' src, or they load at once.
- A failed data file is asked for twice more (`fetchAgain`), then the page says so.
- GitHub Pages caches for 10 minutes: right after a push a browser can still show the old files.
- Large by nature: a page's own cards on Active Abilities, Passives, Hero Equipment and Skill List (every tab's, as their
  search works across tabs), `all.json` (1.7 MB as sent), tome icons (512px), the Builds List's store (1.5-2.4s).

### Header and layout

- `HTML/header.html`: the top strip (dataset's name, "Updated:" date, Changes, Settings, Donate), the banner with the current
  DLC's logo, the menu. **With a new DLC** change the dataset's name, its `data-dataset` (the Builds List records it with
  each build) and the logo. The date is set by `sitedate.py`.
- The strip stays at the window's top: what sticks below it uses `--sticky-top`. Layers: menu 1000, strip 1002, pick-lists
  1003, tooltips 1004 and up (`--tooltip-z`).
- Menu icons are round medallions in the HUD's frame (`Icons/Interface/Header/`, 44px). Dropdown icons are copies trimmed and
  centred in 128px (`Icons/Interface/DropdownIcons/`): the art 93px, solid discs 85, ringed ones 104. A new menu entry needs such a
  copy, and one for its page's title (`Icons/Interface/TitleIcons/`, shown at 40px, by eye as large as the others). The home page
  builds its cards from the header's menu.
- Icons are cut from the game's art with `hudimages.py export`; its boxes catch neighbours' edges, so clear those.
- On desktop the page body is at most 1600px wide (1620 with a sidebar) and centred; the sidebar is `--sidebar-width`, 250px (285
  was too wide). A page with one has `class="w3-container sidebarPage"`, a grid: title (`.textblocktitle`), controls (`.pageHead`),
  cards (`#dataHolder`), sidebar (`#buttonHolder`). In a window of 1165px and under the sidebar is above the cards, as a unit's card
  (876px) doesn't fit beside it. A phone is 800px and under: the ☰ menu, no sticky strip.
- Sizes were tuned with the maintainer: don't scale text or icons site-wide.

### Texts, links and icons

All game text goes through `AddTagIconsForStatusEffects` (Builder.js): tags to icons, bullet lists rebuilt, names linked,
numbers marked. For the World Map, Spells, Heroes, Empire, Abilities and Builds pages the ways in are in `Data/worldmap.js`:

- `WmGameText`: only the links the game's text has. For game text with its links.
- `WmMarkup`: also links ability and status names standing in plain words. For the site's own words and lists.
- `WmCardText`: `WmGameText` where the text is the game's word for word (`knownGameTexts`), else `WmMarkup`, as the dump drops
  links none could put back otherwise. For a card's text from the dump (`HbCard`'s `gameText`).
- `WmNameLink`: a name the site lists.

Rules, each in Builder.js unless said:

- A link opens what the game's link names: a concept (`data-global`), an ability by its slug (`data-slug`) where a passive
  shares its name, a structure's card (`StructureTooltip`), else by name. A link to an ability opens its full tooltip.
- A link never opens the text it stands in or one saying the same (`LinksElsewhere`). `checktooltips.py` tests every text.
- Names marked `linkedOnly`, and one-word active abilities that are everyday verbs (Heal, Convert), are linked only where the
  game's text links them.
- A status effect has its icon by its name (`StatusIconRules`, from `StatusEffects.json`), but not when its picture is a bare
  emblem (`emblem`), nor on a game link that names something else of that name (`StatusLinkNamesOther`). `icons.css` keeps
  two by hand: Steadfast, Hyper-Awareness. Abilities and passives have no icon in text.
- An icon stays on the line of the word before it (`GlueTextIcons`); a link's icon has its gap from `LinkIconGaps`; a number
  against an icon gets a space. Affinity icons are at most 22px wide.
- An ability's icon tag is its name in lower case, spaces as underscores (`buildAbilityTagCache`).
- `SITE_LINKS` in `alltexts.py` holds the maintainer's corrections of the game's own links.
- Tooltips: with Selectable Tooltips on, a link in a tooltip opens another on top. A tooltip overlaps its opener by 2px, so
  the mouse can reach it, and is moved back when it grows off the screen (`tooltipGrowth`).
- Highlight Numbers only switches a class on the page (`highlight-numbers`): numbers are always wrapped.

### Structures

- One text function for every card (`StructureText`, `StructureDescription`): description, the prediction's lines it doesn't say
  itself (none where Show Prediction is off), help text, requirements, Boost requirements; and whose it is (`StructureOwner`).
- Town Hall I and the Throne come from `citytree.py` (`starting`). The Throne stands in the City Tree's Fortifications and is
  never drawn as a prerequisite: other buildings say "Can only be built in the Throne City" themselves.
- `StructurePredictions.json`'s `unobtainable` keeps structures no player can get out of Search.

### Ability and status tooltips

Agreed with the maintainer against the game's screenshots, so don't change them in passing (`GetAbilityToolTip`, `BulletStruts`, `AbilityTag`;
`.ability-*`, `.game-tip` in `style.css`):

- An ability's tooltip is 440px wide. A status's, concept's or passive's (`.game-tip`) is as wide as its words, up to 454px.
- Description and effect names 16px, effects and notes 15px, effects green.
- Tags are boxes in their kind's colour that open their concept (25px tall, in the game's order). Cooldown at the right of
  their row, on their baseline.
- Distances from one line's capitals to the next: parts about 36px, notes or tags under an effect 40, effects 30, bullets 27,
  also in statuses, concepts, passives and the Hero Builder's skills. A bullet's first line is as tall with a status icon as
  without (`.bullet-strut`). Notes stand 9px in and 21px apart.

## World Map menu

The pages share `Data/worldmap.js` and `Style/worldmap.css`: tabs (`WmTabs`, `?type=<tab>`; two rows with `WmTabRows`), large cards,
and a search bar over all tabs (`WmSearchBar`, `WmTabsSearch`; it hides with a class). Links to a card are `#<prefix>-<name>`.

- A card title's icon and a DLC's badge are 25px. Card text is 15px in lines 22px apart, bullets 5px more, icons centred in
  their line (`.sb-text`, `.wm-part`). A unit list of more than 4 folds (`UNIT_LIST_FOLD`), defenders and rally units don't.
- No page has an introduction over its tabs.
- **City Tree** (`HTML/CityTrees.html`): links from `CityTreeLinks.json`, names and texts from the dump. One culture and sub-culture
  at a time, toggles for the Elder Vampire's castle and tome buildings. Rows are the game's upgrade chains in its order; their
  words and colours are the site's, by the resource's icon tag. Special Province Improvements and Monuments aren't in it.
- **Ancient Wonders** and **Magic Materials**: own scripts, same look. Material sets are in the files' order; `SET_COLOUR` is the site's.
- **Infestations** (`Spawners.html`): the den the random map places; copies a quest or happening places are extra groups under its
  name. Pictures are rendered by `modelpic.py`.
- **Landmarks**: a tab per DLC. The pictures are upstream's map screenshots, kept on purpose: a render lacks the land, water and
  light. Story realms' landmarks are left out.
- **Happenings** (`CosmicHappenings.html`, all kinds; `OceanicHappenings.html` only forwards old links): the tab is the game's tags
  (`worldmap.happening_tab`). An intrigue shows its opening event only. Pictures the game doesn't give were picked with the
  maintainer (`CHOSEN_PICTURES`, `STAND_IN_PICTURES` in `worldmap.py`).
- **Province Improvements**: a tab per kind (`StructurePredictions.json`'s `improvements`); Magic Victory's Seeds, Roots and Hearts are
  old mechanics, left out. A Monument's card has its own text, not its six versions' (`{ alone: true }`).
- **Free Cities**: Thematic, Culture and Dwellings tabs; `?unit=<id>` shows the sets a rally can draft that unit from. A
  dwelling's card has its House Trades by bond. Not told: how the Umbral Dwelling's trades can be paid otherwise (the data
  doesn't say).
- **Realm Traits**: by the game's categories and icons (`WM_REALM_COLORS` is the site's); a story realm's are left out.

## Tabs, cards and links to a card

Every page of cards uses `WmBoard` (`Data/worldmap.js`): tabs, a search (a card stays while its text holds every word typed), rows of
buttons and sorts that work across the tabs, whose counts follow. `SbBoard` (spells) adds the affinities.

- `WmTab` makes a tab: icon, words and count, the count in the Number font at 13px on the words' baseline. Its icons are in
  `Icons/Interface/TabIcons`, all in one bronze (`army.png`'s rows of colour), the art 44px in 48; colour a new one the same. A menu
  picture used in a tab is a `wm-tab-pic`.
- **Links to a card**: `AnchorId` (`lookuputils.js`) makes a card's id of its kind and name, for the card and the link alike: `hp-`
  happening, `lm-` landmark, `if-` infestation, `aw-` Ancient Wonder, `ft-` Faction and Destiny Traits, `hs-` hero skill, `in-` infusion,
  `hi-` hero item (name and tier), `ha-` ambition, `ar-` artifact, `fc-` free city, `rt-` realm trait. `ShowAnchor` opens its tab and any
  fold, scrolls to it and outlines it. A link should land on the card, not only on its tab.
- `SB_SOURCE_PAGE` (`spellbook.js`) says which page each kind of source links to. A building's opens the City Tree at it
  (`#building=<id>`), with the culture and toggles it needs.
- An old address with a tab the page no longer has opens the first tab.

## Spells menu

`StrategicSpells`, `CombatSpells` (Tactical), `TransformationSpells`, `EnchantmentSpells`, `SiegeProjects`: `SpellBook.json` (`spells.py`), drawn by
`Data/spellbook.js`. Search and tooltips use the same cards.

- A source is where the spell's unlock property is given, with the game's own name for the giver. A spell that needs several
  properties has as sources what gives the most of them; what else it needs is its Requires part (`SbRequires`).
- `left_out` in the file says which spells aren't shown and why: nothing gives them, only a switched-off building or a story
  realm does, or the maintainer said so (`NOT_SPELLS` in `spells.py`).
- Upkeep comes from the spell's cost data. A unit enchantment's Upkeep per Unit is on the upgrades it gives (`unit_upkeep`).
- **Icons**: the dump's, except for a spell that summons one unit and has no art of its own: the game draws the unit there, and the
  site shows a capture (`Icons/SummonIcons/<id>.png`). `spells.py` warns when a new one lacks its capture. Art made for the spell
  stays, though the game draws the unit (the maintainer's choice).
- Unit class buttons are in the game's army order (`unit_classes`). In text every unit type and class has the game's white icon,
  cropped (`Icons/Text/*_unit.png`...); buttons have the menu's bronze ones. The white Umbral Demon and Magic Origin icons were made
  here, as the game has none.
- Some City, World and Terraforming spells have upkeep without "Sustained" in their kind, and some the reverse: that is the game's.

## Heroes menu

`HeroEquipment`, `Infusions` (Item Forge), `HeroSkills` (Ascension Skills), `HeroAmbitions`, `HeroGovernance`, `HeroSkillsList` (Skill List):
`Data/heroes.js`, on `SbCard` and `WmBoard`. Data: the dump, `HeroItemSources.json` (`heroitems.py`), `HeroSkillSources.json`
(`heroskills.py`). Copies with the same contents are one card.

- **Equipment**: items with a tier. Sources are the game's. No source: NPC gear, class defaults, and mounts no shop sells. Which
  heroes can wear an item is said only where it isn't the usual list.
- **Item Forge**: an infusion fits an item type when both filters agree, its own and the type's (`HbForgeFits`). The kinds of item
  are the game's forge categories, split where the forge offers their types different infusions (`HbForgeTypes`). An upgrade
  the forge doesn't offer by itself is a Pantheon infusion, or locked on a Pantheon hero origin's blueprint, which its card
  then names. `?material=<name>` picks a material.
- **Skill List**: tabs and trees are the game's (`classes`, `rulers`, `trees`, `signature`, `affinity`); skills no one can get are left out
  (the file names them). A card names its source, what it requires and can't go with.
- **Ambitions** the game offers to neither rulers nor heroes are left out. **Governance**: the Giant King's four are one per clan.
- `LOST_VALUE` in `heroskills.py` puts back numbers the dump's texts lost.

## Empire menu

`Data/empire.js`, on the Heroes pages' cards.

- **Empire Tree** (`EmpireTree.html`): see [its own part](#empire-tree).
- **Pantheon Tree** (`PantheonTree.json`, `pantheon.py`): the game's two pages, each unlock where the game has it, in the game's art
  (`EmPantheonBackdrop` draws the backdrop on a canvas, a still of the game's moving one, mixed in linear light as the game does).
  Nodes are 50px: the maintainer found the game's own scale too large. A search or kind button dims what it doesn't find as the
  game's locked nodes. The DLC trees stand on Page 1, as in the game.
- **Destiny Traits** (`destinytraits.py`): each mark with the event that gives it and the conditions its scripts check.
- **Faction Traits**: `FactionCreation.json` and `TraitExtras.json` (`factions.py`), `Prophecies.json` (`prophecies.py`), the dump's traits.
  - `FactionCreation.json`'s ids are in share links, pictures and anchors: they must not change (`factions.py` finds an entry again
    by its `resid`).
  - What can't go together is read both ways the game says it (`TraitExtras.json`); the Faction Creator uses the same.
  - The Visions themselves have no card, only their readings. A value known only in play stays a word (`{EventRace}`).
  - The rulers' and cultures' cards stay, though the site has more about them elsewhere.
- **Artifacts** (`Relics.json`, `artifacts.py`): a tab per DLC, whose ids units' origins link to (`ArtifactTab`).

### Empire Tree

From `EmpireTree.json` (`empiretree.py`) and the dump's texts and costs. The paths are in the game's order, each run downwards, with
every skill on the side of its path the game has it on; a lock joins two that exclude each other. The whole tree is enlarged
with `zoom` where the window has room. No star shape as in the game: it was considered and is too small to read on a page.

- The tooltip (`EmpireSkillTooltip`) follows the game's, its gaps measured on the maintainer's screenshots. Where the game
  counts turns by the player's affinity, it shows "Requires:" and the affinity.
- An icon straight after or before a word or number stands a space from it (`EtIconGaps`).

## Abilities menu

`Abilities` (Active), `Passives`, `StatusEffects`: `Data/abilities.js`. Data: the dump, `LinkedAbilities.json` (abilities the dump lacks),
`AbilityExtras.json` (`abilities.py`), `StatusEffects.json` (`statuseffects.py`), `AbilitiesInPlay.json` (`inplay.py`).

- Only what a player meets: `inplay.py` follows an ability's or status's id up to something in play, and its `left_out` says why
  each other one is out. When something old shows up, find out what `inplay.py` took for a use.
- The dump has an ability once per unit or item. Copies that differ only in what their owner adds are one card, with the
  range of their damage.
- **Cards that share a name must name different sources** (`AbUsers`, `given_by`, `AbSubcultures`, `kept_to`).
- Status effects: positive or negative as the game's flag says, even where it looks wrong. Two are both. Cards don't list what
  inflicts a status, but for those that share a name.
- The dump leaves out what a halo gives the units beside it (Hideous Stench: `StatusEffects.json`'s `halos`) and the passives only a
  culture's heroes have (Master Summoner: `AbilityExtras.json`'s `culture_passives`). They are on these pages and in Search, but no
  abilities of the site's: a link by their name opens what it did.
- A unit's type and class aren't on Passives; the Units menu has them.

## Builds/Planners menu

`FactionList` (Builds List), `FactionCreator`, `HeroBuilder`; `Data/builds.js`, `Data/Faction.js`, `Data/Hero.js`, `Style/builds.css`.

### Builds List

Its store is `Server/builds.gs`, a Google Apps Script web app over a sheet in the maintainer's Google account; `BD_API` in
`Data/builds.js` is its address.

- Setting it up: a new Google Sheet, Extensions > Apps Script, paste `Server/builds.gs`, Deploy > New deployment > Web app (execute as Me,
  access Anyone), its address in `BD_API`. **After changing the script**: Deploy > Manage deployments > edit > New version, which
  keeps the address.
- A row per build, columns found by their headings. To take a build off the list, delete its row or type anything in
  Hidden. Owner is a hash of the publisher's edit key; the key itself is never stored.
- **With a new DLC** change the header's `data-dataset`, nothing else: older builds move to Older Versions by themselves.
- Notes are other people's text: `BdNotes` escapes everything but `# `, `**bold**` and `[icon]`. Never draw them as HTML.
- The tags are in `BD_TAGS` and in the script; change both.

### Faction Creator

- `?u=` is the build's code. Old links must keep working: ids don't change, and `OLD_LOADOUT_CLASSES` (`Faction.js`) reads the ones that
  held a weapon where the class now is. `BdDecode` (`builds.js`) reads codes for the list: change both together.
- What goes with what, tome tiers and tome requirements are the game's (`TraitExtras.json`, `TomeExtras.json`). What can't be chosen
  is red in the pick-lists; tomes that can't be had aren't offered.
- `SetRandomStart` picks each choice from those that still fit; never loop until a random one does (it froze the page once).
- The sheet's layout is in `builds.css` (`.fc-page`), on whole pixels so that numbers sit in the middle of their rings. The
  overview's cards are the site's own (`OverviewEntry`, `OverviewUnitCard`).

### Hero Builder

- Rulers, trees, free skills and points come from `HeroSkillSources.json`'s `builder` (`BuilderRuler` in `Hero.js`).
- Skill points, as the maintainer confirmed them in game: 19 (one a level from 2 to 20); a signature skill costs none and gives
  one, so 23 with all four. A Giant King, Eldritch Sovereign and Elder Vampire have one more from level 1, as their
  starting skill can be refunded; the others' is free and fixed.
- "Hero" is a hero who isn't the ruler: the Champion's tree without the ruler's own skills.
- A Dragon Lord's breaths take their dragon type's damage and status (`breaths`); the dump only has the Materium ones.
- `HbbTrim` and `HbbSigRoom` (in the page) fit the trees to their frame, measured after each drawing.

## Tomes menu

- A tome's page follows the game's Tomes screen, in one unit (`--u`), so every tome's card is as tall. Leave its frames and
  scrolls (`Icons/Interface/Tome`) as they are (the maintainer's word).
- Its text has the game's links only: linking ability names in it went wrong (Heal, Convert). Skills are in the game's order
  (`SbGameOrder`), each with its Spells page card on hover (`SbTomeSkills`), a spell's version chosen by the game's link to the tome.
- What the dump lacks is in `TomeExtras.json` (`tomes.py`, read with `TomeExtra`): casting points, Ascensions, kind, culture, icons,
  what a tome asks for. Go by its `kind`, not by a tome's id.
- `StructureVersions` joins the six Architect versions of a Monument into one text, "By Affinity".
- Culture tomes (`GeneralCultureTomes.html`): `#culture=<key>&sub=<tome>`, opening on General Research.

## Units menu

A unit's card is `showUnit` and what it calls in `Data/Builder.js`; `HTML/Units.html?unit=<id>` shows one unit.

- `UnitExtras.json` (`unitextras.py`) has what the dump lacks or gets wrong: figures, tag, upkeep, medal experience, evolutions,
  groups, `player_race`, `unused`. `Cultures.json` has the sub-cultures' names, order and icons.
- **Class, type and form pages** list by the game's passives and groups (`FindUnitsWithSecondaryPassive`, `FindUnitsInGroups`,
  `FindFormUnits`). A unit no player can meet is hidden (`depCheckResID`, `UNUSED_UNITS`). A unit of several sub-cultures is listed once
  for each, with their icons.
- **Tome Units pages**: `TomeUnits.json` (`tomeunits.py` has the maintainer's rules for what counts). Only the order of the cards is typed,
  in each page's call of `TomeUnitsOf`; a unit it doesn't name comes last in its tome and tier.
- **Architect**: the page has the six starting affinities as sub-cultures, as the attacks differ (`AffinityAttacks.json`: the dump
  writes every version with the default attack). Elsewhere an Architect unit is one card (`HasSubculture`).
- **Origins** (the icons at a card's side, `backtrackUnitOrigins`): a text mentions a unit by the game's link to it or by saying it
  summons it (`MentionsUnit`), never by the name alone. Each opens its source's card.
- **Defense and Resistance**: a protection or weakness counts for both. The dump's slugs say Shock for Lightning. Protections are
  green, weaknesses red, immunities gold.
- **Enchant button** (`UnitEnchantments.json`, `EnchantEffectsFor`, `ApplyEnchantAttacks`): changes the card as the game does. Bonuses in
  per cent add up, the unit's own included, and the result is rounded up. What depends on the hit or the target changes
  no number, its passive says it; what depends on terrain has its own line. A changed number has a purple `*`. Checked
  against the maintainer's units in game.
- Row heights, icon offsets and the stat row were measured with the maintainer, icon by icon (comments in `style.css` say
  what for): don't tidy them away.
- The upkeep is rounded half up, as the maintainer believes the game does.

## Search

`HTML/Search.html`, `Data/Search.js`: results are the other pages' cards, from the same files, by the texts those cards show. One switch per section
of the menu, and four for how units are searched. Old links' codes are read by `OLD_FILTER_CODES`. Structures no player can get
are left out by `StructurePredictions.json`'s `unobtainable`. A structure is found by its `resid`, as the dump's ids aren't unique.

## Changes page

`HTML/Changes.html` lists everything the mod changes. **Never edit it by hand**: `changes/update.py` in aow4_diff_tools writes it (the last
step of `update_site.bat`), its layout is `changes/template.html` there, its order `Server/changes_order.json` here. It copies the look of
the maintainer's old Google Sheet: no icons, summaries or extras, and stands alone, without the site's header.

## Game data

- `Data/EN` is the dump (the game's DUMPALL with the mod loaded), except `all.json` (every game text, filled in) and
  `concept_tooltips.json`, which `alltexts.py` writes. `Data/GEN` is all written by aow4_diff_tools. The dump also brings the picture
  folders `AmbitionIcons`, `EmpireProgressionIcons`, `GovernanceIcons`, `SiegeProjectIcons`, `SpellIcons`, `TomeIcons`, `TraitIcons`, `UnitIcons`
  and `UpgradeIcons`; the generators write others (`Icons/TML`, `RealmTraits`, `CombatEnchantments`, `PantheonTree`...); the rest is made
  by hand.
- **After a release of the mod**: upload it, let Steam download it, make the dump, copy it into `Data/EN` and `Icons`, run
  `update_site.bat` in aow4_diff_tools, then `python checktooltips.py` (0 findings expected). Read the `git diff`, look at the pages
  that changed, commit.
- **After a game update** the Changes page also needs a new dump made without the mod (`changes/update.py` says where).
- **With a new DLC**, besides: the header (see [Header and layout](#header-and-layout)); a culture's emblem and units page; its Tome Units
  page; menu entries with their icons; a DLC's tag, corner and logo (`dlcMap`, `.SILVERSEAStriangle` as an example); units' previews
  (`PreviewsAvif`); summon captures and artifact pictures (the scripts warn of a missing one); `DLC_PAGE` in `pantheon.py`;
  `DLCS` in `changes/build.py`. Run `citytree.py`, `spells.py` and `worldmap.py` again after adding pictures, as they look for them.
- `BuilderLookup.json` and `BuilderLookupHero.json` number the choices in share links: nothing in them may move or go. New ones go
  at the end (`builderlookup.py`).
- **Spawn chances** (`SpellSpawnChances`): a unit's share of its list; for a spell offering a pick, the chance of being offered
  (`OfferedChances`), drawn one by one without repeats, as tried in the game.
- A picture from the game's atlases needs its colour divided by its alpha (`tmlicons.py` and `hudimages.py` do it), or it comes out
  dark. `clbicons.py find` and `export --crop` get an icon from the game's libraries.
- An unused file can be deleted when no page, script, stylesheet, data file or generator names it, counting the names scripts
  build (`Icons/<folder>/<id>.png`). Git keeps the old ones.

### What is still typed by hand

- **Left out by hand**: `UNUSED_UNITS`, `UNOBTAINABLE` (`citytree.py`), `NOT_SPELLS` (`spells.py`), handcrafted regions' happenings
  (`REGION_TYPE`, `worldmap.py`): things in the game's data that no player gets, or that the maintainer left out. The Fracture is a
  marker on a region's map, not a unit.
- **Not in the game's data**: what a point of Defense or Resistance takes off (10%, compounding), values only play decides
  (`WORDS`, `PLAY`), the captions of a ruler's types, pictures of happenings whose scene is built in play, two links between an
  event and its happening (`EVENT_HAPPENINGS`, `INTRO_EVENTS`), the Pantheon's DLC pages.
- **Pictures made by hand**: units' previews, summon captures, landmarks, culture emblems.
- **The site's own**: menus, titles, tab names and icons, the City Tree's row names, the order of the Tome Units, what an item's
  source means (`HB_ITEM_SOURCES`), `SITE_LINKS`, and the tables that keep old links working.

## Taking changes from upstream

Upstream still gets fixes and DLC pages, but Evolved's pages are mostly its own now: take single changes, by hand.

1. `git fetch https://github.com/MinionsArt/aow4db.git main:refs/remotes/upstream/main`
2. Find it (`git log upstream/main -- <path>`) and apply only the hunks wanted: `git diff <commit>^ <commit> -- <path> | git apply -3`.
3. Rename what came in: `/aow4db/` to `/evolved/`, `Age of Wonders 4 Database` to `Age of Wonders 4 Evolved`,
   `minionsart.github.io/aow4db` to `aow4mp.github.io/evolved`, `Aow4db_EditKey.txt` to `evolved_EditKey.txt`.
4. Never take data: `Data/EN` and `Data/GEN` are Evolved's (upstream's have vanilla numbers), and only English is kept. Nor what was
   removed on purpose: analytics, the language folders, `Data/BETA`, hand-typed lists.

The last full sync was upstream's `6db93706` (2026-10-20); how it was done is in the old notes (`git show 2b2702f0:EVOLVED.md`, "Full
sync").

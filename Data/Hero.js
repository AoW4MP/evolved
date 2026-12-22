searchParams = new URLSearchParams(window.location.search);
searchKeyword = searchParams.get("u");

var rulerOrigin = "Champion";
var rulerClass = "Warrior";
var rulerSubType = "OrderDragon";
let currentSelectedSkillsArray = [];
var currentsignatureSelectionsArray = [];
// A hero's skill points, as the game gives them (Global Hero Settings, read with aow4_diff_tools; 2026-11-19): 1 a level
// from level 2 to 20 (the default most; none at level 1), 19. A signature skill (levels 4, 8, 12, 16) costs none, and
// each one picked gives a point, for one of the two skills behind it (the maintainer's word on the game): 23 with all
// four (RecountSkillPoints); a ruler whose starting skill can be refunded has a point more (STARTING_SKILL_POINT)
const HERO_SKILL_POINTS = 19;
// the starting skills a ruler is made with, which cost no point and can't be refunded ("Can Be Respecced" false): the
// Champion's, Wizard King's and Dragon Lord's are on their ruler's unit, Enthralling Presence is in every Eldritch
// Sovereign's loadout. The others' cost a point and can be refunded: an Elder Vampire's is its class's, which
// ResetSkills presets (the "Vampire Lord - Starting Hero Skill Script" learns it as respeccable: Draining Bite for a
// melee class, Siphon Blood for the others); a Giant King's is its loadout's, by its weapon (an obelisk's Conjure Sword,
// an axe's or warhammer's Hurl), and an Eldritch Sovereign has a second, its loadout's (Delirium, Eldritch Rituals,
// Eldritch Phase I or Desperate Anguish): the builder doesn't know the loadout, so these are left to be chosen. A hero
// has none
const FREE_STARTING_SKILLS = { Champion: 4273492481388, Wizard: 5111011084976, Dragon: 4273492487240, Eldritch: 5046586576674 };
// the rulers made with a starting skill that can be refunded, by their loadout (above), have its point from level 1: 20,
// and each skill a level earlier than a ruler whose starting skill is free or a hero (the maintainer's word on the game,
// 2026-12-06; the skills' "Can Be Respecced", read with aow4_diff_tools)
const STARTING_SKILL_POINT = { Giant: 1, Eldritch: 1, Vampire: 1 };
// the levels the signature skills come at, slot by slot (every Signature Hero Skill Path's, read with aow4_diff_tools)
const SIGNATURE_LEVELS = [4, 8, 12, 16];
// the classes the game tags HeroClassRange.MeleeClass (their Archetypes): an Elder Vampire of these starts with Draining
// Bite, of the others (RangedClass) with Siphon Blood
const VAMPIRE_MELEE_CLASSES = ["Warrior", "Defender", "Death Knight", "Spellblade"];
const VAMPIRE_DRAINING_BITE = 5046586584708;
const VAMPIRE_SIPHON_BLOOD = 5046586584725;
var currentSkillPoints = HERO_SKILL_POINTS;

const exclusionListElementalistDisplines = [5222680233915, 5222680233899, 5222680233884, 5222680233875];
const exclusionListElementalistFinalSkills = [5222680234221, 5222680234241, 5222680234248, 5222680234256];

var signature1 = "";
var signature2 = "";
var signature3 = "";
var signature4 = "";

var astralDragon = 4995046967543;
var chaosDragon = 4995046967544;
var materiumDragon = 4995046967545;
var natureDragon = 4995046967546;
var orderDragon = 4995046967547;
var shadowDragon = 4995046967548;

// Function to convert a number to hexadecimal
// Function to convert a hexadecimal string to a number
function TestLoad(code) {
    LookupCode(code);
}

function LookUpHeroTableData(lookUpId) {
    for (let index = 0; index < jsonBuilderHeroLookUp.length; index++) {
        if (jsonBuilderHeroLookUp[index].resid == lookUpId) {
            return index;
        }
    }
}

function GetQuickLinkHero() {
    var code = "";
    // 0 origin

    // if no formtraits
    if (rulerOrigin == "Dragon" || rulerOrigin == "Giant") {
        code += rulerOrigin + ":" + rulerSubType + ",";
    } else {
        code += rulerOrigin + ",";
    }

    // 1 class

    code += rulerClass + ",";
    //2 skills, each once
    const chosenSkills = [...new Set(currentSelectedSkillsArray.map(String))].map(Number);
    for (let index = 0; index < chosenSkills.length; index++) {
        var number = decimalToHex(LookUpHeroTableData(chosenSkills[index]));
        if (index == 0) {
            code += number;
        } else {
            code += ":" + number;
        }
    }
    code += ",";

    // 3 signatures, each in its slot's place, an empty slot empty ("c9::cb"; trailing empties dropped): they were listed
    // without the empty ones, so a removed slot's followers came back a slot early
    const slots = [signature1, signature2, signature3, signature4].map((x) => (x !== "" && x !== undefined && x !== null ? decimalToHex(LookUpHeroTableData(x)) : ""));
    while (slots.length && slots[slots.length - 1] === "") slots.pop();
    code += slots.join(":");
    code += ",";
    //4 sigskills
    for (let index = 0; index < currentsignatureSelectionsArray.length; index++) {
        let number = decimalToHex(LookUpHeroTableData(currentsignatureSelectionsArray[index]));
        if (index == 0) {
            code += number;
        } else {
            code += ":" + number;
        }
    }
    code += ",";

    //5 build name
    var Bname = document.getElementById("buildNameInput").value;
    Bname = Bname.replaceAll(" ", "%20");
    code += Bname + ",";

    var linkField = document.getElementById("shareLink");

    var currenturl = window.location.href.split("?")[0];

    code = code.replaceAll(" ", "%20");
    linkField.value = currenturl + "?u=" + code;

    LookupCode(code);
}

function ResetAll() {
    
    ResetSkills();

    ResetSignatures();
    currentSkillPoints = HERO_SKILL_POINTS;
    UpdatePage();

    SetStartingSkillsSelection();
}

function SetStartingSkillsSelection() {
    // set base skills
    if (currentSelectedSkillsArray[0] == undefined) {
        return;
    }
    let nodeWithId = document.getElementById(currentSelectedSkillsArray[0]);

    let findSkill = ReturnHeroSkillItself(null, currentSelectedSkillsArray[0]);

    toggleNodeSelection(findSkill, nodeWithId, false);
}

function ResetSkills() {
    currentSkillPoints += currentSelectedSkillsArray.length;

    if (rulerOrigin == "Champion") {
        //command

        currentSelectedSkillsArray = [4273492481388];
        currentSkillPoints--;
    } else if (rulerOrigin == "Wizard") {
        // channeling ritual
        currentSelectedSkillsArray = [5111011084976];
        currentSkillPoints--;
    } else if (rulerOrigin == "Dragon") {
        // lesser dragon breath
        currentSelectedSkillsArray = [4273492487240];
        currentSkillPoints--;
    } else if (rulerOrigin == "Eldritch") {
        // enthralling presence
        currentSelectedSkillsArray = [5046586576674];
        currentSkillPoints--;
    } else if (rulerOrigin == "Giant") {
        // its loadout's, by its weapon (an obelisk's Conjure Sword, an axe's or warhammer's Hurl), which the builder
        // doesn't know: left to be chosen, as the Eldritch Sovereign's loadout skill
        currentSelectedSkillsArray = [];
    } else if (rulerOrigin == "Vampire") {
        // its class's: Draining Bite for a melee class, Siphon Blood for the others
        currentSelectedSkillsArray = [VAMPIRE_MELEE_CLASSES.includes(rulerClass) ? VAMPIRE_DRAINING_BITE : VAMPIRE_SIPHON_BLOOD];
    } else if (rulerOrigin == "Hero") {
        currentSelectedSkillsArray = [];
        // no preset skills
    }
}

function ResetSignatures() {
    currentSkillPoints += currentsignatureSelectionsArray.length;
    currentsignatureSelectionsArray = [];
    signature1 = "";
    signature2 = "";
    signature3 = "";
    signature4 = "";
}

function LookupCode(code) {
    currentSkillPoints = HERO_SKILL_POINTS;
    code = code.replaceAll("%20", " ");
    var splitcode = code.split(",");

    // 0 = currentOrigin
    var origin = splitcode[0];
    // check for dragon type
    var originSplitForDragon = origin.split(":");
    if (originSplitForDragon[0] != undefined) {
        // we have a dragon
        rulerOrigin = originSplitForDragon[0];

        if (originSplitForDragon[1] != undefined) {
            // a saved splitorigin
            rulerSubType = originSplitForDragon[1];
            if (rulerOrigin == "Dragon") {
                document.getElementById("actionDropdownOriginDragonHolder").style.display = "block";
                document.getElementById("actionDropdownOriginDragon").value = rulerSubType;
            } else if (rulerOrigin == "Giant") {
                document.getElementById("actionDropdownOriginGiantHolder").style.display = "block";
                document.getElementById("actionDropdownOriginGiant").value = rulerSubType;
            }
        } else {
            if (rulerOrigin == "Dragon") {
                rulerSubType = "OrderDragon";
                document.getElementById("actionDropdownOriginDragonHolder").style.display = "block";
                document.getElementById("actionDropdownOriginDragon").value = rulerSubType;
            } else if (rulerOrigin == "Giant") {
                rulerSubType = "GiantFire";
                document.getElementById("actionDropdownOriginGiantHolder").style.display = "block";
                document.getElementById("actionDropdownOriginGiant").value = rulerSubType;
            }
        }
    } else {
        rulerOrigin = origin;
    }

    var dropdownOrigin = (document.getElementById("actionDropdownOrigin").value = rulerOrigin);

    // 1 = currentClass
    var rclass = splitcode[1];

    rulerClass = rclass;
    var dropdownClass = (document.getElementById("actionDropdownClass").value = rulerClass);

    UpdatePage();

    // 2 = currentskills
    var skills = splitcode[2];

    var skilllist = skills.split(":");

    var newArray = [];

    if (skilllist[0] != "") {
        for (let index = 0; index < skilllist.length; index++) {
            let number = skilllist[index];

            var numbernew = jsonBuilderHeroLookUp[hexToDecimal(number)].resid;
            newArray.push(numbernew);
        }
    }

    // 3 = signatures, by slot (an empty one empty). The slots are emptied first: Copy Share Link reads its own link back,
    // and a slot the link leaves empty kept what it had
    signature1 = signature2 = signature3 = signature4 = "";
    var sigs = splitcode[3];
    // 4 sigs or less
    var signatures = sigs.split(":");

    {
        for (let index = 0; index < signatures.length; index++) {
            let number = signatures[index];
            if (!number) continue;
            let numbernew = jsonBuilderHeroLookUp[hexToDecimal(number)].resid;

            if (index == 0) {
                signature1 = ReturnHeroSkillItself(null, numbernew).resid;
            } else if (index == 1) {
                signature2 = ReturnHeroSkillItself(null, numbernew).resid;
            } else if (index == 2) {
                signature3 = ReturnHeroSkillItself(null, numbernew).resid;
            } else if (index == 3) {
                signature4 = ReturnHeroSkillItself(null, numbernew).resid;
            }
        }
    }

    // 4 = signatureChoices
    var sigchoises = splitcode[4];
    var skilllistSig = sigchoises.split(":");
    var siggyarray = [];
    if (skilllistSig[0] != "") {
        for (let index = 0; index < skilllistSig.length; index++) {
            let number = skilllistSig[index];
            let numbernew = jsonBuilderHeroLookUp[hexToDecimal(number)].resid;
            siggyarray.push(numbernew);
        }
    }

    //5 = buildname
    var buildName = splitcode[5];

    document.getElementById("buildNameInput").value = buildName;

    UpdatePage();

    for (let i = 0; i < siggyarray.length; i++) {
        let nodeWithId = document.getElementById(siggyarray[i]);

        toggleNodeSelection(ReturnHeroSkillItself(null, siggyarray[i]), nodeWithId, true);
    }

    currentsignatureSelectionsArray = siggyarray;

    for (let i = 0; i < newArray.length; i++) {
        let nodeWithId = document.getElementById(newArray[i]);

        let findSkill = ReturnHeroSkillItself(null, newArray[i]);

        toggleNodeSelection(findSkill, nodeWithId, false);
    }

    currentSelectedSkillsArray = newArray;
}

function UpdatePage() {
    var holder = document.getElementById("treeHolder");
    var holder2 = document.getElementById("treeHolderClass");
    var treespace = document.getElementById("treeLineHolder");
    var treespace2 = document.getElementById("treeLineHolderClass");

    holder.innerHTML = "";
    treespace.innerHTML = "";
    holder2.innerHTML = "";
    treespace2.innerHTML = "";
    SetUpTreeNodes(rulerOrigin, rulerSubType, 0, "white", holder, treespace);
    SetUpTreeNodes(rulerClass, null, 0, "white", holder2, treespace2);
    SetUpSignatures(0);
    UpdateSkillPoints();

    resizeParentToFitChildren(holder);
    resizeParentToFitChildren(holder2);
}

function SetUpSignatures(row) {
    // clear existing

    SetBaseSignatureChoices(200, 100, row, signature1, 1);
    SetBaseSignatureChoices(200, 300, row, signature2, 2);
    SetBaseSignatureChoices(200, 500, row, signature3, 3);
    SetBaseSignatureChoices(200, 700, row, signature4, 4);
}

// a tree's holder as wide and tall as its nodes reach, by their places in it (offsetLeft, offsetTop...), which a zoom on
// the trees leaves as they are (HeroBuilder.html's HbbFit): their boxes on screen shrink with it, and measured by those
// the zoomed trees came out too narrow and overlapped
function resizeParentToFitChildren(parent) {
    let maxWidth = 0;
    let maxHeight = 0;
    for (const child of parent.children) {
        maxWidth = Math.max(maxWidth, child.offsetLeft + child.offsetWidth);
        maxHeight = Math.max(maxHeight, child.offsetTop + child.offsetHeight);
    }
    parent.style.width = maxWidth + "px";
    parent.style.height = maxHeight + "px";
}

function SetBaseSignatureChoices(leftPos, topPost, row, sig, slot) {
    let holder = document.getElementById("treeHolderSignature" + slot);
    let treespace = document.getElementById("treeLineHolderSignature" + slot);
    holder.innerHTML = "";
    treespace.innerHTML = "";

    let skill = ReturnHeroSkillItself(null, sig);
    let newNode = document.createElement("DIV");

    // Convert the x and y coordinates to pixel positions
    const leftPosition = leftPos + 5; // x-coordinate scaled to grid size
    const topPosition = topPost; // y-coordinate scaled to grid size

    // Set the style to position the node based on x and y coordinates
    newNode.setAttribute("style", `position: absolute; left: ${leftPosition}px; top: ${topPosition}px;`);

    // Apply the appropriate shape class
    newNode.className = `unittype_ic shape-signature`;

    newNode.setAttribute("id", "Test");

    newNode.addEventListener("click", (event) => ChooseSignatures(slot, newNode, event));
    // first slot doesnt get a line

    // Set the button functionality
    holder.appendChild(newNode);

    if (slot != 1) {
        BuildLine([leftPos, topPost - 250], newNode, treespace, -15, 0);
    }
    setSignatureSelection(skill, newNode, slot, holder, treespace);
}

function SetSkillData(nodeElement, skill, rulerSubType, choice) {
    nodeElement.innerHTML = "";
    var img = document.createElement("IMG");
    img.className = "empireNodeIcon";
    nodeElement.append(img);

    if (skill == undefined) {
        img.setAttribute("src", "/evolved/Icons/Interface/skill_unassigned.png");
        img.setAttribute("height", "80px");
        return;
    } else {
        img.setAttribute("src", "/evolved/Icons/UnitIcons/" + skill.icon + ".png");
    }
    // lookup localized
    var skillLoc = jsonHeroSkillsLocalized.find((entry) => entry.resid === skill.resid);

    if (skill.type == "signature") {
        if (choice != undefined) {
            var name = document.createElement("Div");
            name.innerHTML = skill.name;
            name.className = "list-name";
            nodeElement.append(name);
            nodeElement.className = "list-button";
            img.setAttribute("height", "50px");
        } else {
            img.setAttribute("height", "100px");
        }
    } else if ("abilities" in skill) {
        var skill3 = ReturnSkillItself(skillLoc.abilities[0].slug, rulerSubType);

        if ("range" in skill3) {
            img.setAttribute("height", "65px");
        } else {
            img.setAttribute("height", "50px");
        }
    } else {
        img.setAttribute("height", "50px");
    }

    // add number for order
    var numberHolder = document.createElement("DIV");
    numberHolder.className = "numberOrder";
    nodeElement.appendChild(numberHolder);

    // create description span
    var spa = document.createElement("SPAN");
    spa.innerHTML = SkillTooltipHtml(skill, rulerSubType);

    addTooltipListeners(img, spa);
}

// a skill's tooltip, spaced as the game's (builds.css' .hbb-tip): its name, its text on the next line (the abilities of
// one the dump gives no text); a signature skill's ends with what it unlocks and what unlocks it
function SkillTooltipHtml(skill, rulerSubType) {
    const skillLoc = jsonHeroSkillsLocalized.find((entry) => entry.resid === skill.resid) || skill;
    let html = '<span class="hbb-tip-title">' + skillLoc.name.toUpperCase() + "</span>";

    if ("group_name" in skill) {
        html += '<span style=" display:block;color:  aliceblue;">' + skillLoc.group_name + "</span>" + "<br>";
    }

    // a signature skill, as the game offers it, ends with the skills it unlocks (those that require it)
    const unlocks = skill.type == "signature" ? SignatureUnlocksText(skill) : "";

    if (skillLoc.description == undefined) {
        html += '<div class="hbb-tip-abilities">' + GetSkillData(skillLoc, rulerSubType) + "</div>";
    } else {
        var description = skillLoc.description;
        description = description.replaceAll("<bulletlist></bullet>", "<bulletlist>");
        description = description.replaceAll("</bullet></bulletlist>", "</bullet></bullet></bulletlist>");
        // the dump writes a line break as "<br></br>", which a browser reads as two; and a list already ends its line,
        // so the game's blank line after one (Madcaster's "Increases unit upkeep") needs a single <br>
        description = description.replaceAll("</bulletlist><br></br>", "</bulletlist>");
        description = description.replaceAll("<br></br>", "<br>");
        description = AddTagIconsForStatusEffects(description);
        // its bullets 27px apart, as an ability's, and its icons on their words' lines (Builder.js)
        const text = document.createElement("div");
        text.innerHTML = description;
        BulletStruts(text);
        GlueTextIcons(text);
        html += text.innerHTML + (unlocks ? "" : "<br>");
    }
    return '<div class="hbb-tip">' + html + unlocks + "</div>";
}

// a hero skill's tooltip by its resid, for a link to it in another's ("Unlocks:"), with the hero's own abilities
function HeroSkillTooltip(resid) {
    const skill = jsonHeroSkills.find((s) => String(s.resid) === String(resid));
    return skill ? SkillTooltipHtml(skill, rulerSubType) : "";
}

// a skill's name as the game links it in a tooltip: underlined, its own tooltip on top when hovered (tooltips.js'
// WireTooltipLinks)
function SkillLinkHtml(skill) {
    const name = (jsonHeroSkillsLocalized.find((l) => l.resid === skill.resid) || skill).name;
    return (
        '<span class="hbb-skill-link">' + name + "</span>" +
        '<span class="skillTooltipHandler" data-skill="' + skill.resid + '" style="display:none"></span>'
    );
}

// the end of a signature skill's tooltip, as the game's: under a line, "Unlocks:" and the skills that require it, each
// a link to its own tooltip; then "Unlocked by:" and what the hero needs first (HeroSkillSources.json's unlocked_by,
// from aow4_diff_tools' heroskills.py), in the game's red: "8 [Materium] Materium Affinity" for Paragon of Materium,
// Madcaster for Cosmic Caster. "" for one with neither
function SignatureUnlocksText(skill) {
    const names = new Set();
    const unlocks = GetSignatureSkillUnlocks(skill).filter((s) => {
        const name = (jsonHeroSkillsLocalized.find((l) => l.resid === s.resid) || s).name;
        return !names.has(name) && names.add(name);
    });
    const needs = (jsonHeroSkillSources?.unlocked_by?.[skill.resid] || [])
        .map((r) => {
            if (r.text) return AddTagIconsForStatusEffects(r.text);
            const other = jsonHeroSkills.find((s) => s.resid === r.skill);
            return other ? SkillLinkHtml(other) : "";
        })
        .filter(Boolean);
    const list = (items) => "<bulletlist>" + items.map((i) => "<bullet>" + i + "</bullet>").join("") + "</bulletlist>";
    let html = "";
    if (unlocks.length) html += '<div class="hbb-unlocks">Unlocks:' + list(unlocks.map(SkillLinkHtml)) + "</div>";
    if (needs.length) html += '<div class="hbb-unlocks hbb-unlocked-by">Unlocked by:' + list(needs) + "</div>";
    return html;
}

function ChooseSignatures(slot, nodeElement, evt) {
    var listOfSkills = GetAllAvailableSignatureSkills(slot);
    BuildChoicesPanel(listOfSkills, nodeElement, slot, evt);
}

function GetAllAvailableSignatureSkills(slot) {
    const listOfFirstChoice = ["Mindbreaker", "Fleshweaver", "Madcaster"];
    const listOfSecondChoiceMindbreaker = ["Enthraller", "Mind Devourer"];
    const listOfSecondChoiceFleshweaver = ["Puppeteer", "Fleshsculptor"];
    const listOfSecondChoiceMadcaster = ["Cosmic Caster", "Havoc Caster"];
    const dragonBreathIDList = [
        "4273492487959",
        "4273492488409",
        "4273492488425",
        "4273492488436",
        "4273492488449",
        "4273492488460"
    ];
    const GiantFirstRuneList = [
        "Reflecting Rune",
        "Critical Rune",
        "Damage Rune",
        "Vitality Rune",
        "Guard Rune",
        "Dispelling Rune"
    ];

    const GiantSecondRuneList = [
        "Cascading Rune",
        "Fury Rune",
        "Brawn Rune",
        "Life Rune",
        "Safeguard Rune",
        "Disruption Rune"
    ];

    const listOfFirstChoiceVampire = ["Hemomancer", "Nightsworn", "Dreadful", "Desecrator"];

    const listOfSecondChoiceVampire = [
        "Nightlord",
        "Reaper",
        "Vampiric Rage",
        "Profane Body Mastery",
        "Marrow Drinker",
        "Defiler"
    ];
    const listOfThirdChoiceVampire = [
        "Blood Communion",
        "Exsanguinate",
        "Bloodblight",
        "Tormenting Mist",
        "Festering Spine",
        "Gravemarch"
    ];
    const listOfFourthChoiceVampire = ["Supernatural Speed", "Rosebound Noble", "Curse to Undeath"];

    var listOfSkills = [];
    for (var s = 0; s < jsonHeroSkills.length; s++) {
        if (jsonHeroSkills[s].type == "signature") {
            if ((rulerOrigin == "Champion" || rulerOrigin == "Wizard" || rulerOrigin == "Hero") && jsonHeroSkills[s].DLC == undefined) {
                if (slot === 1 && jsonHeroSkills[s].name.indexOf("Initiate") != -1) {
                    listOfSkills.push(jsonHeroSkills[s]);
                }

                if (
                    slot === 2 &&
                    (jsonHeroSkills[s].name.indexOf("Initiate") != -1 || jsonHeroSkills[s].name.indexOf("Adept") != -1)
                ) {
                    if (jsonHeroSkills[s].resid != signature1) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
                if (
                    slot === 3 &&
                    (jsonHeroSkills[s].name.indexOf("Initiate") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Adept") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Master") != -1)
                ) {
                    if (jsonHeroSkills[s].resid != signature1 && jsonHeroSkills[s].resid != signature2) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
                if (
                    slot === 4 &&
                    (jsonHeroSkills[s].name.indexOf("Initiate") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Adept") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Master") != -1 ||
                        jsonHeroSkills[s].name.indexOf("Paragon") != -1)
                ) {
                    if (
                        jsonHeroSkills[s].resid != signature1 &&
                        jsonHeroSkills[s].resid != signature2 &&
                        jsonHeroSkills[s].resid != signature3
                    ) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
            } else if (rulerOrigin == "Dragon") {
                if (jsonHeroSkills[s].DLC == "DRAGONLORDS ") {
                    // first slot : aspect
                    if (slot === 1 && jsonHeroSkills[s].name.indexOf("Aspect") != -1) {
                        // check required

                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                    // second slot : transfomration
                    if (
                        slot === 2 &&
                        (jsonHeroSkills[s].name.indexOf("Transformation") != -1 ||
                            jsonHeroSkills[s].name.indexOf("Primal") != -1)
                    ) {
                        if (jsonHeroSkills[s].name.indexOf("Primal") != -1) {
                            if (jsonHeroSkills[s].required_skills[0].resid === lookupDragonAffinity(rulerSubType)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else {
                            listOfSkills.push(jsonHeroSkills[s]);
                        }
                    }
                    // third slot : breath
                    if (slot === 3 && jsonHeroSkills[s].name.indexOf("breath") != -1) {
                        if (jsonHeroSkills[s].required_skills[0].resid === lookupDragonAffinity(rulerSubType)) {
                            listOfSkills.push(jsonHeroSkills[s]);
                        }
                    }
                    // fourth slot: elder
                    if (slot === 4 && jsonHeroSkills[s].name.indexOf("Elder") != -1) {
                        listOfSkills.push(jsonHeroSkills[s]);
                    }
                }
            } else if (rulerOrigin == "Eldritch") {
                if ("DLC" in jsonHeroSkills[s]) {
                    if (jsonHeroSkills[s].DLC.indexOf("ELDRITCHREALMS") != -1) {
                        if (slot == 1) {
                            if (listOfFirstChoice.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 2) {
                            if (jsonHeroSkills[s].name.indexOf("Forgotten Tome") != -1) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 3) {
                            // fleshweaver
                            if (signature1 == "5046586575299") {
                                if (listOfSecondChoiceFleshweaver.includes(jsonHeroSkills[s].name)) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                            // madcaster
                            if (signature1 == "5046586575303") {
                                if (listOfSecondChoiceMadcaster.includes(jsonHeroSkills[s].name)) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                            // mindbreaker
                            if (signature1 == "5046586575294") {
                                if (listOfSecondChoiceMindbreaker.includes(jsonHeroSkills[s].name)) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        } else if (slot == 4) {
                            if (jsonHeroSkills[s].name.indexOf("Forgotten Tome") != -1) {
                                if (signature2 != jsonHeroSkills[s].resid) {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        }

                        // forgotten tome
                    }
                }
            } else if (rulerOrigin.indexOf("Giant") != -1) {
                // one of the giants
                if ("DLC" in jsonHeroSkills[s]) {
                    if (jsonHeroSkills[s].DLC.indexOf("GIANTKINGS") != -1) {
                        if (slot == 1) {
                            if (
                                GiantFirstRuneList.includes(jsonHeroSkills[s].name) &&
                                jsonHeroSkills[s].id.indexOf("1") != -1
                            ) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        }
                        if (slot == 2) {
                            if (
                                GiantSecondRuneList.includes(jsonHeroSkills[s].name) &&
                                jsonHeroSkills[s].id.indexOf("2") != -1
                            ) {
                                // check type
                                if (jsonHeroSkills[s].name == "Cascading Rune") {
                                    let listTocheck = ["fire", "frost", "storm", "rock"];
                                    for (let k = 0; k < listTocheck.length; k++) {
                                        if (
                                            rulerSubType.toLowerCase().indexOf(listTocheck[k]) != -1 &&
                                            jsonHeroSkills[s].id.indexOf(listTocheck[k]) != -1
                                        ) {
                                            listOfSkills.push(jsonHeroSkills[s]);
                                        }
                                    }
                                } else {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        }
                        if (slot == 3) {
                            if (
                                GiantFirstRuneList.includes(jsonHeroSkills[s].name) &&
                                jsonHeroSkills[s].id.indexOf("3") != -1
                            ) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        }
                        if (slot == 4) {
                            if (jsonHeroSkills[s].name.indexOf("Grand ") != -1) {
                                if (jsonHeroSkills[s].name == "Grand Cascading Rune") {
                                    let listTocheck = ["fire", "frost", "storm", "rock"];
                                    for (let k = 0; k < listTocheck.length; k++) {
                                        if (
                                            rulerSubType.toLowerCase().indexOf(listTocheck[k]) != -1 &&
                                            jsonHeroSkills[s].id.indexOf(listTocheck[k]) != -1
                                        ) {
                                            listOfSkills.push(jsonHeroSkills[s]);
                                        }
                                    }
                                } else {
                                    listOfSkills.push(jsonHeroSkills[s]);
                                }
                            }
                        }

                        // forgotten tome
                    }
                }
            } else if (rulerOrigin == "Vampire") {
                if ("DLC" in jsonHeroSkills[s]) {
                    if (jsonHeroSkills[s].DLC.indexOf("THRONESOFBLOOD") != -1) {
                        if (slot == 1) {
                            if (listOfFirstChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 2) {
                            if (listOfSecondChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 3) {
                            // fleshweaver
                            if (listOfThirdChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        } else if (slot == 4) {
                            if ("required_skills" in jsonHeroSkills[s]) {
                                for (let j = 0; j < jsonHeroSkills[s].required_skills.length; j++) {
                                    if (
                                        jsonHeroSkills[s].required_skills[j].resid == signature3 &&
                                        jsonHeroSkills[s].type == "signature"
                                    ) {
                                        listOfSkills.push(jsonHeroSkills[s]);
                                    }
                                }
                            }

                            // generic skills
                            if (listOfFourthChoiceVampire.includes(jsonHeroSkills[s].name)) {
                                listOfSkills.push(jsonHeroSkills[s]);
                            }
                        }

                        // forgotten tome
                    }
                }
            }
        }
    }

    return listOfSkills;
}
function lookupDragonAffinity(type) {
    if (type == "AstralDragon") {
        return astralDragon;
    } else if (type == "OrderDragon") {
        return orderDragon;
    } else if (type == "ChaosDragon") {
        return chaosDragon;
    } else if (type == "NatureDragon") {
        return natureDragon;
    } else if (type == "MateriumDragon") {
        return materiumDragon;
    } else if (type == "ShadowDragon") {
        return shadowDragon;
    }
}

function BuildChoicesPanel(choiceslist, originButton, slot, evt) {
   document.getElementById("selectionsHolder").classList.add("open");
      document.body.style.overflow = 'hidden'; // stop background scroll while menu is open
    document.getElementById("selections").textContent = "Select Signature Skill";

    const panel = document.getElementById("choicesPanel");
    panel.innerHTML = "";

    // a slot with a signature skill can have none again, giving back its point and the points of what is behind it
    if ([signature1, signature2, signature3, signature4][slot - 1]) {
        const remove = document.createElement("BUTTON");
        remove.className = "list-button hbb-remove";
        remove.textContent = "Remove this Signature Skill";
        remove.addEventListener("click", () => ClearAndSetSignature(null, originButton, slot));
        panel.appendChild(remove);
    }

    choiceslist.forEach((choice) => {
        const choiceNode = document.createElement("BUTTON");
        const thisSkill = ReturnHeroSkillItself(null, choice.resid);

        choiceNode.innerHTML = thisSkill.name;
        SetSkillData(choiceNode, thisSkill, undefined, choice);

        choiceNode.addEventListener("click", () => {
            ClearAndSetSignature(thisSkill, originButton, slot);
        });

        panel.appendChild(choiceNode);
    });

}

// a slot's signature skill picked (or none: removed). The skills chosen behind the one it replaces go with it, and their
// points come back; the points follow (a signature skill picked gives one)
function ClearAndSetSignature(chosenSkill, origin, slot) {
    const old = [signature1, signature2, signature3, signature4][slot - 1];
    if (old) {
        const oldSkill = ReturnHeroSkillItself(null, old);
        const gone = new Set((oldSkill ? GetSignatureSkillUnlocks(oldSkill) : []).filter(Boolean).map((x) => String(x.resid)));
        currentsignatureSelectionsArray = currentsignatureSelectionsArray.filter((r) => !gone.has(String(r)));
    }
    const value = chosenSkill ? chosenSkill.resid : "";
    if (slot == 1) signature1 = value;
    else if (slot == 2) signature2 = value;
    else if (slot == 3) signature3 = value;
    else if (slot == 4) signature4 = value;
    SetBaseSignatureChoices(200, 100 + (slot - 1) * 200, 0, value, slot);
    if (!chosenSkill) closePanel();
    UpdateSkillPoints();
}

function closePanel() {
      document.body.style.overflow = ''; 
    var selectionsHolder = document.getElementById("selectionsHolder");
    selectionsHolder.classList.remove("open");
    var selectionsText = document.getElementById("selections");
    selectionsText.textContent = "";
}

function setSignatureSelection(chosenSkill, origin, slot, holder, treespace) {
    closePanel();
    var listOfFirstChoice = ["Mindbreaker", "Fleshweaver", "Madcaster"];

    SetSkillData(origin, chosenSkill);

    if (chosenSkill == undefined) {
        return;
    }
    if (slot == 1) {
        signature1 = chosenSkill.resid;
    } else if (slot == 2) {
        signature2 = chosenSkill.resid;
    } else if (slot == 3) {
        signature3 = chosenSkill.resid;
    } else if (slot == 4) {
        signature4 = chosenSkill.resid;
    }
    // rebuild the 2 choices in there
    var skills = GetSignatureSkillUnlocks(chosenSkill);

    let skill1 = skills[0];
    let skill2 = skills[1];
    var row = 0;

    var extraOffset = [100, -150];
    extraOffset[1] = extraOffset[1] + slot * 200;
    var extraOffset2 = [100, -60];
    extraOffset2[1] = extraOffset2[1] + slot * 200;

    if (skills[0] != undefined) {
        BuildLine(extraOffset, origin, treespace, 0, -12);
        BuildSkillTreeEntry(skill1, row, holder, treespace, extraOffset);
    }
    if (skills[1] != undefined) {
        BuildLine(extraOffset2, origin, treespace, 0, -10);

        BuildSkillTreeEntry(skill2, row, holder, treespace, extraOffset2);
    }
    UpdateSkillPoints();
}

function GetSignatureSkillUnlocks(currentSig) {
    var unlockedSigs = [];
    for (let i = 0; i < jsonHeroSkills.length; i++) {
        if ("required_skills" in jsonHeroSkills[i]) {
            for (let j = 0; j < jsonHeroSkills[i].required_skills.length; j++) {
                if (
                    jsonHeroSkills[i].required_skills[j].resid == currentSig.resid &&
                    jsonHeroSkills[i].type != "signature"
                ) {
                    unlockedSigs.push(jsonHeroSkills[i]);
                }
            }
        }
    }
    return unlockedSigs;
}

function BuildLine(offset, targetnode, treespace, extraOffsetLeft, extraOffsetTop) {
    // signature skil lines
    let connectionLine = document.createElement("DIV");

    var leftPosition = targetnode.offsetLeft + extraOffsetLeft; // Element's left position relative to the nearest positioned ancestor
    var topPosition = targetnode.offsetTop + extraOffsetTop;
    // Calculate the difference in x and y positions between the target and current node
    var dx = offset[0] - leftPosition; // Switched to work backwards
    var dy = offset[1] - topPosition;

    // Calculate the angle between the current node and the target node
    var angle = Math.atan2(dy, dx) * (180 / Math.PI);

    // Calculate the position of the line
    var leftpos = 50 + leftPosition; // Position starts from the prerequisite node
    var toppos = 50 + topPosition;
    color = "white";

    // Calculate the length of the line
    var lineLength = Math.sqrt(dx * dx + dy * dy); // Dynamic length based on distance

    connectionLine.setAttribute(
        "style",
        `position: absolute; top: ${toppos}px; left: ${leftpos}px; width: ${lineLength}px; transform: rotate(${angle}deg); background-color: ${color};`
    );

    // Set class and data attributes for the line
    connectionLine.className = "branch-line";
    //  connectionLine.dataset.source = targetNode.resid.toString(); // Source is the prerequisite
    // connectionLine.dataset.target = targetnode.resid.toString(); // Target is the current skill

    // Append the connection line to the tree space
    treespace.appendChild(connectionLine);
}

// A hero who isn't the ruler ("Hero") has the Champion's tree without the ruler's own skills: Command, and those that
// require it (Coordinated Command, Decisive Command). The data marks none of them as the ruler's
const HERO_RULER_ONLY = ["hs_champion_command"];
function RulerOnlySkills() {
    const out = new Set(jsonHeroSkills.filter((x) => HERO_RULER_ONLY.includes(x.id)).map((x) => String(x.resid)));
    let grew = true;
    while (grew) {
        grew = false;
        for (const x of jsonHeroSkills) {
            if (!out.has(String(x.resid)) && (x.required_skills || []).some((r) => out.has(String(r.resid)))) {
                out.add(String(x.resid));
                grew = true;
            }
        }
    }
    return out;
}

function SetUpTreeNodes(keyword, subtype, row, color, holder, treespace) {
    const rulerOnly = keyword === "Hero" ? RulerOnlySkills() : null;
    if (rulerOnly) keyword = "Champion";
    let overrideKeyword = keyword;
    for (var s = 0; s < jsonHeroSkills.length; s++) {
        let currentSkill = jsonHeroSkills[s];
        if (rulerOnly && rulerOnly.has(String(currentSkill.resid))) continue;
        // Check if the current skill is of the right class
        if ("tree_name" in currentSkill) {
            // check type

            // manually add in the 2 mission giant kings parts
            if (keyword == "Giant") {
                if (currentSkill.resid == 5046586578724 || currentSkill.resid == 5046586579832) {
                    BuildSkillTreeEntry(currentSkill, row, holder, treespace);
                }
            }

            if (subtype == "GiantFrost") {
                overrideKeyword = "Kings - Frost";
            }
            if (subtype == "GiantStorm") {
                overrideKeyword = "Kings - Storm";
            }
            if (subtype == "GiantFire") {
                overrideKeyword = "Kings - Fire";
            }
            if (subtype == "GiantRock") {
                overrideKeyword = "Kings - Rock";
            }

            if (currentSkill.tree_name.indexOf(overrideKeyword) != -1) {
                if (currentSkill.id.indexOf("unlinked") == -1) {
                    BuildSkillTreeEntry(currentSkill, row, holder, treespace, undefined, subtype);
                }
            } else {
                if ("group_name" in currentSkill) {
                    if (currentSkill.group_name.indexOf(overrideKeyword) != -1) {
                        if (currentSkill.id.indexOf("unlinked") == -1) {
                            BuildSkillTreeEntry(currentSkill, row, holder, treespace, undefined, subtype);
                        }
                    }
                }
            }
        }
    }
}

function BuildSkillTreeEntry(currentSkill, row, holder, treespace, extraOffset, rulerSubType) {
    var nodeHeight = 50;

    var left = 1;
    var top = 1;

    let name = currentSkill.id;
    let form = currentSkill.form || "circle"; // Default to shield if no form is specified

    // Adjust the form based on the description

    // get skill data, if its got a range its an active ability and needs diamond
    let overwriteIcon = "";
    let abilityIconType = "";

    let leftPosition = currentSkill.tree_pos_x + row * 200; // x-coordinate scaled to grid size
    let topPosition = currentSkill.tree_pos_y; // y-coordinate scaled to grid size
    // add custom offset for signatures
    if (extraOffset != undefined) {
        leftPosition = extraOffset[0] + row * 200; // x-coordinate scaled to grid size
        topPosition = extraOffset[1]; // y-coordinate scaled to grid size
    }

    if ("abilities" in currentSkill) {
        let skill = ReturnSkillItself(currentSkill.abilities[0].slug, rulerSubType);

        if ("range" in skill) {
            form = "diamond";

            overwriteIcon = skill.icon;
            abilityIconType = "";
        } else {
            form = "square";
        }
    }

    if (
        currentSkill.name.indexOf("Defense") != -1 ||
        currentSkill.name.indexOf("Vigor") != -1 ||
        currentSkill.name.indexOf("Resistance") != -1
    ) {
        form = "shield";
    }

    // each shape's node centred on the same point, by its final shape: a diamond (90px) 5px left and 10px up, a square
    // (59px, its border in it: builds.css) 10.5px right and 5.5px down, a round or shield one (70px) 5px right. The
    // square's and diamond's moves were made before a Defense, Vigor or Resistance skill became a shield, which kept them
    // (Adaptive Vigor 15px off); a round one wasn't moved, its centre 5px left of the others' (Purging Strikes over Still
    // as Stone); and a square drew 57px (its 2px border thinner), its centre 1.5px off theirs
    if (form === "diamond") {
        topPosition -= 10;
        leftPosition -= 5;
    } else if (form === "square") {
        topPosition += 5.5;
        leftPosition += 10.5;
    } else {
        leftPosition += 5;
    }

    let newNode = document.createElement("DIV");

    // Convert the x and y coordinates to pixel positions

    // Set the style to position the node based on x and y coordinates
    newNode.setAttribute("style", `position: absolute; left: ${leftPosition}px; top: ${topPosition}px;`);

    // Apply the appropriate shape class
    newNode.className = `unittype_ic shape-${form}`;

    if (abilityIconType != "") {
        newNode.style.backgroundImage = "url('/evolved/Icons/Interface/" + abilityIconType + ".png";
    }

    SetSkillData(newNode, currentSkill, rulerSubType);

    newNode.setAttribute("id", currentSkill.resid);

    holder.appendChild(newNode);

    let isSig = false;

    if (currentSkill.group_name == "Affinity Hero Skill Group") {
        isSig = true;
    }

    // Add event listener for node selection
    newNode.addEventListener("click", function () {
        toggleNodeSelection(currentSkill, newNode, isSig);
    });

    if (!("required_skills" in currentSkill)) {
        newNode.classList.add("selectable");
    }

    // Create connection lines for each linkto
    if ("required_skills" in currentSkill) {
        currentSkill.required_skills.forEach((link) => {
            // Find the prerequisite node based on the name
            let targetNode = jsonHeroSkills.find((node) => node.resid === link.resid);
            // elementalist skills withering blizzard and the other elemental end points, incorrect lines
            // discipline lines to exclude array

            if (targetNode) {
                if (
                    exclusionListElementalistDisplines.includes(targetNode.resid) &&
                    exclusionListElementalistFinalSkills.includes(currentSkill.resid)
                ) {
                    targetNode = null;
                    return;
                }
                let connectionLine = document.createElement("DIV");
                var extra = row * 200;
                // Calculate the difference in x and y positions between the target and current node
                var dx = currentSkill.tree_pos_x + extra - (targetNode.tree_pos_x + extra); // Switched to work backwards
                var dy = currentSkill.tree_pos_y - targetNode.tree_pos_y;

                // Calculate the angle between the current node and the target node
                var angle = Math.atan2(dy, dx) * (180 / Math.PI);

                // Calculate the position of the line
                var leftpos = 50 + (targetNode.tree_pos_x + extra); // Position starts from the prerequisite node
                var toppos = 50 + targetNode.tree_pos_y;
                color = "black";

                // Calculate the length of the line
                var lineLength = Math.sqrt(dx * dx + dy * dy); // Dynamic length based on distance

                if (targetNode.tree_pos_y != undefined) {
                    connectionLine.setAttribute(
                        "style",
                        `position: absolute; top: ${toppos}px; left: ${leftpos}px; width: ${lineLength}px; transform: rotate(${angle}deg); background-color: ${color};`
                    );

                    // Set class and data attributes for the line
                    connectionLine.className = "branch-line";
                    connectionLine.dataset.source = targetNode.resid.toString(); // Source is the prerequisite
                    connectionLine.dataset.target = currentSkill.resid.toString(); // Target is the current skill

                    // Append the connection line to the tree space
                    treespace.appendChild(connectionLine);
                }
                return;
            }
        });
    }

    if ("excluded_skills" in currentSkill) {
        currentSkill.excluded_skills.forEach((link) => {
            // Find the prerequisite node based on the name
            var targetNode = jsonHeroSkills.find((node) => node.resid === link.resid);

            if (targetNode) {
                var connectionLine = document.createElement("DIV");
                var extra = row * 200;
                // Calculate the difference in x and y positions between the target and current node
                var dx = currentSkill.tree_pos_x + extra - (targetNode.tree_pos_x + extra); // Switched to work backwards
                var dy = currentSkill.tree_pos_y - targetNode.tree_pos_y;

                // Calculate the angle between the current node and the target node
                var angle = Math.atan2(dy, dx) * (180 / Math.PI);

                // Calculate the position of the line
                var leftpos = 50 + (targetNode.tree_pos_x + extra); // Position starts from the prerequisite node
                var toppos = 50 + targetNode.tree_pos_y;

                color = "blue";

                // Calculate the length of the line
                var lineLength = Math.sqrt(dx * dx + dy * dy); // Dynamic length based on distance

                connectionLine.setAttribute(
                    "style",
                    `position: absolute; top: ${toppos}px; left: ${leftpos}px; width: ${lineLength}px; transform: rotate(${angle}deg);`
                );

                // Set class and data attributes for the line
                connectionLine.className = "dotted-line";
                connectionLine.dataset.source = targetNode.resid.toString(); // Source is the prerequisite
                connectionLine.dataset.target = currentSkill.resid.toString(); // Target is the current skill

                // Append the connection line to the tree space
                treespace.appendChild(connectionLine);
                return;
            }
        });
    }
}

function toggleNodeSelection(nodeData, nodeElement, isSig) {
    // `nodeData` is the data object for the skill
    // `nodeElement` is the HTML element representing the skill
    //
    //
    //
    //

    // Check if the node is already active
    const isActive = nodeElement.classList.contains("activated");
    // If the node is not active, activate it
    if (!isActive) {
        // Check if its blue or if its got no skills required and theres enough points left
        if (
            currentSkillPoints > 0 &&
            (!("required_skills" in nodeData) ||
                nodeElement.classList.contains("selectable") ||
                nodeData.group_name == "Affinity Hero Skill Group")
        ) {
            // also check if excluded_skills isnt in there
            if ("excluded_skills" in nodeData) {
                for (let i = 0; i < nodeData.excluded_skills.length; i++) {
                    const requiredNodeElement = document.getElementById(nodeData.excluded_skills[i].resid);
                    if (requiredNodeElement.classList.contains("activated")) {
                        return;
                    }
                }
            }

            activateNode(nodeElement, nodeData, isSig);

            // Check other nodes to see if they require this skill
            jsonHeroSkills.forEach((otherNode) => {
                // Skip the current node itself
                if (otherNode.resid !== nodeData.resid) {
                    if (
                        otherNode.required_skills &&
                        otherNode.required_skills.some((req) => String(req.resid) === String(nodeData.resid))
                    ) {
                        // Get the corresponding DOM element for this other node
                        const relatedNode = document.getElementById(otherNode.resid);
                        if (relatedNode) {
                            // check if its not the special elementalist nodes
                            //
                            if (
                                exclusionListElementalistDisplines.includes(nodeData.resid) &&
                                exclusionListElementalistFinalSkills.includes(otherNode.resid)
                            ) {
                                return;
                            }
                            // check if final skills have the right node 5222680234186 = elemental mastery
                            const elemental_Mastery = 5222680234186;
                            if (
                                nodeData.resid == elemental_Mastery &&
                                exclusionListElementalistFinalSkills.includes(otherNode.resid)
                            ) {
                                // get the required node data

                                const secondRelatedNode = document.getElementById(otherNode.required_skills[1].resid);
                                if (!secondRelatedNode.classList.contains("activated")) {
                                    return;
                                }
                            }
                            //
                            // chec kif its not already activated
                            if (!relatedNode.classList.contains("activated")) {
                                // Change the color of the related node to blue
                                relatedNode.classList.remove("activated");
                                relatedNode.classList.add("selectable");
                            }
                        }
                    }
                }
            });
        }
    } else {
        let allowedToDisable = true;
        // check if any below the node have been activated
        jsonHeroSkills.forEach((otherNode) => {
            // Skip the current node itself
            if (otherNode.resid !== nodeData.resid) {
                if (
                    otherNode.required_skills &&
                    otherNode.required_skills.some((req) => String(req.resid) === String(nodeData.resid))
                ) {
                    // Get the corresponding DOM element for this other node
                    const relatedNode = document.getElementById(otherNode.resid);

                    if (relatedNode) {
                        if (relatedNode.classList.contains("activated")) {
                            allowedToDisable = false;
                            return;
                        }
                    }
                }
            }
        });
        if (allowedToDisable) {
            // a ruler's free starting skill can't be refunded; a Giant King's, which costs a point, can
            if (Object.values(FREE_STARTING_SKILLS).some((r) => String(r) === String(nodeData.resid))) {
                return;
            }
            deactivateNode(nodeElement, nodeData, isSig);
        }
    }
}

// the signature skills picked, their slots' in order
function SignaturesPicked() {
    return [signature1, signature2, signature3, signature4].filter((x) => x !== "" && x !== undefined && x !== null);
}

// the skills that cost a point: those chosen in the trees or under a signature skill, each once, the ruler's free starting
// skill not. Counted from the lists, as the old count by steps took the starting skill twice
function PointSkills() {
    const chosen = new Set([...currentSelectedSkillsArray, ...currentsignatureSelectionsArray].map(String));
    chosen.delete(String(FREE_STARTING_SKILLS[rulerOrigin]));
    return chosen;
}

// the points left: the 19, the starting skill's point of a ruler that has one, and a point for each signature skill
// picked, less a point for each skill that costs one
function RecountSkillPoints() {
    currentSkillPoints = HERO_SKILL_POINTS + (STARTING_SKILL_POINT[rulerOrigin] || 0) + SignaturesPicked().length - PointSkills().size;
}

// the lowest level the build can be had at: a level for each point it spends from level 2, less the points it has
// otherwise (the starting skill's from level 1, and the signature skills'), and no lower than the level of the last
// signature slot it uses, which by then has given all their points
function RequiredLevel() {
    const slots = [signature1, signature2, signature3, signature4];
    const signatureLevel = Math.max(1, ...slots.map((s, i) => (s !== "" && s !== undefined && s !== null ? SIGNATURE_LEVELS[i] : 1)));
    const levelPoints = PointSkills().size - (STARTING_SKILL_POINT[rulerOrigin] || 0) - SignaturesPicked().length;
    return Math.max(signatureLevel, levelPoints + 1);
}

function UpdateSkillPoints() {
    RecountSkillPoints();
    document.getElementById("currentSkillPoints").innerHTML = currentSkillPoints.toString();
    document.getElementById("requiredLevel").innerHTML = RequiredLevel().toString();
}

function activateNode(newNode3, nodeData, isSig) {
    // Activate the node
    newNode3.classList.remove("selectable");
    newNode3.classList.add("activated");

    //  newNode3.style.backgroundColor = "green"; // Active color

    // Revert the connection lines color
    document.querySelectorAll(`.branch-line`).forEach((line) => {
        if (line.dataset.source === nodeData.resid.toString()) {
            line.style.backgroundColor = "white"; // Revert line color
        } else if (line.dataset.target === nodeData.resid.toString()) {
            let targetS = document.getElementById(line.dataset.source);
            if (targetS != undefined) {
                if (targetS.classList.contains("activated")) {
                    line.style.backgroundColor = "green"; // Revert line color
                }
            }
        }
    });
    let idNumber = nodeData.resid;
    currentSkillPoints--;
    if (isSig == true) {
        currentsignatureSelectionsArray.push(idNumber);
    } else {
        currentSelectedSkillsArray.push(idNumber);
    }

    UpdateSkillPoints();

    // block the excluded skill visually
    if ("excluded_skills" in nodeData) {
        nodeData.excluded_skills.forEach((skill) => {
            const requiredNodeElement = document.getElementById(skill.resid);
            requiredNodeElement.classList.add("blocked");

            document.querySelectorAll(".dotted-line").forEach((line) => {
                if (
                    line.dataset.source === nodeData.resid.toString() ||
                    line.dataset.target === nodeData.resid.toString()
                ) {
                    line.style.backgroundColor = "red";
                }
            });
        });
    }
}

function deactivateNode(newNode, nodeData, isSig) {
    // Deactivate the node
    currentSkillPoints++;
    if (isSig == true) {
        currentsignatureSelectionsArray = currentsignatureSelectionsArray.filter((item) => item !== nodeData.resid);
    } else {
        currentSelectedSkillsArray = currentSelectedSkillsArray.filter((item) => item !== nodeData.resid);
    }

    UpdateSkillPoints();
    newNode.classList.remove("activated");
    newNode.classList.remove("selectable");

    // if the required skills are still there, turn it blue again
    if ("required_skills" in nodeData) {
        for (let i = 0; i < nodeData.required_skills.length; i++) {
            const requiredNodeElement = document.getElementById(nodeData.required_skills[i].resid);
            if (requiredNodeElement != undefined) {
                newNode.classList.remove("activated");
                newNode.classList.remove("blocked");
                newNode.classList.add("selectable"); // still blue
            }
        }
    } else {
        newNode.classList.add("selectable"); // still blue
    }

    // Find all nodes that list this node in their required_skills
    jsonHeroSkills.forEach((otherNode) => {
        if (otherNode.required_skills && otherNode.required_skills.some((req) => req.resid === nodeData.resid)) {
            // Check if any of the required skills for this node are still active
            const anyRequiredActive = otherNode.required_skills.some((req) => {
                let requiredNodeElement = document.getElementById(req.resid);
                return requiredNodeElement && requiredNodeElement.classList.contains("activated");
            });

            // If none of the required skills are active, reset the color
            if (!anyRequiredActive) {
                const relatedNode = document.getElementById(otherNode.resid);
                if (relatedNode) {
                    relatedNode.classList.remove("selectable");
                    relatedNode.classList.remove("activated");
                    relatedNode.classList.remove("blocked");
                    // relatedNode.style.backgroundColor = ""; // Reset to default color
                }
            }
        }

        if ("excluded_skills" in otherNode) {
            if (otherNode.excluded_skills && otherNode.excluded_skills.some((req) => req.resid === nodeData.resid)) {
                const anyRequiredActive = otherNode.excluded_skills.some((req) => {
                    let requiredNodeElement = document.getElementById(otherNode.resid);
                    requiredNodeElement.classList.remove("blocked");

                    // Revert the connection lines color
                    document.querySelectorAll(`.dotted-line`).forEach((line) => {
                        if (line.dataset.source === otherNode.resid.toString()) {
                            line.style.removeProperty("background-color"); // Revert line color
                        }
                        if (line.dataset.source === nodeData.resid.toString()) {
                            line.style.removeProperty("background-color"); // Revert line color
                        }
                    });
                });
            }
        }

        // Revert the connection lines color
        document.querySelectorAll(`.branch-line`).forEach((line) => {
            if (line.dataset.source === nodeData.resid.toString()) {
                line.style.backgroundColor = "black"; // Revert line color
            }
        });
    });
}

function ReturnSkillItself(lookup, subTypeOverride) {
    for (let j in jsonUnitAbilitiesLocalized) {
        if (jsonUnitAbilitiesLocalized[j].slug === lookup) {
            let originalSkill = jsonUnitAbilitiesLocalized[j];
            let skill = {
                ...originalSkill,
                modifiers: originalSkill.modifiers ? originalSkill.modifiers.map((mod) => ({ ...mod })) : undefined
            };
            const eldritchAncientOne = ["0000041b0000113a"];
            const dropdownOrigin = document.getElementById("actionDropdownOrigin");
            if (
                eldritchAncientOne.includes(skill.slug) &&
                (dropdownOrigin.value == "Eldritch" || dropdownOrigin.value == "Vampire")
            ) {
                skill.name = "Ancient One";
                skill.description =
                    skill.description.split("</bullet>")[1] + "</bullet>" + skill.description.split("</bullet>")[2];
                skill.description = skill.description.replace("+30", "+20");
            }
            if (
                eldritchAncientOne.includes(skill.slug) &&
                (dropdownOrigin.value == "Dragon" || dropdownOrigin.value == "Giant")
            ) {
                  skill.description =skill.description.split("</bullet>")[1] + "</bullet>" + skill.description.split("</bullet>")[2];
                skill.description = skill.description.replace("+30", "+20");
            }

            if (subTypeOverride !== undefined) {
                // Shallow clone of skill — safe for top-level edits

                // A Dragon Lord's breath (Lesser, Cone, Line, Comet) by its dragon type: the dump has the Materium one alone
                // (Physical, Bleeding). The game's plugins for each type ("Cone Breath - Order Plugin"...: aow4_diff_tools,
                // 2026-11-19) deal the same damage in their type's channel and inflict their type's status effect, at the
                // Materium one's chance (60% for the Lesser, 90% for the others), Order's Distracted 30 points lower and for 1
                // turn. Matched by the start of its slug: the old list named slugs the dump no longer has
                // ("limited_breath_ability_000003BD00002895"), so every type read as Materium; and Shadow's was Slowed
                const breathOf = {
                    AstralDragon: ["lightning", "Electrified", 0, 3],
                    ChaosDragon: ["fire", "Burning", 0, 3],
                    NatureDragon: ["blight", "Poisoned", 0, 3],
                    OrderDragon: ["spirit", "Distracted", -30, 1],
                    ShadowDragon: ["frost", "Chilled", 0, 3]
                }[subTypeOverride];
                const isBreath = /^(limited|cone|line|comet)_breath_ability/.test(skill.slug);

                if (isBreath && breathOf) {
                    const [channel, status, chanceDelta, turns] = breathOf;
                    skill.damage = (skill.damage || "").replaceAll("physical", channel);
                    if (skill.modifiers && skill.modifiers[0]) {
                        const chance = Number(((skill.modifiers[0].description || "").match(/(\d+)%/) || [])[1] || 0) + chanceDelta;
                        skill.modifiers[0].name = status;
                        skill.modifiers[0].description =
                            "Base " + chance + "% chance of inflicting " + status + " for " + turns + " <turn></turn> " + (turns === 1 ? "Turn" : "Turns") + ".";
                    }
                }

                return skill; // ✅ Return modified copy
            }

            return skill; // No subtype override, return original
        }
    }
}

function ReturnHeroSkillItself(lookup, resid) {
    for (let j = 0; j < jsonHeroSkills.length; j++) {
        if (lookup != null) {
            if (jsonHeroSkills[j].id == lookup) {
                return jsonHeroSkills[j];
            }
        }

        if (resid != undefined) {
            if (jsonHeroSkills[j].resid === resid) {
                return jsonHeroSkills[j];
            }
        }
    }
}

// a skill's abilities, one block each with a blank line between: a passive's text ends inside its line, so a <br> after
// it only ended that line, and the next passive's name stood against it (Nightsworn's Increased Upkeep under Night
// Creature), where an attack's card, a block, got the blank line
function GetSkillData(a, subtype) {
    if (!("abilities" in a)) return "";
    return a.abilities.map((ability) => "<div>" + GetAbilityInfo(ReturnSkillItself(ability.slug, subtype)).innerHTML + "</div>").join("<br>");
}

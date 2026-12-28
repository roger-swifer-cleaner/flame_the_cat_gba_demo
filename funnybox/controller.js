import PrintingText from "./printing_text.js";

const linktoDeadnet = "http://localhost:8000/"

const preloadAssets = []
preloadAssets.push(new Audio('./funnybox/rc/talk.ogg'))
preloadAssets.push(new Audio('./funnybox/rc/click.ogg'))
preloadImage("./funnybox/rc/spook.gif")
preloadImage("./funnybox/rc/spook.png")
preloadImage("./funnybox/rc/talk.png")
preloadImage("./funnybox/rc/cringemobile.png")
preloadImage("./funnybox/rc/nerves.png")
preloadImage("./funnybox/rc/smug_a_f.gif")
preloadImage("./funnybox/rc/what.png")

function preloadImage(img) {
    const ime = new Image();
    ime.src = img
    preloadAssets.push(img)
}

const badlinks = Array.from(document.getElementsByClassName("Bad-links"))
badlinks.forEach(element => { element.style.visibility = "hidden" });

function highlightLink(element) {
    element.style.visibility = "visible"
    element.classList.add("highlightLink");
}

const stage = document.getElementById("GameWindow")
const rc = document.createElement('img')
rc.src = "./funnybox/rc/sleep.gif"
rc.style.scale = "2 2";
rc.style.position = "absolute"
rc.style.left = "350px"
rc.style.top = "140px"


const interaction = document.createElement('img')
interaction.src = "./funnybox/rc/interaction.gif"
interaction.style.scale = "2 2";
interaction.style.position = "absolute"
interaction.style.left = "350px"
interaction.style.top = "100px"
interaction.style.visibility = "hidden";

stage.append(rc)
stage.append(interaction)

async function wait(seconds, freeze = 17) {
    if (typeof(seconds) == 'function') {
        while (!seconds()) {
            await new Promise((resolve => setTimeout(resolve,freeze) ))
        }
    } else {
        await new Promise((resolve => setTimeout(resolve,seconds*1000) ))
    }
}

let isinteractionavaliable = true
function main() {
    if (rc.matches(':hover') && isinteractionavaliable) {
        interaction.style.visibility = "visible";
    } else {
        interaction.style.visibility = "hidden";
    }
}

/**@type {HTMLDivElement} */
let textbox
let textbox_inner
/** @type {PrintingText}*/
let textprinter
function openTextbox() {
    textbox = document.createElement('div')
    textbox.className = "game-textbox-boarder"
    textbox.style.width = "300px";
    textbox.style.height = "70px";
    textbox.style.position = "absolute"
    textbox.style.left = "0px"
    textbox.style.top = "0px"
    textbox_inner = document.createElement('div')
    textbox.append(textbox_inner)
    stage.append(textbox)
}
async function talk(rawtext,extra) {
    textbox_inner.replaceChildren()
    textprinter = new PrintingText(rawtext,textbox_inner,extra || {})
    textprinter.sound.play('./funnybox/rc/click.ogg')
    textprinter.voice = './funnybox/rc/talk.ogg'
    textprinter.effectTypes["badlinks"] = (input) => {badlinks.forEach(element => highlightLink(element))}
    textprinter.effectTypes["deadnet"] = (input) => {highlightLink(document.getElementById("Deadnet-Link"))}
    await textprinter.printAll();
}

let tc = 0;
let cutscene = false
async function onTalk() {
    if (tc == 0) {
        openTextbox()
    }
    let rcbounce0 = 0.3
    wait( () => {
        rcbounce0 *= 0.7
        rc.style.scale = `${2 + rcbounce0} ${2 - rcbounce0}`
        if (rcbounce0 <= 0.0001) return true
    })
    if (!cutscene) {
        tc += 1
        cutscene = true
        //Hi. Can you imagine doing cutscenes in switch statements?.
        //I did it for Flame the Cat but yowza do i like async functions more for cutscenens
        switch (tc) {
            case 1:
                rc.src = "./funnybox/rc/spook.gif";
                await wait(3/12);
                let rcvel1 = 1
                let rcpos1 = 350
                rc.src = "./funnybox/rc/spook.png";
                wait( () => {
                    rcvel1 *= 0.92
                    rcpos1 += rcvel1;
                    rc.style.left = `${rcpos1}px`
                    interaction.style.left = `${rcpos1}px`
                    if (rcvel1 <= 0.01) return true
                })
                rc.style.top = "118px"
                interaction.style.top = "78px"
                await talk("Huh? Wha? How wa. oh."); break;
            case 2: 
                rc.src = "./funnybox/rc/cringemobile.png";
                await talk("Hi.");
                break;
            case 3:
                rc.src = "./funnybox/rc/talk.png";
                await talk("You probably already read it... and played it if you were clicking around. " +
                    "But I made this game in c from scratch in a month for a college course in fall 2025."); break;
            case 4:
                rc.src = "./funnybox/rc/nerves.png";
                await talk(
                    "This project kinda is the best past, present, and future GBA project in that course. " +
                    "Thanks to my obsession with making... game engines appearently. " + 
                    "And 5 million hours watching people explain retro game mechanics."); break;
            case 5: 
                await talk(
                    "Well. I did change it a little since - fixed some bugs and added some polish. " +
                    "I'm sure if you do some digging you'll find the original."); break;
            case 6: 
                rc.src = "./funnybox/rc/talk.png";
                await talk(
                    "If you're wondering about the concept itself. " +
                    "This game is the first real thing from my childhood world building project of like 10 years. "); break;
            case 7: 
                rc.src = "./funnybox/rc/talk.png";
                await talk( "Maybe I'll make a full version in godot or something after I figure out how being sane works again."); break;
            case 8: 
                rc.src = "./funnybox/rc/smug_a_f.gif";
                await talk(
                    "But knowing my history, I'll probably make a few more complicated hunks 'o junks from scratch " + 
                    "before I learn how to use a real game engine. I come from minecraft datapacks, overbaked code is my jam."); break;
            case 9: 
  
                await talk(
                    `Um. Since I have you... mind if you check out [link:${linktoDeadnet}][color:lightskyblue]this other game[color:reset][link:reset] I made for a class? [deadnet][wait:2]` +
                    "Its set in the same cat-ish universe and written infinitely worse."); break;
            case 10: 
                rc.src = "./funnybox/rc/nerves.png";
                await talk("... I never said I was good at writing."); break;
            case 11: 
                rc.src = "./funnybox/rc/what.png";
                await talk("What?"); break;
            case 12: 
                rc.src = "./funnybox/rc/what.png";
                await talk("Should I have more to say?"); break;
            case 13: 
                rc.src = "./funnybox/rc/cringemobile.png";
                await talk("Ok fine. I guess I have some other links you can explore as well. [badlinks][wait:2]" +
                    "I'm like... not active at all as of writing. But you can have your fun exploring I guess." ); break;
            case 14: 
                textbox.remove(); isinteractionavaliable = false;
                await wait(3);
                rc.src = "./funnybox/rc/what.png";
                break;
            default: textprinter.sound.play('./funnybox/rc/talk.ogg'); break;
        }
        cutscene = false
    } else {textprinter?.skipText()}
}
                    
rc.addEventListener("click", () => {onTalk()})

wait(main)

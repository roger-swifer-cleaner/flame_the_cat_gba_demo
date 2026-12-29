class TextSoundBuffer { 
    //Dang it. Had to recode this for phones.
    //And by recode, i mean - ask greater powers because im not in the market to learn javascript optimization rn.
    constructor() {
        this.context = new AudioContext()
        this.buffers = new Map();
    }

    async load(sound) {
        const response = await fetch(sound);
        const data = await response.arrayBuffer();
        const buffer = await this.context.decodeAudioData(data);
        this.buffers.set(sound, buffer);
    }

    async play(sound) {
        if (this.context.state === "suspended") {
            await this.context.resume();
        }
        const buffer = this.buffers.get(sound);
        if (!buffer) return;

        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.connect(this.context.destination);
        source.start();
    }
}
const soundBuffer = new TextSoundBuffer()
class PrintingText{
    constructor(rawtext, parent, extra) {
        //Optional Pieces:
        this.sound = soundBuffer
        if (extra.inputs) {this.inputs = extra.inputs}
        this.voice = extra.voice
        this.event = extra.event

        this.rawtext = rawtext //Text to interpret
        /**@type {HTMLDivElement} */
        this.parent = parent //parent div
        this.speed = 0.04 // Used by parent to delay text printing
        this.isPrinting = true
        this.reader_pos = 0
        this.currentLine //Current writing element, in case of custom text effects
        this.currentdiv
        this.autoLineBreak = true
        this.currentAttributes = {}
        this.currentStyle = {}
        this.classStyle
        this._waitsave
        this._next
        this._instant
        this._noskip
        this._hangingindent = false; //For * very specifically. 
        this._effectClass = false; //For Shake and wave
        this._effectClassIsPerLetter = false; //For Shake and wave
        this._skipLetterProcess = false; //Split processing of advanced effects
        this._lineWrapper

        this.scb = {
            '\n': () => { //Line Break
                const br = document.createElement('br')
                this.parent.append(br)
                if (this._hangingindent) { this.newLine(); this.currentLine.textContent = '  ' }
                this.newLine()
            },
            '*': () => {//well dang. this has an indent function.
                this.currentLine.textContent += '*'
                this._hangingindent = true
            },
            '[': () => this.getBrackets(),
        }
        this.freeze_times = {
            ',': 3,
            '.': 6,
            '!': 6,
            '?': 6,
        }
        this.effectTypes = {
            "color": (input) => {
                    if (input == "reset") {
                        delete this.currentStyle.color;
                        delete this.currentStyle["--text-color"];
                        this.newLine();
                    } else {
                        this.currentStyle.color = input;
                        this.currentStyle["--text-color"] = input;
                        this.newLine();
                    }
                },
            "font": (input) => {
                if (input == "reset") {delete this.currentStyle.font; this.newLine();}
                else {this.currentStyle.font = input; this.newLine();}
                },
            "style": (input) => {this.classStyle = input;},
            "shake": (input) => {
                if (input == "0") {this._effectClass = false; this._effectClassIsPerLetter = false; this.newLine();}
                else {this._effectClass = "shake"; this._effectClassIsPerLetter = true; this.newLine();}
            },
            "wave": (input) => {
                if (input == "0") {
                    this._effectClass = false;
                    this._effectClassIsPerLetter = false;
                    this.newLine();
                    delete this.currentStyle["--wave-m"]
                } else {
                    this._effectClass = "wave";
                    this._effectClassIsPerLetter = true;
                    this.newLine();
                    this.currentStyle["--wave-m"] = input+"px"
                }
            },
            "image": (input) => {},
            "link": (input) => {
                if (input == "reset") {this._lineWrapper = undefined; this.newLine(); return}
                this._lineWrapper = document.createElement("a")
                this._lineWrapper.href = input;
                this.parent.append(this._lineWrapper)
                this.newLine();
            },
            "indent": (input) => {
                if (input == "reset") {delete this.currentStyle["text-indent"]; this.newLine();}
                else {this.currentStyle["text-indent"] = input; this.newLine();}
            },
            "wait": (input) => { if (this.skip) {return} else {this.wait(+input)}},
            "noskip": (input) => {this._noskip = true;},
            "next": (input) => {this._next = true;},
            "instant": (input) => {},
            "stopinstant": (input) => {},
            "speed": (input) => {this.speed = 0.04 / (+input);},
            "voice": (input) => {this.voice = input;},
            "sound": (input) => {}
        }
    }

    getBrackets() {
        const end = this.rawtext.indexOf("]",this.reader_pos)
        const actionText = this.rawtext.slice(this.reader_pos + 1,end)
        const split = actionText.split(":")
        const action = split[0]
        const input = split.length>1?split[1]:'reset'
        this.addEffect(action,input);
        this.reader_pos = end
    }

    setEffects(effectObject) {
        for (let k of Object.keys(effectObject)) {
            this.addEffect(k,effectObject[k])
        }
    }

    addEffect(action, input) {
        if (this.effectTypes[action]) {
            this.effectTypes[action](input)
        }
    }

    _parseStyleObject() {
        const keys = Object.keys(this.currentStyle)
        let stylestr = ""
        for (let i in keys) {
            stylestr += `${keys[i]}:${this.currentStyle[keys[i]]};`
        }
        return stylestr
    }

    newLine() {
        this.currentLine = document.createElement('span')
        this.currentLine.style.display = 'inline-block'
        this.currentLine.style.whiteSpace = 'pre'
        Object.assign(this.currentLine, this.currentAttributes) //Some stack exchange wizardry i guess
        if (this._effectClass || this.classStyle) {
            this.currentLine.className = (this._effectClass || "") + " " + (this.classStyle || "");
        }
        this.currentLine.style = this._parseStyleObject()
        if (this._lineWrapper) {
            this._lineWrapper.append(this.currentLine)
        } else { this.parent.append(this.currentLine) }
        
    }
    
    wait(time) {
        this._waitsave = this.speed
        this.speed = time
    }
    shouldBreakBeforeNextWord() {
        // Find the next word: copy read position and consume text again
        let end = this.reader_pos + 1;
        let start = this.reader_pos; //for slicing out in-text functions
        let okyeahthatsenoughfucntion = false
        let keepChecking = this.rawtext[end] !== ' '
        while ( keepChecking && end < this.rawtext.length) {
            if ( this.rawtext[end] == '[') {
                if (okyeahthatsenoughfucntion) {
                    keepChecking = false
                } else {
                    const lin = this.rawtext.indexOf("]",end); start = lin+1; end = start; okyeahthatsenoughfucntion = true;
                    end++
                }
            } else {
                if ( this.rawtext[end] == ' ') {keepChecking = false}
                end++
            }
        }
        // while ( end < this.rawtext.length && this.rawtext[end] !== ' ' ) {end++}
        const nextWord = this.rawtext.slice(start, end)

        if (!nextWord) return false //in case there isn't anything

        const rectA = this.parent.getBoundingClientRect()
        const rectB = this.currentLine.getBoundingClientRect()

        const newword = document.createElement('span')
        newword.textContent = "-" + nextWord
        this.parent.append(newword)
        const rectC = newword.getBoundingClientRect()
        newword.remove();

        return rectB.x + rectB.width + rectC.width > rectA.x + rectA.width
    }
    
    
    print(disableVoice) {
        if (this._waitsave) {
            this.speed = this._waitsave
            delete this._waitsave
        }

        if (!this.currentLine) {
            this.newLine()
        }
        if (this.reader_pos >= this.rawtext.length) {
            this.isPrinting = false
            return false
        }
        const char = this.rawtext.charAt(this.reader_pos)
        if (this.scb[char]) {
            this.scb[char]();
            this._skipLetterProcess = true
        }
        if (this.freeze_times[char]) {
            this.wait(this.speed * this.freeze_times[char])
        }

        //On a space? Check next word!
        if ( this.autoLineBreak && char === ' ' ) {
            // Can sometimes create empty spans... but thats if there are like 50 different effectss
            if (this.shouldBreakBeforeNextWord()) {
                const br = document.createElement('br')
                this.parent.append(br)
                if (this._hangingindent) {
                    this.newLine()
                    this.currentLine.textContent = '  '
                }
                this.newLine()
                // Consume the space without printing it.
                this.reader_pos++
                return false
            }
        }

        if (!this._skipLetterProcess && char != ' ' && this.voice) {
            this.sound.play(this.voice)
        }

        if (!this._skipLetterProcess) {
            this.currentLine.textContent += this.rawtext.charAt(this.reader_pos)
            if (this._effectClass && this._effectClassIsPerLetter) {
                this.newLine()
            }
        } else { this._skipLetterProcess = false }

        this.reader_pos++
        return 
    }

    skipText() {
        this.skip = true;
    }

    async printAll() {
        while (this.isPrinting) {
            this.print()
            if (this.skip || !this._noskip && (this.inputs && this.inputs.isPressed('cancel'))) {
                this.voice = undefined
                this.skip = false;
                while (this.isPrinting) {this.print();}
            } else {
                await new Promise((resolve => setTimeout(resolve,1000*
                    (!this._noskip && (this.inputs && this.inputs.isDown('confirm')) ? this.speed/2 : this.speed)
                ) ))
            }
        }
        return
    }
}

let badlinks
let stage
let rc
let interaction
const linktoDeadnet = ""

const preloadAssets = []
preloadImage("./funnybox/rc/spook.gif")
preloadImage("./funnybox/rc/spook.png")
preloadImage("./funnybox/rc/talk.png")
preloadImage("./funnybox/rc/cringemobile.png")
preloadImage("./funnybox/rc/nerves.png")
preloadImage("./funnybox/rc/smug_a_f.gif")
preloadImage("./funnybox/rc/what.png")
soundBuffer.load('./funnybox/rc/talk.ogg')
soundBuffer.load('./funnybox/rc/click.ogg')

function preloadImage(img) {
    const ime = new Image();
    ime.src = img
    preloadAssets.push(img)
}



function highlightLink(element) {
    element.style.visibility = "visible"
    element.classList.add("highlightLink");
}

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
                await talk("Wait... is the link broken? [wait:1]Oh, I see. I might have to spend a lot of time remaking it, because p5play has some wierd licencing stuff that I'd rather not deal with."); break;
                // p5play prohibits use in classes and computer science specifically (... I used it because we had to use p5js and i didn't want to code collision)
                // p5play requires usage of its loading screen (kinda ruins the vibe you know?)
            case 11: 
                rc.src = "./funnybox/rc/cringemobile.png";
                await talk("that sucks"); 
                break;
            case 12: textbox.remove(); textprinter.sound.play('./funnybox/rc/talk.ogg'); break;
            case 14: 
                openTextbox();
                rc.src = "./funnybox/rc/what.png"; "./funnybox/rc/what.png";
                await talk("What?"); break;
            case 15: 
                rc.src = "./funnybox/rc/what.png";
                await talk("Should I have more to say?"); break;
            case 16: 
                rc.src = "./funnybox/rc/cringemobile.png";
                await talk("Ok fine. I guess I have some other links you can explore as well. [badlinks][wait:1]" +
                    "I'm like... not active at all as of writing. But you can have your fun exploring I guess." ); break;
            case 17: 
                textbox.remove(); isinteractionavaliable = false;
                await wait(3);
                rc.src = "./funnybox/rc/what.png";
                break;
            default: textprinter.sound.play('./funnybox/rc/talk.ogg'); break;
        }
        cutscene = false
    } else {textprinter?.skipText()}
}


window.onload=function() {
    badlinks = Array.from(document.getElementsByClassName("Bad-links"))
    badlinks.forEach(element => { element.style.visibility = "hidden" });

    stage = document.getElementById("GameWindow")
    rc = document.createElement('img')
    interaction = document.createElement('img')
    rc.src = "./funnybox/rc/sleep.gif"
    rc.style.scale = "2 2";
    rc.style.position = "absolute"
    rc.style.left = "350px"
    rc.style.top = "140px"

    rc.addEventListener("mouseenter", () => {
        if (isinteractionavaliable) {
            interaction.style.visibility = "visible";
        }
    });

    rc.addEventListener("mouseleave", () => {
        interaction.style.visibility = "hidden";
    });

    interaction.src = "./funnybox/rc/interaction.gif"
    interaction.style.scale = "2 2";
    interaction.style.position = "absolute"
    interaction.style.left = "350px"
    interaction.style.top = "100px"
    interaction.style.visibility = "hidden";

    stage.append(rc)
    stage.append(interaction)

    rc.addEventListener("click", () => {onTalk()})
}



class TextSoundBuffer {
    constructor() {
        this.soundBuffer = []
    }

    play(sound) {
        const au = new Audio(sound)
        au.play()
        this.soundBuffer.push(au)
        this.soundBuffer = this.soundBuffer.filter( (aud) => {return aud.ended==false})
    }
}

export default class PrintingText{
    constructor(rawtext, parent, extra) {
        //Optional Pieces:
        this.sound = new TextSoundBuffer()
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
            "wait": (input) => {this.wait(+input)},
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

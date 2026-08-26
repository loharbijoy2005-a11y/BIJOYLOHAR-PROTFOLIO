import * as THREE from 'three/webgpu'

const text = `
██████╗ ██╗     ██████╗  ██████╗ ██╗   ██╗
██╔══██╗██║    ██╔═══██╗██╔═══██╗╚██╗ ██╔╝
██████╔╝██║    ██║   ██║██║   ██║ ╚████╔╝ 
██╔══██╗██║    ██║   ██║██║   ██║  ╚██╔╝  
██████╔╝██║    ╚██████╔╝╚██████╔╝   ██║   
╚═════╝ ╚═╝     ╚═════╝  ╚═════╝    ╚═╝   
                                          
██╗      ██████╗ ██╗  ██╗ █████╗ ██████╗  
██║     ██╔═══██╗██║  ██║██╔══██╗██╔══██╗ 
██║     ██║   ██║███████║███████║██████╔╝ 
██║     ██║   ██║██╔══██║██╔══██║██╔══██╗ 
███████╗╚██████╔╝██║  ██║██║  ██║██║  ██║ 
╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ 

╔═ Intro ═══════════════╗
║ Thank you for visiting my portfolio, you sneaky developer!
║ If you are curious about the stack and how I built this project, here’s everything you need to know.
╚═══════════════════════╝

╔═ Socials ═══════════════╗
║ Website        ⇒ https://shadowarrow.in
║ Mail           ⇒ loharbijoy2005@gmail.com
║ GitHub         ⇒ https://github.com/loharbijoy2005-a11y
║ LinkedIn       ⇒ https://www.linkedin.com/in/bijoy-lohar
╚═══════════════════════╝

╔═ Debug ═══════════════╗
║ You can access the debug mode by adding #debug at the end of the URL and reloading.
║ Press [V] to toggle the free camera.
╚═══════════════════════╝

╔═ Three.js ════════════╗
║ Three.js is the library I’m using to render this 3D world (release: ${THREE.REVISION})
║ https://threejs.org/
║ It was created by mr.doob (https://x.com/mrdoob, https://github.com/mrdoob),
║ followed by hundreds of awesome developers,
║ one of which being Sunag (https://x.com/sea3dformat, https://github.com/sunag) who added TSL,
║ enabling the use of both WebGL and WebGPU, making this portfolio possible.
╚═══════════════════════╝

╔═ Some more links ═════╗
║ Rapier (Physics library)  ⇒ https://rapier.rs/
║ Howler.js (Audio library) ⇒ https://howlerjs.com/
║ Amatic SC (Fonts)         ⇒ https://fonts.google.com/specimen/Amatic+SC
║ Nunito (Fonts).           ⇒ https://fonts.google.com/specimen/Nunito?query=Nunito
╚═══════════════════════╝
`
let finalText = ''
let finalStyles = []
const stylesSet = {
    letter: 'color: #ffffff; font: 400 1em monospace;',
    pipe: 'color: #D66FFF; font: 400 1em monospace;',
}
let currentStyle = null
for(let i = 0; i < text.length; i++)
{
    const char = text[i]

    const style = char.match(/[╔║═╗╚╝╔╝]/) ? 'pipe' : 'letter'
    if(style !== currentStyle)
    {
        currentStyle = style
        finalText += '%c'

        finalStyles.push(stylesSet[currentStyle])
    }
    finalText += char
}

export default [finalText, ...finalStyles]
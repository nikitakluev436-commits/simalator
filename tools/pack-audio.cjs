// Optional authoring step. Static hosting reads MP3s directly. Local launches use this bank.
const fs=require('node:fs'),dir=__dirname+'/../sfx/',data={};
for(const f of fs.readdirSync(dir).sort()){
 if(!/^[a-z_][a-z0-9_]*\.mp3$/.test(f)||['music.mp3','reveal.mp3','token_found.mp3'].includes(f)) continue;
 data[f.slice(0,-4)]=fs.readFileSync(dir+f).toString('base64');
}
fs.writeFileSync(dir+'offline.js','window.Resonance?.install('+JSON.stringify(data)+');\n');
console.log(Object.keys(data).length+' MP3s in the local audio bank');

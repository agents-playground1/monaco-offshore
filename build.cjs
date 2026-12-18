const fs=require('fs'),esbuild=require('esbuild')
let script=esbuild.buildSync({entryPoints:['game.js'],bundle:true,minify:true,write:false,legalComments:'inline'}).outputFiles[0].text
fs.writeFileSync('Monaco.html',fs.readFileSync('shell.html','utf8').replace('/*BUNDLE*/',()=>script).replace('</html>',()=>'<!-- '+fs.readFileSync('node_modules/three/LICENSE','utf8')+' -->\n</html>'))

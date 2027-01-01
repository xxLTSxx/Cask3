const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict')
const read = p => fs.readFileSync(p,'utf8').replaceAll('\r','')
const base = new URL(process.env.BASE_URL || 'https://USERNAME.github.io/Cask3/').href.replace(/\/$/,'')
const version = read('control').match(/^Version:\s*(\S+)/m)[1].split('+')[0]+'.'+(process.env.GITHUB_RUN_NUMBER || '1')
const id = read('control').match(/^Package:\s*(\S+)/m)[1]
const titles = [...read('cask3prefs/Resources/RuRoot.plist').matchAll(/<key>validTitles<\/key>\s*<array>([\s\S]*?)<\/array>/g)].map(m=>[...m[1].matchAll(/<string>(.*?)<\/string>/g)].map(x=>x[1]))
assert.deepEqual(titles.map(a=>a.length),[16,10])
const meta = {id,name:'Cask 3',version,author:'Ryan Nair · адаптация для jinsb',section:'Интерфейс',app:'com.apple.Preferences',description:'Анимации строк UITableView в «Настройках». Экспериментальная версия для jinsb.'}
const body = {...meta,prefs:[
  {key:'style',title:'Анимация',kind:'choice',default:titles[0][11],options:titles[0]},
  {key:'duration',title:'Длительность',kind:'choice',default:titles[1][4],options:titles[1]},
  {key:'animateAlways',title:'При загрузке списка',kind:'switch',default:false}
],script:read('jinsb/tweak.js')}
const repo = {name:'Cask 3 RU',description:'Анимации списков для jinsb',icon:base+'/icon.png'}
const rel = 'packages/'+id+'-'+version+'.json'
const json = x => JSON.stringify(x,null,2)+'\n'
const data = json(body)
fs.mkdirSync('public/packages',{recursive:true})
fs.copyFileSync('cask3prefs/Resources/icon@3x.png','public/icon.png')
fs.copyFileSync('LICENSE','public/LICENSE')
fs.writeFileSync('public/'+rel,data)
const entry = {...meta,file:base+'/'+rel,sha256:crypto.createHash('sha256').update(data).digest('hex')}
fs.writeFileSync('public/stable.json',json({...repo,packages:[{...entry,prefs:body.prefs,script:body.script}]}))
fs.writeFileSync('public/repo.json',json({...repo,packages:[{...entry,file:rel}]}))
assert.equal(JSON.parse(read('public/stable.json')).packages[0].script,body.script)

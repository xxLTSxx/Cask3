const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict')
const read = p => fs.readFileSync(p,'utf8').replaceAll('\r','')
const base = new URL(process.env.BASE_URL || 'https://xxltsxx.github.io/Cask3/').href.replace(/\/$/,'')
const version = read('control').match(/^Version:\s*(\S+)/m)[1].split('+')[0]+'.'+(process.env.GITHUB_RUN_NUMBER || '1')+'.'+(process.env.GITHUB_RUN_ATTEMPT || '1')
const prefix = read('control').match(/^Package:\s*(\S+)/m)[1]
const titles = [...read('cask3prefs/Resources/RuRoot.plist').matchAll(/<key>validTitles<\/key>\s*<array>([\s\S]*?)<\/array>/g)].map(m=>[...m[1].matchAll(/<string>(.*?)<\/string>/g)].map(x=>x[1]))
assert.deepEqual(titles.map(a=>a.length),[16,10])
const prefs = [
  {key:'style',title:'Анимация',kind:'choice',default:titles[0][11],options:titles[0]},
  {key:'duration',title:'Длительность',kind:'choice',default:titles[1][4],options:titles[1]},
  {key:'animateAlways',title:'При загрузке списка',kind:'switch',default:false}
]
const script = read('jinsb/tweak.js')
assert.deepEqual(new Set([...script.matchAll(/\bpref\(['"]([^'"]+)['"]\)/g)].map(m=>m[1])),new Set(prefs.map(p=>p.key)))
const raw = process.env.CASK_APPS?.trim() || read('jinsb/apps.json').trim()
const apps = raw.startsWith('[') || raw.startsWith('"') ? [].concat(JSON.parse(raw)) : raw.split(',')
assert(apps.length)
const seen = new Set()
for (const app of apps) {
  assert(typeof app === 'string' && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(app.trim()) && !/^com\.apple(?:\.|$)/i.test(app.trim()),'Недопустимый bundle id: '+app)
  assert(!seen.has(app.trim().toLowerCase()),'Повтор цели')
  seen.add(app.trim().toLowerCase())
}
const json = x => JSON.stringify(x,null,2)+'\n'
const hash = data => crypto.createHash('sha256').update(data).digest('hex')
const repo = {name:'Cask 3 RU',description:'Анимации UITableView для выбранных приложений',icon:base+'/icon.png'}
const names = {'ph.telegra.Telegraph':'Telegram','net.whatsapp.WhatsApp':'WhatsApp','org.whispersystems.signal':'Signal'}
fs.mkdirSync('public/packages',{recursive:true})
fs.copyFileSync('cask3prefs/Resources/icon@3x.png','public/icon.png')
fs.copyFileSync('LICENSE','public/LICENSE')
const packages = [], inline = []
for(const target of apps) {
  const app = target.trim()
  const id = prefix+'.'+hash(app).slice(0,16)
  const meta = {id,app,name:'Cask 3 · '+(names[app]||app),version,author:'Ryan Nair · адаптация для jinsb',section:'Интерфейс',icon:repo.icon,description:'Анимации строк UITableView в '+app+'. Другие виды списков не поддерживаются.'}
  const body = {...meta,prefs,script}
  const data = json(body)
  const rel = 'packages/'+id+'-'+version+'.json'
  fs.writeFileSync('public/'+rel,data)
  const entry = {...meta,file:base+'/'+rel,sha256:hash(data)}
  packages.push(entry)
  inline.push({...entry,prefs,script})
}
fs.writeFileSync('public/stable.json',json({...repo,packages:inline}))
fs.writeFileSync('public/repo.json',json({...repo,packages}))
console.log(base+'/stable.json',version,packages.map(p=>p.app))

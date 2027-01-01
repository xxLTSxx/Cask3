const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto')
const base = new URL(process.env.BASE_URL || 'https://xxltsxx.github.io/Cask3/').href.replace(/\/$/,'')+'/'
const live = process.argv.includes('--live')
async function get(url) {
  assert(url.startsWith(base),url)
  if (!live) return fs.readFileSync('public/'+url.slice(base.length))
  const response = await fetch(url+'?check='+Date.now(),{signal:AbortSignal.timeout(15000)})
  assert(response.ok,response.status+' '+url)
  return Buffer.from(await response.arrayBuffer())
}
async function check(){
  const stable = JSON.parse(await get(base+'stable.json'))
  const repo = JSON.parse(await get(base+'repo.json'))
  assert.deepEqual(stable,require('../public/stable.json'))
  assert.deepEqual(repo,require('../public/repo.json'))
  assert.equal(stable.packages.length,repo.packages.length)
  assert.equal(new Set(repo.packages.map(p=>p.id)).size,repo.packages.length)
  assert.equal((await get(stable.icon)).subarray(1,4).toString(),'PNG')
  for(const [i,p] of repo.packages.entries()){
    const data = await get(p.file)
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'),p.sha256)
    const body = JSON.parse(data)
    assert.equal(body.icon,stable.icon)
    assert.equal(body.app,p.app)
    assert.equal(p.icon,stable.icon)
    assert.deepEqual({...body,...p},stable.packages[i])
    assert(body.script && !/^com\.apple\./i.test(p.app))
    console.log('OK',p.app,p.file)
  }
}
check().catch(e=>{ console.error(e.message.slice(0,350)); process.exitCode=1 })

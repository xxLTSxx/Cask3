// Cask 3 adaptation for jinsb, Apache-2.0. Public UIKit lifecycle only.
const key = 'com.ryannair05.cask3.effect', tag = 198630125
function clearCell(cell) {
  cell.layer().removeAnimationForKey_(key)
  const tint = cell.viewWithTag_(tag)
  if (tint && tint.accessibilityIdentifier() === key) tint.removeFromSuperview()
}
function run(cell) {
  if (!cell.window()) return
  let table = cell.superview()
  for (let n=0; table && n<16; n++) {
    if (table.isKindOfClass_(cls('UITableView'))) break
    table = table.superview()
  }
  if (!table || !table.isKindOfClass_(cls('UITableView'))) return
  if (!pref('animateAlways') && !table.isDragging() && !table.isDecelerating()) return
  const style = pref('style'), seconds = (parseInt(pref('duration'),10) || 500)/1000
  const effects = {
    'Плавное появление':['opacity',[0,1]],
    'Переворот':['transform.rotation.x',[3.14,0]],
    'Отскок':['transform.scale.x',[0.01,1.15,0.93,1]],
    'Помехи':['transform.scale',[0.3,1.18,0.65,1.08,1]],
    'Спираль':['transform.rotation.y',[3.14,0]],
    'Поворот':['transform.rotation.z',[1.57,0]],
    'Масштабирование':['transform.scale',[5,1]],
    'Падение':['transform.translation.y',[-150,0]],
    'Растяжение':['transform.scale.x',[0.01,1]],
    'Сдвиг':['transform.translation.x',[cell.bounds()[2],0]],
    'Тряска':['transform.translation.x',[0,10,-10,10,-5,5,-5,0]],
    'Раскачивание':['transform.translation.x',[0,40,-50,30,0]],
    'Подрагивание':['transform.rotation.z',[0,-0.075,0.075,-0.075,0.075,0]]
  }
  let layer = cell.layer(), spec = effects[style]
  if (style === 'Цвет' || style === 'Постоянный цвет') {
    const tint = cls('UIView').alloc().initWithFrame_(cell.bounds())
    tint.setUserInteractionEnabled_(false)
    tint.setTag_(tag)
    tint.setAccessibilityIdentifier_(key)
    tint.setBackgroundColor_(cls('UIColor').colorWithRed_green_blue_alpha_(Math.random(),Math.random(),Math.random(),0.32))
    tint.setAlpha_(0)
    cell.addSubview_(tint)
    layer = tint.layer()
    spec = ['opacity',[1,0]]
  }
  if (!spec) return
  const a = cls('CAKeyframeAnimation').animationWithKeyPath_(spec[0])
  a.setValues_(spec[1])
  a.setDuration_(seconds)
  if (style === 'Постоянный цвет') {
    a.setAutoreverses_(true)
    a.setRepeatCount_(100000)
  }
  layer.addAnimation_forKey_(a,key)
}
hook('UITableViewCell','didMoveToWindow',(cell,orig)=>{
  orig()
  clearCell(cell)
  run(cell)
})
hook('UITableViewCell','prepareForReuse',(cell,orig)=>{
  clearCell(cell)
  orig()
})
function resetCells() {
  for (const cell of views('UITableViewCell')) clearCell(cell)
}
onPrefs(resetCells)
onSwitch(on=>{ if (!on) resetCells() })

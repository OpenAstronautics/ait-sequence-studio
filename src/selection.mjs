// Identity and keyboard selection are independent of editor focus and batch inclusion.
export function emptySelection() { return { ids: new Set(), pivot: null } }
export function selectOne(previous, key, order, {toggle=false, range=false}={}) {
  if (range && previous.pivot!=null && order.includes(previous.pivot) && order.includes(key)) {
    const i=order.indexOf(previous.pivot), j=order.indexOf(key)
    const ids=new Set(toggle ? previous.ids : [])
    for (const value of order.slice(Math.min(i,j),Math.max(i,j)+1)) ids.add(value)
    return {ids,pivot:previous.pivot}
  }
  const ids=new Set(toggle ? previous.ids : [])
  if (toggle && ids.has(key)) ids.delete(key)
  else ids.add(key)
  return {ids,pivot:key}
}
export function selectGroup(previous, keys) {
  const ids=new Set(previous.ids), remove=keys.every(key=>ids.has(key))
  for (const key of keys) remove?ids.delete(key):ids.add(key)
  return {ids,pivot:keys[0]??null}
}
export function groupState(set, keys) {
  const count=keys.filter(k=>set.has(k)).length
  return count===0?'none':count===keys.length?'all':'mixed'
}

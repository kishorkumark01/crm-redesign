export const phn = (v) => {
  let d = String(v).replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2)
  else if (d.length === 11 && d[0] === '0') d = d.slice(1)
  return /^[6-9]\d{9}$/.test(d) ? d : null
}
export const eml = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
export const nz = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

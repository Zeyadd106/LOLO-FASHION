import fs from 'fs'
import path from 'path'

const files = []
function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f)
    const s = fs.statSync(p)
    if (s.isDirectory()) {
      if (!p.includes('admin')) walk(p)
    } else if (/\.tsx?$/.test(f)) files.push(p)
  }
}
walk('src')

const map = [
  ['amber-300', 'dusty'],
  ['amber-400', 'dusty'],
  ['amber-500', 'rosewood'],
  ['amber-100', 'roselight'],
  ['orange-500', 'rosewood'],
  ['orange-100', 'roselight'],
  ['orange-600', 'rosewood'],
  ['orange-200', 'rosewood'],
  ['bg-black', 'bg-brand'],
]

let touched = 0
for (const f of files) {
  let c = fs.readFileSync(f, 'utf8')
  const o = c
  for (const [a, b] of map) c = c.split(a).join(b)
  if (c !== o) {
    fs.writeFileSync(f, c)
    touched++
    console.log(f)
  }
}
console.log('touched', touched)

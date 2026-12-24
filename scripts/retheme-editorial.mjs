import fs from 'fs'
import path from 'path'

const files = []
function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f)
    const s = fs.statSync(p)
    if (s.isDirectory()) {
      if (!p.includes('admin')) walk(p)
    } else if (/\.tsx$/.test(f)) files.push(p)
  }
}
walk('src')

// Editorial direction: sharp image/card geometry, keep pills & small radii.
const map = [
  ['rounded-[2rem]', 'rounded-none'],
  ['rounded-[1.75rem]', 'rounded-none'],
  ['rounded-[1.5rem]', 'rounded-none'],
  ['rounded-3xl', 'rounded-none'],
  ['rounded-2xl', 'rounded-none'],
  ['rounded-xl', 'rounded-none'],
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

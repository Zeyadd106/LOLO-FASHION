// Responsive audit via Chrome DevTools Protocol — no dependencies (Node 22+).
// Usage: node responsive-audit.mjs [baseUrl]
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://localhost:3000'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = join(process.cwd(), 'scripts', 'audit-shots')
mkdirSync(OUT, { recursive: true })

const VIEWPORTS = [
  { name: '320', width: 320, height: 640 },
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
]

const ROUTES = [
  '/', '/shop', '/categories', '/collections', '/size-guide', '/about',
  '/contact', '/track', '/wishlist', '/returns', '/search?q=dress',
  '/cart', '/checkout', '/confirmation',
  '/product', // resolved below to a real slug
  '/admin/login',
]

const ADMIN_ROUTES = process.env.SKIP_ADMIN
  ? []
  : ['/admin/dashboard', '/admin/orders', '/admin/orders/1', '/admin/products', '/admin/products/new', '/admin/categories', '/admin/inventory', '/admin/vouchers', '/admin/settings']

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getWsUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9223/json/version')
      const data = await res.json()
      return data.webSocketDebuggerUrl
    } catch { await sleep(500) }
  }
  throw new Error('Chrome CDP not reachable')
}

let msgId = 0
const pending = new Map()
let ws
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++msgId
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params, sessionId }))
  })
}

async function evaluate(sessionId, expression) {
  const r = await send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true,
  }, sessionId)
  if (r.exceptionDetails) return { error: r.exceptionDetails.text }
  return r.result?.value
}

const OVERFLOW_JS = `(() => {
  const de = document.documentElement
  const cw = de.clientWidth
  const overflowX = de.scrollWidth - cw
  const offenders = []
  const all = [...document.querySelectorAll('body *')]
  const isBad = (el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && (r.right > cw + 1 || r.left < -1)
  }
  const badSet = new Set(all.filter(isBad))
  if (overflowX > 1) {
    // keep only leaf offenders that are NOT clipped by an overflow container
    for (const el of badSet) {
      let hasBadChild = false
      for (const child of el.children) {
        if (badSet.has(child)) { hasBadChild = true; break }
      }
      if (hasBadChild) continue
      let p = el.parentElement, clipped = false
      while (p && p !== document.body && p !== de) {
        const ox = getComputedStyle(p).overflowX
        if (ox === 'hidden' || ox === 'clip' || ox === 'scroll' || ox === 'auto') { clipped = true; break }
        p = p.parentElement
      }
      if (clipped) continue
      const cls = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 100)
      const r = el.getBoundingClientRect()
      offenders.push(el.tagName.toLowerCase() + (el.id ? '#'+el.id : '') + (cls ? '.' + cls.split(' ').filter(Boolean).slice(0,5).join('.') : '') + ' right=' + Math.round(r.right) + ' left=' + Math.round(r.left) + ' w=' + Math.round(r.width))
      if (offenders.length >= 8) break
    }
  }
  return { overflowX, scrollW: de.scrollWidth, clientW: cw, innerW: window.innerWidth, bad: offenders, title: document.title }
})()`

async function main() {
  const profile = mkdtempSync(join(tmpdir(), 'cdp-'))
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=9223',
    `--user-data-dir=${profile}`, '--hide-scrollbars',
    '--force-device-scale-factor=1', 'about:blank',
  ], { stdio: 'ignore' })

  try {
    const browserWs = await getWsUrl()
    ws = new WebSocket(browserWs)
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
      }
    }

    // find a real product slug
    let productPath = '/product'
    try {
      const res = await fetch(`${BASE}/api/products`)
      const products = await res.json()
      const p = Array.isArray(products) ? products.find((x) => x.slug) : null
      if (p) productPath = `/product/${p.slug}`
    } catch {}

    // admin login → capture session cookies
    const adminCookies = []
    try {
      const login = await fetch(`${BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@lolofashion.com', password: process.env.ADMIN_PASSWORD ?? 'admin123' }),
      })
      for (const c of login.headers.getSetCookie()) {
        const [pair] = c.split(';')
        const idx = pair.indexOf('=')
        adminCookies.push({ name: pair.slice(0, idx), value: pair.slice(idx + 1), domain: 'localhost', path: '/' })
      }
      console.log('admin login:', login.status, adminCookies.map((c) => c.name).join(','))
    } catch (e) { console.log('admin login failed:', e.message) }

    const routes = [...ROUTES.map((r) => (r === '/product' ? productPath : r)), ...ADMIN_ROUTES]
    const results = []

    for (const vp of VIEWPORTS) {
      // one target per viewport
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
      await send('Page.enable', {}, sessionId)
      await send('Runtime.enable', {}, sessionId)
      await send('Network.enable', {}, sessionId)
      for (const c of adminCookies) {
        await send('Network.setCookie', { ...c, url: BASE }, sessionId)
      }
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: false,
      }, sessionId)

      for (const route of routes) {
        await send('Page.navigate', { url: `${BASE}${route}` }, sessionId)
        await sleep(route === '/' ? 4500 : 3000) // allow intro anim + data fetch
        const check = await evaluate(sessionId, OVERFLOW_JS)
        const slug = route.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || '_home'
        const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId)
        writeFileSync(join(OUT, `${vp.name}${slug}.png`), Buffer.from(shot.data, 'base64'))
        results.push({ viewport: vp.name, route, ...check })
        console.log(`${vp.name.padEnd(5)} ${route.padEnd(28)} overflow=${check?.overflowX ?? '?'} ${check?.bad?.length ? 'OFFENDERS: ' + check.bad.join(' | ') : ''}`)
      }
      await send('Target.closeTarget', { targetId })
    }

    writeFileSync(join(OUT, 'results.json'), JSON.stringify(results, null, 2))
    const overflows = results.filter((r) => (r.overflowX ?? 0) > 1)
    console.log(`\nDone. ${overflows.length} viewport/route combos with horizontal overflow. Shots in ${OUT}`)
  } finally {
    chrome.kill()
  }
}

main().catch((e) => { console.error(e); process.exit(1) })

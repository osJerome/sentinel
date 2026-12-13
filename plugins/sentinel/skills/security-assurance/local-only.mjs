// Playwright guard for sentinel:verify: the page can reach loopback hosts only, and can only read unless
// SENTINEL_WRITES=1 (the owner confirmed the local data is test data).
//   import { guard } from './local-only.mjs'; await guard(page)   // before the first goto
export const isLocal = (url) => {
  const u = new URL(url)
  return ['data:', 'blob:', 'about:'].includes(u.protocol) || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
}
export const allowed = (url, method, writes) => isLocal(url) && (writes || ['GET', 'HEAD', 'OPTIONS'].includes(method))

export async function guard(page, writes = process.env.SENTINEL_WRITES === '1') {
  const blocked = []
  await page.context().route('**/*', (route) => {
    const r = route.request()
    if (allowed(r.url(), r.method(), writes)) return route.continue()
    blocked.push(`${r.method()} ${r.url()}`)
    return route.abort()
  })
  return blocked // report these as evidence
}

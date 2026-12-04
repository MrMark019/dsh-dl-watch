/** Host half: scans watched part dirs + merged files, serves /status.json on 127.0.0.1:<port>. */
import http from 'node:http'
import { statSync, readdirSync } from 'node:fs'

export function apply(ctx, config) {
  const cfg = config || {}
  const port = cfg.port || 8090
  const watches = cfg.watches || []
  const samples = new Map()

  function dirBytes(dir) {
    try {
      let s = 0
      for (const f of readdirSync(dir)) {
        try { s += statSync(dir + '/' + f).size } catch {}
      }
      return s
    } catch { return 0 }
  }
  function mergedBytes(p, total) {
    try { const sz = statSync(p).size; return sz === total ? sz : 0 } catch { return 0 }
  }
  function status() {
    const now = Date.now()
    const rows = watches.map((w) => {
      const m = mergedBytes(w.merged, w.total)
      const done = m > 0 ? m : dirBytes(w.dir)
      const prev = samples.get(w.label)
      let ema = prev ? prev.ema : 0
      if (prev) {
        const dt = (now - prev.ts) / 1000
        if (dt >= 0.8) {
          const inst = (done - prev.bytes) / dt
          ema = inst >= 0 ? ema * 0.6 + inst * 0.4 : ema
        }
      }
      samples.set(w.label, { bytes: done, ts: now, ema })
      return {
        label: w.label,
        doneMB: Math.round(done / 1048576),
        totalMB: Math.round(w.total / 1048576),
        speedMBs: Math.round((ema / 1048576) * 10) / 10,
        complete: m > 0,
      }
    })
    const totDoneMB = rows.reduce((a, r) => a + r.doneMB, 0)
    const totTotalMB = rows.reduce((a, r) => a + r.totalMB, 0)
    const totSpeedMBs = Math.round(rows.reduce((a, r) => a + r.speedMBs, 0) * 10) / 10
    const remainingMB = totTotalMB - totDoneMB
    const etaS = totSpeedMBs > 0.3 && remainingMB > 0 ? Math.round(remainingMB / totSpeedMBs) : null
    return { rows, totDoneMB, totTotalMB, totSpeedMBs, etaS, allComplete: remainingMB <= 0, ts: now }
  }

  const server = http.createServer((req, res) => {
    if (req.url === '/status.json') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(status()))
    } else if (req.url === '/health') {
      res.writeHead(200, { 'Access-Control-Allow-Origin': '*' })
      res.end('ok')
    } else {
      res.writeHead(404)
      res.end()
    }
  })
  server.listen(port, '127.0.0.1')
  ctx.effect(() => () => server.close())
}

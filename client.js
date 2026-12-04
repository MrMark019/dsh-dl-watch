window.__ModuleLoader__.load({
  id: '@local/dl-watch',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const PORT = 8090
    const WKEY = 'dsh.dlwatch.width'
    const MKEY = 'dsh.dlwatch.mode'
    const gb = (mb) => (mb / 1024).toFixed(1) + ' GB'
    const fmtEta = (s) => {
      if (s == null) return '—'
      if (s < 60) return s + ' 秒'
      const m = Math.floor(s / 60), r = s % 60
      if (m < 60) return r ? `${m} 分 ${r} 秒` : `${m} 分`
      return `${Math.floor(m / 60)} 时 ${m % 60} 分`
    }
    const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v } catch { return d } }
    const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, String(v)) } catch {} }
    const readW = () => { const v = parseInt(read(WKEY, '0'), 10); return v > 0 ? v : null }

    function Widget() {
      const [st, setSt] = useState(null)
      const [w, setW] = useState(readW)
      const [mode, setMode] = useState(() => read(MKEY, 'full'))
      const drag = useRef(null)
      const cardRef = useRef(null)
      const dragStart = useRef(null)

      useEffect(() => {
        let alive = true
        const tick = async () => {
          try {
            const r = await fetch('http://127.0.0.1:' + PORT + '/status.json', { cache: 'no-store' })
            const j = await r.json()
            if (alive) setSt(j)
          } catch { /* keep last */ }
        }
        tick()
        const t = setInterval(tick, 2000)
        return () => { alive = false; clearInterval(t) }
      }, [])
      if (!st || st.allComplete) return null

      const pctAll = st.totTotalMB ? Math.round((st.totDoneMB / st.totTotalMB) * 100) : 0
      const active = st.rows.filter((r) => !r.complete && r.doneMB > 0)
      const pending = st.rows.filter((r) => !r.complete && r.doneMB === 0)
      const speedTxt = st.totSpeedMBs > 0.05 ? `${st.totSpeedMBs.toFixed(1)} MB/s` : '停滞'

      const setModeBoth = (m) => { setMode(m); write(MKEY, m) }

      // ---- pill (collapsed) ----
      if (mode === 'pill') {
        return h('div', {
          title: '点击展开',
          onClick: () => setModeBoth('full'),
          style: {
            boxSizing: 'border-box', cursor: 'pointer',
            margin: '0 auto calc(0px - var(--dsh-composer-stack-gap) + 1px)',
            padding: '2px 10px', fontSize: '12px', lineHeight: '18px',
            background: 'var(--dsw-specific-tip)', border: '1px solid var(--dsw-alias-border-l1)',
            borderBottom: 'none', borderRadius: '10px 10px 0 0',
            color: 'var(--dsw-alias-label-secondary)', display: 'flex', alignItems: 'center', gap: '8px',
            width: 'max-content', fontVariantNumeric: 'tabular-nums',
          },
        },
          h('span', { style: { color: st.totSpeedMBs > 0.05 ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-caption)', fontWeight: 600 } }, '⬇ ' + speedTxt),
          h('span', {}, pctAll + '%'),
          h('span', { style: { color: 'var(--dsw-alias-label-caption)' } }, '▸'))
      }

      // ---- full card ----
      const makeHandle = (dir) => {
        const down = (e) => {
          e.preventDefault()
          const card = cardRef.current
          if (!card) return
          dragStart.current = { x: e.clientX, w0: card.offsetWidth, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        }
        const move = (e) => {
          const st = dragStart.current
          if (!st) return
          const dx = e.clientX - st.x
          if (Math.abs(dx) > 2) st.moved = true
          st.wLast = Math.max(240, Math.min(window.innerWidth - 40, st.w0 + dir * dx))
          setW(st.wLast)
        }
        const up = () => {
          const st = dragStart.current
          if (st && st.moved) write(WKEY, st.wLast)
          dragStart.current = null
        }
        const reset = () => { setW(null); write(WKEY, null) }
        return { onPointerDown: down, onPointerMove: move, onPointerUp: up, onDoubleClick: reset }
      }
      const handleProps = (side) => ({
        style: handleStyle(side), title: '拖动调宽 · 双击恢复默认',
        ...makeHandle(side === 'left' ? -1 : 1),
      })

      const cardStyle = {
        boxSizing: 'border-box', position: 'relative',
        width: w ? w + 'px' : 'calc(100% - var(--dsh-composer-side-clearance) - var(--dsh-composer-side-clearance))',
        maxWidth: 'var(--dsh-composer-card-max-width)',
        margin: '0 auto calc(0px - var(--dsh-composer-stack-gap) + 1px)',
        padding: '7px 26px 8px 26px',
        background: 'var(--dsw-specific-tip)',
        border: '1px solid var(--dsw-alias-border-l1)', borderBottom: 'none',
        borderRadius: '12px 12px 0 0',
        fontSize: '13px', lineHeight: '19px',
        color: 'var(--dsw-alias-label-secondary)',
      }
      const handleStyle = (side) => ({
        position: 'absolute', [side]: 3, top: 8, bottom: 8, width: 14,
        cursor: 'ew-resize', display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--dsw-alias-label-caption)', touchAction: 'none', userSelect: 'none',
      })
      const grip = {
        width: 3, height: 22, display: 'inline-block',
        borderLeft: '1px solid currentColor', borderRight: '1px solid currentColor',
      }
      const head = { display: 'flex', alignItems: 'center', gap: '10px' }
      const big = { fontWeight: 600, color: 'var(--dsw-alias-label-primary)', fontVariantNumeric: 'tabular-nums' }
      const spacer = { flex: '1' }
      const btn = {
        cursor: 'pointer', background: 'none', border: 'none', padding: '0 4px',
        color: 'var(--dsw-alias-label-tertiary)', fontSize: '13px', lineHeight: '19px',
      }
      const row = { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px', fontVariantNumeric: 'tabular-nums' }
      const label = { width: '52px', color: 'var(--dsw-alias-label-tertiary)' }
      const barOuter = { flex: '1', height: '5px', background: 'var(--dsw-alias-border-l1)', borderRadius: '3px', overflow: 'hidden' }
      const barInner = (pct, hot) => ({
        display: 'block', height: '100%', width: pct + '%', borderRadius: '3px',
        background: hot ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-business-primary)',
        transition: 'width .6s linear',
      })
      const num = { width: '108px', textAlign: 'right', flex: 'none' }
      const spd = (v) => h('span', {
        style: { width: '60px', textAlign: 'right', flex: 'none', color: v > 0.05 ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-caption)' },
      }, v > 0.05 ? `+${v.toFixed(1)}` : '—')

      return h('div', { ref: cardRef, style: cardStyle },
        h('div', { style: head },
          h('span', { style: big }, '⬇ ' + speedTxt),
          h('span', {}, `总 ${gb(st.totDoneMB)}/${gb(st.totTotalMB)} · ${pctAll}%`),
          h('span', { style: spacer }),
          h('span', {}, `ETA ${fmtEta(st.etaS)}`),
          h('button', { style: btn, title: '收起为小胶囊', onClick: () => setModeBoth('pill') }, '▾')),
        ...active.map((r) => h('div', { key: r.label, style: row },
          h('span', { style: label }, r.label),
          h('div', { style: barOuter }, h('span', { style: barInner(Math.round((r.doneMB / r.totalMB) * 100), r.speedMBs > 0.05) })),
          h('span', { style: num }, `${gb(r.doneMB)}/${gb(r.totalMB)}`),
          spd(r.speedMBs))),
        pending.length ? h('div', { style: { ...row, color: 'var(--dsw-alias-label-caption)' } },
          h('span', { style: label }),
          h('span', {}, `排队：${pending.map((p) => `${p.label} ${gb(p.totalMB)}`).join('　')}`)) : null,
        h('div', handleProps('left'), h('span', { style: grip })),
        h('div', handleProps('right'), h('span', { style: grip })))
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock', id: 'dl-watch', order: 30,
        }, Widget))
      },
    }
  },
})

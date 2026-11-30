import { useEffect, useRef } from 'react'

/**
 * Animated background — the Nvidia-inspired effect from the user's supplied
 * animated-bg.html, recoloured to Lab Notebook tokens (no Nvidia green):
 * three drifting aurora blobs (accent blue + research violet), a slowly
 * moving grid, and a particle-network canvas with mouse repulsion.
 *
 * The layer is fixed behind the whole page (see index.css §7), so it shows
 * behind every section while scrolling. It never intercepts input
 * (pointer-events: none) and is hidden from assistive tech (aria-hidden).
 *
 * Colours: DOM layers use the CSS tokens directly, so they follow the
 * theme. The canvas cannot read var() in a fillStyle, so it reads the
 * --accent-text token from the computed style at runtime and re-reads it
 * whenever data-theme changes.
 *
 * Motion: aurora/grid animations stop under prefers-reduced-motion (CSS),
 * the canvas draws a single static frame instead of animating, and the
 * animation loop pauses while the tab is hidden.
 */
export function AnimatedBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // The token is a 6-digit hex colour in both themes; fall back to the
    // dark theme's accent-text value if it ever stops being one.
    const readParticleColor = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent-text').trim()
      const match = /^#([0-9a-f]{6})$/i.exec(raw)
      if (!match) return { r: 77, g: 155, b: 255 }
      const hex = match[1]
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
      }
    }

    let color = readParticleColor()
    let width = 0
    let height = 0
    let points = []
    let raf = 0
    let running = false
    const mouse = { x: -9999, y: -9999 }

    // One frame of the particle network — timings, counts, speeds and
    // distances are exactly the supplied file's.
    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        if (!reduceMotion) {
          p.x += p.vx
          p.y += p.vy
        }
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1
        const dx = p.x - mouse.x
        const dy = p.y - mouse.y
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < 120 && d > 0) {
          p.x += (dx / d) * 1.2
          p.y += (dy / d) * 1.2
        }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, 0.85)`
        ctx.fill()
        for (let j = i + 1; j < points.length; j++) {
          const q = points[j]
          const ax = p.x - q.x
          const ay = p.y - q.y
          const dist = Math.sqrt(ax * ax + ay * ay)
          if (dist < 130) {
            ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${0.28 * (1 - dist / 130)})`
            ctx.lineWidth = 0.7
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.stroke()
          }
        }
      }
    }

    const start = () => {
      if (running || reduceMotion) return
      running = true
      const loop = () => {
        draw()
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.min(110, Math.floor((width * height) / 14000))
      points = []
      for (let i = 0; i < n; i++) {
        points.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.5 + 0.6,
        })
      }
      // Reduced motion still gets one static frame after a resize.
      if (reduceMotion) draw()
    }

    const onResize = () => size()

    const onPointerMove = (event) => {
      mouse.x = event.clientX
      mouse.y = event.clientY
    }

    const onPointerLeave = () => {
      mouse.x = -9999
      mouse.y = -9999
    }

    const onVisibilityChange = () => {
      if (document.hidden) stop()
      else start()
    }

    // The theme toggle flips data-theme on <html>; re-read the token so
    // the particles change colour with the theme.
    const themeObserver = new MutationObserver(() => {
      color = readParticleColor()
      if (reduceMotion) draw()
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibilityChange)

    size()
    start()

    return () => {
      stop()
      themeObserver.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return (
    <div aria-hidden="true" className="animated-bg">
      <div className="animated-bg__aurora animated-bg__aurora--accent" />
      <div className="animated-bg__aurora animated-bg__aurora--violet" />
      <div className="animated-bg__aurora animated-bg__aurora--accent-soft" />
      <div className="animated-bg__grid" />
      <canvas ref={canvasRef} className="animated-bg__canvas" />
      <div className="animated-bg__vignette" />
    </div>
  )
}

function smoothStep(value) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// A shallow, refracting surface behind the UI. Only the gradient moves.
function playWaves(app, origin, beats, reduced, opacity = 1) {
  const canvas = document.createElement('canvas')
  canvas.className = 'surface-waves'
  canvas.style.opacity = 0
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  app.before(canvas)
  const start = performance.now()
  let draw
  function resize() {
    const bounds = app.getBoundingClientRect()
    const center = origin.getBoundingClientRect()
    const x = center.left + center.width / 2 - bounds.left
    const y = center.top + center.height / 2 - bounds.top
    // The surface is deliberately soft. Bound its cost independently of screen DPR.
    const scale = Math.min(1, Math.sqrt(145000 / (bounds.width * bounds.height)))
    canvas.width = Math.round(bounds.width * scale)
    canvas.height = Math.round(bounds.height * scale)
    draw = makeSurface(ctx, x * scale, y * scale, scale, beats)
  }
  const observer = new ResizeObserver(() => { draw = null })
  observer.observe(app)
  const end = beats[beats.length - 1] + 3.3
  function tick(now) {
    const elapsed = (now - start) / 1000
    if (!origin.isConnected || origin.closest('[inert]') || reduced.matches || elapsed >= end) {
      observer.disconnect()
      if (reduced.matches || elapsed >= end) canvas.remove()
      else canvas.animate([{opacity: 0}], {duration: 480, easing: 'ease-in-out', fill: 'forwards'}).onfinish = () => canvas.remove()
      return
    }
    // Keep the last wave moving as it fades into the resting gradient.
    canvas.style.opacity = opacity * smoothStep(elapsed / .68) * smoothStep((end - elapsed) / 1.4)
    if (!draw) resize()
    draw(elapsed)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function makeSurface(ctx, cx, cy, scale, beats) {
  const {width: w, height: h} = ctx.canvas
  const base = ctx.createLinearGradient(0, 0, 0, h)
  base.addColorStop(0, '#ecf9f3')
  base.addColorStop(.32, '#daf5e8')
  base.addColorStop(.55, '#ace9e6')
  base.addColorStop(.72, '#c5defc')
  base.addColorStop(1, '#b4d2fc')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  function tint(x, y, radius, color) {
    const spot = ctx.createRadialGradient(x, y, 0, x, y, radius)
    spot.addColorStop(0, color)
    spot.addColorStop(1, color + '00')
    ctx.fillStyle = spot
    ctx.fillRect(0, 0, w, h)
  }
  tint(.14*w, cy + .28*w, .66*w, '#84bdfa')
  tint(.88*w, cy - .07*w, .61*w, '#7ae7c5')
  tint(.38*w, cy - .25*w, .43*w, '#e9fff4')
  const source = ctx.getImageData(0, 0, w, h).data
  const frame = ctx.createImageData(w, h)
  const pixels = frame.data

  // Cache direction and slightly asymmetric travel distances from the origin.
  const radius = new Uint16Array(w*h)
  const dx = new Float32Array(w*h)
  const dy = new Float32Array(w*h)
  let max = 0
  for (let i = 0; i < radius.length; i++) {
    const x = i % w - cx
    const y = Math.floor(i / w) - cy
    const r = Math.hypot(x, y) || 1
    dx[i] = x / r
    dy[i] = y / r
    const distance = r * (1 + .06 * dx[i] * dy[i] + .04 * dy[i] * (3 - 4 * dy[i] ** 2))
    radius[i] = Math.round(3 * distance / scale)
    max = Math.max(max, radius[i])
  }
  // Sample each crest once per radius. Its slope bends the colors and catches light.
  const slope = new Float32Array(max + 1)
  const crest = new Float32Array(max + 1)
  return function draw(time) {
    slope.fill(0)
    crest.fill(0)
    for (const beat of beats) {
      const age = time - beat + .12
      if (age < 0 || age > 3.4) continue
      const center = 24 + age * 140
      const spread = 21 + 7 * age
      const strength = smoothStep(age / .32) * Math.exp(-.86 * age) * smoothStep(3.4 - age)
      for (let j = 0; j <= max; j++) {
        const d = (j / 3 - center) / spread
        if (Math.abs(d) > 4) continue
        const height = strength * Math.exp(-d * d / 2)
        crest[j] += height
        slope[j] += d * height * 1.65
      }
    }
    pixels.set(source)
    for (let row = 0, i = 0; row < h; row++) {
      for (let col = 0; col < w; col++, i++) {
        const j = radius[i]
        if (!crest[j]) continue
        const s = slope[j]
        const offset = 54 * scale * s
        const x = Math.min(w - 1, Math.max(0, Math.round(col + dx[i] * offset)))
        const y = Math.min(h - 1, Math.max(0, Math.round(row + dy[i] * offset)))
        const sample = (y * w + x) * 4
        const light = -s * (.52 * dx[i] + .85 * dy[i])
        const highlight = 23 * crest[j] + 33 * light + 52 * Math.max(0, light) ** 3
        pixels[4*i] = source[sample] + highlight - 31*s*s
        pixels[4*i+1] = source[sample+1] + .77*highlight - 10*s*s
        pixels[4*i+2] = source[sample+2] + .63*highlight + 6*s*s
      }
    }
    ctx.putImageData(frame, 0, 0)
  }
}

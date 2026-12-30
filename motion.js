const screenMotion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const ease = 'cubic-bezier(.19,.84,.24,1)'
  const glide = 'cubic-bezier(.35,.02,.18,1)'
  const entrance = (element, delay, distance, duration = 660, scale = .98) =>
    element.animate([
      {opacity: 0, visibility: 'hidden', transform: `translateY(${distance}px) scale(${scale})`},
      {opacity: 1, visibility: 'visible', transform: 'translateY(0) scale(1)'}
    ], {delay, duration, easing: ease, fill: 'backwards'})

  // Reserve the full line widths so that the text doesn't re-center on every letter.
  function typeGreeting(heading) {
    const letters = []
    let delay = 260
    for (const line of [...heading.childNodes]) {
      if (line.nodeType !== Node.TEXT_NODE) continue
      const row = document.createElement('span')
      for (const char of line.textContent.trimEnd()) {
        const letter = document.createElement('span')
        letter.textContent = char
        row.append(letter)
        letters.push({letter, delay})
        delay += char === ' ' ? 32 : 46
      }
      line.replaceWith(row)
      delay += 105
    }
    for (const {letter, delay} of letters) {
      letter.animate([{opacity: 0}, {opacity: 1}],
        {delay, duration: 105, easing: 'ease-out', fill: 'backwards'})
    }
  }

  function welcome(scene, returning) {
    const start = returning ? 300 : 30
    const rise = returning ? -32 : 36
    entrance(scene.querySelector('.services'), start, -15)
    entrance(scene.querySelector('.profile'), start + 55, -15, 670, .92)
    entrance(scene.querySelector('.city'), start + 90, rise * .45)
    const h1 = scene.querySelector('h1')
    entrance(h1, start + 140, rise * .35, 630, 1)
    if (!returning) typeGreeting(h1)
    scene.querySelectorAll('.widget, .tile').forEach((item, i) =>
      entrance(item, start + 185 + 65 * i, rise, 760, .972))
    // During the return the sphere lands on a fixed target.
    entrance(scene.querySelector('.bar'), start + 290, returning ? 0 : 26, 660, 1)
  }

  // A low-resolution light field is scaled smoothly behind the sharp particles.
  // Bend the blue/mint boundary around the sphere and concentrate light along
  // the curve. The outer falloff blends it into the existing page gradient.
  function lightField() {
    const canvas = document.createElement('canvas')
    const side = canvas.width = canvas.height = 156
    const ctx = canvas.getContext('2d')
    const pixels = ctx.createImageData(side, side)
    const field = []
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const u = (x + .5) / side * 2 - 1
        const v = (y + .5) / side * 2 - 1
        const r = Math.hypot(u, v)
        if (r > 1 || r < .23) continue
        const a = Math.atan2(v, u)
        field.push({
          index: (side * y + x) * 4, u, v, r,
          fade: Math.min(1, (1 - r) * 1.9) ** 2,
          bend: Math.sin(2 * a + r * 3), turn: Math.cos(2 * a + r * 3)
        })
      }
    }
    return phase => {
      const sin = Math.sin(phase), cos = Math.cos(phase)
      for (const p of field) {
        const swell = p.bend * cos + p.turn * sin
        const d = p.r + .065 * swell + .045 * p.u * sin
        const arc = (d - .44) * 10
        const glow = 1 / (1 + arc * arc)
        const deflection = (.35 + .14 * cos) * (.7 - d) / p.r
        const mint = Math.min(1, Math.max(0, .5 + p.u - p.v * .55 + deflection * swell))
        const i = p.index
        pixels.data[i] = 116 + 9 * mint + 118 * glow
        pixels.data[i+1] = 201 + 40 * mint + 40 * glow
        pixels.data[i+2] = 246 - 52 * mint + 42 * glow
        pixels.data[i+3] = 160 * p.fade
      }
      ctx.putImageData(pixels, 0, 0)
      return canvas
    }
  }

  let haloFrame
  function drawHalo(canvas) {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const tau = Math.PI * 2
    const scale = canvas.width / 288
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2)
    const light = lightField()
    // A golden-angle spiral keeps the points evenly spaced without rigid rings.
    const dots = Array.from({length: 640}, (_, i) => {
      const t = (i + .5) / 640
      return {
        angle: i * Math.PI * (3 - Math.sqrt(5)),
        r: Math.sqrt(40 ** 2 + t * (121 ** 2 - 40 ** 2)),
        fade: Math.sin(Math.PI * t) ** .5,
        weight: .86 + .14 * Math.cos(i * 371)
      }
    })
    function paint(now) {
      const phase = now / 1000 * tau / 9.2
      ctx.clearRect(-144, -144, 288, 288)
      ctx.globalAlpha = 1
      ctx.drawImage(light(phase), -144, -144, 288, 288)
      ctx.fillStyle = '#fff'
      for (const dot of dots) {
        const a = dot.angle + phase * .14
        const wave = Math.sin(a * 3 - phase + dot.r * .043)
        const lightness = .5 + .5 * Math.cos(2 * a - phase - dot.r * .05)
        const r = dot.r + wave * 6 * dot.fade
        const x = r * Math.cos(a)
        const y = (.85 * r + 6) * Math.sin(a)
        const radius = (.76 + .97 * lightness) * dot.weight * (.65 + .48 * dot.fade)
        ctx.globalAlpha = dot.fade * (.54 + .46 * lightness)
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, tau)
        ctx.fill()
      }
      if (!reduced.matches && canvas.isConnected) haloFrame = requestAnimationFrame(paint)
    }
    paint(document.timeline.currentTime || 0)
  }


  function revealSearch(scene, travelling) {
    const start = travelling ? 820 : 155
    if (!travelling) entrance(scene.querySelector('.traveller'), 0, 10, 620, .74)
    entrance(scene.querySelector('h1'), start, 21)
    entrance(scene.querySelector('.intro p'), start + 70, 19)
    scene.querySelectorAll('header button').forEach((item, i) =>
      entrance(item, start + 95 + 35 * i, -11, 550, .94))
    scene.querySelectorAll('.tile').forEach((item, i) =>
      entrance(item, start + 145 + 72 * i, 34, 690, .978))
    entrance(scene.querySelector('input'), start + 365, 22)
    entrance(scene.querySelector('[data-action="voice"]'), start + 420, 20, 620, .82)
  }

  // Sample a single curved path in screen coordinates. Its endpoints come from
  // the live slots, so both short phones and tall viewports share the same roll.
  function roll(scene, source, down) {
    const sphere = scene.querySelector('.traveller')
    const slot = sphere.parentElement
    const target = slot.getBoundingClientRect()
    const bounds = scene.getBoundingClientRect()
    // Float independently of the entering controls, including on the way back.
    const layer = document.createElement('span')
    layer.className = 'orb-slot flight'
    Object.assign(layer.style, {
      position: 'absolute', zIndex: 2,
      left: (target.left - bounds.left) + 'px', top: (target.top - bounds.top) + 'px'
    })
    layer.style.setProperty('--size', target.width + 'px')
    layer.append(sphere)
    scene.append(layer)
    const dx = source.left - target.left + (source.width - target.width) / 2
    const dy = source.top - target.top + (source.height - target.height) / 2
    const ratio = source.width / target.width
    const duration = down ? 1020 : 840
    const frames = Array.from({length: 51}, (_, i) => {
      const t = i / 50
      const arc = Math.sin(Math.PI * t)
      const x = dx * (1-t) - arc * Math.min(58, Math.abs(dx) * .56)
      const y = dy * (1-t) + arc * (down ? 24 : 12)
      const size = ratio + (1-ratio) * t + .12 * arc
      const tilt = (down ? 360 : -360) * (1-t)
      return {transform: `translate3d(${x}px,${y}px,0) scale(${size}) rotate(${tilt}deg)`}
    })
    const flight = sphere.animate(frames, {duration, easing: glide})
    flight.onfinish = () => {
      if (!layer.isConnected) return
      scene.style.setProperty('--phase', `-${document.timeline.currentTime || 0}ms`)
      slot.append(sphere)
      layer.remove()
    }
    const halo = sphere.querySelector('.halo')
    // Animate the dots' arrival separately from the continuous breathing loop.
    halo.animate(down ? [
      {opacity: 0, transform: 'scale(.38)', offset: 0},
      {opacity: 0, transform: 'scale(.48)', offset: .29},
      {opacity: 1, transform: 'scale(1.03)', offset: .88},
      {opacity: 1, transform: 'scale(1)'}
    ] : [{opacity:.95}, {opacity:0}], {duration: down ? 990 : 310, easing:'ease-in-out'})
  }

  function leave(scene, down) {
    scene.inert = true
    scene.setAttribute('aria-hidden', 'true')
    const travel = down ? '-103%' : '84%'
    const animation = scene.animate([
      {transform:'translateY(0)', opacity:1},
      {transform:`translateY(${down ? '-44%' : '34%'})`, opacity:.8, offset:.42},
      {transform:`translateY(${travel})`, opacity:0}
    ], {duration: down ? 820 : 630, easing:'cubic-bezier(.45,.02,.28,1)', fill:'forwards'})
    const wrapper = scene.parentElement
    animation.onfinish = () => wrapper.remove()
  }

  function show(phone, app, screen, content) {
    cancelAnimationFrame(haloFrame)
    const previous = phone.dataset.screen
    const old = app.querySelector('.scene:not([inert])')
    const animated = screen === 'home' || screen === 'search'
    const transition = animated && old && previous !== screen && !reduced.matches
    const source = transition && old.querySelector('.traveller')
    const start = source && DOMRect.fromRect(source.getBoundingClientRect())
    if (source && source.parentElement.classList.contains('flight')) {
      // Ignore the rotated square's corners if Back interrupts a roll.
      const m = new DOMMatrixReadOnly(getComputedStyle(source).transform)
      const size = Math.hypot(m.a, m.b) * source.offsetWidth
      start.x += (start.width - size) / 2
      start.y += (start.height - size) / 2
      start.width = start.height = size
      source.getAnimations().forEach(animation => animation.cancel())
    }
    phone.dataset.screen = screen
    if (!animated || reduced.matches) {
      app.innerHTML = content
      if (screen === 'search') drawHalo(app.querySelector('.halo canvas'))
      return
    }
    const scene = document.createElement('div')
    scene.className = 'scene'
    scene.innerHTML = content
    // Keep the reflections on the same animation clock across both screens.
    scene.style.setProperty('--phase', `-${document.timeline.currentTime || 0}ms`)
    const down = screen === 'search'
    if (transition && start.width) {
      const departing = document.createElement('div')
      departing.className = 'departing'
      departing.append(old)
      app.replaceChildren(departing, scene)
      // Reuse the sphere itself. The outgoing slot keeps its size in the field.
      scene.querySelector('.traveller').replaceWith(source)
      leave(old, down)
      roll(scene, start, down)
    } else {
      app.replaceChildren(scene)
    }
    if (down) {
      drawHalo(scene.querySelector('.halo canvas'))
      revealSearch(scene, !!start?.width)
    } else welcome(scene, !!previous)
  }

  return {show}
})()

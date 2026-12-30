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

  // Paint the light, reflection and contact shadow once for all the beads.
  function makeBead() {
    const bead = document.createElement('canvas')
    bead.width = bead.height = 64
    const ctx = bead.getContext('2d')
    const fill = ctx.createRadialGradient(22, 16, 1, 26, 20, 34)
    fill.addColorStop(0, '#ffffff')
    fill.addColorStop(.36, '#f9ffff')
    fill.addColorStop(.64, '#e2fbf6')
    fill.addColorStop(.9, '#91cfcf')
    fill.addColorStop(1, '#d8f9f4')
    ctx.fillStyle = fill
    ctx.shadowColor = 'rgba(52, 146, 143, .26)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 4
    ctx.beginPath()
    ctx.arc(31, 29, 23, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.ellipse(22, 16, 9, 5, -.6, 0, Math.PI * 2)
    ctx.fill()
    return bead
  }

  // One unit equals one CSS pixel when the central pearl is 72px across.
  let haloFrame
  function drawHalo(canvas) {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const bead = makeBead()
    const tau = Math.PI * 2
    const rows = 11
    const count = 59
    const scale = canvas.width / 288
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2)

    function paint(now) {
      const time = now / 1000
      const phase = time * tau / 4.6
      ctx.clearRect(-144, -144, 288, 288)
      for (let row = 0; row < rows; row++) {
        const age = (row / rows + time / 6.8) % 1
        const visibility = Math.sin(Math.PI * age) ** .62
        for (let i = 0; i < count; i++) {
          const angle = tau * i / count + row * .043 + age * .25 + time * .095
          const crest = Math.sin(3 * angle - phase - age * 4)
          const ripple = Math.cos(2 * angle + phase - age * 2)
          const depth = .5 + .5 * Math.sin(2 * angle - phase - age * 5)
          const wave = (crest * 6 + ripple * 4) * visibility
          const x = (41 + age * 86 + wave) * Math.cos(angle)
          const y = (41 + age * 66 + wave) * Math.sin(angle)
          // Bright foreground beads move farther and catch more light.
          const size = (3.3 + 4.8 * depth ** 2 + .7 * crest) * (.55 + .45 * visibility)
          ctx.globalAlpha = visibility * (.58 + .42 * depth)
          ctx.drawImage(bead, x - size / 2, y - size / 2, size, size)
        }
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

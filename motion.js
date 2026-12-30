const screenMotion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const ease = 'cubic-bezier(.19,.84,.24,1)'
  const glide = 'cubic-bezier(.35,.02,.18,1)'
  const entrance = (element, delay, distance, duration = 660, scale = .98) =>
    element.animate([
      {opacity: 0, visibility: 'hidden', transform: `translateY(${distance}px) scale(${scale})`},
      {opacity: 1, visibility: 'visible', transform: 'translateY(0) scale(1)'}
    ], {delay, duration, easing: ease, fill: 'backwards'})

  const examples = ['Двушка до 18 млн ₽', 'Квартира у парка', 'До метро 10 минут', 'Студия в центре']

  function cycleHints(scene, delay) {
    const searching = !!scene.querySelector('.intro')
    const hint = scene.querySelector('.hint')
    let index = searching ? 1 : 0
    let length = 0
    let erasing = false
    const display = value => { hint.textContent = value }
    function step() {
      if (!scene.isConnected || scene.inert) return
      if (reduced.matches) return display(searching ? 'Напиши запрос' : 'Найти или спросить ИИ')
      const example = examples[index]
      length += erasing ? -1 : 1
      display(example.slice(0, length))
      let wait = erasing ? 36 : 74
      if (length === example.length) {
        erasing = true
        wait = 2050
      } else if (length === 0) {
        erasing = false
        index = (index + 1) % examples.length
        wait = 290
      }
      setTimeout(step, wait)
    }
    display('')
    setTimeout(step, delay)
  }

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

  // Run the same reveal for cached photos and for photos that needed a placeholder.
  function revealPhoto(img, surface, wasLoading) {
    if (surface.matches('.interior')) {
      img.animate([
        {filter: 'blur(13px) brightness(.93)', transform: 'scale(1.18)'},
        {filter: 'blur(0px) brightness(1)', transform: 'scale(1)'}
      ], {duration: 820, easing: 'ease-out'})
    } else if (surface.matches('.cover')) {
      surface.classList.add('develop')
      img.animate([
        {filter: 'blur(7px)', transform: 'scale(1.12)'},
        {filter: 'blur(0px)', transform: 'scale(1)'}
      ], {duration: 820, easing: 'ease-out'})
    } else if (wasLoading) {
      img.animate([{opacity: 0}, {}], {duration: 230, easing: ease})
    }
  }

  function addSkeleton(surface) {
    const skeleton = document.createElement('span')
    skeleton.className = 'skeleton'
    skeleton.setAttribute('aria-hidden', 'true')
    surface.prepend(skeleton)
    return skeleton
  }

  // Each card swaps its placeholder for a complete frame, even on progressive downloads.
  async function prepareCover(img, surface) {
    const skeleton = img.complete ? null : addSkeleton(surface)
    try {
      await img.decode()
    } catch {
      // On failure keep the static glass background and the listing controls.
      return
    } finally {
      skeleton?.remove()
    }
    if (!img.isConnected) return
    surface.classList.add('ready')
    if (!reduced.matches) revealPhoto(img, surface, !!skeleton)
  }

  // Only a photo that is still loading needs a placeholder. Leave text and actions live.
  function watchPhotos(root) {
    for (const img of root.querySelectorAll('img[data-photo]')) {
      const surface = img.parentElement
      if (surface.matches('.cover')) {
        prepareCover(img, surface)
        continue
      }
      if (img.complete) {
        if (img.naturalWidth) revealPhoto(img, surface, false)
        continue
      }
      const mini = surface.matches('.minis')
      const timer = setTimeout(() => {
        if (!img.isConnected || img.complete || reduced.matches) return
        if (mini) {
          img.classList.add('loading-mini')
          return
        }
        addSkeleton(surface)
      }, 180)
      const finish = () => {
        clearTimeout(timer)
        img.classList.remove('loading-mini')
        const skeleton = surface.querySelector(':scope > .skeleton')
        skeleton?.remove()
        if (img.naturalWidth && img.isConnected && !reduced.matches) {
          revealPhoto(img, surface, !!skeleton)
        }
      }
      img.addEventListener('load', finish, {once: true})
      img.addEventListener('error', finish, {once: true})
    }
  }

  // Preserve both line widths as the demo transcript appears. Time the waves
  // to the same word starts, grouping short prepositions with the next word.
  function typeTranscript(text) {
    const beats = []
    let delay = 430
    text.setAttribute('aria-label', text.innerText.replace(/\n/g, ' '))
    for (const line of [...text.childNodes]) {
      if (line.nodeType !== Node.TEXT_NODE) continue
      const row = document.createElement('span')
      row.setAttribute('aria-hidden', 'true')
      for (const [i, word] of line.textContent.split(' ').entries()) {
        if (i) row.append(' ')
        const onset = delay / 1000
        if ((word.length > 2 || word === '18') && (!beats.length || onset - beats.at(-1) >= .65)) {
          beats.push(onset)
        }
        for (const char of word) {
          const letter = document.createElement('span')
          letter.textContent = char
          row.append(letter)
          letter.animate([{opacity: 0}, {opacity: 1}], {
            delay, duration: 115, easing: 'ease-out', fill: 'backwards'
          })
          delay += 47
        }
        delay += word.length > 2 ? 98 : 45
      }
      line.replaceWith(row)
      delay += 75
    }
    return beats
  }

  // The glass and its contents settle separately, without blocking taps.
  function revealContents(panel, delay) {
    Array.from(panel.children).forEach((part, i) => {
      part.animate([
        {opacity: 0, filter: 'blur(5px)', transform: 'translateY(7px)'},
        {opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)'}
      ], {delay: delay + i * 55, duration: 510, easing: ease, fill: 'backwards'})
    })
  }

  function revealListing(scene, delay) {
    entrance(scene.querySelector('.listing'), delay, 32, 760, .965)
    revealContents(scene.querySelector('.listing'), delay + 70)
    scene.querySelectorAll('header button').forEach((button, i) =>
      entrance(button, (delay ? delay + 112 : 0) + i * 55, -12, 560, .92))
    entrance(scene.querySelector('.bar .white'), delay + 205, 23, 620, .97)
    entrance(scene.querySelector('[data-action="save"]'), delay + 275, 20, 550, .85)
  }

  function welcome(scene, previous, exitingUp) {
    const returning = !!previous
    const start = returning && !exitingUp ? 300 : 30
    const headerStart = exitingUp ? 410 : start
    const rise = returning && !exitingUp ? -32 : 36
    entrance(scene.querySelector('.services'), headerStart, -15)
    entrance(scene.querySelector('.profile'), headerStart + 55, -15, 670, .92)
    entrance(scene.querySelector('.city'), start + 90, rise * .45)
    const h1 = scene.querySelector('h1')
    entrance(h1, start + 140, rise * .35, 630, 1)
    if (!returning) typeGreeting(h1)
    scene.querySelectorAll('.widget, .tile').forEach((item, i) => {
      const delay = start + 185 + 65 * i
      entrance(item, delay, rise, 760, .972)
      revealContents(item, delay + 90)
    })
    // During the return the sphere lands on a fixed target.
    entrance(scene.querySelector('.bar'), start + 290, returning ? 0 : 26, 660, 1)
    cycleHints(scene, start + 340)
  }

  function revealSearch(app, scene, flight) {
    const start = flight ? 820 : 155
    const landing = flight || entrance(scene.querySelector('.traveller'), 0, 10, 620, .74)
    landing.addEventListener('finish', () => {
      if (!scene.isConnected || scene.inert || reduced.matches) return
      playWaves(app, scene.querySelector('.intro .orb'), [.12, 1.12, 2.34], reduced, .82)
    }, {once: true})
    entrance(scene.querySelector('h1'), start, 21)
    entrance(scene.querySelector('.intro p'), start + 70, 19)
    scene.querySelectorAll('header .round').forEach((item, i) =>
      entrance(item, start + 95 + 35 * i, -11, 550, .94))
    scene.querySelectorAll('.tile').forEach((item, i) => {
      const delay = start + 145 + 88 * i
      entrance(item, delay, 34, 640, .978)
      revealContents(item, delay + 65)
    })
    entrance(scene.querySelector('.hint'), start + 365, 22)
    cycleHints(scene, start + 420)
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
    return flight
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

  function revealResults(app) {
    const grid = app.querySelector('.results-grid')
    grid.classList.add('unfold')
    entrance(app.querySelector('header .plus'), 40, -6, 380, .86)
    const footer = [grid.querySelector('.difference'), ...app.querySelectorAll('.actions .row')]
    grid.querySelectorAll('.card').forEach((card, i) => {
      const delay = 180 + i * 80
      entrance(card.querySelector('.preview'), delay, 12, 540, .93)
      entrance(card.querySelector('.caption'), delay + 125, 8, 470, 1)
      entrance(card.querySelector('.price'), delay + 190, 6, 420, .96)
      entrance(card.querySelector('.arrow'), delay + 225, 0, 420, .82)
    })
    footer.forEach((item, i) => entrance(item, 480 + i * 85, 13, 520, .99))
  }

  // The screen and the orb have separate coordinate systems. Measure both
  // slots before scrolling, then carry the orb on its own layer above the pages.
  function liftOrb(detail, home) {
    const source = detail.querySelector('.assistant .orb-slot')
    const target = home.querySelector('.field .orb-slot')
    const from = source.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    const bounds = home.getBoundingClientRect()
    const layer = document.createElement('span')
    layer.className = 'orb-slot assistant'
    Object.assign(layer.style, {
      position: 'absolute', zIndex: 3,
      left: to.left - bounds.left + 'px', top: to.top - bounds.top + 'px'
    })
    layer.style.setProperty('--size', to.width + 'px')
    layer.style.setProperty('--phase', `-${document.timeline.currentTime || 0}ms`)
    const orb = source.querySelector('.traveller')
    layer.append(orb)
    target.style.visibility = 'hidden'
    home.after(layer)
    const dx = from.left - to.left + (from.width - to.width) / 2
    const dy = from.top - to.top + (from.height - to.height) / 2
    const ratio = from.width / to.width
    function pose(t) {
      const arc = Math.sin(t * Math.PI)
      const x = dx * (1 - t) - arc * bounds.width * .074
      const y = dy * (1 - t) * (1 + .58 * t)
      const size = ratio + (1 - ratio) * t + .19 * arc
      return `translate3d(${x}px,${y}px,0) scale(${size}) rotate(${-360 * t}deg)`
    }
    let progress = 0
    return {
      move(fraction) {
        progress = fraction * .42
        layer.style.transform = pose(progress)
      },
      cancel() {
        source.append(orb)
        layer.remove()
      },
      land(duration) {
        const path = Array.from({length: 61}, (_, i) => ({
          transform: pose(progress + (1 - progress) * i / 60)
        }))
        layer.animate(path, {duration: duration + 285, easing: 'cubic-bezier(.33,.09,.32,1)'}).onfinish = () => {
          target.style.visibility = ''
          layer.remove()
        }
      }
    }
  }

  // Keep the two pages edge-to-edge while dragging and during the glide.
  let homeSlide
  function beginHomeSlide(detail, direction, content) {
    if (reduced.matches) return
    const home = document.createElement('div')
    home.className = 'scene pulling'
    home.inert = true
    home.innerHTML = content
    home.querySelector('.hint').textContent = ''
    home.style.setProperty('--phase', `-${document.timeline.currentTime || 0}ms`)
    detail.after(home)
    watchPhotos(home)
    const orb = liftOrb(detail, home)
    const height = detail.offsetHeight
    let distance = 0
    let speed = 0
    let last = performance.now()

    function move(delta) {
      const now = performance.now()
      const next = Math.min(delta, height)
      const dt = now - last
      if (dt > 0) {
        const weight = 1 - Math.exp(-dt / 32)
        speed += weight * ((next - distance) / dt - speed)
      }
      last = now
      distance = next
      orb.move(distance / height)
      detail.style.setProperty('--pull', direction * distance + 'px')
      home.style.setProperty('--pull', direction * (distance - height) + 'px')
    }

    function finish() {
      const remaining = height - distance
      const velocity = Math.max(0, speed) * Math.exp(-Math.max(0, performance.now() - last - 24) / 40)
      const duration = Math.max(280, Math.min(880, 940 * (remaining / height) ** .55, 2.2 * remaining / Math.max(.1, velocity)))
      // The first tangent matches the release speed. The last is flat at rest.
      const slope = Math.min(.72, .31 * velocity * duration / Math.max(1, remaining))
      const timing = {duration, easing: `cubic-bezier(.31,${slope},.32,1)`}
      orb.land(duration)
      detail.inert = true
      const shift = y => ({translate: '0 ' + y + 'px'})
      detail.animate([shift(direction * distance), shift(direction * height)], timing)
        .onfinish = () => detail.remove()
      home.style.removeProperty('--pull')
      home.animate([shift(-direction * remaining), shift(0)], timing).onfinish = () => {
        home.classList.remove('pulling')
        home.inert = false
        cycleHints(home, 100)
      }
    }

    homeSlide = {
      detail, move, finish,
      cancel() {
        orb.cancel()
        home.remove()
        homeSlide = null
      }
    }
    return homeSlide
  }

  function dissolve(app, old, keepHeader = false) {
    if (!old) return
    old.inert = true
    if (!keepHeader) old.querySelector('header')?.remove()
    app.prepend(old)
    old.animate([
      {opacity: 1}, {opacity: 0, transform: 'translateY(-14px) scale(.98)'}
    ], {duration: keepHeader ? 360 : 215, easing: 'ease-out', fill: 'forwards'}).onfinish = () => old.remove()
  }

  // Expand the chosen preview into the full-bleed photo.
  function openPhoto(app, old, scene, rect) {
    const box = app.getBoundingClientRect()
    const inset = [rect.top - box.top, box.right - rect.right, box.bottom - rect.bottom, rect.left - box.left]
    old.inert = true
    old.querySelector('.results-grid').classList.remove('unfold')
    app.prepend(old)
    const timing = {duration: 665, easing: glide}
    old.animate([{opacity: 1}, {opacity: 0, transform: 'scale(.965)'}], timing)
      .onfinish = () => old.remove()
    scene.animate([
      {clipPath: `inset(${inset.join('px ')}px round 42px)`, opacity: 0},
      {opacity: 1, offset: .23},
      {clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1}
    ], timing)
  }

  function show(phone, app, screen, content, listing) {
    const previous = phone.dataset.screen
    const phase = `-${document.timeline.currentTime || 0}ms`
    const old = app.querySelector('.scene:not([inert])')
    if (homeSlide) {
      const slide = homeSlide
      homeSlide = null
      if (screen === 'home' && old === slide.detail && !reduced.matches) {
        phone.dataset.screen = screen
        slide.finish()
        return
      }
      slide.cancel()
    }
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
      const rect = !reduced.matches && screen === 'detail' && previous === 'results'
        ? old?.querySelector('.card.' + listing + ' .preview')?.getBoundingClientRect() : null
      app.innerHTML = screen === 'detail' ? content : `<div class="scene">${content}</div>`
      if (!reduced.matches || screen === 'results') watchPhotos(app)
      if (!reduced.matches && screen === 'voice') {
        const mic = app.querySelector('[data-action="stop"]')
        dissolve(app, old)
        entrance(mic, 110, 0, 285, .87)
        entrance(app.querySelector('.listening h1'), 205, 14, 540)
        const beats = typeTranscript(app.querySelector('.listening p'))
        playWaves(app, mic, beats, reduced)
      }
      if (!reduced.matches && screen === 'results' && (previous === 'search' || previous === 'voice')) {
        dissolve(app, old)
        entrance(app.querySelector('.query'), 90, 14, 490, .97)
        revealResults(app)
      }
      if (!reduced.matches && screen === 'detail') {
        const scene = app.querySelector('.detail-scene')
        scene.style.setProperty('--phase', phase)
        if (rect) openPhoto(app, old, scene, rect)
        revealListing(scene, rect ? 255 : 0)
      }
      if (!reduced.matches && previous === 'detail' && screen === 'results') {
        dissolve(app, old, true)
        entrance(app.querySelector('.results-grid'), 0, 14, 460)
      }
      return
    }
    const scene = document.createElement('div')
    scene.className = 'scene'
    scene.innerHTML = content
    // Keep the reflections on the same animation clock across screens.
    scene.style.setProperty('--phase', phase)
    const down = screen === 'search'
    let flight
    const returningHome = transition && screen === 'home' && previous !== 'search'
    const exitingUp = returningHome && old.dataset.exit === 'up'
    if (returningHome || start?.width) {
      const departing = document.createElement('div')
      departing.className = 'departing'
      departing.append(old)
      if (returningHome) {
        // Preserve the drag offset and mask the outgoing screen as it leaves the viewport.
        old.inert = true
        app.replaceChildren(scene, departing)
        old.animate([
          {transform: 'translateY(0)', opacity: 1},
          {transform: exitingUp ? 'translateY(-103%)' : 'translateY(103%)', opacity: 0}
        ], {duration: 680, easing: 'cubic-bezier(.24,.62,.25,1)', fill: 'forwards'})
          .onfinish = () => departing.remove()
      } else {
        app.replaceChildren(departing, scene)
        // Reuse the sphere itself. The outgoing slot keeps its size in the field.
        scene.querySelector('.traveller').replaceWith(source)
        leave(old, down)
        flight = roll(scene, start, down)
      }
    } else {
      app.replaceChildren(scene)
    }
    watchPhotos(scene)
    if (down) revealSearch(app, scene, flight)
    else welcome(scene, previous, exitingUp)
  }

  function bounceHeart(button) {
    if (reduced.matches) return
    const heart = button.querySelector('.icon')
    heart.animate([
      {transform: 'scale(.68)', easing: ease},
      {transform: 'scale(1.36)', offset: .29, easing: 'ease-in-out'},
      {transform: 'scale(.9)', offset: .56, easing: 'ease-in-out'},
      {transform: 'scale(1.055)', offset: .78, easing: 'ease-out'},
      {transform: 'scale(1)'}
    ], {duration: 540})

    // Keep the small hearts upright as they fan out around the fixed button.
    const burst = document.createElement('span')
    burst.className = 'heart-burst'
    burst.setAttribute('aria-hidden', 'true')
    button.append(burst)
    const count = 7
    for (let i = 0; i < count; i++) {
      const mini = heart.cloneNode()
      burst.append(mini)
      const angle = 360 * i / count
      const tilt = i % 2 ? 14 : -12
      const pose = (radius, scale) =>
        `rotate(${angle}deg) translateY(-${radius}px) rotate(${tilt - angle}deg) scale(${scale})`
      const flight = mini.animate([
        {transform: pose(10, .08), opacity: 0, easing: 'ease-out'},
        {transform: pose(19, i % 2 ? .26 : .31), opacity: .88, offset: .3, easing: 'ease-out'},
        {transform: pose(24, .23), opacity: .58, offset: .62, easing: 'ease-in'},
        {transform: pose(28, .08), opacity: 0}
      ], {duration: 580, delay: 145, fill: 'both'})
      if (i === count - 1) flight.onfinish = () => burst.remove()
    }
  }

  const pressDuration = 340
  function pressMicrophone(mic, done) {
    if (reduced.matches) return done()
    const timing = {duration: pressDuration, easing: 'cubic-bezier(.34,0,.22,1)'}
    mic.animate([
      {boxShadow: '0 0 0 0 #ffffff00'},
      {boxShadow: '0 0 0 5px #ffffff94', offset: .28},
      {boxShadow: '0 0 0 28px #ffffff00'}
    ], timing)
    mic.animate([
      {transform: 'scale(1)', backgroundColor: '#fff'},
      {transform: 'scale(.84)', backgroundColor: '#d2f5ef', offset: .32},
      {transform: 'scale(1.035)', backgroundColor: '#fff', offset: .76},
      {transform: 'scale(1)', backgroundColor: '#fff'}
    ], timing).onfinish = done
  }

  return {show, beginHomeSlide, bounceHeart, pressMicrophone, get pressDuration() { return reduced.matches ? 0 : pressDuration }}
})()

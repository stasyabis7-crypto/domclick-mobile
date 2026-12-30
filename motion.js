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
    const input = scene.querySelector('input')
    const hint = scene.querySelector('.hint')
    let index = input ? 1 : 0
    let length = 0
    let erasing = false
    let timer
    function display(value) {
      // Keep the input empty, so the microphone stays available until real input.
      if (input) input.placeholder = value || ' '
      else hint.textContent = value
    }
    function step() {
      if (!scene.isConnected || scene.inert || input?.value || input === document.activeElement) return
      if (reduced.matches) return display(input ? 'Напиши запрос' : 'Найти или спросить ИИ')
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
      timer = setTimeout(step, wait)
    }
    input?.addEventListener('focus', () => {
      clearTimeout(timer)
      display('')
    })
    input?.addEventListener('blur', () => {
      if (input.value) return
      length = 0
      erasing = false
      timer = setTimeout(step, 280)
    })
    display('')
    timer = setTimeout(step, delay)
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
        {filter: 'blur(24px) brightness(.69)', transform: 'scale(1.18)'},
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

  // Only a photo that is still loading needs a placeholder. Leave text and actions live.
  function watchPhotos(root) {
    for (const img of root.querySelectorAll('img[src$=".png"]')) {
      const surface = img.parentElement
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
        const skeleton = document.createElement('span')
        skeleton.className = 'skeleton'
        skeleton.setAttribute('aria-hidden', 'true')
        surface.prepend(skeleton)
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

  function revealListing(scene) {
    entrance(scene.querySelector('.listing'), 0, 32, 760, .965)
    revealContents(scene.querySelector('.listing'), 70)
    scene.querySelectorAll('header button').forEach((button, i) =>
      entrance(button, i * 55, -12, 560, .92))
    entrance(scene.querySelector('.bar .white'), 205, 23, 620, .97)
    entrance(scene.querySelector('[data-action="save"]'), 275, 20, 550, .85)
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
    scene.querySelectorAll('header button').forEach((item, i) =>
      entrance(item, start + 95 + 35 * i, -11, 550, .94))
    scene.querySelectorAll('.tile').forEach((item, i) => {
      const delay = start + 145 + 88 * i
      entrance(item, delay, 34, 640, .978)
      revealContents(item, delay + 65)
    })
    entrance(scene.querySelector('input'), start + 365, 22)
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

  function show(phone, app, screen, content) {
    const previous = phone.dataset.screen
    const phase = `-${document.timeline.currentTime || 0}ms`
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
      app.innerHTML = screen === 'detail' ? content : `<div class="scene">${content}</div>`
      if (!reduced.matches) watchPhotos(app)
      if (!reduced.matches && screen === 'voice') {
        const mic = app.querySelector('[data-action="stop"]')
        entrance(app.querySelector('.listening h1'), 40, 14, 540)
        const beats = typeTranscript(app.querySelector('.listening p'))
        playWaves(app, mic, beats, reduced)
      }
      if (!reduced.matches && screen === 'results' && (previous === 'search' || previous === 'voice')) {
        if (old) {
          old.inert = true
          old.querySelector('header').remove()
          app.prepend(old)
          old.animate([
            {opacity: 1}, {opacity: 0, transform: 'translateY(16px)', filter: 'blur(6px)'}
          ], {duration: 230, easing: 'ease-out', fill: 'forwards'}).onfinish = () => old.remove()
        }
        entrance(app.querySelector('.query'), 90, 14, 490, .97)
        revealResults(app)
      }
      if (!reduced.matches && screen === 'detail') {
        const scene = app.querySelector('.detail-scene')
        scene.style.setProperty('--phase', phase)
        revealListing(scene)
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
        // Preserve the drag offset and mask the outgoing screen as it passes the status bar.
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

  return {show, bounceHeart, pressMicrophone, get pressDuration() { return reduced.matches ? 0 : pressDuration }}
})()

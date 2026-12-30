const app = document.querySelector('#app')
const dialog = document.querySelector('dialog')
const phone = document.querySelector('#phone')
const example = 'Найди двушку в Нижнем Новгороде до 18 млн ₽'
const suggestions = [
  ['Двушка до 18 млн ₽', 'По бюджету', 'budget', example],
  ['Квартира в центре города', 'По району', 'center', 'Найди квартиру в центре Нижнего Новгорода'],
  ['До метро пешком 10 минут', 'По времени в пути', 'metro', 'Найди квартиру в 10 минутах пешком от метро']
]
const listings = {
  park: { title: 'Вид на парк', price: '16,8', area: 44, floor: '6', address: 'Нижний Новгород' },
  river: { title: 'Вид на реку', price: '17,5', area: 48, floor: '17', address: 'Нижневолжская наб., д. 3' }
}

// Each page load starts a fresh demo, including for visitors of the previous version.
try { localStorage.removeItem('domclick.favorites') } catch {}
let saved = []
const recent = []
let state = { screen: 'home', depth: 0 }
let timer
history.replaceState(state, '')

function go(screen, changes = {}, replace = false) {
  state = { ...state, ...changes, screen, depth: state.depth + (replace ? 0 : 1) }
  history[replace ? 'replaceState' : 'pushState'](state, '')
  render()
}

window.addEventListener('popstate', e => {
  state = e.state || { screen: 'home', depth: 0 }
  render()
})

function search(query) {
  if (!recent.includes(query)) recent.unshift(query)
  go('results', { query }, state.screen === 'voice')
}

function toggleSaved() {
  const id = state.id
  const removing = saved.includes(id)
  saved = removing ? saved.filter(key => key !== id) : [id, ...saved]
  const save = app.querySelector('[data-action="save"]')
  save.setAttribute('aria-pressed', String(!removing))
  save.setAttribute('aria-label', removing ? 'В избранное' : 'Убрать из избранного')
  save.innerHTML = icon(removing ? 'heart' : 'heart-filled')
  app.querySelector('.save-notice')?.remove()
  if (!removing) {
    screenMotion.bounceHeart(save)
    showSavedNotice()
  }
}

function showSavedNotice() {
  const notice = document.createElement('aside')
  notice.className = 'glass save-notice'
  notice.innerHTML = `<div class="notice-top">
      <span role="status">Квартира добавлена в избранное</span>
      <button type="button" class="dismiss" aria-label="Закрыть уведомление">${icon('close')}</button>
    </div>
    <span class="blue">Посмотреть все</span>`
  app.querySelector('.detail-scene').prepend(notice)
  let timeout
  function dismiss() {
    clearTimeout(timeout)
    if (!notice.isConnected || notice.inert) return
    if (notice.matches(':focus-within')) app.focus({preventScroll: true})
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return notice.remove()
    notice.inert = true
    notice.animate([{opacity: 0, transform: 'translateY(-40px) scale(.96)'}], {
      duration: 380, easing: 'cubic-bezier(.4,0,.24,1)', fill: 'forwards'
    }).onfinish = () => notice.remove()
  }
  notice.querySelector('.dismiss').addEventListener('click', dismiss)
  notice.addEventListener('swipeup', dismiss)
  notice.addEventListener('focusin', () => clearTimeout(timeout))
  notice.addEventListener('focusout', () => { timeout = setTimeout(dismiss, 1800) })
  timeout = setTimeout(dismiss, 5500)
}

// A new query can start from a listing several entries after home.
function returnHome() {
  if (state.depth) history.go(-state.depth)
  else go('home', {}, true)
}

function escapeText(value) {
  const span = document.createElement('span')
  span.textContent = value
  return span.innerHTML
}

const icon = name => `<img class="icon" src="assets/${name}.svg" alt="">`
const photo = name => `<img src="assets/${name}.png" alt="">`
const button = (action, label, content, classes = 'glass round') =>
  `<button type="button" class="${classes}" data-action="${action}" aria-label="${label}">${content}</button>`

function pearl() {
  return `<span class="pearl" aria-hidden="true">${['shine','lilac','blue','light'].map(
    name => `<img src="assets/${name}.svg" alt="">`).join('')}</span>`
}

function assistantOrb() {
  return `<span class="orb-slot" aria-hidden="true">
    <span class="traveller">
      <span class="float">${pearl()}</span>
    </span>
  </span>`
}

function header() {
  const { screen } = state
  let tools
  if (screen === 'results') {
    tools = `<span class="glass round plus">${icon('plus')}</span>
      <span class="glass round history">${icon('history')}</span>`
  } else if (screen === 'detail') {
    tools = button('new', 'Перейти в ИИ-поиск', assistantOrb(), 'round assistant')
  } else {
    tools = button('history', 'История запросов', icon(screen === 'search' ? 'recent' : 'history'), 'glass round history')
  }
  return `<header>
    ${button('back', 'Назад', icon('back'))}
    <div class="row">${tools}</div>
  </header>`
}

function stats(pairs) {
  return `<span class="stats">${pairs.map(([value, label]) =>
    `<span><strong>${value}</strong><small>${label}</small></span>`).join('')}</span>`
}

function tile(title, subtitle, name, action) {
  const classes = `glass tile ${name === 'river' ? 'river' : ''}`
  const content = `<span class="tile-photo">${photo(name)}</span>
    <span class="tile-copy"><strong>${title}${icon('open')}</strong><small>${subtitle}</small></span>`
  return action
    ? `<button class="${classes}" data-action="${action}">${content}</button>`
    : `<div class="${classes}">${content}</div>`
}

function home() {
  return `<header>
    <div class="glass services">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 18H4M20 12H4M20 6H4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>Все сервисы</div>
    <div class="profile"><img src="assets/portrait.png" alt="Настя"></div>
  </header>
  <section class="greeting ${saved.length ? 'has-saved' : ''}">
    <div class="city">${icon('pin')}Нижний Новгород${icon('down')}</div>
    <h1>Доброе утро, <br>Настя!</h1>
  </section>
  <section class="dock">
    <div class="glass panel widget">
      <span class="widget-head">
        <span class="heading">Квартиры<br>в <span>Нижнем Новгороде</span></span>
        <span class="minis">${photo('mini-river')}${photo('mini-park')}<span class="blue">+5</span></span>
      </span>
      <span class="tags"><span>Покупка</span><span>2 комнаты</span></span>
      ${stats([['42 м²','Площадь от'],['18 млн ₽','Цена до'],['32','Найдено']])}
    </div>
    ${saved.slice(0,1).map(id => tile(listings[id].address, listings[id].title, id)).join('')}
    <div class="bar">
      <button class="field" data-action="new" aria-label="Найти или спросить ИИ">
        <span class="hint" aria-hidden="true">Найти или спросить ИИ</span>${assistantOrb()}
      </button>
      <span class="blue round">${icon('settings')}</span>
    </div>
  </section>`
}

function searchView() {
  return `${header()}
  <section class="intro">
    <div class="orb">${assistantOrb()}</div>
    <h1>Что будем искать?</h1>
    <p>Скажи или напиши, где ищешь жильё,<br>сколько нужно комнат и какой бюджет</p>
  </section>
  <section class="dock">
    ${suggestions.map(([title, sub, name]) => tile(title, sub, name, name)).join('')}
    <form class="bar">
      <input type="text" placeholder="Напиши запрос" aria-label="Напиши запрос" enterkeyhint="search" autocomplete="off" maxlength="120">
      ${button('voice','Голосовой запрос',icon('mic'),'blue round')}
      <button type="submit" class="blue round send" aria-label="Найти">${icon('arrow')}</button>
    </form>
  </section>`
}

function voice() {
  return `${header()}
    <section class="listening">
      <div class="orb">${button('stop','Завершить голосовой запрос',icon('mic'),'round white')}</div>
      <h1 aria-label="Слушаю…">Слушаю<span class="listening-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></h1>
      <p>«Найди двушку в Нижнем Новгороде<br>до 18 млн ₽»</p>
    </section>`
}

function card(id) {
  const flat = listings[id]
  return `<button class="card ${id}" data-action="${id}">
    <span class="preview">
      <span class="cover">
        ${photo(id)}
        <span class="glass arrow">${icon('arrow')}</span>
        <span class="glass price">${flat.price} млн ₽</span>
      </span>
    </span>
    <span class="caption">${flat.title}
      <small>${flat.area} м², ${flat.floor}-й этаж</small>
    </span>
  </button>`
}

function branches() {
  // Keep the strokes tangent to the flared ends as the card spacing changes.
  return `<div class="threads" aria-hidden="true">
    <svg viewBox="0 0 188 100" preserveAspectRatio="none">
      <path d="M62 0 H126 C101 0 95.2 1 95.2 12 H92.8 C92.8 1 87 0 62 0Z"/>
      <path d="M94 12 Q94 18 89 24 C92 21 92 20 94 20 C96 20 96 21 99 24 Q94 18 94 12Z"/>
      ${[0,188].map(x => `
        <path class="branch" d="M94 11 C94 49 ${x} 51 ${x} 86"/>
        <path transform="translate(${x} 100)" d="M-28 0 C-6 0 -1.2 -2 -1.2 -15 H1.2 C1.2 -2 6 0 28 0Z"/>`).join('')}
    </svg>
  </div>`
}

function results() {
  return `${header()}
    <div class="glass query">Найдено 2 двушки<br>в Нижнем Новгороде</div>
    <div class="results-grid">
      <div class="split">${branches()}</div>
      <div class="cards">${card('park')}${card('river')}</div>
      <small class="difference">У парка на 700 тыс. ₽ дешевле,<br>у реки на 4 м² больше</small>
    </div>
    <section class="actions">
      <div class="row">
        <span class="glass">До 17 млн ₽</span>
        <span class="glass">От 45 м²</span>
      </div>
      <div class="row">
        <span class="glass">Фильтры</span>
        <span class="white">Сравнить</span>
        <span class="glass">На карте</span>
      </div>
    </section>`
}

function detail() {
  const flat = listings[state.id]
  const favorite = saved.includes(state.id)
  return `<div class="scene detail-scene">
    <div class="interior">${photo(state.id)}</div>${header()}
    <section class="dock">
      <div class="glass panel listing ${state.id}">
        <span class="amount">${flat.price} млн ₽</span>${icon('arrow')}
        <strong>${flat.address}</strong>
        <span class="tags"><span>${flat.title}</span></span>
        ${stats([['2','Комнат'],[flat.area+' м²','Площадь'],[state.id === 'river' ? '17 из 24' : '6','Этаж']])}
      </div>
      <div class="bar">
        <span class="white">Посмотреть на карте</span>
        <button class="glass round" aria-label="${favorite ? 'Убрать из избранного' : 'В избранное'}" aria-pressed="${favorite}" data-action="save">${icon(favorite ? 'heart-filled' : 'heart')}</button>
      </div>
    </section>
  </div>`
}

function menu(title, items) {
  clearTimeout(timer)
  dialog.innerHTML = `<h2 id="dialog-title">${title}</h2>${items.map(([action, label]) =>
    `<button class="glass" data-action="${action}">${escapeText(label)}</button>`).join('')}
    <button class="white" data-action="close">Закрыть</button>`
  dialog.showModal()
}

const actions = {
  back: () => history.back(),
  new: () => go('search'),
  voice: () => go('voice'),
  stop: finishVoice,
  river: () => go('detail', {id: 'river'}),
  park: () => go('detail', {id: 'park'}),
  save: toggleSaved,
  history: () => menu('История запросов', (recent.length ? recent : [example]).map((q,i) => ['recent-'+i, q]))
}

// A gesture belongs to the surface where it started, even after leaving its bounds.
let swipe
let dragged = false

function cancelSwipe() {
  swipe?.slide?.cancel()
  if (swipe?.surface) {
    swipe.surface.classList.remove('pulling')
    swipe.surface.style.removeProperty('--pull')
  }
  swipe = null
}

app.addEventListener('pointerdown', event => {
  dragged = false
  cancelSwipe()
  const scene = app.querySelector('.scene:not([inert])')
  if (!scene || dialog.open || !event.isPrimary || event.button !== 0 || event.target.closest('input')) return
  if (window.visualViewport?.scale > 1) return
  const notice = event.target.closest('.save-notice')
  swipe = {
    notice,
    id: event.pointerId, x: event.clientX, y: event.clientY,
    direction: state.screen === 'home' ? -1 : state.screen === 'detail' ? 0 : 1,
    surface: notice || scene
  }
})

app.addEventListener('pointermove', event => {
  if (event.pointerId !== swipe?.id) return
  const dx = Math.abs(event.clientX - swipe.x)
  const dy = event.clientY - swipe.y
  if (!dragged) {
    if (Math.hypot(dx, dy) < 10) return
    // The listing accepts both directions. Only an upward drag dismisses its notice.
    if (!swipe.direction) swipe.direction = Math.sign(dy)
    if (swipe.notice && swipe.direction > 0) {
      swipe.notice = null
      swipe.surface = app.querySelector('.detail-scene')
    }
    dragged = true
    app.setPointerCapture(event.pointerId)
    if (dy * swipe.direction <= dx) return cancelSwipe()
    swipe.surface?.classList.add('pulling')
    if (!swipe.notice && swipe.surface?.classList.contains('detail-scene')) {
      swipe.slide = screenMotion.beginHomeSlide(swipe.surface, swipe.direction, home())
    }
  }
  const delta = Math.max(0, dy * swipe.direction - 10)
  if (swipe.slide) return swipe.slide.move(delta)
  const pull = swipe.notice ? -delta : swipe.direction * 72 * Math.tanh(delta / 100)
  swipe.surface?.style.setProperty('--pull', `${pull}px`)
})

app.addEventListener('pointerup', event => {
  if (event.pointerId !== swipe?.id) return
  const dy = event.clientY - swipe.y
  const direction = swipe.direction || Math.sign(dy)
  const distance = dy * direction
  const dx = Math.abs(event.clientX - swipe.x)
  const notice = direction < 0 && swipe.notice
  if (distance < (notice ? 32 : 52) || distance < dx * 1.35 || dialog.open) return cancelSwipe()
  dragged = true
  swipe = null
  if (notice) return notice.dispatchEvent(new Event('swipeup'))
  if (state.screen === 'home') actions.new()
  else {
    const scene = app.querySelector('.scene:not([inert])')
    if (scene) scene.dataset.exit = direction < 0 ? 'up' : 'down'
    returnHome()
  }
})

app.addEventListener('pointercancel', cancelSwipe)
app.addEventListener('lostpointercapture', event => {
  if (event.target === app && event.pointerId === swipe?.id) cancelSwipe()
})

document.addEventListener('click', event => {
  // A swipe starting on a card must not also activate it on release.
  if (dragged && event.detail && app.contains(event.target)) return
  const target = event.target.closest('[data-action]')
  if (event.target === dialog) dialog.close()
  if (!target) return
  if (dialog.open) dialog.close()
  const key = target.dataset.action
  const suggestion = suggestions.find(item => item[2] === key)
  if (suggestion) search(suggestion[3])
  else if (key.startsWith('recent-')) search(recent[Number(key.slice(7))] || example)
  else actions[key]?.()
})

app.addEventListener('submit', e => {
  e.preventDefault()
  const value = e.target.querySelector('input').value.trim()
  if (value) search(value)
})

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || dialog.open) return
  if (state.depth) history.back()
})

function finishVoice() {
  const mic = app.querySelector('[data-action="stop"]')
  if (!mic || mic.disabled) return
  clearTimeout(timer)
  mic.disabled = true
  screenMotion.pressMicrophone(mic, () => {
    if (!mic.isConnected) return
    mic.disabled = false
    if (!dialog.open) search(example)
  })
}

function schedule() {
  clearTimeout(timer)
  if (state.screen === 'voice') timer = setTimeout(finishVoice, 3500 - screenMotion.pressDuration)
}
dialog.addEventListener('close', schedule)
function render() {
  cancelSwipe()
  if (dialog.open) dialog.close()
  const content = ({home, search: searchView, voice, results, detail})[state.screen]()
  screenMotion.show(phone, app, state.screen, content, state.id)
  // Fetch the next screen's photos before the user reaches the cards.
  const next = state.screen === 'home' ? ['budget', 'center', 'metro']
    : state.screen === 'search' ? ['park','river'] : []
  for (const name of next) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = 'assets/' + name + '.png'
  }
  app.focus({preventScroll: true})
  schedule()
}

function resize() {
  const vv = window.visualViewport
  const typing = document.activeElement?.tagName === 'INPUT'
  const height = typing && vv ? vv.height : window.innerHeight
  phone.style.setProperty('--available', height + 'px')
  phone.classList.toggle('typing', typing && height < 560)
  if (typing && vv) phone.style.setProperty('--offset', vv.offsetTop + 'px')
  else phone.style.removeProperty('--offset')
}
window.visualViewport?.addEventListener('resize', resize)
window.visualViewport?.addEventListener('scroll', resize)
window.addEventListener('resize', resize)
document.addEventListener('focusin', resize)
document.addEventListener('focusout', () => requestAnimationFrame(resize))
resize()
render()

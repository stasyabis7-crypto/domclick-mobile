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

let saved = []
try {
  const ids = JSON.parse(localStorage.getItem('domclick.favorites'))
  if (Array.isArray(ids)) saved = ids.filter(id => Object.hasOwn(listings, id))
} catch {}
const recent = []
let state = { screen: 'home', depth: 0 }
let timer
let addedFavorite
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
  try { localStorage.setItem('domclick.favorites', JSON.stringify(saved)) } catch {}
  addedFavorite = !removing
  const save = app.querySelector('[data-action="save"]')
  save.disabled = true
  save.innerHTML = icon(removing ? 'heart' : 'heart-filled')
  returnHome()
}

function showSavedNotice() {
  const notice = document.createElement('aside')
  notice.className = 'glass save-notice'
  notice.innerHTML = `<div class="notice-top">
      <span role="status">Квартира добавлена в избранное</span>
      <button type="button" class="dismiss" aria-label="Закрыть уведомление">${icon('close')}</button>
    </div>
    <button type="button" class="blue" data-action="favorites">Посмотреть все</button>`
  app.prepend(notice)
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
  notice.addEventListener('focusin', () => clearTimeout(timeout))
  notice.addEventListener('focusout', () => { timeout = setTimeout(dismiss, 1800) })
  timeout = setTimeout(dismiss, 5500)
}

function showFavorites() {
  app.querySelector('.save-notice')?.remove()
  dialog.innerHTML = `<h2 id="dialog-title" tabindex="-1" autofocus>Избранное</h2>
    ${saved.map(id => {
      const flat = listings[id]
      return tile(flat.title, `${flat.price} млн ₽ · ${flat.area} м²`, id, id)
    }).join('')}
    <button type="button" class="white" data-action="close">Закрыть</button>`
  dialog.showModal()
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

function pearl(detail = false) {
  return `<span class="pearl" aria-hidden="true">${['shine','lilac','blue','light'].map(
    name => `<img src="assets/${detail ? 'detail-' : ''}${name}.svg" alt="">`).join('')}</span>`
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
    tools = button('new', 'Домклик ИИ', 'Домклик ИИ' + pearl(true), 'brand')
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
    <div class="glass services">${icon('menu')}Все сервисы</div>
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
      <h1>Слушаю…</h1>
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
  // Map the two ends to the card centers. The flared joins meet the glass tangentially.
  return `<svg viewBox="0 0 188 100" preserveAspectRatio="none" aria-hidden="true">
    <path class="root" d="M74 0 H114 C98 0 94.75 2 94.75 11 H93.25 C93.25 2 90 0 74 0Z"/>
    ${[0,188].map(x => `
      <path class="branch" pathLength="1" d="M94 10 C94 53 ${x} 46 ${x} 90"/>
      <g transform="translate(${x} 100)">
        <path class="join" d="M-20 0 C-5 0 -.75 -2 -.75 -11 H.75 C.75 -2 5 0 20 0Z"/>
      </g>`).join('')}
  </svg>`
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
  return `<div class="interior">${photo(state.id)}</div>${header()}
    <section class="dock">
      <button class="glass panel listing ${state.id}" data-action="expand">
        <span class="amount">${flat.price} млн ₽</span>${icon('arrow')}
        <strong>${flat.address}</strong>
        <span class="tags"><span>${flat.title}</span></span>
        ${stats([['2','Комнат'],[flat.area+' м²','Площадь'],[state.id === 'river' ? '17 из 24' : '6','Этаж']])}
      </button>
      <div class="bar">
        <button class="white" data-action="map">Посмотреть на карте</button>
        <button class="glass round" aria-label="${favorite ? 'Убрать из избранного' : 'В избранное'}" aria-pressed="${favorite}" data-action="save">${icon(favorite ? 'heart-filled' : 'heart')}</button>
      </div>
    </section>`
}
function menu(title, items) {
  clearTimeout(timer)
  dialog.innerHTML = `<h2 id="dialog-title">${title}</h2>${items.map(([action, label]) =>
    `<button class="glass" data-action="${action}">${escapeText(label)}</button>`).join('')}
    <button class="white" data-action="close">Закрыть</button>`
  dialog.showModal()
}

function showMap() {
  const id = state.id
  const address = id === 'river' ? 'Нижний Новгород, ' + listings.river.address : 'Нижний Новгород'
  window.open('https://yandex.ru/maps/?text=' + encodeURIComponent(address), '_blank', 'noopener,noreferrer')
}

const actions = {
  back: () => history.back(),
  new: () => go('search'),
  voice: () => go('voice'),
  stop: finishVoice,
  river: () => go('detail', {id: 'river'}),
  park: () => go('detail', {id: 'park'}),
  save: toggleSaved,
  favorites: showFavorites,
  history: () => menu('История запросов', (recent.length ? recent : [example]).map((q,i) => ['recent-'+i, q])),
  map: showMap,
  expand: () => phone.classList.toggle('photo-only')
}

// Pull the active scene so the sphere continues from its position at release.
let swipe
let dragged = false

function cancelSwipe() {
  if (swipe?.scene) {
    swipe.scene.classList.remove('pulling')
    swipe.scene.style.removeProperty('--pull')
  }
  swipe = null
}

app.addEventListener('pointerdown', event => {
  dragged = false
  cancelSwipe()
  if (state.screen !== 'home' && state.screen !== 'search') return
  if (dialog.open || !event.isPrimary || event.button !== 0 || event.target.closest('input')) return
  if (window.visualViewport?.scale > 1) return
  swipe = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    direction: state.screen === 'home' ? -1 : 1,
    scene: app.querySelector('.scene:not([inert])')
  }
})

app.addEventListener('pointermove', event => {
  if (event.pointerId !== swipe?.id) return
  const dx = Math.abs(event.clientX - swipe.x)
  const distance = (event.clientY - swipe.y) * swipe.direction
  if (!dragged) {
    if (Math.hypot(dx, distance) < 10) return
    dragged = true
    app.setPointerCapture(event.pointerId)
    if (distance <= dx) return cancelSwipe()
    swipe.scene?.classList.add('pulling')
  }
  const pull = swipe.direction * 72 * Math.tanh(Math.max(0, distance - 10) / 100)
  swipe.scene?.style.setProperty('--pull', `${pull}px`)
})

app.addEventListener('pointerup', event => {
  if (event.pointerId !== swipe?.id) return
  const distance = (event.clientY - swipe.y) * swipe.direction
  const dx = Math.abs(event.clientX - swipe.x)
  if (distance < 52 || distance < dx * 1.35 || dialog.open) return cancelSwipe()
  dragged = true
  swipe = null
  if (state.screen === 'search') returnHome()
  else actions.new()
})

app.addEventListener('pointercancel', cancelSwipe)
app.addEventListener('lostpointercapture', event => {
  if (event.target === app && event.pointerId === swipe?.id) cancelSwipe()
})

document.addEventListener('click', event => {
  // A swipe starting on a card must not also activate it on release.
  if (dragged && event.detail && app.contains(event.target)) return
  if (phone.classList.contains('photo-only')) {
    phone.classList.remove('photo-only')
    return
  }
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
  if (phone.classList.contains('photo-only')) phone.classList.remove('photo-only')
  else if (state.depth) history.back()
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
  phone.classList.remove('photo-only')
  const content = ({home, search: searchView, voice, results, detail})[state.screen]()
  screenMotion.show(phone, app, state.screen, content)
  if (state.screen === 'home' && addedFavorite) showSavedNotice()
  addedFavorite = false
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

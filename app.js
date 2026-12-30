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
let state = { screen: 'home', query: example, filter: '', depth: 0 }
let timer
history.replaceState(state, '')

function go(screen, changes = {}, replace = false) {
  state = { ...state, ...changes, screen, depth: state.depth + (replace ? 0 : 1) }
  history[replace ? 'replaceState' : 'pushState'](state, '')
  render()
}

window.addEventListener('popstate', e => {
  state = e.state || { screen: 'home', query: example, filter: '', depth: 0 }
  render()
})

function search(query) {
  if (!recent.includes(query)) recent.unshift(query)
  go('loading', { query, filter: '' }, state.screen === 'voice')
}

function toggleSaved() {
  const id = state.id
  const removing = saved.includes(id)
  saved = removing ? saved.filter(key => key !== id) : [id, ...saved]
  try { localStorage.setItem('domclick.favorites', JSON.stringify(saved)) } catch {}
  if (!removing) {
    app.querySelector('[data-action="save"]').innerHTML = icon('done')
  }
  returnHome()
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

const icon = name => `<img src="assets/${name}.svg" alt="">`
const photo = name => `<img src="assets/${name}.png" alt="">`
const button = (action, label, content, classes = 'glass round') =>
  `<button type="button" class="${classes}" data-action="${action}" aria-label="${label}">${content}</button>`

function pearl(detail = false) {
  return `<span class="pearl" aria-hidden="true">${['shine','lilac','blue','light'].map(
    name => icon((detail ? 'detail-' : '') + name)).join('')}</span>`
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
  return `<header>
    ${button('back', 'Назад', icon('back'))}
    <div class="row">
      ${screen === 'results' ? button('new', 'Новый запрос', icon('plus')) : ''}
      ${screen === 'detail'
        ? button('new', 'Домклик ИИ', 'Домклик ИИ' + pearl(true), 'brand')
        : button('history', 'История запросов', icon(screen === 'search' ? 'recent' : 'history'))}
    </div>
  </header>`
}

function stats(pairs) {
  return `<span class="stats">${pairs.map(([value, label]) =>
    `<span><strong>${value}</strong><small>${label}</small></span>`).join('')}</span>`
}

function tile(title, subtitle, name, action) {
  return `<button class="glass tile ${name === 'river' ? 'river' : ''}" data-action="${action}">
    <span class="tile-photo">${photo(name)}</span>
    <span class="tile-copy"><strong>${title}${icon('open')}</strong><small>${subtitle}</small></span>
  </button>`
}

function home() {
  return `<header>
    <button class="glass services" data-action="services">${icon('menu')}Все сервисы</button>
    ${button('profile','Профиль Насти', photo('portrait'), 'profile')}
  </header>
  <section class="greeting ${saved.length ? 'has-saved' : ''}">
    <button class="city" data-action="city">${icon('pin')}Нижний Новгород${icon('down')}</button>
    <h1>Доброе утро, <br>Настя!</h1>
  </section>
  <section class="dock">
    <button class="glass panel widget" data-action="matches">
      <span class="widget-head">
        <span class="heading">Квартиры<br>в <span>Нижнем Новгороде</span></span>
        <span class="minis">${photo('mini-river')}${photo('mini-park')}<span class="blue">+5</span></span>
      </span>
      <span class="tags"><span>Покупка</span><span>2 комнаты</span></span>
      ${stats([['42 м²','Площадь от'],['18 млн ₽','Цена до'],['32','Найдено']])}
    </button>
    ${saved.slice(0,1).map(id => tile(listings[id].address, listings[id].title, id, id)).join('')}
    <div class="bar">
      <button class="field" data-action="new">Найти или спросить ИИ${assistantOrb()}</button>
      ${button('filters','Фильтры', icon('settings'),'blue round')}
    </div>
  </section>`
}

function searchView() {
  return `${header()}
  <section class="intro">
    <div class="orb">
      <span class="figma-dots" aria-hidden="true">${icon('halo')}</span>
      ${assistantOrb()}
    </div>
    <h1>Что будем искать?</h1>
    <p>Скажи или напиши, где ищешь жильё,<br>сколько нужно комнат и какой бюджет</p>
  </section>
  <section class="dock">
    ${suggestions.map(([title, sub, name]) => tile(title, sub, name, name)).join('')}
    <form class="bar">
      <input type="text" placeholder="Напиши запрос" aria-label="Напиши запрос" enterkeyhint="search" autocomplete="off" maxlength="120">
      ${button('voice','Голосовой запрос',icon('mic'),'blue round')}
      <button type="submit" class="blue round send" aria-label="Найти">↑</button>
    </form>
  </section>`
}

function voice() {
  return `${header()}
    <section class="listening">
      <div class="orb">${icon('particles')}${button('stop','Завершить голосовой запрос',icon('stop'),'round white')}</div>
      <h1>Слушаю…</h1>
      <p>«Найди двушку в Нижнем Новгороде<br>до 18 млн ₽»</p>
    </section>`
}

function queryBox() {
  const text = state.query === example ? 'Найди двушку в Нижнем Новгороде<br>до 18 млн ₽' : escapeText(state.query)
  return `<button data-action="new" class="glass query"><span>${text}</span></button>`
}

function loading() {
  return `${header()}${queryBox()}
    <div class="connector">${icon('connector')}</div>
    <div class="progress">
      <div class="outline"></div>
      <div class="axis horizontal"></div><div class="axis horizontal lower"></div>
      ${['left','right'].map(side => `<div class="axis vertical ${side}">${icon('dot')}${icon('reflection')}${icon('dot')}</div>`).join('')}
      ${pearl()}
      <small>0%</small>
    </div>
    <p class="loading" role="status">${state.query === example ? 'Ищу квартиры до 18 млн ₽' : 'Ищу квартиры'}</p>`
}

function card(id) {
  const flat = listings[id]
  return `<button class="card ${id}" data-action="${id}">
    <span class="cover">
      ${photo(id)}
      <span class="glass arrow">${icon('arrow')}</span>
      <span class="glass price">${flat.price} млн ₽</span>
    </span>
    ${flat.title}
    <small>${flat.area} м² · ${flat.floor}-й этаж</small>
  </button>`
}

function results() {
  return `${header()}${queryBox()}
    <div class="results-grid">
      <div class="split">${icon(state.filter ? 'connector' : 'split')}</div>
      <div class="cards">${state.filter ? card(state.filter) : card('park') + card('river')}</div>
      <small class="difference">${state.filter ? listings[state.filter].title :
        'У парка на 700 тыс. ₽ дешевле,<br>у реки на 4 м² больше'}</small>
    </div>
    <section class="actions">
      <div class="row">
        <button class="glass" data-action="cheaper" aria-pressed="${state.filter === 'park'}">До 17 млн ₽</button>
        <button class="glass" data-action="larger" aria-pressed="${state.filter === 'river'}">От 45 м²</button>
      </div>
      <div class="row">
        <button class="glass" data-action="filters">Фильтры</button>
        <button class="white" data-action="compare">Сравнить</button>
        <button class="glass" data-action="map">На карте</button>
      </div>
    </section>`
}

function detail() {
  const flat = listings[state.id]
  const favorite = saved.includes(state.id)
  return `<div class="interior">${photo(state.id)}</div>${header()}
    <section class="dock">
      <button class="glass panel listing ${state.id}" data-action="expand">
        <span class="amount">${flat.price} млн ₽</span>${icon('expand')}
        <strong>${flat.address}</strong>
        <span class="tags"><span>${flat.title}</span></span>
        ${stats([['2','Комнат'],[flat.area+' м²','Площадь'],[state.id === 'river' ? '17 из 24' : '6','Этаж']])}
      </button>
      <div class="bar">
        <button class="white" data-action="map">Посмотреть на карте</button>
        <button class="glass round" aria-label="${favorite ? 'Убрать из избранного' : 'В избранное'}" aria-pressed="${favorite}" data-action="save">${icon('heart')}</button>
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

function filter(id) {
  const filter = state.filter === id ? '' : id
  if (state.screen === 'results') go('results', {filter}, true)
  else go('results', {filter, query: example})
}

function showMap() {
  const id = state.screen === 'detail' ? state.id : state.filter
  const address = id === 'river' ? 'Нижний Новгород, ' + listings.river.address : 'Нижний Новгород'
  window.open('https://yandex.ru/maps/?text=' + encodeURIComponent(address), '_blank', 'noopener,noreferrer')
}

const actions = {
  back: () => history.back(),
  new: () => go('search', {filter: ''}),
  voice: () => go('voice'),
  stop: () => search(example),
  matches: () => go('results', {query: example, filter: ''}),
  river: () => go('detail', {id: 'river'}),
  park: () => go('detail', {id: 'park'}),
  save: toggleSaved,
  cheaper: () => filter('park'),
  larger: () => filter('river'),
  filters: () => menu('Фильтры', [['cheaper','До 17 млн ₽'],['larger','От 45 м²'],['all','Обе квартиры']]),
  all: () => filter(''),
  history: () => menu('История запросов', (recent.length ? recent : [example]).map((q,i) => ['recent-'+i, q])),
  compare: () => menu('Сравнить', Object.entries(listings).map(([id,flat]) =>
    [id, `${flat.title} · ${flat.price} млн ₽ · ${flat.area} м² · ${flat.floor}-й этаж`])),
  services: () => menu('Все сервисы', [['new','Найти или спросить ИИ'],['matches','Квартиры'],['profile','Избранное']]),
  profile: () => menu('Настя · Избранное', saved.length ? saved.map(id => [id, listings[id].title + ' · ' + listings[id].price + ' млн ₽']) : [['matches','Перейти к подборке']]),
  city: () => menu('Город', [['close','Нижний Новгород']]),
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

function schedule() {
  clearTimeout(timer)
  if (state.screen === 'voice') timer = setTimeout(actions.stop, 3500)
  if (state.screen === 'loading') timer = setTimeout(() => go('results', {}, true), 1500)
}
dialog.addEventListener('close', schedule)
function render() {
  cancelSwipe()
  if (dialog.open) dialog.close()
  phone.classList.remove('photo-only')
  const content = ({home, search: searchView, voice, loading, results, detail})[state.screen]()
  screenMotion.show(phone, app, state.screen, content)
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

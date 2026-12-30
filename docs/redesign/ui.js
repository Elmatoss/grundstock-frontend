// Shared helpers of the admin pages: formatting, tables, lists, dialogs, tooltips.
const { NOW, TEAMS, TYPES, SHIFTS, PRODUCTS, P, ORDERS, INVITES, MAILS, APPLICATIONS, MEMBERS, CLAIMS, USERS, EDITIONS, BLASTS, GROUPS, DAYS, COVER, BANK, SWAPS, PLANS, BATCHES, recount, code, mailOf } = window.DATA
const $ = (sel, root = document) => root.querySelector(sel)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${window.ICONS[name] || ''}</svg>`
const sum = (list, f = (x) => x) => list.reduce((n, x) => n + f(x), 0)
const join = (list, f) => list.map(f).join('')

// Formatting
const nf = new Intl.NumberFormat('de-DE')
const eur = (cents, always) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: always || cents % 100 ? 2 : 0 }).format(cents / 100)
const fmt = (o) => { const f = new Intl.DateTimeFormat('de-DE', o); return (d) => f.format(d) }
const date = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' })
const dayMon = fmt({ day: '2-digit', month: '2-digit' })
const clock = fmt({ hour: '2-digit', minute: '2-digit' })
const wday = fmt({ weekday: 'short', day: '2-digit', month: '2-digit' })
const longDay = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const stamp = (d) => `${date(d)}, ${clock(d)}`
const short = (d) => (date(d) === date(NOW) ? `heute, ${clock(d)}` : `${dayMon(d)} ${clock(d)}`)
const span = (s) => `${clock(s.from)} bis ${clock(s.to)}`
const localInput = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }
const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('')

// Lookups
const team = (id) => TEAMS.find((t) => t.id === id)
const shiftOf = (id) => SHIFTS.find((s) => s.id === id)
const orderOf = (ref) => ORDERS.find((o) => o.ref === ref)
const ME = USERS.find((u) => u.name === 'Louis')
// Who looks at the page, picked in the Design panel
const AS = { admin: 'Louis', orga: 'Louis', shift_lead: 'Tarek Haas', crew: 'Clara Haas', checkin: 'Jule Amann', finance: 'Magda Lindner' }
const me = () => USERS.find((u) => u.name === AS[UI.role]) || ME
const boss = () => ['admin', 'orga'].includes(UI.role)
const finance = () => ['admin', 'finance'].includes(UI.role)
const leading = (t) => t.leads.includes(me().name)
const helping = (t) => !!PLANS[t.id]?.crew.includes(me().name)
const myTeams = () => (boss() ? TEAMS : TEAMS.filter((t) => leading(t) || helping(t))).map((t) => t.id)
// Leads run their own Gewerk, orga members only look on
const runs = (id) => boss() || leading(team(id))
// What someone may open comes from the account, the Gewerke they belong to this year, and the Vorstand
const rights = () => [UI.role, TEAMS.some(leading) && 'shift_lead', TEAMS.some(helping) && 'crew', me().board && 'board']

// Small parts
const pill = (tone, ic, label) => `<span class="pill t-${tone}">${icon(ic)}${label}</span>`
const chip = (ic, tone) => `<span class="chip t-${tone}">${icon(ic)}</span>`
const avatar = (name) => `<span class="av" aria-hidden="true">${name ? esc(initials(name)) : icon('user-round')}</span>`
const teamTag = (id) => { const t = team(id); return `<span class="tag"><span class="dot rd" style="--col:${t.color}"></span>${esc(t.name)}</span>` }
const shiftText = (id) => { const s = shiftOf(id); return s ? `${esc(s.name)}, ${wday(s.from)} ${span(s)}` : '' }
const shiftCell = (id) => { const s = shiftOf(id); return s ? `<div class="cell2"><div class="tag"><i class="dot rd" style="--col:${team(s.team).color}"></i>${esc(s.name)}</div><span>${wday(s.from)} · ${span(s)}</span></div>` : '<span class="faint">keine</span>' }
const two = (a, b) => `<div class="cell2"><div>${a}</div><span>${b}</span></div>`
const meter = (parts, label) => `<div class="meter" role="img" aria-label="${esc(label)}">${join(parts.filter((p) => p[0] > 0), ([w, color, held]) => `<i class="${held ? 'held' : ''}" style="width:${w}%;--col:${color}"></i>`)}</div>`
const banner = (tone, ic, html, button = '') => `<div class="bann t-${tone}">${icon(ic)}<div class="txt">${html}</div>${button}</div>`
const none = (ic, title, text) => `<div class="none">${icon(ic)}<b>${title}</b>${text}</div>`
const head = (title, intro, acts = '', crumb = '') => `<div class="head"><div>${crumb}<h1>${title}</h1>${intro ? `<p>${intro}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`
const back = (href, label) => `<a class="crumb" href="#${href}">${icon('arrow-left')}${label}</a><br>`
const btn = (label, act, { ic, cls = '', arg = '', off } = {}) => `<button type="button" class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}"${off ? ' disabled' : ''}>${ic ? icon(ic) : ''}${label}</button>`
const seg = (act, options, value, label) => `<div class="seg" role="group" aria-label="${label}">${join(options, ([v, text, n]) => `<button type="button" data-act="${act}" data-arg="${v}" aria-pressed="${v === value}">${text}${n === undefined ? '' : `<span class="n">${n}</span>`}</button>`)}</div>`

// Tabs that are pages of their own
const tabs = (list, now, label) => `<nav class="seg" aria-label="${label}" style="margin-bottom:14px">${join(list, ([href, text, n]) => `<a href="#${href}"${href === now ? ' aria-current="page"' : ''}>${text}${n ? `<span class="n">${n}</span>` : ''}</a>`)}</nav>`
const okMail = (s) => /^\S+@\S+\.\S+$/.test(s)

// Status labels: tone, icon, text. Colour never carries the meaning alone.
const ORDER = { reserved: ['info', 'clock', 'reserviert'], awaiting: ['warn', 'landmark', 'wartet auf Zahlung'], paid: ['ok', 'check', 'bezahlt'], expired: ['mute', 'clock', 'abgelaufen'], cancelled: ['mute', 'x', 'storniert'], refunded: ['bad', 'undo-2', 'Geld zurückgegangen'], moved: ['info', 'user-round', 'An das Konto einer anderen Adresse übertragen'], shift: ['info', 'arrow-left-right', 'Schicht geändert'] }
const PAYMENT = { open: ['warn', 'clock', 'noch nicht bezahlt'], pending: ['info', 'refresh-cw', 'wird verarbeitet'], authorized: ['info', 'clock', 'zugesagt, noch nicht da'], cancelled: ['mute', 'x', 'abgebrochen'], expired: ['mute', 'clock', 'abgelaufen'], failed: ['bad', 'circle-x', 'fehlgeschlagen'], received: ['ok', 'check', 'eingegangen'], partly: ['warn', 'undo-2', 'zum Teil zurückgegangen'], going: ['info', 'undo-2', 'geht zurück'], gone: ['mute', 'undo-2', 'zurückgegangen'] }
const REFUND = { automatic: 'Automatische Erstattung', manual: 'Erstattung von Hand bei Mollie', chargeback: 'Rückbuchung durch die Bank' }
const REASON = { sold_out: 'Es war nicht mehr alles frei.', order_cancelled: 'Die Bestellung war schon storniert.', already_paid: 'Die Bestellung war schon bezahlt.', invitation_taken: 'Die Einladung dazu galt nicht mehr, oder es gab schon eine neuere Bestellung dazu.' }
const INVITE = { open: ['info', 'mail', 'offen'], redeemed: ['ok', 'check', 'eingelöst'], revoked: ['mute', 'ban', 'widerrufen'], expired: ['mute', 'clock', 'abgelaufen'] }
const MAIL = { bounced: ['bad', 'circle-x', 'abgewiesen'], failed: ['bad', 'triangle-alert', 'nicht gesendet'], delivered: ['ok', 'check', 'zugestellt'], sent: ['info', 'send', 'gesendet, Ankunft nicht bestätigt'], pending: ['mute', 'clock', 'wird noch gesendet'] }
const APPLY = { new: ['warn', 'circle-alert', 'zu prüfen'], invited: ['ok', 'check', 'eingeladen'], declined: ['mute', 'x', 'abgelehnt'] }
const MEMBER = { new: ['warn', 'circle-alert', 'zu prüfen'], accepted: ['ok', 'check', 'aufgenommen'], declined: ['mute', 'x', 'abgelehnt'] }
const CLAIM = { draft: ['mute', 'pencil', 'Entwurf'], withdrawn: ['mute', 'undo-2', 'zurückgezogen'], submitted: ['warn', 'circle-alert', 'zu prüfen'], needs_info: ['info', 'message-circle-question-mark', 'Rückfrage offen'], approved: ['vio', 'check', 'freigegeben'], in_payout: ['info', 'landmark', 'in Auszahlung'], paid: ['ok', 'check', 'ausgezahlt'], donated: ['ok', 'gift', 'gespendet'], rejected: ['mute', 'x', 'abgelehnt'] }
const ROLE = { visitor: 'Besucher:in', shift_lead: 'Schichtleitung', checkin: 'Einlass', admin: 'Admin' }
const NEED = { standard: 'Normales Ticket', mittelgschaftler: 'Mittelgschaftler:innen', none: 'Keine Schicht' }
const KIND = { ticket: ['ticket', 'Ticket'], shuttle: ['bus', 'Shuttle'], merch: ['shirt', 'Merch'], token: ['coins', 'Token'] }
const METHOD = { mollie: ['credit-card', 'Online über Mollie'], transfer: ['landmark', 'Überweisung über Mollie'], manual: ['banknote', 'Bar oder Überweisung'], free: ['gift', 'Kostenlos'] }
const state = (map, key) => pill(...map[key])

// Form fields
const field = (id, label, control, hint = '') => `<div class="f"><label for="${id}">${label}</label>${control}${hint ? `<span class="h" id="${id}-h">${hint}</span>` : ''}</div>`
const input = (id, label, { hint, value = '', type = 'text', ph = '', ro, req, attr = '' } = {}) => field(id, label, `<input class="inp" id="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(ph)}"${ro ? ' readonly' : ''}${req ? ' required' : ''}${hint ? ` aria-describedby="${id}-h"` : ''} ${attr}>`, hint)
const options = (list, value) => join(list, ([v, text]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(text)}</option>`)
const select = (id, label, list, { value, hint, attr = '', off } = {}) => field(id, label, `<select class="inp" id="${id}"${off ? ' disabled' : ''} ${attr}>${options(list, value)}</select>`, hint)
const area = (id, label, { value = '', hint, ph = '', rows = 3 } = {}) => field(id, label, `<textarea class="inp" id="${id}" rows="${rows}" placeholder="${esc(ph)}">${esc(value)}</textarea>`, hint)
const check = (id, text, on, attr = '') => `<label class="check" for="${id}"><input type="checkbox" id="${id}"${on ? ' checked' : ''} ${attr}><span>${text}</span></label>`

// The focus stays where it was when a page is drawn again
const handle = (el) => (!el || el === document.body ? '' : el.id ? `#${CSS.escape(el.id)}` : el.dataset?.act ? `[data-act="${el.dataset.act}"][data-arg="${CSS.escape(el.dataset.arg || '')}"]` : '')
const refocus = (sel) => { if (!DLG.open && (document.activeElement || document.body) === document.body) ((sel && $(sel)) || $('#page'))?.focus({ preventScroll: true }) }

// Actions: every button carries data-act (click), data-in (typing) or data-on (change)
const ACT = {}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]')
  if (el && !el.disabled && ACT[el.dataset.act]) {
    const was = handle(el)
    ACT[el.dataset.act](el.dataset.arg, el, e)
    if (!el.isConnected) refocus(was)
    return
  }
  const row = e.target.closest('tr[data-go]')
  if (row && !e.target.closest('a,button,input,select,label')) location.hash = row.dataset.go
})
document.addEventListener('input', (e) => { const act = e.target.dataset?.in; if (act) ACT[act](e.target.value, e.target, e) })
document.addEventListener('change', (e) => { const act = e.target.dataset?.on; if (act) ACT[act](e.target.type === 'checkbox' ? e.target.checked : e.target.value, e.target, e) })

// Toasts
const toast = (text) => {
  const el = document.createElement('div')
  el.className = 'toast'
  el.innerHTML = `${icon('circle-check')}<span>${esc(text)}</span>`
  $('#toasts').append(el)
  setTimeout(() => el.remove(), 4200)
}
ACT.toast = (text) => toast(text)

// Dialogs. `ok` runs on submit; returning false keeps the dialog open.
const DLG = $('#dlg')
let dlgOk = null
let dlgNo = []
let dlgFrom = ''
let dirty = false
const LOST = 'Wir wissen nicht, ob es geklappt hat: Unser Server hat nicht geantwortet. Versuch es noch einmal.'
const refuse = (text, id) => {
  $('#dlg-no').innerHTML = banner('bad', 'triangle-alert', `<p>${text}</p>`)
  for (const el of DLG.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid')
  const el = id && $(`#${id}`)
  if (el) { el.setAttribute('aria-invalid', 'true'); el.focus() } else $('.dlg-b', DLG).scrollTop = 0
  return false
}
const closeDlg = () => DLG.open && DLG.close()
const openDlg = ({ title, intro = '', body = '', ok, okLabel = 'Speichern', bad, sheet, wide, foot = '', cancel = 'Abbrechen', lead = '', no = [] }) => {
  if (!DLG.open) dlgFrom = handle(document.activeElement)
  dirty = false
  dlgOk = ok || null
  dlgNo = [...no, LOST]
  DLG.className = [sheet && 'sheet', wide && 'wide'].filter(Boolean).join(' ')
  DLG.setAttribute('aria-labelledby', 'dlg-t')
  DLG.innerHTML = `<form method="dialog" novalidate><div class="dlg-h">${lead}<div><h2 id="dlg-t">${title}</h2>${intro ? `<p>${intro}</p>` : ''}</div><button type="button" class="icon-btn" data-act="close" aria-label="Schließen">${icon('x')}</button></div><div class="dlg-b"><div id="dlg-no" role="alert"></div>${body}</div>${ok || foot ? `<div class="dlg-f">${foot}${ok ? `<button type="button" class="btn" data-act="close">${cancel}</button><button class="btn ${bad ? 'solid-bad' : 'pri'}">${okLabel}</button>` : ''}</div>` : ''}</form>`
  if (!DLG.open) DLG.showModal()
}
ACT.close = closeDlg
DLG.addEventListener('submit', (e) => {
  e.preventDefault()
  // The Design panel can let every save fail: each try shows the next answer the API can give
  if (dlgOk && UI.refuse) { const text = dlgNo.shift(); dlgNo.push(text); return refuse(text) }
  if (!dlgOk || dlgOk(new Map([...DLG.querySelectorAll('[id]')].map((el) => [el.id, el.type === 'checkbox' ? el.checked : el.value]))) !== false) closeDlg()
})
// A click beside the dialog or Escape closes it, but never throws away what was typed
const leave = () => {
  if (!dirty) return closeDlg()
  $('#dlg-no').innerHTML = banner('warn', 'triangle-alert', '<p><b>Noch nicht gespeichert.</b> Du kannst weitermachen oder alles verwerfen.</p>', btn('Verwerfen', 'close', { cls: 'sm bad' }))
  $('.dlg-b', DLG).scrollTop = 0
}
let down = null
DLG.addEventListener('pointerdown', (e) => (down = e.target))
DLG.addEventListener('click', (e) => { if (e.target === DLG && down === DLG) leave() })
DLG.addEventListener('cancel', (e) => { if (dirty) { e.preventDefault(); leave() } })
DLG.addEventListener('input', () => (dirty = true))
// Its fields share ids with pages, so nothing stays behind
DLG.addEventListener('close', () => { if (!DLG.open) DLG.innerHTML = ''; refocus(dlgFrom) })

// Tooltip: data-tip="Title|#color;Label;Value|…"
const TIP = $('#tip')
const showTip = (el) => {
  const [title, ...lines] = el.dataset.tip.split('|')
  TIP.innerHTML = `<b>${esc(title)}</b>${join(lines, (l) => { const [c, a, b] = l.split(';'); return `<div>${c ? `<i class="dot" style="--col:${esc(c)}"></i>` : ''}${esc(a)}<span>${esc(b || '')}</span></div>` })}`
  TIP.hidden = false
  const r = el.getBoundingClientRect()
  const t = TIP.getBoundingClientRect()
  TIP.style.left = `${Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2))}px`
  TIP.style.top = `${r.top - t.height - 8 < 8 ? r.bottom + 8 : r.top - t.height - 8}px`
}
for (const type of ['pointerover', 'focusin']) document.addEventListener(type, (e) => { const el = e.target.closest?.('[data-tip]'); el ? showTip(el) : (TIP.hidden = true) })
addEventListener('scroll', () => (TIP.hidden = true), { passive: true, capture: true })

// Tables: stacked with labels on phones
const table = (cols, rows, { go, foot = '', off, mark, sort } = {}) => `<div class="tw"><table class="tbl stack"><thead><tr>${join(cols, (c, i) => {
  const on = sort && sort.i === cols.indexOf(c)
  return `<th scope="col" class="${c.r ? 'rt' : ''}"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}>${c.sort && sort ? `<button type="button" class="sortb" data-act="sort" data-arg="${sort.id}:${cols.indexOf(c)}">${c.h}${on ? icon(sort.dir > 0 ? 'chevron-down' : 'chevron-down', sort.dir > 0 ? 'up' : '') : ''}</button>` : c.h || '<span class="sr">Aktionen</span>'}</th>`
})}</tr></thead><tbody>${join(rows, (r) => `<tr class="${go ? 'go' : ''} ${off?.(r) ? 'off' : ''} ${mark?.(r) ? 'mark' : ''}"${mark?.(r) ? ' aria-current="true"' : ''}${go ? ` data-go="${go(r)}"` : ''}>${join(cols, (c) => { const html = c.f(r); return html ? `<td class="${c.r ? 'rt num' : ''} ${c.solo ? 'solo' : ''}" data-l="${c.h || ''}"><div>${html}</div></td>` : `<td class="${c.r ? 'rt' : ''}"></td>` })}</tr>`)}</tbody>${foot}</table></div>`

// Lists with search, filter chips, sorting and pages
const LISTS = {}
const list = (id, cfg) => {
  const s = (LISTS[id] ||= { q: '', f: cfg.filters?.[0][0], page: 0, sort: null })
  s.cfg = cfg
  return `<section class="card" id="${id}"><div class="tools">${cfg.search ? `<label class="find" style="flex:0 1 330px">${icon('search')}<span class="sr">${cfg.search}</span><input type="search" id="${id}-q" value="${esc(s.q)}" placeholder="${cfg.search}" data-in="find" data-list="${id}" autocomplete="off"></label>` : ''}<div id="${id}-chips" style="max-width:100%"></div>${cfg.cols.some((c) => c.sort) ? `<label class="only-s"><span class="sr">Sortieren</span><select class="inp" id="${id}-sort" data-on="sort-by" data-list="${id}"><option value="">Reihenfolge wie immer</option>${join(cfg.cols, (c, i) => (c.sort ? `<option value="${i}:1">${c.h}, aufsteigend</option><option value="${i}:-1">${c.h}, absteigend</option>` : ''))}</select></label>` : ''}${cfg.tools ? `<div class="r">${cfg.tools}</div>` : ''}</div><div id="${id}-body"></div></section>`
}
const drawList = (id) => {
  const s = LISTS[id]
  const box = $(`#${id}-body`)
  if (!box) return
  const { cfg } = s
  const all = cfg.rows()
  const test = (f) => cfg.filters.find(([k]) => k === f)[2]
  if (cfg.filters) $(`#${id}-chips`).innerHTML = seg('chip', cfg.filters.map(([k, text, t]) => [`${id}:${k}`, text, all.filter(t).length]), `${id}:${s.f}`, 'Filter')
  const q = s.q.trim().toLowerCase()
  let rows = all.filter((r) => (!cfg.filters || test(s.f)(r)) && (!q || cfg.text(r).toLowerCase().includes(q)))
  if (s.sort) { const f = cfg.cols[s.sort.i].sort; rows = [...rows].sort((a, b) => { const [x, y] = [f(a), f(b)]; return (typeof x === 'string' ? x.localeCompare(y, 'de') : x - y) * s.sort.dir }) }
  const size = cfg.size || 15
  const pages = Math.max(1, Math.ceil(rows.length / size))
  s.page = Math.min(s.page, pages - 1)
  const part = rows.slice(s.page * size, (s.page + 1) * size)
  box.innerHTML = rows.length
    ? table(cfg.cols, part, { ...cfg, sort: { id, ...(s.sort || { i: -1 }) } }) + (rows.length > size ? `<div class="pager"><span class="num">${s.page * size + 1} bis ${s.page * size + part.length} von ${nf.format(rows.length)}</span><div>${btn(icon('chevron-left') + '<span class="sr">Vorige Seite</span>', 'page', { cls: 'sm', arg: `${id}:-1`, off: !s.page })}${btn(icon('chevron-right') + '<span class="sr">Nächste Seite</span>', 'page', { cls: 'sm', arg: `${id}:1`, off: s.page >= pages - 1 })}</div></div>` : '')
    : none(cfg.icon || 'search', q ? 'Nichts gefunden' : 'Hier ist gerade nichts', q ? 'Prüf die Schreibweise oder nimm einen Filter weg.' : cfg.empty || '')
}
ACT.find = (value, el) => { const s = LISTS[el.dataset.list]; s.q = value; s.page = 0; drawList(el.dataset.list) }
ACT.chip = (arg) => { const [id, f] = arg.split(':'); LISTS[id].f = f; LISTS[id].page = 0; drawList(id); $(`[data-arg="${arg}"]`)?.focus() }
ACT.page = (arg) => { const [id, n] = arg.split(':'); LISTS[id].page += +n; drawList(id); $(`#${id}`).scrollIntoView({ block: 'nearest' }) }
ACT['sort-by'] = (v, el) => { const s = LISTS[el.dataset.list]; const [i, dir] = v.split(':'); s.sort = v ? { i: +i, dir: +dir } : null; s.page = 0; drawList(el.dataset.list) }
ACT.sort = (arg) => { const [id, i] = arg.split(':'); const s = LISTS[id]; s.sort = s.sort?.i === +i ? (s.sort.dir > 0 ? { i: +i, dir: -1 } : null) : { i: +i, dir: 1 }; s.page = 0; drawList(id); $(`[data-act="sort"][data-arg="${arg}"]`)?.focus() }

// Pages register themselves here; site.js routes to them
// title, group, icon, badge, roles; `state` and `needs` are shown in the Design panel, `empty` when there is nothing yet
const PAGES = {}
const UI = { role: 'admin', view: 'normal', refuse: false }
const redraw = () => { recount(); window.dispatchEvent(new Event('hashchange')) }

// The other faces of a page: loading, failed, out of date, nothing there yet
const skeleton = (title) => `<div aria-busy="true"><span class="sr" role="status">Wird geladen</span>${head(title, '<span class="sk" style="width:min(420px,80%)"></span>')}<div class="grid g4 kpis" aria-hidden="true">${join(Array(4).fill(0), () => '<div class="card kpi"><span class="sk" style="width:60%"></span><span class="sk" style="width:45%;height:26px;margin:10px 0 6px"></span><span class="sk" style="width:80%"></span></div>')}</div><div class="card mt" aria-hidden="true">${join(Array(7).fill(0), (_, i) => `<div class="flex" style="padding:15px 18px;border-top:${i ? 1 : 0}px solid var(--line)"><span class="sk" style="width:34px;height:34px;border-radius:50%"></span><span class="sk" style="flex:1;max-width:${[34, 26, 40, 30, 22, 37, 28][i]}%"></span><span class="sk" style="width:80px;margin-left:auto"></span></div>`)}</div></div>`
const failed = (title) => `${head(title, '')}<section class="card" role="alert">${none('triangle-alert', 'Das ließ sich nicht laden', 'Entweder ist das Netz weg, oder unser Server antwortet gerade nicht.')}<div style="text-align:center;padding-bottom:36px">${btn('Noch einmal versuchen', 'dz-view', { ic: 'refresh-cw', arg: 'normal' })}</div></section>`
const stale = () => `${banner('warn', 'clock', '<p><b>Stand von 14:27 Uhr.</b> Neu laden ging gerade nicht, wir versuchen es weiter.</p>', btn('Neu laden', 'dz-view', { cls: 'sm', arg: 'normal' }))}<div class="mt2"></div>`
const blank = (p) => { const [ic, title, text, act] = p.empty || ['search', 'Hier ist noch nichts', '']; return `${head(p.title, '')}<section class="card">${none(ic, title, text)}${act ? `<div style="text-align:center;padding-bottom:36px">${act()}</div>` : ''}</section>` }

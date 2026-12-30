// Landing page, account menu, admin shell, routing and the Design panel.
{
  const ROOT = document.documentElement
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('gs-design')) || {} } catch { return {} } },
    set(v) { try { localStorage.setItem('gs-design', JSON.stringify(v)) } catch { /* private window */ } },
  }
  const S = { font: 'poster', violet: 'hint', who: 'out', role: 'admin', lang: 'de', slim: false, panel: false, year: 2027, ...store.get() }
  const save = () => store.set({ ...S, panel: false, year: 2027 })
  const t = (key) => window.TEXTS[S.lang][key]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  for (const el of document.querySelectorAll('[data-i]')) el.outerHTML = icon(el.dataset.i)

  /* ---------- Landing ---------- */
  const count = () => {
    const ms = new Date('2027-08-12T14:00:00+02:00') - Date.now()
    const box = $('#count')
    if (ms <= 0) { box.textContent = t('countdown_live'); return }
    const s = Math.floor(ms / 1000)
    box.innerHTML = join([[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hours'], [Math.floor(s / 60) % 60, 'minutes'], [s % 60, 'seconds']], ([n, k]) => `<div><b>${String(n).padStart(2, '0')}</b><span>${t(`countdown_${k}`)}</span></div>`)
  }
  const GENRES = ['Hip-Hop', 'Rap', 'Techno', 'Breakbeat', 'House', 'Trap', 'Indie', 'Punk', 'Pop', 'Disco', 'Latin', 'Afrobeats', 'Reggae', 'Jungle', 'UK Garage', 'Jazz']
  const texts = () => {
    ROOT.lang = S.lang
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t)
    for (const el of document.querySelectorAll('[data-tl]')) el.setAttribute('aria-label', t(el.dataset.tl))
    const once = join([...GENRES, t('genres_more')], (g) => `<li>${esc(g)}</li>`)
    $('#genres').innerHTML = `<ul>${once}${once.replace(/<li>/g, '<li aria-hidden="true">')}</ul>`
    $('#cr-year').textContent = new Date().getFullYear()
    burger(!$('#menu').hidden)
    count()
  }
  const burger = (open) => { $('#menu').hidden = !open; const b = $('#burger'); b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', t(open ? 'menu_close' : 'menu_open')); b.innerHTML = icon(open ? 'x' : 'menu') }
  // Links to pages that this draft doesn't have yet
  document.addEventListener('click', (e) => { const a = e.target.closest('a[data-out]'); if (a) { e.preventDefault(); toast(t('not_in_draft').replace('{name}', a.textContent.trim())) } })
  $('#rail').innerHTML = join(window.ACTS, (a) => `<figure class="act"><img src="${a.img}" alt="" width="520" height="650" loading="lazy"><figcaption><b>${esc(a.name)}</b><span>${a.genres.map(esc).join(', ')}</span></figcaption></figure>`)
  const rail = $('#rail')
  const slide = (n) => rail.scrollBy({ left: n * (rail.firstElementChild.offsetWidth + 14), behavior: calm ? 'auto' : 'smooth' })
  $('#rail-prev').onclick = () => slide(-1)
  $('#rail-next').onclick = () => slide(1)
  rail.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); slide(e.key === 'ArrowLeft' ? -1 : 1) } }
  {
    let n = 20260813
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647
    $('#flies').innerHTML = join(Array.from({ length: 28 }), () => { const s = 2 + r() * 2.5; return `<i style="left:${(r() * 100).toFixed(1)}%;top:${(12 + r() * 78).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;--x:${Math.round(r() * 90 - 45)}px;--y:${Math.round(r() * 90 - 45)}px;--d:${(11 + r() * 14).toFixed(1)}s;--b:${(4 + r() * 6).toFixed(1)}s;--w:-${(r() * 12).toFixed(1)}s"></i>` })
  }
  // The wordmark is as wide as the page, but never higher than about half the screen
  const fit = () => {
    const word = $('#word')
    if (!word.clientWidth) return
    const parts = [...word.children]
    word.style.fontSize = '100px'
    const stacked = getComputedStyle(parts[0]).display === 'block'
    const widths = parts.map((p) => p.getBoundingClientRect().width)
    const width = stacked ? Math.max(...widths) : sum(widths)
    const size = (100 * word.clientWidth) / (width || 1)
    word.style.fontSize = `${Math.floor(Math.min(size, innerHeight * (stacked ? 0.36 : 0.62)))}px`
  }
  addEventListener('resize', fit)
  document.fonts?.ready.then(fit)
  document.fonts?.addEventListener?.('loadingdone', fit)

  /* ---------- Account menu ---------- */
  const FLAG = {
    de: '<svg viewBox="0 0 24 16" aria-hidden="true"><path fill="#111" d="M0 0h24v5.34H0z"/><path fill="#d00" d="M0 5.33h24v5.34H0z"/><path fill="#ffce00" d="M0 10.66h24V16H0z"/></svg>',
    en: '<svg viewBox="0 0 60 40" aria-hidden="true"><path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="m0 0 60 40M60 0 0 40"/><path stroke="#c8102e" stroke-width="3" d="m0 0 60 40M60 0 0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/></svg>',
  }
  const inAdmin = () => location.hash.startsWith('#admin')
  const account = (box, open) => {
    const signed = inAdmin() || S.who !== 'out'
    const crew = inAdmin() || ['crew', 'admin'].includes(S.who)
    const who = crew ? me() : { name: 'Lena Beispiel', email: 'lena.beispiel@example.org' }
    const label = t('menu_account')
    box.innerHTML = `<button class="round" type="button" data-act="account" aria-expanded="${!!open}" aria-label="${label}">${icon('circle-user-round')}</button>${open ? `<div class="pop">${signed ? `<div class="who"><b>${esc(who.name)}</b><span>${esc(who.email)}</span></div><button type="button" class="row" data-act="profile">${icon('user-round')}${t('menu_profile')}</button><a class="row" href="#tickets" data-out>${icon('ticket')}${t('menu_tickets')}</a>${inAdmin() ? `<a class="row" href="#top">${icon('tent')}${t('menu_site')}</a>` : crew ? `<a class="row" href="#admin">${icon('layout-dashboard')}${t('menu_admin')}</a>` : ''}` : `<button type="button" class="row" data-act="signin">${icon('log-in')}<span>${t('menu_signin')}<span class="small dim" style="display:block">${t('menu_signin_hint')}</span></span></button>`}<hr><div class="lang">${t('menu_language')}<div class="flags"><button type="button" data-act="lang" data-arg="de" aria-pressed="${S.lang === 'de'}" aria-label="Deutsch" lang="de">${FLAG.de}</button><button type="button" data-act="lang" data-arg="en" aria-pressed="${S.lang === 'en'}" aria-label="English" lang="en">${FLAG.en}</button></div></div>${signed ? `<hr><button type="button" class="row" data-act="signout">${icon('log-out')}${t('menu_signout')}</button>` : ''}</div>` : ''}`
  }
  const accounts = (openIn) => { for (const box of document.querySelectorAll('[data-account]')) account(box, box === openIn) }
  ACT.account = (_, el) => { const box = el.closest('[data-account]'); accounts(el.getAttribute('aria-expanded') === 'true' ? null : box); $('button', box).focus() }
  ACT.signin = () => { S.who = 'admin'; UI.role = S.role = 'admin'; save(); accounts(); panel(); toast(S.lang === 'de' ? 'Angemeldet, nur in diesem Entwurf.' : 'Signed in, only in this draft.') }
  ACT.signout = () => { S.who = 'out'; save(); if (inAdmin()) location.hash = 'top'; accounts(); panel() }
  ACT.profile = () => { accounts(); toast(S.lang === 'de' ? 'Das Profil gehört noch nicht zu diesem Entwurf.' : "The profile isn't part of this draft yet.") }
  ACT.lang = (l, el) => { const box = el.closest('[data-account]'); S.lang = l; save(); texts(); accounts(box); $(`[data-act="lang"][data-arg="${l}"]`, box)?.focus() }
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-account]') && e.target.isConnected && $('.pop')) accounts() })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    const pop = $('.pop')
    if (pop) { const box = pop.closest('[data-account]'); accounts(); $('button', box).focus() }
    if (!$('#menu').hidden) { burger(false); $('#burger').focus() }
    noHits()
    side(false)
  })
  document.addEventListener('click', (e) => { if (!e.target.closest('#jump-box')) noHits() })
  $('#burger').onclick = () => burger($('#menu').hidden)
  $('#menu').onclick = (e) => { if (e.target.closest('a')) burger(false) }

  /* ---------- Admin shell ---------- */
  const allowed = (id) => { const p = PAGES[id]; return (boss() || !!p.roles?.some((r) => rights().includes(r))) && (!p.can || p.can()) }
  const link = (id, now) => { const p = PAGES[id]; const n = p.badge?.() || 0; return `<a href="#${id}" title="${p.title}"${now === id ? ' aria-current="page"' : ''}>${icon(p.icon || 'layout-dashboard')}<span class="lbl">${p.title}</span>${n ? `<span class="n hot">${n}</span>` : ''}</a>` }
  const sidebar = (now) => {
    const groups = Object.entries(Object.groupBy(Object.keys(PAGES).filter((id) => PAGES[id].group && allowed(id)), (id) => PAGES[id].group))
    $('#side').innerHTML = `<div class="side-top"><a href="#top" title="Zur Website"><span class="eye"></span><span class="lbl">Grundstock<small>Verwaltung</small></span></a><button type="button" class="icon-btn side-x" data-act="side-close" aria-label="Menü schließen">${icon('x')}</button></div>
    <nav aria-label="Verwaltung">${boss() ? link('admin', now) : ''}${join(groups, ([name, ids]) => `<h2><span>${name}</span></h2>${join(ids, (id) => link(id, now))}`)}
    ${boss() ? `<h2><span>Werkzeuge</span></h2>${join([['list-tree', 'Warteschlangen'], ['book-open', 'API-Doku']], ([ic, name]) => `<a href="${location.hash || '#admin'}" title="${name}" data-act="toast" data-arg="${name} öffnet sich in der App in einem eigenen Tab.">${icon(ic)}<span class="lbl">${name}</span>${icon('arrow-up-right', 'out')}</a>`)}` : ''}</nav>
    <div class="side-foot"><button type="button" data-act="slim" aria-label="${S.slim ? 'Seitenleiste ausklappen' : 'Seitenleiste einklappen'}">${icon('panel-left')}<span class="lbl">Einklappen</span></button></div>`
    $('#admin').classList.toggle('slim', S.slim)
  }
  const side = (open) => {
    const was = $('#side').classList.contains('open')
    $('#side').classList.toggle('open', open)
    $('#shade').hidden = !open
    $('#behind').inert = open
    const b = $('#side-open')
    b?.setAttribute('aria-expanded', open)
    if (open) $('#side nav a').focus()
    else if (was) b?.focus({ preventScroll: true })
  }
  ACT.slim = () => { S.slim = !S.slim; save(); sidebar(UI.now); $('[data-act="slim"]').focus() }
  ACT.side = () => side(true)
  ACT['side-close'] = () => side(false)
  $('#shade').onclick = () => side(false)
  // Drawn again only when something in it changed, so that a search in progress stays
  const barKey = () => JSON.stringify([S.role, S.year, EDITIONS.map((e) => [e.year, e.published])])
  let drawn = ''
  const bar = () => {
    drawn = barKey()
    $('#bar').innerHTML = `<button type="button" class="icon-btn burger" id="side-open" data-act="side" aria-expanded="false" aria-controls="side" aria-label="Menü öffnen">${icon('menu')}</button>
    ${boss() ? `<div class="find" id="jump-box">${icon('search')}<label class="sr" for="jump">Bestellung oder Person suchen</label><input type="search" id="jump" data-in="jump" placeholder="Bestellung oder Person suchen" autocomplete="off"><div id="jump-hits"></div></div>` : ''}
    <div class="end"><label class="sr" for="year">Festival</label><select class="inp" id="year" data-on="year" style="width:auto;background-color:var(--s1)">${options(EDITIONS.map((e) => [String(e.year), `${e.year}${e.published ? '' : ' (verborgen)'}`]), String(S.year))}</select><div class="drop" data-account></div></div>`
  }
  ACT.jump = (v) => {
    const q = v.trim().toLowerCase()
    if (q.length < 2) { $('#jump-hits').innerHTML = ''; return }
    const hits = [...ORDERS].reverse().filter((o) => `${o.ref} ${o.buyer.name} ${o.buyer.email} ${o.items.map((x) => x.holder).join(' ')}`.toLowerCase().includes(q)).slice(0, 6)
    $('#jump-hits').innerHTML = `<div class="jump">${hits.length ? join(hits, (o) => `<a href="#admin-bestellung-${o.ref}">${avatar(o.buyer.name)}<span class="grow" style="flex:1"><b class="b">${esc(o.buyer.name)}</b><span class="dim small num" style="display:block">${o.ref} · ${eur(o.total)}</span></span>${state(ORDER, o.status)}</a>`) : '<div class="dim" style="padding:10px">Nichts gefunden.</div>'}</div>`
  }
  const noHits = () => { if ($('#jump-hits')) $('#jump-hits').innerHTML = '' }
  document.addEventListener('focusin', (e) => { if (!e.target.closest('#jump-box')) noHits() })
  // A page about one record belongs to its year, so another year leads back to the list
  ACT.year = (y) => { S.year = +y; const [id, arg] = find(location.hash.slice(1)); if (arg && PAGES[id].parent && !PAGES[id].always) location.hash = PAGES[id].parent; else redraw() }
  const oldYear = (p) => `${head(p.title, '')}<section class="card">${none('archive', `Für ${S.year} gibt es hier nichts`, 'Tickets und Schichten liefen damals noch über andere Anbieter. Ab 2027 steht alles hier.')}<div style="text-align:center;padding-bottom:36px">${btn('Zurück zu 2027', 'year', { arg: 2027 })}</div></section>`
  const nextYear = (p) => { const e = EDITIONS.find((x) => x.year === S.year); return `${e?.source ? `${banner('info', 'copy', `<p><b>${S.year} ist aus ${e.source} übernommen.</b> Dieser Entwurf rechnet nur für 2027. Hier siehst du, wie die Seite am Anfang aussieht.</p>`, btn('Zurück zu 2027', 'year', { cls: 'sm', arg: 2027 }))}<div class="mt2"></div>` : ''}${blank(p)}` }
  // What the page shows: the year decides first, then the state picked in the Design panel
  const face = (p, arg) => {
    if (!p.always && S.year < 2027) return oldYear(p)
    if (UI.view === 'loading') return skeleton(p.title)
    if (UI.view === 'failed') return failed(p.title)
    if (UI.view === 'empty' && p.empty) return blank(p)
    if (!p.always && S.year > 2027) return nextYear(p)
    return null
  }

  /* ---------- Routing ---------- */
  const find = (hash) => { const id = Object.keys(PAGES).sort((a, b) => b.length - a.length).find((k) => hash === k || hash.startsWith(`${k}-`)); return [id || 'admin', id ? hash.slice(id.length + 1) : ''] }
  let last = null
  const route = () => {
    const hash = decodeURIComponent(location.hash.slice(1))
    const admin = hash.startsWith('admin')
    const moved = hash !== last
    UI.role = S.role
    $('#site').hidden = admin
    $('#admin').hidden = !admin
    if (admin) {
      let [id, arg] = find(hash)
      if (moved) closeDlg()
      if (!allowed(id)) { id = Object.keys(PAGES).find((k) => PAGES[k].group && allowed(k)); arg = '' }
      const p = PAGES[id]
      if (moved && arg && p.parent && !p.always) S.year = 2027
      const active = document.activeElement
      const keep = !moved && active?.closest?.('#page') ? (active.id ? `#${CSS.escape(active.id)}` : active.dataset.act ? `[data-act="${active.dataset.act}"][data-arg="${CSS.escape(active.dataset.arg || '')}"]` : null) : null
      UI.now = p.parent || id
      sidebar(UI.now)
      if (moved || drawn !== barKey()) bar()
      if (moved) side(false)
      TIP.hidden = true
      const other = face(p, arg)
      $('#page').innerHTML = other ?? `${UI.view === 'stale' ? stale() : ''}${p.render(arg)}`
      if (other === null) p.after?.()
      UI.page = p
      document.title = `${$('#page h1').textContent} · Grundstock Verwaltung`
      if (moved) { scrollTo(0, 0); if (last !== null) $('#page').focus({ preventScroll: true }) } else if (keep) $(keep)?.focus({ preventScroll: true })
    } else {
      document.title = 'Grundstock redesign'
      if (moved && last?.startsWith('admin')) { closeDlg(); (hash && document.getElementById(hash) ? document.getElementById(hash).scrollIntoView() : scrollTo(0, 0)) }
      fit()
    }
    last = hash
    accounts()
    panel()
  }
  addEventListener('hashchange', route)

  /* ---------- Design panel ---------- */
  const FONTS = [['poster', 'Poster', '800 25px/1 "Sofia Sans Extra Condensed"', 'Sofia Sans, Geist'], ['club', 'Club', '700 16px/1 Unbounded', 'Unbounded, Geist'], ['chunky', 'Chunky', '400 17px/1 "Dela Gothic One"', 'Dela Gothic, Figtree'], ['grotesk', 'Grotesk', '800 19px/1 "Schibsted Grotesk"', 'Schibsted Grotesk'], ['today', 'Today', '400 23px/1 "Instrument Serif"', 'Instrument, as it is now']]
  const set = (act, value, list) => `<div class="seg" role="group">${join(list, ([v, text]) => `<button type="button" data-act="${act}" data-arg="${v}" aria-pressed="${v === value}">${text}</button>`)}</div>`
  const panel = () => {
    const admin = inAdmin()
    $('#dz').innerHTML = `${S.panel ? `<div class="dz-box" id="dz-box"><div><h3>Page</h3>${set('dz-page', admin ? 'admin' : 'top', [['top', 'Landing page'], ['admin', 'Admin']])}</div>
    <div><h3>Violet in the background</h3>${set('dz-violet', S.violet, [['none', 'None'], ['hint', 'Hint'], ['more', 'More'], ['today', 'Today']])}</div>
    ${admin ? `<div><h3>Admin area as</h3>${set('dz-role', S.role, [['admin', 'Admin + finance'], ['orga', 'Admin'], ['shift_lead', 'Shift lead'], ['crew', 'Orga member'], ['checkin', 'Gate'], ['finance', 'Finance']])}</div><div><h3>This page is</h3>${set('dz-view', UI.view, [['normal', 'Normal'], ['loading', 'Loading'], ['failed', 'Failed'], ['stale', 'Out of date'], ['empty', 'Empty']])}</div><div><h3>Saving in a dialog</h3>${set('dz-refuse', UI.refuse ? 'yes' : 'no', [['no', 'Works'], ['yes', 'Is refused']])}</div><div><h3>This page in the app</h3><p>${UI.page.state}</p>${UI.page.needs ? `<p style="margin-top:6px"><span class="dim">Needs from the API:</span> ${UI.page.needs}</p>` : ''}</div>` : `<div><h3>Headline font</h3><div class="fonts">${join(FONTS, ([v, name, font, text]) => `<button type="button" data-act="dz-font" data-arg="${v}" aria-pressed="${S.font === v}"><span style='font:${font}'>Grundstock</span><small>${name}<br>${text}</small></button>`)}</div></div><div><h3>Visitor is</h3>${set('dz-who', S.who, [['out', 'Signed out'], ['visitor', 'Signed in'], ['crew', 'Shift lead'], ['admin', 'Admin']])}</div>`}</div>` : ''}<button type="button" data-act="dz" aria-expanded="${S.panel}">${icon(S.panel ? 'x' : 'palette')}Design</button>`
  }
  const design = (key, value, act) => { S[key] = value; save(); ROOT.dataset.font = S.font; ROOT.dataset.violet = S.violet; key === 'role' ? route() : (accounts(), panel()); $(`#dz [data-act="${act}"][data-arg="${value}"]`)?.focus(); if (key === 'font') { fit(); document.fonts?.ready.then(fit) } }
  ACT.dz = () => { S.panel = !S.panel; panel(); $('#dz > button').focus() }
  ACT['dz-page'] = (h) => { location.hash = h }
  ACT['dz-font'] = (v) => design('font', v, 'dz-font')
  ACT['dz-violet'] = (v) => design('violet', v, 'dz-violet')
  ACT['dz-who'] = (v) => { if (['crew', 'admin'].includes(v)) UI.role = S.role = v === 'crew' ? 'shift_lead' : 'admin'; design('who', v, 'dz-who') }
  ACT['dz-role'] = (v) => { S.who = ['admin', 'orga'].includes(v) ? 'admin' : 'crew'; design('role', v, 'dz-role') }
  ACT['dz-view'] = (v) => { UI.view = v; route() }
  ACT['dz-refuse'] = (v) => { UI.refuse = v === 'yes'; panel() }

  ROOT.dataset.font = S.font
  ROOT.dataset.violet = S.violet
  texts()
  setInterval(count, 1000)
  route()
}

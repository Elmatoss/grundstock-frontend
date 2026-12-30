// Dashboard, orders, invitations, products and the sales overview with the VAT export.

/* ---------- Dashboard ---------- */
const openTransfers = () => ORDERS.filter((o) => o.status === 'awaiting' && o.method === 'transfer').sort((a, b) => a.due - b.due)
const revenue = () => sum(ORDERS.filter((o) => o.status === 'paid'), (o) => o.total)
const missing = () => COVER.standard.tickets - COVER.standard.free
const heatColor = (r) => `color-mix(in oklab, #7a63e8 ${Math.round(12 + r * 76)}%, var(--s1))`
// Money that should have gone back: Mollie couldn't send it, or it returned to us. What a bank took back is gone.
const stuck = () => ORDERS.flatMap((o) => o.payments.flatMap((p) => p.refunds.filter((r) => ['failed', 'back'].includes(r.state)).map((r) => ({ o, r }))))

UI.chart = 'count'
UI.range = '14'
UI.chartTable = false
const shownDays = () => (UI.range === 'all' ? DAYS : DAYS.slice(-UI.range))
const chartUnit = (n) => (UI.chart === 'money' ? eur(n) : nf.format(n))
const rangeSeg = () => `${seg('range', [['7', '7 Tage'], ['14', '14 Tage'], ['all', 'Seit Beginn']], UI.range, 'Zeitraum')}${seg('chart', [['count', 'Tickets'], ['money', 'Umsatz']], UI.chart, 'Was gezeigt wird')}`
const salesChart = () => {
  const mode = UI.chart
  const days = shownDays()
  const totals = days.map((d) => sum(d[mode]))
  if (UI.chartTable)
    return table(
      [{ h: 'Tag', f: (d) => wday(d.date) }, ...GROUPS.map((g, i) => ({ h: g.name, r: 1, f: (d) => chartUnit(d[mode][i]) })), { h: 'Zusammen', r: 1, f: (d) => `<b>${chartUnit(sum(d[mode]))}</b>` }],
      [...days].reverse(),
    )
  const top = Math.max(...totals, 1)
  const step = (mode === 'money' ? [20000, 50000, 100000, 200000] : [5, 10, 25]).find((s) => top / s <= 5) || (mode === 'money' ? 200000 : 25)
  const max = Math.ceil(top / step) * step
  return `<div class="pad"><div class="legend">${join(GROUPS, (g) => `<span><i class="dot" style="--col:${g.color}"></i>${g.name}</span>`)}</div>
  <div class="plot"><div>${join(Array.from({ length: max / step + 1 }), (_, i) => `<div class="ax" style="bottom:${(i * step * 100) / max}%"><span>${mode === 'money' ? nf.format((i * step) / 100) : i * step}</span></div>`)}</div>
  <div class="cols">${join(days, (d, i) => `<button type="button" aria-label="${longDay(d.date)}: ${chartUnit(totals[i])}" data-tip="${esc([longDay(d.date), ...GROUPS.map((g, k) => `${g.color};${g.name};${chartUnit(d[mode][k])}`), `;Zusammen;${chartUnit(totals[i])}`].join('|'))}">${join(GROUPS.map((_, k) => k).reverse(), (k) => (d[mode][k] ? `<i style="--col:${GROUPS[k].color};height:${(d[mode][k] * 100) / max}%"></i>` : ''))}<em>${d.date.getDate()}.</em></button>`)}</div></div></div>`
}
const salesCard = () => `<section class="card" id="sales"><header><h2>Verkauf pro Tag</h2><div class="r wrapx">${rangeSeg()}<button type="button" class="icon-btn" data-act="chart-table" aria-pressed="${UI.chartTable}" aria-label="Als Tabelle zeigen">${icon(UI.chartTable ? 'chart-column' : 'table-2')}</button></div></header>${salesChart()}</section>`
ACT.chart = (v) => { UI.chart = v; redraw() }
ACT.range = (v) => { UI.range = v; redraw() }
ACT['chart-table'] = () => { UI.chartTable = !UI.chartTable; redraw() }

// How many can still be sold: the stock, or the shift places if they run out first
const leftText = (p) => (p.left === null ? 'ohne Limit' : p.free < p.left ? `${p.free} frei, dann fehlen Schichtplätze` : `${p.free} frei`)
const productRow = (p) => {
  const next = p.tiers[p.tier + 1]
  return `<a href="#admin-produkte"><div class="grow"><div class="flex sp"><b>${esc(p.name)}</b><span class="num" style="color:var(--ink)">${p.sold}${p.cap ? `<span class="dim" style="display:inline"> von ${p.cap}</span>` : ''}</span></div><div style="margin:7px 0 5px">${p.cap ? meter([[(p.sold / p.cap) * 100, p.color], [(p.held / p.cap) * 100, p.color, 1]], `${p.sold} verkauft, ${p.held} gehalten, von ${p.cap}`) : ''}</div><span>${next ? `Noch ${p.tierLeft} zu ${eur(p.tiers[p.tier][1])}, danach ${eur(next[1])}` : `${eur(p.tiers[p.tier][1])}, ${leftText(p)}`}</span></div></a>`
}

// A festival day runs from 6 in the morning to 6 the next morning, so a night shift counts for the evening before
const festDay = (s) => iso(new Date(+s.from - 6 * 36e5))
// The festival itself and every other day with shifts, such as the build-up before it
const festDays = () => [...new Set([...[12, 13, 14, 15].map((d) => `2027-08-${d}`), ...SHIFTS.map(festDay)])].sort()
const teamDay = (t, d) => { const mine = SHIFTS.filter((s) => s.team === t && festDay(s) === d); return { taken: sum(mine, (s) => s.people.length), capacity: sum(mine, (s) => s.capacity), n: mine.length } }
const heatmap = () => `<div class="tw"><table class="hm"><thead><tr><th scope="col" style="text-align:left">Gewerk</th>${join(festDays(), (d) => `<th scope="col">${wday(day0(d))}</th>`)}<th scope="col">Alle Tage</th></tr></thead><tbody>${join(TEAMS.filter((t) => !t.archived && myTeams().includes(t.id)), (t) => {
  const mine = SHIFTS.filter((s) => s.team === t.id)
  const [a, b] = [sum(mine, (s) => s.people.length), sum(mine, (s) => s.capacity)]
  return `<tr><th scope="row">${teamTag(t.id)}</th>${join(festDays(), (d) => {
    const c = teamDay(t.id, d)
    if (!c.n) return '<td><div class="c nil"><span class="sr">keine Schichten</span><span aria-hidden="true">·</span></div></td>'
    const r = c.taken / c.capacity
    return `<td><button type="button" class="c" data-act="heat" data-arg="${t.id}:${d}" style="background:${heatColor(r)};color:${r > 0.62 ? '#fff' : 'var(--ink)'}" aria-label="${esc(`${t.name}, ${longDay(day0(d))}: ${c.taken} von ${c.capacity} vergeben`)}" data-tip="${esc(`${t.name}, ${wday(day0(d))}|;vergeben;${c.taken}|;frei;${c.capacity - c.taken}|;Schichten;${c.n}`)}">${c.taken}/${c.capacity}</button></td>`
  })}<td><div class="c" style="background:var(--s2)">${a}/${b}</div></td></tr>`
})}</tbody></table></div>`
const heatLegend = `<div class="legend"><span>leer</span><span>${join([0.1, 0.35, 0.6, 0.85, 1], (r) => `<i class="dot" style="width:18px;--col:${heatColor(r)}"></i>`)}</span><span>voll</span></div>`
ACT.heat = (arg) => { const [t, d] = arg.split(':'); UI.board = { ...UI.board, view: 'plan', day: d, team: boss() ? t : 'all' }; location.hash === '#admin-schichten' ? redraw() : (location.hash = 'admin-schichten') }

const badMails = () => MAILS.filter((m) => !m.done)
const todo = () => {
  const transfers = openTransfers()
  const apply = APPLICATIONS.filter((a) => a.status === 'new').length
  const members = MEMBERS.filter((m) => m.status === 'new').length
  const claims = CLAIMS.filter((c) => c.status === 'submitted')
  const noLead = TEAMS.filter((t) => !t.archived && !t.leads.length)
  const back = stuck()
  return [
    back.length && ['bad', 'undo-2', `${back.length === 1 ? 'Eine Erstattung ist' : `${back.length} Erstattungen sind`} nicht angekommen`, `${eur(sum(back, (x) => x.r.amount))} sind noch oder wieder bei uns. Schau bei Mollie nach.`, back.length === 1 ? `admin-bestellung-${back[0].o.ref}` : 'admin-bestellungen-geld'],
    missing() > 0 && ['bad', 'calendar-clock', `${missing()} Schichtplätze fehlen`, `${COVER.standard.tickets} Festivaltickets sind noch zu haben, aber nur ${COVER.standard.free} Plätze frei.`, 'admin-schichten'],
    badMails().length && ['bad', 'mail-warning', `${badMails().length} Mails nicht angekommen`, `Zuletzt ${short(badMails()[0].when)}.`, 'admin-mails'],
    transfers.length && ['warn', 'landmark', `${transfers.length} offene Überweisungen`, `${eur(sum(transfers, (o) => o.total))}, die nächste ist am ${dayMon(transfers[0].due)} fällig.`, 'admin-bestellungen-ueberweisungen'],
    apply && ['warn', 'hand-heart', `${apply} Bewerbungen als Mittelgschaftler:in`, `Noch ${COVER.mittelgschaftler.free} Plätze in den langen Schichten.`, 'admin-bewerbungen'],
    claims.length && finance() && ['warn', 'receipt-euro', `${claims.length} Auslagen zu prüfen`, `${eur(sum(claims, (c) => c.gross))} eingereicht.`, 'admin-auslagen-pruefen'],
    members && ['warn', 'id-card', `${members} Mitgliedsanträge`, 'Der Vorstand entscheidet.', 'admin-mitglieder'],
    noLead.length && ['info', 'users-round', `${noLead.map((t) => t.name).join(', ')} ohne Leitung`, 'Ohne Leitung führt niemand die Anwesenheit.', 'admin-gewerke'],
    ['info', 'file-text', 'Umsatzsteuer für Februar', 'Voranmeldung bis 10. März.', 'admin-auswertung-steuer'],
  ].filter(Boolean)
}
const daysTo = Math.ceil((EDITIONS[0].from - NOW) / 864e5)
const kpi = (href, tone, ic, title, value, sub, extra = '') => `<a class="card kpi" href="#${href}"><div class="t">${chip(ic, tone)}${title}</div><div class="v">${value}</div>${extra}<div class="s">${sub}</div></a>`

PAGES['admin'] = {
  title: 'Dashboard', state: 'Planned (Phase 10, item 5). It shows the sales overview of Phase 5 and the shift coverage of Phase 8.',
  needs: 'Sales per day and product, held places, coverage per Gewerk and day, and a count of everything that waits for somebody.',
  empty: ['calendar-days', 'Es gibt noch kein Festival', 'Lege zuerst ein Festival an: Schichten, Produkte und Bestellungen gehören immer zu einem Jahr.', () => btn('Neues Festival', 'edition', { ic: 'plus', cls: 'pri' })],
  render() {
    const week = sum(DAYS.slice(-7), (d) => sum(d.money))
    const before = sum(DAYS.slice(-14, -7), (d) => sum(d.money))
    const transfers = openTransfers()
    const f = P.fest
    const newest = [...ORDERS].reverse().slice(0, 7)
    const all = COVER.standard
    return `${head(`Hallo ${esc(me().name.split(' ')[0])}`, `Noch ${daysTo} Tage bis zum Grundstock 2027. Der Verkauf läuft seit dem 1. Februar.`, `${btn('Einladen', 'invite', { ic: 'ticket-plus' })}`)}
    <div class="grid g4 kpis">
      ${kpi('admin-auswertung', 'ok', 'euro', 'Umsatz', eur(revenue()), `<b>${eur(week)}</b> in den letzten 7 Tagen, davor ${eur(before)}`)}
      ${kpi('admin-produkte', 'vio', 'ticket', 'Festivaltickets', `${f.sold} <small>von ${f.cap}</small>`, `Noch <b>${f.tierLeft}</b> zu ${eur(f.tiers[f.tier][1])}, dann ${eur(f.tiers[f.tier + 1]?.[1] ?? 0)}`, `<div style="margin:4px 0 3px">${meter([[(f.sold / f.cap) * 100, f.color], [(f.held / f.cap) * 100, f.color, 1]], `${f.sold} von ${f.cap} verkauft`)}</div>`)}
      ${kpi('admin-bestellungen-ueberweisungen', 'warn', 'landmark', 'Offene Überweisungen', eur(sum(transfers, (o) => o.total)), transfers.length ? `<b>${transfers.length} Bestellungen</b>, nächste Frist ${dayMon(transfers[0].due)}` : 'Alles eingegangen')}
      ${kpi('admin-schichten', missing() > 0 ? 'bad' : 'ok', 'calendar-clock', 'Freie Schichtplätze', `${all.free} <small>für ${all.tickets} Tickets</small>`, missing() > 0 ? `<b class="t-bad tone">${missing()} Plätze fehlen</b>, damit alle verkauft werden können` : 'Reicht für alle Tickets')}
    </div>
    <div class="grid g21 mt">
      <div class="stack-v">
        ${salesCard()}
        <section class="card"><header><h2>Schichten nach Gewerk und Tag</h2><div class="r">${heatLegend}</div></header><div class="pad">${heatmap()}</div></section>
      </div>
      <div class="stack-v">
        <section class="card"><header><h2>Zu tun</h2></header><div class="rows" style="margin-top:8px">${join(todo(), ([tone, ic, title, text, href]) => `<a href="#${href}">${chip(ic, tone)}<div class="grow"><b>${title}</b><span>${text}</span></div>${icon('chevron-right', 'go')}</a>`)}</div></section>
        <section class="card"><header><h2>Produkte im Verkauf</h2></header><div class="rows" style="margin-top:8px">${join(PRODUCTS.filter((p) => !p.hidden && p.from <= NOW), productRow)}</div></section>
      </div>
    </div>
    <section class="card mt"><header><h2>Neueste Bestellungen</h2><div class="r"><a class="btn sm" href="#admin-bestellungen">Alle Bestellungen</a></div></header><div style="margin-top:8px">${table(orderCols.slice(0, 5), newest, { go: (o) => `admin-bestellung-${o.ref}` })}</div></section>
    <p class="demo">Alle Zahlen und Personen in der Verwaltung sind erfundene Beispiele, Stand 18. Februar 2027, 14:32 Uhr.</p>`
  },
}

/* ---------- Orders ---------- */
const under = (text) => `<span class="small dim" style="display:block;margin-top:3px">${text}</span>`
const mailOfBuyer = (o) => (o.deleted ? '' : o.buyer.email)
const buyerMail = (o) => (o.deleted ? 'Konto gelöscht' : esc(o.buyer.email))
const orderState = (o) => `${state(ORDER, o.status)}${o.status === 'reserved' ? under(`bis ${clock(o.until)}`) : o.status === 'awaiting' && o.method === 'transfer' ? under(`Überweisung bis ${dayMon(o.due)}`) : ''}`
const orderItems = (o) => { const n = {}; for (const x of o.items) n[x.p] = (n[x.p] || 0) + 1; return join(Object.entries(n), ([p, k]) => `<span class="tag" style="margin-right:12px"><i class="dot" style="--col:${P[p].color}"></i>${k} × ${esc(P[p].name)}</span>`) }
const orderCols = [
  { h: 'Bestellung', sort: (o) => +o.created, f: (o) => two(`<a class="main-link num" href="#admin-bestellung-${o.ref}">${o.ref}</a>`, short(o.created)) },
  { h: 'Käufer:in', sort: (o) => o.buyer.name, f: (o) => two(esc(o.buyer.name), buyerMail(o)) },
  { h: 'Inhalt', f: orderItems },
  { h: 'Stand', sort: (o) => ORDER[o.status][2], f: orderState },
  { h: 'Betrag', r: 1, sort: (o) => o.total, f: (o) => `<b>${eur(o.total)}</b>` },
  { h: 'Zahlung', sort: (o) => METHOD[o.method][1], f: (o) => (['expired', 'reserved', 'cancelled'].includes(o.status) ? '' : `<span class="tag dim">${icon(METHOD[o.method][0])}${METHOD[o.method][1]}</span>`) },
]
const orderText = (o) => `${o.ref} ${o.buyer.name} ${mailOfBuyer(o)} ${o.items.map((x) => `${x.holder} ${mailOf(x.holder)} ${x.code}`).join(' ')}`
PAGES['admin-bestellungen'] = {
  title: 'Bestellungen', group: 'Verkauf', icon: 'shopping-bag', badge: () => openTransfers().length + stuck().length,
  state: 'Live today: the list, one filter for open transfers, and a search by exact number or address.',
  needs: 'What an order contains and how it was paid, a filter by status, a search by part of a name, sorting, and a CSV.',
  empty: ['shopping-bag', 'Für dieses Festival gibt es noch keine Bestellung', 'Sobald der Verkauf läuft, stehen hier alle, die neueste zuerst.', () => `<a class="btn" href="#admin-produkte">Zu den Produkten</a>`],
  render(only) {
    if (only === 'ueberweisungen') (LISTS['l-orders'] ||= { q: '', page: 0, sort: null }).f = 'transfer'
    if (only === 'geld') (LISTS['l-orders'] ||= { q: '', page: 0, sort: null }).f = 'stuck'
    return `${head('Bestellungen', 'Alle Bestellungen des Festivals 2027, die neueste zuerst. Alle Uhrzeiten gelten in Deutschland.', `<a class="btn" href="#admin-kontoabgleich">${icon('landmark')}Kontoabgleich</a>${btn('CSV', 'toast', { ic: 'download', arg: 'bestellungen-2027.csv würde jetzt heruntergeladen.' })}`)}
  ${list('l-orders', {
    rows: () => [...ORDERS].reverse(), cols: orderCols, go: (o) => `admin-bestellung-${o.ref}`, off: (o) => ['expired', 'cancelled'].includes(o.status),
    search: 'Nummer, Name, Adresse oder Ticketcode', text: orderText,
    filters: [['all', 'Alle', () => true], ['transfer', 'Offene Überweisungen', (o) => o.status === 'awaiting' && o.method === 'transfer'], ['open', 'Noch im Checkout', (o) => o.status === 'reserved' || (o.status === 'awaiting' && o.method !== 'transfer')], ['paid', 'Bezahlt', (o) => o.status === 'paid'], ['gone', 'Abgelaufen, storniert, Geld zurück', (o) => ['expired', 'cancelled', 'refunded'].includes(o.status)], ['stuck', 'Erstattung prüfen', (o) => stuck().some((x) => x.o === o)]],
  })}`
  },
  after: () => drawList('l-orders'),
}

const kept = (p) => (['received', 'partly', 'going', 'gone'].includes(p.state) ? p.amount - sum(p.refunds.filter((r) => r.state === 'gone'), (r) => r.amount) : 0)
const refundText = (r) => ({ waiting: 'noch unterwegs', gone: `zurückgegangen am ${stamp(r.at)}`, back: `zurückgegangen am ${stamp(r.at)}, zurückgekommen am ${r.back && stamp(r.back)}`, failed: 'nicht ausgeführt. Vielleicht geht das Geld schon auf anderem Weg zurück: Schau zuerst bei Mollie nach.' })[r.state]
const paymentRow = (p) => `<div style="align-items:flex-start">${chip(METHOD[p.method][0], PAYMENT[p.state][0])}<div class="grow"><b>${METHOD[p.method][1]}</b><span>${p.paidAt ? `Eingegangen am ${stamp(p.paidAt)}` : p.method === 'transfer' && p.state === 'open' ? `Angekündigt, die Käufer:in hat Zeit bis ${date(p.due)}` : 'Es ist nichts eingegangen'}</span>${p.stray ? '<span class="t-warn tone">Hat die Bestellung nicht bezahlt</span>' : ''}
  ${join(p.refunds, (r) => `<div class="sub-row"><b>${REFUND[r.kind]}, ${eur(r.amount)}</b><span>${r.reason ? `${REASON[r.reason]} ` : ''}</span><span class="${['failed', 'back'].includes(r.state) ? 't-bad tone' : ''}">${refundText(r)[0].toUpperCase()}${refundText(r).slice(1)}</span></div>`)}${p.refunds.length ? `<span style="margin-top:6px">Davon noch bei uns: <b class="num" style="display:inline">${eur(kept(p))}</b></span>` : ''}</div><div style="text-align:right"><b class="num b" style="display:block;margin-bottom:4px">${eur(p.amount)}</b>${state(PAYMENT, p.state)}</div></div>`

// Which mails went out for an order, and how far they came
const orderMails = (o) => {
  const out = []
  const put = (when, kind, to) => {
    const bad = MAILS.find((m) => m.order === o.ref && m.kind === kind && m.to === to)
    if (to && when <= NOW) out.push({ when: bad?.when || when, kind, to, state: bad?.state || (NOW - when < 12e5 ? 'sent' : 'delivered'), reason: bad?.reason })
  }
  const plus = (d, n) => new Date(+d + n * 6e4)
  const buyer = mailOfBuyer(o)
  const transfer = o.payments.some((p) => p.method === 'transfer')
  const ended = o.history.find(([, s]) => ['cancelled', 'expired'].includes(s))?.[0]
  if (o.invite) put(o.invite.created, 'Einladung', buyer)
  if (transfer) {
    put(plus(o.created, 3), 'Bankdaten für die Überweisung', buyer)
    const week = new Date(+o.created + 7 * 864e5)
    if (!o.paidAt && (!ended || ended > week)) put(week, 'Erinnerung an die Überweisung', buyer)
    if (ended) put(plus(ended, 1), 'Nachricht: Überweisung abgelaufen oder storniert', buyer)
  }
  if (o.paidAt) {
    put(plus(o.paidAt, 1), 'Bestätigung mit allen Tickets', buyer)
    for (const name of new Set(o.items.map((x) => x.holder))) if (name !== o.buyer.name) put(plus(o.paidAt, 1), 'Tickets für eine andere Person', mailOf(name))
  }
  for (const p of o.payments) for (const r of p.refunds) if (r.kind === 'automatic' && ['gone', 'back'].includes(r.state)) put(r.at, 'Nachricht über eine Erstattung', buyer)
  return [...(o.mails || []), ...out].sort((a, b) => b.when - a.when)
}
const vatOfOrder = (o) => [...new Set(o.items.map((x) => P[x.p].vat))].sort((a, b) => a - b).map((r) => [r, Math.round(sum(o.items.filter((x) => P[x.p].vat === r), (x) => x.price - x.price / (1 + r / 100)))])
const mayMove = (x) => { const s = shiftOf(x.shift); return s && NOW < Math.min(+s.from, +EDITIONS.find((e) => e.year === 2027).from) }

PAGES['admin-bestellung'] = {
  title: 'Bestellung', parent: 'admin-bestellungen',
  state: 'Live today: payments, history, mails, recording a payment, cancelling and sending again. Moving a shift comes with Phase 8.',
  needs: 'Moving a holder to another shift, with a line in the history. Giving money back for merch within 14 days comes with the merch shop (Phase 10, item 7).',
  empty: ['shopping-bag', 'Diese Bestellung gibt es nicht', 'Vielleicht ist die Adresse der Seite nicht ganz richtig.', () => '<a class="btn" href="#admin-bestellungen">Alle Bestellungen</a>'],
  render(ref) {
    const o = orderOf(ref)
    if (!o) return blank(this)
    const transfer = o.status === 'awaiting' && o.method === 'transfer'
    const valid = o.status === 'paid'
    const acts = `${['reserved', 'awaiting', 'expired'].includes(o.status) ? btn('Zahlung eintragen', 'pay', { ic: 'banknote', cls: transfer ? 'pri' : '', arg: o.ref }) : ''}${transfer && !o.invite ? btn('Stornieren', 'cancel-order', { cls: 'bad', arg: o.ref }) : ''}${valid ? btn('Tickets noch einmal senden', 'resend', { ic: 'send', arg: o.ref }) : ''}`
    const mails = orderMails(o)
    const lost = (s) => sum(stuck().filter((x) => x.o === o && x.r.state === s), (x) => x.r.amount)
    const taken = sum(o.payments.flatMap((p) => p.refunds.filter((r) => r.kind === 'chargeback')), (r) => r.amount)
    const plus = (n) => dayMon(new Date(+o.due + n * 864e5))
    const notes = [
      lost('back') && banner('bad', 'undo-2', `<p><b>${eur(lost('back'))} sind wieder bei uns.</b> Die Erstattung ist zurückgekommen, zum Beispiel weil es das Konto nicht mehr gibt. Storniertes bleibt storniert: Entscheidet, wie die Person ihr Geld bekommt.</p>`),
      taken && banner('info', 'landmark', `<p><b>Die Bank hat ${eur(taken)} zurückgeholt.</b> ${o.status === 'refunded' ? 'Die Tickets sind storniert und ihre Plätze wieder frei. ' : ''}Zu erstatten ist hier nichts mehr.</p>`),
      lost('failed') && banner('bad', 'undo-2', `<p><b>${eur(lost('failed'))} sind noch bei uns.</b> Mollie hat die Erstattung nicht ausgeführt. Vielleicht geht das Geld schon auf anderem Weg zurück: Schau zuerst bei Mollie nach.</p>`),
      transfer && banner('warn', 'landmark', `<p><b>${eur(o.total)} fehlen noch.</b> Der Käufer:in haben wir den ${longDay(o.due)} genannt. Mollie wartet länger und beendet die Zahlung erst zwischen dem ${plus(6)} und dem ${plus(8)}, so lange bleiben die Plätze gehalten.</p>`),
      o.status === 'awaiting' && !transfer && banner('info', 'refresh-cw', '<p>Die Käufer:in ist gerade bei Mollie. Sobald dort bezahlt ist, werden die Tickets ausgestellt.</p>'),
      o.invite && o.status === 'awaiting' && banner('info', 'ticket-plus', '<p>Stornieren geht hier nur über die Einladung: Wird sie widerrufen, ist auch diese Bestellung storniert.</p>', `<a class="btn sm" href="#admin-einladungen-${o.invite.id}">Zur Einladung</a>`),
      o.status === 'reserved' && banner('info', 'clock', `<p>Die Plätze sind bis ${clock(o.until)} Uhr gehalten. Bezahlt die Person nicht, läuft die Bestellung von selbst ab.</p>`),
      o.status === 'expired' && banner('mute', 'clock', '<p>Die Plätze sind wieder frei. Ist das Geld doch noch bar oder auf dem Vereinskonto angekommen, kannst du es eintragen, solange noch alles frei ist.</p>'),
      o.deleted && banner('info', 'user-round', '<p>Das Konto der Käufer:in ist gelöscht. Mails bekommt sie keine mehr, ihre Tickets gelten weiter.</p>'),
    ].filter(Boolean)
    return `${head(`<span class="num">${o.ref}</span> <span style="vertical-align:middle;margin-left:6px">${state(ORDER, o.status)}</span>`, `${longDay(o.created)}, ${clock(o.created)} Uhr, über ${o.invite ? 'eine Einladung' : 'den Shop'}`, acts, back('admin-bestellungen', 'Bestellungen'))}
    ${notes.length ? `<div class="stack-v" style="margin-bottom:14px">${notes.join('')}</div>` : ''}
    <div class="grid g21">
      <div class="stack-v">
        <section class="card"><header><h2>Tickets</h2><span class="sub">${o.items.length === 1 ? 'Ein Ticket' : `${o.items.length} Tickets`}, jedes mit eigenem QR-Code</span></header><div style="margin-top:8px">${table([
          { h: 'Produkt', f: (x) => `<span class="tag"><i class="dot" style="--col:${P[x.p].color}"></i><b class="b">${esc(P[x.p].name)}</b></span>` },
          { h: 'Für wen', f: (x) => two(esc(x.holder), x.holder === o.buyer.name ? (o.deleted ? 'Konto gelöscht' : 'geht an die Käufer:in') : esc(mailOf(x.holder))) },
          { h: 'Schicht', f: (x) => shiftCell(x.shift) },
          { h: 'Ticket', f: (x) => (valid ? `<span class="tag num">${icon('scan-line')}${x.code}</span>` : o.status === 'refunded' ? `<span class="num faint">${x.code}</span>${under('storniert')}` : '<span class="faint">kein Ticket</span>') },
          { h: 'Preis', r: 1, f: (x) => eur(x.price) },
          { h: '', r: 1, f: (x) => (valid && mayMove(x) ? btn('Schicht ändern', 'move-shift', { cls: 'sm', arg: `${o.ref}:${x.code}` }) : '') },
        ], o.items, { foot: `<tfoot><tr><td colspan="4">Summe</td><td class="rt num" data-l="Summe">${eur(o.total)}</td><td></td></tr></tfoot>` })}</div></section>
        <section class="card"><header><h2>Zahlungen</h2></header>${o.payments.length ? `<div class="rows" style="margin-top:6px">${join([...o.payments].reverse(), paymentRow)}</div>` : '<div class="pad dim">Noch keine Zahlung.</div>'}</section>
        <section class="card"><header><h2>Mails</h2></header>${mails.length ? `<div class="rows" style="margin-top:6px">${join(mails, (m) => `<div>${chip('mail', MAIL[m.state][0])}<div class="grow"><b>${m.kind}</b><span>${esc(m.to)}, ${short(m.when)}</span>${m.reason ? `<span class="t-bad tone">Meldung: ${esc(m.reason)}</span>` : ''}</div>${state(MAIL, m.state)}</div>`)}</div>` : '<div class="pad dim">Hier steht keine Mail. Mails bleiben 90 Tage, höchstens bis das Konto dazu gelöscht wird.</div>'}</section>
      </div>
      <div class="stack-v">
        <section class="card pad"><div class="flex">${avatar(o.buyer.name)}<div><b class="b">${esc(o.buyer.name)}</b><div class="dim small" style="overflow-wrap:anywhere">${buyerMail(o)}</div></div></div>
          <dl class="kv mt"><dt>Betrag</dt><dd class="num b">${eur(o.total)}</dd>${join(vatOfOrder(o), ([r, v]) => `<dt>Darin ${r} % MwSt.</dt><dd class="num">${eur(v, true)}</dd>`)}<dt>Bezahlt mit</dt><dd>${valid || o.status === 'refunded' || transfer ? METHOD[o.method][1] : 'noch offen'}</dd>${o.invite ? `<dt>Einladung</dt><dd><a class="link" href="#admin-einladungen-${o.invite.id}">vom ${date(o.invite.created)}</a></dd>` : ''}</dl></section>
        <section class="card"><header><h2>Verlauf</h2></header><div class="pad"><ol class="tl">${join([...o.history].reverse(), ([when, s, who, more]) => `<li class="t-${ORDER[s][0]}"><b>${ORDER[s][2]}</b>${more ? `<span>${more}</span>` : ''}<span>${stamp(when)}, ${esc(who)}</span></li>`)}</ol></div></section>
      </div>
    </div>`
  },
}
// Gives an order's shift places back
const release = (o) => { for (const x of o.items) { const s = shiftOf(x.shift); const i = s ? s.people.findIndex((p) => p.ref === o.ref || (o.invite && p.name === x.holder)) : -1; if (i >= 0) s.people.splice(i, 1) } }
const stop = (o) => { for (const p of o.payments) if (['open', 'pending'].includes(p.state)) p.state = 'cancelled' }
ACT.pay = (ref) => {
  const o = orderOf(ref)
  const stray = o.payments.filter((p) => p.stray)
  const note = (tone, ic, text) => banner(tone, ic, `<p>${text}</p>`)
  openDlg({
    title: `Zahlung für ${ref} eintragen`, intro: 'Nur wenn der ganze Betrag da ist, bar oder als Überweisung. Danach gilt die Bestellung als bezahlt und die Tickets werden ausgestellt. Das lässt sich nicht rückgängig machen.',
    body: `<div class="form"><dl class="kv"><dt>Käufer:in</dt><dd>${esc(o.buyer.name)}</dd><dt>Betrag</dt><dd class="b">${eur(o.total)}</dd></dl>
    ${o.status === 'awaiting' && o.method === 'transfer' ? note('warn', 'landmark', 'Diese Bestellung wartet auf eine Überweisung an Mollie. Kommt das Geld dort an, gilt sie von allein als bezahlt. Trag hier nur ein, was anders gekommen ist. Was danach noch bei Mollie ankommt, geht automatisch zurück.') : o.status === 'awaiting' ? note('warn', 'credit-card', 'Bei Mollie kann die Käufer:in noch online bezahlen. Kommt dort danach noch Geld an, geht es automatisch zurück.') : ''}
    ${o.status === 'reserved' ? note('info', 'clock', `Reserviert bis ${clock(o.until)} Uhr. Danach klappt das Eintragen nur, wenn noch alles frei ist.`) : o.status === 'expired' ? note('info', 'clock', 'Die Reservierung ist abgelaufen. Das Eintragen klappt nur, wenn noch alles frei ist, auch die Schichten.') : ''}
    ${stray.length ? note('warn', 'undo-2', `Für diese Bestellung ist schon Geld eingegangen, das sie nicht bezahlt hat: ${eur(sum(stray, (p) => p.amount))}. Trag nur ein, was zusätzlich gekommen ist.`) : ''}
    ${input('pay-at', 'Eingegangen am', { type: 'datetime-local', hint: 'Leer heißt: jetzt. Uhrzeit in Deutschland.' })}</div>`,
    okLabel: `${eur(o.total)} eintragen`,
    no: ['Nichts eingetragen: Bei Mollie läuft gerade eine Zahlung dafür, oder sie ist schon bezahlt. Sieh in ein paar Minuten noch einmal nach.', 'Dieses Mal wurde nichts eingetragen: Die Bestellung ist schon bezahlt oder storniert. Im Verlauf steht, wie es dazu kam.', ...(o.invite ? ['Nichts eingetragen: Die Einladung zu dieser Bestellung gilt nicht mehr, oder es gibt schon eine neuere Reservierung dazu.'] : [])],
    ok(v) {
      const when = v.get('pay-at') ? new Date(v.get('pay-at')) : NOW
      if (when > NOW) return refuse('Das liegt in der Zukunft.', 'pay-at')
      if (when < o.created) return refuse(`Das war vor der Bestellung. Frühestens ${stamp(o.created)}.`, 'pay-at')
      if (o.status === 'expired') {
        const full = o.items.filter((x) => { const s = shiftOf(x.shift); return s && s.people.length >= s.capacity })
        if (full.length) return refuse(`<b>Nichts eingetragen: Davon ist nicht mehr alles frei.</b><br>${join(full, (x) => `${esc(x.holder)}: kein Platz mehr in ${shiftText(x.shift)}<br>`)}`)
        for (const x of o.items) shiftOf(x.shift)?.people.push({ name: x.holder, ref: o.ref, code: x.code, state: 'booked' })
      } else for (const s of SHIFTS) for (const p of s.people) if (p.ref === ref) p.state = 'booked'
      stop(o)
      Object.assign(o, { status: 'paid', method: 'manual', paidAt: when })
      o.payments.push({ method: 'manual', amount: o.total, state: 'received', paidAt: when, refunds: [] })
      if (o.invite) Object.assign(o.invite, { status: 'redeemed', due: null })
      o.history.push([NOW, 'paid', me().name])
      toast(o.deleted ? 'Die Zahlung ist eingetragen. Eine Mail bekommt niemand.' : `Die Zahlung ist eingetragen und die Tickets sind ausgestellt. Die Bestätigung geht an ${o.buyer.email}.`)
      redraw()
    },
  })
}
ACT['cancel-order'] = (ref) => {
  const o = orderOf(ref)
  openDlg({
    title: `${ref} stornieren?`, intro: 'Die Bestellung wartet noch auf die Überweisung. Danach sind ihre Plätze sofort wieder frei. Kommt trotzdem noch Geld an, geht es automatisch zurück. Das lässt sich nicht rückgängig machen.', okLabel: 'Bestellung stornieren', bad: true, cancel: 'Behalten',
    body: `<p>${o.deleted ? 'Eine Mail bekommt niemand: Das Konto der Käufer:in ist gelöscht.' : `<b class="b">${esc(o.buyer.email)}</b> bekommt eine Mail, dass die Bestellung storniert ist.`}</p>`,
    no: ['Nichts storniert: Das Geld ist schon bei Mollie. Sieh in ein paar Minuten noch einmal nach.', 'Nichts storniert: Die Bestellung wartet nicht mehr auf eine Überweisung. Im Verlauf steht, wie es dazu kam.'],
    ok() { release(o); stop(o); o.status = 'cancelled'; o.history.push([NOW, 'cancelled', me().name]); toast('Die Bestellung ist storniert und ihre Plätze sind wieder frei.'); redraw() },
  })
}
ACT.resend = (ref) => {
  const o = orderOf(ref)
  openDlg({
    title: `Tickets für ${ref} noch einmal senden`, intro: 'Die Käufer:in bekommt die Bestätigung mit allen Tickets noch einmal, und jede Person mit eigener Adresse ihre Tickets. Deren Adressen lassen sich hier nicht ändern.',
    body: `<div class="form">${banner('warn', 'triangle-alert', '<p>Danach funktioniert kein Link aus den bisherigen Mails mehr, auch nicht bei diesen Personen. Das lässt sich nicht rückgängig machen.</p>')}
    ${input('resend-mail', o.deleted ? 'Adresse für die Tickets' : 'Andere Adresse für die Käufer:in', { type: 'email', req: o.deleted, hint: o.deleted ? 'Das Konto der Käufer:in ist gelöscht. Ohne eine Adresse geht nichts raus.' : `Nur wenn die bisherige falsch ist. Leer heißt: an ${esc(o.buyer.email)}.`, attr: `data-in="resend-to" data-ref="${ref}"` })}<div id="resend-says">${resendSays(o, '')}</div></div>`,
    okLabel: 'Noch einmal senden',
    no: ['Dieses Mal wurde nichts gesendet: Die Käufer:in hat inzwischen eine andere Adresse, sie steht jetzt hier. Sende noch einmal, wenn sie stimmt.', 'Dieses Mal wurde nichts gesendet: Die Bestellung ist nicht mehr bezahlt.', 'Dieses Mal wurde nichts gesendet: Inzwischen gibt es neue Mails zu dieser Bestellung. Sieh erst nach, ob sie angekommen sind.', 'Dieses Mal wurde nichts gesendet: Eine Mail zu dieser Bestellung ist gerade noch unterwegs. Versuch es in ein paar Minuten noch einmal.'],
    ok(v) {
      const to = v.get('resend-mail').trim()
      if (o.deleted && !to) return refuse('Ohne eine Adresse geht nichts raus.', 'resend-mail')
      if (to && !/^\S+@\S+\.\S+$/.test(to)) return refuse('Das ist keine vollständige Adresse.', 'resend-mail')
      if (to && to !== o.buyer.email) { o.buyer = { ...o.buyer, email: to }; o.deleted = false; for (const x of o.items) recode(x); o.history.push([NOW, 'moved', me().name]) }
      o.mails = [...(o.mails || []), { when: NOW, kind: 'Bestätigung mit allen Tickets', to: o.buyer.email, state: 'pending' }]
      toast('Die Tickets gehen noch einmal raus. Wie weit sie sind, steht unter „Mails“.')
      redraw()
    },
  })
}
const resendSays = (o, to) => (to && to !== o.buyer.email ? banner('bad', 'ban', '<p><b>Alle bisherigen QR-Codes werden ungültig,</b> auch die der anderen Personen. Die Bestellung gehört danach zum Konto dieser Adresse. Gibt es noch keins, legen wir es an. Das bisherige Konto behält nichts davon.</p>') : o.deleted ? '' : `<p class="dim">Es geht an ${esc(o.buyer.email)}. Die bisherigen QR-Codes gelten weiter, bei allen.</p>`)
ACT['resend-to'] = (v, el) => { $('#resend-says').innerHTML = resendSays(orderOf(el.dataset.ref), v.trim()) }

// Shifts that begin later and fit the ticket. Full ones stay in the list, so nobody looks for them.
const shiftOptions = (need, keep) => join(TEAMS, (t) => {
  const mine = SHIFTS.filter((s) => s.need === need && s.team === t.id && s.from > NOW)
  return mine.length ? `<optgroup label="${esc(t.name)}">${join(mine, (s) => { const free = s.capacity - s.people.length; return `<option value="${s.id}"${s.id === keep ? ' selected' : ''}${free > 0 || s.id === keep ? '' : ' disabled'}>${esc(s.name)}, ${wday(s.from)} ${span(s)} (${free > 0 ? `${free} frei` : 'voll'})</option>` })}</optgroup>` : ''
})
// A new address gets new ticket codes, so the shift and the gate have to know them too
const recode = (x) => { const old = x.code; x.code = code(); for (const p of [...(shiftOf(x.shift)?.people || []), ...GATE, ...RIDES]) if (p.code === old) p.code = x.code }
ACT['move-shift'] = (arg) => {
  const [ref, c] = arg.split(':')
  const o = orderOf(ref)
  const item = o.items.find((x) => x.code === c)
  openDlg({
    title: `Andere Schicht für ${esc(item.holder)}`, intro: `Jetzt: ${shiftText(item.shift)}. Das geht, bis das Festival beginnt, oder die Schicht, wenn sie früher ist.`,
    body: `<div class="form">${field('move-to', 'Neue Schicht', `<select class="inp" id="move-to">${shiftOptions(P[item.p].need, item.shift)}</select>`, 'Nur Schichten, die zum Ticket passen.')}${banner('info', 'mail', '<p>Die Person bekommt keine Mail. Sag ihr bitte selbst Bescheid.</p>')}</div>`,
    okLabel: 'Schicht ändern', no: ['Nichts geändert: In dieser Schicht ist inzwischen kein Platz mehr frei.'],
    ok(v) {
      const [from, to] = [shiftOf(item.shift), shiftOf(v.get('move-to'))]
      if (from === to) return refuse('Das ist die Schicht von jetzt. Such eine andere aus.', 'move-to')
      const i = from.people.findIndex((p) => p.code === c || p.name === item.holder)
      if (i >= 0) to.people.push(...from.people.splice(i, 1))
      item.shift = to.id
      o.history.push([NOW, 'shift', me().name, `${esc(item.holder)}: von ${shiftText(from.id)} zu ${shiftText(to.id)}`])
      toast(`${item.holder}: ${to.name}, ${wday(to.from)} ${span(to)}.`)
      redraw()
    },
  })
}

/* ---------- Matching bank statements ---------- */
const BANKED = { match: ['ok', 'check', 'passt'], less: ['warn', 'triangle-alert', 'zu wenig'], more: ['warn', 'triangle-alert', 'zu viel'], none: ['bad', 'circle-alert', 'nicht zugeordnet'], other: ['mute', 'x', 'kein Ticket'], done: ['ok', 'check', 'eingetragen'] }
PAGES['admin-kontoabgleich'] = {
  title: 'Kontoabgleich', parent: 'admin-bestellungen',
  state: 'Later, and only if transfers go to the Verein\'s own account instead of Mollie (Phase 10, item 4).',
  needs: 'Reading a camt.053 or CSV file of GLS Bank, matching by reference and amount, and recording several payments at once.',
  empty: ['landmark', 'Noch kein Kontoauszug', 'Lade im Onlinebanking den Auszug als camt.053 oder CSV herunter und leg ihn hier ab.'],
  render: () => `${head('Kontoabgleich', 'Überweisungen auf das Vereinskonto den Bestellungen zuordnen. Eingetragen wird erst, was du bestätigst.', btn('Kontoauszug hochladen', 'bank-file', { ic: 'plus', cls: 'pri' }), back('admin-bestellungen', 'Bestellungen'))}
  ${banner('info', 'landmark', '<p><b>Gilt nur, wenn der Verein selbst Überweisungen annimmt.</b> Bis dahin laufen sie über Mollie und tragen sich von allein ein.</p>')}
  <section class="card mt"><header><h2>Auszug vom 17. Februar</h2><span class="sub">${BANK.length} Eingänge, ${BANK.filter((b) => b.state === 'match').length} passen genau</span></header><div style="margin-top:8px">${table([
    { h: 'Von', f: (b) => two(`<b class="b">${esc(b.from)}</b>`, `${date(b.date)} · „${esc(b.purpose)}“`) },
    { h: 'Bestellung', f: (b) => (b.ref ? two(`<a class="link num" href="#admin-bestellung-${b.ref}">${b.ref}</a>`, `offen: ${eur(orderOf(b.ref).total)}`) : '<span class="faint">keine erkannt</span>') },
    { h: 'Ergebnis', f: (b) => `${state(BANKED, b.state)}${['less', 'more'].includes(b.state) ? under(`${eur(Math.abs(b.amount - orderOf(b.ref).total))} ${b.state === 'less' ? 'fehlen' : 'zu viel'}`) : ''}` },
    { h: 'Betrag', r: 1, f: (b) => `<b>${eur(b.amount, true)}</b>` },
    { h: '', r: 1, f: (b) => (b.state === 'match' ? btn('Eintragen', 'bank-ok', { cls: 'sm pri', arg: b.id }) : ['none', 'less', 'more'].includes(b.state) ? btn('Zuordnen', 'bank-pick', { cls: 'sm', arg: b.id }) : '') },
  ], BANK, { off: (b) => ['other', 'done'].includes(b.state) })}</div></section>`,
}
ACT['bank-file'] = () => openDlg({ title: 'Kontoauszug hochladen', intro: 'Gelesen werden nur Eingänge. Alles andere bleibt draußen.', body: `<div class="f"><label for="bk-file">Datei</label><input class="inp" id="bk-file" type="file" accept=".xml,.csv" style="padding-top:7px"><span class="h">camt.053 oder CSV aus dem Onlinebanking. Eingänge, die schon einmal dabei waren, zählen nicht doppelt.</span></div>`, okLabel: 'Einlesen', no: ['Nichts gelesen: Diese Datei kennen wir nicht. Es muss camt.053 oder das CSV der Bank sein.'], ok: () => toast('Keine neuen Eingänge.') })
const book = (b, ref) => { const o = orderOf(ref); if (o.status !== 'awaiting') return; stop(o); Object.assign(o, { status: 'paid', method: 'manual', paidAt: b.date < o.created ? NOW : b.date }); o.payments.push({ method: 'manual', amount: o.total, state: 'received', paidAt: o.paidAt, refunds: [] }); o.history.push([NOW, 'paid', me().name]); if (o.invite) Object.assign(o.invite, { status: 'redeemed', due: null }); for (const s of SHIFTS) for (const p of s.people) if (p.ref === ref) p.state = 'booked' }
ACT['bank-ok'] = (id) => { const b = BANK.find((x) => x.id === id); book(b, b.ref); b.state = 'done'; toast(`${b.ref} ist bezahlt.`); redraw() }
ACT['bank-pick'] = (id) => {
  const b = BANK.find((x) => x.id === id)
  openDlg({
    title: 'Eingang zuordnen', intro: `${eur(b.amount, true)} von ${esc(b.from)}, „${esc(b.purpose)}“`,
    body: `<div class="form">${select('bk-order', 'Bestellung', [['', 'Kein Ticket, gehört nicht hierher'], ...openTransfers().map((o) => [o.ref, `${o.ref}, ${o.buyer.name}, ${eur(o.total)}`])], { value: b.ref || '' })}${check('bk-anyway', '<b class="b">Trotz anderem Betrag eintragen</b><br><span class="dim">Zu viel Geld überweist du von Hand zurück. Zu wenig klärst du vorher mit der Person.</span>', false)}</div>`,
    okLabel: 'Zuordnen',
    ok(v) {
      const o = orderOf(v.get('bk-order'))
      if (o && o.total !== b.amount && !v.get('bk-anyway')) return refuse(`Der Betrag passt nicht: Die Bestellung kostet ${eur(o.total)}.`, 'bk-anyway')
      if (o) book(b, o.ref)
      b.ref = o?.ref
      b.state = o ? 'done' : 'other'
      toast(o ? `${o.ref} ist bezahlt.` : 'Als „kein Ticket“ abgelegt.')
      redraw()
    },
  })
}

/* ---------- Invitations ---------- */
const FEST = () => EDITIONS.find((e) => e.year === 2027)
// An invitation can't outlive the shift it is for, or the festival
const latestExpiry = (x) => shiftOf(x.shift)?.from || FEST().to
const paysLater = (x) => (x.status === 'open' || x.status === 'expired') && x.order?.status === 'awaiting'
const inviteCols = [
  { h: 'Eingeladen', sort: (x) => x.name, f: (x) => `<div class="flex">${avatar(x.name)}${two(`<b class="b">${esc(x.name)}</b>`, esc(x.email))}</div>` },
  { h: 'Wofür', sort: (x) => x.product, f: (x) => two(`<span class="tag"><i class="dot" style="--col:${P[x.product].color}"></i>${esc(P[x.product].name)}</span>`, eur(P[x.product].tiers[0][1])) },
  { h: 'Schicht', f: (x) => (P[x.product].need !== 'none' && x.shift ? shiftCell(x.shift) : '') },
  { h: 'Stand', sort: (x) => x.status, f: (x) => `${state(INVITE, x.status)}${under(x.status === 'open' ? `bis ${dayMon(x.expires)}` : x.status === 'expired' ? `seit ${dayMon(x.expires)}` : x.orderRef ? `<a class="link num" href="#admin-bestellung-${x.orderRef}">${x.orderRef}</a>` : '')}${paysLater(x) ? under(`<a class="link num" href="#admin-bestellung-${x.orderRef}">${x.orderRef}</a>: Überweisung bis ${dayMon(x.order.due)}. Solange wir auf das Geld warten, ist der Platz vergeben.`) : ''}` },
  { h: 'Notiz', f: (x) => (x.note ? `<span class="dim">${esc(x.note)}</span>` : '') },
  { h: 'Eingeladen am', sort: (x) => +x.created, f: (x) => `<span class="num">${short(x.created)}</span>` },
  { h: '', r: 1, f: (x) => (['open', 'expired'].includes(x.status) ? `<span class="flex wrapx end">${btn('Noch einmal senden', 'invite-again', { cls: 'sm', arg: x.id })}${btn('Widerrufen', 'invite-revoke', { cls: 'sm bad', arg: x.id })}</span>` : '') },
]
// An order links to its invitation: the list opens at that row, once
const showInvite = (id) => {
  if (UI.mark === id && UI.page === PAGES['admin-einladungen']) return
  UI.mark = id
  UI.jump = INVITES.some((x) => x.id === id)
  if (UI.jump) LISTS['l-invites'] = { q: '', f: 'all', sort: null, page: Math.floor(INVITES.findIndex((x) => x.id === id) / INVITE_PAGE) }
}
const INVITE_PAGE = 12
PAGES['admin-einladungen'] = {
  title: 'Einladungen', group: 'Verkauf', icon: 'ticket-plus',
  state: 'Built (Phase 5, slice 9), not live yet.',
  needs: 'Counts per state, a search, and the free long shifts.',
  empty: ['ticket-plus', 'Für dieses Festival gibt es noch keine Einladung', 'Einladen kannst du nur zu einem verborgenen Produkt, zum Beispiel für Acts oder Mittelgschaftler:innen.', () => btn('Neue Einladung', 'invite', { ic: 'plus', cls: 'pri' })],
  render(id) {
    showInvite(id)
    return `${head('Einladungen', 'Persönliche Links zu je einem Ticket, das nicht im Shop steht, der neueste zuerst. Eine offene Einladung hält den Platz in ihrer Schicht frei. Alle Uhrzeiten gelten in Deutschland.', btn('Neue Einladung', 'invite', { ic: 'plus', cls: 'pri' }))}
  <div class="grid g3 kpis" style="margin-bottom:14px">${join([['mittel', 'hand-heart', 'vio'], ['artist', 'star', 'info']].filter(([p]) => PRODUCTS.includes(P[p])), ([p, ic, tone]) => { const mine = INVITES.filter((x) => x.product === p); const n = (s) => mine.filter((x) => x.status === s).length; return `<div class="card kpi"><div class="t">${chip(ic, tone)}${esc(P[p].name)}</div><div class="v">${n('redeemed')} <small>eingelöst</small></div><div class="s"><b>${n('open')} offen</b>, ${n('expired')} abgelaufen, ${n('revoked')} widerrufen</div></div>` })}<div class="card kpi"><div class="t">${chip('calendar-clock', 'warn')}Lange Schichten</div><div class="v">${COVER.mittelgschaftler.free} <small>von ${COVER.mittelgschaftler.capacity} frei</small></div><div class="s">Offene Einladungen zählen als belegt</div></div></div>
  ${list('l-invites', { rows: () => INVITES, cols: inviteCols, off: (x) => x.status === 'revoked', mark: (x) => x.id === UI.mark, search: 'Name, Adresse oder Notiz', text: (x) => `${x.name} ${x.email} ${x.note || ''}`, size: INVITE_PAGE, filters: [['all', 'Alle', () => true], ...Object.keys(INVITE).map((k) => [k, INVITE[k][2][0].toUpperCase() + INVITE[k][2].slice(1), (x) => x.status === k])] })}`
  },
  after() {
    drawList('l-invites')
    if (UI.jump) requestAnimationFrame(() => $('tr.mark')?.scrollIntoView({ block: 'center' }))
    UI.jump = false
  },
}
const inviteShift = (p, keep) => (P[p].need === 'none' ? '' : field('inv-shift', 'Schicht', `<select class="inp" id="inv-shift" data-on="invite-shift"><option value="">Such eine Schicht aus</option>${shiftOptions(P[p].need, keep)}</select>`, 'Nur Schichten, die zum Produkt passen und noch nicht begonnen haben.'))
const untilHint = (shift) => `Uhrzeit in Deutschland, spätestens ${stamp(latestExpiry({ shift }))}`
ACT['invite-product'] = (v) => { $('#inv-shift-box').innerHTML = inviteShift(v); $('#inv-until-h').textContent = untilHint() }
ACT['invite-shift'] = (v) => { $('#inv-until-h').textContent = untilHint(v) }
const until = (v, id, x) => {
  const d = new Date(v.get(id))
  if (!v.get(id) || Number.isNaN(+d)) return refuse('Bis wann soll die Einladung gelten?', id)
  if (d <= NOW) return refuse('Das liegt schon in der Vergangenheit.', id)
  if (d > latestExpiry(x)) return refuse(`Das ist zu spät: Spätestens ${stamp(latestExpiry(x))}.`, id)
  return d
}
ACT.invite = () => {
  const hidden = PRODUCTS.filter((q) => q.hidden)
  if (!hidden.length) return openDlg({ title: 'Neue Einladung', body: `<p>Einladen kannst du nur zu einem verborgenen Produkt, und das gibt es für dieses Festival noch nicht.</p><a class="btn mt" href="#admin-produkte" data-act="close">Zu den Produkten</a>` })
  const p = hidden[0].id
  openDlg({
    title: 'Neue Einladung', intro: 'Die Person bekommt eine Mail mit einem persönlichen Link, über den sie genau ein Ticket bestellen kann.', sheet: true, okLabel: 'Einladung senden',
    no: ['Nichts gesendet: Diese Person ist für dieses Produkt und diese Schicht inzwischen schon eingeladen. Die Liste ist auf dem neuesten Stand.', 'Nichts gesendet: In dieser Schicht ist kein Platz mehr frei.'],
    body: `<div class="form">
    ${select('inv-product', 'Produkt', hidden.map((q) => [q.id, `${q.name}, ${eur(q.tiers[0][1])}`]), { value: p, hint: 'Hier stehen nur die verborgenen.', attr: 'data-on="invite-product"' })}
    <div id="inv-shift-box">${inviteShift(p)}</div>
    <div class="grid g2">${input('inv-first', 'Vorname', { req: 1 })}${input('inv-last', 'Nachname', { req: 1, hint: 'So stehen die Namen auf dem Ticket.' })}</div>
    ${input('inv-mail', 'E-Mail', { type: 'email', req: 1, hint: 'Hierhin gehen der Link und später das Ticket. Die Adresse lässt sich danach nicht mehr ändern.' })}
    <div class="grid g2">${select('inv-lang', 'Sprache', [['de', 'Deutsch'], ['en', 'Englisch']], { hint: 'Gilt nur, wenn es zu der Adresse noch kein Konto gibt.' })}${input('inv-until', 'Gültig bis', { type: 'datetime-local', value: localInput(new Date(2027, 2, 11, 23, 59)), hint: untilHint() })}</div>
    ${input('inv-note', 'Notiz', { hint: 'Freiwillig, nur die Orga sieht sie.' })}</div>`,
    ok(v) {
      const product = v.get('inv-product')
      const shift = v.get('inv-shift') || undefined
      if (P[product].need !== 'none' && !shift) return refuse('Such noch eine Schicht aus.', 'inv-shift')
      for (const [id, text] of [['inv-first', 'Der Vorname fehlt noch.'], ['inv-last', 'Der Nachname fehlt noch.']]) if (!v.get(id).trim()) return refuse(text, id)
      const email = v.get('inv-mail').trim().toLowerCase()
      if (!okMail(email)) return refuse('Das ist keine vollständige Adresse.', 'inv-mail')
      const expires = until(v, 'inv-until', { shift })
      if (!expires) return false
      const name = `${v.get('inv-first').trim()} ${v.get('inv-last').trim()}`
      // Two people may share an address, so the name counts too
      if (INVITES.some((x) => x.status === 'open' && x.email === email && x.name.toLowerCase() === name.toLowerCase() && x.product === product && x.shift === shift)) return refuse('Nichts gesendet: Diese Person ist für dieses Produkt und diese Schicht schon eingeladen.', 'inv-mail')
      INVITES.unshift({ id: `n${INVITES.length}`, name, email, product, shift, status: 'open', created: NOW, expires, note: v.get('inv-note').trim() })
      if (shift) shiftOf(shift).people.push({ name, state: 'invited' })
      toast(`Die Einladung an ${email} ist unterwegs.`)
      redraw()
    },
  })
}
ACT['invite-again'] = (id) => {
  const x = INVITES.find((y) => y.id === id)
  const s = P[x.product].need === 'none' ? null : shiftOf(x.shift)
  openDlg({
    title: 'Einladung noch einmal senden', intro: `An ${esc(x.email)}. Es geht eine neue Mail mit einem neuen Link raus. Der bisherige Link funktioniert danach nicht mehr.`, okLabel: 'Noch einmal senden',
    body: input('again-until', 'Gültig bis', { type: 'datetime-local', req: x.status === 'expired', hint: x.status === 'expired' ? untilHint(x.shift) : `Leer heißt: weiter ${stamp(x.expires)}. Sonst Uhrzeit in Deutschland, spätestens ${stamp(latestExpiry(x))}` }),
    no: ['Nichts gesendet: Der Platz in der Schicht ist inzwischen vergeben. Du kannst die Person neu einladen, für eine andere Schicht.', 'Nichts gesendet: Die Einladung ist inzwischen eingelöst oder widerrufen.', 'Nichts gesendet: Das Konto der Person ist gelöscht.'],
    ok(v) {
      if (v.get('again-until') || x.status === 'expired') { const d = until(v, 'again-until', x); if (!d) return false; x.expires = d }
      if (s && !s.people.some((p) => p.name === x.name)) {
        if (s.people.length >= s.capacity) return refuse('Nichts gesendet: Der Platz in der Schicht ist inzwischen vergeben. Du kannst die Person neu einladen, für eine andere Schicht.')
        s.people.push({ name: x.name, state: 'invited' })
      }
      x.status = 'open'
      toast(`Der neue Link geht an ${x.email}.`)
      redraw()
    },
  })
}
ACT['invite-revoke'] = (id) => {
  const x = INVITES.find((y) => y.id === id)
  openDlg({
    title: 'Einladung widerrufen?', intro: `${esc(x.name)}: Der Link funktioniert danach nicht mehr. Eine Bestellung dazu, die noch nicht bezahlt ist, wird storniert, und was sie und die Einladung freihalten, ist sofort wieder frei. Kommt trotzdem noch Geld an, geht es automatisch zurück. Das lässt sich nicht rückgängig machen.`, bad: true, okLabel: 'Einladung widerrufen', cancel: 'Behalten',
    body: `<p>${paysLater(x) ? `Eine Bestellung wartet gerade auf eine Überweisung: <b class="b">${esc(x.email)}</b> bekommt eine Mail, dass sie storniert ist.` : 'Eine Mail dazu bekommt niemand. Sag der Person also selbst Bescheid, wenn sie es wissen soll.'}</p>`,
    no: ['Nicht widerrufen: Die Einladung ist schon eingelöst.', 'Nicht widerrufen: Bei Mollie läuft gerade eine Zahlung dafür, oder sie ist schon bezahlt. Sieh in ein paar Minuten noch einmal nach.'],
    ok() {
      if (paysLater(x)) { release(x.order); stop(x.order); x.order.status = 'cancelled'; x.order.history.push([NOW, 'cancelled', me().name]) }
      const s = shiftOf(x.shift)
      const i = s ? s.people.findIndex((p) => p.name === x.name) : -1
      if (i >= 0) s.people.splice(i, 1)
      x.status = 'revoked'
      toast('Die Einladung ist widerrufen.')
      redraw()
    },
  })
}

/* ---------- Products ---------- */
const later = (p) => ['merch', 'token'].includes(p.kind)
const saleState = (p) => (p.hidden ? pill('mute', 'eye-off', 'nur mit Einladung') : p.from > NOW ? pill('info', 'clock', `ab ${dayMon(p.from)}`) : p.to < NOW ? pill('mute', 'clock', 'vorbei') : p.free === 0 ? pill('bad', 'x', 'ausverkauft') : pill('ok', 'check', 'im Verkauf'))
const tierLine = (p) => {
  if (p.tiers.length === 1) return `<b class="num">${eur(p.tiers[0][1])}</b>`
  let from = 0
  return `<div class="tierline" style="--n:${p.tiers.length}">${join(p.tiers, ([n, price], i) => {
    const size = n ?? Math.max(1, (p.cap ?? from + 1) - from)
    const sold = Math.max(0, Math.min(size, p.sold + p.held - from))
    from += size
    return `<div data-tip="${esc(`Stufe ${i + 1}: ${eur(price)}|;Tickets;${n === null && p.cap === null ? 'alle übrigen' : size}|;weg;${sold}`)}">${meter([[(sold / size) * 100, p.color]], `Stufe ${i + 1}, ${eur(price)}: ${sold} von ${size} weg`)}<span class="small num ${i === p.tier ? 'b' : 'dim'}" style="${i === p.tier ? 'color:var(--ink)' : ''}">${eur(price)}</span></div>`
  })}</div>`
}
const productCols = [
  { h: 'Produkt', f: (p) => `<div class="flex"><span class="chip" style="--tone:${p.color}">${icon(KIND[p.kind][0])}</span>${two(`<b class="b">${esc(p.name)}</b>`, `${KIND[p.kind][1]} · ${p.need === 'none' ? 'ohne Schicht' : p.need === 'standard' ? 'normale Schicht' : 'lange Schicht'}`)}</div>` },
  { h: 'Preis', f: tierLine },
  { h: 'Verkauft', f: (p) => `<div style="min-width:130px"><div class="num" style="margin-bottom:5px"><b class="b">${p.sold}</b><span class="dim">${p.cap ? ` von ${p.cap}` : ', ohne Limit'}${p.held ? `, ${p.held} gehalten` : ''}</span></div>${p.cap ? meter([[(p.sold / p.cap) * 100, p.color], [(p.held / p.cap) * 100, p.color, 1]], `${p.sold} von ${p.cap}`) : ''}</div>` },
  { h: 'Verkauf', f: (p) => `${saleState(p)}${under(later(p) ? 'kommt später' : `bis ${short(p.to)}`)}` },
  { h: 'Je Bestellung', r: 1, f: (p) => `max. ${p.max}` },
  { h: 'MwSt.', r: 1, f: (p) => `${p.vat} %` },
  { h: '', r: 1, f: (p) => `<span class="flex end" style="gap:2px"><button type="button" class="icon-btn" data-act="product" data-arg="${p.id}" aria-label="${esc(p.name)} bearbeiten">${icon('pencil')}</button><button type="button" class="icon-btn" data-act="product-delete" data-arg="${p.id}" aria-label="${esc(p.name)} löschen">${icon('trash-2')}</button></span>` },
]
const coverage = () => {
  const s = COVER.standard
  const m = COVER.mittelgschaftler
  const row = (need, tickets, free, res) => `<tr><td data-l="Für wen"><div>${need}</div></td><td class="rt num" data-l="Tickets übrig"><div>${tickets}</div></td><td class="rt num" data-l="Freie Plätze"><div>${free}</div></td><td data-l="Ergebnis"><div>${res}</div></td></tr>`
  return `<section class="card mt"><header><h2>Schichtplätze für die Tickets</h2><span class="sub">Jedes dieser Tickets braucht einen Schichtplatz. Gibt es zu wenige, ist es früher ausverkauft.</span></header><div class="tw" style="margin-top:8px"><table class="tbl stack"><thead><tr><th scope="col">Für wen</th><th scope="col" class="rt">Tickets übrig</th><th scope="col" class="rt">Freie Plätze</th><th scope="col">Ergebnis</th></tr></thead><tbody>
  ${row(NEED.standard, s.tickets, s.free, missing() > 0 ? `<span class="flex wrapx">${pill('bad', 'triangle-alert', `${missing()} Plätze fehlen`)}<a class="link" href="#admin-schichten-neu">Schichten anlegen</a></span>` : pill('ok', 'check', 'reicht'))}
  ${row(NEED.mittelgschaftler, 'ohne Limit', m.free, pill('info', 'clock', `${m.free} ${m.free === 1 ? 'Einladung' : 'Einladungen'} möglich`))}</tbody></table></div></section>`
}
PAGES['admin-produkte'] = {
  title: 'Produkte', group: 'Verkauf', icon: 'package',
  state: 'Live today, the bars in the price tiers are new. Shirts and drink tokens come later (Phase 10, items 7 and 8): the API only takes tickets and shuttles so far.',
  needs: 'Nothing new.',
  empty: ['package', 'Für dieses Festival gibt es noch kein Produkt', 'Tickets und Shuttles stehen im Shop, sobald das Festival veröffentlicht ist und ihr Verkauf beginnt.', () => btn('Neues Produkt', 'product', { ic: 'plus', cls: 'pri' })],
  render: () => `${head('Produkte', 'Tickets und Shuttles mit ihren Preisen, in der Reihenfolge des Shops. Alle Uhrzeiten gelten in Deutschland.', btn('Neues Produkt', 'product', { ic: 'plus', cls: 'pri' }))}
  <section class="card">${table(productCols, [...PRODUCTS].sort((a, b) => a.pos - b.pos), { off: later })}</section>${coverage()}`,
}
let tierNo = 0
const tierRow = (n, price) => { const i = tierNo++; return `<div class="flex tier" style="align-items:flex-end">${field(`tier-n-${i}`, 'Anzahl', `<input class="inp" id="tier-n-${i}" inputmode="numeric" value="${n ?? ''}" placeholder="alle übrigen">`)}${field(`tier-p-${i}`, 'Preis in Euro', `<input class="inp" id="tier-p-${i}" inputmode="decimal" value="${price === '' ? '' : (price / 100).toFixed(2).replace('.', ',')}">`)}<button type="button" class="icon-btn" data-act="tier-del" aria-label="Stufe entfernen">${icon('trash-2')}</button></div>` }
ACT['tier-add'] = () => { const all = $('#tiers').children.length; if (all >= 10) return refuse('Mehr als zehn Preisstufen gehen nicht.'); $('#tiers').insertAdjacentHTML('beforeend', tierRow('', '')); $('#tiers').lastElementChild.querySelector('input').focus() }
ACT['tier-del'] = (_, el) => { if ($('#tiers').children.length > 1) { el.closest('.tier').remove(); $('[data-act="tier-add"]').focus() } else refuse('Eine Preisstufe braucht es mindestens.') }
ACT['product-kind'] = (v) => { const ride = v === 'shuttle'; $('#pr-need').disabled = ride; if (ride) $('#pr-need').value = 'none'; $('#pr-vat').value = ride ? '19' : '7'; $('#pr-need-h').textContent = ride ? 'Für einen Shuttle gibt es keine Schicht.' : FIXED }
const FIXED = 'Lässt sich nicht mehr ändern, sobald es Bestellungen oder Einladungen gibt.'
const cents = (s) => { const n = /^\d+([.,]\d{1,2})?$/.test(s.trim()) ? Math.round(parseFloat(s.replace(',', '.')) * 100) : NaN; return n }
ACT.product = (id) => {
  const p = P[id]
  const used = p ? p.sold + p.held : 0
  const fixed = used > 0 || INVITES.some((x) => x.product === id)
  const fix = fixed ? 'Fest: Es gibt schon Bestellungen oder Einladungen dafür.' : FIXED
  openDlg({
    title: p ? 'Produkt bearbeiten' : 'Neues Produkt', intro: p ? `${esc(p.name)}. Schon verkauft oder reserviert: ${used}` : 'Für das Festival 2027.', sheet: true, okLabel: p ? 'Speichern' : 'Produkt anlegen',
    no: ['Nichts gespeichert: Inzwischen sind mehr verkauft oder reserviert, als du zulassen willst. Die Zahl oben ist auf dem neuesten Stand.', 'Nichts gespeichert: Jemand anderes hat das Produkt gerade geändert. Sieh nach, bevor du noch einmal speicherst.'],
    body: `<div class="form">
    <div class="grid g2">${input('pr-de', 'Name auf Deutsch', { value: p?.name, req: 1 })}${input('pr-en', 'Name auf Englisch', { value: p?.en, req: 1 })}</div>
    <div class="grid g2">${area('pr-tde', 'Beschreibung auf Deutsch', { value: p?.text, hint: 'In beiden Sprachen oder in keiner' })}${area('pr-ten', 'Beschreibung auf Englisch', { value: p?.textEn ?? (p?.text ? `${p.en}. Sample text.` : '') })}</div>
    <div class="grid g2">${select('pr-kind', 'Art', Object.entries(KIND).filter(([k]) => p?.kind === k || ['ticket', 'shuttle'].includes(k)).map(([k, v]) => [k, v[1]]), { value: p?.kind, off: fixed, hint: fix, attr: 'data-on="product-kind"' })}${select('pr-need', 'Schicht', [['', 'Such aus, ob es eine Schicht braucht'], ['none', 'Keine Schicht'], ['standard', 'Normale Schicht'], ['mittelgschaftler', 'Mittelgschaftler-Schicht']], { value: p?.need ?? '', off: fixed || p?.kind === 'shuttle', hint: p?.kind === 'shuttle' ? 'Für einen Shuttle gibt es keine Schicht.' : fix })}</div>
    <div class="f"><span class="l">Preisstufen</span><div class="grid" id="tiers" style="gap:8px">${join(p?.tiers || [['', '']], ([n, price]) => tierRow(n, price))}</div><span class="h">Eine Stufe nach der anderen, jede teurer als die davor, höchstens zehn. Nur in der letzten darf die Anzahl leer sein. Gezählt wird ab dem ersten verkauften Ticket, nicht ab heute.</span><div>${btn('Stufe dazu', 'tier-add', { ic: 'plus', cls: 'sm' })}</div></div>
    <div class="grid g2">${input('pr-cap', 'Anzahl insgesamt', { value: p?.cap ?? '', hint: `Leer heißt: ohne eigenes Limit.${used ? ` Sonst mindestens ${used}.` : ''}`, attr: 'inputmode="numeric"' })}${input('pr-max', 'Höchstens pro Bestellung', { value: p?.max ?? 4, req: 1, hint: 'Zwischen 1 und 10', attr: 'inputmode="numeric"' })}</div>
    <div class="grid g2">${input('pr-from', 'Verkauf ab', { type: 'datetime-local', req: 1, value: p ? localInput(p.from) : '' })}${input('pr-to', 'Verkauf bis', { type: 'datetime-local', req: 1, value: p ? localInput(p.to) : '', hint: `Uhrzeit in Deutschland, spätestens ${stamp(FEST().to)}` })}</div>
    <div class="grid g2">${select('pr-vat', 'MwSt.', [['7', '7 %'], ['19', '19 %'], ['0', '0 %']], { value: String(p?.vat ?? 7), hint: 'Im Preis enthalten. Bestellungen, die es schon gibt, behalten ihren Satz.' })}${input('pr-pos', 'Platz im Shop', { value: p?.pos ?? PRODUCTS.length + 1, hint: 'Der Shop zeigt die kleinste Zahl zuerst.', attr: 'inputmode="numeric"' })}</div>
    ${check('pr-hidden', '<b class="b">Verborgen</b><br><span class="dim">Es steht nicht im Shop und wird nur per Einladung verkauft. Nur dann darf es kostenlos sein.</span>', p?.hidden)}</div>`,
    ok(v) {
      const get = (k) => v.get(`pr-${k}`).trim()
      if (!get('de')) return refuse('Der Name auf Deutsch fehlt noch.', 'pr-de')
      if (!get('en')) return refuse('Der Name auf Englisch fehlt noch.', 'pr-en')
      if (!get('tde') !== !get('ten')) return refuse('Die Beschreibung braucht es in beiden Sprachen oder in keiner.', get('tde') ? 'pr-ten' : 'pr-tde')
      if (!get('need')) return refuse('Such noch aus, ob es eine Schicht braucht.', 'pr-need')
      const rows = [...$('#tiers').children].map((r) => [...r.querySelectorAll('input')])
      const tiers = []
      let sum = 0
      for (const [i, [n, price]] of rows.entries()) {
        const last = i === rows.length - 1
        const count = n.value.trim() ? +n.value : null
        const c = cents(price.value)
        if (count === null ? !last : !(Number.isInteger(count) && count > 0)) return refuse(last ? 'Die Anzahl muss eine ganze Zahl sein, oder leer für alle übrigen.' : 'Nur in der letzten Stufe darf die Anzahl leer sein.', n.id)
        if (Number.isNaN(c)) return refuse('Trag den Preis so ein: 45 oder 45,50.', price.id)
        if (c === 0 && !v.get('pr-hidden')) return refuse('Kostenlos darf nur ein verborgenes Produkt sein.', price.id)
        if (i && c <= tiers[i - 1][1]) return refuse('Jede Stufe muss teurer sein als die davor.', price.id)
        tiers.push([count, c])
        sum += count || 0
      }
      const cap = get('cap') ? +get('cap') : null
      if (cap !== null && !(Number.isInteger(cap) && cap > 0)) return refuse('Die Anzahl insgesamt muss eine ganze Zahl sein, oder leer.', 'pr-cap')
      if (cap !== null && cap < used) return refuse(`So wenige gehen nicht mehr: ${used} sind schon verkauft oder reserviert.`, 'pr-cap')
      if (tiers.at(-1)[0] !== null && sum < used) return refuse(`Die Stufen reichen nicht: ${used} sind schon verkauft oder reserviert.`, rows.at(-1)[0].id)
      const max = +get('max')
      if (!(Number.isInteger(max) && max >= 1 && max <= 10)) return refuse('Pro Bestellung gehen 1 bis 10.', 'pr-max')
      const [from, to] = [new Date(get('from')), new Date(get('to'))]
      if (Number.isNaN(+from)) return refuse('Ab wann soll es im Verkauf sein?', 'pr-from')
      if (Number.isNaN(+to)) return refuse('Bis wann soll es im Verkauf sein?', 'pr-to')
      if (to <= from) return refuse('Der Verkauf muss nach seinem Beginn enden.', 'pr-to')
      if (to > FEST().to) return refuse(`Das ist nach dem Festival. Spätestens ${stamp(FEST().to)}.`, 'pr-to')
      const kind = get('kind')
      const next = { name: get('de'), en: get('en'), text: get('tde'), textEn: get('ten'), kind, need: get('need'), vat: +get('vat'), cap, tiers, max, from, to, pos: +get('pos') || PRODUCTS.length + 1, hidden: v.get('pr-hidden') }
      if (p) Object.assign(p, next)
      else { const n = { id: `x${PRODUCTS.length}`, color: kind === 'shuttle' ? '#00a888' : '#338ced', ...next }; PRODUCTS.push(n); P[n.id] = n }
      toast(p ? 'Gespeichert.' : 'Das Produkt ist angelegt.')
      redraw()
    },
  })
}
ACT['product-delete'] = (id) => {
  const p = P[id]
  const why = p.sold + p.held > 0 ? `Dafür gibt es schon Bestellungen: ${p.sold + p.held} sind verkauft oder reserviert.` : INVITES.some((x) => x.product === id) ? 'Dafür gibt es schon Einladungen.' : ''
  if (why) return openDlg({ title: `${esc(p.name)} lässt sich nicht löschen`, body: `<p>${why} Soll es niemand mehr kaufen, setz „Verkauf bis“ auf jetzt oder mach es verborgen.</p>`, foot: btn('Bearbeiten', 'product', { ic: 'pencil', arg: id }) })
  openDlg({ title: `${esc(p.name)} löschen?`, intro: 'Das geht nur, solange es keine Bestellungen und Einladungen dazu gibt. Es lässt sich nicht rückgängig machen.', bad: true, okLabel: 'Produkt löschen', ok() { PRODUCTS.splice(PRODUCTS.indexOf(p), 1); toast('Das Produkt ist gelöscht.'); redraw() } })
}

/* ---------- Sales overview and VAT export ---------- */
const iso = (d) => localInput(d).slice(0, 10)
const day0 = (s) => new Date(`${s}T00:00`)
const SPANS = [['Januar', '2027-01-01', '2027-01-31'], ['Februar', '2027-02-01', '2027-02-28'], ['1. Quartal', '2027-01-01', '2027-03-31'], ['Ganzes Jahr', '2027-01-01', '2027-12-31']]
UI.vat = { from: '2027-02-01', to: '2027-02-28' }
const vatRows = ({ from, to }) => {
  const inside = (d) => d && iso(d) >= from && iso(d) <= to
  const out = []
  const paid = ORDERS.filter((o) => inside(o.paidAt))
  const gone = ORDERS.filter((o) => inside(o.refundedAt))
  for (const rate of [...new Set(paid.flatMap((o) => o.items.map((x) => P[x.p].vat)))].sort((a, b) => a - b)) {
    const of = (o) => sum(o.items.filter((x) => P[x.p].vat === rate), (x) => x.price)
    const label = [...new Set(paid.flatMap((o) => o.items.filter((x) => P[x.p].vat === rate).map((x) => KIND[P[x.p].kind][1])))].join(', ')
    out.push({ rate, label, kind: 'Zahlungen', n: paid.filter((o) => of(o)).length, gross: sum(paid, of) })
    if (sum(gone, of)) out.push({ rate, label, kind: 'Erstattungen', n: gone.filter((o) => of(o)).length, gross: -sum(gone, of) })
  }
  for (const r of out) { r.net = Math.round(r.gross / (1 + r.rate / 100)); r.vat = r.gross - r.net }
  return out
}
const salesTabs = (now) => tabs([['admin-auswertung', 'Umsatz'], ['admin-auswertung-steuer', 'Umsatzsteuer']], now, 'Auswertung')
const vatPage = () => {
  const { from, to } = UI.vat
  const rows = vatRows(UI.vat)
  const s = (k) => sum(rows, (r) => r[k])
  const preset = SPANS.find(([, a, b]) => a === from && b === to)?.[0] || ''
  return `${head('Auswertung', 'Was eingegangen und zurückgegangen ist, nach dem Tag der Zahlung.', btn('CSV für die Buchhaltung', 'toast', { ic: 'download', cls: 'pri', arg: `umsatzsteuer-${from}-${to}.csv würde jetzt heruntergeladen.` }))}${salesTabs('admin-auswertung-steuer')}
  ${banner('info', 'calendar-days', '<p><b>Umsatzsteuer-Voranmeldung für Februar: bis 10. März.</b> Zahlungen lassen sich zurückdatieren: Trag vorher alles ein, was bar oder auf dem Vereinskonto angekommen ist.</p>')}
  <section class="card mt"><div class="tools">${seg('vat-span', SPANS.map(([t]) => [t, t]), preset, 'Zeitraum')}<div class="r"><label for="vat-from" class="dim">Von</label><input class="inp" type="date" id="vat-from" data-on="vat-day" data-key="from" value="${from}" style="width:auto"><label for="vat-to" class="dim">Bis</label><input class="inp" type="date" id="vat-to" data-on="vat-day" data-key="to" value="${to}" style="width:auto"></div></div>
  ${s('n') ? table([
    { h: 'Satz', f: (r) => `<b class="b">${r.rate} %</b>` }, { h: 'Wofür', f: (r) => `${r.label}, ${r.kind}` }, { h: 'Anzahl', r: 1, f: (r) => String(r.n) },
    { h: 'Netto', r: 1, f: (r) => eur(r.net, true) }, { h: 'Umsatzsteuer', r: 1, f: (r) => eur(r.vat, true) }, { h: 'Brutto', r: 1, f: (r) => `<span class="${r.gross < 0 ? 't-bad tone' : ''}">${eur(r.gross, true)}</span>` },
  ], rows, { foot: `<tfoot><tr><td>Summe</td><td></td><td></td><td class="rt num" data-l="Netto">${eur(s('net'), true)}</td><td class="rt num" data-l="Umsatzsteuer">${eur(s('vat'), true)}</td><td class="rt num" data-l="Brutto">${eur(s('gross'), true)}</td></tr></tfoot>` }) : none('receipt-euro', 'Keine Zahlungen in diesem Zeitraum', 'Der Verkauf hat am 1. Februar begonnen.')}</section>
  <p class="note">Die Steuer wird je Satz aus der Bruttosumme gerechnet. Eine Erstattung steht als eigene Zeile an dem Tag, an dem das Geld zurückging. Kommt sie wieder zu uns zurück, zählt sie an diesem Tag wieder dazu. Die Gebühren von Mollie stehen in deren Abrechnung.</p>`
}
PAGES['admin-auswertung'] = {
  title: 'Auswertung', group: 'Verkauf', icon: 'chart-column',
  state: 'Planned (Phase 5, slices 11 and 12).',
  needs: 'Sales per day and product, what is held, and payments and refunds per VAT rate and day. Whether only admins or finance, too, may open it is still open.',
  empty: ['chart-column', 'Noch keine Zahlen', 'Sobald die erste Bestellung bezahlt ist, steht hier, was wann verkauft wurde.'],
  render(tab) {
    if (tab === 'steuer') return vatPage()
    const days = shownDays()
    const prods = PRODUCTS.filter((p) => p.sold)
    const money = UI.chart === 'money'
    const perDay = (p, d) => { const hits = ORDERS.filter((o) => o.status === 'paid' && date(o.paidAt) === date(d.date)).flatMap((o) => o.items.filter((x) => x.p === p.id)); return money ? sum(hits, (x) => x.price) : hits.length }
    const total = revenue()
    return `${head('Auswertung', 'Was verkauft ist, wie viel es gebracht hat und was gerade gehalten wird.', btn('CSV', 'toast', { ic: 'download', arg: 'umsatz-2027.csv würde jetzt heruntergeladen.' }))}${salesTabs('admin-auswertung')}
    ${salesCard()}
    <section class="card mt"><header><h2>${money ? 'Umsatz' : 'Verkauft'} nach Produkt und Tag</h2><span class="sub">Nach dem Tag der Zahlung. Zeitraum und Einheit wählst du oben am Diagramm.</span></header><div class="tw pad"><table class="hm"><thead><tr><th scope="col" style="text-align:left">Produkt</th>${join(days, (d) => `<th scope="col">${dayMon(d.date)}</th>`)}<th scope="col">Zusammen</th></tr></thead><tbody>${join(prods, (p) => { const ns = days.map((d) => perDay(p, d)); const max = Math.max(...ns, 1); return `<tr><th scope="row">${esc(p.name)}</th>${join(ns, (n) => `<td><div class="c ${n ? '' : 'nil'}" style="${n ? `background:color-mix(in oklab, ${p.color} ${Math.round(16 + (n / max) * 44)}%, var(--s1))` : ''}">${n ? (money ? nf.format(n / 100) : n) : '·'}</div></td>`)}<td><div class="c" style="background:var(--s2)">${chartUnit(sum(ns))}</div></td></tr>` })}</tbody></table></div></section>
    <section class="card mt"><header><h2>Stand je Produkt</h2><span class="sub">Alles seit dem Verkaufsstart. „Frei“ ist, was sich jetzt noch verkaufen lässt: beim Festivalticket zählen die freien Schichtplätze mit.</span></header><div style="margin-top:8px">${table([
      { h: 'Produkt', f: (p) => `<span class="tag"><i class="dot" style="--col:${p.color}"></i><b class="b">${esc(p.name)}</b></span>` },
      { h: 'Verkauft', r: 1, f: (p) => String(p.sold) }, { h: 'Gehalten', r: 1, f: (p) => String(p.held) }, { h: 'Frei', r: 1, f: (p) => (p.left === null ? 'ohne Limit' : p.free < p.left ? `<span data-tip="${esc(`${p.name}|;vom Kontingent übrig;${p.left}|;freie Schichtplätze;${p.free}`)}" tabindex="0">${p.free} <span class="dim">von ${p.left}</span></span>` : String(p.free)) },
      { h: 'Preisstufen', f: tierLine }, { h: 'Umsatz', r: 1, f: (p) => `<b>${eur(p.revenue)}</b>` },
      { h: 'Anteil', f: (p) => `<div style="min-width:90px">${meter([[(p.revenue / total) * 100, p.color]], `${Math.round((p.revenue / total) * 100)} Prozent`)}<span class="small dim num">${((p.revenue / total) * 100).toFixed(1).replace('.', ',')} %</span></div>` },
    ], prods, { foot: `<tfoot><tr><td>Summe</td><td class="rt num" data-l="Verkauft">${sum(prods, (p) => p.sold)}</td><td class="rt num" data-l="Gehalten">${sum(prods, (p) => p.held)}</td><td></td><td></td><td class="rt num" data-l="Umsatz">${eur(total)}</td><td></td></tr></tfoot>` })}</div></section>`
  },
}
ACT['vat-span'] = (v) => { const [, from, to] = SPANS.find(([t]) => t === v); UI.vat = { from, to }; redraw() }
ACT['vat-day'] = (v, el) => { if (!v) return; UI.vat[el.dataset.key] = v; if (UI.vat.from > UI.vat.to) UI.vat = { from: v, to: v }; redraw() }

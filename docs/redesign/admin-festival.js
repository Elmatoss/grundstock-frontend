// Festivals, Gewerke, shifts, Mittelgschaftler applications and the check-in.

/* ---------- Festivals ---------- */
const RIM = 23 * 864e5
const lastTransfer = (from) => new Date(+from - RIM)
// How long before the festival the first shift begins, such as the build-up
const early = () => { const e = EDITIONS.find((x) => x.year === 2027); return e && SHIFTS.length ? Math.max(0, e.from - Math.min(...SHIFTS.map((s) => +s.from))) : 0 }
// The four fields of a festival, for a new one, a change and a copy
const editionFields = (e, year) => `<div class="grid g2">${input('ed-from', 'Beginn (Einlass)', { type: 'datetime-local', req: 1, value: e ? localInput(e.from) : '', attr: 'data-in="edition-from"' })}${input('ed-to', 'Ende der Abreise', { type: 'datetime-local', req: 1, value: e ? localInput(e.to) : '' })}</div>
  <p class="dim small" style="margin-top:-8px">Uhrzeiten in Deutschland, im Jahr ${year || 'des Festivals'}. Schichten für den Auf- und Abbau dürfen davor und danach liegen.</p>
  ${input('ed-transfer', 'Überweisung möglich bis', { type: 'datetime-local', value: e?.transfer ? localInput(e.transfer) : '', hint: `Leer heißt: keine Überweisung. Spätestens 23 Tage vor dem Beginn, damit das Geld rechtzeitig da ist<span id="ed-rim">${e ? `, also ${stamp(lastTransfer(e.from))}` : ''}</span>.` })}
  ${e && [2027, 2028].includes(year) && early() ? `<p class="dim small" style="margin-top:-8px">Die ersten Schichten beginnen schon am ${longDay(new Date(e.from - early()))}. Mit <b>${stamp(lastTransfer(e.from - early()))}</b> wartet auch dafür keine Überweisung mehr, wenn sie losgehen.</p>` : ''}`
ACT['edition-from'] = (v) => { const d = new Date(v); $('#ed-rim').textContent = Number.isNaN(+d) ? '' : `, also ${stamp(lastTransfer(d))}` }
const readEdition = (v, year, old) => {
  if (!(Number.isInteger(year) && year >= 2024 && year <= 2100)) return refuse('Trag das Jahr mit vier Ziffern ein.', 'ed-year')
  if (EDITIONS.some((x) => x !== old && x.year === year)) return refuse(`Jedes Jahr gibt es nur einmal, und ${year} gibt es schon.`, 'ed-year')
  const [from, to, transfer] = ['ed-from', 'ed-to', 'ed-transfer'].map((k) => (v.get(k) ? new Date(v.get(k)) : null))
  if (!from) return refuse('Der Beginn fehlt noch.', 'ed-from')
  if (from.getFullYear() !== year) return refuse('Der Beginn muss in diesem Jahr liegen.', 'ed-from')
  if (!to) return refuse('Das Ende fehlt noch.', 'ed-to')
  if (to <= from) return refuse('Das Ende muss nach dem Beginn liegen.', 'ed-to')
  if (transfer && transfer > lastTransfer(from)) return refuse(`Das ist zu kurz vor dem Beginn: Spätestens ${stamp(lastTransfer(from))}.`, 'ed-transfer')
  return { year, from, to, transfer }
}
const addEdition = (e) => { EDITIONS.push({ published: false, ...e }); EDITIONS.sort((a, b) => b.year - a.year) }
const untilStart = (e) => Math.ceil((e.from - NOW) / 864e5)
const nextFest = () => EDITIONS.filter((e) => e.to > NOW).at(-1)
const editionFacts = (e) => [
  ['Bezahlte Bestellungen', nf.format(ORDERS.filter((o) => o.status === 'paid').length)],
  ['Umsatz', eur(revenue())],
  ['Schichtplätze', `${sum(SHIFTS, (s) => s.people.length)} von ${sum(SHIFTS, (s) => s.capacity)}`],
  ['Überweisung möglich bis', e.transfer ? stamp(e.transfer) : 'keine Überweisung'],
]
const proposed = (e) => e.crew?.filter((c) => c.answer === 'open').length || 0
const editionCard = (e) => {
  const ahead = e.to > NOW
  const big = e === nextFest()
  return `<section class="card pad"><div class="flex wrapx sp"><div class="flex wrapx" style="gap:16px"><h2 class="num" style="font-size:${big ? 44 : 30}px;font-weight:600;letter-spacing:-.04em;line-height:1">${e.year}</h2><div>${e.published ? pill('ok', 'eye', 'veröffentlicht') : pill('mute', 'eye-off', 'verborgen')} ${ahead ? pill('info', 'calendar-days', `in ${untilStart(e)} Tagen`) : pill('mute', 'archive', 'vorbei')}<div class="dim" style="margin-top:6px">${longDay(e.from)}, ${clock(e.from)} Uhr bis ${longDay(e.to)}, ${clock(e.to)} Uhr</div></div></div>
    <div class="flex wrapx">${btn('Bearbeiten', 'edition', { ic: 'pencil', arg: e.year })}${btn(e.published ? 'Verbergen' : 'Veröffentlichen', 'edition-toggle', { ic: e.published ? 'eye-off' : 'eye', arg: e.year })}</div></div>
    ${e.year === 2027 ? `<div class="grid g4 mt2">${join(editionFacts(e), ([k, v]) => `<div><div class="dim small">${k}</div><div class="b num" style="font-size:17px">${v}</div></div>`)}</div>` : ''}
    ${e.crew ? `<div class="mt2">${proposed(e) ? banner('info', 'users-round', `<p><b>${proposed(e)} Leute aus ${e.source} sind vorgeschlagen.</b> Sie leiten ${e.year} erst mit, wenn du sie einzeln bestätigst.</p>`, btn('Durchgehen', 'edition-crew', { cls: 'sm', arg: e.year })) : banner('ok', 'check', '<p>Alle Vorschläge sind durchgegangen.</p>')}</div>` : ''}</section>`
}
PAGES['admin-festivals'] = {
  title: 'Festivals', group: 'Festival', icon: 'calendar-days', always: true,
  state: 'Live today. Copying a year and the proposed leads are planned (teams.md).',
  needs: 'The sums per festival, one request that copies a year, and leads per year.',
  empty: ['calendar-days', 'Es gibt noch kein Festival', 'Tickets, Schichten und Einladungen gehören immer zu einem Festival. Leg zuerst eins an.', () => btn('Neues Festival', 'edition', { ic: 'plus', cls: 'pri' })],
  render: () => `${head('Festivals', 'Jedes Jahr hat ein eigenes Festival. Schichten und Tickets gehören immer zu einem davon.', btn('Neues Festival', 'edition', { ic: 'plus', cls: 'pri' }))}
  <div class="stack-v">${join(EDITIONS, editionCard)}</div>
  <section class="card pad mt"><div class="flex wrapx sp"><div style="flex:1 1 380px"><h2 style="font-size:16px;font-weight:600">Ein neues Jahr aus dem alten anlegen</h2><p class="dim">Schichtarten, Schichten und Aufgaben werden kopiert, alle Zeiten rücken auf den neuen Beginn. Leitungen und Orga-Leute werden vorgeschlagen und einzeln bestätigt.</p></div>${EDITIONS.some((e) => e.year === 2028) ? pill('ok', 'check', '2028 gibt es schon') : btn('2028 aus 2027 anlegen', 'edition-copy', { ic: 'copy' })}</div></section>`,
}
ACT.edition = (year) => {
  const e = EDITIONS.find((x) => x.year === +year)
  const next = EDITIONS[0].year + 1
  openDlg({
    title: e ? `Festival ${e.year} bearbeiten` : 'Neues Festival', intro: e ? '' : 'Es bleibt verborgen, bis du es veröffentlichst.', okLabel: e ? 'Speichern' : 'Festival anlegen',
    no: [e ? 'Nichts gespeichert: Jemand anderes hat das Festival gerade geändert. Sieh nach, bevor du noch einmal speicherst.' : 'Nichts angelegt: Dieses Jahr gibt es inzwischen schon.'],
    body: `<div class="form">${input('ed-year', 'Jahr', { value: e?.year ?? next, hint: 'Jedes Jahr gibt es nur einmal.', req: 1, attr: 'inputmode="numeric"' })}${editionFields(e, e?.year)}</div>`,
    ok(v) {
      const got = readEdition(v, +v.get('ed-year'), e)
      if (!got) return false
      if (e) Object.assign(e, got)
      else addEdition(got)
      toast(e ? 'Gespeichert.' : `Das Festival ${got.year} ist angelegt und noch verborgen.`)
      redraw()
    },
  })
}
// Before a festival goes public: is there a shift place for every ticket that needs one?
const enough = (e) => {
  if (e.year !== 2027) return e.to > NOW ? banner('warn', 'triangle-alert', '<p>Dafür gibt es noch keine Tickets und keine Schichten. Im Shop steht danach nur der Termin.</p>') : ''
  const s = COVER.standard
  const m = COVER.mittelgschaftler
  return `<div class="card rows"><div>${chip(missing() > 0 ? 'triangle-alert' : 'check', missing() > 0 ? 'bad' : 'ok')}<div class="grow"><b>${missing() > 0 ? `${missing()} normale Schichtplätze fehlen` : 'Genug normale Schichtplätze'}</b><span>${s.tickets} Festivaltickets übrig, ${s.free} Plätze frei</span></div></div><div>${chip('hand-heart', 'info')}<div class="grow"><b>${m.free} lange Schichten sind frei</b><span>So viele Mittelgschaftler:innen kannst du noch einladen.</span></div></div></div>${missing() > 0 ? '<p class="dim small">Veröffentlichen geht trotzdem. Es sind dann nur früher alle Tickets weg.</p>' : ''}`
}
ACT['edition-toggle'] = (year) => {
  const e = EDITIONS.find((x) => x.year === +year)
  openDlg({
    title: `Festival ${year} ${e.published ? 'verbergen' : 'veröffentlichen'}?`, okLabel: e.published ? 'Verbergen' : 'Veröffentlichen', bad: e.published,
    intro: e.published ? 'Seine Tickets und Schichten verschwinden aus dem Shop. Bestellungen, die es schon gibt, bleiben.' : 'Ist es das nächste Festival, stehen seine Tickets und Schichten danach im Shop.',
    body: e.published ? '' : `<div class="form">${enough(e)}</div>`,
    ok() { e.published = !e.published; toast(`Das Festival ${year} ist jetzt ${e.published ? 'veröffentlicht' : 'verborgen'}.`); redraw() },
  })
}
const todosOf = () => sum(Object.values(PLANS), (p) => p.list.length)
ACT['edition-copy'] = () => openDlg({
  title: 'Festival 2028 aus 2027 anlegen', intro: 'Es bleibt verborgen, bis du es veröffentlichst.', okLabel: 'Festival 2028 anlegen', wide: true,
  no: ['Nichts angelegt: 2028 gibt es inzwischen schon.'],
  body: `<div class="form">${editionFields({ from: new Date(2028, 7, 10, 14), to: new Date(2028, 7, 13, 12), transfer: new Date(2028, 6, 17, 10) }, 2028)}
  <div><span class="l b">Was mitkommt</span>${check('cp-shifts', `Schichtarten und Schichten <span class="dim">(${TYPES.length} Arten, ${SHIFTS.length} Schichten, um denselben Abstand verschoben)</span>`, true)}${check('cp-lists', `Aufgaben der Gewerke <span class="dim">(${todosOf()}, wieder offen und mit neuem Datum)</span>`, true)}${check('cp-products', `Produkte und Preisstufen <span class="dim">(${PRODUCTS.length}, Verkaufszeiten trägst du neu ein)</span>`, true)}${check('cp-crew', `Leitungen und Orga-Leute vorschlagen <span class="dim">(${crewOf().length}, du bestätigst sie einzeln)</span>`, true)}</div>
  <p class="dim small">Bestellungen, Einladungen, Bewerbungen und Auslagen bleiben bei 2027.</p></div>`,
  ok(v) {
    const got = readEdition(v, 2028)
    if (!got) return false
    addEdition({ ...got, source: 2027, crew: v.get('cp-crew') ? crewOf() : undefined })
    toast('Das Festival 2028 ist angelegt und noch verborgen.')
    redraw()
  },
})
const crewOf = () => TEAMS.filter((t) => !t.archived).flatMap((t) => [...t.leads.map((name) => ({ team: t.id, name, lead: true, answer: 'open' })), ...(PLANS[t.id]?.crew || []).map((name) => ({ team: t.id, name, answer: 'open' }))])
const crewRows = (e) => join(e.crew, (c, i) => `<div>${avatar(c.name)}<div class="grow"><b>${esc(c.name)}</b><span>${esc(team(c.team).name)}, ${c.lead ? 'Leitung' : 'Orga'}</span></div>${c.answer === 'open' ? `${btn('Bestätigen', 'crew-answer', { cls: 'sm', arg: `${e.year}:${i}:yes` })}<button type="button" class="icon-btn" data-act="crew-answer" data-arg="${e.year}:${i}:no" aria-label="${esc(c.name)} nicht übernehmen">${icon('x')}</button>` : c.answer === 'yes' ? pill('ok', 'check', 'dabei') : pill('mute', 'x', 'nicht dabei')}</div>`)
ACT['edition-crew'] = (year) => {
  const e = EDITIONS.find((x) => x.year === +year)
  openDlg({ title: `Wer leitet ${year} wieder mit?`, intro: `Vorgeschlagen sind alle aus ${e.source}. Rechte für ${year} gibt es erst mit deiner Bestätigung.`, sheet: true, body: `<div class="card rows" id="crew">${crewRows(e)}</div>`, foot: btn('Fertig', 'close', { cls: 'pri' }) })
}
ACT['crew-answer'] = (arg) => { const [year, i, a] = arg.split(':'); const e = EDITIONS.find((x) => x.year === +year); e.crew[i].answer = a; $('#crew').innerHTML = crewRows(e); ($('#crew button') || $('.dlg-f button', DLG))?.focus(); redraw() }

/* ---------- Gewerke ---------- */
const slug = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
for (const t of TEAMS) t.slug = slug(t.name)
const COLORS = [['#338ced', 'Blau'], ['#e76624', 'Orange'], ['#00a888', 'Türkis'], ['#d28e05', 'Ocker'], ['#e24d8b', 'Pink'], ['#0aac23', 'Grün'], ['#9887ef', 'Violett'], ['#eb6263', 'Rot'], ['#8a8794', 'Grau']]
// Places of a Gewerk or a shift type
const placesOf = (mine) => [sum(mine, (s) => s.people.length), sum(mine, (s) => s.capacity)]
const faces = (names) => `<span class="flex" style="gap:0">${join(names, (l, i) => `<span style="margin-left:${i ? -8 : 0}px;border-radius:50%;box-shadow:0 0 0 2px var(--s1)">${avatar(l)}</span>`)}</span>`
const teamCard = (t) => {
  const mine = SHIFTS.filter((s) => s.team === t.id)
  const [a, b] = placesOf(mine)
  const n = TYPES.filter((x) => x.team === t.id).length
  return `<section class="card pad" style="display:flex;flex-direction:column;gap:12px"><div class="flex"><span class="chip" style="--tone:${t.color}">${icon(t.icon)}</span><div style="flex:1"><h2 style="font-size:16px;font-weight:600;line-height:1.3">${esc(t.name)}</h2><span class="dim small">${n} ${n === 1 ? 'Schichtart' : 'Schichtarten'}, ${mine.length} Schichten</span></div>${boss() ? `<button type="button" class="icon-btn" data-act="team" data-arg="${t.id}" aria-label="${esc(t.name)} bearbeiten">${icon('pencil')}</button>` : ''}</div>
  <p class="dim">${esc(t.text)}</p>
  <div style="margin-top:auto"><div class="flex sp small" style="margin-bottom:6px"><span class="dim">Vergeben</span><span class="num">${b ? `<b class="b">${a}</b> von ${b}` : 'noch keine Schichten'}</span></div>${b ? meter([[(a / b) * 100, t.color]], `${a} von ${b} Plätzen vergeben`) : ''}</div>
  <div class="flex wrapx" style="gap:8px;min-height:34px">${t.leads.length ? `${faces(t.leads)}<span class="small">${t.leads.map(esc).join(', ')}</span>` : pill('warn', 'circle-alert', 'noch ohne Leitung')}</div>
  <div class="flex wrapx">${boss() ? btn('Leitung', 'leads', { ic: 'user-plus', cls: 'sm', arg: t.id }) : ''}<a class="btn sm" href="#admin-gewerk-${t.id}">Planung${icon('arrow-right')}</a></div></section>`
}
PAGES['admin-gewerke'] = {
  title: 'Gewerke', group: 'Festival', icon: 'users-round', always: true, roles: ['shift_lead', 'crew'],
  state: 'Live today as a plain list. Leads per year come with Phase 8, the planning page is planned after it (teams.md).',
  needs: 'A colour per Gewerk (new field), the places per Gewerk, and its leads for the year.',
  empty: ['users-round', 'Es gibt noch kein Gewerk', 'Gewerke sind die Arbeitsbereiche des Festivals, zum Beispiel Bar oder Küche. Jede Schichtart gehört zu einem.', () => btn('Neues Gewerk', 'team', { ic: 'plus', cls: 'pri' })],
  render() {
    const mine = TEAMS.filter((t) => !t.archived && myTeams().includes(t.id))
    if (!boss()) return `${head(mine.length === 1 ? 'Dein Gewerk' : 'Deine Gewerke', 'Wo du 2027 dabei bist.')}${mine.length ? `<div class="grid g3">${join(mine, teamCard)}</div>` : `<section class="card">${none('users-round', 'Du bist 2027 in keinem Gewerk', 'Wer ein Gewerk leitet, kann dich mit deiner E-Mail-Adresse dazunehmen.')}</section>`}`
    const old = TEAMS.filter((t) => t.archived)
    return `${head('Gewerke', 'Die Arbeitsbereiche des Festivals, für alle Jahre dieselben. Die Leitungen gelten nur für 2027.', btn('Neues Gewerk', 'team', { ic: 'plus', cls: 'pri' }))}
    <div class="grid g3">${join(mine, teamCard)}</div>
    ${old.length ? `<section class="card mt"><header><h2>Archiviert</h2><span class="sub">Für neue Schichtarten stehen sie nicht mehr zur Auswahl. Was es schon gibt, bleibt.</span></header><div class="rows" style="margin-top:8px">${join(old, (t) => `<div>${chip(t.icon, 'mute')}<div class="grow"><b>${esc(t.name)}</b><span>${esc(t.text)}</span></div>${btn('Zurückholen', 'team-restore', { cls: 'sm', ic: 'undo-2', arg: t.id })}</div>`)}</div></section>` : ''}`
  },
}
// Name and description in both languages, checked the same way for Gewerke and shift types
const bothNames = (v, k) => {
  const get = (x) => v.get(`${k}-${x}`).trim()
  if (!get('de')) return refuse('Der Name auf Deutsch fehlt noch.', `${k}-de`)
  if (!get('en')) return refuse('Der Name auf Englisch fehlt noch.', `${k}-en`)
  if (!get('tde') !== !get('ten')) return refuse('Die Beschreibung braucht es in beiden Sprachen oder in keiner.', get('tde') ? `${k}-ten` : `${k}-tde`)
  return { name: get('de'), en: get('en'), text: get('tde'), textEn: get('ten') }
}
const english = (x) => x?.textEn ?? (x?.text ? `${x.en}. Sample text.` : '')
const bothTexts = (k, x) => `<div class="grid g2">${area(`${k}-tde`, 'Beschreibung auf Deutsch', { value: x?.text, hint: 'In beiden Sprachen oder in keiner' })}${area(`${k}-ten`, 'Beschreibung auf Englisch', { value: english(x) })}</div>`
ACT.team = (id) => {
  const t = id && team(id)
  openDlg({
    title: t ? 'Gewerk bearbeiten' : 'Neues Gewerk', okLabel: t ? 'Speichern' : 'Gewerk anlegen',
    no: ['Nichts gespeichert: Diese Kurzadresse hat inzwischen ein anderes Gewerk.'],
    body: `<div class="form"><div class="grid g2">${input('tm-de', 'Name auf Deutsch', { value: t?.name, req: 1, attr: t ? '' : 'data-in="team-name"' })}${input('tm-en', 'Name auf Englisch', { value: t?.en, req: 1 })}</div><div class="grid g2">${input('tm-slug', 'Kurzadresse', { value: t?.slug, req: 1, hint: 'Kleinbuchstaben und Ziffern, Wörter mit Bindestrich verbunden' })}${select('tm-color', 'Farbe', COLORS, { value: t?.color || '#8a8794', hint: 'Für Tagesplan und Listen' })}</div>${bothTexts('tm', t)}
    ${t ? check('tm-arch', '<b class="b">Archiviert</b><br><span class="dim">Für neue Schichtarten steht es nicht mehr zur Auswahl. Was es schon gibt, bleibt.</span>', t.archived) : ''}</div>`,
    ok(v) {
      const got = bothNames(v, 'tm')
      if (!got) return false
      const short = v.get('tm-slug').trim()
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(short)) return refuse('Die Kurzadresse geht nur mit Kleinbuchstaben und Ziffern, Wörter mit Bindestrich verbunden.', 'tm-slug')
      if (TEAMS.some((x) => x !== t && x.slug === short)) return refuse('Diese Kurzadresse hat schon ein anderes Gewerk.', 'tm-slug')
      const all = { ...got, slug: short, color: v.get('tm-color') }
      if (t) Object.assign(t, all, { archived: v.get('tm-arch') })
      else TEAMS.push({ id: `g${TEAMS.length}`, icon: 'users-round', leads: [], ...all })
      toast(t ? 'Gespeichert.' : 'Das Gewerk ist angelegt.')
      redraw()
    },
  })
}
ACT['team-name'] = (v) => { $('#tm-slug').value = slug(v) }
ACT['team-restore'] = (id) => { team(id).archived = false; toast(`${team(id).name} ist wieder aktiv.`); redraw() }
const leadRows = (t) => (t.leads.length ? join(t.leads, (l) => `<div>${avatar(l)}<div class="grow"><b>${esc(l)}</b><span style="overflow-wrap:anywhere">${esc(l.includes('@') ? 'eingeladen, noch kein Konto' : mailOf(l))}</span></div>${btn('Entfernen', 'lead-del', { cls: 'sm', arg: `${t.id}:${l}` })}</div>`) : '<div class="dim">Noch niemand. Ohne Leitung trägt niemand die Anwesenheit ein.</div>')
ACT.leads = (id) => {
  const t = team(id)
  openDlg({
    title: `Leitung ${esc(t.name)} 2027`, intro: 'Leitungen planen ihre Schichten, sehen die Namen darin und tragen die Anwesenheit ein. Adressen und Bestellungen sehen sie nicht.', okLabel: 'Dazunehmen', cancel: 'Fertig',
    no: ['Nichts geändert: Das Konto dieser Person ist gelöscht.'],
    body: `<div class="form"><div class="card rows" id="leads">${leadRows(t)}</div>${input('ld-mail', 'E-Mail der neuen Leitung', { type: 'email', hint: 'Die Person bekommt eine Mail, dass sie das Gewerk leitet. Gibt es noch kein Konto, steht darin ein Link dafür. Besucher:innen bekommen die Rolle Schichtleitung.' })}</div>`,
    ok(v) {
      const email = v.get('ld-mail').trim().toLowerCase()
      if (!okMail(email)) return refuse('Das ist keine vollständige Adresse.', 'ld-mail')
      const u = USERS.find((x) => x.email === email)
      const name = u?.name || email
      if (t.leads.includes(name)) return refuse(`${esc(name)} leitet ${esc(t.name)} schon.`, 'ld-mail')
      t.leads.push(name)
      if (u?.role === 'visitor') u.role = 'shift_lead'
      toast(`${name} leitet jetzt ${t.name}. Die Mail dazu ist unterwegs.`)
      redraw()
    },
  })
}
// Open tasks of someone who left are free again
const letGo = (id, name) => { const own = (PLANS[id]?.list || []).filter((x) => x[3] === name && !x[4]); for (const x of own) x[3] = ''; return own.length ? ` Wieder frei: ${own.length === 1 ? 'eine Aufgabe' : `${own.length} Aufgaben`}.` : '' }
ACT['lead-del'] = (arg) => { const [id, name] = arg.split(/:(.*)/); const t = team(id); t.leads = t.leads.filter((l) => l !== name); toast(`${name} leitet ${t.name} nicht mehr.${letGo(id, name)}`); $('#leads').innerHTML = leadRows(t); $('#ld-mail').focus(); redraw() }

/* ---------- Planning of one Gewerk ---------- */
const SPENT = ['submitted', 'needs_info', 'approved', 'in_payout', 'paid']
const planRow = (t) => ([text, day, month, who, done], i) => { const late = !done && new Date(2027, month - 1, day, 23, 59) < NOW; const what = `<span class="grow"><b style="${done ? 'text-decoration:line-through;color:var(--dim)' : ''}">${esc(text)}</b><span>bis ${dayMon(new Date(2027, month - 1, day))}, ${who ? esc(who) : 'noch niemand'}</span></span>${late ? pill('bad', 'clock', 'überfällig') : ''}`; return runs(t.id) ? `<div><label class="check" for="td-${t.id}-${i}"><input type="checkbox" id="td-${t.id}-${i}" data-on="plan-done" data-team="${t.id}" data-i="${i}"${done ? ' checked' : ''}>${what}</label><button type="button" class="icon-btn" data-act="plan-edit" data-arg="${t.id}:${i}" aria-label="${esc(text)} bearbeiten">${icon('pencil')}</button></div>` : `<div>${chip(done ? 'check' : 'clock', done ? 'ok' : 'mute')}${what}</div>` }
PAGES['admin-gewerk'] = {
  title: 'Planung', parent: 'admin-gewerke', roles: ['shift_lead', 'crew'],
  state: 'Later (teams.md, after Phase 8). The budget compares with the expense claims of Phase 10.',
  needs: 'Orga members, tasks, notes and a budget per Gewerk and year, the sum of its claims, and mails to all helpers without showing their addresses. Whether a Gewerk also has deputies, and whether it has a budget at all, is still open.',
  render(id) {
    const t = TEAMS.find((x) => x.id === id && myTeams().includes(x.id))
    if (!t) return `${head('Planung', '', '', back('admin-gewerke', 'Gewerke'))}<section class="card">${none('users-round', 'Dieses Gewerk gibt es hier nicht', 'Entweder ist die Adresse falsch, oder du gehörst nicht dazu.')}</section>`
    const p = (PLANS[id] ||= { budget: 0, crew: [], notes: '', list: [] })
    const mine = SHIFTS.filter((s) => s.team === id)
    const [a, b] = placesOf(mine)
    const spent = sum(CLAIMS.filter((c) => c.team === id && SPENT.includes(c.status)), (c) => c.gross)
    const r = p.budget ? spent / p.budget : 0
    const open = p.list.filter((x) => !x[4]).length
    const lead = runs(id)
    return `${head(esc(t.name), esc(t.text), `${lead ? btn('Mail an alle Helfer:innen', 'mail-team', { ic: 'mail', arg: `team:${id}`, off: !a }) : ''}<a class="btn" href="#admin-schichten" data-act="team-shifts" data-arg="${id}">${icon('calendar-clock')}Schichten</a>`, back('admin-gewerke', 'Gewerke'))}
    ${lead ? '' : `${banner('info', 'eye', '<p>Du bist in der Orga von diesem Gewerk und siehst alles mit. Ändern kann es die Leitung.</p>')}<div class="mt2"></div>`}
    <div class="grid ${lead ? 'g3' : 'g2'} kpis"><div class="card kpi"><div class="t"><span class="chip" style="--tone:${t.color}">${icon('calendar-clock')}</span>Schichtplätze</div><div class="v">${a} <small>von ${b}</small></div><div class="s">${b - a} sind noch frei</div></div>
    <div class="card kpi"><div class="t">${chip('list', open ? 'warn' : 'ok')}Aufgaben</div><div class="v">${open} <small>offen</small></div><div class="s">${p.list.length - open} von ${p.list.length} erledigt</div></div>
    ${lead ? `<div class="card kpi"><div class="t">${chip('receipt-euro', r > 0.9 ? 'bad' : 'info')}Budget</div><div class="v">${eur(spent)} <small>von ${eur(p.budget)}</small></div><div style="margin:4px 0 2px">${meter([[Math.min(100, r * 100), r > 0.9 ? 'var(--bad)' : t.color]], `${eur(spent)} von ${eur(p.budget)}`)}</div><div class="s">Eingereichte und bezahlte Auslagen${boss() ? ` · <button type="button" class="link" data-act="budget" data-arg="${id}">Budget ändern</button>` : ''}</div></div>` : ''}</div>
    <div class="grid g21 mt"><section class="card"><header><h2>Aufgaben</h2>${lead ? `<div class="r">${btn('Aufgabe dazu', 'plan-add', { ic: 'plus', cls: 'sm', arg: id })}</div><span class="sub">Was in den nächsten 14 Tagen ansteht oder überfällig ist, bekommen die Leitungen jede Woche als Mail.</span>` : ''}</header>${p.list.length ? `<div class="rows todo" style="margin-top:8px">${join(p.list, planRow(t))}</div>` : none('list', 'Noch keine Aufgaben', 'Was muss vor dem Festival erledigt sein, und wer macht es?')}</section>
    <div class="stack-v"><section class="card"><header><h2>Wer dazugehört</h2>${lead ? `<div class="r">${btn('Dazunehmen', 'crew-add', { ic: 'user-plus', cls: 'sm', arg: id })}</div>` : ''}</header><div class="rows" style="margin-top:8px">${join([...t.leads.map((n) => [n, 'Leitung']), ...p.crew.map((n) => [n, 'Orga'])], ([n, what]) => `<div>${avatar(n)}<div class="grow"><b style="overflow-wrap:anywhere">${esc(n)}</b><span>${what}${n.includes('@') ? ', noch kein Konto' : ''}</span></div>${lead && what === 'Orga' ? btn('Entfernen', 'crew-del', { cls: 'sm', arg: `${id}:${n}` }) : ''}</div>`) || '<div class="dim">Noch niemand.</div>'}</div></section>
    <section class="card pad">${lead ? `<div class="form">${area('pl-notes', 'Notizen fürs nächste Jahr', { value: p.notes, rows: 5, hint: 'Was lief gut, was fehlte? Steht beim Kopieren ins neue Jahr gleich dabei.' })}<div>${btn('Notizen speichern', 'plan-notes', { arg: id })}</div></div>` : `<h2 style="font-size:15px;font-weight:600">Notizen fürs nächste Jahr</h2><p class="dim" style="white-space:pre-line">${esc(p.notes) || 'Noch keine.'}</p>`}</section></div></div>`
  },
}
ACT['team-shifts'] = (id) => { UI.board = { ...UI.board, view: 'plan', team: boss() ? id : 'all' } }
ACT['plan-done'] = (on, el) => { PLANS[el.dataset.team].list[el.dataset.i][4] = on; redraw() }
ACT['plan-notes'] = (id) => { PLANS[id].notes = $('#pl-notes').value; toast('Die Notizen sind gespeichert.') }
const taskDlg = (id, i) => {
  const t = team(id)
  const { list: all, crew } = PLANS[id]
  const old = all[i]
  openDlg({
    title: old ? 'Aufgabe bearbeiten' : 'Neue Aufgabe', okLabel: old ? 'Speichern' : 'Aufgabe anlegen',
    body: `<div class="form">${input('pa-text', 'Was ist zu tun?', { req: 1, value: old?.[0] })}<div class="grid g2">${input('pa-day', 'Bis wann', { type: 'date', req: 1, value: old ? iso(new Date(2027, old[2] - 1, old[1])) : '', hint: 'Rückt beim Kopieren ins neue Jahr mit.' })}${select('pa-who', 'Wer', [['', 'noch niemand'], ...[...t.leads, ...crew].map((n) => [n, n])], { value: old?.[3] })}</div></div>`,
    foot: old ? `${btn('Löschen', 'plan-del', { cls: 'bad', ic: 'trash-2', arg: `${id}:${i}` })}<span style="flex:1"></span>` : '',
    ok(v) {
      if (!v.get('pa-text').trim()) return refuse('Was ist zu tun?', 'pa-text')
      if (!v.get('pa-day')) return refuse('Bis wann soll es erledigt sein?', 'pa-day')
      const d = new Date(`${v.get('pa-day')}T00:00`)
      if (d.getFullYear() !== 2027) return refuse('Der Tag muss 2027 liegen.', 'pa-day')
      const task = [v.get('pa-text').trim(), d.getDate(), d.getMonth() + 1, v.get('pa-who'), old?.[4] || false]
      if (old) all[i] = task
      else all.push(task)
      redraw()
    },
  })
}
ACT['plan-add'] = (id) => taskDlg(id)
ACT['plan-edit'] = (arg) => taskDlg(...arg.split(':'))
ACT['plan-del'] = (arg) => { const [id, i] = arg.split(':'); PLANS[id].list.splice(i, 1); closeDlg(); toast('Die Aufgabe ist gelöscht.'); redraw() }
ACT['crew-del'] = (arg) => { const [id, name] = arg.split(/:(.*)/); PLANS[id].crew = PLANS[id].crew.filter((n) => n !== name); toast(`${name} gehört nicht mehr zu ${team(id).name}.${letGo(id, name)}`); redraw() }
ACT['crew-add'] = (id) => openDlg({
  title: `Wer gehört noch zu ${esc(team(id).name)}?`, intro: 'Orga-Leute sehen diese Seite und wer in den Schichten ist. Ändern können sie nichts, und das Budget sehen sie nicht.', okLabel: 'Dazunehmen',
  body: `<div class="form">${input('cr-mail', 'E-Mail', { type: 'email', req: 1, hint: 'Die Person bekommt eine Mail, dass sie dazugehört. Gibt es noch kein Konto, steht darin ein Link dafür.' })}</div>`,
  ok(v) {
    const email = v.get('cr-mail').trim().toLowerCase()
    if (!okMail(email)) return refuse('Das ist keine vollständige Adresse.', 'cr-mail')
    const name = USERS.find((u) => u.email === email)?.name || email
    if ([...team(id).leads, ...PLANS[id].crew].includes(name)) return refuse(`${esc(name)} gehört schon dazu.`, 'cr-mail')
    PLANS[id].crew.push(name)
    toast(`${name} gehört jetzt zu ${team(id).name}. Die Mail dazu ist unterwegs.`)
    redraw()
  },
})
ACT.budget = (id) => openDlg({
  title: `Budget ${esc(team(id).name)} 2027`, body: `<div class="form">${input('bg-sum', 'Budget in Euro', { value: PLANS[id].budget / 100, req: 1, attr: 'inputmode="decimal"' })}</div>`,
  ok(v) { const c = cents(v.get('bg-sum')); if (Number.isNaN(c)) return refuse('Trag den Betrag so ein: 4200 oder 4200,50.', 'bg-sum'); PLANS[id].budget = c; redraw() },
})

/* ---------- Shifts ---------- */
const TYPE_EN = { Barschicht: 'Bar shift', Küche: 'Kitchen', Abspülen: 'Washing up', Aufbau: 'Build-up', Abbau: 'Teardown', Stagehand: 'Stagehand', 'Awareness-Team': 'Awareness team', Einlass: 'Gate', 'Parken einweisen': 'Parking', Müllrunde: 'Litter round', 'Großer Cleanup': 'Big cleanup', Barleitung: 'Bar lead', Küchenleitung: 'Kitchen lead', Aufbauleitung: 'Build-up lead', Bühnenleitung: 'Stage lead', 'Leitung Einlass': 'Gate lead' }
for (const t of TYPES) t.en = TYPE_EN[t.name]
UI.board = { view: 'plan', day: '2027-08-13', team: 'all' }
// Leads plan the shifts of their own Gewerke until an admin locks it
const SETUP = { locked: false }
const plans = (id) => boss() || (leading(team(id)) && !SETUP.locked)
const canPlan = () => boss() || (TEAMS.some(leading) && !SETUP.locked)
// Leads only ever see their own Gewerke, whatever filter was chosen before
const seen = (s) => myTeams().includes(s.team) && (!boss() || UI.board.team === 'all' || s.team === UI.board.team)
const spare = (s) => s.capacity - s.people.length
const overnight = (s) => (date(s.from) === date(s.to) ? '' : ', bis zum nächsten Tag')
const board = () => {
  const { day } = UI.board
  const from = +day0(day)
  const mine = SHIFTS.filter((s) => festDay(s) === day && seen(s))
  if (!mine.length) return none('calendar-clock', 'Keine Schichten an diesem Tag', canPlan() ? 'Such einen anderen Tag aus oder leg welche an.' : 'Such einen anderen Tag aus.')
  const lo = Math.min(...mine.map((s) => +s.from)) - 36e5
  const hi = Math.max(...mine.map((s) => +s.to)) + 36e5
  const start = Math.floor((lo - from) / 72e5) * 2
  const end = Math.ceil((hi - from) / 72e5) * 2
  const x = (t) => (((t - from) / 36e5 - start) * 100) / (end - start)
  const ticks = (end - start) / 2
  return `<div class="board" tabindex="0" role="region" aria-label="Tagesplan, seitlich verschiebbar"><div class="board-in" style="--ticks:${ticks}"><div class="hours">${join(Array.from({ length: ticks + 1 }), (_, i) => `<span style="left:${(i * 100) / ticks}%">${String((start + i * 2) % 24).padStart(2, '0')}</span>`)}</div>
  ${join(TEAMS.filter((t) => mine.some((s) => s.team === t.id)), (t) => {
    const lanes = []
    const own = mine.filter((s) => s.team === t.id).sort((p, q) => p.from - q.from || p.type.localeCompare(q.type))
    for (const s of own) { const i = lanes.findIndex((l) => l <= +s.from); s.lane = i < 0 ? lanes.length : i; lanes[s.lane] = +s.to }
    const [n, c] = placesOf(own)
    return `<div class="lane"><div>${teamTag(t.id)}<div class="dim small num" style="margin-top:2px">${n} von ${c} vergeben</div></div><div class="track" style="height:${lanes.length * 55 + 10}px">${join(own, (s) => `<button type="button" class="blk ${spare(s) <= 0 ? 'full' : ''}" style="--col:${t.color};left:${x(+s.from)}%;width:calc(${x(+s.to) - x(+s.from)}% - 3px);top:${s.lane * 55 + 5}px" data-act="shift" data-arg="${s.id}" aria-label="${esc(`${s.name}, ${span(s)}: ${s.people.length} von ${s.capacity} vergeben`)}" data-tip="${esc(`${s.name}, ${span(s)}|;vergeben;${s.people.length}|;frei;${spare(s)}|;Für wen;${s.need === 'standard' ? 'normales Ticket' : 'Mittelgschaftler:innen'}`)}"><b>${esc(s.name)}</b><span class="num">${s.people.length}/${s.capacity}${s.need === 'mittelgschaftler' ? ' · lang' : ''}</span><i class="fill" style="width:${(s.people.length / s.capacity) * 100}%"></i></button>`)}</div></div>`
  })}</div></div>`
}
const placeCell = (s) => { const [a, b] = [s.people.length, s.capacity]; return `<div style="min-width:120px"><div class="num" style="margin-bottom:5px"><b class="b">${a}</b><span class="dim"> von ${b}</span>${a >= b ? ` ${pill('ok', 'check', 'voll')}` : a / b < 0.35 ? ` ${pill('warn', 'triangle-alert', 'fast leer')}` : ''}</div>${meter([[(a / b) * 100, team(s.team).color]], `${a} von ${b}`)}</div>` }
const shiftCols = [
  { h: 'Schicht', sort: (s) => s.name, f: (s) => `<button type="button" class="link" data-act="shift" data-arg="${s.id}"><b class="b">${esc(s.name)}</b></button>` },
  { h: 'Gewerk', sort: (s) => team(s.team).name, f: (s) => teamTag(s.team) },
  { h: 'Wann', sort: (s) => +s.from, f: (s) => two(wday(s.from), `${span(s)}${overnight(s)}`) },
  { h: 'Für wen', sort: (s) => s.need, f: (s) => (s.need === 'mittelgschaftler' ? pill('vio', 'hand-heart', NEED.mittelgschaftler) : `<span class="dim">${NEED.standard}</span>`) },
  { h: 'Vergeben', sort: (s) => s.people.length / s.capacity, f: placeCell },
]
const lockCard = () => `<section class="card pad mt flex wrapx sp"><div class="flex" style="flex:1 1 340px;align-items:flex-start">${chip(SETUP.locked ? 'lock' : 'pencil', SETUP.locked ? 'mute' : 'info')}<div><b class="b">${SETUP.locked ? 'Die Planung ist gesperrt' : 'Leitungen planen ihre Schichten selbst'}</b><p class="dim">${SETUP.locked ? 'Schichtarten und Schichten können nur noch Admins ändern.' : 'Sie legen Schichtarten und Schichten für ihr Gewerk an und ändern sie. Sperr das am besten, bevor die Leute im Shop auswählen.'}</p></div></div>${btn(SETUP.locked ? 'Planung freigeben' : 'Planung sperren', 'plan-lock', { ic: SETUP.locked ? 'pencil' : 'lock' })}</section>`
ACT['plan-lock'] = () => { SETUP.locked = !SETUP.locked; toast(SETUP.locked ? 'Gesperrt. Leitungen sehen ihre Schichten jetzt nur noch.' : 'Freigegeben. Leitungen können ihre Schichten wieder ändern.'); redraw() }
const shiftTypes = () => {
  const mine = TEAMS.filter((t) => plans(t.id) && (!boss() || UI.board.team === 'all' ? !t.archived || TYPES.some((x) => x.team === t.id) : t.id === UI.board.team))
  return (boss() ? lockCard() : '') + join(mine, (t) => `<section class="card mt"><header><span class="chip" style="--tone:${t.color}">${icon(t.icon)}</span><h2>${esc(t.name)}</h2><div class="r">${t.archived ? '' : btn('Neue Schichtart', 'type', { cls: 'sm', ic: 'plus', arg: `new:${t.id}` })}</div></header>
  ${join(TYPES.filter((x) => x.team === t.id), (type) => {
    const all = SHIFTS.filter((s) => s.type === type.id).sort((a, b) => a.from - b.from)
    return `<div class="pad" style="border-top:1px solid var(--line);margin-top:14px"><div class="flex wrapx"><h3 class="b" style="font-size:15px">${esc(type.name)}</h3>${type.need === 'mittelgschaftler' ? pill('vio', 'hand-heart', NEED.mittelgschaftler) : pill('mute', 'ticket', NEED.standard)}${all.length ? `<span class="dim num">${placesOf(all).join(' von ')} vergeben</span>` : ''}<span class="flex" style="margin-left:auto;gap:2px"><a class="btn sm" href="#admin-schichten-neu-${type.id}">${icon('plus')}Schichten</a><button type="button" class="icon-btn" data-act="type" data-arg="${type.id}" aria-label="${esc(type.name)} bearbeiten">${icon('pencil')}</button><button type="button" class="icon-btn" data-act="type-delete" data-arg="${type.id}" aria-label="${esc(type.name)} löschen">${icon('trash-2')}</button></span></div>${type.text ? `<p class="dim">${esc(type.text)}</p>` : ''}
    <div class="flex wrapx" style="gap:6px;margin-top:10px">${join(all, (s) => `<button type="button" class="btn sm num" data-act="shift" data-arg="${s.id}">${wday(s.from)} ${span(s)}<span class="${spare(s) <= 0 ? 't-ok tone' : 'dim'}">${s.people.length}/${s.capacity}</span></button>`) || '<span class="dim">Noch keine Schichten.</span>'}</div></div>`
  }) || '<div class="pad dim" style="border-top:1px solid var(--line);margin-top:14px">Für dieses Gewerk gibt es noch keine Schichtart.</div>'}</section>`)
}
const SWAP = { open: ['warn', 'arrow-left-right', 'sucht Tausch'], done: ['ok', 'check', 'getauscht'] }
const swapView = () => `<section class="card mt"><header><h2>Tauschbörse</h2><span class="sub">Wer nicht kann, bietet seine Schicht zum Tausch an. Getauscht wird Platz gegen Platz, darum bleibt jede Schicht so voll wie vorher. Hier siehst du nur zu.</span></header><div style="margin-top:8px">${SWAPS.length ? table([
  { h: 'Wer', f: (w) => `<div class="flex">${avatar(w.name)}${two(`<b class="b">${esc(w.name)}</b>`, `<a class="link num" href="#admin-bestellung-${w.ref}">${w.ref}</a>`)}</div>` },
  { h: 'Bietet an', f: (w) => shiftCell(w.shift) },
  { h: 'Seit', f: (w) => `<span class="num">${short(w.since)}</span>` },
  { h: 'Stand', f: (w) => `${state(SWAP, w.state)}${w.to ? under(`mit ${esc(w.to)}`) : ''}` },
  { h: '', r: 1, f: (w) => { const c = orderOf(w.ref)?.items.find((x) => x.shift === w.shift)?.code; return w.state === 'open' && c ? btn('Andere Schicht geben', 'move-shift', { cls: 'sm', arg: `${w.ref}:${c}` }) : '' } },
], SWAPS) : none('arrow-left-right', 'Gerade will niemand tauschen', 'Sobald jemand eine Schicht anbietet, steht sie hier.')}</div></section>`
// Who was there. During the festival this fills up from the rosters and the scanner.
const presence = () => {
  const all = SHIFTS.filter(seen).flatMap((s) => s.people.filter((p) => ['booked', 'completed', 'missed'].includes(p.state)).map((p) => ({ ...p, s })))
  const count = (list, k) => list.filter((p) => p.state === k).length
  const gone = all.filter((p) => p.state === 'missed')
  const rows = TEAMS.filter((t) => all.some((p) => p.s.team === t.id))
  return `<div class="grid g21 mt"><section class="card"><header><h2>Nicht gekommen</h2><div class="r">${btn('CSV', 'toast', { ic: 'download', cls: 'sm', arg: 'nicht-gekommen-2027.csv würde jetzt heruntergeladen.', off: !gone.length })}</div></header>${gone.length ? `<div style="margin-top:8px">${table([
    { h: 'Wer', f: (p) => `<div class="flex">${avatar(p.name)}${two(`<b class="b">${esc(p.name)}</b>`, p.ref ? `<a class="link num" href="#admin-bestellung-${p.ref}">${p.ref}</a>` : '')}</div>` },
    { h: 'Schicht', f: (p) => shiftCell(p.s.id) },
    { h: '', r: 1, f: (p) => btn('Liste öffnen', 'shift', { cls: 'sm', arg: p.s.id }) },
  ], gone)}</div>` : none('check', 'Bisher fehlt niemand', 'Wer am Festival als „war nicht da“ eingetragen wird, steht hier. Probier es in einer Schicht aus.')}</section>
  <section class="card"><header><h2>Eingetragen</h2></header><div class="rows" style="margin-top:8px">${join(rows, (t) => { const own = all.filter((p) => p.s.team === t.id); const [y, n] = [count(own, 'completed'), count(own, 'missed')]; return `<div><div class="grow"><div class="flex sp">${teamTag(t.id)}<span class="num dim">${y + n} von ${own.length}</span></div><div style="margin:6px 0 4px">${meter([[(y * 100) / own.length, 'var(--ok)'], [(n * 100) / own.length, 'var(--bad)']], `${y} waren da, ${n} nicht, von ${own.length}`)}</div><span>${y} waren da, ${n} nicht</span></div></div>` })}</div></section></div>`
}
const dayTools = () => seg('board-day', festDays().map((d) => [d, wday(day0(d))]), UI.board.day, 'Tag')
const shiftBody = () => {
  const b = UI.board
  if (canPlan() && b.view === 'arten') return shiftTypes()
  if (boss() && b.view === 'tausch') return swapView()
  if (boss() && b.view === 'anwesenheit') return presence()
  if (b.view === 'liste') return `<div class="mt">${list('l-shifts', { rows: () => SHIFTS.filter(seen).sort((x, y) => x.from - y.from), cols: shiftCols, search: 'Schicht oder Name', text: (s) => `${s.name} ${team(s.team).name} ${s.people.filter((p) => boss() || FIRM.includes(p.state)).map((p) => p.name).join(' ')}`, size: 20, filters: [['all', 'Alle', () => true], ['free', 'Noch frei', (s) => spare(s) > 0], ['low', 'Fast leer', (s) => s.people.length / s.capacity < 0.35], ['full', 'Voll', (s) => spare(s) <= 0]], icon: 'calendar-clock' })}</div>`
  if (b.view === 'auslastung') return `<section class="card mt"><header><h2>Vergebene Plätze nach Gewerk und Tag</h2><div class="r">${heatLegend}</div><span class="sub">Ein Klick auf ein Feld öffnet den Tag. Nachtschichten zählen zum Abend davor.</span></header><div class="pad">${heatmap()}</div></section>`
  return `<section class="card mt"><div class="tools">${dayTools()}<div class="r">${btn('Listen für den Tag', 'print-day', { ic: 'printer', cls: 'sm', arg: b.day })}</div></div>${board()}<p class="dim small pad" style="padding-top:0">Der Balken unten in jeder Schicht zeigt, wie voll sie ist. Ein Tag geht hier bis 6 Uhr früh.</p></section>`
}
PAGES['admin-schichten'] = {
  title: 'Schichten', group: 'Festival', icon: 'calendar-clock', roles: ['shift_lead', 'crew'],
  state: 'The list and the forms are live. Day plan, rosters, attendance, moving people and the swap board come with Phase 8, only the scanner with Phase 9. Whether leads create shifts themselves or only propose them is still open (teams.md).',
  needs: 'All shifts with their taken places, a roster per shift (only names for leads and orga members), swaps, attendance, the lock on the planning, and a CSV.',
  empty: ['calendar-clock', 'Für dieses Festival gibt es noch keine Schichtart', 'Eine Schichtart sagt, was zu tun ist und für welches Gewerk. Danach legst du ihre Schichten an.', () => btn('Neue Schichtart', 'type', { ic: 'plus', cls: 'pri' })],
  render() {
    const s = COVER.standard
    const views = [['plan', 'Tagesplan'], ['liste', 'Liste'], ['auslastung', 'Auslastung'], ...(canPlan() ? [['arten', 'Schichtarten']] : []), ...(boss() ? [['tausch', 'Tauschbörse', SWAPS.filter((w) => w.state === 'open').length], ['anwesenheit', 'Anwesenheit']] : [])]
    if (!views.some(([v]) => v === UI.board.view)) UI.board.view = 'plan'
    const teams = TEAMS.filter((t) => !t.archived || TYPES.some((x) => x.team === t.id))
    return `${head('Schichten', boss() ? 'Wer wann wo mit anpackt. Alle Uhrzeiten gelten in Deutschland.' : 'Die Schichten deiner Gewerke und wer dabei ist. Alle Uhrzeiten gelten in Deutschland.', `${btn('CSV', 'toast', { ic: 'download', arg: 'schichten-2027.csv würde jetzt heruntergeladen.' })}${canPlan() ? `${btn('Neue Schichtart', 'type', { ic: 'plus' })}<a class="btn pri" href="#admin-schichten-neu">${icon('plus')}Schichten anlegen</a>` : ''}`)}
    ${!boss() ? (TEAMS.some(leading) && SETUP.locked ? banner('info', 'lock', '<p><b>Die Planung ist gesperrt.</b> Soll sich an deinen Schichten noch etwas ändern, gib der Orga Bescheid.</p>') : '') : missing() > 0 ? banner('bad', 'triangle-alert', `<p><b>${missing()} Plätze fehlen.</b> Es sind noch ${s.tickets} Festivaltickets zu haben, aber nur ${s.free} Schichtplätze frei.</p>`) : banner('ok', 'check', '<p>Es gibt genug Schichtplätze für alle Tickets.</p>')}
    <div class="flex wrapx mt">${seg('board-view', views, UI.board.view, 'Ansicht')}${boss() ? `<label class="sr" for="board-team">Gewerk</label><select class="inp" id="board-team" data-on="board-team" style="width:auto">${options([['all', 'Alle Gewerke'], ...teams.map((t) => [t.id, t.name])], UI.board.team)}</select>` : ''}</div>
    <div id="shift-body">${shiftBody()}</div>`
  },
  after: () => drawList('l-shifts'),
}
const drawShifts = () => { $('#shift-body').innerHTML = shiftBody(); drawList('l-shifts') }
ACT['board-day'] = (d) => { UI.board.day = d; drawShifts() }
ACT['board-view'] = (v, el) => { UI.board.view = v; for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b === el); drawShifts() }
ACT['board-team'] = (v) => { UI.board.team = v; drawShifts() }

/* ---------- One shift and who is in it ---------- */
const PRESENT = { booked: ['mute', 'clock', 'gebucht'], completed: ['ok', 'check', 'war da'], missed: ['bad', 'x', 'war nicht da'], held: ['warn', 'landmark', 'noch nicht bezahlt'], invited: ['info', 'mail', 'Einladung offen'] }
const FIRM = ['booked', 'completed', 'missed']
const byName = (a, b) => a.name.localeCompare(b.name, 'de')
// Leads get names once a ticket is paid, before that only the number of places
const roster = (s) => {
  const firm = s.people.filter((p) => FIRM.includes(p.state)).sort(byName)
  const soft = s.people.filter((p) => !FIRM.includes(p.state)).sort(byName)
  const row = (p) => {
    const i = s.people.indexOf(p)
    const who = `<div class="grow"><b>${esc(p.name)}</b><span>${boss() && p.ref ? `<a class="link num" href="#admin-bestellung-${p.ref}">${p.ref}</a>` : boss() && p.state === 'invited' ? 'per Einladung' : PRESENT[p.state][2]}</span></div>`
    if (!FIRM.includes(p.state)) return `<div>${avatar(p.name)}${who}${state(PRESENT, p.state)}</div>`
    if (!runs(s.team)) return `<div>${avatar(p.name)}${who}${p.state === 'booked' ? '' : state(PRESENT, p.state)}</div>`
    return `<div>${avatar(p.name)}${who}${boss() && p.ref && p.code && p.state === 'booked' ? `<button type="button" class="icon-btn" data-act="move-shift" data-arg="${p.ref}:${p.code}" aria-label="${esc(p.name)} in eine andere Schicht">${icon('arrow-left-right')}</button>` : ''}<div class="seg" role="group" aria-label="Anwesenheit von ${esc(p.name)}">${join(['completed', 'missed'], (k) => `<button type="button" class="${k === 'completed' ? 't-ok' : 't-bad'}" data-act="attend" data-arg="${s.id}:${i}:${k}" aria-pressed="${p.state === k}">${icon(PRESENT[k][1])}<span class="sr">${PRESENT[k][2]}</span></button>`)}</div></div>`
  }
  const free = spare(s)
  return `${join(firm, row)}${boss() ? join(soft, row) : soft.length ? `<div>${avatar('')}<div class="grow"><b>${soft.length === 1 ? 'Ein Platz' : `${soft.length} Plätze`} reserviert</b><span>Noch nicht bezahlt oder noch nicht angenommen. Die Namen stehen hier, sobald es fest ist.</span></div></div>` : ''}${free > 0 ? `<div><span class="av" style="border-style:dashed">${icon('plus')}</span><div class="grow"><b>${free === 1 ? 'Ein Platz' : `${free} Plätze`} frei</b><span>${s.need === 'standard' ? 'Zu haben mit einem Festivalticket' : 'Nur mit Einladung'}</span></div></div>` : ''}`
}
ACT.shift = (id) => {
  const s = shiftOf(id)
  const t = team(s.team)
  const firm = s.people.filter((p) => FIRM.includes(p.state)).length
  openDlg({
    title: esc(s.name), intro: `${longDay(s.from)}, ${span(s)} Uhr${overnight(s)}`, sheet: true, lead: `<span class="chip" style="--tone:${t.color}">${icon(t.icon)}</span>`,
    body: `<div class="flex wrapx sp"><div>${s.need === 'mittelgschaftler' ? pill('vio', 'hand-heart', NEED.mittelgschaftler) : pill('mute', 'ticket', NEED.standard)}</div><span class="num"><b class="b">${s.people.length}</b> von ${s.capacity} Plätzen vergeben</span></div><div style="margin:10px 0 18px">${meter([[(s.people.length / s.capacity) * 100, t.color]], 'Auslastung')}</div>
    <h3 style="font-size:15px;font-weight:600">Wer dabei ist</h3><p class="dim small" style="margin-bottom:8px">${runs(s.team) ? 'Die Anwesenheit trägst du am Festival ein, hier oder mit dem Scanner.' : 'Die Anwesenheit trägt am Festival die Leitung ein.'}</p>
    <div class="card rows" id="roster">${roster(s)}</div>`,
    foot: `${btn('Drucken', 'print-shift', { ic: 'printer', arg: id })}${runs(s.team) ? btn('Mail an alle', 'mail-team', { ic: 'mail', arg: `shift:${id}`, off: !firm }) : ''}${plans(s.team) ? `<span style="flex:1"></span>${btn('Löschen', 'shift-delete', { cls: 'bad', ic: 'trash-2', arg: id })}${btn('Bearbeiten', 'shift-edit', { ic: 'pencil', arg: id })}` : ''}`,
  })
}
ACT.attend = (arg) => { const [id, i, k] = arg.split(':'); const p = shiftOf(id).people[i]; p.state = p.state === k ? 'booked' : k; redraw(); $('#roster').innerHTML = roster(shiftOf(id)); $(`#roster [data-arg="${arg}"]`)?.focus() }
// Rosters on paper, with a box to tick
const paper = (shifts) => `<div class="paper">${join(shifts, (s) => `<section><h3>${esc(s.name)}</h3><p>${longDay(s.from)}, ${span(s)} Uhr · ${esc(team(s.team).name)}</p><ol>${join(s.people.filter((p) => FIRM.includes(p.state)).sort(byName), (p) => `<li>${esc(p.name)}</li>`)}${'<li class="gap"></li>'.repeat(Math.min(3, Math.max(0, s.capacity - s.people.filter((p) => FIRM.includes(p.state)).length)))}</ol></section>`)}</div>`
const printView = (title, shifts) => openDlg({ title, intro: 'So kommt es aus dem Drucker: nur Namen, zum Abhaken. Leere Zeilen sind für Leute, die spontan einspringen.', wide: true, body: paper(shifts), foot: btn('Drucken', 'toast', { ic: 'printer', cls: 'pri', arg: 'Hier öffnet sich der Druckdialog.' }) })
ACT['print-shift'] = (id) => printView('Liste drucken', [shiftOf(id)])
ACT['print-day'] = (d) => printView(`Listen für ${longDay(day0(d))}`, SHIFTS.filter((s) => festDay(s) === d && seen(s)).sort((a, b) => a.team.localeCompare(b.team) || a.from - b.from))
const dayEn = (d) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(d)
// Mail to everyone in a shift or a Gewerk. The addresses stay with the server.
ACT['mail-team'] = (arg) => {
  const [kind, id] = arg.split(':')
  const mine = kind === 'shift' ? [shiftOf(id)] : SHIFTS.filter((s) => s.team === id)
  const n = new Set(mine.flatMap((s) => s.people.filter((p) => FIRM.includes(p.state)).map((p) => p.name))).size
  openDlg({
    title: kind === 'shift' ? `Mail an ${esc(mine[0].name)}` : `Mail an alle von ${esc(team(id).name)}`, intro: n === 1 ? 'Sie geht an eine Person, in ihrer Sprache. Die Adresse siehst du nicht.' : `Sie geht an ${n} Leute. Alle bekommen eine eigene Mail in ihrer Sprache, die Adressen siehst du nicht.`, okLabel: 'Mail senden', wide: true,
    body: `<div class="form"><div class="grid g2">${input('ml-sub-de', 'Betreff auf Deutsch', { req: 1, value: kind === 'shift' ? `Deine Schicht ${mine[0].name} am ${wday(mine[0].from)}` : '' })}${input('ml-sub-en', 'Betreff auf Englisch', { req: 1, value: kind === 'shift' ? `Your shift ${typeOf(mine[0].type)?.en || mine[0].name} on ${dayEn(mine[0].from)}` : '' })}</div><div class="grid g2">${area('ml-text-de', 'Text auf Deutsch', { rows: 7 })}${area('ml-text-en', 'Text auf Englisch', { rows: 7 })}</div>${check('ml-reply', `Antworten sollen an mich gehen <span class="dim">(${esc(me().email)}). Dann sehen alle deine Adresse. Sonst landen die Antworten bei der Orga.</span>`, false)}</div>`,
    ok(v) {
      for (const [k, text] of [['ml-sub-de', 'Der Betreff auf Deutsch fehlt noch.'], ['ml-sub-en', 'Der Betreff auf Englisch fehlt noch.'], ['ml-text-de', 'Der Text auf Deutsch fehlt noch.'], ['ml-text-en', 'Der Text auf Englisch fehlt noch.']]) if (!v.get(k).trim()) return refuse(text, k)
      toast(`Die Mail geht an ${n} ${n === 1 ? 'Person' : 'Leute'}.`)
    },
  })
}
// A shift is typed as a day and two times. An end at or before the start is on the next day.
const timesOf = (day, from, to) => {
  if (!day || !from || !to) return null
  const [a, b] = [new Date(`${day}T${from}`), new Date(`${day}T${to}`)]
  if (Number.isNaN(+a) || Number.isNaN(+b)) return null
  if (b <= a) b.setDate(b.getDate() + 1)
  return { from: a, to: b, next: to <= from }
}
const hhmm = (d) => localInput(d).slice(11)
ACT['shift-edit'] = (id) => {
  const s = shiftOf(id)
  const n = s.people.length
  openDlg({
    title: 'Schicht bearbeiten', intro: `${esc(s.name)}. Schon vergeben: ${n}`,
    no: ['Nichts gespeichert: Inzwischen sind mehr Plätze vergeben, als du zulassen willst. Die Zahl oben ist auf dem neuesten Stand.', 'Nichts gespeichert: Zu dieser Zeit gibt es diese Schicht schon.'],
    body: `<div class="form">${input('sh-day', 'Tag', { type: 'date', req: 1, value: iso(s.from) })}<div class="grid g2">${input('sh-from', 'Von', { type: 'time', req: 1, value: hhmm(s.from) })}${input('sh-to', 'Bis', { type: 'time', req: 1, value: hhmm(s.to), hint: 'Vor dem Beginn heißt: am nächsten Tag.' })}</div>${input('sh-cap', 'Plätze', { value: s.capacity, req: 1, hint: n ? `Mindestens ${n}, so viele sind vergeben.` : 'Höchstens 1000', attr: 'inputmode="numeric"' })}${n ? banner('warn', 'triangle-alert', '<p>Wer schon dabei ist, bekommt keine Mail über die neue Zeit. Schreib ihnen am besten selbst.</p>') : ''}</div>`,
    ok(v) {
      const times = timesOf(v.get('sh-day'), v.get('sh-from'), v.get('sh-to'))
      if (!times) { const k = ['sh-day', 'sh-from', 'sh-to'].find((x) => !v.get(x)); return refuse('Diese Angabe fehlt noch.', k || 'sh-day') }
      const cap = +v.get('sh-cap')
      if (!(Number.isInteger(cap) && cap >= 1 && cap <= 1000)) return refuse('Eine Schicht hat 1 bis 1000 Plätze.', 'sh-cap')
      if (cap < n) return refuse(`So wenige gehen nicht mehr: ${n} Plätze sind schon vergeben.`, 'sh-cap')
      if (SHIFTS.some((x) => x !== s && x.type === s.type && +x.from === +times.from && +x.to === +times.to)) return refuse('Zu dieser Zeit gibt es diese Schicht schon.', 'sh-from')
      Object.assign(s, { from: times.from, to: times.to, capacity: cap })
      toast('Gespeichert.')
      redraw()
    },
  })
}
// Orders and invitations keep the shift they were for, even after they ran out
const everPicked = (id) => shiftOf(id).people.length > 0 || ORDERS.some((o) => o.items.some((x) => x.shift === id)) || INVITES.some((x) => x.shift === id)
ACT['shift-delete'] = (id) => {
  const s = shiftOf(id)
  if (everPicked(id)) return openDlg({ title: 'Diese Schicht lässt sich nicht löschen', intro: `${shiftText(id)}.`, body: `<p>${s.people.length ? `${s.people.length === 1 ? 'Ein Platz ist' : `${s.people.length} Plätze sind`} vergeben. Gib den Leuten zuerst eine andere Schicht. Danach steht sie noch in alten Bestellungen und bleibt darum da: Setz ihre Plätze dann auf 1 oder ändere ihre Zeit.` : 'Sie steht noch in alten Bestellungen oder Einladungen. Du kannst ihre Zeit ändern oder die Plätze verringern.'}</p>`, foot: btn('Bearbeiten', 'shift-edit', { ic: 'pencil', arg: id }) })
  openDlg({ title: 'Schicht löschen?', intro: `${shiftText(id)}. Das lässt sich nicht rückgängig machen.`, bad: true, okLabel: 'Schicht löschen', no: ['Nicht gelöscht: Gerade hat jemand diese Schicht gewählt.'], ok() { SHIFTS.splice(SHIFTS.indexOf(s), 1); toast('Die Schicht ist gelöscht.'); redraw() } })
}
ACT.type = (arg) => {
  const t = TYPES.find((x) => x.id === arg)
  const teams = TEAMS.filter((x) => plans(x.id) && (!x.archived || x.id === t?.team))
  const want = arg.startsWith('new:') ? arg.slice(4) : UI.board.team
  const pre = teams.length === 1 ? teams[0].id : teams.find((x) => x.id === want)?.id
  const fixed = !!t && SHIFTS.some((s) => s.type === t.id)
  openDlg({
    title: t ? 'Schichtart bearbeiten' : 'Neue Schichtart', okLabel: t ? 'Speichern' : 'Schichtart anlegen',
    body: `<div class="form">${select('ty-team', 'Gewerk', [...(t || pre ? [] : [['', 'Such ein Gewerk aus']]), ...teams.map((x) => [x.id, x.name])], { value: t?.team || pre || '' })}<div class="grid g2">${input('ty-de', 'Name auf Deutsch', { value: t?.name, req: 1 })}${input('ty-en', 'Name auf Englisch', { value: t?.en, req: 1 })}</div>${select('ty-need', 'Für wen', [['standard', NEED.standard], ['mittelgschaftler', NEED.mittelgschaftler]], { value: t?.need, off: fixed, hint: fixed ? 'Fest, weil es schon Schichten gibt.' : 'Lässt sich nicht mehr ändern, sobald es Schichten gibt.' })}${bothTexts('ty', t)}</div>`,
    ok(v) {
      if (!v.get('ty-team')) return refuse('Zu welchem Gewerk gehört sie?', 'ty-team')
      const got = bothNames(v, 'ty')
      if (!got) return false
      const all = { ...got, team: v.get('ty-team'), need: v.get('ty-need') }
      if (t) { Object.assign(t, all); for (const s of SHIFTS) if (s.type === t.id) Object.assign(s, { name: all.name, team: all.team }) }
      else TYPES.push({ id: `t${TYPES.length + 100}`, ...all })
      toast(t ? 'Gespeichert.' : 'Die Schichtart ist angelegt. Jetzt fehlen noch ihre Schichten.')
      if (!t) UI.board = { ...UI.board, view: 'arten', team: 'all' }
      redraw()
    },
  })
}
ACT['type-delete'] = (id) => {
  const t = TYPES.find((x) => x.id === id)
  const n = SHIFTS.filter((s) => s.type === id).length
  if (n) return openDlg({ title: `${esc(t.name)} lässt sich nicht löschen`, body: `<p>Dazu gibt es noch ${n === 1 ? 'eine Schicht' : `${n} Schichten`}. Lösche zuerst ihre Schichten.</p>`, foot: btn('Verstanden', 'close') })
  openDlg({ title: `${esc(t.name)} löschen?`, intro: 'Das lässt sich nicht rückgängig machen.', bad: true, okLabel: 'Schichtart löschen', ok() { TYPES.splice(TYPES.indexOf(t), 1); toast('Die Schichtart ist gelöscht.'); redraw() } })
}

/* ---------- Many shifts at once ---------- */
const MOST = 200
UI.bulk = { type: 't1', first: '2027-08-13', last: '2027-08-14', from: '12:00', hours: '4', times: '3', places: '5', rows: [] }
const typeOf = (id) => TYPES.find((t) => t.id === id)
const isInt = (v, lo, hi) => /^\d+$/.test(String(v).trim()) && +v >= lo && +v <= hi
const num = (v) => (/^\d+([.,]\d+)?$/.test(String(v).trim()) ? +String(v).replace(',', '.') : NaN)
// What the pattern would add, or what is wrong with it
const patternRows = () => {
  const b = UI.bulk
  const [first, last] = [new Date(`${b.first}T00:00`), new Date(`${b.last}T00:00`)]
  if (Number.isNaN(+first)) return { no: 'Der erste Tag fehlt noch.', id: 'nw-first' }
  if (Number.isNaN(+last)) return { no: 'Der letzte Tag fehlt noch.', id: 'nw-last' }
  if (last < first) return { no: 'Der letzte Tag liegt vor dem ersten.', id: 'nw-last' }
  if (!b.from) return { no: 'Wann beginnt die erste Schicht?', id: 'nw-from' }
  const hours = num(b.hours)
  if (!(hours >= 0.25 && hours <= 24 && Number.isInteger(hours * 4))) return { no: 'Eine Schicht dauert zwischen einer Viertelstunde und 24 Stunden, in Schritten von 0,25.', id: 'nw-hours' }
  if (!isInt(b.times, 1, 24)) return { no: 'Am Tag gehen 1 bis 24 Schichten.', id: 'nw-times' }
  if (b.times * hours > 24) return { no: 'So viele Schichten passen nicht in einen Tag.', id: 'nw-times' }
  const rows = []
  const [h, m] = b.from.split(':').map(Number)
  for (let d = new Date(first); d <= last && rows.length <= MOST; d.setDate(d.getDate() + 1))
    for (let i = 0; i < +b.times; i++) {
      const at = (k) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m + k * hours * 60)
      rows.push({ day: iso(at(i)), from: hhmm(at(i)), to: hhmm(at(i + 1)) })
    }
  return { rows }
}
const same = (a, b) => +a.from === +b.from && +a.to === +b.to
// Each row: missing, already there, twice in the list, or fine
const rowState = (r, i) => {
  const t = timesOf(r.day, r.from, r.to)
  if (!t) return ['bad', 'Diese Angabe fehlt noch.']
  if (t.from <= NOW) return ['bad', 'Das liegt schon in der Vergangenheit.']
  if (SHIFTS.some((s) => s.type === UI.bulk.type && same(s, t))) return ['skip', 'Gibt es schon, wird nicht noch einmal angelegt.']
  if (UI.bulk.rows.slice(0, i).some((x) => { const y = timesOf(x.day, x.from, x.to); return y && same(y, t) })) return ['skip', 'Steht schon weiter oben, wird nur einmal angelegt.']
  return ['ok', t.next ? 'Endet am nächsten Tag' : '']
}
const rowNote = ([k, text]) => (text ? (k === 'bad' ? `<span class="t-bad tone flex" style="gap:6px">${icon('circle-alert')}${text}</span>` : `<span class="dim">${text}</span>`) : '')
const bulkState = () => { const all = UI.bulk.rows.map(rowState); const n = (k) => all.filter(([x]) => x === k).length; return { all, ok: n('ok'), bad: n('bad'), skip: n('skip') } }
const bulkSum = () => {
  const b = UI.bulk
  const { ok, bad } = bulkState()
  const type = typeOf(b.type)
  const places = isInt(b.places, 1, 1000) ? ok * b.places : 0
  const gap = missing() - places
  const cover = !boss() || type?.need !== 'standard' || missing() <= 0 || !ok ? '' : gap > 0 ? ` Danach fehlen noch ${gap} für alle Tickets.` : ' Damit reicht es für alle Tickets.'
  return `<b class="b num">${b.rows.length} von höchstens ${MOST}</b>${ok ? `, zusammen ${nf.format(places)} neue Plätze.${cover}` : ''}${bad ? `<span class="t-bad tone" style="display:block">Vorher noch zu korrigieren: ${bad}</span>` : ''}`
}
const bulkFoot = () => {
  const { ok, skip } = bulkState()
  return `${btn('Einzelne Zeile hinzufügen', 'row-add', { ic: 'plus', off: UI.bulk.rows.length >= MOST })}${skip ? btn(`Überflüssige Zeilen entfernen (${skip})`, 'rows-clean') : ''}<span style="flex:1"></span><a class="btn quiet" href="#admin-schichten">Abbrechen</a>${btn(`Schichten anlegen (${ok})`, 'rows-create', { cls: 'pri', off: !ok })}`
}
const bulkRow = (r, i) => `<div class="bulk-row" role="group" aria-label="Zeile ${i + 1}">${join([['day', 'date', 'Tag'], ['from', 'time', 'Von'], ['to', 'time', 'Bis']], ([k, type, label]) => `<label><span>${label}</span><input class="inp" type="${type}" id="row-${i}-${k}" data-in="row-edit" data-i="${i}" data-key="${k}" value="${esc(r[k])}"></label>`)}<button type="button" class="icon-btn" data-act="row-del" data-arg="${i}" aria-label="Zeile ${i + 1} entfernen">${icon('trash-2')}</button><p id="row-${i}-note" class="small">${rowNote(rowState(r, i))}</p></div>`
const bulkCard = () => `<header><h2>Diese Schichten werden angelegt</h2><span class="sub" id="bulk-sum">${bulkSum()}</span></header><div id="bulk-no" role="alert"></div>
  ${UI.bulk.rows.length ? `<div class="bulk">${join(UI.bulk.rows, bulkRow)}</div>` : none('calendar-clock', 'Noch keine Zeiten in der Liste.', 'Trag Zeiten ein und leg sie in die Liste, oder füg einzelne Zeilen hinzu.')}
  <div class="pad flex wrapx" id="bulk-foot" style="border-top:1px solid var(--line)">${bulkFoot()}</div>`
const drawBulk = () => { $('#bulk-rows').innerHTML = bulkCard() }
// While someone types, only the notes and sums change, so the field keeps its focus
const noteBulk = () => { UI.bulk.rows.forEach((r, i) => { $(`#row-${i}-note`).innerHTML = rowNote(rowState(r, i)) }); $('#bulk-sum').innerHTML = bulkSum(); $('#bulk-foot').innerHTML = bulkFoot() }
const patternCount = () => { const { rows, no } = patternRows(); return no ? 0 : rows.length }
const patternSays = () => { const { rows, no } = patternRows(); const room = MOST - UI.bulk.rows.length; return no || rows.length <= room ? '' : `Das wären ${rows.length > MOST ? `mehr als ${MOST}` : rows.length} Schichten, Platz ist noch für ${room}.` }
const drawPattern = () => { $('#nw-add').innerHTML = `${icon('plus')}In die Liste (${patternCount()})`; $('#nw-says').textContent = patternSays() }
PAGES['admin-schichten-neu'] = {
  title: 'Schichten anlegen', parent: 'admin-schichten', roles: ['shift_lead'], can: () => canPlan(),
  state: 'Live today for admins. Leads get it for their own Gewerke with Phase 8, if they create shifts themselves (still open).', needs: 'Nothing new.',
  render(type) {
    const b = UI.bulk
    const mine = TYPES.filter((x) => plans(x.team))
    if (mine.includes(typeOf(type)) && b.asked !== type) { b.asked = b.type = type; if (typeOf(type).need === 'mittelgschaftler') Object.assign(b, { hours: '8', times: '1', places: '2' }) }
    if (!mine.includes(typeOf(b.type))) b.type = mine[0]?.id
    if (!b.type) return `${head('Schichten anlegen', '', '', back('admin-schichten', 'Schichten'))}<section class="card">${none('calendar-clock', boss() ? 'Für dieses Festival gibt es noch keine Schichtart.' : 'Für deine Gewerke gibt es noch keine Schichtart.', 'Leg zuerst eine an.')}<div style="text-align:center;padding-bottom:36px">${btn('Neue Schichtart', 'type', { ic: 'plus', cls: 'pri' })}</div></section>`
    return `${head('Schichten anlegen', `Bis zu ${MOST} auf einmal, für das Festival 2027. Es werden alle angelegt oder keine.`, '', back('admin-schichten', 'Schichten'))}
    <div class="grid g12"><div class="stack-v"><section class="card pad form">
      ${field('nw-type', 'Schichtart', `<select class="inp" id="nw-type" data-on="bulk-type">${join(TEAMS, (t) => { const own = mine.filter((x) => x.team === t.id); return own.length ? `<optgroup label="${esc(t.name)}">${options(own.map((x) => [x.id, `${x.name}${x.need === 'mittelgschaftler' ? ' (Mittelgschaftler:innen)' : ''}`]), b.type)}</optgroup>` : '' })}</select>`)}
      ${input('nw-places', 'Plätze', { value: b.places, req: 1, hint: 'In jeder der Schichten', attr: 'inputmode="numeric" data-in="bulk-places"' })}</section>
      <section class="card"><header><h2>Zeiten eintragen</h2><span class="sub">An jedem Tag gleich viele Schichten, eine nach der anderen. Danach kannst du jede Zeile ändern und weitere Zeiten dazunehmen.</span></header><div class="pad form">
      <div class="grid g2">${input('nw-first', 'Erster Tag', { type: 'date', value: b.first, attr: 'data-in="pattern" data-key="first"' })}${input('nw-last', 'Letzter Tag', { type: 'date', value: b.last, attr: 'data-in="pattern" data-key="last"' })}</div>
      <div class="grid g3">${input('nw-from', 'Beginn der ersten', { type: 'time', value: b.from, attr: 'data-in="pattern" data-key="from"' })}${input('nw-hours', 'Stunden pro Schicht', { value: b.hours, attr: 'inputmode="decimal" data-in="pattern" data-key="hours"' })}${input('nw-times', 'Schichten pro Tag', { value: b.times, attr: 'inputmode="numeric" data-in="pattern" data-key="times"' })}</div>
      <div class="flex wrapx"><button type="button" class="btn" id="nw-add" data-act="pattern-add" data-arg="">${icon('plus')}In die Liste (${patternCount()})</button><span class="t-bad tone small" id="nw-says" role="status">${patternSays()}</span></div></div></section></div>
    <section class="card" id="bulk-rows">${bulkCard()}</section></div>`
  },
}
ACT['bulk-type'] = (v) => { UI.bulk.type = v; noteBulk() }
ACT['bulk-places'] = (v) => { UI.bulk.places = v; $('#bulk-sum').innerHTML = bulkSum() }
ACT.pattern = (v, el) => { UI.bulk[el.dataset.key] = v; drawPattern() }
ACT['pattern-add'] = () => {
  const { rows, no, id } = patternRows()
  if (no) { $('#nw-says').textContent = no; return $(`#${id}`).focus() }
  if (patternSays()) return drawPattern()
  UI.bulk.rows.push(...rows)
  drawBulk()
  drawPattern()
}
ACT['row-edit'] = (v, el) => { UI.bulk.rows[el.dataset.i][el.dataset.key] = v; noteBulk() }
ACT['row-del'] = (i) => { UI.bulk.rows.splice(+i, 1); drawBulk(); drawPattern(); ($(`[data-act="row-del"][data-arg="${Math.min(+i, UI.bulk.rows.length - 1)}"]`) || $('[data-act="row-add"]')).focus() }
ACT['row-add'] = () => { const last = UI.bulk.rows.at(-1); UI.bulk.rows.push(last ? { ...last, from: last.to, to: '' } : { day: UI.bulk.first, from: '', to: '' }); drawBulk(); drawPattern(); $(`#row-${UI.bulk.rows.length - 1}-from`).focus() }
ACT['rows-clean'] = () => { const keep = UI.bulk.rows.map(rowState); UI.bulk.rows = UI.bulk.rows.filter((_, i) => keep[i][0] !== 'skip'); drawBulk(); drawPattern() }
ACT['rows-create'] = () => {
  const b = UI.bulk
  const no = (text, id) => { $('#bulk-no').innerHTML = `<div class="pad" style="padding-bottom:0">${banner('bad', 'triangle-alert', `<p>${text}</p>`)}</div>`; $(`#${id}`)?.focus() }
  if (!isInt(b.places, 1, 1000)) return no('Eine Schicht hat 1 bis 1000 Plätze.', 'nw-places')
  const { all, bad } = bulkState()
  if (bad) { const i = all.findIndex(([k]) => k === 'bad'); return no(`Nichts angelegt: In ${bad === 1 ? 'einer Zeile' : `${bad} Zeilen`} stimmt noch etwas nicht.`, `row-${i}-${['day', 'from', 'to'].find((k) => !b.rows[i][k]) || 'day'}`) }
  if (UI.refuse) return no(`Nichts angelegt. ${LOST}`)
  const t = typeOf(b.type)
  const fresh = b.rows.filter((_, i) => all[i][0] === 'ok').map((r) => timesOf(r.day, r.from, r.to))
  for (const { from, to } of fresh) SHIFTS.push({ id: `n${SHIFTS.length}`, type: t.id, name: t.name, team: t.team, need: t.need, capacity: +b.places, from, to, people: [] })
  b.rows = []
  b.asked = null
  recount()
  toast(`Angelegte Schichten: ${fresh.length}`)
  UI.board = { ...UI.board, view: 'arten', team: t.team }
  location.hash = 'admin-schichten'
}

/* ---------- Mittelgschaftler applications ---------- */
UI.apply = 'b1'
const fresh = (rows) => rows.filter((x) => x.status === 'new').length
const applyDetail = (a) => {
  const s = shiftOf(a.shift)
  const left = spare(s)
  return `<header>${avatar(a.name)}<div style="flex:1"><h2 style="font-size:17px">${esc(a.name)}</h2><span class="dim small" style="overflow-wrap:anywhere">${esc(a.email)}</span></div>${state(APPLY, a.status)}</header>
  <div class="pad"><p style="font-size:16px;line-height:1.6;max-width:60ch">${esc(a.text)}</p>
  <dl class="kv mt2"><dt>${a.status === 'invited' ? 'Schicht' : 'Wunschschicht'}</dt><dd>${shiftCell(a.shift)}</dd><dt>Noch frei</dt><dd>${left > 0 ? `<span class="num">${left} von ${s.capacity} Plätzen</span>` : pill('bad', 'x', 'voll')}</dd><dt>Schon dabei gewesen</dt><dd>${a.before}</dd><dt>Telefon</dt><dd class="num">${a.phone}</dd><dt>Beworben am</dt><dd>${stamp(a.created)}</dd>${a.order ? `<dt>Bestellung</dt><dd><a class="link num" href="#admin-bestellung-${a.order}">${a.order}</a></dd>` : ''}</dl>
  ${a.status === 'new' ? `<div class="flex wrapx mt2" style="border-top:1px solid var(--line);padding-top:16px">${btn('Annehmen und einladen', 'apply-yes', { cls: 'pri', ic: 'check', arg: a.id, off: !COVER.mittelgschaftler.free })}${btn('Ablehnen', 'apply-no', { arg: a.id })}${COVER.mittelgschaftler.free ? '' : '<span class="dim small">Alle langen Schichten sind voll. Leg zuerst welche an.</span>'}</div>` : a.status === 'invited' ? `<p class="dim mt2">${a.order ? 'Das Ticket ist bestellt.' : 'Die Einladung ist verschickt.'} Du findest sie unter <a class="link" href="#admin-einladungen">Einladungen</a>.</p>` : '<p class="dim mt2">Abgelehnt. Die Person hat eine Mail bekommen.</p>'}</div>`
}
const masterList = (rows, chosen, act, map, sub) => (rows.length ? `<div class="rows">${join(rows, (x) => `<button type="button" aria-current="${x.id === chosen}" data-act="${act}" data-arg="${x.id}">${avatar(x.name)}<div class="grow"><b>${esc(x.name)}</b><span>${sub(x)}</span></div>${state(map, x.status)}</button>`)}</div>` : none('hand-heart', 'Hier ist gerade nichts', ''))
PAGES['admin-bewerbungen'] = {
  title: 'Bewerbungen', group: 'Festival', icon: 'hand-heart', badge: () => fresh(APPLICATIONS),
  state: 'Planned (Phase 8).', needs: 'Applications with a wished shift, and one request that accepts and invites.',
  empty: ['hand-heart', 'Noch hat sich niemand beworben', 'Das Formular steht auf der Seite Mitmachen, sobald es lange Schichten gibt.', () => `<a class="btn" href="#admin-schichten">Zu den Schichten</a>`],
  render() {
    const a = APPLICATIONS.find((x) => x.id === UI.apply) || APPLICATIONS[0]
    const c = COVER.mittelgschaftler
    const n = fresh(APPLICATIONS)
    const long = TYPES.find((t) => t.need === 'mittelgschaftler')
    return `${head('Bewerbungen', 'Wer Mittelgschaftler:in werden möchte: acht Stunden Schicht für den halben Ticketpreis. Eine Zusage verschickt gleich die Einladung.')}
    ${c.free < n ? banner('warn', 'calendar-clock', `<p><b>${n === 1 ? 'Eine offene Bewerbung' : `${n} offene Bewerbungen`}, ${c.free === 1 ? 'ein freier Platz' : `${c.free} freie Plätze`}.</b> Leg weitere lange Schichten an oder sag ab.</p>`, `<a class="btn sm" href="#admin-schichten-neu${long ? `-${long.id}` : ''}">Schichten anlegen</a>`) : ''}
    <div class="grid g12 mt"><section class="card" style="overflow:hidden">${masterList(APPLICATIONS, a.id, 'apply', APPLY, (x) => `${team(x.team).name} · ${short(x.created)}`)}</section><section class="card" id="detail" tabindex="-1">${applyDetail(a)}</section></div>`
  },
}
const showDetail = () => { redraw(); if (innerWidth < 1180) { $('#detail')?.scrollIntoView({ block: 'start' }); $('#detail')?.focus({ preventScroll: true }) } }
ACT.apply = (id) => { UI.apply = id; showDetail() }
ACT['apply-yes'] = (id) => {
  const a = APPLICATIONS.find((x) => x.id === id)
  const full = spare(shiftOf(a.shift)) <= 0
  openDlg({
    title: `${esc(a.name)} einladen`, intro: `Die Person bekommt eine Mail mit einem Link zu ihrem Ticket für ${eur(P.mittel.tiers[0][1])}.`, okLabel: 'Annehmen und einladen',
    no: ['Nichts gesendet: In dieser Schicht ist kein Platz mehr frei.', 'Nichts gesendet: Diese Person ist für diese Schicht schon eingeladen.'],
    body: `<div class="form">${full ? banner('warn', 'triangle-alert', '<p>Die Wunschschicht ist voll. Such eine andere aus und sprich das vorher ab.</p>') : ''}${field('ap-shift', 'Schicht', `<select class="inp" id="ap-shift" data-on="apply-shift"><option value="">Such eine Schicht aus</option>${shiftOptions('mittelgschaftler', full ? undefined : a.shift)}</select>`, 'Die Einladung hält den Platz frei, bis sie eingelöst ist oder abläuft.')}${input('ap-until', 'Gültig bis', { type: 'datetime-local', req: 1, value: localInput(new Date(2027, 2, 11, 23, 59)), hint: untilHint(full ? undefined : a.shift) })}</div>`,
    ok(v) {
      const shift = v.get('ap-shift')
      if (!shift) return refuse('Such noch eine Schicht aus.', 'ap-shift')
      if (spare(shiftOf(shift)) <= 0) return refuse('Diese Schicht ist voll. Such eine andere aus.', 'ap-shift')
      const expires = until(v, 'ap-until', { shift })
      if (!expires) return false
      Object.assign(a, { status: 'invited', shift })
      shiftOf(shift).people.push({ name: a.name, state: 'invited' })
      INVITES.unshift({ id: `n${INVITES.length}`, name: a.name, email: a.email, product: 'mittel', status: 'open', created: NOW, expires, shift, note: 'Aus der Bewerbung' })
      toast(`Die Einladung an ${a.name} ist unterwegs.`)
      redraw()
    },
  })
}
ACT['apply-shift'] = (v) => { $('#ap-until-h').textContent = untilHint(v || undefined) }
ACT['apply-no'] = (id) => { const a = APPLICATIONS.find((x) => x.id === id); openDlg({ title: `${esc(a.name)} absagen?`, intro: 'Die Person bekommt eine Mail und kann weiter ein normales Ticket kaufen.', body: area('no-text', 'Persönlicher Satz für die Mail', { hint: 'Freiwillig' }), okLabel: 'Absagen', bad: true, ok() { a.status = 'declined'; toast('Die Absage ist verschickt.'); redraw() } }) }

/* ---------- Check-in ---------- */
// The scanner answers with a first name, the product and whether it is fine. Nothing else reaches the phone.
const passes = (kind) => ORDERS.filter((o) => ['paid', 'refunded'].includes(o.status)).flatMap((o) => o.items.filter((x) => P[x.p].kind === kind && x.code).map((x) => ({ name: x.holder, first: x.holder.split(' ')[0], p: x.p, code: x.code, shift: x.shift, ref: o.ref, s: o.status === 'paid' ? 'ok' : 'gone', in: null })))
const GATE = passes('ticket')
const RIDES = passes('shuttle')
const VALID = GATE.filter((g) => g.s === 'ok')
const T0 = +new Date(2027, 7, 12, 15, 26)
const FIRST_DAY = '2027-08-12'
const TRIPS = { hin: { way: 'Regensburg nach Vilswörth', at: new Date(2027, 7, 12, 12) }, zur: { way: 'Vilswörth nach Regensburg', at: new Date(2027, 7, 15, 13) } }
// Shirts and drink tokens that were ordered with a ticket, once the shop sells them
const GOODS = VALID.flatMap((who, i) => {
  const things = [i % 5 === 0 && ['shirt', i % 3 ? 1 : 2], i % 4 === 1 && ['token', i % 7 ? 1 : 2]].filter(Boolean)
  const out = i % 9 < 4 ? { at: new Date(T0 - (6 + ((i * 41) % 170)) * 6e4), dev: 'Infostand' } : null
  return things.length ? [{ who, things: things.map(([p, n]) => ({ p, n, out })) }] : []
})
const allOut = (g) => g.things.every((x) => x.out)
UI.gate = { mode: 'ticket', ride: 'hin', n: 0, log: [], result: null, q: '', net: 'ok', shift: null }
{
  // A believable first afternoon: most scans fine, one double scan, one cancelled ticket
  VALID.forEach((g, i) => { if (i % 29 < 14) g.in = { at: new Date(T0 - (47 + ((i * 37) % 160)) * 6e4), dev: `Einlass ${1 + (i % 2)}` } })
  RIDES.filter((g) => g.s === 'ok').forEach((g, i) => { if (i % 8 < 5) g.in = { at: new Date(+TRIPS[g.p].at - (9 + ((i * 7) % 26)) * 6e4), dev: 'Bus' } })
  const waiting = VALID.filter((g) => !g.in)
  const inside = VALID.filter((g) => g.in)
  const log = ['ok', 'ok', 'twice', 'ok', 'ok', 'ok', 'gone', 'ok'].map((k, i) => {
    const who = k === 'ok' ? waiting[i * 7] : k === 'twice' ? inside[31] : GATE.find((g) => g.s === 'gone')
    const at = new Date(T0 - (8 - i) * 47e3)
    const dev = i % 3 ? 'Einlass 1' : 'Einlass 2'
    if (k === 'ok') who.in = { at, dev }
    return { mode: 'ticket', k, who, at, dev }
  })
  for (const g of RIDES) if (g.in) log.push({ mode: 'ride', k: 'board', who: g, ...g.in })
  for (const g of GOODS) if (allOut(g)) log.push({ mode: 'give', k: 'gave', who: g.who, things: g.things, ...g.things[0].out })
  UI.gate.log = log.sort((a, b) => b.at - a.at)
}
const VERDICT = {
  ok: ['ok', 'circle-check', 'Rein damit'], twice: ['warn', 'triangle-alert', 'Schon eingecheckt'], gone: ['bad', 'circle-x', 'Storniert'], none: ['bad', 'circle-x', 'Kein Ticket von uns'], seat: ['warn', 'bus', 'Das ist ein Shuttleplatz'],
  board: ['ok', 'circle-check', 'Einsteigen'], aboard: ['warn', 'triangle-alert', 'Schon im Bus'], other: ['warn', 'arrow-left-right', 'Andere Fahrt'], noseat: ['bad', 'circle-x', 'Kein Shuttleplatz'],
  order: ['ok', 'package', 'Liegt bereit'], gave: ['ok', 'circle-check', 'Ausgegeben'], had: ['warn', 'triangle-alert', 'Schon abgeholt'], nothing: ['warn', 'package', 'Nichts bestellt'],
  shift: ['ok', 'circle-check', 'Anwesend'], wrong: ['warn', 'triangle-alert', 'Nicht in dieser Schicht'],
}
const NET = {
  off: ['warn', 'triangle-alert', 'Keine Verbindung', 'Ohne Netz können wir kein Ticket prüfen, und Scans zählen gerade nicht. Geh ein paar Schritte oder nimm ein anderes Handy.'],
  cam: ['warn', 'camera', 'Die Kamera ist gesperrt', 'Erlaub sie dieser Seite in den Einstellungen deines Browsers. Bis dahin findest du die Leute über ihren Namen.'],
}
// What the scanner is used for, with a scan of each kind to try out
const MODES = {
  ticket: { tab: 'Einlass', dev: 'Einlass 1', intro: 'Tickets scannen, am besten mit dem Handy. Jeder Scan fragt sofort beim Server nach, darum kommt jedes Ticket nur einmal rein.', ready: 'QR-Code vom Ticket vor die Kamera halten.', tries: [['ok', 'Gültig'], ['twice', 'Zweites Mal'], ['gone', 'Storniert'], ['seat', 'Shuttleplatz'], ['none', 'Unbekannt']] },
  ride: { tab: 'Shuttle', dev: 'Bus', intro: 'Beim Einsteigen den QR-Code vom Shuttleplatz scannen. Die Liste zeigt, auf wen der Bus noch wartet.', ready: 'QR-Code vom Shuttleplatz vor die Kamera halten.', tries: [['board', 'Gültig'], ['aboard', 'Zweites Mal'], ['other', 'Andere Fahrt'], ['noseat', 'Festivalticket'], ['none', 'Unbekannt']] },
  give: { tab: 'Ausgabe', dev: 'Infostand', intro: 'Vorbestellte Shirts und Getränkemarken. Nach dem Scan siehst du, was die Person bekommt.', ready: 'QR-Code vom Ticket vor die Kamera halten.', tries: [['order', 'Etwas bestellt'], ['had', 'Schon abgeholt'], ['nothing', 'Nichts bestellt'], ['gone', 'Storniert'], ['none', 'Unbekannt']] },
  shift: { tab: 'Anwesenheit', dev: 'Schicht', intro: 'Die Tickets deiner Schicht scannen oder die Leute in der Liste abhaken.', ready: 'Ticket scannen, um die Anwesenheit einzutragen.', tries: [['shift', 'Richtige Schicht'], ['wrong', 'Andere Schicht'], ['none', 'Unbekannt']] },
}
// Leads take attendance, the gate crew does the rest, admins can do everything
const gateModes = () => [...(boss() || UI.role === 'checkin' ? ['ticket', 'ride', 'give'] : []), ...(boss() || TEAMS.some(leading) ? ['shift'] : [])]
const gateMode = () => (gateModes().includes(UI.gate.mode) ? UI.gate.mode : gateModes()[0])
const gateShifts = () => SHIFTS.filter((s) => festDay(s) === FIRST_DAY && runs(s.team)).sort((a, b) => a.from - b.from)
const gateShift = () => { const all = gateShifts(); return all.find((s) => s.id === UI.gate.shift) || all.find((s) => +s.from <= T0 && +s.to > T0) || all.find((s) => +s.from > T0) || all[0] }
const thingText = (things) => things.map((x) => `${x.n > 1 ? `${x.n} × ` : ''}${esc(P[x.p].name)}`).join(', ')
const giveBtn = (g, cls = 'sm pri') => btn('Ausgeben', 'give', { cls, arg: g.who.code, off: UI.gate.net === 'off' })
const goSearch = () => btn(['ticket', 'give'].includes(gateMode()) ? 'Über den Namen suchen' : 'Zur Liste', 'gate-search', { ic: ['ticket', 'give'].includes(gateMode()) ? 'search' : 'list', cls: 'sm' })
const SAYS = {
  twice: (r) => `<p>Seit ${clock(r.was.at)} Uhr drin, eingecheckt ${r.was.dev === 'von Hand' ? 'von Hand' : `an ${r.was.dev}`}.</p>`,
  gone: () => '<p>Das Geld ist zurück oder die Bestellung storniert. Bitte zur Orga schicken.</p>',
  none: () => `<p>Diesen Code kennen wir nicht. Vielleicht ist es ein altes Ticket oder ein ungültiger QR-Code.</p>${goSearch()}`,
  seat: () => '<p>Damit geht es nur in den Bus. Für den Einlass braucht es den QR-Code vom Festivalticket.</p>',
  aboard: (r) => `<p>Eingestiegen um ${clock(r.was.at)} Uhr.</p>`,
  other: (r) => `<p>Gebucht ist ${TRIPS[r.who.p].way}, ${wday(TRIPS[r.who.p].at)}, ${clock(TRIPS[r.who.p].at)} Uhr.</p>`,
  noseat: () => '<p>Das ist ein Festivalticket. Der Shuttleplatz hat einen eigenen QR-Code.</p>',
  order: (r) => `<p>${thingText(r.goods.things.filter((x) => !x.out))}</p>${giveBtn(r.goods, 'pri')}`,
  gave: (r) => `<p>${thingText(r.goods.things)}</p>`,
  had: (r) => `<p>${thingText(r.goods.things)}, ausgegeben um ${clock(r.goods.things[0].out.at)} Uhr.</p>`,
  nothing: () => '<p>Zu diesem Ticket ist nichts vorbestellt.</p>',
  shift: () => '<p>Ist in der Liste eingetragen.</p>',
  wrong: (r) => `<p>${r.who.shift ? `Gehört zu: ${shiftText(r.who.shift)}` : 'Hat ein Ticket ohne Schicht.'}</p>`,
}
const verdict = () => {
  const g = UI.gate
  if (g.net !== 'ok') { const [tone, ic, title, text] = NET[g.net]; return `<div class="verdict t-${tone}" role="alert"><h3 style="font-size:20px">${icon(ic)}${title}</h3><p>${text}</p>${g.net === 'cam' ? goSearch() : ''}</div>` }
  const r = g.result?.mode === gateMode() ? g.result : null
  if (!r) return `<div class="verdict t-mute" role="status"><h3 style="font-size:20px">${icon('scan-line')}Bereit</h3><p class="dim">${MODES[gateMode()].ready}</p></div>`
  const [tone, ic, label] = VERDICT[r.k]
  return `<div class="verdict t-${tone}" role="alert"><h3>${icon(ic)}${label}</h3>${r.who ? `<p><b>${esc(r.who.first)}</b>, ${esc(P[r.who.p].name)}</p>` : ''}${SAYS[r.k]?.(r) || ''}</div>`
}
const qr = () => { let s = 7; return join(Array.from({ length: 121 }), (_, i) => { const [x, y] = [i % 11, Math.floor(i / 11)]; const eye = (a, b) => x >= a && x < a + 3 && y >= b && y < b + 3; s = (s * 16807) % 2147483647; const on = eye(0, 0) || eye(8, 0) || eye(0, 8) ? !((x === 1 || x === 9) && (y === 1 || y === 9)) : s % 2; return `<i class="${on ? '' : 'w'}"></i>` }) }
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9äöüß]/g, '')
const LEAST = 3
// Enough to tell two people apart, and no more
const brief = (g) => `${esc(g.first)} ${esc(g.name.split(' ').at(-1)[0])}.`
const gateHits = (q) => (g) => [g.name, g.name.split(' ').reverse().join(''), g.code, g.ref].some((x) => plain(x).includes(q))
const ticketHit = (g) => `<div>${avatar(g.name)}<div class="grow"><b>${brief(g)}</b><span>${esc(P[g.p].name)}${g.in ? `, seit ${clock(g.in.at)} Uhr` : ''}</span></div>${g.s !== 'ok' ? pill(...VERDICT.gone.slice(0, 2), 'storniert') : g.in ? pill('ok', 'check', 'drin') : btn('Einchecken', 'gate-in', { cls: 'sm pri', arg: g.code, off: UI.gate.net === 'off' })}</div>`
const goodsHit = (g) => `<div>${avatar(g.who.name)}<div class="grow"><b>${brief(g.who)}</b><span>${thingText(g.things)}</span></div>${allOut(g) ? pill('ok', 'check', 'abgeholt') : giveBtn(g)}</div>`
const gateSearch = () => {
  const q = plain(UI.gate.q)
  const give = gateMode() === 'give'
  if (q.length < LEAST) return '<div class="dim">Mindestens drei Buchstaben oder Ziffern.</div>'
  const hits = give ? GOODS.filter((g) => gateHits(q)(g.who)) : GATE.filter(gateHits(q))
  if (!hits.length) return `<div class="dim">Niemand gefunden. Prüf die Schreibweise oder nimm den Code unter dem QR-Code. ${give ? 'Hier stehen nur Leute, die etwas vorbestellt haben.' : 'Wer noch nicht bezahlt hat, hat kein Ticket und steht nicht hier.'}</div>`
  return `${join(hits.slice(0, 5), give ? goodsHit : ticketHit)}${hits.length > 5 ? `<div class="dim">Und ${hits.length - 5} weitere. Tipp mehr vom Namen ein.</div>` : ''}`
}
const searchCard = (title) => `<section class="card"><header><h2>${title}</h2></header><div class="pad" style="padding-bottom:6px"><label class="find">${icon('search')}<span class="sr">Name oder Code</span><input type="search" id="gate-q" data-in="gate-q" value="${esc(UI.gate.q)}" placeholder="Name oder Code vom Ticket" autocomplete="off"></label></div><div class="rows" id="gate-hits">${gateSearch()}</div></section>`
const ODD = ['twice', 'gone', 'none', 'seat']
const logRow = (l) => `<div>${chip(VERDICT[l.k][1], VERDICT[l.k][0])}<div class="grow"><b>${l.who ? esc(l.who.first) : 'Unbekannter Code'}</b><span>${l.things ? thingText(l.things) : VERDICT[l.k][2]} · ${l.dev}</span></div>${l.k === 'gave' ? btn('Rückgängig', 'give-undo', { cls: 'sm', arg: l.who.code }) : l.dev === 'von Hand' && l.who.in ? btn('Rückgängig', 'gate-undo', { cls: 'sm', arg: l.who.code }) : ''}<span class="dim num small">${clock(l.at)}</span></div>`
const logOf = (mode) => UI.gate.log.filter((l) => l.mode === mode)
const logCard = (title, log) => `<section class="card"><header><h2>${title}</h2></header><div class="rows" style="margin-top:8px">${join(log.slice(0, 7), logRow) || '<div class="dim">Noch keine.</div>'}</div></section>`
const shareRow = (label, color, a, b) => `<div><div class="grow"><div class="flex sp"><b>${label}</b><span class="num" style="color:var(--ink)">${a} von ${b}</span></div><div style="margin-top:6px">${meter([[(a / (b || 1)) * 100, color]], `${a} von ${b}`)}</div></div></div>`
const gateSide = () => {
  const n = VALID.filter((x) => x.in).length
  const log = logOf('ticket').slice(0, 20)
  return `<div class="grid g2"><section class="card kpi"><div class="t">${chip('door-open', 'ok')}Eingecheckt</div><div class="v">${n} <small>von ${VALID.length}</small></div><div style="margin:4px 0 2px">${meter([[(n / VALID.length) * 100, 'var(--ok)']], `${n} von ${VALID.length}`)}</div><div class="s">${VALID.length - n} fehlen noch</div></section>
    <section class="card kpi"><div class="t">${chip('triangle-alert', 'warn')}Auffällige Scans</div><div class="v">${log.filter((l) => ODD.includes(l.k)).length} <small>von den letzten ${log.length}</small></div><div class="s">Doppelt, storniert oder unbekannt</div></section></div>
    ${searchCard('Ohne QR-Code einchecken')}
    <div class="grid g2" style="align-items:start">${logCard('Letzte Scans', log)}
    <section class="card"><header><h2>Nach Ticket</h2></header><div class="rows" style="margin-top:8px">${join(['fest', 'fr', 'sa', 'mittel', 'artist'], (k) => { const mine = VALID.filter((x) => x.p === k); return shareRow(esc(P[k].name), P[k].color, mine.filter((x) => x.in).length, mine.length) })}</div></section></div>`
}
const rideSide = () => {
  const { ride, net } = UI.gate
  const mine = RIDES.filter((x) => x.p === ride && x.s === 'ok').sort(byName)
  const late = mine.filter((x) => !x.in)
  const n = mine.length - late.length
  return `<section class="card pad form">${select('gate-ride', 'Welche Fahrt', Object.entries(TRIPS).map(([k, x]) => [k, `${x.way}, ${wday(x.at)}, ${clock(x.at)} Uhr`]), { value: ride, attr: 'data-on="gate-ride"' })}</section>
  <section class="card kpi"><div class="t">${chip('bus', late.length ? 'info' : 'ok')}Im Bus</div><div class="v">${n} <small>von ${mine.length}</small></div><div style="margin:4px 0 2px">${meter([[(n / (mine.length || 1)) * 100, 'var(--ok)']], `${n} von ${mine.length}`)}</div><div class="s">Abfahrt um ${clock(TRIPS[ride].at)} Uhr</div></section>
  <div class="grid g2" style="align-items:start"><section class="card" id="missing"><header><h2>Wer noch fehlt</h2><span class="sub">${late.length ? 'Ohne QR-Code hakst du die Leute hier ab.' : ''}</span></header>${late.length ? `<div class="rows" style="margin-top:8px">${join(late, (g) => `<div>${avatar(g.name)}<div class="grow"><b>${brief(g)}</b></div>${btn('Eingestiegen', 'gate-in', { cls: 'sm', arg: g.code, off: net === 'off' })}</div>`)}</div>` : none('circle-check', mine.length ? 'Alle sind da' : 'Niemand hat diese Fahrt gebucht', mine.length ? 'Der Bus kann los.' : '')}</section>${logCard('Zuletzt gescannt', logOf('ride').filter((l) => !l.who || l.k !== 'board' || l.who.p === ride))}</div>`
}
const giveSide = () => {
  const open = GOODS.filter((g) => !allOut(g)).length
  const row = (p, ic) => { const all = GOODS.flatMap((g) => g.things.filter((x) => x.p === p)); const [a, b] = [sum(all.filter((x) => x.out), (x) => x.n), sum(all, (x) => x.n)]; return `<section class="card kpi"><div class="t"><span class="chip" style="--tone:${P[p].color}">${icon(ic)}</span>${esc(P[p].name)}</div><div class="v">${a} <small>von ${b}</small></div><div style="margin:4px 0 2px">${meter([[(a / (b || 1)) * 100, P[p].color]], `${a} von ${b}`)}</div><div class="s">${b - a} noch auszugeben</div></section>` }
  return `<div class="grid g2">${row('shirt', 'shirt')}${row('token', 'coins')}</div>${searchCard('Ohne QR-Code ausgeben')}${logCard(`Zuletzt ausgegeben, ${open} Leute fehlen noch`, logOf('give'))}`
}
const shiftSide = () => {
  const s = gateShift()
  if (!s) return `<section class="card">${none('calendar-clock', 'Heute keine Schichten', 'In deinem Gewerk ist an diesem Tag nichts eingeteilt.')}</section>`
  const firm = s.people.filter((p) => FIRM.includes(p.state))
  const here = firm.filter((p) => p.state === 'completed').length
  return `<section class="card pad form">${field('gate-shift', 'Welche Schicht', `<select class="inp" id="gate-shift" data-on="gate-shift">${join(TEAMS.filter((t) => gateShifts().some((x) => x.team === t.id)), (t) => `<optgroup label="${esc(t.name)}">${options(gateShifts().filter((x) => x.team === t.id).map((x) => [x.id, `${x.name}, ${span(x)}`]), s.id)}</optgroup>`)}</select>`, 'Vorgewählt ist die Schicht, die gerade läuft oder als nächste beginnt.')}</section>
  <section class="card"><header><h2>${esc(s.name)}, ${span(s)}</h2><span class="sub">${here} von ${firm.length} sind da</span></header><div class="pad" style="padding-bottom:4px">${meter([[(here / (firm.length || 1)) * 100, 'var(--ok)']], `${here} von ${firm.length} sind da`)}</div><div class="rows" id="roster">${roster(s)}</div></section>`
}
const SIDES = { ticket: gateSide, ride: rideSide, give: giveSide, shift: shiftSide }
PAGES['admin-einlass'] = {
  title: 'Einlass', group: 'Festival', icon: 'scan-line', roles: ['checkin', 'shift_lead'],
  state: 'Planned (Phase 9). Handing out shirts and drink tokens comes with their presale (Phase 10, items 7 and 8). Scanning at the shuttle is only a proposal, it is not in the plan yet.',
  needs: 'One request per scan that answers first name, product and verdict, a log of all scans, search by name, undo, and attendance per shift. For the bus the same per ride, for the pickup what was ordered. Shirt sizes are not in the plan yet.',
  empty: ['scan-line', 'Noch gibt es keine Tickets', 'Sobald das erste verkauft ist, kannst du es hier scannen.'],
  render() {
    const g = UI.gate
    const mode = gateMode()
    const m = MODES[mode]
    const trip = TRIPS[g.ride]
    return `${head(m.tab, m.intro)}
    ${gateModes().length > 1 ? `<div style="margin-bottom:14px">${seg('gate-mode', gateModes().map((k) => [k, MODES[k].tab]), mode, 'Was gescannt wird')}</div>` : ''}
    ${banner('info', 'eye', `<p><b>Vorschau vom Festival:</b> So sieht die Seite am ${mode === 'ride' ? `${longDay(trip.at)}, acht Minuten vor der Abfahrt` : 'Donnerstag, 12. August, um 15:26 Uhr'} aus. Mit den Knöpfen unter dem Handy probierst du die Ergebnisse aus.</p>`)}
    <div class="gate mt"><div><div class="phone"><div class="ptop"><b class="b">${mode === 'shift' ? esc(gateShift()?.name || 'Schicht') : m.dev}</b>${g.net === 'off' ? pill('bad', 'x', 'kein Netz') : pill('ok', 'check', 'verbunden')}</div>
      <div class="view">${g.net === 'cam' ? `<span class="faint">${icon('camera')}</span>` : `<div class="qr" aria-hidden="true">${qr()}</div><div class="frame"></div>`}</div>${verdict()}</div>
      <div class="try"><span class="dim small">Zum Ausprobieren: ein Scan</span><div class="flex wrapx">${join(m.tries, ([k, t]) => btn(t, 'scan', { cls: 'sm', arg: k, off: g.net !== 'ok' }))}</div><span class="dim small">oder ein Problem</span>${seg('gate-net', [['ok', 'Alles gut'], ['off', 'Kein Netz'], ['cam', 'Kamera gesperrt']], g.net, 'Problem')}</div></div>
    <div class="stack-v">${SIDES[mode]()}</div></div>`
  },
}
ACT['gate-mode'] = (m) => { Object.assign(UI.gate, { mode: m, result: null, q: '' }); redraw() }
ACT['gate-net'] = (v) => { UI.gate.net = v; UI.gate.result = null; redraw() }
ACT['gate-shift'] = (id) => { UI.gate.shift = id; UI.gate.result = null; redraw() }
ACT['gate-ride'] = (id) => { UI.gate.ride = id; UI.gate.result = null; redraw() }
ACT['gate-search'] = () => { const el = $('#gate-q') || $('#missing') || $('#roster'); el?.scrollIntoView({ block: 'center' }); if (el?.id === 'gate-q') el.focus() }
const gateNow = () => { const n = ++UI.gate.n; return gateMode() === 'ride' ? new Date(+TRIPS[UI.gate.ride].at - 48e4 + n * 11e3) : new Date(T0 + n * 31e3) }
const gateLog = (entry) => UI.gate.log.unshift({ mode: gateMode(), ...entry })
// Who a scan of each kind could be
const pickOf = (k) => {
  const { n, ride, log } = UI.gate
  const turn = (all) => all[(n * 5) % (all.length || 1)]
  const seats = RIDES.filter((x) => x.s === 'ok')
  return {
    ok: () => VALID.find((x) => !x.in), twice: () => log.find((l) => l.k === 'ok' && l.who.in)?.who || VALID.find((x) => x.in), gone: () => turn(GATE.filter((x) => x.s === 'gone')), seat: () => turn(seats),
    board: () => seats.find((x) => x.p === ride && !x.in), aboard: () => seats.find((x) => x.p === ride && x.in), other: () => turn(seats.filter((x) => x.p !== ride)), noseat: () => turn(VALID),
    order: () => GOODS.find((g) => !allOut(g))?.who, had: () => GOODS.find(allOut)?.who, nothing: () => turn(VALID.filter((x) => !GOODS.some((g) => g.who === x))),
    wrong: () => turn(VALID.filter((x) => x.shift && x.shift !== gateShift()?.id)),
  }[k]()
}
ACT.scan = (k) => {
  const g = UI.gate
  const mode = gateMode()
  const at = gateNow()
  let who = null
  if (k === 'shift') {
    const p = gateShift()?.people.find((x) => x.state === 'booked' && GATE.some((y) => y.code === x.code))
    if (!p) return toast('In dieser Schicht fehlt niemand mehr.')
    who = GATE.find((x) => x.code === p.code)
    p.state = 'completed'
  } else if (k !== 'none') {
    who = pickOf(k)
    if (!who) return toast('Dafür gibt es hier gerade kein Beispiel mehr.')
  }
  g.result = { mode, k, who, was: who?.in, goods: GOODS.find((x) => x.who === who) }
  if (['ok', 'board'].includes(k)) who.in = { at, dev: MODES[mode].dev }
  if (k !== 'order') gateLog({ k, who, at, dev: MODES[mode].dev })
  redraw()
}
ACT['gate-q'] = (v) => { UI.gate.q = v; $('#gate-hits').innerHTML = gateSearch() }
const heldBy = (c) => [...GATE, ...RIDES].find((g) => g.code === c)
ACT['gate-in'] = (c) => {
  const who = heldBy(c)
  const at = gateNow()
  const k = gateMode() === 'ride' ? 'board' : 'ok'
  who.in = { at, dev: 'von Hand' }
  UI.gate.result = { mode: gateMode(), k, who }
  gateLog({ k, who, at, dev: 'von Hand' })
  toast(k === 'ok' ? `${who.first} ist eingecheckt.` : `${who.first} ist im Bus.`)
  redraw()
}
ACT['gate-undo'] = (c) => {
  const who = heldBy(c)
  who.in = null
  UI.gate.log = UI.gate.log.filter((l) => l.who !== who || l.dev !== 'von Hand')
  UI.gate.result = null
  toast(gateMode() === 'ride' ? `${who.first} fehlt wieder im Bus.` : `${who.first} ist wieder draußen.`)
  redraw()
}
ACT.give = (c) => {
  const goods = GOODS.find((g) => g.who.code === c)
  const at = gateNow()
  const things = goods.things.filter((x) => !x.out)
  for (const x of things) x.out = { at, dev: 'Infostand' }
  UI.gate.result = { mode: 'give', k: 'gave', who: goods.who, goods }
  gateLog({ k: 'gave', who: goods.who, things, at, dev: 'Infostand' })
  toast(`Ausgegeben an ${goods.who.first}.`)
  redraw()
}
ACT['give-undo'] = (c) => {
  const i = UI.gate.log.findIndex((l) => l.k === 'gave' && l.who.code === c)
  const [l] = UI.gate.log.splice(i, 1)
  for (const x of l.things) x.out = null
  UI.gate.result = null
  toast(`Bei ${l.who.first} steht es wieder als offen.`)
  redraw()
}

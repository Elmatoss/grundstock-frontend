// Membership applications, expense claims, mails and accounts.

/* ---------- Membership applications ---------- */
UI.member = 'v1'
const memberDetail = (m) => `<header>${avatar(m.name)}<div style="flex:1"><h2 style="font-size:17px">${esc(m.name)}</h2><span class="dim small" style="overflow-wrap:anywhere">${esc(m.email)}</span></div>${state(MEMBER, m.status)}</header>
  <div class="pad"><p style="font-size:16px;line-height:1.6;max-width:60ch">${esc(m.text)}</p>
  <dl class="kv mt2"><dt>Adresse</dt><dd>${esc(m.street)}, ${esc(m.city)}</dd><dt>Geburtsdatum</dt><dd class="num">${m.born}</dd><dt>Lastschrift</dt><dd class="num">${m.iban}</dd><dt>Beantragt am</dt><dd>${stamp(m.created)}</dd><dt>E-Mail bestätigt</dt><dd>ja</dd>${m.on ? `<dt>Vorstandsbeschluss</dt><dd class="num">${date(m.on)}</dd>` : ''}${m.status === 'accepted' ? `<dt>Exportiert</dt><dd>${m.exported ? 'ja' : 'noch nicht'}</dd>` : ''}</dl>
  ${m.status === 'new' ? `<div class="flex wrapx mt2" style="border-top:1px solid var(--line);padding-top:16px">${btn('Aufnehmen', 'member-set', { cls: 'pri', ic: 'check', arg: `${m.id}:accepted` })}${btn('Ablehnen', 'member-set', { arg: `${m.id}:declined` })}</div>` : ''}</div>`
for (const m of MEMBERS) if (m.status !== 'new') m.on = new Date(+m.created + 2 * 864e5)
PAGES['admin-mitglieder'] = {
  title: 'Mitgliedsanträge', group: 'Verein', icon: 'id-card', always: true, roles: ['board'], can: () => !!me().board, badge: () => fresh(MEMBERS),
  state: 'Planned (Phase 10, item 1). The Vorstand still decides which fields the form has and whether it decides here or by mail.',
  needs: 'Applications with their answers, accept and decline with a mail, an export of the accepted ones, and the permission for the Vorstand that is given out under Konten.',
  empty: ['id-card', 'Noch keine Anträge', 'Sobald jemand auf der Website einen Mitgliedsantrag ausfüllt, steht er hier.'],
  render() {
    const m = MEMBERS.find((x) => x.id === UI.member) || MEMBERS[0]
    const n = MEMBERS.filter((x) => x.status === 'accepted' && !x.exported).length
    return `${head('Mitgliedsanträge', 'Wer beim Neuen Brett e.V. Mitglied werden möchte. Der Vorstand entscheidet, hier steht das Ergebnis. Die Person bekommt in jedem Fall eine Mail.', btn(`Aufgenommene exportieren (${n})`, 'member-export', { ic: 'download', off: !n }))}
    <div class="grid g12"><section class="card" style="overflow:hidden">${masterList(MEMBERS, m.id, 'member', MEMBER, (x) => short(x.created))}</section><section class="card" id="detail" tabindex="-1">${memberDetail(m)}</section></div>
    <p class="note">Beiträge und die Mitgliederliste führt der Verein weiter in seiner Vereinssoftware. Der Export ist dafür gedacht.</p>`
  },
}
ACT.member = (id) => { UI.member = id; showDetail() }
ACT['member-set'] = (arg) => {
  const [id, to] = arg.split(':')
  const m = MEMBERS.find((x) => x.id === id)
  const yes = to === 'accepted'
  openDlg({
    title: yes ? `${esc(m.name)} aufnehmen?` : `Antrag von ${esc(m.name)} ablehnen?`, intro: 'Die Person bekommt gleich eine Mail. Das lässt sich nicht rückgängig machen.', bad: !yes, okLabel: yes ? 'Aufnehmen' : 'Ablehnen',
    no: ['Nichts geändert: Jemand anderes hat diesen Antrag gerade schon entschieden.'],
    body: `<div class="form">${input('mb-on', 'Wann hat der Vorstand entschieden?', { type: 'date', req: 1, value: iso(NOW) })}${yes ? '' : area('mb-why', 'Begründung für die Mail', { hint: 'Freiwillig' })}</div>`,
    ok(v) {
      if (!v.get('mb-on')) return refuse('Der Tag fehlt noch.', 'mb-on')
      if (day0(v.get('mb-on')) > NOW) return refuse('Dieser Tag kommt erst noch.', 'mb-on')
      Object.assign(m, { status: to, on: day0(v.get('mb-on')) })
      toast(yes ? `${m.name} ist aufgenommen, die Mail ist unterwegs.` : 'Die Absage ist verschickt.')
      redraw()
    },
  })
}
ACT['member-export'] = () => { for (const m of MEMBERS) if (m.status === 'accepted') m.exported = true; toast('mitglieder-2027.csv würde jetzt heruntergeladen.'); redraw() }

/* ---------- Expense claims ---------- */
const LIMIT = 25000
const RATE = 30
const claimOf = (id) => CLAIMS.find((c) => c.id === id)
const claimsOf = (...s) => CLAIMS.filter((c) => s.includes(c.status))
const vatOf = (c) => sum(c.vat, ([, v]) => v)
const total = (rows) => eur(sum(rows, (c) => c.gross), true)
const nOf = (rows) => `${rows.length} ${rows.length === 1 ? 'Auslage' : 'Auslagen'}`
// The history of every claim. Nobody ever decides on their own.
{
  const byKm = CLAIMS.filter((c) => c.km)
  byKm.find((c) => c.status === 'submitted').waive = true
  byKm.find((c) => c.status === 'donated').waive = true
  for (const c of byKm) c.trip = ['Regensburg', 'Vilswörth']
  for (const c of CLAIMS) {
    const other = c.name === 'Magda Lindner' ? 'Louis' : 'Magda Lindner'
    const later = (h) => new Date(+c.submitted + h * 36e5)
    c.log = [[c.submitted, 'warn', 'Eingereicht', c.name]]
    if (c.status === 'withdrawn') c.log.push([later(3), 'mute', 'Zurückgezogen', c.name])
    if (c.status === 'needs_info') c.log.push([later(25), 'info', 'Rückfrage', 'Louis', 'Auf dem Foto fehlt die untere Hälfte. Kannst du es noch einmal hochladen?'])
    if (c.status === 'rejected') c.log.push([later(20), 'mute', 'Abgelehnt', 'Louis', 'Getränke auf der Fahrt zahlt der Verein nicht.'])
    if (c.no) c.log.push([later(22), 'ok', `Freigegeben als ${c.no}`, other, c.km ? 'Strecke passt.' : 'Beleg ist vollständig.'])
    if (c.status === 'donated') c.log.push([later(22), 'ok', 'Verzichtet, als Spende gebucht', 'System'])
    const b = BATCHES.find((x) => x.claims.includes(c.id))
    if (b) c.log.push([b.created, 'info', `In Auszahlung ${b.id}`, b.by])
    if (b?.on) c.log.push([b.on, 'ok', 'Ausgezahlt', b.by])
  }
}
const record = (c, tone, what, text) => c.log.push([NOW, tone, what, me().name, text])
const waits = (c) => Math.floor((NOW - c.submitted) / 864e5)
const mine = () => CLAIMS.filter((c) => c.name === me().name)
const ledTeams = () => TEAMS.filter((t) => !t.archived && t.leads.includes(me().name))
// Only what someone can still act on counts in the badge: open questions for the crew, new claims for finance
const claimBadge = () => mine().filter((c) => c.status === 'needs_info').length + (finance() ? claimsOf('submitted').filter((c) => c.name !== me().name).length : 0)
const claimTabs = (now) => {
  const all = [['admin-auslagen', 'Meine Auslagen', mine().filter((c) => c.status === 'needs_info').length], ...(ledTeams().length ? [['admin-auslagen-gewerk', 'Mein Gewerk']] : []), ...(finance() ? [['admin-auslagen-pruefen', 'Prüfen', claimsOf('submitted').length], ['admin-auslagen-auszahlungen', 'Auszahlungen', BATCHES.filter((b) => b.state === 'open').length]] : [])]
  return all.length > 1 ? tabs(all, now, 'Auslagen') : ''
}
const CREW = ['shift_lead', 'crew', 'checkin', 'finance']
const claimBox = (tone, ic, label, rows, more = nOf(rows)) => `<div class="card kpi"><div class="t">${chip(ic, tone)}${label}</div><div class="v">${total(rows)}</div><div class="s">${more}</div></div>`
const claimCol = {
  who: { h: 'Eingereicht', sort: (c) => +c.submitted, f: (c) => `<div class="flex">${avatar(c.name)}${two(`<b class="b">${esc(c.name)}</b>`, short(c.submitted))}</div>` },
  what: (mode) => ({ h: 'Wofür', f: (c) => two(`<button type="button" class="link" style="text-align:left" data-act="claim" data-arg="${c.id}:${mode}">${esc(c.purpose || 'Noch ohne Zweck')}</button>`, c.km ? `${c.km} km, eigenes Auto` : `${esc(c.vendor)} · ${esc(c.category)}`) }),
  team: { h: 'Gewerk', sort: (c) => c.team, f: (c) => teamTag(c.team) },
  no: { h: 'Beleg', f: (c) => (c.no ? `<span class="num">${c.no}</span>` : '<span class="faint">erst mit Freigabe</span>') },
  state: { h: 'Stand', sort: (c) => c.status, f: (c) => `${state(CLAIM, c.status)}${c.waive && !['donated', 'rejected'].includes(c.status) ? under('verzichtet auf das Geld') : ''}` },
  sum: { h: 'Betrag', r: 1, sort: (c) => c.gross, f: (c) => `<b>${eur(c.gross, true)}</b>` },
}
const newClaim = () => btn('Auslage einreichen', 'claim-new', { ic: 'plus', cls: 'pri' })

PAGES['admin-auslagen'] = {
  title: 'Auslagen', group: 'Verein', icon: 'receipt-euro', always: true, roles: CREW, badge: claimBadge,
  state: 'Planned (Phase 10, item 2): the form and a list with an export come first. Checking, payouts and budgets are the full design (expenses.md).',
  needs: 'File storage for receipts (D21), the IBAN in the profile, and claims with a history. Finance is a permission of its own (D17).',
  empty: ['receipt-euro', 'Du hast noch nichts eingereicht', 'Hast du etwas für den Verein bezahlt? Foto vom Beleg, Betrag, fertig.', newClaim],
  render() {
    const all = mine()
    const open = all.filter((c) => c.status === 'needs_info')
    const cols = [claimCol.what('mine'), claimCol.team, { h: 'Eingereicht', f: (c) => (c.status === 'draft' ? '' : `<span class="num">${short(c.submitted)}</span>`) }, claimCol.state, claimCol.sum]
    return `${head('Auslagen', 'Was du für den Verein bezahlt hast. Eingereicht ist es in zwei Minuten, das Geld kommt auf dein Konto.', newClaim())}${claimTabs('admin-auslagen')}
    ${join(open, (c) => `${banner('info', 'message-circle-question-mark', `<p><b>Rückfrage zu „${esc(c.purpose)}“:</b> ${esc(c.log.at(-1)[4])}</p>`, btn('Antworten', 'claim', { cls: 'sm', arg: `${c.id}:mine` }))}<div class="mt"></div>`)}
    <section class="card">${all.length ? table(cols, all, { off: (c) => ['rejected', 'withdrawn'].includes(c.status) }) : `${none('receipt-euro', 'Du hast noch nichts eingereicht', 'Hast du etwas für den Verein bezahlt? Foto vom Beleg, Betrag, fertig.')}`}</section>
    <p class="note">Du bekommst bei jeder Änderung eine Mail. Fragen bleiben sieben Tage offen, dann erinnern wir dich.</p>`
  },
}
PAGES['admin-auslagen-gewerk'] = {
  title: 'Auslagen im Gewerk', parent: 'admin-auslagen', always: true, roles: CREW, can: () => ledTeams().length > 0,
  state: 'Planned (Phase 10, item 2, full design).', needs: 'Claims by Gewerk without the IBANs, and a budget per Gewerk and year.',
  render: () => `${head('Auslagen', 'Was für dein Gewerk ausgegeben wurde. Kontodaten siehst du hier nicht, und entscheiden tut der Kassenwart oder die Kassenwartin.', newClaim())}${claimTabs('admin-auslagen-gewerk')}
  <div class="stack-v">${join(ledTeams(), (t) => {
    const rows = CLAIMS.filter((c) => c.team === t.id && !['draft', 'withdrawn'].includes(c.status))
    const spent = sum(rows.filter((c) => SPENT.includes(c.status)), (c) => c.gross)
    const budget = PLANS[t.id]?.budget || 0
    return `<section class="card"><header><span class="chip" style="--tone:${t.color}">${icon(t.icon)}</span><h2>${esc(t.name)}</h2><span class="sub">${eur(spent, true)}${budget ? ` von ${eur(budget)} Budget` : ', noch ohne Budget'}</span></header>${budget ? `<div class="pad" style="padding-bottom:6px">${meter([[Math.min(100, (spent / budget) * 100), t.color]], `${eur(spent)} von ${eur(budget)}`)}</div>` : ''}${rows.length ? table([claimCol.who, claimCol.what('team'), claimCol.state, claimCol.sum], rows) : none('receipt-euro', 'Noch keine Auslagen', '')}</section>`
  })}</div>`,
}
PAGES['admin-auslagen-pruefen'] = {
  title: 'Auslagen prüfen', parent: 'admin-auslagen', always: true, roles: CREW, can: finance,
  state: 'Planned (Phase 10, item 2, full design). The first version is this list with the export.', needs: 'The finance permission with two-factor login, decisions with comments, and receipt numbers without gaps.',
  empty: ['receipt-euro', 'Nichts zu prüfen', 'Sobald jemand aus der Crew etwas einreicht, steht es hier.'],
  render: () => `${head('Auslagen', 'Prüfen, nachfragen, freigeben. Das Älteste steht oben. Über die eigenen Auslagen entscheidet immer jemand anderes.', btn('Export', 'claim-export', { ic: 'download' }))}${claimTabs('admin-auslagen-pruefen')}
  <div class="grid g4 kpis" style="margin-bottom:14px">${claimBox('warn', 'circle-alert', 'Zu prüfen', claimsOf('submitted'))}${claimBox('info', 'message-circle-question-mark', 'Rückfrage offen', claimsOf('needs_info'))}${claimBox('vio', 'check', 'Freigegeben', claimsOf('approved'))}${claimBox('ok', 'banknote', 'Ausgezahlt 2027', claimsOf('paid'))}</div>
  ${list('l-claims', { rows: () => CLAIMS.filter((c) => c.status !== 'draft').sort((a, b) => a.submitted - b.submitted), cols: [{ ...claimCol.who, f: (c) => `${claimCol.who.f(c)}${c.status === 'submitted' && waits(c) >= 7 ? under(`<span class="t-warn tone">wartet seit ${waits(c)} Tagen</span>`) : ''}` }, claimCol.what('check'), claimCol.team, claimCol.no, claimCol.state, claimCol.sum], off: (c) => ['rejected', 'withdrawn'].includes(c.status), search: 'Name, Zweck oder Belegnummer', text: (c) => `${c.name} ${c.purpose} ${c.vendor} ${c.no || ''} ${team(c.team).name}`, icon: 'receipt-euro', filters: [['check', 'Zu prüfen', (c) => c.status === 'submitted'], ['ask', 'Rückfrage offen', (c) => c.status === 'needs_info'], ['pay', 'Geld steht aus', (c) => ['approved', 'in_payout'].includes(c.status)], ['done', 'Erledigt', (c) => ['paid', 'donated', 'rejected', 'withdrawn'].includes(c.status)], ['all', 'Alle', () => true]] })}
  <p class="note">Geprüft und ausgezahlt wird nur mit Zwei-Faktor-Anmeldung.</p>`,
  after: () => drawList('l-claims'),
}
const BATCH = { open: ['info', 'landmark', 'bei der Bank'], paid: ['ok', 'check', 'ausgeführt'], cancelled: ['bad', 'circle-x', 'von der Bank abgelehnt'] }
const batchCard = (b) => {
  const rows = b.claims.map(claimOf)
  return `<section class="card"><header><h2 class="num">${b.id}</h2>${state(BATCH, b.state)}<div class="r"><b class="num" style="font-size:18px">${total(rows)}</b></div><span class="sub">Angelegt am ${date(b.created)} von ${esc(b.by)}${b.on ? `, ausgeführt am ${date(b.on)}` : ''}</span></header>
  <div class="rows" style="margin-top:8px">${join(rows, (c) => `<div>${avatar(c.name)}<div class="grow"><b>${esc(c.name)}</b><span class="num">${c.no} · ${c.iban}</span></div>${b.state !== 'cancelled' && b.back?.includes(c.id) ? pill('bad', 'undo-2', 'kam zurück') : b.state === 'paid' ? btn('Kam zurück', 'claim-bounce', { cls: 'sm', arg: `${b.id}:${c.id}` }) : ''}<b class="num">${eur(c.gross, true)}</b></div>`)}</div>
  ${b.state === 'open' ? `<div class="pad flex wrapx" style="border-top:1px solid var(--line)">${btn('SEPA-Datei', 'toast', { ic: 'download', arg: `${b.id}.xml würde jetzt heruntergeladen.` })}<span style="flex:1"></span>${btn('Bank hat abgelehnt', 'batch-back', { cls: 'bad', arg: b.id })}${btn('Ist ausgeführt', 'batch-done', { cls: 'pri', ic: 'check', arg: b.id })}</div>` : ''}</section>`
}
PAGES['admin-auslagen-auszahlungen'] = {
  title: 'Auszahlungen', parent: 'admin-auslagen', always: true, roles: CREW, can: finance,
  state: 'Later (expenses.md): the first version only exports the list.', needs: 'Batches, a SEPA file (pain.001) that GLS Bank accepts, and mails when money is on its way or came back.',
  empty: ['landmark', 'Noch keine Auszahlungen', 'Sobald eine Auslage freigegeben ist, kannst du sie hier zurückzahlen.'],
  render() {
    const ready = claimsOf('approved')
    return `${head('Auslagen', 'Freigegebene Auslagen in einer Sammelüberweisung zurückzahlen.')}${claimTabs('admin-auslagen-auszahlungen')}
    <section class="card"><header><h2>Freigegeben</h2><div class="r">${btn('Auszahlung anlegen', 'payout', { cls: 'pri', ic: 'landmark', off: !ready.length })}</div><span class="sub">${ready.length ? `${nOf(ready)} über ${total(ready)} warten aufs Geld.` : 'Gerade wartet niemand auf Geld.'}</span></header>${ready.length ? `<div style="margin-top:8px">${table([claimCol.who, claimCol.what('pay'), claimCol.no, claimCol.sum], ready)}</div>` : '<div class="pad"></div>'}</section>
    <h2 style="font-size:18px;font-weight:600;margin:26px 0 12px">Sammelüberweisungen</h2><div class="stack-v">${join(BATCHES, batchCard)}</div>`
  },
}
const receipt = (c) => (c.km ? `<div class="receipt"><h4>Fahrtkosten</h4><div><span>Von</span><span>${esc(c.trip[0])}</span></div><div><span>Nach</span><span>${esc(c.trip[1])}</span></div><hr><div><span>${c.km} km × ${eur(RATE, true)}</span><b>${eur(c.gross, true)}</b></div></div>` : `<div class="receipt"><h4>${esc(c.vendor)}</h4><div><span>Datum</span><span>${date(c.spent)}</span></div><hr><div><span>${esc(c.category)}</span><span>${eur(c.gross - vatOf(c), true)}</span></div>${join(c.vat, ([r, v]) => `<div><span>MwSt. ${r} %</span><span>${eur(v, true)}</span></div>`)}<hr><div><b>Summe EUR</b><b>${eur(c.gross, true)}</b></div></div>`)
const twinOf = (c) => CLAIMS.find((x) => x !== c && !c.km && x.vendor === c.vendor && x.gross === c.gross && !['draft', 'withdrawn', 'rejected'].includes(x.status))
// `mode` says who looks: the person themselves, a lead, or finance checking and paying
ACT.claim = (arg) => {
  const [id, mode] = arg.split(':')
  const c = claimOf(id)
  const own = c.name === me().name
  const big = c.gross > LIMIT
  const decide = mode === 'check' && c.status === 'submitted' && !own
  const answer = mode === 'mine' && c.status === 'needs_info'
  const twin = mode === 'check' && c.status === 'submitted' && twinOf(c)
  if (mode === 'mine' && c.status === 'draft') return ACT['claim-new'](id)
  const notes = [
    mode === 'check' && own && c.status === 'submitted' && banner('info', 'lock', '<p>Das ist deine eigene Auslage. Entscheiden muss jemand anderes.</p>'),
    mode === 'check' && c.status === 'needs_info' && banner('info', 'clock', `<p>Wartet auf eine Antwort von ${esc(c.name)}. Entscheiden kannst du danach.</p>`),
    decide && big && banner('warn', 'users-round', `<p>Über ${eur(LIMIT)}: Es braucht zwei Freigaben von verschiedenen Leuten. Bisher ${c.votes?.length || 0} von 2.</p>`),
    twin && banner('warn', 'copy', `<p><b>Vielleicht doppelt:</b> ${esc(twin.name)} hat denselben Betrag bei ${esc(twin.vendor)} eingereicht, am ${date(twin.submitted)}.</p>`, btn('Ansehen', 'claim', { cls: 'sm', arg: `${twin.id}:check` })),
    c.waive && c.status !== 'donated' && banner('ok', 'gift', '<p>Möchte das Geld nicht zurück. Mit der Freigabe wird es als Spende gebucht.</p>'),
  ].filter(Boolean)
  const money = c.waive ? 'verzichtet, als Spende' : mode === 'team' ? '<span class="dim">sieht nur, wer auszahlt</span>' : `${c.iban}<br><span class="dim">${esc(c.name)}</span>`
  openDlg({
    title: esc(c.purpose), intro: `${esc(c.name)}, eingereicht ${short(c.submitted)}`, sheet: true, wide: true,
    body: `<div class="flex wrapx sp" style="margin-bottom:14px">${state(CLAIM, c.status)}<b class="num" style="font-size:24px;font-weight:600;letter-spacing:-.02em">${eur(c.gross, true)}</b></div>
    ${notes.length ? `<div class="stack-v" style="margin-bottom:16px">${notes.join('')}</div>` : ''}
    <div class="grid g2" style="gap:20px;align-items:start"><div>${receipt(c)}<p class="small dim" style="margin-top:8px">${c.km ? 'Der Satz je Kilometer ist mit dem Einreichen festgehalten.' : 'Nachgebauter Beispielbeleg. Hier liegt später das Foto oder PDF.'}</p></div>
    <div><dl class="kv" style="grid-template-columns:minmax(0,8.5em) minmax(0,1fr)"><dt>Belegnummer</dt><dd class="num">${c.no || 'kommt mit der Freigabe'}</dd><dt>Datum</dt><dd class="num">${date(c.spent)}</dd>${c.km ? '' : `<dt>Geschäft</dt><dd>${esc(c.vendor)}</dd>`}<dt>Gewerk</dt><dd>${teamTag(c.team)}</dd><dt>Kategorie</dt><dd>${esc(c.category)}</dd><dt>Festival</dt><dd>2027</dd>${join(c.vat, ([r, v]) => `<dt>MwSt. ${r} %</dt><dd class="num">${eur(v, true)}</dd>`)}<dt>Netto</dt><dd class="num">${eur(c.gross - vatOf(c), true)}</dd><dt>Auszahlung an</dt><dd class="num">${money}</dd></dl></div></div>
    <h3 style="font-size:15px;font-weight:600;margin:22px 0 10px">Verlauf</h3><ol class="tl">${join([...c.log].reverse(), ([when, tone, what, who, text]) => `<li class="t-${tone}"><b>${what}</b><span>${short(when)}, ${esc(who)}${text ? `: ${esc(text)}` : ''}</span></li>`)}</ol>
    ${decide || answer ? `<div class="form mt2">${area('cl-text', decide ? 'Kommentar' : 'Deine Antwort', { rows: 2, hint: decide ? `Geht mit der Entscheidung an ${esc(c.name)}.` : '' })}${answer && !c.km ? `<div class="f"><label for="cl-file">Neuer Beleg</label><input class="inp" id="cl-file" type="file" multiple accept="image/*,.pdf" style="padding-top:7px"><span class="h">Nur wenn der alte nicht reicht</span></div>` : ''}</div>` : ''}`,
    foot: decide ? `${btn('Ablehnen', 'claim-set', { cls: 'bad', arg: `${id}:rejected` })}${btn('Rückfrage', 'claim-set', { arg: `${id}:needs_info` })}${btn(big && !c.votes ? 'Erste Freigabe' : 'Freigeben', 'claim-set', { cls: 'pri', ic: 'check', arg: `${id}:approved` })}`
      : mode === 'mine' && ['submitted', 'needs_info'].includes(c.status) ? `${btn('Zurückziehen', 'claim-set', { cls: 'bad', arg: `${id}:withdrawn` })}${answer ? btn('Antwort senden', 'claim-set', { cls: 'pri', ic: 'send', arg: `${id}:submitted` }) : ''}`
      : mode === 'pay' && c.status === 'approved' && !own ? btn('Von Hand ausgezahlt', 'claim-set', { ic: 'banknote', arg: `${id}:paid` }) : '',
  })
}
const nextNo = () => `A-2027-${String(CLAIMS.filter((x) => x.no).length + 1).padStart(4, '0')}`
ACT['claim-set'] = (arg) => {
  const [id, to] = arg.split(':')
  const c = claimOf(id)
  const text = $('#cl-text')?.value.trim()
  if (UI.refuse) return refuse(LOST)
  if ($('#cl-text') && to !== 'withdrawn' && !text) return refuse(to === 'submitted' ? 'Schreib bitte einen Satz dazu.' : 'Schreib bitte einen Satz dazu, er geht mit der Entscheidung raus.', 'cl-text')
  if (to === 'approved' && c.gross > LIMIT && c.votes?.includes(me().name)) return refuse('Die zweite Freigabe muss von jemand anderem kommen.')
  if (to === 'approved' && c.gross > LIMIT && !c.votes) {
    c.votes = [me().name]
    record(c, 'ok', 'Erste Freigabe', text)
    toast('Erste Freigabe eingetragen. Eine zweite Person muss noch zustimmen.')
    redraw()
    return ACT.claim(`${id}:check`)
  }
  if (to === 'approved') c.no = nextNo()
  c.status = to === 'approved' && c.waive ? 'donated' : to
  record(c, { approved: 'ok', rejected: 'mute', needs_info: 'info', withdrawn: 'mute', submitted: 'warn', paid: 'ok' }[to], { approved: `Freigegeben als ${c.no}`, rejected: 'Abgelehnt', needs_info: 'Rückfrage', withdrawn: 'Zurückgezogen', submitted: 'Beantwortet', paid: 'Von Hand ausgezahlt' }[to], text)
  if (c.status === 'donated') record(c, 'ok', 'Verzichtet, als Spende gebucht')
  closeDlg()
  toast({ approved: `Freigegeben als ${c.no}.`, needs_info: `Die Rückfrage an ${c.name} ist unterwegs.`, rejected: 'Abgelehnt, die Mail ist unterwegs.', paid: 'Als ausgezahlt eingetragen.', withdrawn: 'Zurückgezogen.', submitted: 'Deine Antwort ist unterwegs.' }[to])
  redraw()
}
ACT.payout = () => {
  const rows = claimsOf('approved')
  openDlg({
    title: 'Auszahlung anlegen', intro: 'Daraus entsteht eine SEPA-Datei mit einer Überweisung je Auslage. Du lädst sie im Onlinebanking hoch und gibst sie dort frei.', okLabel: 'SEPA-Datei erstellen',
    no: ['Nichts angelegt: Eine dieser Auslagen steckt inzwischen in einer anderen Auszahlung.'],
    body: `<div class="card rows">${join(rows, (c) => `<label for="po-${c.id}"><input type="checkbox" id="po-${c.id}" checked data-on="payout-sum" style="width:18px;height:18px;accent-color:var(--amber)"><div class="grow"><b>${esc(c.name)}</b><span class="num">${c.no} · ${c.iban}</span></div><b class="num">${eur(c.gross, true)}</b></label>`)}</div><p class="flex sp mt" id="po-sum"><span class="dim">Zusammen</span><b class="b num" style="font-size:18px">${total(rows)}</b></p>`,
    ok(v) {
      const chosen = rows.filter((c) => v.get(`po-${c.id}`))
      if (!chosen.length) return refuse('Such mindestens eine Auslage aus.')
      const b = { id: `Z-2027-${String(BATCHES.length + 1).padStart(2, '0')}`, created: NOW, by: me().name, state: 'open', claims: chosen.map((c) => c.id) }
      BATCHES.unshift(b)
      for (const c of chosen) { c.status = 'in_payout'; record(c, 'info', `In Auszahlung ${b.id}`) }
      toast(`${b.id}: ${nOf(chosen)} über ${total(chosen)}.`)
      redraw()
    },
  })
}
ACT['payout-sum'] = () => { $('#po-sum b').textContent = total(claimsOf('approved').filter((c) => $(`#po-${c.id}`).checked)) }
const batchOf = (id) => BATCHES.find((b) => b.id === id)
ACT['batch-done'] = (id) => {
  const b = batchOf(id)
  openDlg({
    title: `${b.id} ausgeführt?`, intro: `${nOf(b.claims.map(claimOf))} über ${total(b.claims.map(claimOf))}. Alle bekommen eine Mail, dass ihr Geld unterwegs ist.`, okLabel: 'Als ausgeführt eintragen',
    body: `<div class="form">${input('pd-at', 'Ausgeführt am', { type: 'date', req: 1, value: iso(NOW) })}</div>`,
    ok(v) {
      if (!v.get('pd-at')) return refuse('Der Tag fehlt noch.', 'pd-at')
      const on = day0(v.get('pd-at'))
      if (on > NOW || on < day0(iso(b.created))) return refuse('Der Tag muss zwischen dem Anlegen und heute liegen.', 'pd-at')
      Object.assign(b, { state: 'paid', on })
      for (const c of b.claims.map(claimOf)) { c.status = 'paid'; record(c, 'ok', 'Ausgezahlt') }
      toast('Eingetragen, die Mails sind unterwegs.')
      redraw()
    },
  })
}
const freeAgain = (c, text) => { c.status = 'approved'; record(c, 'bad', 'Zurück auf freigegeben', text) }
ACT['batch-back'] = (id) => {
  const b = batchOf(id)
  openDlg({
    title: `Hat die Bank ${b.id} abgelehnt?`, intro: 'Alle Auslagen darin sind danach wieder freigegeben und können in eine neue Auszahlung. Alle darin bekommen eine Mail mit der Bitte, ihre IBAN zu prüfen.', bad: true, okLabel: 'Ja, zurückholen', cancel: 'Nein',
    ok() { b.state = 'cancelled'; for (const c of b.claims.map(claimOf)) freeAgain(c, `Die Bank hat ${b.id} abgelehnt, bitte die IBAN prüfen.`); toast('Die Auslagen warten wieder auf eine Auszahlung, die Mails sind unterwegs.'); redraw() },
  })
}
ACT['claim-bounce'] = (arg) => {
  const [batch, id] = arg.split(':')
  const c = claimOf(id)
  openDlg({
    title: `Kam das Geld für ${esc(c.name)} zurück?`, intro: `${c.no}, ${eur(c.gross, true)}. Die Auslage ist danach wieder freigegeben. ${esc(c.name)} bekommt eine Mail mit der Bitte, die IBAN zu prüfen.`, okLabel: 'Kam zurück', bad: true,
    ok() { const b = batchOf(batch); (b.back ||= []).push(id); freeAgain(c, 'Die Überweisung kam zurück, bitte die IBAN prüfen.'); toast(`Die Mail an ${c.name} ist unterwegs.`); redraw() },
  })
}
ACT['claim-export'] = () => openDlg({
  title: 'Auslagen exportieren', okLabel: 'Exportieren',
  body: `<div class="form"><div class="grid g2">${input('ex-from', 'Von', { type: 'date', req: 1, value: '2027-01-01' })}${input('ex-to', 'Bis', { type: 'date', req: 1, value: '2027-02-28', hint: 'Es zählt der Tag der Freigabe.' })}</div><div class="grid g2">${select('ex-ed', 'Festival', [['all', 'Alle Kosten'], ['2027', 'Nur Festival 2027'], ['none', 'Nur Kosten ohne Festival']])}${select('ex-kind', 'Was', [['xlsx', 'Liste als Excel-Datei'], ['csv', 'Liste als CSV'], ['zip', 'Alle Belege als ZIP']], { hint: 'Belege heißen im ZIP nach Belegnummer, Datum und Geschäft.' })}</div></div>`,
  ok(v) {
    if (!v.get('ex-from')) return refuse('Der erste Tag fehlt noch.', 'ex-from')
    if (!v.get('ex-to')) return refuse('Der letzte Tag fehlt noch.', 'ex-to')
    if (v.get('ex-to') < v.get('ex-from')) return refuse('Der letzte Tag liegt vor dem ersten.', 'ex-to')
    toast(`auslagen-${v.get('ex-from')}-${v.get('ex-to')}.${v.get('ex-kind')} würde jetzt heruntergeladen.`)
  },
})
// Checks the two check digits of an IBAN
const okIban = (s) => { const x = s.replace(/\s/g, '').toUpperCase(); return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(x) && [...(x.slice(4) + x.slice(0, 4))].reduce((n, ch) => +(String(n) + parseInt(ch, 36)) % 97, 0) === 1 }
const masked = (s) => { const x = s.replace(/\s/g, '').toUpperCase(); return `${x.slice(0, 2)}•• •••• •••• •••• ${x.slice(-4)}` }
const myIban = () => me().iban || mine().find((c) => c.iban)?.iban
const amount = (n) => (n ? String(n / 100).replace('.', ',') : '')
ACT['claim-kind'] = (v) => { $('#cn-receipt').hidden = v === 'km'; $('#cn-trip').hidden = v !== 'km' }
ACT['claim-km'] = (v) => { const n = num(v); $('#cn-km-h').textContent = n > 0 ? `${eur(Math.round(n * RATE), true)}, bei ${eur(RATE, true)} je Kilometer` : `${eur(RATE, true)} je Kilometer` }
ACT['claim-gross'] = (v) => { $('#cn-big').hidden = !(cents(v) > 25000) }
const readClaim = (v) => {
  const km = v.get('cn-kind') === 'km'
  const vat = [[7, cents(v.get('cn-v7') || '0')], [19, cents(v.get('cn-v19') || '0')]].filter(([, n]) => n)
  return { km: km ? num(v.get('cn-km')) : undefined, trip: km ? [v.get('cn-a').trim(), v.get('cn-b').trim()] : undefined, spent: v.get('cn-date') ? day0(v.get('cn-date')) : NOW, team: v.get('cn-team'), category: km ? 'Fahrt' : v.get('cn-cat'), vendor: km ? 'Eigenes Auto' : v.get('cn-shop').trim(), purpose: v.get('cn-for').trim(), gross: km ? Math.round(num(v.get('cn-km')) * RATE) || 0 : cents(v.get('cn-gross')) || 0, vat: km ? [] : vat, waive: v.get('cn-donate') }
}
const saveClaim = (old, next, status) => {
  const c = old || { id: `c${CLAIMS.length + 1}`, name: me().name, email: me().email, log: [], iban: myIban() || '' }
  Object.assign(c, next, { status, submitted: NOW })
  if (!old) CLAIMS.unshift(c)
  if (status === 'submitted') record(c, 'warn', 'Eingereicht')
}
ACT['claim-draft'] = (id) => { const v = new Map([...DLG.querySelectorAll('[id]')].map((el) => [el.id, el.type === 'checkbox' ? el.checked : el.value])); saveClaim(claimOf(id), readClaim(v), 'draft'); closeDlg(); toast('Als Entwurf gespeichert. Nur du siehst ihn.'); location.hash === '#admin-auslagen' ? redraw() : (location.hash = 'admin-auslagen') }
ACT['claim-drop'] = (id) => openDlg({ title: 'Entwurf löschen?', intro: 'Das lässt sich nicht rückgängig machen.', bad: true, okLabel: 'Entwurf löschen', ok() { CLAIMS.splice(CLAIMS.indexOf(claimOf(id)), 1); toast('Der Entwurf ist gelöscht.'); redraw() } })
ACT['claim-new'] = (id) => {
  const c = claimOf(id)
  const km = !!c && 'km' in c && c.km !== undefined
  const known = myIban()
  let warned = false
  openDlg({
    title: c ? 'Entwurf weiter ausfüllen' : 'Auslage einreichen', intro: 'Für alles, was du für den Verein bezahlt hast.', sheet: true, okLabel: 'Einreichen',
    foot: `${c ? btn('Löschen', 'claim-drop', { cls: 'bad', arg: id }) : ''}${btn('Als Entwurf speichern', 'claim-draft', { arg: id })}`,
    body: `<div class="form">${select('cn-kind', 'Was', [['receipt', 'Beleg'], ['km', 'Fahrt mit dem eigenen Auto']], { value: km ? 'km' : 'receipt', attr: 'data-on="claim-kind"' })}
    <div class="grid g2">${input('cn-date', 'Datum', { type: 'date', req: 1, value: iso(c?.spent || NOW) })}${input('cn-for', 'Wofür', { req: 1, value: c?.purpose, ph: 'Schrauben für den Tresen' })}</div>
    <div class="form" id="cn-receipt"${km ? ' hidden' : ''}><div class="f"><label for="cn-file">Foto oder PDF vom Beleg</label><input class="inp" id="cn-file" type="file" multiple accept="image/*,.pdf" style="padding-top:7px"><span class="h">Mehrere Seiten sind möglich. In diesem Entwurf geht es auch ohne.</span></div>
    <div class="grid g2">${input('cn-shop', 'Geschäft', { req: 1, value: km ? '' : c?.vendor })}${input('cn-gross', 'Betrag in Euro', { req: 1, value: km ? '' : amount(c?.gross), attr: 'inputmode="decimal" data-in="claim-gross"' })}</div>
    <div id="cn-big" hidden>${banner('warn', 'file-text', '<p>Über 250 € muss auf dem Beleg der Verein als Empfänger stehen, sonst bekommen wir die Steuer nicht zurück.</p>')}</div>
    <div class="grid g3">${input('cn-v7', 'Davon 7 % MwSt.', { value: amount(c?.vat?.find(([r]) => r === 7)?.[1]), attr: 'inputmode="decimal"' })}${input('cn-v19', 'Davon 19 % MwSt.', { value: amount(c?.vat?.find(([r]) => r === 19)?.[1]), attr: 'inputmode="decimal"' })}${select('cn-cat', 'Kategorie', ['Material', 'Verpflegung', 'Getränke', 'Miete', 'Schulung', 'Sonstiges'].map((x) => [x, x]), { value: c?.category })}</div></div>
    <div class="form" id="cn-trip"${km ? '' : ' hidden'}><div class="grid g3">${input('cn-a', 'Von', { value: c?.trip?.[0], req: 1 })}${input('cn-b', 'Nach', { value: c?.trip?.[1], req: 1 })}${input('cn-km', 'Kilometer, hin und zurück', { value: c?.km || '', req: 1, hint: `${eur(RATE, true)} je Kilometer`, attr: 'inputmode="decimal" data-in="claim-km"' })}</div></div>
    <div class="grid g2">${select('cn-team', 'Gewerk', TEAMS.filter((t) => !t.archived).map((t) => [t.id, t.name]), { value: c?.team || ledTeams()[0]?.id })}${select('cn-ed', 'Festival', [['2027', '2027'], ['', 'Keins, Kosten vom Verein']])}</div>
    ${known ? input('cn-iban', 'Geld zurück an', { value: known, hint: 'Aus deinem Profil. Ändern kannst du die IBAN dort.', ro: 1 }) : `<div class="grid g2">${input('cn-iban', 'IBAN', { req: 1, hint: 'Merken wir uns für das nächste Mal.' })}${input('cn-holder', 'Kontoinhaber:in', { value: me().name, req: 1 })}</div>`}
    <div>${check('cn-donate', 'Ich möchte das Geld nicht zurück und spende es dem Verein.', c?.waive)}${check('cn-true', 'Der Beleg ist echt und wurde nirgends sonst erstattet.', false)}</div></div>`,
    ok(v) {
      const next = readClaim(v)
      if (!v.get('cn-date')) return refuse('Das Datum fehlt noch.', 'cn-date')
      if (next.spent > NOW) return refuse('Dieser Tag kommt erst noch.', 'cn-date')
      if (!next.purpose) return refuse('Wofür war das?', 'cn-for')
      if (next.km !== undefined) {
        if (!next.trip[0]) return refuse('Wo ging es los?', 'cn-a')
        if (!next.trip[1]) return refuse('Wohin ging es?', 'cn-b')
        if (!(next.km > 0)) return refuse('Wie viele Kilometer waren es?', 'cn-km')
      } else {
        if (!next.vendor) return refuse('Das Geschäft fehlt noch.', 'cn-shop')
        if (!next.gross) return refuse('Trag den Betrag so ein: 45 oder 45,50.', 'cn-gross')
        for (const [k, r] of [['cn-v7', 7], ['cn-v19', 19]]) if (v.get(k) && !(cents(v.get(k)) <= (next.gross * r) / (100 + r) + 1)) return refuse(`So viel ${r} % MwSt. kann im Betrag nicht stecken.`, k)
      }
      if (!known && !next.waive) {
        if (!okIban(v.get('cn-iban'))) return refuse('Diese IBAN stimmt nicht. Prüf sie Ziffer für Ziffer.', 'cn-iban')
        if (!v.get('cn-holder').trim()) return refuse('Wem gehört das Konto?', 'cn-holder')
        me().iban = masked(v.get('cn-iban'))
      }
      if (!v.get('cn-true')) return refuse('Bestätige bitte noch, dass der Beleg echt ist.', 'cn-true')
      const twin = next.km === undefined && twinOf({ ...next, id })
      if (twin && twin !== c && !warned) { warned = true; return refuse(`Die gibt es vielleicht schon: ${esc(twin.name)} hat denselben Betrag bei ${esc(twin.vendor)} eingereicht. Ist es wirklich eine andere, reich sie noch einmal ein.`) }
      saveClaim(c, next, 'submitted')
      toast('Eingereicht. Du bekommst eine Mail, sobald jemand entschieden hat.')
      location.hash === '#admin-auslagen' ? redraw() : (location.hash = 'admin-auslagen')
    },
  })
}

/* ---------- Mails ---------- */
const mailTabs = (now) => tabs([['admin-mails', 'Nicht angekommen', badMails().length], ['admin-mails-rundmail', 'Rundmail']], now, 'Mails')
const resends = (m) => m.order && /Tickets/.test(m.kind) && orderOf(m.order)?.status === 'paid'
const mailCols = [
  { h: 'Mail', f: (m) => `<div class="flex">${chip('mail-warning', m.done ? 'mute' : 'bad')}${two(`<b class="b">${m.kind}</b>`, esc(m.to))}</div>` },
  { h: 'Stand', sort: (m) => m.state, f: (m) => `${state(MAIL, m.state)}<span class="small dim" style="display:block;margin-top:3px;overflow-wrap:anywhere">Meldung: ${esc(m.reason)}</span>` },
  { h: 'Wann', sort: (m) => +m.when, f: (m) => `<span class="num">${short(m.when)}</span>` },
  { h: 'Gehört zu', f: (m) => (m.order ? `<a class="link num" href="#admin-bestellung-${m.order}">${m.order}</a>` : m.invite ? '<a class="link" href="#admin-einladungen">Einladung</a>' : '<span class="faint">keiner Bestellung</span>') },
  { h: 'Was tun', f: (m) => (m.done ? '<span class="dim">erledigt</span>' : resends(m) ? btn('Tickets noch einmal senden', 'resend', { cls: 'sm', arg: m.order }) : m.invite ? btn('Einladung noch einmal senden', 'invite-again', { cls: 'sm', arg: m.invite }) : '<span class="dim">Sag der Person auf anderem Weg Bescheid.</span>') },
  { h: '', r: 1, f: (m) => btn(m.done ? 'Wieder öffnen' : 'Erledigt', 'mail-done', { cls: 'sm', ic: m.done ? 'undo-2' : 'check', arg: m.id }) },
]
PAGES['admin-mails'] = {
  title: 'Mails', group: 'System', icon: 'mail-warning', always: true, badge: () => badMails().length,
  state: 'Live today, without "Erledigt".', needs: 'A mark for mails someone has taken care of, so the number in the menu can go down.',
  empty: ['mail', 'Hier steht nichts', 'Von keiner Mail der letzten 90 Tage wissen wir, dass sie nicht angekommen ist.'],
  render: () => `${head('Mails', 'Die Mails der letzten 90 Tage, die nicht angekommen sind, die neueste zuerst. Die alte Mail bleibt hier stehen, auch wenn du sie noch einmal sendest.')}${mailTabs('admin-mails')}
  ${list('l-mails', { rows: () => MAILS, cols: mailCols, off: (m) => m.done, search: 'Adresse oder Bestellnummer', text: (m) => `${m.to} ${m.order || ''} ${m.kind}`, icon: 'mail', empty: 'Von keiner Mail der letzten 90 Tage wissen wir, dass sie nicht angekommen ist.', filters: [['open', 'Offen', (m) => !m.done], ['done', 'Erledigt', (m) => m.done], ['all', 'Alle', () => true]] })}`,
  after: () => drawList('l-mails'),
}
ACT['mail-done'] = (id) => { const m = MAILS.find((x) => x.id === id); m.done = !m.done; redraw() }

UI.blast = {
  to: 'all', lang: 'de',
  de: { subject: 'Was du fürs Grundstock 2027 wissen musst', body: 'Hallo {Vorname},\n\nin zwei Wochen geht es los! Hier steht alles Wichtige zu Anreise, Camping und deiner Schicht.\n\nBring bitte einen tiefen Teller, Gabel und Löffel mit.\n\nBis bald auf der Wiese,\ndein Grundstock-Team' },
  en: { subject: 'What you need to know about Grundstock 2027', body: 'Hi {Vorname},\n\nit starts in two weeks! Here is everything about getting there, camping and your shift.\n\nPlease bring a deep plate, a fork and a spoon.\n\nSee you on the meadow,\nyour Grundstock team' },
}
const holders = (test, before = NOW) => new Set(ORDERS.filter((o) => o.status === 'paid' && o.paidAt <= before).flatMap((o) => o.items.filter(test).map((x) => x.holder))).size
BLASTS[0].sent = holders((x) => P[x.p].kind === 'ticket', BLASTS[0].when)
const AUDIENCE = () => [['all', 'Alle mit Ticket', holders((x) => P[x.p].kind === 'ticket')], ['fest', 'Nur Festivaltickets', holders((x) => x.p === 'fest')], ['day', 'Nur Tagestickets', holders((x) => ['fr', 'sa'].includes(x.p))], ['mittel', 'Mittelgschaftler:innen', holders((x) => x.p === 'mittel')], ['shuttle', 'Alle mit Shuttleplatz', holders((x) => P[x.p].kind === 'shuttle')], ...TEAMS.filter((t) => !t.archived).map((t) => [`t:${t.id}`, `Schicht im Gewerk ${t.name}`, holders((x) => x.shift && shiftOf(x.shift)?.team === t.id)])]
const preview = () => { const b = UI.blast[UI.blast.lang]; return `<div class="mailbox"><div>${UI.blast.lang === 'de' ? 'Von: Grundstock Festival<br>An: Lena Beispiel' : 'From: Grundstock Festival<br>To: Lena Beispiel'}</div><b>${esc(b.subject) || 'Ohne Betreff'}</b><p>${esc(b.body.replace(/\{Vorname\}/g, 'Lena'))}</p></div>` }
PAGES['admin-mails-rundmail'] = {
  title: 'Rundmail', parent: 'admin-mails',
  state: 'Planned (Phase 10, item 6). The presale for last year\'s visitors and helpers (item 3) fits here as another choice under "An": everyone who was there in 2027, with an early link in the mail.', needs: 'One mail per person in their own language, sent slowly in the background, and a count of the ones that came back. For the presale also the people of the year before and early links.',
  empty: ['megaphone', 'Noch hat niemand ein Ticket', 'Eine Rundmail geht an alle mit Ticket. Sobald das erste verkauft ist, kannst du hier schreiben.'],
  render() {
    const b = UI.blast
    const n = AUDIENCE().find(([k]) => k === b.to)[2]
    return `${head('Mails', 'Eine Mail an alle, die beim Grundstock 2027 dabei sind. Nur für wichtige Infos zum Festival, nicht für Werbung.')}${mailTabs('admin-mails-rundmail')}
    <div class="grid g2" style="align-items:start"><section class="card pad"><div class="form"><div id="bl-no" role="alert"></div>${field('bl-to', 'An', `<select class="inp" id="bl-to" data-on="blast-to">${options(AUDIENCE().map(([k, t, c]) => [k, `${t} (${c})`]), b.to)}</select>`, 'Jede Person bekommt ihre eigene Mail, in ihrer Sprache. Adressen sieht niemand.')}
      ${seg('blast-lang', [['de', 'Deutsch'], ['en', 'Englisch']], b.lang, 'Sprache')}
      ${field('bl-subject', 'Betreff', `<input class="inp" id="bl-subject" value="${esc(b[b.lang].subject)}" data-in="blast" data-key="subject" lang="${b.lang}">`)}${field('bl-body', 'Text', `<textarea class="inp" id="bl-body" rows="11" data-in="blast" data-key="body" lang="${b.lang}">${esc(b[b.lang].body)}</textarea>`, '{Vorname} wird ersetzt. Es braucht beide Sprachen.')}
      <div class="flex wrapx sp">${btn('Probe an mich', 'toast', { ic: 'send', arg: `Die Probe ist in beiden Sprachen unterwegs an ${me().email}.` })}${btn(`An ${n} ${n === 1 ? 'Person' : 'Leute'} senden`, 'blast-send', { cls: 'pri', off: !n })}</div></div></section>
      <div class="stack-v"><section class="card"><header><h2>So kommt sie an</h2></header><div class="pad" id="bl-preview">${preview()}</div></section>
      <section class="card"><header><h2>Schon verschickt</h2></header><div class="rows" style="margin-top:6px">${join(BLASTS, (x) => `<div>${chip('megaphone', 'ok')}<div class="grow"><b>${esc(x.subject)}</b><span>${short(x.when)}, ${esc(x.by)}, ${x.to}</span></div><span class="num small dim" style="text-align:right">${x.sent} gesendet${x.failed ? `<br>${x.failed} kamen zurück` : ''}</span></div>`)}</div></section></div></div>`
  },
}
ACT.blast = (v, el) => { UI.blast[UI.blast.lang][el.dataset.key] = v; $('#bl-preview').innerHTML = preview() }
ACT['blast-to'] = (v) => { UI.blast.to = v; redraw() }
ACT['blast-lang'] = (v) => { UI.blast.lang = v; redraw() }
ACT['blast-send'] = () => {
  for (const [l, name] of [['de', 'Deutsch'], ['en', 'Englisch']])
    for (const [k, what] of [['subject', 'Betreff'], ['body', 'Text']])
      if (!UI.blast[l][k].trim()) {
        UI.blast.lang = l
        redraw()
        $('#bl-no').innerHTML = banner('bad', 'triangle-alert', `<p>Der ${what} auf ${name} fehlt noch.</p>`)
        return $(`#bl-${k}`).focus()
      }
  const [, label, n] = AUDIENCE().find(([k]) => k === UI.blast.to)
  openDlg({ title: `An ${n} ${n === 1 ? 'Person' : 'Leute'} senden?`, intro: `${label}: „${esc(UI.blast.de.subject)}“. Das lässt sich nicht zurückholen.`, okLabel: 'Jetzt senden', ok() { BLASTS.unshift({ when: NOW, subject: UI.blast.de.subject, to: label, sent: n, failed: 0, by: me().name }); toast('Die Rundmail geht jetzt nach und nach raus.'); redraw() } })
}

/* ---------- Accounts ---------- */
const roleTone = { admin: 'vio', shift_lead: 'info', checkin: 'ok', visitor: 'mute' }
const called = (u) => u.name || u.email
const RIGHT = {
  finance: { name: 'Finanzen', ask: 'Auslagen prüfen und auszahlen', on: 'Dazu gehören die Bankdatei mit allen IBANs und der Export für die Buchhaltung.', off: 'Freigaben von früher bleiben im Verlauf stehen.', second: true },
  board: { name: 'Vorstand', ask: 'über Mitgliedsanträge entscheiden', on: 'Dazu gehören Adresse, Geburtsdatum und IBAN aus jedem Antrag.', off: 'Entscheidungen von früher bleiben stehen.' },
}
const setup = ' Beim nächsten Anmelden muss die Person zuerst einen zweiten Faktor einrichten.'
const userCols = [
  { h: 'Person', sort: (u) => u.email, f: (u) => `<div class="flex">${avatar(u.name)}${u.name ? two(`<b class="b">${esc(u.name)}</b>${u === me() ? ' <span class="dim">(du)</span>' : ''}`, esc(u.email)) : two(`<b class="b" style="overflow-wrap:anywhere">${esc(u.email)}</b>`, 'hat noch keinen Namen eingetragen')}</div>` },
  { h: 'Rolle', sort: (u) => u.role, f: (u) => `<div class="flex" style="gap:8px"><i class="dot rd t-${roleTone[u.role]}" style="--col:var(--tone)"></i><select class="inp" style="width:auto;min-width:150px" id="role-${USERS.indexOf(u)}" data-on="role" data-user="${USERS.indexOf(u)}" aria-label="Rolle von ${esc(u.email)}"${u === me() ? ' disabled' : ''}>${options(Object.entries(ROLE), u.role)}</select></div>${u === me() ? under('Deine eigene kann nur ein anderer Admin ändern.') : ''}` },
  { h: 'Rechte', f: (u) => join(Object.entries(RIGHT), ([k, r]) => check(`${k}-${USERS.indexOf(u)}`, r.name, u[k], `data-on="user-right" data-right="${k}" data-user="${USERS.indexOf(u)}"${u === me() ? ' disabled' : ''}`)) },
  { h: 'Konto', f: (u) => `<span class="flex wrapx" style="gap:6px">${u.verified ? pill('ok', 'check', 'bestätigt') : pill('warn', 'circle-alert', 'unbestätigt')}${u.second ? pill('info', 'shield-check', 'zwei Faktoren') : u.finance || u.role === 'admin' ? pill('warn', 'shield-check', 'zweiter Faktor fehlt') : ''}${u.password ? '' : '<span class="dim small">ohne Passwort, meldet sich per Mail an</span>'}</span>` },
  { h: 'Dabei seit', sort: (u) => +u.created, f: (u) => `<span class="num">${date(u.created)}</span>` },
]
PAGES['admin-konten'] = {
  title: 'Konten', group: 'System', icon: 'user-cog', always: true,
  state: 'Live today. Permissions and two-factor login come later (accounts.md, D17 and D18).', needs: 'Permissions for finance and Vorstand next to the role, and whether an account has a second factor. Setting it up, its recovery codes and being asked again before a payout belong to sign-in and profile, which this draft does not have yet.',
  render: () => `${head('Konten', 'Alle Konten, ihre Rollen und Rechte. Wer im Orga-Team eines Gewerks ist, braucht hier nichts: Das trägt die Leitung beim Gewerk ein.')}
  ${list('l-users', { rows: () => USERS, cols: userCols, search: 'Name oder Adresse', text: (u) => `${u.name} ${u.email}`, icon: 'user-cog', filters: [['all', 'Alle', () => true], ...['admin', 'shift_lead', 'checkin', 'visitor'].map((r) => [r, ROLE[r], (u) => u.role === r]), ['finance', 'Finanzen', (u) => !!u.finance], ['board', 'Vorstand', (u) => !!u.board]] })}`,
  after: () => drawList('l-users'),
}
// The choice only counts once it is confirmed, so the list is drawn again whichever way the dialog closes
const confirmUser = (cfg) => { openDlg(cfg); DLG.addEventListener('close', () => drawList('l-users'), { once: true }) }
ACT.role = (v, el) => {
  const u = USERS[el.dataset.user]
  confirmUser({ title: `${esc(called(u))} zu „${ROLE[v]}“ machen?`, intro: `Bisher: ${ROLE[u.role]}. Die neue Rolle gilt ab der nächsten Anfrage.${v === 'admin' && !u.second ? setup : ''}`, bad: v === 'admin', okLabel: 'Rolle ändern', no: ['Nichts geändert: Das ist der letzte Admin.'], ok() { u.role = v; toast(`${called(u)}: ${ROLE[v]}`) } })
}
ACT['user-right'] = (on, el) => {
  const u = USERS[el.dataset.user]
  const r = RIGHT[el.dataset.right]
  confirmUser({ title: on ? `Darf ${esc(called(u))} ${r.ask}?` : `${esc(called(u))} das Recht „${r.name}“ nehmen?`, intro: on ? `${r.on}${r.second && !u.second ? setup : ''}` : r.off, bad: !on, okLabel: on ? 'Ja, freischalten' : 'Recht nehmen', ok() { u[el.dataset.right] = on; toast('Gespeichert.') } })
}

// Sample data for the admin pages. Everything is made up and comes from one seeded generator, so the
// numbers on all pages agree with each other. "Now" is Thursday, 18 February 2027, 14:32.
{
  const generator = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const rnd = generator(27)
  const luck = generator(4) // codes, references and other extras, so that they don't move the rest
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1))
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const at = (day, h = 0, m = 0, month = 2) => new Date(2027, month - 1, day, h, m)
  const NOW = at(18, 14, 32)

  // People
  const FIRST = 'Lena Jonas Mara Emre Sophie Till Aylin Noah Franzi Milan Clara Deniz Paula Xaver Nele Luca Hanna Vincent Zoe Matteo Ida Kilian Romy Samir Theresa Bene Amelie Jakob Leni Yusuf Vroni Moritz Carla Elias Toni Greta Linus Svenja Rafael Helena Anton Mina Korbinian Lotte Bruno Jule Tarek Magda Felix Nora'.split(' ')
  const LAST = 'Huber Wagner Brandl Yilmaz Kellner Schreiner Aumer Fischer Demir Lindner Hofbauer Vogl Krauss Meier Zangl Petrović Nowak Bauer Schuster Eder Wimmer Ortega Seidl Pöschl Kraus Lehner Graf Reindl Thaler Amann Roth Karl Stadler Weiß Becker Ertl Lang Rieger Dirnberger Sommer Haas Melnyk Kaiser Gruber Winkler'.split(' ')
  const used = new Set()
  const person = () => {
    let name
    do name = `${pick(FIRST)} ${pick(LAST)}`
    while (used.has(name))
    used.add(name)
    return { name, email: mailOf(name) }
  }
  const mailOf = (name) =>
    `${name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/ć/g, 'c').replace(/ /g, '.')}@example.org`
  const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  const chars = (n) => Array.from({ length: n }, () => ALPHA[Math.floor(luck() * ALPHA.length)]).join('')
  const code = () => chars(12).replace(/^(.{4})(.{4})/, '$1-$2-')

  // Gewerke, in the order their colours were checked in
  const TEAMS = [
    { id: 'bar', name: 'Bar', en: 'Bar', icon: 'beer', color: '#338ced', leads: ['Magda Lindner', 'Tarek Haas'], text: 'Ausschank, Becherpfand und Nachschub an beiden Bars.' },
    { id: 'kueche', name: 'Küche', en: 'Kitchen', icon: 'cooking-pot', color: '#e76624', leads: ['Vroni Aumer'], text: 'Drei vegane Mahlzeiten am Tag, der Mitternachtssnack und der Abwasch.' },
    { id: 'aufbau', name: 'Auf- & Abbau', en: 'Build-up & teardown', icon: 'hammer', color: '#00a888', leads: ['Xaver Stadler', 'Nele Roth'], text: 'Zelte, Zäune, Strom und Wasser, vorher hin und nachher wieder weg.' },
    { id: 'buehne', name: 'Bühne & Technik', en: 'Stage & tech', icon: 'speaker', color: '#d28e05', leads: ['Samir Vogl'], text: 'Umbau, Kabel und Licht auf allen drei Bühnen.' },
    { id: 'awareness', name: 'Awareness', en: 'Awareness', icon: 'heart-handshake', color: '#e24d8b', leads: ['Aylin Kraus'], text: 'Ansprechbar sein, zuhören und da helfen, wo sich jemand unwohl fühlt.' },
    { id: 'einlass', name: 'Einlass', en: 'Gate', icon: 'door-open', color: '#0aac23', leads: ['Jakob Reindl'], text: 'Tickets scannen, Bändchen ausgeben, Ausweise prüfen.' },
    { id: 'shuttle', name: 'Shuttle & Parken', en: 'Shuttle & parking', icon: 'bus', color: '#9887ef', leads: [], text: 'Parkplatz einweisen und Ansprechperson am Shuttle sein.' },
    { id: 'cleanup', name: 'Cleanup', en: 'Cleanup', icon: 'recycle', color: '#eb6263', leads: ['Leni Thaler'], text: 'Müllrunden am Morgen und der große Cleanup am Sonntag.' },
    { id: 'infostand', name: 'Infostand', en: 'Info desk', icon: 'message-circle-question-mark', color: '#8a8794', leads: [], text: 'Gab es bis 2026, gehört jetzt zum Einlass.', archived: true },
  ]

  // Shifts: [type, team, requirement, capacity, popularity, [[day in August, from hour, hours], …]]
  const PLAN = [
    ['Barschicht', 'bar', 'standard', 9, 1.5, [[12, 16, 4], [12, 20, 4], [13, 0, 4], [13, 12, 4], [13, 16, 4], [13, 20, 4], [14, 0, 4], [14, 12, 4], [14, 16, 4], [14, 20, 4], [15, 0, 4], [15, 10, 4]], 'Ausschenken, kassieren, Becher zurücknehmen.'],
    ['Küche', 'kueche', 'standard', 8, 1.05, [[12, 14, 4], [12, 17, 4], [13, 7, 4], [13, 10, 4], [13, 16, 4], [14, 7, 4], [14, 10, 4], [14, 16, 4], [15, 7, 4]], 'Schnippeln, kochen und Essen ausgeben.'],
    ['Abspülen', 'kueche', 'standard', 5, 0.45, [[12, 19, 4], [13, 13, 4], [13, 19, 4], [14, 13, 4], [14, 19, 4]], 'Töpfe, Bleche und die Abspülstationen in Schuss halten.'],
    ['Aufbau', 'aufbau', 'standard', 15, 0.5, [[11, 10, 4], [11, 14, 4], [12, 8, 4]], 'Zelte, Zäune und Deko aufstellen. Du bist schon vor dem Festival da.'],
    ['Abbau', 'aufbau', 'standard', 15, 0.22, [[15, 14, 4], [16, 10, 4]], 'Alles wieder einpacken. Du bleibst länger oder kommst am Montag wieder.'],
    ['Stagehand', 'buehne', 'standard', 4, 1.6, [[12, 15, 4], [12, 19, 4], [13, 14, 4], [13, 18, 4], [14, 14, 4], [14, 18, 4]], 'Umbau zwischen den Acts, Kabel wickeln, Technik helfen.'],
    ['Awareness-Team', 'awareness', 'standard', 4, 0.9, [[12, 18, 4], [12, 22, 4], [13, 18, 4], [13, 22, 4], [14, 2, 4], [14, 18, 4], [14, 22, 4], [15, 2, 4]], 'Zu zweit unterwegs, mit kurzer Schulung am Donnerstag.'],
    ['Einlass', 'einlass', 'standard', 5, 0.95, [[12, 12, 4], [12, 16, 4], [12, 20, 4], [13, 10, 4], [13, 14, 4], [13, 18, 4], [14, 10, 4], [14, 14, 4], [14, 18, 4]], 'Tickets scannen und Bändchen ausgeben.'],
    ['Parken einweisen', 'shuttle', 'standard', 4, 0.6, [[12, 11, 4], [12, 15, 4], [13, 10, 4], [13, 14, 4], [15, 10, 4], [15, 13, 4]], 'Autos und Fahrräder auf die Wiese lotsen.'],
    ['Müllrunde', 'cleanup', 'standard', 5, 0.7, [[13, 8, 4], [13, 16, 4], [14, 8, 4], [14, 16, 4], [15, 8, 4]], 'Einmal übers Gelände, Tonnen leeren, Kippen sammeln.'],
    ['Großer Cleanup', 'cleanup', 'standard', 30, 0.55, [[15, 12, 4]], 'Alle zusammen, bis die Wiese wieder eine Wiese ist.'],
    ['Barleitung', 'bar', 'mittelgschaftler', 3, 1, [[13, 16, 8], [14, 16, 8]], 'Eine Bar über acht Stunden führen: Übergaben, Kasse, Nachschub.'],
    ['Küchenleitung', 'kueche', 'mittelgschaftler', 2, 1, [[12, 12, 8], [13, 8, 8], [14, 8, 8]], 'Rezepte, Mengen und das Team am Herd im Blick.'],
    ['Aufbauleitung', 'aufbau', 'mittelgschaftler', 4, 1, [[11, 10, 8]], 'Den Aufbautag nach Plan durchbringen.'],
    ['Bühnenleitung', 'buehne', 'mittelgschaftler', 2, 1, [[13, 16, 8], [14, 16, 8]], 'Zeitplan halten und Ansprechperson für die Acts sein.'],
    ['Leitung Einlass', 'einlass', 'mittelgschaftler', 2, 1, [[12, 12, 8], [13, 12, 8]], 'Einlass einteilen, Gästeliste, Sonderfälle.'],
  ]
  const TYPES = []
  const SHIFTS = []
  for (const [name, team, need, capacity, pull, slots, text] of PLAN) {
    const type = { id: `t${TYPES.length + 1}`, name, team, need, text }
    TYPES.push(type)
    for (const [day, h, len] of slots)
      SHIFTS.push({ id: `s${SHIFTS.length + 1}`, type: type.id, name, team, need, capacity, pull, from: at(day, h, 0, 8), to: at(day, h + len, 0, 8), people: [] })
  }
  const assign = (need, holder) => {
    const free = SHIFTS.filter((s) => s.need === need && s.people.length < s.capacity)
    let r = rnd() * free.reduce((n, s) => n + s.pull * (s.capacity - s.people.length), 0)
    const hit = free.find((s) => (r -= s.pull * (s.capacity - s.people.length)) <= 0) || free[free.length - 1]
    hit.people.push(holder)
    return hit.id
  }

  // Products
  const euro = (n) => n * 100
  const PRODUCTS = [
    { id: 'fest', name: 'Festivalticket', en: 'Festival ticket', kind: 'ticket', need: 'standard', vat: 7, cap: 500, tiers: [[150, euro(80)], [200, euro(100)], [null, euro(120)]], from: at(1, 12), to: at(12, 14, 0, 8), color: '#9887ef', pos: 1, text: 'Alle Tage, Essen und Camping inklusive.' },
    { id: 'fr', name: 'Tagesticket Freitag', en: 'Day ticket Friday', kind: 'ticket', need: 'none', vat: 7, cap: 100, tiers: [[null, euro(45)]], from: at(1, 12), to: at(13, 18, 0, 8), color: '#d28e05', pos: 2, text: 'Freitag, 13. August, mit Essen, ohne Schicht.' },
    { id: 'sa', name: 'Tagesticket Samstag', en: 'Day ticket Saturday', kind: 'ticket', need: 'none', vat: 7, cap: 100, tiers: [[null, euro(45)]], from: at(1, 12), to: at(14, 18, 0, 8), color: '#d28e05', pos: 3, text: 'Samstag, 14. August, mit Essen, ohne Schicht.' },
    { id: 'mittel', name: 'Mittelgschaftler-Ticket', en: 'Mittelgschaftler ticket', kind: 'ticket', need: 'mittelgschaftler', vat: 7, cap: null, tiers: [[null, euro(50)]], from: at(1, 12), to: at(12, 14, 0, 8), hidden: true, color: '#e24d8b', pos: 4, text: 'Halber Preis, dafür eine Schicht über acht Stunden.' },
    { id: 'artist', name: 'Künstler:innen-Ticket', en: 'Artist ticket', kind: 'ticket', need: 'none', vat: 7, cap: null, tiers: [[null, 0]], from: at(1, 12), to: at(12, 14, 0, 8), hidden: true, color: '#8a8794', pos: 5, text: 'Für Acts und ihre Begleitung.' },
    { id: 'hin', name: 'Shuttle hin', en: 'Shuttle there', kind: 'shuttle', need: 'none', vat: 19, cap: 50, tiers: [[null, euro(10)]], from: at(1, 12), to: at(12, 11, 0, 8), color: '#00a888', pos: 6, text: 'Regensburg → Vilswörth, Do 12. August, 12:00 Uhr.' },
    { id: 'zur', name: 'Shuttle zurück', en: 'Shuttle back', kind: 'shuttle', need: 'none', vat: 19, cap: 50, tiers: [[null, euro(10)]], from: at(1, 12), to: at(15, 12, 0, 8), color: '#00a888', pos: 7, text: 'Vilswörth → Regensburg, So 15. August, 13:00 Uhr.' },
    { id: 'shirt', name: 'Festivalshirt 2027', en: 'Festival shirt 2027', kind: 'merch', need: 'none', vat: 19, cap: 150, tiers: [[null, euro(25)]], from: at(1, 12, 0, 6), to: at(1, 12, 0, 8), color: '#eb6263', pos: 8, text: 'Abholung am Infostand.' },
    { id: 'token', name: 'Getränkemarken (20)', en: 'Drink tokens (20)', kind: 'token', need: 'none', vat: 19, cap: null, tiers: [[null, euro(20)]], from: at(1, 12, 0, 7), to: at(15, 10, 0, 8), color: '#338ced', pos: 9, text: 'Gibt es am Einlass, spart das Anstehen.' },
  ]
  const P = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]))
  for (const p of PRODUCTS) p.max = p.hidden ? 1 : p.kind === 'ticket' ? 4 : 6

  // Orders. The arrays are what was paid per day from 1 to 18 February.
  const FEST = [74, 38, 21, 16, 12, 14, 11, 9, 8, 7, 8, 9, 10, 7, 6, 6, 7, 5]
  const DAY = [9, 6, 4, 3, 2, 4, 3, 2, 2, 3, 2, 3, 3, 2, 2, 2, 2, 1]
  const SHUT = [16, 9, 5, 4, 3, 4, 3, 3, 2, 3, 2, 3, 3, 2, 2, 2, 2, 1]
  const dayKinds = shuffle([...Array(21).fill('fr'), ...Array(34).fill('sa')])
  const seats = shuffle([...Array(38).fill('hin'), ...Array(31).fill('zur')])
  const ORDERS = []
  const time = (d) => {
    if (d === 1) return at(1, 12, Math.floor(rnd() ** 2.2 * 660))
    if (d === 18) return at(18, 7, int(5, 380))
    return at(d, 8, int(0, 900))
  }
  const add = (d, items, extra = {}) => {
    const order = { created: time(d), buyer: person(), items: items.map((p) => ({ p })), status: 'paid', ...extra }
    ORDERS.push(order)
    return order
  }
  for (let i = 0; i < 18; i++) {
    const d = i + 1
    let [f, t, s] = [FEST[i], DAY[i], SHUT[i]]
    while (f > 0) {
      const n = Math.min(f, pick([1, 1, 2, 2, 2, 3, 4]))
      const ride = s > 0 && rnd() < 0.45 ? Math.min(s, n) : 0
      add(d, [...Array(n).fill('fest'), ...seats.splice(0, ride)])
      f -= n
      s -= ride
    }
    while (t > 0) {
      const n = Math.min(t, pick([1, 1, 2]))
      add(d, dayKinds.splice(0, n))
      t -= n
    }
    if (s > 0) add(d, seats.splice(0, s))
  }
  const INVITES = []
  const invite = (product, d, over = {}) => {
    const who = over.who || person()
    const inv = { id: `i${INVITES.length + 1}`, ...who, product, created: at(d, int(9, 21), int(0, 59)), status: 'open', by: pick(['Louis', 'Magda Lindner']), ...over }
    inv.expires = over.expires || at(inv.created.getDate() + 21, 23, 59)
    INVITES.push(inv)
    return inv
  }
  const ACTNAMES = ['Kellerkinder', 'Velvet Riot', 'Isarflimmern', 'DJ Nachtbus', 'Polka Pirates', 'Miss Moos', 'Blechsalat', 'Tante Techno']
  for (let i = 0; i < 17; i++) {
    const inv = invite('mittel', int(1, 13), { status: 'redeemed' })
    inv.order = add(Math.min(17, inv.created.getDate() + int(1, 3)), ['mittel'], { buyer: { name: inv.name, email: inv.email }, invite: inv })
  }
  for (let i = 0; i < 22; i++) {
    const inv = invite('artist', int(2, 14), { status: 'redeemed', note: ACTNAMES[i % ACTNAMES.length] })
    inv.order = add(Math.min(17, inv.created.getDate() + int(1, 2)), ['artist'], { buyer: { name: inv.name, email: inv.email }, invite: inv, method: 'free' })
  }
  const lost = (d, status, items, extra) => add(d, items, { status, ...extra })
  for (const d of [1, 1, 2, 2, 4, 6, 9, 13, 16]) lost(d, 'expired', Array(int(1, 3)).fill('fest'))
  // An admin can only cancel an order that waits for a transfer
  for (const [d, why] of [[3, 'buyer'], [8, 'admin'], [10, 'buyer'], [14, 'admin']]) lost(d, 'cancelled', Array(int(1, 2)).fill('fest'), { why, ...(why === 'admin' ? { method: 'transfer', due: at(d + 14, 23, 59) } : {}) })
  lost(12, 'refunded', ['fest'], { created: at(12, 19, 26) })
  lost(8, 'awaiting', ['fest', 'fest', 'fest', 'hin'], { created: at(8, 20, 14), due: at(22, 23, 59), method: 'transfer' })
  lost(9, 'awaiting', ['fest', 'fest'], { created: at(9, 11, 2), due: at(23, 23, 59), method: 'transfer' })
  lost(11, 'awaiting', ['fest'], { created: at(11, 17, 48), due: at(25, 23, 59), method: 'transfer' })
  lost(18, 'awaiting', ['fest', 'fr'], { created: at(18, 14, 8), method: 'mollie' })
  lost(18, 'reserved', ['fest', 'fest'], { created: at(18, 14, 19), until: at(18, 14, 49) })
  lost(18, 'reserved', ['sa', 'sa'], { created: at(18, 14, 27), until: at(18, 14, 57) })

  // Prices, holders, shifts, payments and history, in the order the orders came in
  ORDERS.sort((a, b) => a.created - b.created)
  const DEMAND = { fest: 0 }
  const HOLDS = ['paid', 'awaiting', 'reserved']
  ORDERS.forEach((o, i) => {
    o.ref = `GS27-${chars(6)}`
    o.holds = HOLDS.includes(o.status)
    const names = [o.buyer.name]
    const seen = {}
    for (const item of o.items) {
      const product = P[item.p]
      const nth = (seen[product.kind] = (seen[product.kind] || 0) + 1) - 1
      item.holder = names[nth] || (names[nth] = person().name)
      item.price = product.tiers[0][1]
      if (item.p === 'fest') {
        const n = DEMAND.fest
        item.price = n < 150 && o.status !== 'refunded' ? euro(80) : euro(100)
        if (o.status === 'paid') DEMAND.fest++
      }
      item.code = code()
      if (o.holds && product.need !== 'none') item.shift = assign(product.need, { name: item.holder, ref: o.ref, code: item.code, state: o.status === 'paid' ? 'booked' : 'held' })
      // The pick stays on the order, the place doesn't
      else if (product.need !== 'none') item.shift = SHIFTS[Math.floor(luck() * 60)].id
    }
    o.total = o.items.reduce((n, x) => n + x.price, 0)
    if (o.status === 'paid' && !o.method) o.method = o.created.getDate() > 7 && rnd() < 0.22 ? 'transfer' : rnd() < 0.03 ? 'manual' : 'mollie'
    o.method ||= 'mollie'
    const mins = (n) => new Date(+o.created + n * 6e4)
    const who = o.buyer.name
    o.history = [[o.created, 'reserved', who]]
    if (o.status !== 'reserved' && o.method !== 'free' && o.method !== 'manual' && o.status !== 'expired') o.history.push([mins(3), 'awaiting', who])
    if (['paid', 'refunded'].includes(o.status)) {
      o.paidAt = mins(o.method === 'manual' ? 190 : 5)
      if (o.method === 'transfer') o.due = at(o.created.getDate() + 14, 23, 59)
      o.history.push([o.paidAt, 'paid', o.method === 'manual' ? 'Louis' : o.method === 'free' ? who : 'Mollie'])
    }
    if (o.status === 'expired') o.history.push([mins(30), 'expired', 'System'])
    if (o.status === 'cancelled') o.history.push([mins(260), 'cancelled', o.why === 'admin' ? 'Louis' : who])
    if (o.status === 'refunded') {
      o.refundedAt = at(15, 10, 41)
      o.history.push([o.refundedAt, 'refunded', 'Mollie', 'Rückbuchung durch die Bank'])
    }
    // What came in and what went back
    const pay = (state, extra = {}) => ({ method: o.method, amount: o.total, state, due: o.due, refunds: [], ...extra })
    o.payments = {
      paid: () => [...(o.method === 'mollie' && luck() < 0.12 ? [pay(luck() < 0.5 ? 'failed' : 'cancelled')] : []), pay('received', { paidAt: o.paidAt })],
      awaiting: () => [pay(o.method === 'transfer' ? 'open' : 'pending')],
      refunded: () => [pay('gone', { paidAt: o.paidAt, refunds: [{ kind: 'chargeback', state: 'gone', amount: o.total, at: o.refundedAt }] })],
      cancelled: () => (o.method === 'transfer' ? [pay('cancelled')] : []),
      expired: () => (luck() < 0.5 ? [pay('expired')] : []),
      reserved: () => [],
    }[o.status]()
  })
  // Money that came too late: once Mollie couldn't send it back, once it went back and returned
  const late = (o, reason, state) => {
    const paidAt = new Date(+o.created + 74 * 6e4)
    o.payments = [{ method: 'mollie', amount: o.total, state: state === 'gone' ? 'gone' : 'received', paidAt, stray: true, refunds: [{ kind: 'automatic', reason, state, amount: o.total, at: new Date(+paidAt + 26 * 36e5), back: state === 'back' ? new Date(+paidAt + 98 * 36e5) : null }] }]
  }
  late(ORDERS.filter((o) => o.status === 'expired')[4], 'sold_out', 'back')
  late(ORDERS.filter((o) => o.status === 'cancelled' && o.why === 'buyer')[1], 'order_cancelled', 'failed')
  const twice = ORDERS.filter((o) => o.status === 'paid' && o.method === 'mollie')[96]
  twice.payments.push({ method: 'mollie', amount: twice.total, state: 'gone', paidAt: new Date(+twice.paidAt + 9 * 6e4), stray: true, refunds: [{ kind: 'automatic', reason: 'already_paid', state: 'gone', amount: twice.total, at: new Date(+twice.paidAt + 864e5) }] })
  // An account that was deleted: the name stays on the order, the address goes
  ORDERS.filter((o) => o.status === 'paid' && o.method === 'mollie' && o.items.length === 1)[30].deleted = true
  INVITES.forEach((x) => x.order && (x.shift = x.order.items[0].shift, x.orderRef = x.order.ref))

  // Open, expired and revoked invitations
  const mittelShift = () => assign('mittelgschaftler', { name: '', state: 'invited' })
  for (const d of [12, 15, 16, 17]) {
    const inv = invite('mittel', d)
    inv.shift = mittelShift()
    const s = SHIFTS.find((x) => x.id === inv.shift)
    s.people[s.people.length - 1].name = inv.name
  }
  // One of them has ordered and still has to transfer the money; the invitation itself has run out since
  const waiting = invite('mittel', 4, { status: 'expired', expires: at(17, 23, 59) })
  waiting.shift = mittelShift()
  Object.assign(SHIFTS.find((x) => x.id === waiting.shift).people.at(-1), { name: waiting.name, state: 'held' })
  waiting.due = at(24, 23, 59)
  waiting.order = { ref: `GS27-${chars(6)}`, created: at(10, 20, 31), buyer: { name: waiting.name, email: waiting.email }, items: [{ p: 'mittel', holder: waiting.name, price: euro(50), code: code(), shift: waiting.shift }], status: 'awaiting', method: 'transfer', due: waiting.due, holds: true, total: euro(50), invite: waiting, history: [[at(10, 20, 31), 'reserved', waiting.name], [at(10, 20, 34), 'awaiting', waiting.name]], payments: [{ method: 'transfer', amount: euro(50), state: 'open', due: waiting.due, refunds: [] }] }
  waiting.orderRef = waiting.order.ref
  ORDERS.push(waiting.order)
  ORDERS.sort((a, b) => a.created - b.created)
  for (const [i, d] of [9, 14, 14, 16, 17, 18].entries()) invite('artist', d, { note: ACTNAMES[(i + 3) % ACTNAMES.length], ...(d === 18 ? { created: at(18, 10, 12) } : {}) })
  invite('artist', 2, { status: 'expired', expires: at(16, 23, 59), note: 'Kellerkinder' })
  invite('mittel', 3, { status: 'expired', expires: at(17, 23, 59) }).shift = SHIFTS.find((s) => s.name === 'Aufbauleitung').id
  invite('artist', 5, { status: 'revoked', note: 'Doppelt angelegt' })
  INVITES.sort((a, b) => b.created - a.created)

  // Mails that didn't arrive
  const paid = ORDERS.filter((o) => o.status === 'paid' && o.total)
  const MAILS = [
    [0, 0, 0, 'Bestätigung mit allen Tickets', 'bounced', '550 5.1.1 Mailbox unavailable', 212],
    [0, 0, 0, 'Tickets für eine andere Person', 'bounced', '550 5.1.1 User unknown', 198],
    [16, 11, 30, 'Einladung', 'failed', 'Connection timed out nach 5 Versuchen', null],
    [0, 0, 0, 'Bankdaten für die Überweisung', 'bounced', '552 5.2.2 Mailbox full', 170],
    [0, 0, 0, 'Bestätigung mit allen Tickets', 'bounced', '554 5.7.1 Rejected as spam', 120],
    [2, 13, 49, 'Anmeldelink', 'failed', 'Domain hat keinen Mailserver', null],
  ].map(([d, h, m, kind, state, reason, n], i) => {
    const other = kind.startsWith('Tickets für')
    const from = other ? paid.filter((o) => o.items.some((x) => x.holder !== o.buyer.name)) : paid
    const order = n === null ? null : kind.startsWith('Bankdaten') ? ORDERS.find((o) => o.status === 'awaiting' && o.method === 'transfer' && !o.invite && o.created.getDate() === 11) : from[Math.floor((n / 212) * (from.length - 1))]
    const inv = kind === 'Einladung' ? INVITES.find((x) => x.status === 'open' && x.product === 'artist') : null
    return { id: `m${i + 1}`, when: order ? new Date(+(order.paidAt || order.created) + 6e4) : at(d, h, m), kind, state, reason, order: order?.ref, to: other ? mailOf(order.items.find((x) => x.holder !== order.buyer.name).holder) : order?.buyer.email || inv?.email || 'jonna.thaler@exmaple.org', invite: inv?.id }
  }).sort((a, b) => b.when - a.when)

  // Mittelgschaftler applications (Phase 8)
  const APPLY = [
    ['new', 18, 'bar', ['s57', 's58'], 'Zwei Jahre Barschicht auf dem Grundstock, dazu drei Sommer im Biergarten. Übergaben und Kasse kenne ich.'],
    ['new', 17, 'einlass', [], 'Ich habe letztes Jahr den Einlass am Samstag mitgemacht und würde gern die Leitung übernehmen.'],
    ['new', 17, 'kueche', [], 'Koche beruflich für Gruppen bis 200 Leute. Frühschicht wäre mir am liebsten.'],
    ['new', 15, 'buehne', [], 'Veranstaltungstechnik im 3. Lehrjahr. Bringe eigenes Werkzeug mit.'],
    ['new', 14, 'bar', [], 'Noch nie auf dem Grundstock gewesen, aber viel Lust, richtig mit anzupacken.'],
    ['invited', 11, 'aufbau', [], 'Aufbau 2025 und 2026, kenne den Platz und den Bauwagen.'],
    ['invited', 9, 'kueche', [], 'War letztes Jahr Teil vom Küchenteam und bleibe gern dabei.'],
    ['declined', 6, 'bar', [], 'Ich kann nur am Donnerstagabend.'],
  ]
  const APPLICATIONS = APPLY.map(([status, d, team, , text], i) => {
    const options = SHIFTS.filter((s) => s.need === 'mittelgschaftler' && s.team === team)
    const inv = status === 'invited' ? INVITES.filter((x) => x.product === 'mittel' && x.status === 'redeemed')[i] : null
    const who = inv ? { name: inv.name, email: inv.email } : person()
    return { id: `b${i + 1}`, ...who, status, created: at(d, int(9, 21), int(0, 59)), team, shift: options[i % options.length].id, text, before: ['2025, 2026', '2026', 'nein', '2024', 'nein', '2025, 2026', '2026', 'nein'][i], phone: `0941 555 01${20 + i}`, order: inv?.orderRef }
  })

  // Membership applications (Phase 10)
  const MEMBERS = [
    ['new', 18, 'Ich helfe seit drei Jahren beim Aufbau und will auch unterm Jahr dabei sein.'],
    ['new', 16, 'Über den Siebdruck-Workshop vom Verein dazugekommen.'],
    ['new', 12, 'Möchte die Vereinsarbeit unterstützen, gern auch bei der Buchhaltung.'],
    ['accepted', 7, 'Bin über Freund:innen dazugekommen und möchte die Workshops mit planen.'],
    ['accepted', 4, 'Seit dem ersten Grundstock dabei.'],
    ['accepted', 2, 'Will beim Neuen Brett die Siebdruckwerkstatt mitbetreuen.'],
    ['declined', 3, 'Doppelter Antrag, schon Mitglied.'],
  ].map(([status, d, text], i) => ({ id: `v${i + 1}`, ...person(), status, created: at(d, int(9, 21), int(0, 59)), text, street: `${pick(['Ostengasse', 'Weißenburgstraße', 'Prüfeninger Straße', 'Am Brixener Hof', 'Stadtamhof'])} ${int(1, 60)}`, city: pick(['93047 Regensburg', '93053 Regensburg', '93059 Regensburg']), born: `${String(int(1, 28)).padStart(2, '0')}.0${int(1, 9)}.${int(1986, 2006)}`, iban: `DE•• •••• •••• •••• ${int(1000, 9999)}`, exported: status === 'accepted' && i > 3 }))

  // Expense claims (Phase 10)
  const CLAIMS = [
    ['submitted', 18, 'Louis', 'buehne', 'Material', 'Thomann', 'XLR-Kabel und Adapter für die Turtle', 14280, [[19, 2280]]],
    ['submitted', 17, 'Vroni Aumer', 'kueche', 'Verpflegung', 'Metro', 'Testkochen für 40 Leute', 21634, [[7, 1240], [19, 429]]],
    ['submitted', 15, 'Xaver Stadler', 'aufbau', 'Material', 'Bauhaus', 'Kantholz und Schrauben für den Tresen', 38690, [[19, 6177]]],
    ['submitted', 14, 'Greta Winkler', 'kueche', 'Verpflegung', 'Metro', 'Einkauf Testkochen', 21634, [[7, 1240], [19, 429]]],
    ['submitted', 10, 'Nele Roth', 'aufbau', 'Fahrt', 'Eigenes Auto', 'Regensburg → Vilswörth und zurück, Platzbegehung', 2520, [], 84],
    ['needs_info', 9, 'Tarek Haas', 'bar', 'Getränke', 'Getränkemarkt Seidl', 'Proben für die Longdrinkkarte', 8740, [[19, 1395]]],
    ['approved', 8, 'Magda Lindner', 'bar', 'Material', 'IKEA', 'Zapfhahn-Tabletts und Eiswürfelformen', 6485, [[19, 1035]]],
    ['approved', 6, 'Leni Thaler', 'cleanup', 'Material', 'Hornbach', 'Greifzangen und Müllsäcke', 11290, [[19, 1803]]],
    ['in_payout', 4, 'Samir Vogl', 'buehne', 'Miete', 'Lichtverleih Donau', 'Anzahlung Lichtpult', 25000, [[19, 3992]]],
    ['in_payout', 4, 'Aylin Kraus', 'awareness', 'Schulung', 'Druckerei Aumer', 'Handouts für die Awareness-Schulung', 4760, [[7, 311]]],
    ['paid', 3, 'Vroni Aumer', 'kueche', 'Verpflegung', 'Edeka', 'Einkauf fürs Orga-Wochenende', 12817, [[7, 720], [19, 289]]],
    ['paid', 2, 'Jakob Reindl', 'einlass', 'Material', 'Bändchenshop', 'Muster für die Einlassbändchen', 2990, [[19, 477]]],
    ['donated', 2, 'Nele Roth', 'aufbau', 'Fahrt', 'Eigenes Auto', 'Bauholz abgeholt', 1860, [], 62],
    ['withdrawn', 2, 'Louis', 'buehne', 'Material', 'Conrad', 'Steckdosenleiste, privat verwendet', 2495, [[19, 398]]],
    ['rejected', 1, 'Tarek Haas', 'bar', 'Getränke', 'Tankstelle', 'Getränke auf der Hinfahrt', 1340, [[19, 214]]],
  ].map(([status, d, name, team, category, vendor, purpose, gross, vat, km], i) => ({ id: `a${i + 1}`, status, submitted: at(d, int(9, 21), int(0, 59)), spent: new Date(+at(d) - int(1, 6) * 864e5), name, email: mailOf(name), team, category, vendor, purpose, gross, vat, km, iban: `DE•• •••• •••• •••• ${int(1000, 9999)}` }))
  let no = CLAIMS.filter((c) => ['approved', 'in_payout', 'paid', 'donated'].includes(c.status)).length
  for (const c of CLAIMS) if (['approved', 'in_payout', 'paid', 'donated'].includes(c.status)) c.no = `A-2027-${String(no--).padStart(4, '0')}`

  CLAIMS.find((c) => c.name === 'Greta Winkler').twin = 'Vroni Aumer'
  const BATCHES = [
    { id: 'Z-2027-02', created: at(12, 19, 20), by: 'Magda Lindner', state: 'open', claims: CLAIMS.filter((c) => c.status === 'in_payout').map((c) => c.id) },
    { id: 'Z-2027-01', created: at(5, 20, 2), by: 'Louis', state: 'paid', on: at(8), claims: CLAIMS.filter((c) => c.status === 'paid').map((c) => c.id) },
  ]

  // Accounts
  const crew = [['Louis', 'admin'], ['Magda Lindner', 'admin'], ['Vroni Aumer', 'shift_lead'], ['Tarek Haas', 'shift_lead'], ['Xaver Stadler', 'shift_lead'], ['Nele Roth', 'shift_lead'], ['Samir Vogl', 'shift_lead'], ['Aylin Kraus', 'shift_lead'], ['Leni Thaler', 'shift_lead'], ['Jakob Reindl', 'shift_lead'], ['Jule Amann', 'checkin'], ['Emre Vogl', 'checkin'], ...['Jonas Ertl', 'Clara Haas', 'Greta Winkler', 'Linus Karl', 'Hanna Lang', 'Kilian Graf', 'Zoe Melnyk', 'Theresa Rieger'].map((n) => [n, 'visitor'])]
  const USERS = crew.map(([name, role], i) => ({ name, email: name === 'Louis' ? 'louis@example.org' : mailOf(name), role, finance: i < 2, board: i < 2, second: i < 2, verified: true, password: true, created: new Date(2026, 9 + (i % 3), 3 + i * 2, 18, 4) }))
  const mails = new Set(USERS.map((u) => u.email))
  // Paying confirms no address, and people who only hold a ticket have an account without a name
  for (const o of ORDERS)
    for (const [i, who] of [o.buyer, ...o.items.filter((x) => x.holder !== o.buyer.name && o.status === 'paid').map((x) => ({ name: '', email: mailOf(x.holder) }))].entries()) {
      if (mails.has(who.email) || (o.deleted && !i)) continue
      mails.add(who.email)
      const password = !i && luck() < 0.3
      USERS.push({ ...who, role: 'visitor', verified: password || luck() < 0.35, password, created: o.created })
    }
  USERS.sort((a, b) => b.created - a.created)

  // Festivals
  const EDITIONS = [
    { year: 2027, from: at(12, 14, 0, 8), to: at(15, 12, 0, 8), transfer: new Date(2027, 6, 19, 10, 0), published: true },
    { year: 2026, from: new Date(2026, 7, 13, 14), to: new Date(2026, 7, 16, 12), transfer: null, published: true },
    { year: 2025, from: new Date(2025, 7, 14, 14), to: new Date(2025, 7, 17, 12), transfer: null, published: false },
  ]

  // Announcement mails (Phase 10)
  const BLASTS = [{ when: at(5, 18, 0), subject: 'Schön, dass du dabei bist', to: 'Alle mit Ticket', sent: 214, failed: 2, by: 'Magda Lindner' }]

  const GROUPS = [
    { name: 'Festivaltickets', color: '#9887ef', of: ['fest'] },
    { name: 'Mit Einladung', color: '#e24d8b', of: ['mittel', 'artist'] },
    { name: 'Tagestickets', color: '#d28e05', of: ['fr', 'sa'] },
    { name: 'Shuttle', color: '#00a888', of: ['hin', 'zur'] },
  ]
  // Everything counted from the records. The pages call it again after each change.
  const DAYS = []
  const COVER = { standard: {}, mittelgschaftler: {} }
  const recount = () => {
    const items = ORDERS.flatMap((o) => o.items.map((x) => ({ ...x, o })))
    const worth = (list) => list.reduce((n, x) => n + x.price, 0)
    for (const p of PRODUCTS) {
      const mine = items.filter((x) => x.p === p.id)
      const paid = mine.filter((x) => x.o.status === 'paid')
      p.sold = paid.length
      p.held = mine.filter((x) => ['awaiting', 'reserved'].includes(x.o.status)).length
      p.revenue = worth(paid)
      p.left = p.cap === null ? null : p.cap - p.sold - p.held
      let gone = p.sold + p.held
      p.tier = Math.max(0, p.tiers.findIndex(([n]) => n === null || (gone -= n) < 0))
      p.tierLeft = p.tiers[p.tier][0] === null ? null : -gone
    }
    for (const [need, c] of Object.entries(COVER)) {
      const mine = SHIFTS.filter((s) => s.need === need)
      c.capacity = mine.reduce((n, s) => n + s.capacity, 0)
      c.taken = mine.reduce((n, s) => n + s.people.length, 0)
      c.free = c.capacity - c.taken
      c.tickets = need === 'standard' ? P.fest.left : null
    }
    // A ticket that needs a shift can't be sold without a free place for it
    for (const p of PRODUCTS) p.free = p.need === 'none' || p.left === null ? p.left : Math.min(p.left, COVER[p.need].free)
    DAYS.length = 0
    for (let i = 0; i < 18; i++) {
      const mine = items.filter((x) => x.o.status === 'paid' && x.o.paidAt.getMonth() === 1 && x.o.paidAt.getDate() === i + 1)
      const by = GROUPS.map((g) => mine.filter((x) => g.of.includes(x.p)))
      DAYS.push({ date: at(i + 1), count: by.map((l) => l.length), money: by.map(worth) })
    }
  }
  recount()

  // Bank statement of the Verein's own account (backlog of Phase 10)
  const own = ORDERS.filter((o) => o.status === 'awaiting' && o.method === 'transfer')
  const BANK = [
    [17, own[0].buyer.name, own[0].ref, own[0].total, 'match', own[0].ref],
    [17, own[1].buyer.name, `Tickets ${own[1].ref.toLowerCase().replace('-', ' ')}`, own[1].total - 2000, 'less', own[1].ref],
    [16, person().name, 'Grundstock 2027 zwei Tickets', euro(200), 'none', null],
    [16, 'Getränke Seidl GmbH', 'Gutschrift Leergut RE-4471', 3840, 'other', null],
    [15, own[2].buyer.name, own[2].ref, own[2].total + 1000, 'more', own[2].ref],
  ].map(([d, from, purpose, amount, state, ref], i) => ({ id: `k${i + 1}`, date: at(d), from, purpose, amount, state, ref }))

  // Shifts that someone offers to swap (Phase 8)
  const SWAPS = [['t1', 3, 17], ['t6', 1, 15], ['t8', 5, 12]].map(([type, n, d], i) => {
    const s = SHIFTS.filter((x) => x.type === type)[n]
    const p = s.people.find((x) => x.state === 'booked' && x.ref)
    return p && { id: `w${i + 1}`, name: p.name, ref: p.ref, shift: s.id, since: at(d, 18, 12), state: i === 2 ? 'done' : 'open', to: i === 2 ? 'Mara Sommer' : null }
  }).filter(Boolean)

  // What a Gewerk plans over the year (teams.md, later)
  const PLANS = {
    bar: { budget: euro(4200), crew: ['Jonas Ertl', 'Clara Haas'], notes: 'Am Samstag war die kleine Bar ab 22 Uhr zu knapp besetzt. Eiswürfel doppelt bestellen, die Spülmaschine braucht einen eigenen Stromkreis.', list: [['Getränkeliste mit Preisen abstimmen', 26, 2, 'Magda Lindner', true], ['Zapfanlage reservieren', 12, 3, 'Tarek Haas', false], ['Gläser und Becher zählen', 30, 4, 'Jonas Ertl', false], ['Kassen und Wechselgeld klären', 1, 7, '', false]] },
    kueche: { budget: euro(9800), crew: ['Greta Winkler'], notes: 'Freitagabend kamen 40 Leute mehr als gedacht. Lieber einen Topf Reis mehr.', list: [['Rezepte für 500 Leute hochrechnen', 20, 3, 'Vroni Aumer', false], ['Biohof wegen Gemüse anfragen', 5, 4, 'Greta Winkler', false]] },
    aufbau: { budget: euro(6500), crew: ['Linus Karl', 'Hanna Lang', 'Kilian Graf'], notes: 'Der Weg zur Turtle war nach dem Regen kaum befahrbar. Bodenplatten mitnehmen.', list: [['Zelte beim Verleih bestätigen', 10, 2, 'Xaver Stadler', true], ['Stromplan mit dem Hof abstimmen', 15, 3, 'Nele Roth', false]] },
    buehne: { budget: euro(7000), crew: [], notes: '', list: [['Lichtpult anzahlen', 4, 2, 'Samir Vogl', true], ['Technikrider der Acts einsammeln', 30, 5, 'Samir Vogl', false]] },
    awareness: { budget: euro(900), crew: ['Zoe Melnyk'], notes: '', list: [['Schulung für Donnerstag planen', 1, 6, 'Aylin Kraus', false]] },
    einlass: { budget: euro(1100), crew: [], notes: 'Zwei Handys pro Schicht reichen, wenn ein drittes geladen bereitliegt.', list: [['Bändchen bestellen', 1, 5, 'Jakob Reindl', false]] },
    shuttle: { budget: euro(3400), crew: [], notes: '', list: [] },
    cleanup: { budget: euro(700), crew: ['Theresa Rieger'], notes: '', list: [['Tonnen beim Landkreis bestellen', 15, 5, 'Leni Thaler', false]] },
  }

  window.DATA = { recount, BANK, SWAPS, PLANS, BATCHES, NOW, TEAMS, TYPES, SHIFTS, PRODUCTS, P, ORDERS, INVITES, MAILS, APPLICATIONS, MEMBERS, CLAIMS, USERS, EDITIONS, BLASTS, GROUPS, DAYS, COVER, person, code, mailOf }
}

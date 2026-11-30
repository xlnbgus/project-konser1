export const DASHBOARD_STORAGE_KEY = 'sonata_dashboard_state_v1'

export function readDashboardState() {
  try {
    const raw = localStorage.getItem(DASHBOARD_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function getTotalTicketsSold() {
  try {
    const tickets = JSON.parse(localStorage.getItem('my_tickets') || '[]')
    if (tickets.length > 0) {
      return tickets.reduce((sum, t) => sum + Number(t.quantity || 1), 0)
    }
    const dash = readDashboardState()
    if (Array.isArray(dash.orders)) {
      return dash.orders.filter((o) => o.status === 'Lunas').reduce((sum, o) => sum + Number(o.qty || 1), 0)
    }
    return 0
  } catch {
    return 0
  }
}

export function getEventSoldCount(eventId, eventTitle) {
  try {
    const tickets = JSON.parse(localStorage.getItem('my_tickets') || '[]')
    return tickets
      .filter((t) => String(t.eventId) === String(eventId) || (eventTitle && t.eventTitle === eventTitle))
      .reduce((sum, t) => sum + Number(t.quantity || 1), 0)
  } catch {
    return 0
  }
}

export function recordTicketPurchase(purchase) {
  const {
    eventId,
    eventTitle,
    eventDate = '2026-10-03',
    location = 'Jakarta',
    organizer = 'sonata Official',
    category = 'Festival',
    buyerName = 'Pengunjung sonata',
    buyerEmail = 'pembeli@sonata.id',
    quantity = 1,
    total = 0,
    paymentLabel = 'QRIS',
    ticketCode,
  } = purchase

  const code = ticketCode || `SNT-${Math.floor(1000 + Math.random() * 9000)}`
  const now = new Date()
  const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  // 1. Update my_tickets
  try {
    const existing = JSON.parse(localStorage.getItem('my_tickets') || '[]')
    const newTicket = {
      id: code,
      ticketCode: code,
      eventId,
      eventTitle,
      eventDate,
      location,
      organizer,
      category,
      quantity: Number(quantity),
      total: Number(total),
      paymentLabel,
      buyerName,
      purchasedAt: now.toISOString(),
      status: 'Valid',
    }
    localStorage.setItem('my_tickets', JSON.stringify([newTicket, ...existing]))
  } catch {
    // ignore storage errors
  }

  // 2. Sync into Dashboard Admin & Super Admin state
  try {
    const dash = readDashboardState()
    const events = Array.isArray(dash.events)
      ? dash.events.map((ev) =>
          String(ev.id) === String(eventId) || ev.title === eventTitle
            ? { ...ev, quota: Math.max(0, Number(ev.quota ?? 100) - Number(quantity)) }
            : ev
        )
      : undefined

    const newOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      buyer: buyerName,
      email: buyerEmail,
      event: eventTitle,
      category,
      qty: Number(quantity),
      total: Number(total),
      status: 'Lunas',
      date: timeStr,
    }

    const newGateTicket = {
      code,
      buyer: buyerName,
      event: eventTitle,
      category,
      status: 'Valid',
    }

    const newLog = {
      id: Date.now(),
      time: timeStr,
      user: buyerName,
      role: 'Pembeli',
      action: `Membeli ${quantity} tiket ${eventTitle} (${code})`,
    }

    const updatedDash = {
      ...dash,
      ...(events ? { events } : {}),
      orders: [newOrder, ...(Array.isArray(dash.orders) ? dash.orders : [])],
      tickets: [newGateTicket, ...(Array.isArray(dash.tickets) ? dash.tickets : [])],
      auditLogs: [newLog, ...(Array.isArray(dash.auditLogs) ? dash.auditLogs : [])],
    }

    localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(updatedDash))
  } catch {
    // ignore storage errors
  }

  window.dispatchEvent(new Event('sonata:sync'))
  window.dispatchEvent(new Event('storage'))
  return code
}

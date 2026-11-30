import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import sonataLogo from '../assets/sonata-logo.png'
import { showToast } from '../components/Toast'
import {
  GENRE_OPTIONS,
  INITIAL_EVENTS,
  INITIAL_PROMOS,
  INITIAL_TICKETS,
  INITIAL_ORDERS,
  INITIAL_ACCOUNTS,
  INITIAL_PAYOUTS,
  INITIAL_GLOBAL_SETTINGS,
  INITIAL_AUDIT_LOGS,
} from '../data/adminSeed'

const STORAGE_KEY = 'sonata_dashboard_state_v1'
const formatRp = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`

function loadSaved(key, fallback) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed[key] !== undefined ? parsed[key] : fallback
  } catch {
    return fallback
  }
}

const ADMIN_MENUS = [
  { id: 'overview', label: 'Ringkasan', icon: '📊' },
  { id: 'events', label: 'Konser & Festival', icon: '🎵' },
  { id: 'promos', label: 'Manajemen Promo', icon: '🏷️' },
  { id: 'checkin', label: 'Scan & Check-in', icon: '📱' },
  { id: 'orders', label: 'Daftar Pesanan', icon: '🧾' },
]

const SUPER_ADMIN_MENUS = [
  { id: 'accounts', label: 'Akun & Role', icon: '👥' },
  { id: 'finance', label: 'Keuangan & Payout', icon: '💰' },
  { id: 'settings', label: 'Pengaturan Global', icon: '⚙️' },
  { id: 'audit', label: 'Audit Log', icon: '📜' },
]

const cardStyle = {
  background: '#FFFFFF',
  border: '1px solid #E5E0D5',
  borderRadius: 12,
  boxShadow: '0 2px 8px rgba(26, 37, 66, 0.04)',
}

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #E5E0D5',
  background: '#FFFFFF',
  color: '#1A2542',
  fontSize: '0.86rem',
  outline: 'none',
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

const btnPrimary = {
  padding: '9px 18px',
  borderRadius: 8,
  background: '#1A2542',
  color: '#F5F2EB',
  border: 'none',
  fontSize: '0.84rem',
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

const btnOutline = {
  padding: '8px 14px',
  borderRadius: 8,
  background: '#FFFFFF',
  color: '#1A2542',
  border: '1px solid #E5E0D5',
  fontSize: '0.82rem',
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

function StatusBadge({ text }) {
  const map = {
    Lunas: { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0' },
    Disetujui: { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0' },
    Valid: { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0' },
    Aktif: { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0' },
    Pending: { bg: '#F7F1E6', color: '#9A733E', border: '#E5D3B3' },
    Menunggu: { bg: '#F7F1E6', color: '#9A733E', border: '#E5D3B3' },
    'Sudah Dipakai': { bg: '#F7F1E6', color: '#9A733E', border: '#E5D3B3' },
    Dibatalkan: { bg: '#FEE2E2', color: '#B91C1C', border: '#FECACA' },
    Ditolak: { bg: '#FEE2E2', color: '#B91C1C', border: '#FECACA' },
    Nonaktif: { bg: '#F3F4F6', color: '#5A657D', border: '#E5E0D5' },
  }
  const st = map[text] || { bg: '#F5F2EB', color: '#1A2542', border: '#E5E0D5' }
  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 10px',
      borderRadius: 6,
      fontSize: '0.72rem',
      fontWeight: 700,
      background: st.bg,
      color: st.color,
      border: `1px solid ${st.border}`,
      whiteSpace: 'nowrap',
    }}>
      {text}
    </span>
  )
}

export default function HomeAdminPage() {
  const navigate = useNavigate()

  const [role, setRole] = useState(() => localStorage.getItem('sonata_admin_role') || 'super_admin')
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

  // Persistent dashboard state
  const [events, setEvents] = useState(() => loadSaved('events', INITIAL_EVENTS))
  const [promos, setPromos] = useState(() => loadSaved('promos', INITIAL_PROMOS))
  const [tickets, setTickets] = useState(() => loadSaved('tickets', INITIAL_TICKETS))
  const [orders, setOrders] = useState(() => loadSaved('orders', INITIAL_ORDERS))
  const [accounts, setAccounts] = useState(() => loadSaved('accounts', INITIAL_ACCOUNTS))
  const [payouts, setPayouts] = useState(() => loadSaved('payouts', INITIAL_PAYOUTS))
  const [globalSettings, setGlobalSettings] = useState(() => loadSaved('globalSettings', INITIAL_GLOBAL_SETTINGS))
  const [auditLogs, setAuditLogs] = useState(() => loadSaved('auditLogs', INITIAL_AUDIT_LOGS))

  // UI states
  const [eventModalOpen, setEventModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [eventForm, setEventForm] = useState({ title: '', genre: 'Pop', date: '', venue: '', quota: 100, price: 500000, organizer: '' })

  const [scanInput, setScanInput] = useState('')
  const [scanResult, setScanResult] = useState(null)

  const [orderFilter, setOrderFilter] = useState('Semua')

  const [accountModalOpen, setAccountModalOpen] = useState(false)
  const [accountForm, setAccountForm] = useState({ name: '', email: '', role: 'Admin', org: 'sonata HQ' })

  const [newPromoter, setNewPromoter] = useState('')

  useEffect(() => {
    const handleSync = () => {
      setEvents(loadSaved('events', INITIAL_EVENTS))
      setPromos(loadSaved('promos', INITIAL_PROMOS))
      setTickets(loadSaved('tickets', INITIAL_TICKETS))
      setOrders(loadSaved('orders', INITIAL_ORDERS))
      setAuditLogs(loadSaved('auditLogs', INITIAL_AUDIT_LOGS))
    }
    window.addEventListener('sonata:sync', handleSync)
    window.addEventListener('storage', handleSync)
    return () => {
      window.removeEventListener('sonata:sync', handleSync)
      window.removeEventListener('storage', handleSync)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ events, promos, tickets, orders, accounts, payouts, globalSettings, auditLogs })
    )
  }, [events, promos, tickets, orders, accounts, payouts, globalSettings, auditLogs])

  useEffect(() => {
    localStorage.setItem('sonata_admin_role', role)
    if (role === 'admin' && SUPER_ADMIN_MENUS.some((m) => m.id === activeTab)) {
      setActiveTab('overview')
    }
  }, [role, activeTab])

  const appendLog = (action) => {
    const now = new Date()
    const time = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const actor = role === 'super_admin' ? 'Nabilah Putri' : 'Raka Mahendra'
    const roleLabel = role === 'super_admin' ? 'Super Admin' : 'Admin'
    setAuditLogs((prev) => [{ id: Date.now(), time, user: actor, role: roleLabel, action }, ...prev])
  }

  // Event CRUD handlers
  const openAddEvent = () => {
    setEditingEvent(null)
    setEventForm({ title: '', genre: 'Pop', date: '2026-11-20', venue: '', quota: 250, price: 500000, organizer: '' })
    setEventModalOpen(true)
  }

  const openEditEvent = (ev) => {
    setEditingEvent(ev)
    setEventForm({ ...ev })
    setEventModalOpen(true)
  }

  const handleSaveEvent = (e) => {
    e.preventDefault()
    if (editingEvent) {
      setEvents((prev) => prev.map((item) => (item.id === editingEvent.id ? { ...eventForm, id: editingEvent.id, quota: Number(eventForm.quota), price: Number(eventForm.price) } : item)))
      appendLog(`Mengubah data konser ${eventForm.title}`)
      showToast(`Konser "${eventForm.title}" berhasil diperbarui.`)
    } else {
      const created = { ...eventForm, id: Date.now(), quota: Number(eventForm.quota), price: Number(eventForm.price) }
      setEvents((prev) => [created, ...prev])
      appendLog(`Menambahkan konser baru ${eventForm.title}`)
      showToast(`Konser "${eventForm.title}" berhasil ditambahkan.`)
    }
    setEventModalOpen(false)
  }

  const handleDeleteEvent = (ev) => {
    setEvents((prev) => prev.filter((item) => item.id !== ev.id))
    appendLog(`Menghapus konser ${ev.title}`)
    showToast(`Konser "${ev.title}" dihapus.`)
  }

  // Promo toggle
  const handleTogglePromo = (promo) => {
    setPromos((prev) => prev.map((p) => (p.id === promo.id ? { ...p, active: !p.active } : p)))
    appendLog(`${!promo.active ? 'Mengaktifkan' : 'Menonaktifkan'} promo ${promo.title}`)
    showToast(`Promo "${promo.title}" ${!promo.active ? 'diaktifkan' : 'dinonaktifkan'}.`)
  }

  // Ticket Scan & Check-in
  const handleCheckTicket = (e) => {
    e?.preventDefault()
    const q = scanInput.trim().toUpperCase()
    if (!q) return
    const found = tickets.find((t) => t.code.toUpperCase() === q)
    if (!found) {
      setScanResult({ status: 'Tidak Ditemukan', code: q })
    } else {
      setScanResult(found)
    }
  }

  const handleConfirmCheckin = () => {
    if (!scanResult || scanResult.status !== 'Valid') return
    setTickets((prev) => prev.map((t) => (t.code === scanResult.code ? { ...t, status: 'Sudah Dipakai' } : t)))
    setScanResult({ ...scanResult, status: 'Sudah Dipakai' })
    appendLog(`Mengkonfirmasi check-in tiket ${scanResult.code} (${scanResult.event})`)
    showToast(`Check-in berhasil untuk tiket ${scanResult.code}!`)
  }

  // Order Resend
  const handleResendTicket = (order) => {
    appendLog(`Mengirim ulang e-tiket ${order.id} ke ${order.email}`)
    showToast(`E-tiket untuk ${order.id} dikirim ulang ke ${order.email}.`)
  }

  // Super Admin: Accounts
  const handleAddAccount = (e) => {
    e.preventDefault()
    const created = { ...accountForm, id: Date.now(), active: true }
    setAccounts((prev) => [created, ...prev])
    appendLog(`Menambahkan akun ${accountForm.role}: ${accountForm.name}`)
    showToast(`Akun ${accountForm.name} berhasil ditambahkan.`)
    setAccountForm({ name: '', email: '', role: 'Admin', org: 'sonata HQ' })
    setAccountModalOpen(false)
  }

  const handleRoleChange = (acc, newRole) => {
    setAccounts((prev) => prev.map((a) => (a.id === acc.id ? { ...a, role: newRole } : a)))
    appendLog(`Mengubah role ${acc.name} menjadi ${newRole}`)
    showToast(`Role ${acc.name} diubah menjadi ${newRole}.`)
  }

  const handleToggleAccount = (acc) => {
    setAccounts((prev) => prev.map((a) => (a.id === acc.id ? { ...a, active: !a.active } : a)))
    appendLog(`${!acc.active ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${acc.name}`)
    showToast(`Akun ${acc.name} ${!acc.active ? 'diaktifkan' : 'dinonaktifkan'}.`)
  }

  // Super Admin: Payouts
  const handlePayoutAction = (payout, nextStatus) => {
    setPayouts((prev) => prev.map((p) => (p.id === payout.id ? { ...p, status: nextStatus } : p)))
    appendLog(`${nextStatus === 'Disetujui' ? 'Menyetujui' : 'Menolak'} pencairan dana ${payout.promoter} (${formatRp(payout.amount)})`)
    showToast(`Payout ${payout.id} (${payout.promoter}) ${nextStatus.toLowerCase()}.`)
  }

  // Computed stats (starting from 0)
  const totalTicketsSold = orders.filter((o) => o.status === 'Lunas').reduce((acc, o) => acc + Number(o.qty || 0), 0)
  const checkinCountToday = tickets.filter((t) => t.status === 'Sudah Dipakai').length
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length
  const totalPlatformRevenue = orders.filter((o) => o.status === 'Lunas').reduce((sum, o) => sum + Number(o.total || 0), 0)

  const visibleMenus = role === 'super_admin' ? [...ADMIN_MENUS, ...SUPER_ADMIN_MENUS] : ADMIN_MENUS
  const filteredOrders = orderFilter === 'Semua' ? orders : orders.filter((o) => o.status === orderFilter)

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F2EB', color: '#1A2542', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Mobile Backdrop */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(26,37,66,0.45)', zIndex: 40 }}
        />
      )}

      {/* Left Sidebar (#1A2542) */}
      <aside
        className={`admin-sidebar ${mobileDrawerOpen ? 'drawer-open' : ''}`}
        style={{
          width: sidebarCollapsed ? 76 : 256,
          background: '#1A2542',
          color: '#F5F2EB',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          borderRight: '1px solid rgba(200, 169, 126, 0.2)',
          transition: 'width 0.25s ease, transform 0.25s ease',
          zIndex: 50,
        }}
      >
        {/* Brand Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarCollapsed ? 'center' : 'space-between',
          padding: '18px 16px',
          borderBottom: '1px solid rgba(200, 169, 126, 0.18)',
        }}>
          <div
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
            title="Kembali ke Website Utama"
          >
            <img src={sonataLogo} alt="sonata" style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', border: '1px solid rgba(200, 169, 126, 0.4)' }} />
            {!sidebarCollapsed && (
              <div>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 600, letterSpacing: '0.16em', color: '#F5F2EB', lineHeight: 1 }}>
                  sonata
                </div>
                <div style={{ fontSize: '0.65rem', color: '#C8A97E', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 3 }}>
                  {role === 'super_admin' ? 'Super Admin' : 'Admin Panel'}
                </div>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="desktop-collapse-btn"
              title="Perkecil Sidebar"
              style={{ background: 'rgba(245,242,235,0.08)', border: 'none', color: '#C8A97E', borderRadius: 6, width: 28, height: 28, cursor: 'pointer' }}
            >
              ‹
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            className="desktop-collapse-btn"
            title="Perluas Sidebar"
            style={{ margin: '10px auto 0', background: 'rgba(245,242,235,0.08)', border: 'none', color: '#C8A97E', borderRadius: 6, width: 36, height: 28, cursor: 'pointer' }}
          >
            ›
          </button>
        )}

        {/* Navigation Links */}
        <div style={{ flex: 1, padding: '16px 12px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {!sidebarCollapsed && (
            <div style={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(245,242,235,0.45)', padding: '6px 10px' }}>
              Operasional Event
            </div>
          )}
          {ADMIN_MENUS.map((m) => {
            const active = activeTab === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => { setActiveTab(m.id); setMobileDrawerOpen(false) }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: 'none',
                  borderLeft: active ? '3px solid #C8A97E' : '3px solid transparent',
                  background: active ? 'rgba(200, 169, 126, 0.16)' : 'transparent',
                  color: active ? '#C8A97E' : 'rgba(245, 242, 235, 0.82)',
                  fontWeight: active ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{m.icon}</span>
                {!sidebarCollapsed && <span>{m.label}</span>}
              </button>
            )
          })}

          {role === 'super_admin' && (
            <>
              {!sidebarCollapsed && (
                <div style={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#C8A97E', padding: '14px 10px 6px' }}>
                  Kontrol Super Admin
                </div>
              )}
              {SUPER_ADMIN_MENUS.map((m) => {
                const active = activeTab === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => { setActiveTab(m.id); setMobileDrawerOpen(false) }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: 'none',
                      borderLeft: active ? '3px solid #C8A97E' : '3px solid transparent',
                      background: active ? 'rgba(200, 169, 126, 0.16)' : 'transparent',
                      color: active ? '#C8A97E' : 'rgba(245, 242, 235, 0.82)',
                      fontWeight: active ? 700 : 500,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>{m.icon}</span>
                    {!sidebarCollapsed && <span>{m.label}</span>}
                  </button>
                )
              })}
            </>
          )}
        </div>

        {/* Footer action */}
        <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(200, 169, 126, 0.18)' }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 8,
              background: 'rgba(245, 242, 235, 0.08)',
              border: '1px solid rgba(200, 169, 126, 0.25)',
              color: '#F5F2EB',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {sidebarCollapsed ? '🏠' : '← Halaman Utama'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Top Bar */}
        <header style={{
          background: '#FFFFFF',
          borderBottom: '1px solid #E5E0D5',
          padding: '14px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              className="mobile-drawer-btn"
              style={{ ...btnOutline, padding: '7px 10px' }}
            >
              ☰
            </button>
            <div>
              <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.35rem', fontWeight: 700, color: '#1A2542', margin: 0 }}>
                {visibleMenus.find((m) => m.id === activeTab)?.label || 'Dashboard'}
              </h1>
              <p style={{ fontSize: '0.76rem', color: '#5A657D', margin: 0 }}>
                Portal manajemen konser musik &amp; festival resmi sonata
              </p>
            </div>
          </div>

          {/* Role Simulator Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#5A657D', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Simulasi Role:
            </span>
            <div style={{ display: 'flex', background: '#F5F2EB', border: '1px solid #E5E0D5', borderRadius: 8, padding: 3 }}>
              {[
                { id: 'admin', label: 'Admin' },
                { id: 'super_admin', label: 'Super Admin' },
              ].map((r) => {
                const isActive = role === r.id
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRole(r.id)
                      showToast(`Mode role beralih ke ${r.label}`)
                    }}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 6,
                      border: 'none',
                      background: isActive ? '#1A2542' : 'transparent',
                      color: isActive ? '#C8A97E' : '#5A657D',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    {r.label}
                  </button>
                )
              })}
            </div>
          </div>
        </header>

        {/* Tab Body */}
        <main style={{ padding: 24, maxWidth: 1280, width: '100%', margin: '0 auto' }}>

          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                {[
                  { label: 'Total Tiket Terjual', val: totalTicketsSold.toLocaleString('id-ID'), sub: '+12% minggu ini' },
                  { label: 'Event Aktif', val: events.length, sub: 'Khusus konser & festival musik' },
                  { label: 'Total Check-in Hari Ini', val: checkinCountToday, sub: 'Terverifikasi gate scanner' },
                  { label: 'Pesanan Pending', val: pendingOrdersCount, sub: 'Menunggu konfirmasi bayar' },
                ].map((stat) => (
                  <div key={stat.label} style={{ ...cardStyle, padding: 20 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5A657D', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                      {stat.label}
                    </div>
                    <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '2rem', fontWeight: 700, color: '#1A2542', lineHeight: 1.1 }}>
                      {stat.val}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#9A733E', fontWeight: 600, marginTop: 6 }}>
                      {stat.sub}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ ...cardStyle, padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                    Transaksi Terbaru
                  </h2>
                  <button type="button" onClick={() => setActiveTab('orders')} style={btnOutline}>
                    Lihat Semua Pesanan →
                  </button>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #E5E0D5', color: '#5A657D', textAlign: 'left' }}>
                        <th style={{ padding: '10px 8px' }}>ID Pesanan</th>
                        <th style={{ padding: '10px 8px' }}>Pembeli</th>
                        <th style={{ padding: '10px 8px' }}>Konser</th>
                        <th style={{ padding: '10px 8px' }}>Total</th>
                        <th style={{ padding: '10px 8px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ padding: '24px 8px', textAlign: 'center', color: '#5A657D' }}>
                            Belum ada transaksi.
                          </td>
                        </tr>
                      ) : orders.slice(0, 5).map((o) => (
                        <tr key={o.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                          <td style={{ padding: '12px 8px', fontWeight: 700 }}>{o.id}</td>
                          <td style={{ padding: '12px 8px' }}>{o.buyer}</td>
                          <td style={{ padding: '12px 8px' }}>{o.event}</td>
                          <td style={{ padding: '12px 8px', fontWeight: 600 }}>{formatRp(o.total)}</td>
                          <td style={{ padding: '12px 8px' }}><StatusBadge text={o.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. MANAJEMEN KONSER & FESTIVAL */}
          {activeTab === 'events' && (
            <div style={{ ...cardStyle, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
                <div>
                  <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                    Daftar Konser &amp; Festival Musik
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#5A657D', margin: '4px 0 0' }}>
                    Kelola jadwal, genre musik, kuota, dan harga tiket konser.
                  </p>
                </div>
                <button type="button" onClick={openAddEvent} style={btnPrimary}>
                  + Tambah Konser
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #E5E0D5', color: '#5A657D', textAlign: 'left' }}>
                      <th style={{ padding: '10px 8px' }}>Nama Konser</th>
                      <th style={{ padding: '10px 8px' }}>Genre</th>
                      <th style={{ padding: '10px 8px' }}>Tanggal</th>
                      <th style={{ padding: '10px 8px' }}>Venue</th>
                      <th style={{ padding: '10px 8px' }}>Sisa Kuota</th>
                      <th style={{ padding: '10px 8px' }}>Harga</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((ev) => (
                      <tr key={ev.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                        <td style={{ padding: '12px 8px', fontWeight: 700 }}>{ev.title}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{ padding: '3px 9px', borderRadius: 6, background: '#F7F1E6', border: '1px solid #E5D3B3', color: '#9A733E', fontSize: '0.72rem', fontWeight: 700 }}>
                            {ev.genre}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px' }}>{ev.date}</td>
                        <td style={{ padding: '12px 8px', color: '#5A657D' }}>{ev.venue}</td>
                        <td style={{ padding: '12px 8px', fontWeight: 600 }}>{ev.quota}</td>
                        <td style={{ padding: '12px 8px', fontWeight: 700 }}>{formatRp(ev.price)}</td>
                        <td style={{ padding: '12px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button type="button" onClick={() => openEditEvent(ev)} style={{ ...btnOutline, padding: '5px 10px', marginRight: 6 }}>
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev)}
                            style={{ ...btnOutline, padding: '5px 10px', color: '#B91C1C', borderColor: '#FECACA', background: '#FEF2F2' }}
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. MANAJEMEN PROMO */}
          {activeTab === 'promos' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ ...cardStyle, padding: 22 }}>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: '0 0 6px' }}>
                  Daftar Promo &amp; Diskon Otomatis
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#5A657D', margin: '0 0 18px' }}>
                  Promo diterapkan otomatis saat checkout tanpa menampilkan kode voucher ke publik.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                  {promos.map((p) => (
                    <div key={p.id} style={{ ...cardStyle, padding: 20, background: p.active ? '#FFFFFF' : '#FAF8F4' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <StatusBadge text={p.active ? 'Aktif' : 'Nonaktif'} />
                        <button type="button" onClick={() => handleTogglePromo(p)} style={btnOutline}>
                          {p.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </div>
                      <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.1rem', fontWeight: 700, margin: '0 0 4px' }}>
                        {p.title}
                      </h3>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#9A733E', marginBottom: 10 }}>
                        {p.benefit}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#5A657D', marginBottom: 4 }}>
                        Periode: <strong>{p.period}</strong>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#5A657D' }}>
                        Total Klaim: <strong>{p.claims.toLocaleString('id-ID')} pengguna</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. SCAN & CHECK-IN TIKET */}
          {activeTab === 'checkin' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
              <div style={{ ...cardStyle, padding: 24 }}>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: '0 0 8px' }}>
                  Verifikasi QR / Booking ID
                </h2>
                <p style={{ fontSize: '0.82rem', color: '#5A657D', margin: '0 0 18px' }}>
                  Masukkan kode booking e-tiket pengunjung yang sudah dibeli (contoh: <strong>SNT-1234</strong>).
                </p>

                <form onSubmit={handleCheckTicket} style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
                  <input
                    type="text"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    placeholder="Masukkan kode QR / Booking ID..."
                    style={inputStyle}
                  />
                  <button type="submit" style={{ ...btnPrimary, whiteSpace: 'nowrap' }}>
                    Cek Tiket
                  </button>
                </form>

                {scanResult && (
                  <div style={{ padding: 16, borderRadius: 10, background: '#F5F2EB', border: '1px solid #E5E0D5' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>Kode: {scanResult.code}</span>
                      <StatusBadge text={scanResult.status} />
                    </div>
                    {scanResult.status !== 'Tidak Ditemukan' ? (
                      <>
                        <div style={{ fontSize: '0.84rem', color: '#1A2542', marginBottom: 4 }}>
                          Pembeli: <strong>{scanResult.buyer}</strong>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#5A657D', marginBottom: 4 }}>
                          Event: {scanResult.event}
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#5A657D', marginBottom: 14 }}>
                          Kategori: {scanResult.category}
                        </div>
                        {scanResult.status === 'Valid' && (
                          <button type="button" onClick={handleConfirmCheckin} style={btnPrimary}>
                            Konfirmasi Check-in
                          </button>
                        )}
                      </>
                    ) : (
                      <p style={{ fontSize: '0.82rem', color: '#B91C1C', margin: 0 }}>
                        Kode tiket tidak terdaftar di sistem sonata.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div style={{ ...cardStyle, padding: 24 }}>
                <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.1rem', fontWeight: 700, margin: '0 0 12px' }}>
                  Daftar Tiket Terdaftar
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {tickets.length === 0 ? (
                    <div style={{ padding: '20px 14px', textAlign: 'center', color: '#5A657D', fontSize: '0.84rem', background: '#FAF8F4', borderRadius: 8, border: '1px dashed #E5E0D5' }}>
                      Belum ada tiket yang dibeli.
                    </div>
                  ) : tickets.map((t) => (
                    <div
                      key={t.code}
                      onClick={() => { setScanInput(t.code); setScanResult(t) }}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1px solid #E5E0D5',
                        cursor: 'pointer',
                        background: '#FAF8F4',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{t.code} · {t.buyer}</div>
                        <div style={{ fontSize: '0.76rem', color: '#5A657D' }}>{t.event} ({t.category})</div>
                      </div>
                      <StatusBadge text={t.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. DAFTAR PESANAN */}
          {activeTab === 'orders' && (
            <div style={{ ...cardStyle, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                  Daftar Pesanan Pembeli
                </h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['Semua', 'Lunas', 'Pending', 'Dibatalkan'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: 8,
                        border: '1px solid #E5E0D5',
                        background: orderFilter === st ? '#1A2542' : '#FFFFFF',
                        color: orderFilter === st ? '#F5F2EB' : '#5A657D',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #E5E0D5', color: '#5A657D', textAlign: 'left' }}>
                      <th style={{ padding: '10px 8px' }}>ID Pesanan</th>
                      <th style={{ padding: '10px 8px' }}>Nama Pembeli</th>
                      <th style={{ padding: '10px 8px' }}>Event</th>
                      <th style={{ padding: '10px 8px' }}>Kategori Tiket</th>
                      <th style={{ padding: '10px 8px' }}>Status Bayar</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '24px 8px', textAlign: 'center', color: '#5A657D' }}>
                          Belum ada pesanan.
                        </td>
                      </tr>
                    ) : filteredOrders.map((o) => (
                      <tr key={o.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                        <td style={{ padding: '12px 8px', fontWeight: 700 }}>{o.id}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 600 }}>{o.buyer}</div>
                          <div style={{ fontSize: '0.74rem', color: '#5A657D' }}>{o.email}</div>
                        </td>
                        <td style={{ padding: '12px 8px' }}>{o.event}</td>
                        <td style={{ padding: '12px 8px' }}>{o.category} (x{o.qty})</td>
                        <td style={{ padding: '12px 8px' }}><StatusBadge text={o.status} /></td>
                        <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                          <button type="button" onClick={() => handleResendTicket(o)} style={btnOutline}>
                            Kirim Ulang E-Tiket
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. SUPER ADMIN: MANAJEMEN AKUN & ROLE */}
          {activeTab === 'accounts' && role === 'super_admin' && (
            <div style={{ ...cardStyle, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
                <div>
                  <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                    Manajemen Akun &amp; Role
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#5A657D', margin: '4px 0 0' }}>
                    Kelola akses Admin operasional dan mitra Promotor resmi.
                  </p>
                </div>
                <button type="button" onClick={() => setAccountModalOpen(true)} style={btnPrimary}>
                  + Tambah Admin Baru
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #E5E0D5', color: '#5A657D', textAlign: 'left' }}>
                      <th style={{ padding: '10px 8px' }}>Nama</th>
                      <th style={{ padding: '10px 8px' }}>Email</th>
                      <th style={{ padding: '10px 8px' }}>Organisasi</th>
                      <th style={{ padding: '10px 8px' }}>Role</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px', textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((acc) => (
                      <tr key={acc.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                        <td style={{ padding: '12px 8px', fontWeight: 700 }}>{acc.name}</td>
                        <td style={{ padding: '12px 8px', color: '#5A657D' }}>{acc.email}</td>
                        <td style={{ padding: '12px 8px' }}>{acc.org}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <select
                            value={acc.role}
                            onChange={(e) => handleRoleChange(acc, e.target.value)}
                            style={{ ...inputStyle, width: 'auto', padding: '5px 10px', fontSize: '0.78rem', fontWeight: 600 }}
                          >
                            <option value="Super Admin">Super Admin</option>
                            <option value="Admin">Admin</option>
                            <option value="Promotor">Promotor</option>
                          </select>
                        </td>
                        <td style={{ padding: '12px 8px' }}><StatusBadge text={acc.active ? 'Aktif' : 'Nonaktif'} /></td>
                        <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                          <button type="button" onClick={() => handleToggleAccount(acc)} style={btnOutline}>
                            {acc.active ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. SUPER ADMIN: KEUANGAN & PAYOUT */}
          {activeTab === 'finance' && role === 'super_admin' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                <div style={{ ...cardStyle, padding: 22 }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5A657D', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                    Total Pendapatan Platform
                  </div>
                  <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.85rem', fontWeight: 700, color: '#1A2542' }}>
                    {formatRp(totalPlatformRevenue)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#9A733E', fontWeight: 600, marginTop: 6 }}>
                    Akumulasi bruto seluruh konser musik
                  </div>
                </div>

                <div style={{ ...cardStyle, padding: 22 }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5A657D', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                    Pengaturan Biaya Admin / Layanan (%)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      value={globalSettings.adminFeePercent}
                      onChange={(e) => setGlobalSettings((s) => ({ ...s, adminFeePercent: Number(e.target.value) }))}
                      style={{ ...inputStyle, width: 90, fontWeight: 700 }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        appendLog(`Mengubah biaya layanan platform menjadi ${globalSettings.adminFeePercent}%`)
                        showToast(`Biaya layanan disimpan (${globalSettings.adminFeePercent}%).`)
                      }}
                      style={btnPrimary}
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ ...cardStyle, padding: 22 }}>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: '0 0 16px' }}>
                  Permintaan Pencairan Dana (Payout Promotor)
                </h2>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #E5E0D5', color: '#5A657D', textAlign: 'left' }}>
                        <th style={{ padding: '10px 8px' }}>ID</th>
                        <th style={{ padding: '10px 8px' }}>Promotor</th>
                        <th style={{ padding: '10px 8px' }}>Event</th>
                        <th style={{ padding: '10px 8px' }}>Nominal</th>
                        <th style={{ padding: '10px 8px' }}>Rekening</th>
                        <th style={{ padding: '10px 8px' }}>Status</th>
                        <th style={{ padding: '10px 8px', textAlign: 'right' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payouts.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ padding: '24px 8px', textAlign: 'center', color: '#5A657D' }}>
                            Belum ada permintaan pencairan dana.
                          </td>
                        </tr>
                      ) : payouts.map((p) => (
                        <tr key={p.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                          <td style={{ padding: '12px 8px', fontWeight: 700 }}>{p.id}</td>
                          <td style={{ padding: '12px 8px', fontWeight: 700 }}>{p.promoter}</td>
                          <td style={{ padding: '12px 8px' }}>{p.event}</td>
                          <td style={{ padding: '12px 8px', fontWeight: 700 }}>{formatRp(p.amount)}</td>
                          <td style={{ padding: '12px 8px', color: '#5A657D' }}>{p.bank}</td>
                          <td style={{ padding: '12px 8px' }}><StatusBadge text={p.status} /></td>
                          <td style={{ padding: '12px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {p.status === 'Menunggu' ? (
                              <>
                                <button type="button" onClick={() => handlePayoutAction(p, 'Disetujui')} style={{ ...btnPrimary, padding: '6px 12px', marginRight: 6 }}>
                                  Setujui
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePayoutAction(p, 'Ditolak')}
                                  style={{ ...btnOutline, padding: '6px 12px', color: '#B91C1C', borderColor: '#FECACA', background: '#FEF2F2' }}
                                >
                                  Tolak
                                </button>
                              </>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: '#5A657D' }}>Selesai</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 8. SUPER ADMIN: PENGATURAN WEBSITE GLOBAL */}
          {activeTab === 'settings' && role === 'super_admin' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
              <div style={{ ...cardStyle, padding: 22 }}>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.15rem', fontWeight: 700, margin: '0 0 14px' }}>
                  Banner Hero Utama
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A657D', marginBottom: 6 }}>Judul Banner Utama</label>
                    <input
                      type="text"
                      value={globalSettings.heroTitle}
                      onChange={(e) => setGlobalSettings((s) => ({ ...s, heroTitle: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A657D', marginBottom: 6 }}>Subjudul Banner</label>
                    <textarea
                      rows={3}
                      value={globalSettings.heroSubtitle}
                      onChange={(e) => setGlobalSettings((s) => ({ ...s, heroSubtitle: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      appendLog(`Memperbarui banner hero utama: ${globalSettings.heroTitle}`)
                      showToast('Pengaturan banner hero berhasil disimpan.')
                    }}
                    style={btnPrimary}
                  >
                    Simpan Banner
                  </button>
                </div>
              </div>

              <div style={{ ...cardStyle, padding: 22 }}>
                <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.15rem', fontWeight: 700, margin: '0 0 14px' }}>
                  Metode Pembayaran &amp; Mitra Promotor
                </h2>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A657D', marginBottom: 8 }}>Status Metode Pembayaran</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {Object.entries(globalSettings.paymentMethods).map(([method, enabled]) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          setGlobalSettings((s) => ({
                            ...s,
                            paymentMethods: { ...s.paymentMethods, [method]: !enabled },
                          }))
                          appendLog(`${!enabled ? 'Mengaktifkan' : 'Menonaktifkan'} metode pembayaran ${method}`)
                          showToast(`${method} ${!enabled ? 'diaktifkan' : 'dinonaktifkan'}.`)
                        }}
                        style={{
                          padding: '7px 14px',
                          borderRadius: 8,
                          border: `1px solid ${enabled ? '#1A2542' : '#E5E0D5'}`,
                          background: enabled ? '#1A2542' : '#FFFFFF',
                          color: enabled ? '#F5F2EB' : '#5A657D',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {enabled ? '✓ ' : ''}{method}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A657D', marginBottom: 8 }}>Mitra Promotor Resmi</div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    <input
                      type="text"
                      value={newPromoter}
                      onChange={(e) => setNewPromoter(e.target.value)}
                      placeholder="Nama promotor musik baru..."
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newPromoter.trim()) return
                        setGlobalSettings((s) => ({ ...s, promoters: [...s.promoters, newPromoter.trim()] }))
                        appendLog(`Menambahkan mitra promotor ${newPromoter.trim()}`)
                        showToast(`Promotor ${newPromoter.trim()} ditambahkan.`)
                        setNewPromoter('')
                      }}
                      style={btnPrimary}
                    >
                      Tambah
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {globalSettings.promoters.map((pr) => (
                      <span
                        key={pr}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 6, background: '#F5F2EB', border: '1px solid #E5E0D5', fontSize: '0.78rem', fontWeight: 600 }}
                      >
                        {pr}
                        <button
                          type="button"
                          onClick={() => setGlobalSettings((s) => ({ ...s, promoters: s.promoters.filter((x) => x !== pr) }))}
                          style={{ background: 'none', border: 'none', color: '#B91C1C', cursor: 'pointer', fontWeight: 700 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. SUPER ADMIN: AUDIT LOG */}
          {activeTab === 'audit' && role === 'super_admin' && (
            <div style={{ ...cardStyle, padding: 22 }}>
              <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, margin: '0 0 16px' }}>
                Audit Log Aktivitas Sistem
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #E5E0D5', color: '#5A657D', textAlign: 'left' }}>
                      <th style={{ padding: '10px 8px' }}>Waktu</th>
                      <th style={{ padding: '10px 8px' }}>User</th>
                      <th style={{ padding: '10px 8px' }}>Role</th>
                      <th style={{ padding: '10px 8px' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: '24px 8px', textAlign: 'center', color: '#5A657D' }}>
                          Belum ada aktivitas.
                        </td>
                      </tr>
                    ) : auditLogs.map((log) => (
                      <tr key={log.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                        <td style={{ padding: '12px 8px', color: '#5A657D', whiteSpace: 'nowrap' }}>{log.time}</td>
                        <td style={{ padding: '12px 8px', fontWeight: 700 }}>{log.user}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <span style={{ padding: '3px 8px', borderRadius: 6, background: '#F7F1E6', border: '1px solid #E5D3B3', color: '#9A733E', fontSize: '0.72rem', fontWeight: 700 }}>
                            {log.role}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px' }}>{log.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Tambah / Edit Konser */}
      {eventModalOpen && (
        <div
          onClick={() => setEventModalOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(26,37,66,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 100 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ ...cardStyle, width: '100%', maxWidth: 480, padding: 24 }}>
            <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.25rem', fontWeight: 700, margin: '0 0 16px' }}>
              {editingEvent ? 'Edit Konser / Festival' : 'Tambah Konser / Festival Baru'}
            </h3>
            <form onSubmit={handleSaveEvent} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input required placeholder="Nama Konser / Festival" value={eventForm.title} onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <select value={eventForm.genre} onChange={(e) => setEventForm((f) => ({ ...f, genre: e.target.value }))} style={inputStyle}>
                  {GENRE_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <input required type="date" value={eventForm.date} onChange={(e) => setEventForm((f) => ({ ...f, date: e.target.value }))} style={inputStyle} />
              </div>
              <input required placeholder="Venue / Lokasi" value={eventForm.venue} onChange={(e) => setEventForm((f) => ({ ...f, venue: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <input required type="number" min="1" placeholder="Sisa Kuota" value={eventForm.quota} onChange={(e) => setEventForm((f) => ({ ...f, quota: e.target.value }))} style={inputStyle} />
                <input required type="number" min="0" placeholder="Harga Tiket" value={eventForm.price} onChange={(e) => setEventForm((f) => ({ ...f, price: e.target.value }))} style={inputStyle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setEventModalOpen(false)} style={btnOutline}>Batal</button>
                <button type="submit" style={btnPrimary}>{editingEvent ? 'Simpan Perubahan' : 'Tambah Konser'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Admin Baru */}
      {accountModalOpen && (
        <div
          onClick={() => setAccountModalOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(26,37,66,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 100 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ ...cardStyle, width: '100%', maxWidth: 420, padding: 24 }}>
            <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.25rem', fontWeight: 700, margin: '0 0 16px' }}>
              Tambah Akun Admin / Promotor
            </h3>
            <form onSubmit={handleAddAccount} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input required placeholder="Nama Lengkap" value={accountForm.name} onChange={(e) => setAccountForm((f) => ({ ...f, name: e.target.value }))} style={inputStyle} />
              <input required type="email" placeholder="Email" value={accountForm.email} onChange={(e) => setAccountForm((f) => ({ ...f, email: e.target.value }))} style={inputStyle} />
              <select value={accountForm.role} onChange={(e) => setAccountForm((f) => ({ ...f, role: e.target.value }))} style={inputStyle}>
                <option value="Admin">Admin</option>
                <option value="Super Admin">Super Admin</option>
                <option value="Promotor">Promotor</option>
              </select>
              <input required placeholder="Organisasi / Promotor" value={accountForm.org} onChange={(e) => setAccountForm((f) => ({ ...f, org: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setAccountModalOpen(false)} style={btnOutline}>Batal</button>
                <button type="submit" style={btnPrimary}>Simpan Akun</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .admin-sidebar {
            position: fixed;
            top: 0;
            bottom: 0;
            left: 0;
            transform: translateX(-100%);
          }
          .admin-sidebar.drawer-open {
            transform: translateX(0);
          }
          .desktop-collapse-btn {
            display: none !important;
          }
        }
        @media (min-width: 901px) {
          .mobile-drawer-btn {
            display: none !important;
          }
        }
      `}</style>
    </div>
  )
}

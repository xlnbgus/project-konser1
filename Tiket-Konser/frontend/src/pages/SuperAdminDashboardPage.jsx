import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  adminApi,
  clearStoredSession,
  getStoredSession,
  resolveMediaUrl,
  superAdminApi,
} from '../api'
import sonataLogo from '../assets/sonata-logo.png'
import AdminConcertModal from '../components/AdminConcertModal'
import { showToast } from '../components/Toast'

const formatRp = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`

const SUPER_MENUS = [
  { id: 'executive', label: 'Ringkasan Eksekutif & Keuangan' },
  { id: 'events', label: 'Kelola Konser & Venue' },
  { id: 'users', label: 'Manajemen Akun & Role' },
  { id: 'orders', label: 'Transaksi & Kontrol Penjualan' },
]

const cardStyle = {
  background: '#FFFFFF',
  border: '1px solid #E5E0D5',
  borderRadius: 14,
  boxShadow: '0 2px 10px rgba(26, 37, 66, 0.05)',
}

const btnGold = {
  padding: '9px 18px',
  borderRadius: 8,
  background: '#C8A97E',
  color: '#1A2542',
  border: 'none',
  fontSize: '0.84rem',
  fontWeight: 800,
  cursor: 'pointer',
}

const btnOutline = {
  padding: '8px 14px',
  borderRadius: 8,
  background: '#FFFFFF',
  color: '#1A2542',
  border: '1px solid #E5E0D5',
  fontSize: '0.8rem',
  fontWeight: 600,
  cursor: 'pointer',
}

export default function SuperAdminDashboardPage() {
  const navigate = useNavigate()
  const session = getStoredSession()
  const token = session?.token || ''
  const currentUser = session?.user

  const [activeTab, setActiveTab] = useState('executive')
  const [events, setEvents] = useState([])
  const [users, setUsers] = useState([])
  const [orders, setOrders] = useState([])
  const [analytics, setAnalytics] = useState({
    totalOrders: 0,
    paidOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    soldTickets: 0,
    totalEvents: 0,
    salesOpen: true,
  })
  const [loading, setLoading] = useState(true)

  const [concertModalOpen, setConcertModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [savingConcert, setSavingConcert] = useState(false)

  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'admin',
  })

  const loadAll = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const [evRes, usrRes, ordRes, anRes] = await Promise.all([
        adminApi.getEvents(token),
        superAdminApi.getUsers(token),
        adminApi.getOrders(token),
        adminApi.getAnalytics(token),
      ])
      setEvents(evRes.events || [])
      setUsers(usrRes.users || [])
      setOrders(ordRes.orders || [])
      if (anRes.analytics) setAnalytics(anRes.analytics)
    } catch (err) {
      showToast(err.message || 'Gagal memuat data Super Admin', 'error')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleLogout = () => {
    clearStoredSession()
    showToast('Berhasil keluar dari akun Super Admin.')
    navigate('/login', { replace: true })
  }

  const handleSaveConcert = async (formData) => {
    setSavingConcert(true)
    try {
      if (editingEvent) {
        await adminApi.updateEvent(token, editingEvent.id, formData)
        showToast('Konser berhasil diperbarui di database konser_ukk.')
      } else {
        await adminApi.createEvent(token, formData)
        showToast('Konser baru berhasil ditayangkan ke Web & Mobile.')
      }
      setConcertModalOpen(false)
      setEditingEvent(null)
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan konser', 'error')
    } finally {
      setSavingConcert(false)
    }
  }

  const handleDeleteConcert = async (ev) => {
    if (!window.confirm(`Hapus konser "${ev.title}" dari database?`)) return
    try {
      await adminApi.deleteEvent(token, ev.id)
      showToast(`Konser "${ev.title}" dihapus.`)
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal menghapus konser', 'error')
    }
  }

  const handleToggleSales = async () => {
    try {
      const next = !analytics.salesOpen
      await adminApi.toggleSales(token, { isSalesOpen: next })
      setAnalytics((prev) => ({ ...prev, salesOpen: next }))
      showToast(next ? 'Penjualan tiket global DIBUKA.' : 'Penjualan tiket global DITUTUP.')
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status penjualan', 'error')
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    try {
      await superAdminApi.createUser(token, newUserForm)
      showToast(`Akun ${newUserForm.email} (${newUserForm.role}) berhasil dibuat.`)
      setNewUserForm({ name: '', email: '', phone: '', password: '', role: 'admin' })
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal membuat akun', 'error')
    }
  }

  const handleChangeRole = async (u, nextRole) => {
    try {
      await superAdminApi.updateUserRole(token, u.id, nextRole)
      showToast(`Role ${u.name} diubah menjadi ${nextRole}.`)
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal mengubah role akun', 'error')
    }
  }

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Hapus akun ${u.email}?`)) return
    try {
      await superAdminApi.deleteUser(token, u.id)
      showToast(`Akun ${u.email} dihapus.`)
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal menghapus akun', 'error')
    }
  }

  const handleResendEmail = async (order) => {
    try {
      const res = await adminApi.resendOrderEmail(token, order.id)
      showToast(res.message || 'E-ticket dikirim ulang ke email pembeli.')
    } catch (err) {
      showToast(err.message || 'Gagal mengirim ulang email', 'error')
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F2EB', color: '#1A2542', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Super Admin Sidebar */}
      <aside
        style={{
          width: 268,
          background: '#11192E',
          color: '#F5F2EB',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          borderRight: '1px solid rgba(200, 169, 126, 0.3)',
        }}
      >
        <div style={{ padding: '20px 18px', borderBottom: '1px solid rgba(200, 169, 126, 0.22)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src={sonataLogo}
            alt="sonata"
            style={{ width: 38, height: 38, borderRadius: 10, objectFit: 'cover', border: '1.5px solid #C8A97E' }}
          />
          <div>
            <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.22rem', fontWeight: 700, letterSpacing: '0.12em' }}>
              sonata
            </div>
            <div style={{ fontSize: '0.68rem', color: '#C8A97E', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Super Admin Portal
            </div>
          </div>
        </div>

        <div style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {SUPER_MENUS.map((m) => {
            const active = activeTab === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveTab(m.id)}
                style={{
                  padding: '11px 14px',
                  borderRadius: 8,
                  border: 'none',
                  borderLeft: active ? '3px solid #C8A97E' : '3px solid transparent',
                  background: active ? 'rgba(200, 169, 126, 0.18)' : 'transparent',
                  color: active ? '#C8A97E' : 'rgba(245, 242, 235, 0.84)',
                  fontWeight: active ? 700 : 500,
                  fontSize: '0.86rem',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            )
          })}
        </div>

        <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(200, 169, 126, 0.22)' }}>
          <div style={{ fontSize: '0.75rem', color: '#DFC9A8', marginBottom: 8, padding: '0 4px' }}>
            {currentUser?.name} ({currentUser?.email})
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(180, 60, 60, 0.25)',
              border: '1px solid rgba(252, 165, 165, 0.4)',
              color: '#FECACA',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            background: '#FFFFFF',
            borderBottom: '1px solid #E5E0D5',
            padding: '16px 26px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.42rem', fontWeight: 700, margin: 0 }}>
              {SUPER_MENUS.find((m) => m.id === activeTab)?.label}
            </h1>
            <p style={{ fontSize: '0.78rem', color: '#686D76', margin: '2px 0 0' }}>
              Otoritas Penuh Super Admin · Database MySQL konser_ukk
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={handleToggleSales}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid',
                borderColor: analytics.salesOpen ? '#1E6B52' : '#B43C3C',
                background: analytics.salesOpen ? '#E7F3EE' : '#FEEAEA',
                color: analytics.salesOpen ? '#1E6B52' : '#B43C3C',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              Status Penjualan: {analytics.salesOpen ? 'DIBUKA' : 'DITUTUP'}
            </button>
            <button type="button" onClick={loadAll} style={btnOutline}>
              Refresh
            </button>
          </div>
        </header>

        <main style={{ padding: 26, maxWidth: 1240, width: '100%', boxSizing: 'border-box' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#686D76' }}>Memuat data eksekutif...</div>
          ) : (
            <>
              {activeTab === 'executive' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 16 }}>
                    <div style={{ ...cardStyle, padding: 22, background: '#1A2542', color: '#F5F2EB', borderColor: '#C8A97E' }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#C8A97E', textTransform: 'uppercase' }}>
                        Total Pendapatan Tiket
                      </div>
                      <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.85rem', fontWeight: 700, marginTop: 6 }}>
                        {formatRp(analytics.totalRevenue)}
                      </div>
                    </div>
                    <div style={{ ...cardStyle, padding: 22 }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#686D76', textTransform: 'uppercase' }}>
                        Total Tiket Terjual
                      </div>
                      <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.85rem', fontWeight: 700, marginTop: 6 }}>
                        {analytics.soldTickets}
                      </div>
                    </div>
                    <div style={{ ...cardStyle, padding: 22 }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#686D76', textTransform: 'uppercase' }}>
                        Total Akun Terdaftar
                      </div>
                      <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.85rem', fontWeight: 700, marginTop: 6 }}>
                        {users.length}
                      </div>
                    </div>
                    <div style={{ ...cardStyle, padding: 22 }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#686D76', textTransform: 'uppercase' }}>
                        Konser Aktif
                      </div>
                      <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.85rem', fontWeight: 700, marginTop: 6 }}>
                        {events.length}
                      </div>
                    </div>
                  </div>

                  <div style={{ ...cardStyle, padding: 22 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', margin: 0 }}>
                        Katalog Konser &amp; Kuota Real-Time
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(null)
                          setConcertModalOpen(true)
                        }}
                        style={btnGold}
                      >
                        + Tambah Konser Baru
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                      {events.slice(0, 6).map((ev) => (
                        <div key={ev.id} style={{ padding: 14, borderRadius: 10, border: '1px solid #E5E0D5', background: '#FAF8F4' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{ev.title}</div>
                          <div style={{ fontSize: '0.78rem', color: '#686D76', marginTop: 4 }}>{ev.fullAddress}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: '0.8rem', fontWeight: 700 }}>
                            <span>{formatRp(ev.price)}</span>
                            <span style={{ color: '#1E6B52' }}>Sisa Kuota: {ev.quota}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'events' && (
                <div style={{ ...cardStyle, padding: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <div>
                      <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', margin: 0 }}>
                        Kelola Seluruh Konser &amp; Alamat Lengkap
                      </h2>
                      <p style={{ fontSize: '0.82rem', color: '#686D76', margin: '4px 0 0' }}>
                        Sinkron otomatis ke halaman utama Web dan aplikasi Mobile.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEvent(null)
                        setConcertModalOpen(true)
                      }}
                      style={btnGold}
                    >
                      + Tambah Konser
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 16,
                          padding: 14,
                          borderRadius: 12,
                          border: '1px solid #E5E0D5',
                          background: '#FAF8F4',
                        }}
                      >
                        <img
                          src={resolveMediaUrl(ev.imageUrl)}
                          alt={ev.title}
                          style={{ width: 92, height: 66, borderRadius: 8, objectFit: 'cover', background: '#1A2542', flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                            {ev.title} <span style={{ color: '#9A733E', fontSize: '0.75rem' }}>• {ev.category}</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', marginTop: 2 }}>
                            {ev.date} • <strong>{ev.venueName}</strong> — {formatRp(ev.price)} (Kuota: {ev.quota})
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#686D76', marginTop: 2 }}>{ev.fullAddress}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(ev)
                              setConcertModalOpen(true)
                            }}
                            style={btnOutline}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteConcert(ev)}
                            style={{ ...btnOutline, color: '#B43C3C', borderColor: '#FECACA', background: '#FEEAEA' }}
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'users' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 20 }}>
                  <form onSubmit={handleCreateUser} style={{ ...cardStyle, padding: 20, display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", margin: 0 }}>Tambah Akun Baru</h3>
                    <input
                      required
                      placeholder="Nama Lengkap"
                      value={newUserForm.name}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, name: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <input
                      required
                      type="email"
                      placeholder="Alamat Email"
                      value={newUserForm.email}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, email: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <input
                      placeholder="Nomor HP"
                      value={newUserForm.phone}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, phone: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <input
                      required
                      type="password"
                      placeholder="Password (min. 6 karakter)"
                      value={newUserForm.password}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, password: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <select
                      value={newUserForm.role}
                      onChange={(e) => setNewUserForm((f) => ({ ...f, role: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    >
                      <option value="admin">admin</option>
                      <option value="super_admin">super_admin</option>
                      <option value="user">user</option>
                    </select>
                    <button type="submit" style={btnGold}>
                      Buat Akun
                    </button>
                  </form>

                  <div style={{ ...cardStyle, padding: 20 }}>
                    <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", margin: '0 0 14px' }}>
                      Daftar Akun &amp; Hak Akses (`konser_ukk.users`)
                    </h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #E5E0D5', textAlign: 'left', color: '#686D76' }}>
                            <th style={{ padding: '8px' }}>Nama &amp; Email</th>
                            <th style={{ padding: '8px' }}>Role</th>
                            <th style={{ padding: '8px', textAlign: 'right' }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((u) => (
                            <tr key={u.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                              <td style={{ padding: '10px 8px' }}>
                                <div style={{ fontWeight: 700 }}>{u.name}</div>
                                <div style={{ fontSize: '0.75rem', color: '#686D76' }}>{u.email}</div>
                              </td>
                              <td style={{ padding: '10px 8px' }}>
                                <select
                                  value={u.role}
                                  onChange={(e) => handleChangeRole(u, e.target.value)}
                                  style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid #E5E0D5', fontWeight: 700 }}
                                >
                                  <option value="user">user</option>
                                  <option value="admin">admin</option>
                                  <option value="super_admin">super_admin</option>
                                </select>
                              </td>
                              <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                                {String(u.id) !== String(currentUser?.id) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u)}
                                    style={{ ...btnOutline, color: '#B43C3C' }}
                                  >
                                    Hapus
                                  </button>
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

              {activeTab === 'orders' && (
                <div style={{ ...cardStyle, padding: 22 }}>
                  <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', margin: '0 0 16px' }}>
                    Seluruh Transaksi &amp; Pengiriman Email E-Ticket
                  </h2>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #E5E0D5', textAlign: 'left', color: '#686D76' }}>
                          <th style={{ padding: '10px 8px' }}>Kode</th>
                          <th style={{ padding: '10px 8px' }}>Pembeli</th>
                          <th style={{ padding: '10px 8px' }}>Konser</th>
                          <th style={{ padding: '10px 8px' }}>Total</th>
                          <th style={{ padding: '10px 8px', textAlign: 'right' }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#686D76' }}>
                              Belum ada transaksi.
                            </td>
                          </tr>
                        ) : (
                          orders.map((o) => (
                            <tr key={o.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                              <td style={{ padding: '10px 8px', fontWeight: 700 }}>
                                {o.ticketCode || o.orderCode || `#${o.id}`}
                              </td>
                              <td style={{ padding: '10px 8px' }}>
                                {o.buyerName} ({o.buyerEmail})
                              </td>
                              <td style={{ padding: '10px 8px' }}>
                                {o.eventTitle} ({o.quantity}x {o.tierName || 'Tiket'})
                              </td>
                              <td style={{ padding: '10px 8px', fontWeight: 700 }}>{formatRp(o.total)}</td>
                              <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                                <button type="button" onClick={() => handleResendEmail(o)} style={btnOutline}>
                                  Kirim Ulang E-Ticket
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <AdminConcertModal
        isOpen={concertModalOpen}
        editingEvent={editingEvent}
        saving={savingConcert}
        onClose={() => {
          setConcertModalOpen(false)
          setEditingEvent(null)
        }}
        onSubmit={handleSaveConcert}
      />
    </div>
  )
}

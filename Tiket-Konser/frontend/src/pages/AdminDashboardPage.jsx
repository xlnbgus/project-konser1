import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  adminApi,
  clearStoredSession,
  getStoredSession,
  resolveMediaUrl,
} from '../api'
import sonataLogo from '../assets/sonata-logo.png'
import AdminConcertModal from '../components/AdminConcertModal'
import { showToast } from '../components/Toast'

const formatRp = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`

const ADMIN_MENUS = [
  { id: 'overview', label: 'Ringkasan Operasional' },
  { id: 'events', label: 'Konser & Festival' },
  { id: 'promos', label: 'Manajemen Promo' },
  { id: 'orders', label: 'Daftar Pesanan' },
]

const cardStyle = {
  background: '#FFFFFF',
  border: '1px solid #E5E0D5',
  borderRadius: 14,
  boxShadow: '0 2px 8px rgba(26, 37, 66, 0.04)',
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

export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const session = getStoredSession()
  const token = session?.token || ''
  const currentUser = session?.user

  const [activeTab, setActiveTab] = useState('overview')
  const [events, setEvents] = useState([])
  const [promos, setPromos] = useState([])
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

  const [promoForm, setPromoForm] = useState({
    code: '',
    title: '',
    description: '',
    discountPercent: 15,
    expires: '2026-12-31',
  })

  const loadAll = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const [evRes, prRes, ordRes, anRes] = await Promise.all([
        adminApi.getEvents(token),
        adminApi.getPromos(token),
        adminApi.getOrders(token),
        adminApi.getAnalytics(token),
      ])
      setEvents(evRes.events || [])
      setPromos(prRes.promos || [])
      setOrders(ordRes.orders || [])
      if (anRes.analytics) setAnalytics(anRes.analytics)
    } catch (err) {
      showToast(err.message || 'Gagal memuat data dashboard admin', 'error')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleLogout = () => {
    clearStoredSession()
    showToast('Berhasil keluar dari akun Admin.')
    navigate('/login', { replace: true })
  }

  const handleSaveConcert = async (formData) => {
    setSavingConcert(true)
    try {
      if (editingEvent) {
        await adminApi.updateEvent(token, editingEvent.id, formData)
        showToast('Data konser & alamat berhasil diperbarui.')
      } else {
        await adminApi.createEvent(token, formData)
        showToast('Konser baru berhasil ditambahkan ke database konser_ukk.')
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

  const handleCreatePromo = async (e) => {
    e.preventDefault()
    if (!promoForm.code.trim() || !promoForm.title.trim()) return
    try {
      await adminApi.createPromo(token, promoForm)
      showToast(`Kode promo ${promoForm.code.toUpperCase()} ditambahkan.`)
      setPromoForm({ code: '', title: '', description: '', discountPercent: 15, expires: '2026-12-31' })
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal membuat promo', 'error')
    }
  }

  const handleDeletePromo = async (promo) => {
    try {
      await adminApi.deletePromo(token, promo.id)
      showToast(`Promo ${promo.code} dihapus.`)
      await loadAll()
    } catch (err) {
      showToast(err.message || 'Gagal menghapus promo', 'error')
    }
  }

  const handleResendEmail = async (order) => {
    try {
      const res = await adminApi.resendOrderEmail(token, order.id)
      showToast(res.message || 'E-ticket dikirim ulang ke email pembeli.')
    } catch (err) {
      showToast(err.message || 'Gagal mengirim ulang email e-ticket', 'error')
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F2EB', color: '#1A2542', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 256,
          background: '#1A2542',
          color: '#F5F2EB',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          borderRight: '1px solid rgba(200, 169, 126, 0.2)',
        }}
      >
        <div style={{ padding: '20px 18px', borderBottom: '1px solid rgba(200, 169, 126, 0.18)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src={sonataLogo}
            alt="sonata"
            style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover', border: '1px solid #C8A97E' }}
          />
          <div>
            <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 700, letterSpacing: '0.12em' }}>
              sonata
            </div>
            <div style={{ fontSize: '0.68rem', color: '#C8A97E', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Dashboard Admin
            </div>
          </div>
        </div>

        <div style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {ADMIN_MENUS.map((m) => {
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
                  background: active ? 'rgba(200, 169, 126, 0.16)' : 'transparent',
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

        <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(200, 169, 126, 0.18)' }}>
          <div style={{ fontSize: '0.75rem', color: 'rgba(245,242,235,0.7)', marginBottom: 8, padding: '0 4px' }}>
            {currentUser?.name} ({currentUser?.email})
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(180, 60, 60, 0.22)',
              border: '1px solid rgba(252, 165, 165, 0.35)',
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
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>
              {ADMIN_MENUS.find((m) => m.id === activeTab)?.label}
            </h1>
            <p style={{ fontSize: '0.78rem', color: '#686D76', margin: '2px 0 0' }}>
              Panel Operasional Admin · Terhubung langsung ke database konser_ukk
            </p>
          </div>
          <button type="button" onClick={loadAll} style={btnOutline}>
            Muat Ulang Data
          </button>
        </header>

        <main style={{ padding: 26, maxWidth: 1240, width: '100%', boxSizing: 'border-box' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#686D76' }}>Memuat data database...</div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                    {[
                      { label: 'Konser Terdaftar', value: events.length },
                      { label: 'Tiket Terjual', value: analytics.soldTickets },
                      { label: 'Pesanan Lunas', value: analytics.paidOrders },
                      { label: 'Promo Aktif', value: promos.length },
                    ].map((stat) => (
                      <div key={stat.label} style={{ ...cardStyle, padding: 20 }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#686D76', textTransform: 'uppercase' }}>
                          {stat.label}
                        </div>
                        <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.9rem', fontWeight: 700, marginTop: 6 }}>
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ ...cardStyle, padding: 22 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.15rem', margin: 0 }}>
                        Pesanan Terbaru
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(null)
                          setConcertModalOpen(true)
                        }}
                        style={btnPrimary}
                      >
                        + Tambah Konser Baru
                      </button>
                    </div>
                    {orders.length === 0 ? (
                      <p style={{ color: '#686D76', fontSize: '0.86rem' }}>Belum ada transaksi pembelian tiket.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid #E5E0D5', textAlign: 'left', color: '#686D76' }}>
                              <th style={{ padding: '10px 8px' }}>Kode</th>
                              <th style={{ padding: '10px 8px' }}>Pembeli</th>
                              <th style={{ padding: '10px 8px' }}>Konser</th>
                              <th style={{ padding: '10px 8px' }}>Total</th>
                              <th style={{ padding: '10px 8px' }}>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {orders.slice(0, 6).map((o) => (
                              <tr key={o.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                                <td style={{ padding: '10px 8px', fontWeight: 700 }}>{o.orderCode || `#${o.id}`}</td>
                                <td style={{ padding: '10px 8px' }}>
                                  {o.buyerName || '-'} ({o.buyerEmail || '-'})
                                </td>
                                <td style={{ padding: '10px 8px' }}>
                                  {o.eventTitle} ({o.quantity}x {o.tierName || 'Tiket'})
                                </td>
                                <td style={{ padding: '10px 8px', fontWeight: 700 }}>{formatRp(o.total)}</td>
                                <td style={{ padding: '10px 8px', fontWeight: 700, color: '#1E6B52' }}>
                                  {String(o.status || 'paid').toUpperCase()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'events' && (
                <div style={{ ...cardStyle, padding: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <div>
                      <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', margin: 0 }}>
                        Manajemen Konser &amp; Lokasi Lengkap
                      </h2>
                      <p style={{ fontSize: '0.82rem', color: '#686D76', margin: '4px 0 0' }}>
                        Setiap konser otomatis tampil di katalog Web &amp; Mobile beserta alamat lengkap dan posternya.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEvent(null)
                        setConcertModalOpen(true)
                      }}
                      style={btnPrimary}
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
                            {ev.title}{' '}
                            <span style={{ fontSize: '0.74rem', color: '#9A733E', fontWeight: 700 }}>
                              • {ev.category}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#1A2542', marginTop: 2 }}>
                            {ev.date} • <strong>{ev.venueName}</strong> — {formatRp(ev.price)} (Kuota: {ev.quota})
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#686D76', marginTop: 2 }}>
                            {ev.fullAddress}
                          </div>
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

              {activeTab === 'promos' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 20 }}>
                  <form onSubmit={handleCreatePromo} style={{ ...cardStyle, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", margin: 0 }}>Tambah Kode Promo</h3>
                    <input
                      required
                      placeholder="Kode Promo (mis. KONSER25)"
                      value={promoForm.code}
                      onChange={(e) => setPromoForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <input
                      required
                      placeholder="Nama Promo"
                      value={promoForm.title}
                      onChange={(e) => setPromoForm((f) => ({ ...f, title: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <input
                      type="number"
                      min="0"
                      max="90"
                      placeholder="Persentase Diskon (%)"
                      value={promoForm.discountPercent}
                      onChange={(e) => setPromoForm((f) => ({ ...f, discountPercent: Number(e.target.value) }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <input
                      placeholder="Deskripsi singkat"
                      value={promoForm.description}
                      onChange={(e) => setPromoForm((f) => ({ ...f, description: e.target.value }))}
                      style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #E5E0D5' }}
                    />
                    <button type="submit" style={btnPrimary}>
                      Simpan Promo
                    </button>
                  </form>

                  <div style={{ ...cardStyle, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", margin: 0 }}>Daftar Promo Aktif</h3>
                    {promos.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: 12,
                          borderRadius: 10,
                          border: '1px solid #E5E0D5',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800 }}>
                            {p.code} — {p.title} ({p.discountPercent}%)
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#686D76' }}>{p.description}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePromo(p)}
                          style={{ ...btnOutline, color: '#B43C3C' }}
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'orders' && (
                <div style={{ ...cardStyle, padding: 22 }}>
                  <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', margin: '0 0 16px' }}>
                    Daftar Pesanan &amp; Pengiriman E-Ticket Email
                  </h2>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #E5E0D5', textAlign: 'left', color: '#686D76' }}>
                          <th style={{ padding: '10px 8px' }}>Kode Booking</th>
                          <th style={{ padding: '10px 8px' }}>Pembeli &amp; Email</th>
                          <th style={{ padding: '10px 8px' }}>Konser</th>
                          <th style={{ padding: '10px 8px' }}>Total</th>
                          <th style={{ padding: '10px 8px' }}>Status</th>
                          <th style={{ padding: '10px 8px', textAlign: 'right' }}>E-Ticket Email</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#686D76' }}>
                              Belum ada data pesanan.
                            </td>
                          </tr>
                        ) : (
                          orders.map((o) => (
                            <tr key={o.id} style={{ borderBottom: '1px solid #F5F2EB' }}>
                              <td style={{ padding: '10px 8px', fontWeight: 700 }}>
                                {o.ticketCode || o.orderCode || `#${o.id}`}
                              </td>
                              <td style={{ padding: '10px 8px' }}>
                                <div style={{ fontWeight: 600 }}>{o.buyerName || 'Pembeli'}</div>
                                <div style={{ fontSize: '0.75rem', color: '#686D76' }}>{o.buyerEmail || '-'}</div>
                              </td>
                              <td style={{ padding: '10px 8px' }}>
                                {o.eventTitle} ({o.quantity}x {o.tierName || 'Tiket'})
                              </td>
                              <td style={{ padding: '10px 8px', fontWeight: 700 }}>{formatRp(o.total)}</td>
                              <td style={{ padding: '10px 8px', fontWeight: 700, color: '#1E6B52' }}>
                                {String(o.status || 'paid').toUpperCase()}
                              </td>
                              <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                                <button type="button" onClick={() => handleResendEmail(o)} style={btnOutline}>
                                  Kirim Ulang Email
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

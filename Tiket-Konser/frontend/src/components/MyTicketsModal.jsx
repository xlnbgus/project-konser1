import { useState, useEffect } from 'react'
import QRCode from 'qrcode'
import { checkoutApi, getStoredSession } from '../api'

export default function MyTicketsModal({ isOpen, onClose }) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [qrMap, setQrMap] = useState({})

  useEffect(() => {
    if (!isOpen) return
    let active = true

    const loadTickets = async () => {
      setLoading(true)
      const session = getStoredSession()
      try {
        if (session?.token || session?.user?.email) {
          const res = await checkoutApi.myTickets(session?.token, session?.user?.email)
          if (active && Array.isArray(res.tickets)) {
            setTickets(res.tickets)
            localStorage.setItem('my_tickets', JSON.stringify(res.tickets))
            setSelectedTicket(res.tickets[0] || null)
            setLoading(false)
            return
          }
        }
      } catch {
        // Fallback to local cache below if backend is unreachable
      }

      if (!active) return
      try {
        const stored = JSON.parse(localStorage.getItem('my_tickets') || '[]')
        const list = Array.isArray(stored) ? stored : []
        setTickets(list)
        setSelectedTicket(list[0] || null)
      } catch {
        setTickets([])
        setSelectedTicket(null)
      } finally {
        setLoading(false)
      }
    }

    loadTickets()
    return () => {
      active = false
    }
  }, [isOpen])

  useEffect(() => {
    tickets.forEach((t) => {
      const code = t.ticketCode || t.id || 'SONATA-TICKET'
      if (!qrMap[code]) {
        QRCode.toDataURL(code, {
          width: 240,
          margin: 1,
          color: {
            dark: '#111318',
            light: '#F5F3EE',
          },
        })
          .then((url) => {
            setQrMap((prev) => ({ ...prev, [code]: url }))
          })
          .catch(() => {})
      }
    })
  }, [tickets, qrMap])

  if (!isOpen) return null

  const handlePrint = () => {
    window.print()
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(17, 24, 39, 0.45)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: 16,
          width: '100%',
          maxWidth: 940,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #E5E7EB',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: '#EFF6FF',
                color: '#0066CC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
                <path d="M13 5v2m0 4v2m0 4v2" />
              </svg>
            </div>
            <div>
              <h2
                style={{
                  margin: 0,
                  color: '#111827',
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              >
                Tiket Saya ({tickets.length})
              </h2>
              <p style={{ margin: 0, color: '#4B5563', fontSize: '0.78rem' }}>
                Daftar E-Tiket resmi yang tersimpan di akun Anda &amp; dikirim ke email terdaftar
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#F3F4F6',
              border: '1px solid #E5E7EB',
              color: '#4B5563',
              borderRadius: 8,
              width: 34,
              height: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 420 }}>
          {loading ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280', fontSize: '0.9rem' }}>
              Memuat daftar E-Tiket Anda…
            </div>
          ) : tickets.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '48px 24px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background: '#F3F4F6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                  color: '#6B7280',
                }}
              >
                <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
                </svg>
              </div>
              <h3
                style={{
                  color: '#1A2542',
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  fontFamily: "'Playfair Display', Georgia, serif",
                  marginBottom: 6,
                }}
              >
                Belum ada tiket yang dibeli
              </h3>
              <p style={{ color: '#5A657D', fontSize: '0.82rem', maxWidth: 320, lineHeight: 1.5, marginBottom: 20 }}>
                Setiap pembelian tiket yang lunas akan langsung tersimpan di sini dan dikirimkan otomatis ke email Anda.
              </p>
              <button
                onClick={onClose}
                style={{
                  background: '#1A2542',
                  color: '#F5F2EB',
                  border: 'none',
                  borderRadius: 7,
                  padding: '9px 18px',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              >
                Jelajahi Konser
              </button>
            </div>
          ) : (
            <>
              {/* Left Column: Ticket List */}
              <div
                style={{
                  width: '42%',
                  borderRight: '1px solid #E5E7EB',
                  overflowY: 'auto',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  background: '#F9FAFB',
                }}
              >
                {tickets.map((t) => {
                  const key = t.id || t.ticketCode
                  const isSelected =
                    selectedTicket &&
                    (selectedTicket.id === t.id || selectedTicket.ticketCode === t.ticketCode)
                  const tierLabel = t.tierName || t.tier || 'FESTIVAL'
                  const venueLabel = t.venueName || t.location || 'Venue Konser'
                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedTicket(t)}
                      style={{
                        padding: '14px',
                        borderRadius: 10,
                        background: isSelected ? '#EFF6FF' : '#FFFFFF',
                        border: isSelected ? '1px solid #0066CC' : '1px solid #E5E7EB',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            color: '#0066CC',
                            fontFamily: "'Space Grotesk', sans-serif",
                            letterSpacing: '0.05em',
                          }}
                        >
                          {tierLabel} • {t.quantity || 1} TIKET
                        </span>
                        <span style={{ fontSize: '0.68rem', color: '#6B7280', fontFamily: 'monospace' }}>
                          #{t.ticketCode || t.id}
                        </span>
                      </div>
                      <h4
                        style={{
                          margin: '0 0 6px',
                          color: '#111827',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          fontFamily: "'Space Grotesk', sans-serif",
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {t.eventTitle || t.title || 'Event Musik'}
                      </h4>
                      <p style={{ margin: 0, color: '#4B5563', fontSize: '0.74rem' }}>
                        📅 {t.eventDate || t.date || '-'} • 📍 {venueLabel}
                      </p>
                    </div>
                  )
                })}
              </div>

              {/* Right Column: Active Ticket Pass + QR Code */}
              <div
                style={{
                  flex: 1,
                  padding: '24px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  background: '#FFFFFF',
                }}
              >
                {selectedTicket && (
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 440,
                      background: '#FFFFFF',
                      borderRadius: 14,
                      border: '1px solid #E5E7EB',
                      overflow: 'hidden',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.06)',
                    }}
                  >
                    {/* Ticket Header Banner */}
                    <div
                      style={{
                        background: '#0066CC',
                        padding: '16px 20px',
                        color: '#fff',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          opacity: 0.9,
                          fontFamily: "'Space Grotesk', sans-serif",
                        }}
                      >
                        E-TIKET RESMI SONATA
                      </span>
                      <h3
                        style={{
                          margin: '6px 0 2px',
                          fontSize: '1.1rem',
                          fontWeight: 700,
                          fontFamily: "'Space Grotesk', sans-serif",
                        }}
                      >
                        {selectedTicket.eventTitle || selectedTicket.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.76rem', opacity: 0.88 }}>
                        {selectedTicket.orderCode ? `Kode Pesanan: ${selectedTicket.orderCode}` : 'Tiket Masuk Resmi (Lunas)'}
                      </p>
                    </div>

                    {/* QR Code Section */}
                    <div
                      style={{
                        padding: '22px 20px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        borderBottom: '1px dashed #E5E7EB',
                        background: '#FFFFFF',
                      }}
                    >
                      <div
                        style={{
                          background: '#FFFFFF',
                          padding: 12,
                          borderRadius: 10,
                          border: '1px solid #E5E7EB',
                          display: 'inline-block',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                          marginBottom: 12,
                        }}
                      >
                        {qrMap[selectedTicket.ticketCode || selectedTicket.id] ? (
                          <img
                            src={qrMap[selectedTicket.ticketCode || selectedTicket.id]}
                            alt="QR E-Ticket"
                            style={{ width: 150, height: 150, display: 'block' }}
                          />
                        ) : (
                          <div style={{ width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111827', fontSize: '0.75rem' }}>
                            Membuat QR...
                          </div>
                        )}
                      </div>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          letterSpacing: '0.15em',
                          color: '#0066CC',
                          fontSize: '0.95rem',
                        }}
                      >
                        {selectedTicket.ticketCode || selectedTicket.id}
                      </span>
                      <span style={{ fontSize: '0.71rem', color: '#6B6E7A', marginTop: 4 }}>
                        Kode booking resmi untuk penukaran wristband di pintu masuk venue
                      </span>
                    </div>

                    {/* Ticket Metadata */}
                    <div style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#FAFAFA' }}>
                      <div>
                        <span style={{ fontSize: '0.68rem', color: '#6B6E7A', display: 'block' }}>Kategori / Tier</span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#111827' }}>
                          {selectedTicket.tierName || selectedTicket.tier || 'FESTIVAL'} ({selectedTicket.quantity || 1}x)
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.68rem', color: '#6B6E7A', display: 'block' }}>Pemegang Tiket</span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#111827' }}>
                          {selectedTicket.buyerName || selectedTicket.customerName || 'Penonton Konser'}
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.68rem', color: '#6B6E7A', display: 'block' }}>Tanggal Acara</span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#111827' }}>
                          {selectedTicket.eventDate || selectedTicket.date || '-'}
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.68rem', color: '#6B6E7A', display: 'block' }}>Email Penerima</span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#111827', wordBreak: 'break-all' }}>
                          {selectedTicket.buyerEmail || '-'}
                        </span>
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <span style={{ fontSize: '0.68rem', color: '#6B6E7A', display: 'block' }}>Venue &amp; Alamat Lengkap</span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#111827', lineHeight: 1.45, display: 'block' }}>
                          {selectedTicket.venueName ? `${selectedTicket.venueName} — ` : ''}
                          {selectedTicket.fullAddress || selectedTicket.location || '-'}
                        </span>
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <span style={{ fontSize: '0.68rem', color: '#6B6E7A', display: 'block' }}>Total Pembayaran (Lunas)</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0066CC', fontFamily: "'Space Grotesk', sans-serif" }}>
                          Rp {Number(selectedTicket.totalPaid ?? selectedTicket.total ?? selectedTicket.price ?? 0).toLocaleString('id-ID')} ({String(selectedTicket.paymentMethod || 'QRIS').toUpperCase()})
                        </span>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div
                      style={{
                        padding: '12px 20px',
                        background: '#FFFFFF',
                        borderTop: '1px solid #E5E7EB',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>
                        ✓ Tersalin di Email &amp; Tiket Saya
                      </span>
                      <button
                        onClick={handlePrint}
                        style={{
                          background: '#F3F4F6',
                          border: '1px solid #E5E7EB',
                          color: '#111827',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          borderRadius: 6,
                          padding: '6px 12px',
                          cursor: 'pointer',
                        }}
                      >
                        🖨️ Cetak / Simpan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

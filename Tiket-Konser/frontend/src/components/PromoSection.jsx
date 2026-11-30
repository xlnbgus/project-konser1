import { useState, useEffect } from 'react'
import { showToast } from './Toast'
import CountUpNumber from './CountUpNumber'
import { getTotalTicketsSold, readDashboardState, DASHBOARD_STORAGE_KEY } from '../utils/sonataStore'

const promos = [
  {
    id: 1, tag: 'EARLY BIRD', title: 'Early Bird Pass',
    sub: 'Diskon 30%',
    desc: 'Pesan tiket festival & konser musik lebih awal dan hemat hingga 30% untuk event pilihan.',
    expires: '31 Agustus 2026',
  },
  {
    id: 2, tag: 'NEW USER', title: 'Pengguna Baru',
    sub: 'Bebas Biaya Admin',
    desc: 'Daftar sekarang dan nikmati pembelian tiket konser pertamamu tanpa potongan biaya admin.',
    expires: 'Tidak terbatas',
  },
]

export default function PromoSection() {
  const [claimedId, setClaimedId] = useState(null)
  const [totalSold, setTotalSold] = useState(() => getTotalTicketsSold())

  useEffect(() => {
    const syncSold = () => setTotalSold(getTotalTicketsSold())
    window.addEventListener('sonata:sync', syncSold)
    window.addEventListener('storage', syncSold)
    return () => {
      window.removeEventListener('sonata:sync', syncSold)
      window.removeEventListener('storage', syncSold)
    }
  }, [])

  const stats = [
    { val: String(totalSold), label: 'Tiket Terjual' },
    { val: '500+',    label: 'Konser & Festival' },
    { val: '200+',    label: 'Musisi & Artis' },
    { val: '4.9/5',   label: 'Rating Pengguna' },
  ]

  const handleClaimPromo = (promo) => {
    setClaimedId(promo.id)
    try {
      const dash = readDashboardState()
      if (Array.isArray(dash.promos)) {
        const updatedPromos = dash.promos.map((p) =>
          p.id === promo.id || p.title === promo.title ? { ...p, claims: Number(p.claims || 0) + 1 } : p
        )
        localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify({ ...dash, promos: updatedPromos }))
        window.dispatchEvent(new Event('sonata:sync'))
      }
    } catch {
      // ignore
    }
    showToast(`Promo ${promo.title} aktif! Diskon otomatis diterapkan saat checkout.`)
    setTimeout(() => setClaimedId(null), 2500)
    document.getElementById('top-events')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section id="promo" className="reveal-section" style={{ padding: '90px 0', background: '#FFFFFF' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>

        {/* Stats row with Count-Up animation */}
        <div className="reveal" style={{ marginBottom: 64 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 1, border: '1px solid #E5E0D5', borderRadius: 10, overflow: 'hidden', background: '#E5E0D5' }}>
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={`reveal-scale delay-${(i % 4) * 90}`}
                style={{
                  padding: '28px 24px', textAlign: 'center',
                  background: '#F5F2EB',
                  borderRight: i < stats.length - 1 ? '1px solid #E5E0D5' : 'none',
                }}
              >
                <p style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, fontSize: '1.85rem', color: '#1A2542', marginBottom: 4, letterSpacing: '-0.02em' }}>
                  <CountUpNumber value={s.val} />
                </p>
                <p style={{ color: '#5A657D', fontSize: '0.82rem', fontWeight: 500 }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Header */}
        <div className="reveal" style={{ marginBottom: 40 }}>
          <p className="label-eyebrow" style={{ marginBottom: 10 }}>Penawaran Spesial</p>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <h2 className="section-title">Promo &amp; Diskon Menarik</h2>
            <p style={{ color: '#5A657D', fontSize: '0.88rem', maxWidth: 340, lineHeight: 1.6 }}>
              Klaim penawaran eksklusif dan nikmati pengalaman konser musik lebih hemat
            </p>
          </div>
        </div>

        {/* Promo cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
          {promos.map((p, idx) => {
            const isClaimed = claimedId === p.id
            return (
              <div
                key={p.id}
                className={`reveal-scale ${idx === 1 ? 'delay-200' : 'delay-100'}`}
                style={{
                  borderRadius: 12, padding: '36px 32px',
                  background: '#FFFFFF',
                  border: '1px solid #E5E0D5',
                  boxShadow: '0 2px 8px rgba(26, 37, 66, 0.04)',
                  position: 'relative', overflow: 'hidden',
                  transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.2s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-3px)'
                  e.currentTarget.style.borderColor = '#C8A97E'
                  e.currentTarget.style.boxShadow = '0 12px 24px -4px rgba(26, 37, 66, 0.09)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.borderColor = '#E5E0D5'
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(26, 37, 66, 0.04)'
                }}
              >
                {/* Accent top line */}
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: '#1A2542' }} />

                <div style={{ position: 'relative', zIndex: 1 }}>
                  <span style={{
                    display: 'inline-block', padding: '4px 10px', borderRadius: 6,
                    background: '#F7F1E6',
                    border: '1px solid #E5D3B3',
                    color: '#9A733E',
                    fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em',
                    marginBottom: 16, fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}>
                    {p.tag}
                  </span>

                  <h3 style={{ color: '#1A2542', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, fontSize: '1.3rem', marginBottom: 4 }}>
                    {p.title}
                  </h3>
                  <p style={{ color: '#9A733E', fontWeight: 800, fontSize: '1.65rem', marginBottom: 12, fontFamily: "'Playfair Display', Georgia, serif", letterSpacing: '-0.01em' }}>
                    {p.sub}
                  </p>
                  <p style={{ color: '#5A657D', fontSize: '0.88rem', lineHeight: 1.65, marginBottom: 24 }}>
                    {p.desc}
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <span style={{
                      fontSize: '0.8rem',
                      color: '#5A657D',
                      fontWeight: 600,
                      background: '#F5F2EB',
                      border: '1px solid #E5E0D5',
                      borderRadius: 8,
                      padding: '9px 14px',
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                    }}>
                      Diskon otomatis diterapkan saat checkout
                    </span>

                    {/* CTA */}
                    <button
                      type="button"
                      onClick={() => handleClaimPromo(p)}
                      style={{
                        padding: '10px 20px', borderRadius: 8,
                        background: isClaimed ? '#D1FAE5' : '#1A2542',
                        color: isClaimed ? '#065F46' : '#F5F2EB',
                        fontWeight: 700, fontSize: '0.84rem',
                        border: 'none', cursor: 'pointer',
                        transition: 'background 0.15s, color 0.15s',
                        display: 'flex', alignItems: 'center', gap: 5,
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                      }}
                      onMouseEnter={e => { if (!isClaimed) e.currentTarget.style.background = '#26365E' }}
                      onMouseLeave={e => { if (!isClaimed) e.currentTarget.style.background = '#1A2542' }}
                    >
                      {isClaimed ? '✓ Promo Diklaim' : 'Klaim Promo →'}
                    </button>
                  </div>

                  <p style={{ color: '#7A8499', fontSize: '0.75rem', marginTop: 14 }}>
                    Berlaku hingga: {p.expires}
                  </p>

                  {isClaimed && (
                    <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: '#D1FAE5', border: '1px solid #A7F3D0', color: '#065F46', fontSize: '0.78rem', fontWeight: 600 }}>
                      Promo {p.title} aktif! Diskon otomatis diterapkan saat checkout.
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

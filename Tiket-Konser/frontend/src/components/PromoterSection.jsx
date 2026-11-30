const PROMOTERS = [
  { name: 'Ismaya Live', desc: 'DWP · We The Fest · Joyland' },
  { name: 'PK Entertainment', desc: 'Coldplay · Westlife · Ed Sheeran' },
  { name: 'Demajors', desc: 'Synchronize Festival' },
  { name: 'Boss Creator', desc: 'Pestapora Festival' },
  { name: 'Dyandra Global', desc: 'K-Pop Tours · SMTOWN' },
  { name: 'Otello Asia', desc: 'Dewa 19 All Stars Stadium' },
  { name: 'Aloka Live', desc: 'Noah The Great Journey' },
]

export default function PromoterSection() {
  const marqueeList = [...PROMOTERS, ...PROMOTERS]

  return (
    <section id="promotor" className="reveal-section" style={{ padding: '80px 0 90px', background: '#F5F2EB', borderTop: '1px solid #E5E0D5', position: 'relative', overflow: 'hidden' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 44 }} className="reveal">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 20,
              background: '#FFFFFF',
              border: '1px solid #E5E0D5',
              marginBottom: 12,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#C8A97E' }} />
            <span
              style={{
                color: '#1A2542',
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                textTransform: 'uppercase',
              }}
            >
              Kemitraan Promotor Resmi
            </span>
          </div>
          <h2 className="section-title" style={{ fontSize: '1.95rem', marginBottom: 8 }}>
            Dipercaya Promotor &amp; Event Organizer Musik Terbesar
          </h2>
          <p style={{ color: '#5A657D', fontSize: '0.88rem', maxWidth: 560, margin: '0 auto', lineHeight: 1.6 }}>
            Semua tiket yang dijual di sonata berasal langsung dari promotor musik resmi dengan jaminan keaslian 100% barcode gate-entry.
          </p>
        </div>
      </div>

      {/* Infinite Horizontal Marquee Track (Slows down on hover) */}
      <div
        className="promoter-marquee-container reveal delay-100"
        style={{
          position: 'relative',
          width: '100%',
          overflow: 'hidden',
          padding: '12px 0 24px',
        }}
      >
        {/* Soft gradient edge masks */}
        <div
          style={{
            position: 'absolute', left: 0, top: 0, bottom: 0, width: 120,
            background: 'linear-gradient(to right, #F5F2EB 25%, transparent)',
            zIndex: 6, pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute', right: 0, top: 0, bottom: 0, width: 120,
            background: 'linear-gradient(to left, #F5F2EB 25%, transparent)',
            zIndex: 6, pointerEvents: 'none',
          }}
        />

        <div className="promoter-marquee-track">
          {marqueeList.map((p, idx) => (
            <div
              key={`${p.name}-${idx}`}
              style={{
                width: 260,
                flexShrink: 0,
                background: '#FFFFFF',
                border: '1px solid #E5E0D5',
                borderRadius: 14,
                padding: '22px 24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                cursor: 'pointer',
                opacity: 0.7,
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1'
                e.currentTarget.style.borderColor = '#C8A97E'
                e.currentTarget.style.transform = 'translateY(-3px)'
                e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(26, 37, 66, 0.08)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.7'
                e.currentTarget.style.borderColor = '#E5E0D5'
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              <h4
                style={{
                  margin: 0,
                  color: '#1A2542',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  fontFamily: "'Playfair Display', Georgia, serif",
                  letterSpacing: '0.03em',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {p.name}
              </h4>
              <p
                style={{
                  margin: 0,
                  color: '#5A657D',
                  fontSize: '0.74rem',
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  letterSpacing: '0.02em',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

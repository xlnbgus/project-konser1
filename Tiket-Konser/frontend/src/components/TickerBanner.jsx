const items = [
  'Synchronize Festival — 3–5 Okt 2026',
  'Westlife World Tour — 15 Sep 2026',
  'We The Fest (WTF) — 21–23 Agt 2026',
  'Pestapora 2026 — 18–20 Sep 2026',
  'Djakarta Warehouse Project — 11–13 Des 2026',
  'UNGU Final Chapter — 30 Okt 2026',
  'Dewa 19 All Stars Stadium — 22 Des 2026',
  'Raisa Live in Concert — 12 Des 2026',
]

export default function TickerBanner() {
  const doubled = [...items, ...items]
  return (
    <div style={{
      overflow: 'hidden',
      background: '#F5F2EB',
      borderTop: '1px solid #E5E0D5',
      borderBottom: '1px solid #E5E0D5',
      padding: '13px 0',
      position: 'relative',
    }}>
      {/* Fade edges */}
      <div style={{ position:'absolute',left:0,top:0,bottom:0,width:80,background:'linear-gradient(to right,#F5F2EB,transparent)',zIndex:2,pointerEvents:'none' }} />
      <div style={{ position:'absolute',right:0,top:0,bottom:0,width:80,background:'linear-gradient(to left,#F5F2EB,transparent)',zIndex:2,pointerEvents:'none' }} />

      <div className="animate-ticker" style={{ display:'flex', whiteSpace:'nowrap', willChange:'transform' }}>
        {doubled.map((item, i) => (
          <span key={i} style={{
            display:'inline-flex', alignItems:'center', gap:12,
            marginRight: 48, fontSize:'0.82rem', fontWeight:600,
            color:'#5A657D',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          }}>
            <span style={{ width:5, height:5, borderRadius:'50%', background:'#C8A97E', display:'inline-block' }} />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

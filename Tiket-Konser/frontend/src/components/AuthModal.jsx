import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { showToast } from './Toast'
import sonataLogo from '../assets/sonata-logo.png'

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const handleLogin = (e) => {
    e.preventDefault()
    if (!email || !password) {
      showToast('Mohon isi email dan kata sandi.', 'error')
      return
    }
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      const user = {
        name: email.split('@')[0].toUpperCase(),
        email,
        phone: '08123456789',
      }
      localStorage.setItem('user_session', JSON.stringify(user))
      showToast(`Selamat datang kembali, ${user.name}!`)
      if (onAuthSuccess) onAuthSuccess(user)
      onClose()
    }, 600)
  }

  const handleRegister = (e) => {
    e.preventDefault()
    if (!name || !email || !password || !phone) {
      showToast('Mohon lengkapi semua data pendaftaran.', 'error')
      return
    }
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      const user = { name, email, phone }
      localStorage.setItem('user_session', JSON.stringify(user))
      showToast(`Akun berhasil dibuat! Selamat datang, ${name}.`)
      if (onAuthSuccess) onAuthSuccess(user)
      onClose()
    }, 600)
  }

  const handleDemoRoleLogin = (role) => {
    const isSuper = role === 'super_admin'
    const user = {
      name: isSuper ? 'Super Admin sonata' : 'Admin Operasional',
      email: isSuper ? 'superadmin@sonata.id' : 'admin@sonata.id',
      phone: '08123456789',
      role,
    }
    localStorage.setItem('user_session', JSON.stringify(user))
    localStorage.setItem('sonata_admin_role', role)
    localStorage.setItem('token', 'admin-demo-token')
    showToast(`Masuk sebagai ${isSuper ? 'Super Admin' : 'Admin'}`)
    if (onAuthSuccess) onAuthSuccess(user)
    onClose()
    navigate('/admin')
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
          border: '1px solid #E5E0D5',
          borderRadius: 16,
          width: '100%',
          maxWidth: 440,
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(26,37,66,0.16), 0 10px 10px -5px rgba(26,37,66,0.06)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Brand Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 20px', background: '#1A2542', color: '#F5F2EB',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={sonataLogo} alt="sonata" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }} />
            <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.1rem', letterSpacing: '0.16em', fontWeight: 600 }}>sonata</span>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: '#C8A97E', fontSize: 18, cursor: 'pointer' }}>×</button>
        </div>

        {/* Header Tabs */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #E5E0D5',
            background: '#F5F2EB',
          }}
        >
          <button
            onClick={() => setTab('login')}
            style={{
              flex: 1,
              padding: '14px',
              background: tab === 'login' ? '#FFFFFF' : 'transparent',
              border: 'none',
              borderBottom: tab === 'login' ? '2px solid #1A2542' : '2px solid transparent',
              color: tab === 'login' ? '#1A2542' : '#5A657D',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              transition: 'all 0.2s',
            }}
          >
            Masuk ke Akun
          </button>
          <button
            onClick={() => setTab('register')}
            style={{
              flex: 1,
              padding: '16px',
              background: tab === 'register' ? '#FFFFFF' : 'transparent',
              border: 'none',
              borderBottom: tab === 'register' ? '2px solid #0066CC' : '2px solid transparent',
              color: tab === 'register' ? '#111827' : '#6B7280',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              fontFamily: "'Space Grotesk', sans-serif",
              transition: 'all 0.2s',
            }}
          >
            Daftar Akun Baru
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {tab === 'login' ? (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#4B5563', marginBottom: 6, fontWeight: 600 }}>
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh@email.com"
                  required
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '0.86rem',
                    outline: 'none',
                    fontFamily: "'Manrope', sans-serif",
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#0066CC')}
                  onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label style={{ fontSize: '0.78rem', color: '#4B5563', fontWeight: 600 }}>Kata Sandi</label>
                  <a href="#" onClick={(e) => { e.preventDefault(); showToast('Tautan reset sandi dikirim ke email.') }} style={{ fontSize: '0.74rem', color: '#0066CC', textDecoration: 'none' }}>
                    Lupa sandi?
                  </a>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '0.86rem',
                    outline: 'none',
                    fontFamily: "'Manrope', sans-serif",
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#0066CC')}
                  onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: 8,
                  padding: '12px',
                  borderRadius: 8,
                  background: '#1A2542',
                  color: '#F5F2EB',
                  border: 'none',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  opacity: loading ? 0.7 : 1,
                  transition: 'background 0.2s',
                }}
              >
                {loading ? 'Memverifikasi...' : 'Masuk ke sonata'}
              </button>

              {/* Demo Admin & Super Admin Quick Access */}
              <div style={{
                marginTop: 8,
                padding: '12px',
                borderRadius: 10,
                background: '#F5F2EB',
                border: '1px solid #E5E0D5',
              }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5A657D', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Akses Cepat Dashboard Demo
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => handleDemoRoleLogin('admin')}
                    style={{
                      padding: '8px 10px', borderRadius: 8,
                      background: '#FFFFFF', border: '1px solid #E5E0D5',
                      color: '#1A2542', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    Demo Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoRoleLogin('super_admin')}
                    style={{
                      padding: '8px 10px', borderRadius: 8,
                      background: '#1A2542', border: '1px solid #1A2542',
                      color: '#C8A97E', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    Demo Super Admin
                  </button>
                </div>
              </div>

              <div style={{ textAlign: 'center', marginTop: 8 }}>
                <span style={{ fontSize: '0.76rem', color: '#5A657D' }}>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => setTab('register')}
                    style={{ background: 'none', border: 'none', color: '#1A2542', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Daftar sekarang
                  </button>
                </span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#4B5563', marginBottom: 5, fontWeight: 600 }}>
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama sesuai KTP"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#0066CC')}
                  onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#4B5563', marginBottom: 5, fontWeight: 600 }}>
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#0066CC')}
                  onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#4B5563', marginBottom: 5, fontWeight: 600 }}>
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#0066CC')}
                  onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#4B5563', marginBottom: 5, fontWeight: 600 }}>
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px solid #D1D5DB',
                    color: '#111827',
                    fontSize: '0.85rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#0066CC')}
                  onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: 6,
                  padding: '12px',
                  borderRadius: 8,
                  background: '#0066CC',
                  color: '#fff',
                  border: 'none',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              >
                {loading ? 'Mendaftarkan...' : 'Daftar Akun'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi, getRedirectPathForRole, saveStoredSession } from '../api'
import { showToast } from './Toast'
import sonataLogo from '../assets/sonata-logo.png'

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Mohon isi alamat email dan kata sandi.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const data = await authApi.login({ email: email.trim(), password })
      saveStoredSession(data.token, data.user)
      showToast(`Selamat datang, ${data.user.name}!`)
      if (onAuthSuccess) onAuthSuccess(data.user)
      onClose()

      const targetPath = getRedirectPathForRole(data.user.role)
      if (targetPath !== '/') {
        navigate(targetPath, { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Email atau kata sandi tidak sesuai.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !password || !phone.trim()) {
      setError('Mohon lengkapi seluruh data pendaftaran.')
      return
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.')
      return
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await authApi.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      })
      showToast('Pendaftaran berhasil! Silakan masuk dengan email & kata sandi Anda.')
      setPassword('')
      setConfirmPassword('')
      setTab('login')
    } catch (err) {
      setError(err.message || 'Pendaftaran gagal.')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '11px 14px',
    borderRadius: 8,
    background: '#FFFFFF',
    border: '1px solid #E5E0D5',
    color: '#1A2542',
    fontSize: '0.86rem',
    outline: 'none',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    boxSizing: 'border-box',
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
        background: 'rgba(17, 24, 39, 0.48)',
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
          maxWidth: 430,
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(26,37,66,0.18)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            background: '#1A2542',
            color: '#F5F2EB',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={sonataLogo}
              alt="sonata"
              style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }}
            />
            <span
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: '1.1rem',
                letterSpacing: '0.14em',
                fontWeight: 600,
              }}
            >
              sonata
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#C8A97E',
              fontSize: 20,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid #E5E0D5', background: '#F5F2EB' }}>
          <button
            type="button"
            onClick={() => {
              setTab('login')
              setError('')
            }}
            style={{
              flex: 1,
              padding: '14px',
              background: tab === 'login' ? '#FFFFFF' : 'transparent',
              border: 'none',
              borderBottom: tab === 'login' ? '2px solid #1A2542' : '2px solid transparent',
              color: tab === 'login' ? '#1A2542' : '#5A657D',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            Masuk ke Akun
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register')
              setError('')
            }}
            style={{
              flex: 1,
              padding: '14px',
              background: tab === 'register' ? '#FFFFFF' : 'transparent',
              border: 'none',
              borderBottom: tab === 'register' ? '2px solid #1A2542' : '2px solid transparent',
              color: tab === 'register' ? '#1A2542' : '#5A657D',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            Daftar Akun Baru
          </button>
        </div>

        <div style={{ padding: '22px 24px' }}>
          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#FEEAEA',
                border: '1px solid rgba(180,60,60,0.3)',
                color: '#B43C3C',
                fontSize: '0.8rem',
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 5, fontWeight: 700 }}>
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 5, fontWeight: 700 }}>
                  Kata Sandi
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  required
                  style={inputStyle}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: 6,
                  padding: '12px',
                  borderRadius: 999,
                  background: '#1A2542',
                  color: '#F5F2EB',
                  border: 'none',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? 'Memverifikasi...' : 'Masuk'}
              </button>

              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <span style={{ fontSize: '0.78rem', color: '#5A657D' }}>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('register')
                      setError('')
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#1A2542',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                      textDecoration: 'underline',
                    }}
                  >
                    Daftar sekarang
                  </button>
                </span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 4, fontWeight: 700 }}>
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama sesuai identitas"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 4, fontWeight: 700 }}>
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 4, fontWeight: 700 }}>
                  Nomor WhatsApp / HP
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 4, fontWeight: 700 }}>
                  Kata Sandi
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#1A2542', marginBottom: 4, fontWeight: 700 }}>
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  required
                  style={inputStyle}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: 6,
                  padding: '12px',
                  borderRadius: 999,
                  background: '#C8A97E',
                  color: '#1A2542',
                  border: 'none',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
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

import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  authApi,
  getRedirectPathForRole,
  getStoredSession,
  saveStoredSession,
} from '../api'
import sonataLogo from '../assets/sonata-logo.png'
import { showToast } from '../components/Toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const session = getStoredSession()
    if (session?.user) {
      navigate(getRedirectPathForRole(session.user.role), { replace: true })
    }
  }, [navigate])

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!form.email.trim() || !form.password) {
      setError('Alamat email dan kata sandi wajib diisi.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const data = await authApi.login({
        email: form.email.trim(),
        password: form.password,
      })
      saveStoredSession(data.token, data.user)
      showToast(`Selamat datang, ${data.user.name}!`)
      navigate(getRedirectPathForRole(data.user.role), { replace: true })
    } catch (err) {
      setError(err.message || 'Masuk gagal. Periksa kembali email dan kata sandi Anda.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      setError('Seluruh kolom pendaftaran wajib diisi.')
      return
    }
    if (form.password.length < 6) {
      setError('Kata sandi minimal 6 karakter.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.')
      return
    }

    setLoading(true)
    setError('')
    try {
      await authApi.register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      showToast('Pendaftaran berhasil! Silakan masuk menggunakan email dan kata sandi Anda.')
      setMode('login')
      setForm((prev) => ({ ...prev, password: '', confirmPassword: '' }))
    } catch (err) {
      setError(err.message || 'Pendaftaran gagal. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 10,
    border: '1px solid #E5E0D5',
    background: '#FFFFFF',
    color: '#1A2542',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#F5F2EB',
        display: 'flex',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      {/* Left Brand Panel */}
      <div
        className="login-left-panel"
        style={{
          flex: '0 0 45%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 52px',
          background: '#1A2542',
          color: '#F5F2EB',
          borderRight: '1px solid rgba(200,169,126,0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src={sonataLogo}
            alt="sonata"
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              objectFit: 'cover',
              border: '1px solid #C8A97E',
            }}
          />
          <span
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontWeight: 700,
              fontSize: '1.35rem',
              letterSpacing: '0.12em',
              color: '#F5F2EB',
            }}
          >
            sonata
          </span>
        </div>

        <div>
          <span
            style={{
              display: 'inline-block',
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(200, 169, 126, 0.16)',
              border: '1px solid rgba(200, 169, 126, 0.45)',
              color: '#C8A97E',
              fontSize: '0.7rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              marginBottom: 20,
            }}
          >
            Official Concert Ticketing
          </span>

          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontWeight: 700,
              fontSize: 'clamp(1.9rem, 3vw, 2.5rem)',
              lineHeight: 1.2,
              color: '#FFFFFF',
              marginBottom: 14,
            }}
          >
            Nikmati pengalaman musik langsung terbaik
          </h2>
          <p style={{ color: 'rgba(245, 242, 235, 0.78)', fontSize: '0.92rem', lineHeight: 1.7, maxWidth: 360 }}>
            Pesan tiket konser resmi, terima e-ticket langsung ke email Anda, dan akses pas masuk kapan saja melalui menu Tiket Saya.
          </p>
        </div>

        <p style={{ color: 'rgba(245, 242, 235, 0.55)', fontSize: '0.75rem', margin: 0 }}>
          © 2026 sonata · Official Live Music Platform
        </p>
      </div>

      {/* Right Auth Form */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 24px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 420,
            background: '#FFFFFF',
            borderRadius: 18,
            border: '1px solid #E5E0D5',
            padding: '32px 28px',
            boxShadow: '0 14px 30px rgba(26, 37, 66, 0.07)',
          }}
        >
          <div style={{ marginBottom: 24 }}>
            <h1
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontWeight: 700,
                fontSize: '1.75rem',
                color: '#1A2542',
                margin: '0 0 6px',
              }}
            >
              {mode === 'login' ? 'Masuk ke Akun' : 'Daftar Akun Baru'}
            </h1>
            <p style={{ color: '#686D76', fontSize: '0.86rem', margin: 0, lineHeight: 1.5 }}>
              {mode === 'login'
                ? 'Masukkan email dan kata sandi akun sonata Anda.'
                : 'Lengkapi data diri untuk mulai memesan tiket konser resmi.'}
            </p>
          </div>

          {error && (
            <div
              style={{
                padding: '11px 14px',
                borderRadius: 10,
                marginBottom: 18,
                background: '#FEEAEA',
                border: '1px solid rgba(180, 60, 60, 0.3)',
                color: '#B43C3C',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
                  Alamat Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
                  Kata Sandi
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Masukkan kata sandi"
                    autoComplete="current-password"
                    required
                    style={{ ...inputStyle, paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#686D76',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                    }}
                  >
                    {showPassword ? 'Tutup' : 'Lihat'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '13px',
                  marginTop: 6,
                  borderRadius: 999,
                  border: 'none',
                  background: '#1A2542',
                  color: '#F5F2EB',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? 'Memproses...' : 'Masuk'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 5 }}>
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Nama sesuai KTP/identitas"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 5 }}>
                  Alamat Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="nama@email.com"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 5 }}>
                  Nomor WhatsApp / HP
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="08xxxxxxxxxx"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 5 }}>
                  Kata Sandi
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimal 6 karakter"
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#1A2542', fontSize: '0.78rem', fontWeight: 700, marginBottom: 5 }}>
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Ulangi kata sandi"
                  required
                  style={inputStyle}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '13px',
                  marginTop: 6,
                  borderRadius: 999,
                  border: 'none',
                  background: '#C8A97E',
                  color: '#1A2542',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? 'Mendaftarkan...' : 'Daftar Akun'}
              </button>
            </form>
          )}

          <div style={{ textAlign: 'center', marginTop: 18, fontSize: '0.84rem', color: '#686D76' }}>
            {mode === 'login' ? (
              <>
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setError('')
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#1A2542',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Daftar sekarang
                </button>
              </>
            ) : (
              <>
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#1A2542',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Masuk di sini
                </button>
              </>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: 14 }}>
            <Link
              to="/"
              style={{
                color: '#686D76',
                fontSize: '0.8rem',
                textDecoration: 'none',
              }}
            >
              ← Kembali ke Katalog Konser
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .login-left-panel { display: none !important; }
        }
      `}</style>
    </div>
  )
}

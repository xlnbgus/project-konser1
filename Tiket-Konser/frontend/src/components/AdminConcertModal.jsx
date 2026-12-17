import { useEffect, useState } from 'react'
import { resolveMediaUrl } from '../api'

const GENRE_OPTIONS = ['Pop', 'Rock', 'Indie', 'EDM', 'Jazz']

const EMPTY_FORM = {
  title: '',
  category: 'Pop',
  date: '2026-11-20',
  organizer: 'sonata Official',
  price: 500000,
  quota: 120,
  description: '',
  venueName: '',
  addressDetail: '',
  city: '',
  province: '',
  postalCode: '',
  imageUrl: '',
}

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #E5E0D5',
  background: '#FFFFFF',
  color: '#1A2542',
  fontSize: '0.85rem',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: "'Plus Jakarta Sans', sans-serif",
}

const labelStyle = {
  display: 'block',
  fontSize: '0.75rem',
  fontWeight: 700,
  color: '#1A2542',
  marginBottom: 5,
}

export default function AdminConcertModal({ isOpen, editingEvent, onClose, onSubmit, saving }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setError('')
    setImageFile(null)
    if (editingEvent) {
      setForm({
        title: editingEvent.title || '',
        category: editingEvent.category || 'Pop',
        date: editingEvent.date || '2026-11-20',
        organizer: editingEvent.organizer || 'sonata Official',
        price: Number(editingEvent.price || 500000),
        quota: Number(editingEvent.quota ?? 100),
        description: editingEvent.description || '',
        venueName: editingEvent.venueName || '',
        addressDetail: editingEvent.addressDetail || '',
        city: editingEvent.city || '',
        province: editingEvent.province || '',
        postalCode: editingEvent.postalCode || '',
        imageUrl: editingEvent.imageUrl || '',
      })
      setPreviewUrl(resolveMediaUrl(editingEvent.imageUrl || ''))
    } else {
      setForm(EMPTY_FORM)
      setPreviewUrl('')
    }
  }, [editingEvent, isOpen])

  if (!isOpen) return null

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, atau WEBP).')
      return
    }
    setError('')
    setImageFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.date || Number(form.price) <= 0) {
      setError('Judul konser, tanggal acara, dan harga tiket wajib diisi.')
      return
    }
    if (
      !form.venueName.trim() ||
      !form.addressDetail.trim() ||
      !form.city.trim() ||
      !form.province.trim() ||
      !form.postalCode.trim()
    ) {
      setError(
        'Seluruh detail alamat wajib diisi: Nama Venue/Gedung, Alamat Lengkap, Kota/Kabupaten, Provinsi, dan Kode Pos.'
      )
      return
    }
    if (!editingEvent && !imageFile && !form.imageUrl.trim()) {
      setError('Silakan unggah gambar poster konser terlebih dahulu.')
      return
    }

    const fd = new FormData()
    fd.append('title', form.title.trim())
    fd.append('category', form.category)
    fd.append('date', form.date)
    fd.append('organizer', form.organizer.trim() || 'sonata Official')
    fd.append('price', String(Number(form.price)))
    fd.append('quota', String(Number(form.quota)))
    fd.append('description', form.description.trim())
    fd.append('venueName', form.venueName.trim())
    fd.append('addressDetail', form.addressDetail.trim())
    fd.append('city', form.city.trim())
    fd.append('province', form.province.trim())
    fd.append('postalCode', form.postalCode.trim())
    if (imageFile) {
      fd.append('image', imageFile)
    } else if (form.imageUrl) {
      fd.append('imageUrl', form.imageUrl)
    }

    onSubmit(fd)
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(26, 37, 66, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 200,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          border: '1px solid #E5E0D5',
          borderRadius: 16,
          width: '100%',
          maxWidth: 620,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px 26px',
          boxShadow: '0 24px 40px rgba(17, 25, 46, 0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: '1.35rem',
              fontWeight: 700,
              color: '#1A2542',
              margin: 0,
            }}
          >
            {editingEvent ? 'Edit Konser & Lokasi' : 'Tambah Konser Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 22, color: '#686D76', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: '#FEEAEA',
              border: '1px solid rgba(180,60,60,0.3)',
              color: '#B43C3C',
              fontSize: '0.82rem',
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Info Utama */}
          <div>
            <label style={labelStyle}>Judul Konser / Festival *</label>
            <input
              required
              placeholder="Contoh: Raisa Live Symphony 2026"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Genre Musik *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                style={inputStyle}
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tanggal Acara *</label>
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Promotor *</label>
              <input
                required
                placeholder="Nama Promotor"
                value={form.organizer}
                onChange={(e) => setForm((f) => ({ ...f, organizer: e.target.value }))}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Harga Dasar Tiket (Rp) *</label>
              <input
                required
                type="number"
                min="10000"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Kuota Tiket *</label>
              <input
                required
                type="number"
                min="1"
                value={form.quota}
                onChange={(e) => setForm((f) => ({ ...f, quota: e.target.value }))}
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Deskripsi Konser</label>
            <textarea
              rows={2}
              placeholder="Deskripsi singkat pertunjukan konser..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              style={inputStyle}
            />
          </div>

          {/* Alamat Lengkap Terstruktur */}
          <div
            style={{
              background: '#F5F2EB',
              borderRadius: 12,
              border: '1px solid #E5E0D5',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 11,
            }}
          >
            <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.08em', color: '#1A2542', textTransform: 'uppercase' }}>
              Alamat Lengkap Venue (Wajib Terstruktur)
            </div>

            <div>
              <label style={labelStyle}>Nama Venue / Gedung *</label>
              <input
                required
                placeholder="Contoh: Tennis Indoor Senayan"
                value={form.venueName}
                onChange={(e) => setForm((f) => ({ ...f, venueName: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Alamat Lengkap (Jalan, Nomor, Patokan/Detail) *</label>
              <input
                required
                placeholder="Contoh: Jl. Pintu Satu Senayan No. 1, Kompleks GBK Pintu 7"
                value={form.addressDetail}
                onChange={(e) => setForm((f) => ({ ...f, addressDetail: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 0.8fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Kota / Kabupaten *</label>
                <input
                  required
                  placeholder="Jakarta Pusat"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Provinsi *</label>
                <input
                  required
                  placeholder="DKI Jakarta"
                  value={form.province}
                  onChange={(e) => setForm((f) => ({ ...f, province: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Kode Pos *</label>
                <input
                  required
                  placeholder="10270"
                  maxLength={10}
                  value={form.postalCode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, postalCode: e.target.value.replace(/[^\d]/g, '').slice(0, 6) }))
                  }
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Upload Gambar Poster + Preview */}
          <div
            style={{
              background: '#FAF8F4',
              borderRadius: 12,
              border: '1px dashed #C8A97E',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <label style={{ ...labelStyle, marginBottom: 0 }}>
              Upload Gambar Poster Konser {editingEvent ? '(Pilih file baru untuk mengganti)' : '*'}
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              style={{ fontSize: '0.82rem', color: '#1A2542' }}
            />
            {previewUrl && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                <img
                  src={previewUrl}
                  alt="Preview Poster Konser"
                  style={{
                    width: 112,
                    height: 74,
                    objectFit: 'cover',
                    borderRadius: 8,
                    border: '1px solid #E5E0D5',
                    background: '#1A2542',
                  }}
                />
                <div style={{ fontSize: '0.78rem', color: '#686D76' }}>
                  <div style={{ fontWeight: 700, color: '#1A2542' }}>Preview Gambar Aktif</div>
                  <div>{imageFile ? imageFile.name : 'Gambar tersimpan di server'}</div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 18px',
                borderRadius: 8,
                background: '#FFFFFF',
                border: '1px solid #E5E0D5',
                color: '#1A2542',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '10px 22px',
                borderRadius: 8,
                background: '#1A2542',
                border: 'none',
                color: '#F5F2EB',
                fontWeight: 700,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? 'Menyimpan...' : editingEvent ? 'Simpan Perubahan' : 'Simpan & Tayangkan Konser'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

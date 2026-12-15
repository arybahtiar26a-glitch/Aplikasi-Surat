'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import DocumentScannerModal from '@/components/DocumentScannerModal'
import {
  Archive,
  Plus,
  Search,
  FileText,
  ExternalLink,
  Trash2,
  X,
  Loader2,
  FolderOpen,
  Inbox,
  Send,
  Camera,
} from 'lucide-react'

interface Classification {
  id: number
  code: string
  name: string
}

interface UnifiedArchiveItem {
  uid: string
  source: 'arsip_khusus' | 'surat_masuk' | 'surat_keluar'
  rawId: number
  number: string
  title: string
  category: string
  date: string
  party: string
  locationShelf?: string | null
  notes?: string | null
  fileUrl?: string | null
  classification?: Classification | null
}

const ARCHIVE_CATEGORIES = [
  'SK / Keputusan',
  'Peraturan / Pedoman',
  'Notulen Rapat',
  'Laporan Kegiatan',
  'MoU / Kerja Sama',
  'Dokumen Keuangan',
  'Arsip Lainnya',
]

export default function ArsipPage() {
  const supabase = createClient()
  const [items, setItems] = useState<UnifiedArchiveItem[]>([])
  const [classifications, setClassifications] = useState<Classification[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterSource, setFilterSource] = useState('semua')
  const [filterYear, setFilterYear] = useState('semua')

  const [showModal, setShowModal] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [archiveNumber, setArchiveNumber] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('SK / Keputusan')
  const [archiveDate, setArchiveDate] = useState('')
  const [classificationId, setClassificationId] = useState('')
  const [locationShelf, setLocationShelf] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)

    const [
      { data: manualArchives },
      { data: incoming },
      { data: outgoing },
      { data: classData },
    ] = await Promise.all([
      supabase
        .from('archives')
        .select('*, classifications(id, code, name)')
        .order('id', { ascending: false }),
      supabase
        .from('incoming_letters')
        .select('*, classifications(id, code, name)')
        .order('id', { ascending: false }),
      supabase
        .from('outgoing_letters')
        .select('*, classifications(id, code, name)')
        .order('id', { ascending: false }),
      supabase.from('classifications').select('id, code, name').order('code', { ascending: true }),
    ])

    const combined: UnifiedArchiveItem[] = []

    ;(manualArchives || []).forEach((a: any) => {
      combined.push({
        uid: `manual-${a.id}`,
        source: 'arsip_khusus',
        rawId: a.id,
        number: a.archive_number,
        title: a.title,
        category: a.category,
        date: a.archive_date,
        party: a.location_shelf ? `Lokasi: ${a.location_shelf}` : 'Arsip Internal',
        locationShelf: a.location_shelf,
        notes: a.notes,
        fileUrl: a.file_url,
        classification: a.classifications,
      })
    })

    ;(incoming || []).forEach((s: any) => {
      combined.push({
        uid: `in-${s.id}`,
        source: 'surat_masuk',
        rawId: s.id,
        number: s.agenda_number,
        title: s.subject,
        category: 'Surat Masuk',
        date: s.received_date,
        party: `Dari: ${s.sender}`,
        fileUrl: s.file_url,
        classification: s.classifications,
      })
    })

    ;(outgoing || []).forEach((s: any) => {
      combined.push({
        uid: `out-${s.id}`,
        source: 'surat_keluar',
        rawId: s.id,
        number: s.letter_number,
        title: s.subject,
        category: 'Surat Keluar',
        date: s.letter_date,
        party: `Kepada: ${s.recipient}`,
        fileUrl: s.file_url,
        classification: s.classifications,
      })
    })

    combined.sort((a, b) => (b.date || '').localeCompare(a.date || ''))

    setItems(combined)
    setClassifications(classData || [])
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    setArchiveDate(new Date().toISOString().split('T')[0])
    fetchData()
  }, [fetchData])

  const openAddModal = () => {
    const year = new Date().getFullYear()
    const manualCount = items.filter((i) => i.source === 'arsip_khusus').length
    const nextNum = String(manualCount + 1).padStart(3, '0')
    setArchiveNumber(`ARS/${nextNum}/${year}`)
    setTitle('')
    setCategory('SK / Keputusan')
    setArchiveDate(new Date().toISOString().split('T')[0])
    setClassificationId(classifications[0]?.id ? String(classifications[0].id) : '')
    setLocationShelf('')
    setNotes('')
    setFile(null)
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      let uploadedFileUrl: string | null = null

      if (file) {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const filePath = `arsip-khusus/${Date.now()}_${cleanName}`
        const { error: uploadError } = await supabase.storage
          .from('surat-files')
          .upload(filePath, file)

        if (uploadError) {
          alert('Gagal mengunggah lampiran arsip: ' + uploadError.message)
          setSubmitting(false)
          return
        }

        const { data: urlData } = supabase.storage.from('surat-files').getPublicUrl(filePath)
        uploadedFileUrl = urlData.publicUrl
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { error } = await supabase.from('archives').insert({
        archive_number: archiveNumber,
        title,
        category,
        archive_date: archiveDate,
        classification_id: classificationId ? Number(classificationId) : null,
        location_shelf: locationShelf || null,
        notes: notes || null,
        file_url: uploadedFileUrl,
        created_by: user?.id ?? null,
      })

      if (error) {
        alert('Gagal menyimpan arsip: ' + error.message)
        setSubmitting(false)
        return
      }

      setShowModal(false)
      fetchData()
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteManualArchive = async (rawId: number) => {
    if (!confirm('Hapus dokumen arsip ini secara permanen?')) return
    await supabase.from('archives').delete().eq('id', rawId)
    fetchData()
  }

  const availableYears = Array.from(
    new Set(items.map((i) => (i.date || '').slice(0, 4)).filter(Boolean))
  ).sort((a, b) => b.localeCompare(a))

  const filteredItems = items.filter((item) => {
    const q = search.toLowerCase()
    const matchSearch =
      item.number.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.party.toLowerCase().includes(q) ||
      (item.notes || '').toLowerCase().includes(q)
    const matchSource = filterSource === 'semua' || item.source === filterSource
    const matchYear = filterYear === 'semua' || (item.date || '').startsWith(filterYear)
    return matchSearch && matchSource && matchYear
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#003D79]">Pusat Arsip Digital</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Gudang terpadu untuk seluruh surat masuk, surat keluar, dan dokumen arsip unit kerja.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-[#003D79] hover:bg-[#002855] text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#FFB700]" />
          Tambah Arsip Dokumen
        </button>
      </div>

      {/* Ringkasan Sumber Arsip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setFilterSource('semua')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            filterSource === 'semua'
              ? 'bg-[#003D79] text-white border-[#003D79] shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-[#003D79]/40'
          }`}
        >
          <p className={`text-xs font-medium ${filterSource === 'semua' ? 'text-blue-200' : 'text-slate-500'}`}>
            Semua Arsip
          </p>
          <p className="text-2xl font-bold mt-1">{items.length}</p>
        </button>

        <button
          onClick={() => setFilterSource('surat_masuk')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            filterSource === 'surat_masuk'
              ? 'bg-[#003D79] text-white border-[#003D79] shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-[#003D79]/40'
          }`}
        >
          <p className={`text-xs font-medium ${filterSource === 'surat_masuk' ? 'text-blue-200' : 'text-slate-500'}`}>
            Surat Masuk
          </p>
          <p className="text-2xl font-bold mt-1">
            {items.filter((i) => i.source === 'surat_masuk').length}
          </p>
        </button>

        <button
          onClick={() => setFilterSource('surat_keluar')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            filterSource === 'surat_keluar'
              ? 'bg-[#003D79] text-white border-[#003D79] shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-[#003D79]/40'
          }`}
        >
          <p className={`text-xs font-medium ${filterSource === 'surat_keluar' ? 'text-blue-200' : 'text-slate-500'}`}>
            Surat Keluar
          </p>
          <p className="text-2xl font-bold mt-1">
            {items.filter((i) => i.source === 'surat_keluar').length}
          </p>
        </button>

        <button
          onClick={() => setFilterSource('arsip_khusus')}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            filterSource === 'arsip_khusus'
              ? 'bg-[#003D79] text-white border-[#003D79] shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-[#003D79]/40'
          }`}
        >
          <p className={`text-xs font-medium ${filterSource === 'arsip_khusus' ? 'text-blue-200' : 'text-slate-500'}`}>
            Dokumen Khusus
          </p>
          <p className="text-2xl font-bold mt-1">
            {items.filter((i) => i.source === 'arsip_khusus').length}
          </p>
        </button>
      </div>

      {/* Pencarian & Filter Tahun */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor arsip, judul dokumen, pengirim, atau lokasi rak..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003D79]"
          />
        </div>
        <select
          value={filterYear}
          onChange={(e) => setFilterYear(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#003D79]"
        >
          <option value="semua">Semua Tahun</option>
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>
              Tahun {yr}
            </option>
          ))}
        </select>
      </div>

      {/* Daftar Arsip */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#003D79]" />
          Memuat pusat arsip digital...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Archive className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-800">Tidak ada arsip ditemukan</p>
          <p className="text-sm text-slate-500 mt-1">
            Ubah kata kunci pencarian atau tambahkan dokumen arsip baru.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.uid}
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#003D79]/30 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-[#003D79]/10 text-[#003D79]">
                    {item.number}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      item.source === 'surat_masuk'
                        ? 'bg-sky-50 text-sky-700'
                        : item.source === 'surat_keluar'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-[#FFB700]/20 text-[#8A5F00]'
                    }`}
                  >
                    {item.source === 'surat_masuk' && <Inbox className="w-3 h-3" />}
                    {item.source === 'surat_keluar' && <Send className="w-3 h-3" />}
                    {item.source === 'arsip_khusus' && <FolderOpen className="w-3 h-3" />}
                    {item.category}
                  </span>

                  {item.classification && (
                    <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {item.classification.code} - {item.classification.name}
                    </span>
                  )}

                  <span className="text-xs text-slate-400">• {item.date}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                <p className="text-xs text-slate-500">{item.party}</p>
                {item.notes && <p className="text-xs text-slate-500 italic">Catatan: {item.notes}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.fileUrl ? (
                  <a
                    href={item.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#003D79]/10 text-[#003D79] hover:bg-[#003D79] hover:text-white transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Buka Dokumen
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400 px-3 py-1.5 bg-slate-50 rounded-lg">
                    Tanpa Lampiran
                  </span>
                )}

                {item.source === 'arsip_khusus' && (
                  <button
                    onClick={() => handleDeleteManualArchive(item.rawId)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                    title="Hapus Arsip"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah Arsip Khusus */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-[#003D79]">Tambah Dokumen Arsip</h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Arsip *</label>
                  <input
                    type="text"
                    required
                    value={archiveNumber}
                    onChange={(e) => setArchiveNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono bg-slate-50 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kategori Arsip *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
                  >
                    {ARCHIVE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul / Nama Dokumen Arsip *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: SK Tim Panitia Rapat Kerja 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Dokumen *</label>
                  <input
                    type="date"
                    required
                    value={archiveDate}
                    onChange={(e) => setArchiveDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kode Klasifikasi</label>
                  <select
                    value={classificationId}
                    onChange={(e) => setClassificationId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
                  >
                    <option value="">-- Pilih Klasifikasi --</option>
                    {classifications.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lokasi Penyimpanan Fisik (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Misal: Lemari A • Ordener 03"
                  value={locationShelf}
                  onChange={(e) => setLocationShelf(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Scan / Unggah File Dokumen (PDF / Word / Gambar)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="flex-1 text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#003D79]/10 file:text-[#003D79] hover:file:bg-[#003D79]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowScanner(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FFB700] text-[#003D79] hover:bg-[#f0ac00] rounded-lg shrink-0 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Scan Kamera
                  </button>
                </div>
                {file && (
                  <p className="text-xs text-emerald-700 font-medium mt-1.5">
                    File siap diunggah: {file.name} ({(file.size / 1024).toFixed(0)} KB)
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan / Catatan</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#003D79] hover:bg-[#002855] rounded-xl disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Arsip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DocumentScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onCaptureComplete={(scannedFile) => setFile(scannedFile)}
      />
    </div>
  )
}

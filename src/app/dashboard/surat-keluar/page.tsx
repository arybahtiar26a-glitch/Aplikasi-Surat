'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import DocumentScannerModal from '@/components/DocumentScannerModal'
import {
  Send,
  Plus,
  Search,
  FileText,
  ExternalLink,
  Trash2,
  X,
  Loader2,
  Camera,
} from 'lucide-react'

interface Classification {
  id: number
  code: string
  name: string
}

interface OutgoingLetter {
  id: number
  letter_number: string
  recipient: string
  subject: string
  letter_date: string
  classification_id: number | null
  file_url: string | null
  status: string
  classifications?: Classification | null
}

export default function SuratKeluarPage() {
  const supabase = createClient()
  const [letters, setLetters] = useState<OutgoingLetter[]>([])
  const [classifications, setClassifications] = useState<Classification[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [letterNumber, setLetterNumber] = useState('')
  const [recipient, setRecipient] = useState('')
  const [subject, setSubject] = useState('')
  const [letterDate, setLetterDate] = useState('')
  const [classificationId, setClassificationId] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: lettersData }, { data: classData }] = await Promise.all([
      supabase
        .from('outgoing_letters')
        .select('*, classifications(id, code, name)')
        .order('id', { ascending: false }),
      supabase.from('classifications').select('id, code, name').order('code', { ascending: true }),
    ])

    setLetters((lettersData as OutgoingLetter[]) || [])
    setClassifications(classData || [])
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    setLetterDate(new Date().toISOString().split('T')[0])
    fetchData()
  }, [fetchData])

  const openAddModal = () => {
    const year = new Date().getFullYear()
    const nextNum = String(letters.length + 1).padStart(3, '0')
    setLetterNumber(`${nextNum}/SK/${year}`)
    setRecipient('')
    setSubject('')
    setLetterDate(new Date().toISOString().split('T')[0])
    setClassificationId(classifications[0]?.id ? String(classifications[0].id) : '')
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
        const filePath = `surat-keluar/${Date.now()}_${cleanName}`
        const { error: uploadError } = await supabase.storage
          .from('surat-files')
          .upload(filePath, file)

        if (uploadError) {
          alert('Gagal mengunggah lampiran: ' + uploadError.message)
          setSubmitting(false)
          return
        }

        const { data: urlData } = supabase.storage.from('surat-files').getPublicUrl(filePath)
        uploadedFileUrl = urlData.publicUrl
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { error } = await supabase.from('outgoing_letters').insert({
        letter_number: letterNumber,
        recipient,
        subject,
        letter_date: letterDate,
        classification_id: classificationId ? Number(classificationId) : null,
        file_url: uploadedFileUrl,
        status: 'terkirim',
        created_by: user?.id ?? null,
      })

      if (error) {
        alert('Gagal menyimpan surat keluar: ' + error.message)
        setSubmitting(false)
        return
      }

      setShowModal(false)
      fetchData()
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus surat keluar ini?')) return
    await supabase.from('outgoing_letters').delete().eq('id', id)
    fetchData()
  }

  const filteredLetters = letters.filter((l) => {
    const q = search.toLowerCase()
    return (
      l.letter_number.toLowerCase().includes(q) ||
      l.recipient.toLowerCase().includes(q) ||
      l.subject.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#003D79]">Surat Keluar</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Penomoran otomatis dan buku agenda surat keluar resmi.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-[#003D79] hover:bg-[#002855] text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#FFB700]" />
          Tambah Surat Keluar
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor surat, tujuan penerima, atau perihal..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003D79]"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#003D79]" />
          Memuat data surat keluar...
        </div>
      ) : filteredLetters.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Send className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-800">Belum ada surat keluar</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLetters.map((item) => (
            <div
              key={item.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#003D79]/30 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-[#003D79]/10 text-[#003D79]">
                    {item.letter_number}
                  </span>
                  {item.classifications && (
                    <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                      {item.classifications.code} - {item.classifications.name}
                    </span>
                  )}
                  <span className="text-xs text-slate-400">• Tanggal: {item.letter_date}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-base">{item.subject}</h3>
                <p className="text-xs text-slate-500">Tujuan: {item.recipient}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 capitalize">
                  {item.status}
                </span>

                {item.file_url && (
                  <a
                    href={item.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#003D79]/10 text-[#003D79] hover:bg-[#003D79] hover:text-white transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Lampiran
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                  title="Hapus"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-[#003D79]">Catat Surat Keluar</h2>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Surat *</label>
                  <input
                    type="text"
                    required
                    value={letterNumber}
                    onChange={(e) => setLetterNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono bg-slate-50 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Surat *</label>
                  <input
                    type="date"
                    required
                    value={letterDate}
                    onChange={(e) => setLetterDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tujuan / Penerima *</label>
                <input
                  type="text"
                  required
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Perihal *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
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

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Scan / File Arsip Surat (PDF / Word / Gambar)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="flex-1 text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#003D79]/10 file:text-[#003D79]"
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
                  Simpan Surat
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

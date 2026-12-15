'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import DocumentScannerModal from '@/components/DocumentScannerModal'
import {
  Inbox,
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

interface IncomingLetter {
  id: number
  agenda_number: string
  letter_number: string
  sender: string
  subject: string
  letter_date: string
  received_date: string
  classification_id: number | null
  file_url: string | null
  status: string
  classifications?: Classification | null
}

export default function SuratMasukPage() {
  const supabase = createClient()
  const [letters, setLetters] = useState<IncomingLetter[]>([])
  const [classifications, setClassifications] = useState<Classification[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('semua')

  const [showModal, setShowModal] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [agendaNumber, setAgendaNumber] = useState('')
  const [letterNumber, setLetterNumber] = useState('')
  const [sender, setSender] = useState('')
  const [subject, setSubject] = useState('')
  const [letterDate, setLetterDate] = useState('')
  const [receivedDate, setReceivedDate] = useState('')
  const [classificationId, setClassificationId] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: lettersData }, { data: classData }] = await Promise.all([
      supabase
        .from('incoming_letters')
        .select('*, classifications(id, code, name)')
        .order('id', { ascending: false }),
      supabase.from('classifications').select('id, code, name').order('code', { ascending: true }),
    ])

    setLetters((lettersData as IncomingLetter[]) || [])
    setClassifications(classData || [])
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    setLetterDate(today)
    setReceivedDate(today)
    fetchData()
  }, [fetchData])

  const openAddModal = () => {
    const year = new Date().getFullYear()
    const nextNum = String(letters.length + 1).padStart(3, '0')
    const today = new Date().toISOString().split('T')[0]
    setAgendaNumber(`${nextNum}/SM/${year}`)
    setLetterNumber('')
    setSender('')
    setSubject('')
    setLetterDate(today)
    setReceivedDate(today)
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
        const filePath = `surat-masuk/${Date.now()}_${cleanName}`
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

      const { error } = await supabase.from('incoming_letters').insert({
        agenda_number: agendaNumber,
        letter_number: letterNumber,
        sender,
        subject,
        letter_date: letterDate,
        received_date: receivedDate,
        classification_id: classificationId ? Number(classificationId) : null,
        file_url: uploadedFileUrl,
        status: 'baru',
        created_by: user?.id ?? null,
      })

      if (error) {
        alert('Gagal menyimpan surat masuk: ' + error.message)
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
    if (!confirm('Hapus surat masuk ini?')) return
    await supabase.from('incoming_letters').delete().eq('id', id)
    fetchData()
  }

  const filteredLetters = letters.filter((l) => {
    const q = search.toLowerCase()
    const matchSearch =
      l.agenda_number.toLowerCase().includes(q) ||
      l.letter_number.toLowerCase().includes(q) ||
      l.sender.toLowerCase().includes(q) ||
      l.subject.toLowerCase().includes(q)
    const matchStatus = filterStatus === 'semua' || l.status === filterStatus
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#003D79]">Surat Masuk</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pencatatan agenda surat masuk dan arsip lampiran digital.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-[#003D79] hover:bg-[#002855] text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#FFB700]" />
          Tambah Surat Masuk
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari no. agenda, nomor surat, pengirim, atau perihal..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003D79]"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700"
        >
          <option value="semua">Semua Status</option>
          <option value="baru">Baru</option>
          <option value="didisposisi">Didisposisi</option>
          <option value="selesai">Selesai</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#003D79]" />
          Memuat data surat masuk...
        </div>
      ) : filteredLetters.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-800">Belum ada surat masuk</p>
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
                    {item.agenda_number}
                  </span>
                  <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    No: {item.letter_number}
                  </span>
                  {item.classifications && (
                    <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                      {item.classifications.code} - {item.classifications.name}
                    </span>
                  )}
                  <span className="text-xs text-slate-400">• Diterima: {item.received_date}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-base">{item.subject}</h3>
                <p className="text-xs text-slate-500">Pengirim: {item.sender}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                    item.status === 'selesai'
                      ? 'bg-emerald-50 text-emerald-700'
                      : item.status === 'didisposisi'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-sky-50 text-sky-700'
                  }`}
                >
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
              <h2 className="text-lg font-bold text-[#003D79]">Catat Surat Masuk</h2>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Agenda *</label>
                  <input
                    type="text"
                    required
                    value={agendaNumber}
                    onChange={(e) => setAgendaNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono bg-slate-50 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Surat Asli *</label>
                  <input
                    type="text"
                    required
                    placeholder="001/INST/XII/2026"
                    value={letterNumber}
                    onChange={(e) => setLetterNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Asal / Pengirim Surat *</label>
                <input
                  type="text"
                  required
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Diterima *</label>
                  <input
                    type="date"
                    required
                    value={receivedDate}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>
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
                  Scan / File Surat (PDF / Gambar)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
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

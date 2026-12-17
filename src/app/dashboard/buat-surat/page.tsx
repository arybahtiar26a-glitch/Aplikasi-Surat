'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import { saveAs } from 'file-saver'
import {
  FileUp,
  FileDown,
  Plus,
  Trash2,
  Loader2,
  X,
  FileText,
  CheckCircle2,
} from 'lucide-react'

interface WordTemplate {
  id: number
  name: string
  code_prefix: string
  file_url: string
  placeholders: string[]
}

export default function BuatSuratPage() {
  const supabase = createClient()
  const [templates, setTemplates] = useState<WordTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTemplate, setSelectedTemplate] = useState<WordTemplate | null>(null)
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [generating, setGenerating] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  // Modal Tambah Template
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrefix, setNewPrefix] = useState('SRT')
  const [newFile, setNewFile] = useState<File | null>(null)
  const [detectedVars, setDetectedVars] = useState<string[]>([])

  const fetchTemplates = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('letter_templates')
      .select('*')
      .order('id', { ascending: false })
    const list = (data as WordTemplate[]) || []
    setTemplates(list)
    if (list.length > 0 && !selectedTemplate) {
      setSelectedTemplate(list[0])
    }
    setLoading(false)
  }, [supabase, selectedTemplate])

  useEffect(() => {
    fetchTemplates()
  }, [fetchTemplates])

  // Baca variabel {nama_variabel} secara otomatis saat file Word dipilih
  const handleFileChange = async (file: File | null) => {
    setNewFile(file)
    setDetectedVars([])
    if (!file) return

    try {
      const arrayBuffer = await file.arrayBuffer()
      const zip = new PizZip(arrayBuffer)
      const docXml = zip.file('word/document.xml')?.asText() || ''
      // Bersihkan tag XML agar {variabel} yang terpotong tetap terbaca utuh
      const plainText = docXml.replace(/<[^>]+>/g, '')
      const matches = plainText.match(/\{([a-zA-Z0-9_]+)\}/g) || []
      const uniqueVars = Array.from(
        new Set(matches.map((m) => m.replace(/[{}]/g, '')))
      )
      setDetectedVars(uniqueVars)
    } catch {
      alert('Gagal membaca file .docx. Pastikan format file benar.')
    }
  }

  const handleUploadTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFile) return
    setUploading(true)

    try {
      const cleanName = newFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const filePath = `templates/${Date.now()}_${cleanName}`

      const { error: uploadError } = await supabase.storage
        .from('surat-files')
        .upload(filePath, newFile)

      if (uploadError) {
        alert('Gagal mengunggah template ke Storage: ' + uploadError.message)
        return
      }

      const { data: urlData } = supabase.storage
        .from('surat-files')
        .getPublicUrl(filePath)

      const { data: inserted, error: dbError } = await supabase
        .from('letter_templates')
        .insert({
          name: newName.trim(),
          code_prefix: newPrefix.trim().toUpperCase() || 'SRT',
          file_url: urlData.publicUrl,
          placeholders: detectedVars,
        })
        .select()
        .single()

      if (dbError) {
        alert('Gagal menyimpan data template: ' + dbError.message)
        return
      }

      setShowUploadModal(false)
      setNewName('')
      setNewPrefix('SRT')
      setNewFile(null)
      setDetectedVars([])
      await fetchTemplates()
      if (inserted) {
        setSelectedTemplate(inserted as WordTemplate)
        setFormValues({})
      }
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteTemplate = async (tpl: WordTemplate) => {
    if (!confirm(`Hapus template "${tpl.name}"?`)) return
    await supabase.from('letter_templates').delete().eq('id', tpl.id)
    if (selectedTemplate?.id === tpl.id) {
      setSelectedTemplate(null)
      setFormValues({})
    }
    fetchTemplates()
  }

  // Generate file Word baru dari template + isian form
  const handleGenerateDocx = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTemplate) return
    setGenerating(true)
    setSuccessMsg('')

    try {
      const response = await fetch(selectedTemplate.file_url)
      const content = await response.arrayBuffer()
      const zip = new PizZip(content)
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        nullGetter: () => '',
      })

      doc.render(formValues)

      const blob = doc.getZip().generate({
        type: 'blob',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })

      const fileName = `${selectedTemplate.name.replace(/\s+/g, '_')}_${Date.now()}.docx`
      saveAs(blob, fileName)
      setSuccessMsg(`Surat berhasil dibuat dan diunduh: ${fileName}`)
    } catch (err: any) {
      alert('Gagal membuat surat Word: ' + (err?.message || 'Periksa penulisan {variabel} di file Word.'))
    } finally {
      setGenerating(false)
    }
  }

  // Ubah nama variabel seperti "nama_pegawai" menjadi label "Nama Pegawai"
  const formatLabel = (key: string) =>
    key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase())

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#003D79]">
            Buat Surat dari Template Word
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Upload file Word (.docx) dengan penanda {'{variabel}'}, isi form otomatis, lalu unduh hasilnya.
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center justify-center gap-2 bg-[#003D79] hover:bg-[#002855] text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#FFB700]" />
          Tambah Template Word
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daftar Template */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#003D79]">Daftar Template Tersedia</h2>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
              Memuat template...
            </div>
          ) : templates.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl p-4">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Belum ada template Word. Klik tombol <b>Tambah Template Word</b> untuk mengunggah.
            </div>
          ) : (
            <div className="space-y-2">
              {templates.map((tpl) => {
                const isSelected = selectedTemplate?.id === tpl.id
                return (
                  <div
                    key={tpl.id}
                    onClick={() => {
                      setSelectedTemplate(tpl)
                      setFormValues({})
                      setSuccessMsg('')
                    }}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#003D79]/5 border-[#003D79] text-[#003D79]'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{tpl.name}</p>
                      <p className="text-xs text-slate-500">
                        {tpl.placeholders?.length || 0} kolom isian otomatis
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteTemplate(tpl)
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Hapus template"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Form Isian Otomatis */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
          {!selectedTemplate ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              Pilih salah satu template Word di sebelah kiri untuk mulai mengisi surat.
            </div>
          ) : (
            <form onSubmit={handleGenerateDocx} className="space-y-5">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#003D79]">
                    {selectedTemplate.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Isi semua kolom di bawah sesuai variabel pada file Word template.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-amber-50 text-amber-800">
                  {selectedTemplate.code_prefix}
                </span>
              </div>

              {selectedTemplate.placeholders && selectedTemplate.placeholders.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedTemplate.placeholders.map((key) => (
                    <div key={key}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {formatLabel(key)}{' '}
                        <span className="font-mono text-[11px] font-normal text-slate-400">
                          {`{${key}}`}
                        </span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formValues[key] || ''}
                        onChange={(e) =>
                          setFormValues((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder={`Masukkan ${formatLabel(key).toLowerCase()}...`}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#003D79]"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                  Tidak ada penanda <b>{'{variabel}'}</b> yang terdeteksi di file Word ini. Kamu tetap bisa mengunduhnya langsung.
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#003D79] hover:bg-[#002855] text-white text-sm font-semibold rounded-xl shadow cursor-pointer disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4 text-[#FFB700]" />
                  )}
                  Generate &amp; Download Word (.docx)
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Modal Upload Template Word */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-[#003D79] flex items-center gap-2">
                <FileUp className="w-5 h-5 text-[#FFB700]" />
                Upload Template Word Baru
              </h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadTemplate} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Template Surat *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Misal: Surat Undangan Nasabah"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode Awalan
                  </label>
                  <input
                    type="text"
                    placeholder="UND"
                    value={newPrefix}
                    onChange={(e) => setNewPrefix(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pilih File Template (.docx) *
                </label>
                <input
                  type="file"
                  required
                  accept=".docx"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#003D79]/10 file:text-[#003D79]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Gunakan format <b>{'{nama_variabel}'}</b> tanpa spasi di dalam file Word untuk bagian yang dapat diubah.
                </p>
              </div>

              {newFile && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    Variabel Terdeteksi ({detectedVars.length}):
                  </p>
                  {detectedVars.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {detectedVars.map((v) => (
                        <span
                          key={v}
                          className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200"
                        >
                          {`{${v}}`}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-amber-700">
                      Belum ada variabel {'{...}'} yang ditemukan dalam dokumen ini.
                    </p>
                  )}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading || !newFile}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#003D79] hover:bg-[#002855] rounded-xl disabled:opacity-60 cursor-pointer"
                >
                  {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
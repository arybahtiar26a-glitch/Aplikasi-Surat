'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import { saveAs } from 'file-saver'
import mammoth from 'mammoth'
import {
  FileSignature,
  Download,
  Printer,
  Save,
  Loader2,
  CheckCircle2,
  Upload,
  Info,
} from 'lucide-react'

interface Classification {
  id: number
  code: string
  name: string
}

const WORD_TEMPLATES = [
  {
    id: 'utama',
    name: 'Template Surat Resmi (BAWASRA / UHO)',
    fileUrl: '/templates/template-surat.docx',
    defaultSubject: 'Pemberhentian',
  },
]

export default function BuatSuratPage() {
  const supabase = createClient()
  const [classifications, setClassifications] = useState<Classification[]>([])
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)

  const [selectedTemplateId, setSelectedTemplateId] = useState(WORD_TEMPLATES[0].id)
  const [customDocxFile, setCustomDocxFile] = useState<File | null>(null)

  const [tujuan, setTujuan] = useState('')
  const [jabatanTujuan, setJabatanTujuan] = useState('Tempat')
  const [nomorSurat, setNomorSurat] = useState('')
  const [tanggalSurat, setTanggalSurat] = useState('')
  const [perihal, setPerihal] = useState(WORD_TEMPLATES[0].defaultSubject)
  const [classificationId, setClassificationId] = useState('')

  const [printableHtml, setPrintableHtml] = useState<string>('')

  const initData = useCallback(async () => {
    const [{ data: classData }, { count }] = await Promise.all([
      supabase.from('classifications').select('id, code, name').order('code', { ascending: true }),
      supabase.from('outgoing_letters').select('*', { count: 'exact', head: true }),
    ])

    setClassifications(classData || [])
    if (classData && classData.length > 0) {
      setClassificationId(String(classData[0].id))
    }

    const year = new Date().getFullYear()
    const nextNum = String((count || 0) + 1).padStart(3, '0')
    setNomorSurat(`${nextNum}/B/BAWASRA-M/UHO/${year}`)
  }, [supabase])

  useEffect(() => {
    setTanggalSurat(new Date().toISOString().split('T')[0])
    initData()
  }, [initData])

  const formatIndoDate = (isoDate: string) => {
    if (!isoDate) return ''
    const date = new Date(isoDate + 'T00:00:00')
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  const buildFilledDocxBuffer = async (): Promise<ArrayBuffer | null> => {
    let arrayBuffer: ArrayBuffer

    if (customDocxFile) {
      arrayBuffer = await customDocxFile.arrayBuffer()
    } else {
      const tpl = WORD_TEMPLATES.find((t) => t.id === selectedTemplateId) || WORD_TEMPLATES[0]
      const response = await fetch(tpl.fileUrl)
      if (!response.ok) {
        alert(
          `File template "${tpl.fileUrl}" tidak ditemukan. Pastikan folder "templates" di dalam "public/" berisi file "template-surat.docx".`
        )
        return null
      }
      arrayBuffer = await response.arrayBuffer()
    }

    const zip = new PizZip(arrayBuffer)
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: '{{', end: '}}' },
    })

    doc.render({
      tujuan: tujuan.trim(),
      jabatan_tujuan: jabatanTujuan.trim() || 'Tempat',
      nomor_surat: nomorSurat.trim(),
      tanggal: formatIndoDate(tanggalSurat),
      perihal: perihal.trim(),
    })

    return doc.getZip().generate({ type: 'arraybuffer' })
  }

  // Cetak Langsung / Save as PDF menggunakan mammoth
  const handleDirectPrint = async () => {
    if (!tujuan.trim()) {
      alert('Silakan ketik Nama Tujuan surat terlebih dahulu.')
      return
    }

    setProcessing(true)
    try {
      const filledBuffer = await buildFilledDocxBuffer()
      if (!filledBuffer) return

      const result = await mammoth.convertToHtml({ arrayBuffer: filledBuffer })
      setPrintableHtml(result.value)

      setTimeout(() => {
        window.print()
      }, 350)
    } catch (err: any) {
      alert('Gagal menyiapkan cetak surat: ' + (err?.message || err))
    } finally {
      setProcessing(false)
    }
  }

  // Unduh File Word (.docx)
  const handleDownloadDocx = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tujuan.trim()) {
      alert('Silakan ketik Nama Tujuan surat terlebih dahulu.')
      return
    }

    setProcessing(true)
    try {
      const filledBuffer = await buildFilledDocxBuffer()
      if (!filledBuffer) return

      const outBlob = new Blob([filledBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      const safeTujuan = tujuan.trim().replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '_')
      saveAs(outBlob, `Surat_${safeTujuan || 'Keluar'}.docx`)
    } catch (err: any) {
      alert('Gagal mengunduh file Word: ' + (err?.message || err))
    } finally {
      setProcessing(false)
    }
  }

  // Catat ke Database Surat Keluar
  const handleSaveToOutgoing = async () => {
    if (!tujuan.trim()) {
      alert('Ketik Nama Tujuan surat terlebih dahulu.')
      return
    }

    setSaving(true)
    setSavedSuccess(false)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      const { error } = await supabase.from('outgoing_letters').insert({
        letter_number: nomorSurat,
        recipient: tujuan.trim(),
        subject: perihal.trim() || 'Surat Keluar (Template)',
        letter_date: tanggalSurat,
        classification_id: classificationId ? Number(classificationId) : null,
        status: 'terkirim',
        created_by: user?.id ?? null,
      })

      if (error) {
        alert('Gagal mencatat ke Surat Keluar: ' + error.message)
        return
      }
      setSavedSuccess(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #mammoth-print-area,
          #mammoth-print-area * {
            visibility: visible;
          }
          #mammoth-print-area {
            display: block !important;
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            font-family: 'Times New Roman', Times, serif;
            font-size: 12pt;
            line-height: 1.45;
            padding: 15mm 20mm;
          }
          #mammoth-print-area p {
            margin: 4px 0;
          }
          #mammoth-print-area table {
            border-collapse: collapse;
            margin: 8px 0;
          }
          #mammoth-print-area td {
            padding: 2px 8px 2px 0;
            vertical-align: top;
          }
          #mammoth-print-area img {
            max-width: 95px;
            height: auto;
            display: inline-block;
            margin-right: 12px;
          }
          @page {
            size: A4;
            margin: 0;
          }
        }
      `}</style>

      <div
        id="mammoth-print-area"
        className="hidden"
        dangerouslySetInnerHTML={{ __html: printableHtml }}
      />

      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#003D79] flex items-center gap-2">
          <FileSignature className="w-6 h-6 text-[#FFB700]" />
          Buat & Cetak Surat dari Template Word
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ketik nama tujuan surat, lalu klik <strong>Cetak Langsung / PDF</strong> atau unduh file Word (.docx).
        </p>
      </div>

      <div className="bg-[#003D79]/5 border border-[#003D79]/15 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#003D79] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 space-y-1">
          <p className="font-semibold text-[#003D79]">
            Template Aktif: public/templates/template-surat.docx
          </p>
          <p>
            Cukup ketik <strong>Nama Tujuan</strong> pada kolom di bawah, lalu pilih{' '}
            <strong>Cetak Langsung / PDF</strong> atau <strong>Unduh Word</strong>.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleDownloadDocx}
        className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5"
      >
        <div className="space-y-3 pb-4 border-b border-slate-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Pilih Template Word (.docx)
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Template Tersimpan
              </label>
              <select
                value={selectedTemplateId}
                disabled={!!customDocxFile}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900 disabled:bg-slate-100"
              >
                {WORD_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Atau Pilih File Word Lain (.docx)
              </label>
              <label className="flex items-center justify-between gap-2 px-3 py-2.5 border border-dashed border-slate-300 rounded-xl text-sm text-slate-600 hover:border-[#003D79] hover:bg-slate-50 cursor-pointer transition">
                <span className="truncate flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#003D79] shrink-0" />
                  {customDocxFile ? customDocxFile.name : 'Pilih file .docx...'}
                </span>
                {customDocxFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      setCustomDocxFile(null)
                    }}
                    className="text-xs text-red-600 font-semibold hover:underline"
                  >
                    Reset
                  </button>
                )}
                <input
                  type="file"
                  accept=".docx"
                  onChange={(e) => setCustomDocxFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Isi Tujuan & Nomor Surat
          </label>

          <div>
            <label className="block text-sm font-semibold text-[#003D79] mb-1.5">
              Nama Tujuan / Penerima Surat *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={tujuan}
              onChange={(e) => {
                setTujuan(e.target.value)
                setSavedSuccess(false)
              }}
              placeholder="Ketik nama tujuan di sini, misal: TIM 9 / KETUA BEM UHO"
              className="w-full px-4 py-3 border-2 border-[#003D79]/30 focus:border-[#003D79] rounded-xl text-base font-medium text-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Di (Tempat Tujuan)
              </label>
              <input
                type="text"
                value={jabatanTujuan}
                onChange={(e) => setJabatanTujuan(e.target.value)}
                placeholder="Tempat"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Surat
              </label>
              <input
                type="date"
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Surat
              </label>
              <input
                type="text"
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono bg-slate-50 text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Perihal
              </label>
              <input
                type="text"
                value={perihal}
                onChange={(e) => setPerihal(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Klasifikasi
              </label>
              <select
                value={classificationId}
                onChange={(e) => setClassificationId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-900"
              >
                {classifications.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleSaveToOutgoing}
            disabled={saving || savedSuccess}
            className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-[#003D79] border border-[#003D79]/30 font-semibold text-sm px-4 py-3 rounded-xl transition disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : savedSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {savedSuccess ? 'Tercatat' : 'Catat ke Agenda'}
          </button>

          <button
            type="submit"
            disabled={processing}
            className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm px-4 py-3 rounded-xl transition disabled:opacity-60 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#003D79]" />
            Unduh Word
          </button>

          <button
            type="button"
            onClick={handleDirectPrint}
            disabled={processing}
            className="inline-flex items-center justify-center gap-2 bg-[#003D79] hover:bg-[#002855] text-white font-bold text-sm px-6 py-3 rounded-xl transition shadow-md disabled:opacity-60 cursor-pointer"
          >
            {processing ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FFB700]" />
            ) : (
              <Printer className="w-4 h-4 text-[#FFB700]" />
            )}
            Cetak Langsung / PDF
          </button>
        </div>
      </form>
    </div>
  )
}
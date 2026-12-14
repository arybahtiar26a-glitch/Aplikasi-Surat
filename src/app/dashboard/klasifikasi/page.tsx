'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Plus, FolderOpen, Trash2, Loader2, Search } from 'lucide-react'

interface Classification {
  id: number
  code: string
  name: string
  description: string | null
}

export default function KlasifikasiPage() {
  const supabase = createClient()
  const [items, setItems] = useState<Classification[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')

  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const fetchItems = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('classifications')
      .select('*')
      .order('code', { ascending: true })
    setItems(data || [])
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const { error } = await supabase.from('classifications').insert({
      code: code.trim(),
      name: name.trim(),
      description: description.trim() || null,
    })
    setSubmitting(false)

    if (error) {
      alert('Gagal menambah kode: ' + error.message)
      return
    }

    setCode('')
    setName('')
    setDescription('')
    fetchItems()
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus kode klasifikasi ini?')) return
    const { error } = await supabase.from('classifications').delete().eq('id', id)
    if (error) {
      alert('Gagal menghapus (mungkin masih dipakai di surat): ' + error.message)
      return
    }
    fetchItems()
  }

  const filteredItems = items.filter(
    (item) =>
      item.code.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Kode Klasifikasi Surat</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Atur daftar kode klasifikasi pengarsipan untuk surat masuk dan keluar.
        </p>
      </div>

      {/* Form Tambah Kode */}
      <form
        onSubmit={handleAdd}
        className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Kode</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Misal: 005"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Nama Klasifikasi</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Misal: Undangan"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi singkat"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-60"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Tambah Kode
        </button>
      </form>

      {/* Kolom Pencarian */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama klasifikasi..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
          />
        </div>
      </div>

      {/* Daftar Kode */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Memuat kode klasifikasi...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Tidak ada kode klasifikasi yang sesuai.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50"
              >
                <div className="flex items-start sm:items-center gap-3 flex-col sm:flex-row">
                  <span className="px-2.5 py-1 text-xs font-mono font-bold bg-blue-50 text-blue-700 rounded">
                    {item.code}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-slate-500">{item.description}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Hapus"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Plus,
  GitPullRequest,
  CheckCircle2,
  Clock,
  Loader2,
  X,
  ExternalLink,
  Trash2,
} from 'lucide-react'

interface IncomingOption {
  id: number
  agenda_number: string
  subject: string
  sender: string
}

interface ProfileOption {
  id: string
  full_name: string
  jabatan: string
}

interface DispositionItem {
  id: number
  incoming_letter_id: number
  instruction: string
  notes: string | null
  status: 'menunggu' | 'diproses' | 'selesai'
  created_at: string
  incoming_letters?: {
    agenda_number: string
    subject: string
    sender: string
    file_url: string | null
  } | null
  to_profile?: {
    full_name: string
    jabatan: string
  } | null
}

export default function DisposisiPage() {
  const supabase = createClient()
  const [dispositions, setDispositions] = useState<DispositionItem[]>([])
  const [letters, setLetters] = useState<IncomingOption[]>([])
  const [users, setUsers] = useState<ProfileOption[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [incomingLetterId, setIncomingLetterId] = useState('')
  const [toUser, setToUser] = useState('')
  const [instruction, setInstruction] = useState('Tindak lanjuti')
  const [notes, setNotes] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: dispData }, { data: lettersData }, { data: usersData }] = await Promise.all([
      supabase
        .from('dispositions')
        .select(
          '*, incoming_letters(agenda_number, subject, sender, file_url), to_profile:profiles!dispositions_to_user_fkey(full_name, jabatan)'
        )
        .order('id', { ascending: false }),
      supabase
        .from('incoming_letters')
        .select('id, agenda_number, subject, sender')
        .order('id', { ascending: false }),
      supabase.from('profiles').select('id, full_name, jabatan').order('full_name', { ascending: true }),
    ])

    setDispositions((dispData as DispositionItem[]) || [])
    setLetters(lettersData || [])
    setUsers(usersData || [])

    if (lettersData && lettersData.length > 0 && !incomingLetterId) {
      setIncomingLetterId(String(lettersData[0].id))
    }
    if (usersData && usersData.length > 0 && !toUser) {
      setToUser(usersData[0].id)
    }
    setLoading(false)
  }, [supabase, incomingLetterId, toUser])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!incomingLetterId || !toUser) return
    setSubmitting(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase.from('dispositions').insert({
        incoming_letter_id: Number(incomingLetterId),
        from_user: user?.id ?? null,
        to_user: toUser,
        instruction,
        notes: notes || null,
        status: 'menunggu',
      })

      if (error) {
        alert('Gagal membuat disposisi: ' + error.message)
        setSubmitting(false)
        return
      }

      // Perbarui status surat masuk menjadi 'didisposisi'
      await supabase
        .from('incoming_letters')
        .update({ status: 'didisposisi' })
        .eq('id', Number(incomingLetterId))

      setNotes('')
      setShowModal(false)
      await fetchData()
    } finally {
      setSubmitting(false)
    }
  }

  const updateStatus = async (item: DispositionItem, newStatus: 'menunggu' | 'diproses' | 'selesai') => {
    const { error } = await supabase
      .from('dispositions')
      .update({ status: newStatus })
      .eq('id', item.id)

    if (error) {
      alert('Gagal mengubah status: ' + error.message)
      return
    }

    if (newStatus === 'selesai') {
      await supabase
        .from('incoming_letters')
        .update({ status: 'selesai' })
        .eq('id', item.incoming_letter_id)
    }

    fetchData()
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus lembar disposisi ini?')) return
    await supabase.from('dispositions').delete().eq('id', id)
    fetchData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Disposisi Digital</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Teruskan surat masuk ke staf/pejabat terkait dan pantau tindak lanjutnya.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          disabled={letters.length === 0}
          className="inline-flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition shadow-sm disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Buat Disposisi
        </button>
      </div>

      {loading ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Memuat daftar disposisi...
        </div>
      ) : dispositions.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 text-center">
          <GitPullRequest className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">Belum ada disposisi surat</p>
          <p className="text-xs text-slate-500 mt-1">
            {letters.length === 0
              ? 'Catat surat masuk terlebih dahulu sebelum membuat disposisi.'
              : 'Klik "Buat Disposisi" untuk meneruskan surat masuk.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {dispositions.map((item) => (
            <div
              key={item.id}
              className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      {item.incoming_letters?.agenda_number}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      Instruksi: {item.instruction}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 mt-1.5">
                    {item.incoming_letters?.subject}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Dari: {item.incoming_letters?.sender} • Diteruskan ke:{' '}
                    <strong className="text-slate-800">
                      {item.to_profile?.full_name} ({item.to_profile?.jabatan})
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-start">
                  {item.incoming_letters?.file_url && (
                    <a
                      href={item.incoming_letters.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Scan Surat
                    </a>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                    title="Hapus disposisi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {item.notes && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700">
                  <span className="font-semibold">Catatan:</span> {item.notes}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Status Tindak Lanjut:
                </span>
                <div className="flex items-center gap-1.5">
                  {(['menunggu', 'diproses', 'selesai'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => updateStatus(item, st)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition flex items-center gap-1 ${
                        item.status === st
                          ? st === 'selesai'
                            ? 'bg-emerald-600 text-white'
                            : st === 'diproses'
                            ? 'bg-blue-600 text-white'
                            : 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'selesai' && item.status === 'selesai' && (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Buat Lembar Disposisi</h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pilih Surat Masuk
                </label>
                <select
                  required
                  value={incomingLetterId}
                  onChange={(e) => setIncomingLetterId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
                >
                  {letters.map((l) => (
                    <option key={l.id} value={l.id}>
                      [{l.agenda_number}] {l.subject} ({l.sender})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Diteruskan Kepada
                </label>
                <select
                  required
                  value={toUser}
                  onChange={(e) => setToUser(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} — {u.jabatan}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Instruksi / Tindakan
                </label>
                <select
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
                >
                  <option value="Tindak lanjuti">Tindak lanjuti</option>
                  <option value="Untuk diketahui / dipelajari">Untuk diketahui / dipelajari</option>
                  <option value="Siapkan konsep jawaban">Siapkan konsep jawaban</option>
                  <option value="Hadiri / wakili">Hadiri / wakili</option>
                  <option value="Koordinasikan dengan unit terkait">
                    Koordinasikan dengan unit terkait
                  </option>
                  <option value="Arsipkan">Arsipkan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tulis catatan atau arahan khusus..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Kirim Disposisi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
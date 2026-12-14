'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Mail, Lock, User, Briefcase, FileText, Loader2, ShieldCheck } from 'lucide-react'

export default function LoginPage() {
  const supabase = createClient()
  const [isRegister, setIsRegister] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [jabatan, setJabatan] = useState('')
  const [role, setRole] = useState<'admin' | 'pimpinan' | 'staf'>('admin')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (isRegister) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              jabatan,
              role,
            },
          },
        })

        if (signUpError) {
          setError(signUpError.message)
          setLoading(false)
          return
        }

        if (!data.session) {
          setError('Akun dibuat, namun verifikasi email masih aktif di Supabase. Matikan "Confirm email" di Supabase lalu coba Masuk.')
          setLoading(false)
          return
        }

        window.location.href = '/dashboard'
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInError) {
          setError(signInError.message)
          setLoading(false)
          return
        }

        window.location.href = '/dashboard'
      }
    } catch {
      setError('Gagal terhubung ke server. Periksa koneksi internet atau konfigurasi server.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#002855] via-[#003D79] to-[#00529B] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ornamen Latar Belakang Modern */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#00AEEF]/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#FFB700]/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20 relative z-10">
        {/* Pita Aksen Gold di Atas Kartu */}
        <div className="h-2 w-full bg-gradient-to-r from-[#FFB700] via-[#FFCC33] to-[#00AEEF]" />

        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-14 h-14 bg-[#003D79] text-[#FFB700] rounded-2xl flex items-center justify-center mb-3.5 shadow-lg shadow-[#003D79]/25">
              <FileText className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-[#003D79] tracking-tight">E-Surat Office</h1>
            <p className="text-sm text-slate-500 mt-1">
              {isRegister ? 'Registrasi Akun Pengguna Baru' : 'Sistem Manajemen Persuratan & Arsip Digital'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#003D79] focus:border-transparent text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Jabatan
                    </label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={jabatan}
                        onChange={(e) => setJabatan(e.target.value)}
                        placeholder="Kepala Bagian"
                        className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#003D79] text-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                      Hak Akses
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'admin' | 'pimpinan' | 'staf')}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#003D79] text-slate-900 bg-white"
                    >
                      <option value="admin">Admin Persuratan</option>
                      <option value="pimpinan">Pimpinan</option>
                      <option value="staf">Staf</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Korporat / Akun
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@instansi.go.id"
                  className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#003D79] focus:border-transparent text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#003D79] focus:border-transparent text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#003D79] hover:bg-[#002B5B] text-white font-semibold py-3 rounded-xl text-sm transition shadow-md shadow-[#003D79]/20 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin text-[#FFB700]" />}
              {isRegister ? 'Daftar & Masuk Sistem' : 'Masuk ke Dashboard'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister)
                setError(null)
              }}
              className="text-sm text-[#003D79] hover:text-[#00529B] font-semibold hover:underline cursor-pointer"
            >
              {isRegister ? 'Sudah punya akun? Masuk di sini' : 'Belum punya akun? Daftar akun baru'}
            </button>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FFB700]" /> Terintegrasi Cloud & Arsip Terenkripsi
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
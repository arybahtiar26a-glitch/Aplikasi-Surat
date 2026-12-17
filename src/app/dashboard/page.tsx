import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import {
  Inbox,
  Send,
  GitPullRequest,
  Archive,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  FileText,
} from 'lucide-react'

export default async function DashboardHomePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [
    { data: profile },
    { count: incomingCount },
    { count: outgoingCount },
    { count: pendingDispCount },
    { count: archiveCount },
    { data: recentIncoming },
  ] = await Promise.all([
    supabase.from('profiles').select('full_name, jabatan, role').eq('id', user?.id ?? '').single(),
    supabase.from('incoming_letters').select('*', { count: 'exact', head: true }),
    supabase.from('outgoing_letters').select('*', { count: 'exact', head: true }),
    supabase
      .from('dispositions')
      .select('*', { count: 'exact', head: true })
      .neq('status', 'selesai'),
    supabase.from('archives').select('*', { count: 'exact', head: true }),
    supabase
      .from('incoming_letters')
      .select('id, agenda_number, subject, sender, received_date, status')
      .order('id', { ascending: false })
      .limit(5),
  ])

  const totalAllArchives = (incomingCount || 0) + (outgoingCount || 0) + (archiveCount || 0)

  const stats = [
    {
      label: 'Surat Masuk',
      value: incomingCount || 0,
      href: '/dashboard/surat-masuk',
      icon: Inbox,
      accent: 'border-t-4 border-t-[#003D79]',
      iconBg: 'bg-[#003D79]/10 text-[#003D79]',
    },
    {
      label: 'Surat Keluar',
      value: outgoingCount || 0,
      href: '/dashboard/surat-keluar',
      icon: Send,
      accent: 'border-t-4 border-t-[#00AEEF]',
      iconBg: 'bg-[#00AEEF]/15 text-[#0077A8]',
    },
    {
      label: 'Disposisi Aktif',
      value: pendingDispCount || 0,
      href: '/dashboard/disposisi',
      icon: GitPullRequest,
      accent: 'border-t-4 border-t-[#FFB700]',
      iconBg: 'bg-[#FFB700]/20 text-[#9A6B00]',
    },
    {
      label: 'Total Arsip Digital',
      value: totalAllArchives,
      href: '/dashboard/arsip',
      icon: Archive,
      accent: 'border-t-4 border-t-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Banner Korporat */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#002855] via-[#003D79] to-[#00529B] text-white p-6 sm:p-8 shadow-lg">
        {/* Pita Gold di Sisi Bawah Banner */}
        <div className="absolute bottom-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#FFB700] via-[#FFCC33] to-[#00AEEF]" />
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#00AEEF]/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-[#FFB700] border border-white/15 mb-3">
              {profile?.jabatan || 'Administrator'} •{' '}
              <span className="uppercase">{profile?.role || 'Admin'}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Selamat Datang, {profile?.full_name || 'Pengguna'}
            </h1>
            <p className="text-sm text-blue-100/85 mt-1 max-w-xl">
              Pantau arus surat masuk, penerbitan surat keluar, tindak lanjut disposisi, serta pusat
              arsip digital secara terpadu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/dashboard/surat-masuk"
              className="inline-flex items-center gap-2 bg-[#FFB700] hover:bg-[#E5A400] text-[#002855] font-bold text-sm px-4 py-2.5 rounded-xl transition shadow-md"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Input Surat Masuk
            </Link>
            <Link
              href="/dashboard/arsip"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-medium text-sm px-4 py-2.5 rounded-xl transition"
            >
              <Archive className="w-4 h-4 text-[#00AEEF]" />
              Buka Pusat Arsip
            </Link>
          </div>
        </div>
      </div>

      {/* Kartu Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all group ${item.accent}`}
            >
              <div className="flex items-center justify-between">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[#003D79] transition" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-4">{item.value}</p>
              <p className="text-xs font-medium text-slate-500 mt-0.5">{item.label}</p>
            </Link>
          )
        })}
      </div>

      {/* Daftar Surat Masuk Terbaru */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-5 rounded-full bg-[#FFB700]" />
            <h2 className="font-bold text-[#003D79] text-base">Agenda Surat Masuk Terbaru</h2>
          </div>
          <Link
            href="/dashboard/surat-masuk"
            className="text-xs font-semibold text-[#003D79] hover:text-[#00AEEF] transition"
          >
            Lihat Semua →
          </Link>
        </div>

        {!recentIncoming || recentIncoming.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <FileText className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            Belum ada agenda surat masuk yang tercatat.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentIncoming.map((letter) => (
              <div
                key={letter.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-[#003D79]/10 text-[#003D79]">
                      {letter.agenda_number}
                    </span>
                    <span className="text-xs text-slate-400">{letter.received_date}</span>
                  </div>
                  <p className="font-semibold text-slate-900 text-sm">{letter.subject}</p>
                  <p className="text-xs text-slate-500">Pengirim: {letter.sender}</p>
                </div>

                <span
                  className={`self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                    letter.status === 'selesai'
                      ? 'bg-emerald-50 text-emerald-700'
                      : letter.status === 'didisposisi'
                      ? 'bg-[#FFB700]/20 text-[#8A5F00]'
                      : 'bg-[#00AEEF]/15 text-[#00668E]'
                  }`}
                >
                  {letter.status === 'selesai' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  {letter.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
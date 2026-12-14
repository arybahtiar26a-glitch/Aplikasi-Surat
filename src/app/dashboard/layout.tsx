'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard,
  Inbox,
  Send,
  GitPullRequest,
  FolderOpen,
  Archive,
  FileSignature,
  LogOut,
} from 'lucide-react'

const navItems = [
  { href: '/dashboard', label: 'Beranda', icon: LayoutDashboard },
  { href: '/dashboard/buat-surat', label: 'Buat Surat', icon: FileSignature },
  { href: '/dashboard/surat-masuk', label: 'Surat Masuk', icon: Inbox },
  { href: '/dashboard/surat-keluar', label: 'Surat Keluar', icon: Send },
  { href: '/dashboard/disposisi', label: 'Disposisi', icon: GitPullRequest },
  { href: '/dashboard/arsip', label: 'Arsip', icon: Archive },
  { href: '/dashboard/klasifikasi', label: 'Klasifikasi', icon: FolderOpen },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col md:flex-row pb-20 md:pb-0">
      {/* Sidebar Desktop - Mandiri Deep Navy */}
      <aside className="hidden md:flex md:w-68 md:flex-col md:fixed md:inset-y-0 bg-gradient-to-b from-[#002855] via-[#003D79] to-[#003163] text-white shadow-xl z-40">
        {/* Pita Aksen Gold di Sisi Atas */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FFB700] via-[#FFCC33] to-[#00AEEF]" />

        {/* Logo Bank Mandiri & Nama Aplikasi */}
        <div className="px-6 py-5 border-b border-white/10">
          <div className="bg-white rounded-xl px-3.5 py-2 inline-flex items-center justify-center shadow-sm mb-3">
            <img
              src="/logo-mandiri.png"
              alt="Logo Bank Mandiri"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div>
            <p className="font-bold text-white text-base tracking-tight leading-tight">
              E-Surat Office
            </p>
            <p className="text-[11px] text-[#00AEEF] font-medium mt-0.5">
              Corporate Mail & Archive
            </p>
          </div>
        </div>

        {/* Navigasi Utama */}
        <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-blue-200/60 mb-2">
            Menu Utama
          </p>
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all ${ isActive ? 'bg-[#FFB700] text-[#002855] font-bold shadow-md shadow-black/15' : 'text-blue-100/85 hover:bg-white/10 hover:text-white' }`} > <Icon className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#002855] stroke-[2.5]' : 'text-[#00AEEF]'
                  }`}
                />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Tombol Keluar */}
        <div className="p-4 border-t border-white/10 bg-[#002247]/50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-amber-200 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#FFB700]" />
            Keluar Akun
          </button>
        </div>
      </aside>

      {/* Header Mobile - Mandiri Navy */}
      <header className="md:hidden sticky top-0 z-30 bg-[#003D79] text-white shadow-md">
        <div className="h-1 w-full bg-gradient-to-r from-[#FFB700] to-[#00AEEF]" />
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-white px-2.5 py-1 rounded-lg flex items-center justify-center">
              <img
                src="/logo-mandiri.png"
                alt="Logo Bank Mandiri"
                className="h-5 w-auto object-contain"
              />
            </div>
            <span className="font-bold text-white text-sm tracking-tight">E-Surat Office</span>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-amber-200 hover:bg-white/10 rounded-lg"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 md:pl-68">
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Navigasi Bawah Mobile (7 Menu) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.04)] grid grid-cols-7 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 text-[9px] transition ${ isActive ? 'text-[#003D79] font-bold' : 'text-slate-500 font-medium' }`} > <div className={`p-1 rounded-lg mb-0.5 ${
                  isActive ? 'bg-[#FFB700]/25 text-[#003D79]' : ''
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span className="truncate max-w-[46px]">{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
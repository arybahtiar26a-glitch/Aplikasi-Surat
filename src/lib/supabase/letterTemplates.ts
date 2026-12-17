export type FieldType = 'text' | 'date' | 'textarea' | 'select'

export interface TemplateField {
  key: string
  label: string
  type: FieldType
  placeholder?: string
  required?: boolean
  options?: string[]
}

export interface LetterTemplate {
  id: string
  name: string
  codePrefix: string
  defaultSubject: string
  fields: TemplateField[]
  generateBody: (values: Record<string, string>) => string
}

export const LETTER_TEMPLATES: LetterTemplate[] = [
  {
    id: 'undangan',
    name: 'Surat Undangan Rapat',
    codePrefix: 'UND',
    defaultSubject: 'Undangan Rapat',
    fields: [
      { key: 'tujuan', label: 'Kepada Yth.', type: 'text', placeholder: 'Kepala Cabang / Divisi...', required: true },
      { key: 'alamat_tujuan', label: 'Di / Tempat', type: 'text', placeholder: 'Tempat / Makassar', required: true },
      { key: 'agenda', label: 'Agenda Rapat', type: 'text', placeholder: 'Rapat Evaluasi Kinerja Q4', required: true },
      { key: 'hari_tanggal', label: 'Hari / Tanggal', type: 'date', required: true },
      { key: 'waktu', label: 'Waktu', type: 'text', placeholder: '09:00 WITA - Selesai', required: true },
      { key: 'tempat', label: 'Tempat / Ruangan', type: 'text', placeholder: 'Ruang Rapat Lantai 2', required: true },
    ],
    generateBody: (v) => `
Dengan hormat,

Sehubungan dengan akan diadakannya ${v.agenda || '..............................'}, bersama ini kami mengundang Bapak/Ibu untuk hadir pada:

    Hari / Tanggal  : ${v.hari_tanggal || '..............................'}
    Waktu           : ${v.waktu || '..............................'}
    Tempat          : ${v.tempat || '..............................'}

Mengingat pentingnya agenda tersebut, kami mengharapkan kehadiran Bapak/Ibu tepat pada waktunya.

Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.
    `.trim(),
  },
  {
    id: 'surat_tugas',
    name: 'Surat Perintah Tugas',
    codePrefix: 'ST',
    defaultSubject: 'Surat Perintah Tugas',
    fields: [
      { key: 'tujuan', label: 'Diberikan Kepada (Nama Pegawai)', type: 'text', placeholder: 'Nama Lengkap', required: true },
      { key: 'nip', label: 'NIP / NPP', type: 'text', placeholder: '1234567890', required: true },
      { key: 'jabatan', label: 'Jabatan', type: 'text', placeholder: 'Staf Operasional', required: true },
      { key: 'uraian_tugas', label: 'Maksud / Uraian Tugas', type: 'textarea', placeholder: 'Melaksanakan kunjungan / koordinasi...', required: true },
      { key: 'tanggal_mulai', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
      { key: 'lokasi_tugas', label: 'Lokasi Penugasan', type: 'text', placeholder: 'Kantor Cabang Pembantu...', required: true },
    ],
    generateBody: (v) => `
Yang bertanda tangan di bawah ini memberikan tugas kepada:

    Nama            : ${v.tujuan || '..............................'}
    NIP / NPP       : ${v.nip || '..............................'}
    Jabatan         : ${v.jabatan || '..............................'}

Untuk melaksanakan tugas:
${v.uraian_tugas || '..............................'}

    Tanggal         : ${v.tanggal_mulai || '..............................'}
    Tempat / Lokasi : ${v.lokasi_tugas || '..............................'}

Demikian surat perintah tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.
    `.trim(),
  },
  {
    id: 'keterangan',
    name: 'Surat Keterangan Umum',
    codePrefix: 'SKET',
    defaultSubject: 'Surat Keterangan',
    fields: [
      { key: 'tujuan', label: 'Nama Lengkap', type: 'text', placeholder: 'Nama pegawai / pihak terkait', required: true },
      { key: 'identitas', label: 'NIP / NIK', type: 'text', placeholder: 'Nomor identitas', required: true },
      { key: 'jabatan', label: 'Jabatan / Unit Kerja', type: 'text', placeholder: 'Unit Kerja', required: true },
      { key: 'keperluan', label: 'Isi Keterangan / Keperluan', type: 'textarea', placeholder: 'Menerangkan bahwa yang bersangkutan adalah benar...', required: true },
    ],
    generateBody: (v) => `
Yang bertanda tangan di bawah ini menerangkan bahwa:

    Nama            : ${v.tujuan || '..............................'}
    NIP / NIK       : ${v.identitas || '..............................'}
    Jabatan / Unit  : ${v.jabatan || '..............................'}

Dengan ini menerangkan bahwa:
${v.keperluan || '..............................'}

Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.
    `.trim(),
  },
]
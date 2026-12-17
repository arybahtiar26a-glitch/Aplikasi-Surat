'use client'

import { useState, useRef, useEffect } from 'react'
import { Camera, Upload, RotateCw, Check, X, Sparkles } from 'lucide-react'

interface DocumentScannerModalProps {
  isOpen: boolean
  onClose: () => void
  onCaptureComplete: (file: File) => void
}

export default function DocumentScannerModal({
  isOpen,
  onClose,
  onCaptureComplete,
}: DocumentScannerModalProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [enhanceScan, setEnhanceScan] = useState(true)
  const [rotation, setRotation] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cameraInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!imageSrc || !canvasRef.current) return
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current!
      const ctx = canvas.getContext('2d')!
      const isRotated = rotation % 180 !== 0
      canvas.width = isRotated ? img.height : img.width
      canvas.height = isRotated ? img.width : img.height

      ctx.save()
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((rotation * Math.PI) / 180)
      if (enhanceScan) {
        ctx.filter = 'grayscale(100%) contrast(145%) brightness(108%)'
      }
      ctx.drawImage(img, -img.width / 2, -img.height / 2)
      ctx.restore()
    }
    img.src = imageSrc
  }, [imageSrc, enhanceScan, rotation])

  if (!isOpen) return null

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (!selected) return
    const reader = new FileReader()
    reader.onload = () => {
      setRotation(0)
      setImageSrc(reader.result as string)
    }
    reader.readAsDataURL(selected)
  }

  const handleConfirm = () => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob(
      (blob) => {
        if (!blob) return
        const scannedFile = new File([blob], `scan_surat_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        onCaptureComplete(scannedFile)
        setImageSrc(null)
        onClose()
      },
      'image/jpeg',
      0.85
    )
  }

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-[#003D79] flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#FFB700]" />
            Scanner Dokumen Surat
          </h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
        />

        {!imageSrc ? (
          <div className="py-10 border-2 border-dashed border-slate-200 rounded-xl text-center space-y-3 bg-slate-50">
            <Camera className="w-10 h-10 text-[#003D79] mx-auto" />
            <p className="text-sm text-slate-600 px-4">
              Ambil foto dokumen fisik menggunakan kamera HP atau pilih foto surat dari galeri.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#003D79] text-white text-sm font-semibold rounded-xl shadow cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#FFB700]" />
                Buka Kamera
              </button>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-slate-700 text-sm font-semibold rounded-xl cursor-pointer">
                <Upload className="w-4 h-4" />
                Pilih Foto
                <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="max-h-[55vh] overflow-auto bg-slate-900 rounded-xl flex justify-center p-2">
              <canvas ref={canvasRef} className="max-w-full h-auto rounded" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Putar
                </button>
                <button
                  type="button"
                  onClick={() => setEnhanceScan(!enhanceScan)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                    enhanceScan
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'border-slate-300 text-slate-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {enhanceScan ? 'Efek Scan: Aktif' : 'Warna Asli'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImageSrc(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Ulangi
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Gunakan Hasil Scan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
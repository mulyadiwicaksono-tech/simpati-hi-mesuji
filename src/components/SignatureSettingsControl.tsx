import { useState } from 'react';
import { Image as ImageIcon, QrCode, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { SignatureMethod } from '../types/simpati';
import { readSignatureImageFile } from '../utils/imageUpload';

interface SignatureSettingsControlProps {
  signatureMethod: SignatureMethod;
  onChangeMethod: (method: SignatureMethod) => void;
  imageDataUrl?: string;
  onChangeImage: (dataUrl: string | undefined) => void;
  imageScale: number;
  onChangeScale: (scale: number) => void;
  hasSavedProfileSpecimen?: boolean;
  onRestoreProfileSpecimen?: () => void;
  signerFullName: string;
}

const METHOD_OPTIONS: {
  id: SignatureMethod;
  title: string;
  desc: string;
}[] = [
  {
    id: 'qr_only',
    title: 'QR Code TTE Resmi (Default)',
    desc: 'Menampilkan QR Code Tanda Tangan Elektronik terverifikasi.',
  },
  {
    id: 'image_only',
    title: 'Upload Gambar Tanda Tangan / Stempel',
    desc: 'Menampilkan gambar spesimen tanda tangan & stempel (PNG/JPG).',
  },
  {
    id: 'qr_and_image',
    title: 'Kombinasi QR Code TTE + Gambar TTD',
    desc: 'Menampilkan QR Code verifikasi berdampingan dengan spesimen TTD.',
  },
];

export function SignatureSettingsControl({
  signatureMethod,
  onChangeMethod,
  imageDataUrl,
  onChangeImage,
  imageScale,
  onChangeScale,
  hasSavedProfileSpecimen,
  onRestoreProfileSpecimen,
  signerFullName,
}: SignatureSettingsControlProps) {
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await readSignatureImageFile(file);
      onChangeImage(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal membaca berkas gambar.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#0F2942]">Pengaturan Tanda Tangan Pejabat</p>
        <span className="text-[11px] text-slate-500">
          Pejabat terpilih: <strong className="text-[#0F2942]">{signerFullName}</strong>
        </span>
      </div>

      {/* 3 Pilihan Metode Tanda Tangan */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {METHOD_OPTIONS.map((opt) => {
          const isSelected = signatureMethod === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeMethod(opt.id)}
              className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition-colors ${
                isSelected
                  ? 'border-[#0F2942] bg-white ring-1 ring-[#0F2942]'
                  : 'border-slate-200 bg-white/80 hover:border-[#1E6091]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F2942]">
                {opt.id === 'qr_only' ? (
                  <QrCode className="h-3.5 w-3.5 text-[#1E6091] shrink-0" aria-hidden="true" />
                ) : opt.id === 'image_only' ? (
                  <ImageIcon className="h-3.5 w-3.5 text-[#1E6091] shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1E6091] shrink-0" aria-hidden="true" />
                )}
                <span>{opt.title}</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-slate-500">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Unggah Gambar & Penggeser Skala (untuk opsi image_only / qr_and_image) */}
      {signatureMethod !== 'qr_only' && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
          {uploadError && (
            <div className="rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
              {uploadError}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Thumbnail Pratinjau Langsung */}
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded border border-dashed border-slate-300 bg-white p-1">
                {imageDataUrl ? (
                  <img
                    src={imageDataUrl}
                    alt="Pratinjau Spesimen Tanda Tangan"
                    style={{ mixBlendMode: 'multiply' }}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-center text-[10px] text-slate-400">
                    Belum ada gambar
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-[#0F2942]">
                  {imageDataUrl
                    ? 'Spesimen Tanda Tangan / Stempel Aktif'
                    : 'Unggah Gambar Tanda Tangan & Stempel (PNG/JPG)'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#0F2942] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#1E6091]">
                    <Upload className="h-3 w-3" aria-hidden="true" />
                    <span>{imageDataUrl ? 'Ganti Gambar' : 'Pilih File PNG/JPG'}</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  {imageDataUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeImage(undefined)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Hapus / Ganti Gambar</span>
                    </button>
                  )}

                  {hasSavedProfileSpecimen && onRestoreProfileSpecimen && (
                    <button
                      type="button"
                      onClick={onRestoreProfileSpecimen}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F2942] hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3 w-3 text-[#1E6091]" aria-hidden="true" />
                      <span>Muat Spesimen Profil</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Slider Skala Ukuran 60%-140% */}
            <div className="w-full sm:w-48">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                <span>Ukuran Spesimen</span>
                <span className="font-mono text-[#1E6091] tabular-nums">{imageScale}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={140}
                step={5}
                value={imageScale}
                onChange={(e) => onChangeScale(Number(e.target.value))}
                className="mt-1.5 w-full accent-[#0F2942]"
              />
              <div className="flex justify-between font-mono text-[10px] text-slate-400">
                <span>60%</span>
                <span>100%</span>
                <span>140%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

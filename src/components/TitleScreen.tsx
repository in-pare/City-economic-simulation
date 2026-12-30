import React, { useState } from 'react';
import { Play, RotateCcw, MapPin, FolderOpen, Trash2 } from 'lucide-react';
import { SaveSlotMeta, formatDate, formatRpShort } from '../game/types';
import { formatSlotTime } from '../game/saves';

interface TitleScreenProps {
  slots: SaveSlotMeta[];
  activeSlotId: number;
  onLoadSlot: (slotId: number) => void;
  onNewIslandInSlot: (slotId: number, seed?: number) => void;
  onDeleteSlot: (slotId: number) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  slots,
  activeSlotId,
  onLoadSlot,
  onNewIslandInSlot,
  onDeleteSlot,
}) => {
  const [seedInput, setSeedInput] = useState('');
  const [showSeed, setShowSeed] = useState(false);
  const [showSlots, setShowSlots] = useState(false);
  const [armedDelete, setArmedDelete] = useState<number | null>(null);

  const usedSlots = slots.filter((s) => !s.empty);
  const latestSlot = slots.find((s) => s.slotId === activeSlotId && !s.empty) || usedSlots[0];
  const firstEmptySlot = slots.find((s) => s.empty)?.slotId ?? activeSlotId;

  const parsedSeed = () => {
    const num = Number(seedInput.trim());
    return num > 0 ? Math.floor(num) : undefined;
  };

  const handleDelete = (slotId: number) => {
    if (armedDelete !== slotId) {
      setArmedDelete(slotId);
      setTimeout(() => setArmedDelete((c) => (c === slotId ? null : c)), 3000);
      return;
    }
    setArmedDelete(null);
    onDeleteSlot(slotId);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 pt-[calc(env(safe-area-inset-top,0px)+16px)] pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pointer-events-none">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row items-center lg:items-end justify-between gap-4 lg:gap-8">
        <div className="pointer-events-auto bg-[#132232]/95 border border-[#2d4a69] rounded-2xl p-5 sm:p-7 max-w-md w-full shadow-2xl max-h-[86vh] overflow-y-auto game-scroll">
          {/* Bespoke SVG Emblem & Wordmark */}
          <div className="flex items-center gap-3.5 mb-3.5">
            <svg viewBox="0 0 56 56" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
              <rect x="2" y="2" width="52" height="52" rx="14" fill="#1e3a56" stroke="#3c6187" strokeWidth="2" />
              <ellipse cx="28" cy="36" rx="19" ry="11" fill="#53b1cf" />
              <ellipse cx="28" cy="33" rx="15" ry="8" fill="#f2dfa9" />
              <ellipse cx="28" cy="31.5" rx="12.5" ry="6" fill="#9fd185" />
              <rect x="19" y="18" width="9" height="14" rx="2" fill="#3875c2" stroke="#132232" strokeWidth="1.5" />
              <rect x="29" y="22" width="8" height="10" rx="2" fill="#eb7c52" stroke="#132232" strokeWidth="1.5" />
              <rect x="22" y="22" width="2.5" height="2.5" fill="#ffe074" />
              <rect x="22" y="26.5" width="2.5" height="2.5" fill="#cde8ff" />
              <circle cx="42" cy="14" r="4.5" fill="#f5b025" />
            </svg>
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-none">
                Kota Hidup
              </h1>
              <p className="text-xs font-medium text-[#9bb3cb] mt-1">
                Simulasi kota pulau &amp; ekonomi warga
              </p>
            </div>
          </div>

          <p className="text-[13px] sm:text-sm text-[#cbd8e6] leading-relaxed mb-5">
            Bangun pemukiman, kelola pajak dan suku bunga, dukung warga membuka usaha serta membeli properti dengan KPR, dan simpan beberapa kota sekaligus.
          </p>

          <div className="flex flex-col gap-2.5">
            {latestSlot ? (
              <>
                <button
                  onClick={() => onLoadSlot(latestSlot.slotId)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#f5b025] hover:bg-[#ffbe3b] active:scale-[0.98] text-[#132232] font-bold text-sm transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Lanjutkan {latestSlot.name}
                </button>
                <div className="text-[11px] text-[#9bb3cb] text-center tabular-nums">
                  {formatDate(latestSlot.month)} · {latestSlot.pop} warga · Rp{formatRpShort(latestSlot.kas)}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setShowSlots((v) => !v)}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      showSlots
                        ? 'bg-[#284766] border-[#f5b025] text-[#f5b025]'
                        : 'bg-[#1d334a] hover:bg-[#26425f] border-[#345373] text-[#e8f0f8]'
                    }`}
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Slot Simpan ({usedSlots.length}/{slots.length})
                  </button>
                  <button
                    onClick={() => onNewIslandInSlot(firstEmptySlot, parsedSeed())}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#1d334a] hover:bg-[#26425f] border border-[#345373] text-[#e8f0f8] font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Pulau Baru
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => onNewIslandInSlot(1, parsedSeed())}
                className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#f5b025] hover:bg-[#ffbe3b] active:scale-[0.98] text-[#132232] font-bold text-sm transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Mulai Bermain
              </button>
            )}
          </div>

          {/* Multi-Save Slots List */}
          {showSlots && (
            <div className="mt-4 pt-3 border-t border-[#26415e] space-y-2">
              {slots.map((slot) => (
                <div
                  key={slot.slotId}
                  className="bg-[#0e1b29] border border-[#243d57] rounded-xl p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">
                      Slot {slot.slotId}: {slot.empty ? 'Kosong' : slot.name}
                    </div>
                    {!slot.empty ? (
                      <div className="text-[10px] text-[#8ea8c2] tabular-nums truncate mt-0.5">
                        {formatDate(slot.month)} · {slot.pop} org · IPM {slot.ipm.toFixed(3)} · {formatSlotTime(slot.updatedAt)}
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#5e7894]">Siap untuk kota baru</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {slot.empty ? (
                      <button
                        onClick={() => onNewIslandInSlot(slot.slotId, parsedSeed())}
                        className="px-2.5 py-1.5 rounded-lg bg-[#26425f] hover:bg-[#315478] text-[11px] font-bold text-white cursor-pointer"
                      >
                        Buat
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => onLoadSlot(slot.slotId)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#f5b025] hover:bg-[#ffbe3b] text-[11px] font-bold text-[#132232] cursor-pointer"
                        >
                          Main
                        </button>
                        <button
                          onClick={() => handleDelete(slot.slotId)}
                          title={armedDelete === slot.slotId ? 'Klik lagi untuk hapus' : 'Hapus slot'}
                          className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            armedDelete === slot.slotId
                              ? 'bg-[#e8526f] text-white'
                              : 'bg-[#1a2f44] text-[#9bb3cb] hover:text-[#ff8fa3]'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Optional Seed Input */}
          <div className="mt-4 pt-3 border-t border-[#26415e]">
            {!showSeed ? (
              <button
                onClick={() => setShowSeed(true)}
                className="flex items-center gap-1.5 text-xs text-[#9bb3cb] hover:text-white transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Gunakan seed pulau tertentu
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Contoh: 863409"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value.replace(/[^0-9]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onNewIslandInSlot(firstEmptySlot, parsedSeed());
                  }}
                  className="flex-1 bg-[#0e1b29] border border-[#2d4a69] rounded-lg px-3 py-2 text-xs text-white placeholder-[#5d7996] outline-none focus:border-[#f5b025] tabular-nums"
                />
                <button
                  onClick={() => onNewIslandInSlot(firstEmptySlot, parsedSeed())}
                  className="px-3 py-2 rounded-lg bg-[#26425f] hover:bg-[#315478] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Buat
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Single flat control hint line */}
        <div className="bg-[#132232]/90 border border-[#2d4a69] rounded-lg px-3.5 py-2 text-[11px] sm:text-xs text-[#cbd8e6] font-medium text-center">
          <span className="hidden md:inline">Drag Geser · Scroll Zoom · Klik Periksa/Bangun · Spasi Jeda · 1–3 Kecepatan</span>
          <span className="md:hidden">Geser Peta · Cubit untuk Zoom · Ketuk Pilih/Bangun</span>
        </div>
      </div>
    </div>
  );
};

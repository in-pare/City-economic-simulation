import React, { useState } from 'react';
import {
  AlertTriangle,
  RotateCcw,
  Play,
  X,
  CheckCircle2,
  Info,
  Home,
  Save,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MISSIONS, SaveSlotMeta, ToastItem, formatDate, formatRp, formatRpShort } from '../game/types';
import { formatSlotTime } from '../game/saves';

interface MissionModalProps {
  missionIdx: number | null;
  kas: number;
  cost: number;
  onChoose: (c: 1 | 2 | 3) => void;
}

export const MissionModal: React.FC<MissionModalProps> = ({ missionIdx, kas, cost, onChoose }) => {
  if (missionIdx === null) return null;
  const def = MISSIONS[missionIdx];
  if (!def) return null;

  return (
    <div className="fixed inset-0 z-40 bg-[#08121e]/75 flex items-center justify-center p-4">
      <div className="bg-[#132232] border border-[#3a5c80] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-[#4a1e2b] px-5 py-4 flex items-center gap-3 border-b border-[#6e2c3e]">
          <AlertTriangle className="w-6 h-6 text-[#ff8fa3] shrink-0" />
          <div>
            <div className="text-[11px] font-bold text-[#ffb3c1]">Peristiwa Kota</div>
            <h2 className="font-display font-extrabold text-xl text-white leading-tight">{def.title}</h2>
          </div>
        </div>
        <div className="p-5">
          <p className="text-sm text-[#d6e2ee] leading-relaxed mb-3">{def.desc}</p>
          <p className="text-xs text-[#9bb3cb] bg-[#0e1b29] border border-[#243d57] rounded-lg px-3 py-2 mb-4 tabular-nums">
            Kas saat ini: <b className="text-[#f5b025]">{formatRp(kas)}</b>. Jika kas tidak cukup, selisihnya otomatis menjadi utang daerah.
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => onChoose(1)}
              className="w-full text-left px-4 py-3 rounded-xl bg-[#1c3d36] hover:bg-[#235248] border border-[#2e7363] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-white">Perbaiki penuh ({formatRp(cost)})</div>
              <div className="text-xs text-[#8ef0c3]">Kepuasan +8 · bonus kebahagiaan sementara</div>
            </button>
            <button
              onClick={() => onChoose(2)}
              className="w-full text-left px-4 py-3 rounded-xl bg-[#1e344b] hover:bg-[#274463] border border-[#35577a] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-white">Tambal sementara ({formatRp(Math.round(cost * 0.4))})</div>
              <div className="text-xs text-[#f5b025]">Kepuasan +2 · berisiko rusak kembali</div>
            </button>
            <button
              onClick={() => onChoose(3)}
              className="w-full text-left px-4 py-3 rounded-xl bg-[#2a1f29] hover:bg-[#3b2534] border border-[#593142] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-white">Abaikan (Gratis)</div>
              <div className="text-xs text-[#ff9bb0]">Kepuasan −8 · dampak negatif pada kota</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MenuModalProps {
  open: boolean;
  seed: number;
  activeSlotId: number;
  slots: SaveSlotMeta[];
  autoBuild: boolean;
  autoCrisis: boolean;
  muted: boolean;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleAutoBuild: (v: boolean) => void;
  onToggleAutoCrisis: (v: boolean) => void;
  onSaveToSlot: (slotId: number, name?: string) => void;
  onLoadSlot: (slotId: number) => void;
  onDeleteSlot: (slotId: number) => void;
  onNewIsland: (seed?: number) => void;
  onBackToTitle: () => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  open,
  seed,
  activeSlotId,
  slots,
  autoBuild,
  autoCrisis,
  muted,
  onClose,
  onToggleMute,
  onToggleAutoBuild,
  onToggleAutoCrisis,
  onSaveToSlot,
  onLoadSlot,
  onDeleteSlot,
  onNewIsland,
  onBackToTitle,
}) => {
  const [seedInput, setSeedInput] = useState('');
  const [slotName, setSlotName] = useState('');
  const [armed, setArmed] = useState(false);
  const [armedDelete, setArmedDelete] = useState<number | null>(null);
  const [menuTab, setMenuTab] = useState<'simpan' | 'pengaturan'>('simpan');

  if (!open) return null;

  const handleReset = () => {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 3200);
      return;
    }
    setArmed(false);
    const num = Number(seedInput.trim());
    onNewIsland(num > 0 ? Math.floor(num) : undefined);
    setSeedInput('');
    onClose();
  };

  const handleDeleteSlot = (slotId: number) => {
    if (armedDelete !== slotId) {
      setArmedDelete(slotId);
      setTimeout(() => setArmedDelete((c) => (c === slotId ? null : c)), 3000);
      return;
    }
    setArmedDelete(null);
    onDeleteSlot(slotId);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#08121e]/75 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#132232] border border-[#2f4e6e] rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0e1b29] border-b border-[#243d57] flex items-center justify-between shrink-0">
          <h2 className="font-display font-extrabold text-lg text-white">Menu Kota</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8ea8c2] hover:bg-[#1e344b] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub tabs */}
        <div className="flex gap-1 p-2 bg-[#0e1b29] border-b border-[#243d57] shrink-0">
          <button
            onClick={() => setMenuTab('simpan')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              menuTab === 'simpan' ? 'bg-[#f5b025] text-[#132232]' : 'text-[#9bb3cb] hover:text-white'
            }`}
          >
            Multi-Save (Slot {activeSlotId})
          </button>
          <button
            onClick={() => setMenuTab('pengaturan')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              menuTab === 'pengaturan' ? 'bg-[#f5b025] text-[#132232]' : 'text-[#9bb3cb] hover:text-white'
            }`}
          >
            Pengaturan &amp; Pulau
          </button>
        </div>

        <div className="p-4 overflow-y-auto game-scroll space-y-3 flex-1">
          {menuTab === 'simpan' && (
            <>
              <div className="text-xs text-[#9bb3cb] tabular-nums">
                Aktif di <b className="text-white">Slot {activeSlotId}</b> · Pulau #{seed}
              </div>

              <input
                type="text"
                maxLength={28}
                value={slotName}
                onChange={(e) => setSlotName(e.target.value)}
                placeholder="Nama kota saat menyimpan (opsional)"
                className="w-full bg-[#0e1b29] border border-[#294461] rounded-lg px-3 py-2 text-xs text-white placeholder-[#68829e] outline-none focus:border-[#f5b025]"
              />

              <div className="space-y-2">
                {slots.map((slot) => {
                  const isActive = slot.slotId === activeSlotId;
                  return (
                    <div
                      key={slot.slotId}
                      className={`rounded-xl p-3 border ${
                        isActive
                          ? 'bg-[#1b334d] border-[#f5b025]'
                          : 'bg-[#192c40] border-[#26405c]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            Slot {slot.slotId}: {slot.empty ? 'Kosong' : slot.name}
                          </div>
                          {!slot.empty ? (
                            <div className="text-[10px] text-[#9bb3cb] tabular-nums mt-0.5">
                              {formatDate(slot.month)} · {slot.pop} org · Rp{formatRpShort(slot.kas)} · IPM {slot.ipm.toFixed(3)}
                            </div>
                          ) : (
                            <div className="text-[10px] text-[#6d87a3]">Belum ada kota tersimpan</div>
                          )}
                          {!slot.empty && (
                            <div className="text-[10px] text-[#6f8ba8] mt-0.5">{formatSlotTime(slot.updatedAt)}</div>
                          )}
                        </div>
                        {isActive && (
                          <span className="text-[10px] font-bold text-[#f5b025] shrink-0">Aktif</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            onSaveToSlot(slot.slotId, slotName || undefined);
                            setSlotName('');
                          }}
                          className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-[#2db37a] hover:bg-[#38c78b] text-[#0c2118] font-bold text-[11px] cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {slot.empty ? 'Simpan' : 'Timpa'}
                        </button>
                        {!slot.empty && (
                          <>
                            <button
                              onClick={() => {
                                onLoadSlot(slot.slotId);
                                onClose();
                              }}
                              className="flex-1 py-2 rounded-lg bg-[#26425f] hover:bg-[#315478] text-white font-bold text-[11px] cursor-pointer"
                            >
                              Muat
                            </button>
                            <button
                              onClick={() => handleDeleteSlot(slot.slotId)}
                              title="Hapus slot"
                              className={`p-2 rounded-lg cursor-pointer transition-colors ${
                                armedDelete === slot.slotId
                                  ? 'bg-[#e8526f] text-white'
                                  : 'bg-[#2c1e2a] text-[#ff9bb0] hover:bg-[#472536]'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {menuTab === 'pengaturan' && (
            <>
              <div className="space-y-2.5 bg-[#192c40] border border-[#26405c] rounded-xl p-3.5">
                <button
                  onClick={onToggleMute}
                  className="w-full flex items-center justify-between text-[13px] text-[#e2ecf5] cursor-pointer py-1"
                >
                  <span>Efek suara game</span>
                  {muted ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#ff8fa3]">
                      <VolumeX className="w-4 h-4" /> Mati
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#4ade80]">
                      <Volume2 className="w-4 h-4" /> Aktif
                    </span>
                  )}
                </button>
                <div className="h-px bg-[#26405c]" />
                <label className="flex items-center justify-between text-[13px] text-[#e2ecf5] cursor-pointer">
                  <span>Pemkot membangun otomatis</span>
                  <input
                    type="checkbox"
                    checked={autoBuild}
                    onChange={(e) => onToggleAutoBuild(e.target.checked)}
                    className="accent-[#f5b025] w-4 h-4 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between text-[13px] text-[#e2ecf5] cursor-pointer">
                  <span>Krisis terjadi otomatis</span>
                  <input
                    type="checkbox"
                    checked={autoCrisis}
                    onChange={(e) => onToggleAutoCrisis(e.target.checked)}
                    className="accent-[#f5b025] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#243d57]">
                <label className="text-xs font-semibold text-[#9bb3cb] block">
                  Buat Pulau Baru di Slot {activeSlotId}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Kosongkan untuk seed acak"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-full bg-[#0e1b29] border border-[#294461] rounded-lg px-3 py-2 text-xs text-white placeholder-[#68829e] outline-none focus:border-[#f5b025] tabular-nums"
                />
                <button
                  onClick={handleReset}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                    armed
                      ? 'bg-[#e8526f] hover:bg-[#f2607d] text-white'
                      : 'bg-[#1d344c] hover:bg-[#274666] border border-[#325275] text-white'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  {armed ? 'Klik lagi untuk hapus kota ini' : 'Pulau Baru'}
                </button>
              </div>
            </>
          )}
        </div>

        <div className="p-4 pt-2 border-t border-[#243d57] flex flex-col gap-2 shrink-0 bg-[#132232]">
          <button
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#f5b025] hover:bg-[#ffbe3b] text-[#132232] font-bold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Kembali Bermain
          </button>
          <button
            onClick={() => {
              onClose();
              onBackToTitle();
            }}
            className="w-full flex items-center justify-center gap-2 py-1.5 rounded-xl text-xs font-semibold text-[#9bb3cb] hover:text-white cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            Ke Layar Judul
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  open: boolean;
  reason?: string;
  month: number;
  peakPop: number;
  ipm: number;
  gdp: number;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  reason,
  month,
  peakPop,
  ipm,
  gdp,
  onRestart,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 bg-[#08121e]/80 flex items-center justify-center p-4">
      <div className="bg-[#132232] border border-[#5e2c3e] rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center">
        <AlertTriangle className="w-10 h-10 text-[#ff7a94] mx-auto mb-3" />
        <h2 className="font-display font-extrabold text-2xl text-white mb-2">Masa Jabatan Berakhir</h2>
        <p className="text-sm text-[#cbd8e6] mb-5">{reason || 'Kota mengalami kegagalan tata kelola.'}</p>

        <div className="grid grid-cols-2 gap-2.5 text-left mb-5">
          <div className="bg-[#0e1b29] rounded-xl p-3">
            <div className="text-[10px] text-[#8ea8c2]">Durasi</div>
            <div className="text-sm font-bold text-white tabular-nums">{formatDate(month)}</div>
          </div>
          <div className="bg-[#0e1b29] rounded-xl p-3">
            <div className="text-[10px] text-[#8ea8c2]">Populasi Puncak</div>
            <div className="text-sm font-bold text-white tabular-nums">{peakPop} org</div>
          </div>
          <div className="bg-[#0e1b29] rounded-xl p-3">
            <div className="text-[10px] text-[#8ea8c2]">IPM Akhir</div>
            <div className="text-sm font-bold text-[#f5b025] tabular-nums">{ipm.toFixed(3)}</div>
          </div>
          <div className="bg-[#0e1b29] rounded-xl p-3">
            <div className="text-[10px] text-[#8ea8c2]">PDB / Bulan</div>
            <div className="text-sm font-bold text-white tabular-nums">{formatRp(gdp)}</div>
          </div>
        </div>

        <button
          onClick={onRestart}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#f5b025] hover:bg-[#ffbe3b] text-[#132232] font-bold text-sm cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Mulai Pulau Baru
        </button>
      </div>
    </div>
  );
};

export const ToastStack: React.FC<{ toasts: ToastItem[] }> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-[calc(env(safe-area-inset-top,0px)+54px)] md:top-[58px] right-2.5 md:right-3 z-30 flex flex-col items-end gap-1.5 w-[min(78vw,320px)] pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border shadow-lg text-[12px] font-semibold ${
            t.tone === 'warn'
              ? 'bg-[#421a26] border-[#782e43] text-[#ffd6de]'
              : t.tone === 'good'
              ? 'bg-[#14382c] border-[#286e56] text-[#c7f9e3]'
              : 'bg-[#132232] border-[#325275] text-[#f0f5fa]'
          }`}
        >
          {t.tone === 'warn' ? (
            <AlertTriangle className="w-4 h-4 text-[#ff7a94] shrink-0" />
          ) : t.tone === 'good' ? (
            <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#5bb9d6] shrink-0" />
          )}
          <span className="leading-snug">{t.text}</span>
        </div>
      ))}
    </div>
  );
};

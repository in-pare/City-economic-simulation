import React from 'react';
import {
  Wallet,
  Landmark,
  Users,
  Smile,
  Wheat,
  TrendingUp,
  Sun,
  Moon,
  Pause,
  Play,
  AlertTriangle,
  ThumbsUp,
} from 'lucide-react';
import { CRISES, CashDeltaItem, CrisisKey, DrawerTab, formatDate, formatRp, formatRpShort } from '../game/types';

interface TopBarProps {
  seed: number;
  month: number;
  isNight: boolean;
  kas: number;
  cashDeltas: CashDeltaItem[];
  debt: number;
  debtLimit: number;
  pop: number;
  hap: number;
  sat: number;
  food: number;
  infl: number;
  crisis: 0 | CrisisKey;
  speed: number;
  onSetSpeed: (s: number) => void;
  onOpenMenu: () => void;
  onOpenDrawer: (tab: DrawerTab) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  seed,
  month,
  isNight,
  kas,
  cashDeltas,
  debt,
  debtLimit,
  pop,
  hap,
  sat,
  food,
  infl,
  crisis,
  speed,
  onSetSpeed,
  onOpenMenu,
  onOpenDrawer,
}) => {
  const debtRatio = debtLimit > 0 ? debt / debtLimit : 0;
  const foodPct = Math.round(food * 100);
  const crisisInfo = crisis ? CRISES[crisis] : null;

  const cycleMobileSpeed = () => {
    const order = [0, 1, 4, 16];
    const idx = order.indexOf(speed);
    onSetSpeed(order[(idx + 1) % order.length]);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-20 pt-[env(safe-area-inset-top,0px)] bg-[#132232] border-b border-[#294461] shadow-md">
      <div className="h-12 md:h-13 px-2 md:px-3 flex items-center justify-between gap-1.5 md:gap-2">
        {/* Zone 1: Brand / Profile (sole trigger for Menu, Simpan & Pengaturan) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onOpenMenu}
            title="Menu, Simpan & Pengaturan"
            className="flex items-center gap-2 px-1.5 md:px-2 py-1.5 rounded-lg hover:bg-[#1e344b] transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
              <rect x="1" y="1" width="26" height="26" rx="7" fill="#1e3a56" stroke="#3c6187" strokeWidth="1.5" />
              <ellipse cx="14" cy="18.5" rx="9" ry="5" fill="#9fd185" />
              <rect x="9" y="9" width="5" height="8" rx="1" fill="#3875c2" />
              <rect x="15" y="11" width="4.5" height="6" rx="1" fill="#eb7c52" />
              <circle cx="21" cy="7" r="2.2" fill="#f5b025" />
            </svg>
            <span className="font-display font-extrabold text-[15px] tracking-tight text-white whitespace-nowrap hidden sm:inline">
              Kota Hidup
            </span>
          </button>
          <div className="h-5 w-px bg-[#26405c] hidden md:block" />
          <span className="text-[11px] font-medium text-[#8ea8c2] tabular-nums hidden xl:inline whitespace-nowrap">
            #{seed}
          </span>
        </div>

        {/* Zone 2: Compartmentalized Live Resource Readouts */}
        <div className="flex items-center gap-0.5 min-w-0">
          {/* Kas pinned outside overflow-x-auto so floating delta popups are never clipped */}
          <div className="relative shrink-0">
            <button
              onClick={() => onOpenDrawer('ekonomi')}
              className="flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
              title="Kas Kota"
            >
              <Wallet className="w-3.5 h-3.5 text-[#f5b025]" />
              <span className="text-[12px] font-bold text-white tabular-nums whitespace-nowrap md:hidden">
                {formatRpShort(kas)}
              </span>
              <span className="text-[12px] font-bold text-white tabular-nums whitespace-nowrap hidden md:inline">
                {formatRp(kas)}
              </span>
            </button>

            {/* Brief tiny floating kas delta popups */}
            <div className="pointer-events-none absolute left-1/2 top-full w-0 h-0 z-30">
              {cashDeltas.map((d, idx) => {
                const pos = d.amount > 0;
                const formatted = Math.abs(d.amount).toLocaleString('id-ID', {
                  maximumFractionDigits: Math.abs(d.amount) >= 10 ? 0 : 1,
                });
                return (
                  <span
                    key={d.id}
                    style={{ marginTop: `${idx * 13}px` }}
                    className={`kas-delta-pop absolute left-0 top-0 whitespace-nowrap text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md shadow-md border ${
                      pos
                        ? 'bg-[#0f2e22] border-[#246b4c] text-[#4ade80]'
                        : 'bg-[#361520] border-[#6e2438] text-[#ff8fa3]'
                    }`}
                  >
                    {pos ? `+Rp${formatted} jt` : `−Rp${formatted} jt`}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar min-w-0">
            <div className="h-4 w-px bg-[#243d57] shrink-0 hidden md:block" />

          <button
            onClick={() => onOpenDrawer('kebijakan')}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
            title={`Utang kota (batas aman ${formatRp(debtLimit)})`}
          >
            <Landmark className={`w-3.5 h-3.5 ${debtRatio > 0.8 ? 'text-[#e8526f]' : 'text-[#8ea8c2]'}`} />
            <span className={`text-[12px] font-semibold tabular-nums whitespace-nowrap ${debtRatio > 0.8 ? 'text-[#ff8fa3]' : 'text-[#cbd8e6]'}`}>
              {formatRp(debt)}
            </span>
          </button>

          <div className="h-4 w-px bg-[#243d57] shrink-0" />

          <button
            onClick={() => onOpenDrawer('warga')}
            className="flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
            title="Jumlah warga"
          >
            <Users className="w-3.5 h-3.5 text-[#5bb9d6]" />
            <span className="text-[12px] font-bold text-white tabular-nums whitespace-nowrap">{pop}</span>
          </button>

          <div className="h-4 w-px bg-[#243d57] shrink-0 hidden sm:block" />

          <button
            onClick={() => onOpenDrawer('ekonomi')}
            className="flex items-center gap-1 px-1.5 md:px-2.5 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
            title="Rata-rata kebahagiaan warga"
          >
            <Smile className={`w-3.5 h-3.5 ${hap < 45 ? 'text-[#e8526f]' : hap < 65 ? 'text-[#f5b025]' : 'text-[#2db37a]'}`} />
            <span className="text-[11px] md:text-[12px] font-semibold text-white tabular-nums whitespace-nowrap">
              {Math.round(hap)}%
            </span>
          </button>

          <button
            onClick={() => onOpenDrawer('kebijakan')}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
            title="Kepuasan warga terhadap wali kota"
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${sat < 40 ? 'text-[#e8526f]' : sat < 60 ? 'text-[#f5b025]' : 'text-[#2db37a]'}`} />
            <span className="text-[12px] font-semibold text-white tabular-nums whitespace-nowrap">{Math.round(sat)}%</span>
          </button>

          <div className="h-4 w-px bg-[#243d57] shrink-0 hidden lg:block" />

          <button
            onClick={() => onOpenDrawer('ekonomi')}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
            title="Ketahanan pangan kota"
          >
            <Wheat className={`w-3.5 h-3.5 ${foodPct < 95 ? 'text-[#e8526f]' : 'text-[#9fd185]'}`} />
            <span className={`text-[12px] font-semibold tabular-nums whitespace-nowrap ${foodPct < 95 ? 'text-[#ff8fa3]' : 'text-[#d9e5f0]'}`}>
              {foodPct}%
            </span>
          </button>

          <button
            onClick={() => onOpenDrawer('ekonomi')}
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-[#1e344b] transition-colors cursor-pointer shrink-0"
            title="Inflasi tahunan"
          >
            <TrendingUp className={`w-3.5 h-3.5 ${infl > 7 ? 'text-[#e8526f]' : 'text-[#8ea8c2]'}`} />
            <span className={`text-[12px] font-semibold tabular-nums whitespace-nowrap ${infl > 7 ? 'text-[#ff8fa3]' : 'text-[#d9e5f0]'}`}>
              {infl.toFixed(1)}%
            </span>
          </button>
          </div>
        </div>

        {/* Zone 3: Date, Speed Controls & Audio */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 text-[11px] md:text-[12px] font-semibold text-[#e2ecf5] tabular-nums whitespace-nowrap">
            {isNight ? (
              <Moon className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#a8c4ff]" />
            ) : (
              <Sun className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#f5b025]" />
            )}
            <span className="hidden md:inline">{formatDate(month)}</span>
            <span className="md:hidden">T{1 + ((month / 12) | 0)}·B{(month % 12) + 1}</span>
          </div>

          {/* Mobile single tap speed cycle button */}
          <button
            onClick={cycleMobileSpeed}
            title="Ubah kecepatan simulasi"
            className={`md:hidden flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer tabular-nums min-w-[44px] justify-center ${
              speed === 0 ? 'bg-[#e8526f] text-white' : 'bg-[#f5b025] text-[#132232]'
            }`}
          >
            {speed === 0 ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <>
                <Play className="w-2.5 h-2.5 fill-current" />
                {speed}×
              </>
            )}
          </button>

          {/* Desktop Speed segmented bar */}
          <div className="hidden md:flex items-center bg-[#0d1824] border border-[#26405c] rounded-lg p-0.5">
            {[
              { v: 0, label: 'Jeda', icon: true },
              { v: 1, label: '1×' },
              { v: 4, label: '4×' },
              { v: 16, label: '16×' },
            ].map((opt) => {
              const active = speed === opt.v;
              return (
                <button
                  key={opt.v}
                  onClick={() => onSetSpeed(opt.v)}
                  aria-pressed={active}
                  title={opt.v === 0 ? 'Jeda (Spasi)' : `Kecepatan ${opt.label}`}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center min-w-[28px] tabular-nums ${
                    active
                      ? opt.v === 0
                        ? 'bg-[#e8526f] text-white'
                        : 'bg-[#f5b025] text-[#132232]'
                      : 'text-[#8ea8c2] hover:text-white'
                  }`}
                >
                  {opt.icon ? <Pause className="w-3 h-3 fill-current" /> : opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </header>

      {/* Active Event Floating Badge below header (left side, opposite right-side notifications) */}
      {crisisInfo && (
        <button
          onClick={() => onOpenDrawer('kebijakan')}
          title={crisisInfo.desc}
          className={`fixed top-[calc(env(safe-area-inset-top,0px)+54px)] md:top-[58px] left-2.5 md:left-3 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border shadow-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
            crisisInfo.severity === 'good'
              ? 'bg-[#133329] border-[#26634f] text-[#6ce8b2]'
              : 'bg-[#3b1521] border-[#6e2438] text-[#ff9bb0]'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{crisisInfo.label}</span>
        </button>
      )}
    </>
  );
};

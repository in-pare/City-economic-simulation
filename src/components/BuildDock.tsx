import React, { useEffect, useRef, useState } from 'react';
import {
  Hammer,
  BarChart3,
  Users,
  Eye,
  UserPlus,
  Trash2,
  X,
  Map as MapIcon,
  Smile,
  Building2,
  Moon,
  LocateFixed,
  Check,
  Repeat,
  Activity,
} from 'lucide-react';
import {
  BUILD_CATEGORIES,
  BUILDINGS,
  BuildCategory,
  CityState,
  CityStats,
  DrawerTab,
  MapOverlayMode,
  PopupHub,
  ToolMode,
  countHouseholdsInTile,
} from '../game/types';
import { BuildingIcon } from './BuildingIcon';

export const UNIFIED_POPUP_CLASS =
  'fixed z-25 bg-[#132232] border border-[#325275] rounded-2xl shadow-2xl flex flex-col overflow-hidden ' +
  'left-2 right-2 bottom-[calc(env(safe-area-inset-bottom,0px)+68px)] h-[74vh] max-h-[calc(100vh-132px)] ' +
  'md:left-1/2 md:-translate-x-1/2 md:right-auto md:bottom-[72px] md:w-[460px] md:h-[640px] md:max-h-[calc(100vh-140px)]';

export interface CityNeedItem {
  id: string;
  label: string;
  detail: string;
  status: 'ok' | 'warn' | 'urgent';
  category?: BuildCategory;
}

export function computeCityNeeds(W: CityState, stats: CityStats): CityNeedItem[] {
  const pop = W.a.length;
  const homeCap = W.b.reduce((s, t) => (t === 'R' ? s + BUILDINGS.R.capacity : t === 'N' ? s + BUILDINGS.N.capacity : s), 0);
  const households = W.b.reduce((s, t, idx) => (t === 'R' || t === 'N' ? s + countHouseholdsInTile(idx, W.a) : s), 0);
  const homePct = homeCap > 0 ? Math.round((households / homeCap) * 100) : 100;
  const foodPct = Math.round(W.food * 100);
  const kids = W.a.filter((p) => p.age < 18).length;
  const schools = W.b.filter((t) => t === 'S').length;
  const hospitals = W.b.filter((t) => t === 'H').length;
  const banks = W.b.filter((t) => t === 'B').length;
  const terminals = W.b.filter((t) => t === 'T').length;
  const macetPct = Math.round(stats.macet * 100);

  return [
    {
      id: 'hunian',
      label: 'Hunian (KK)',
      detail: `${households}/${homeCap} rumah`,
      status: homePct >= 95 ? 'urgent' : homePct >= 82 ? 'warn' : 'ok',
      category: 'hunian',
    },
    {
      id: 'pangan',
      label: 'Pangan',
      detail: `${foodPct}%`,
      status: foodPct < 100 ? 'urgent' : foodPct < 115 ? 'warn' : 'ok',
      category: 'pangan',
    },
    {
      id: 'kerja',
      label: 'Kerja',
      detail: stats.nj > 0 ? `${stats.nj} nganggur` : 'Aman',
      status: stats.nj >= 5 ? 'urgent' : stats.nj >= 2 ? 'warn' : 'ok',
      category: 'kerja',
    },
    {
      id: 'sekolah',
      label: 'Sekolah',
      detail: schools === 0 ? `${kids} anak` : `${kids}/${schools * 25}`,
      status: schools === 0 && kids >= 3 ? 'urgent' : kids > schools * 25 ? 'warn' : 'ok',
      category: 'publik',
    },
    {
      id: 'rs',
      label: 'RS',
      detail: hospitals === 0 ? '0 unit' : `${pop}/${hospitals * 60}`,
      status: hospitals === 0 && pop >= 25 ? 'urgent' : pop > hospitals * 60 ? 'warn' : 'ok',
      category: 'publik',
    },
    {
      id: 'transport',
      label: 'Bus / Bank',
      detail: banks === 0 ? '0 Bank' : `Macet ${macetPct}%`,
      status: macetPct >= 40 && terminals === 0 ? 'urgent' : banks === 0 || macetPct >= 30 ? 'warn' : 'ok',
      category: banks === 0 ? 'kerja' : 'publik',
    },
  ];
}

interface BuildDockProps {
  tool: ToolMode;
  kas: number;
  W: CityState;
  stats: CityStats;
  drawerTab: DrawerTab;
  overlay: MapOverlayMode;
  enableNightCycle: boolean;
  lockBuildMode: boolean;
  onToggleLockBuildMode: () => void;
  onSelectTool: (t: ToolMode) => void;
  onOpenHub: (hub: Exclude<PopupHub, null>) => void;
  onClosePopup: () => void;
  onChangeOverlay: (mode: MapOverlayMode) => void;
  onToggleNightCycle: (val: boolean) => void;
  onFocusCenter: () => void;
}

const VIEW_MODES: { id: MapOverlayMode; label: string; icon: React.ReactNode; activeColor: string }[] = [
  {
    id: 'normal',
    label: 'Normal',
    icon: <MapIcon className="w-4 h-4" />,
    activeColor: 'text-[#5bb9d6]',
  },
  {
    id: 'bahagia',
    label: 'Kebahagiaan',
    icon: <Smile className="w-4 h-4" />,
    activeColor: 'text-[#4ade80]',
  },
  {
    id: 'properti',
    label: 'Pemkot & Properti',
    icon: <Building2 className="w-4 h-4" />,
    activeColor: 'text-[#f5b025]',
  },
];

export const BuildDock: React.FC<BuildDockProps> = ({
  tool,
  kas,
  W,
  stats,
  drawerTab,
  overlay,
  enableNightCycle,
  lockBuildMode,
  onToggleLockBuildMode,
  onSelectTool,
  onOpenHub,
  onClosePopup,
  onChangeOverlay,
  onToggleNightCycle,
  onFocusCenter,
}) => {
  const [category, setCategory] = useState<BuildCategory>('hunian');
  const [viewOpen, setViewOpen] = useState(false);
  const [needsOpen, setNeedsOpen] = useState(false);
  const viewWrapRef = useRef<HTMLDivElement | null>(null);
  const needsWrapRef = useRef<HTMLDivElement | null>(null);

  const activeCat = BUILD_CATEGORIES.find((c) => c.id === category) || BUILD_CATEGORIES[0];
  const needs = computeCityNeeds(W, stats);
  const urgentCount = needs.filter((n) => n.status === 'urgent').length;
  const warnCount = needs.filter((n) => n.status === 'warn').length;

  useEffect(() => {
    if (!viewOpen && !needsOpen) return;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (viewOpen && viewWrapRef.current && !viewWrapRef.current.contains(target)) {
        setViewOpen(false);
      }
      if (needsOpen && needsWrapRef.current && !needsWrapRef.current.contains(target)) {
        setNeedsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewOpen(false);
        setNeedsOpen(false);
      }
    };
    window.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [viewOpen, needsOpen]);

  const bangunActive = drawerTab === 'bangun';
  const ecoActive = drawerTab === 'ekonomi' || drawerTab === 'kebijakan' || drawerTab === 'properti';
  const kotaActive = drawerTab === 'warga' || drawerTab === 'usaha' || drawerTab === 'jurnal';

  const activeToolDef = tool !== '' && tool !== '+' && tool !== 'x' ? BUILDINGS[tool] : null;

  const pickToolAndClose = (nextTool: ToolMode) => {
    onSelectTool(nextTool);
    if (nextTool !== '') {
      onClosePopup();
    }
  };

  const statusColor =
    urgentCount > 0 ? 'bg-[#e8526f]' : warnCount > 0 ? 'bg-[#f5b025]' : 'bg-[#2db37a]';

  return (
    <>
      {/* Fixed-Size Bangun Popup (identical size & position as Ekonomi and Kota popups) */}
      {bangunActive && (
        <div className={UNIFIED_POPUP_CLASS}>
          <div className="flex flex-col bg-[#0e1b29] border-b border-[#243d57] shrink-0">
            <div className="md:hidden w-10 h-1 bg-[#2f4b69] rounded-full mx-auto mt-2" />
            <div className="flex items-center justify-between px-4 py-2.5">
              <h2 className="font-display font-extrabold text-[16px] text-white leading-tight">Bangun</h2>
              <button
                onClick={onClosePopup}
                className="p-1.5 rounded-lg text-[#8ea8c2] hover:bg-[#1e344b] hover:text-white cursor-pointer"
                title="Tutup popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 px-3 pb-2.5">
              {BUILD_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                const hasActiveTool = cat.items.includes(tool as never);
                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#f5b025] text-[#132232]'
                        : hasActiveTool
                        ? 'bg-[#243d57] text-[#f5b025]'
                        : 'bg-[#182b3f] text-[#9bb3cb] hover:bg-[#223a54] hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto game-scroll p-3.5 md:p-4 space-y-3">
            {/* Quick city tools */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => pickToolAndClose(tool === '+' ? '' : '+')}
                aria-pressed={tool === '+'}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[12px] font-bold border transition-colors cursor-pointer ${
                  tool === '+'
                    ? 'bg-[#2db37a] border-[#38c78b] text-[#0c2118]'
                    : 'bg-[#192c40] border-[#28435f] text-[#cbd8e6] hover:bg-[#213952] hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Warga</span>
              </button>

              <button
                onClick={() => pickToolAndClose(tool === 'x' ? '' : 'x')}
                aria-pressed={tool === 'x'}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[12px] font-bold border transition-colors cursor-pointer ${
                  tool === 'x'
                    ? 'bg-[#e8526f] border-[#ff708c] text-white'
                    : 'bg-[#192c40] border-[#28435f] text-[#cbd8e6] hover:bg-[#213952] hover:text-white'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>Gusur</span>
              </button>
            </div>

            {/* Category Building Cards */}
            <div className="grid grid-cols-2 gap-2">
              {activeCat.items.map((code) => {
                const def = BUILDINGS[code];
                const selected = tool === code;
                const affordable = kas >= def.cost;
                return (
                  <button
                    key={code}
                    onClick={() => pickToolAndClose(selected ? '' : code)}
                    aria-pressed={selected}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#24405c] border-[#f5b025]'
                        : affordable
                        ? 'bg-[#192c40] border-[#28435f] hover:bg-[#213952] hover:border-[#3d628a]'
                        : 'bg-[#162535] border-[#23374d] opacity-65 hover:opacity-90'
                    }`}
                  >
                    <BuildingIcon code={code} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-white leading-tight truncate">{def.name}</div>
                      <div className={`text-[11px] font-bold tabular-nums mt-0.5 ${affordable ? 'text-[#f5b025]' : 'text-[#ff7a94]'}`}>
                        Rp{def.cost} jt
                      </div>
                      <div className="text-[10px] font-semibold text-[#8ea8c2] tabular-nums mt-0.5">
                        {def.shortDesc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Standalone Floating Icon-Only "Kebutuhan" Button & Popover (left side) */}
      {!drawerTab && (
        <div
          ref={needsWrapRef}
          className="fixed left-2.5 md:left-3 bottom-[calc(env(safe-area-inset-bottom,0px)+68px)] md:bottom-3 z-20 flex flex-col items-start gap-2 pointer-events-none"
        >
          {needsOpen && (
            <div className="pointer-events-auto w-[290px] max-w-[calc(100vw-20px)] bg-[#132232] border border-[#325275] rounded-2xl shadow-2xl p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-bold text-white">Kebutuhan &amp; Kapasitas</span>
                <button
                  onClick={() => setNeedsOpen(false)}
                  className="p-1 rounded-md text-[#8ea8c2] hover:bg-[#1e344b] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {needs.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      if (n.category) setCategory(n.category);
                      setNeedsOpen(false);
                      onOpenHub('bangun');
                    }}
                    className={`px-2 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      n.status === 'urgent'
                        ? 'bg-[#361520] border-[#78273e]'
                        : n.status === 'warn'
                        ? 'bg-[#332712] border-[#6e521f]'
                        : 'bg-[#162738] border-[#253f59]'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold leading-tight ${
                        n.status === 'urgent'
                          ? 'text-[#ff9bb0]'
                          : n.status === 'warn'
                          ? 'text-[#ffd980]'
                          : 'text-[#8fd9b6]'
                      }`}
                    >
                      {n.label}
                    </div>
                    <div className="text-[10px] text-[#e2ecf5] tabular-nums truncate mt-0.5">{n.detail}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tool === '' && (
            <button
              onClick={() => setNeedsOpen((v) => !v)}
              aria-expanded={needsOpen}
              title="Kebutuhan & Kapasitas Kota"
              aria-label="Kebutuhan & Kapasitas Kota"
              className="pointer-events-auto relative w-10 h-10 md:w-11 md:h-11 rounded-xl bg-[#132232] border border-[#2b4663] hover:border-[#4b729c] flex items-center justify-center text-[#5bb9d6] shadow-lg transition-colors cursor-pointer"
            >
              <Activity className="w-4.5 h-4.5 md:w-5 md:h-5" />
              <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-[#132232] ${statusColor}`} />
            </button>
          )}
        </div>
      )}

      {/* Active Placement Chip (auto-exits after 1 placement unless 'Beruntun' is toggled on) */}
      {tool !== '' && !bangunActive && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(env(safe-area-inset-bottom,0px)+68px)] md:bottom-[72px] z-20 flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-xl bg-[#132232] border border-[#f5b025] shadow-xl max-w-[calc(100vw-16px)]">
          {activeToolDef && <BuildingIcon code={activeToolDef.code} className="w-5 h-5 shrink-0" />}
          {tool === '+' && <UserPlus className="w-4 h-4 text-[#4ade80] shrink-0" />}
          {tool === 'x' && <Trash2 className="w-4 h-4 text-[#ff7a94] shrink-0" />}
          <span className="text-[11px] md:text-[12px] font-bold text-white whitespace-nowrap tabular-nums truncate">
            {activeToolDef
              ? `${activeToolDef.name} (Rp${activeToolDef.cost} jt)`
              : tool === '+'
              ? 'Tambah Warga'
              : 'Gusur Bangunan'}
          </span>
          <button
            onClick={onToggleLockBuildMode}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer whitespace-nowrap border transition-colors ${
              lockBuildMode
                ? 'bg-[#214536] border-[#2db37a] text-[#8ef0c3]'
                : 'bg-[#192c40] border-[#2b4663] text-[#9bb3cb] hover:text-white'
            }`}
          >
            <Repeat className="w-3 h-3" />
            <span>{lockBuildMode ? 'Beruntun' : '1×'}</span>
          </button>
          <button
            onClick={() => onSelectTool('')}
            className="px-2 py-1 rounded-lg bg-[#243d57] hover:bg-[#315070] text-[11px] font-bold text-[#ffd980] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
        </div>
      )}

      {/* Clean Minimal 4-Button Footer Bar */}
      <div className="fixed bottom-2 md:bottom-3 left-1/2 -translate-x-1/2 z-20 pb-[env(safe-area-inset-bottom,0px)] md:pb-0">
        <div className="flex items-center gap-1 p-1.5 bg-[#132232] border border-[#2b4663] rounded-2xl shadow-2xl">
          <button
            onClick={() => {
              setViewOpen(false);
              setNeedsOpen(false);
              onOpenHub('bangun');
            }}
            aria-pressed={bangunActive}
            className={`flex items-center gap-1.5 px-3.5 md:px-4 py-2.5 md:py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              bangunActive
                ? 'bg-[#f5b025] text-[#132232]'
                : tool !== ''
                ? 'bg-[#253f59] text-[#ffd980]'
                : 'text-[#cbd8e6] hover:bg-[#1d344c] hover:text-white'
            }`}
          >
            <Hammer className="w-4 h-4 shrink-0" />
            <span>Bangun</span>
          </button>

          <button
            onClick={() => {
              setViewOpen(false);
              setNeedsOpen(false);
              onOpenHub('ekonomi');
            }}
            aria-pressed={ecoActive}
            className={`flex items-center gap-1.5 px-3.5 md:px-4 py-2.5 md:py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              ecoActive ? 'bg-[#f5b025] text-[#132232]' : 'text-[#cbd8e6] hover:bg-[#1d344c] hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Ekonomi</span>
          </button>

          <button
            onClick={() => {
              setViewOpen(false);
              setNeedsOpen(false);
              onOpenHub('kota');
            }}
            aria-pressed={kotaActive}
            className={`flex items-center gap-1.5 px-3.5 md:px-4 py-2.5 md:py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              kotaActive ? 'bg-[#f5b025] text-[#132232]' : 'text-[#cbd8e6] hover:bg-[#1d344c] hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Kota</span>
          </button>

          <div ref={viewWrapRef} className="relative">
            {viewOpen && (
              <div className="absolute right-0 bottom-full mb-2.5 w-52 bg-[#132232] border border-[#345475] rounded-2xl shadow-2xl p-2 space-y-1">
                {VIEW_MODES.map((m) => {
                  const active = overlay === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        onChangeOverlay(m.id);
                        setViewOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#1f3954] text-white' : 'text-[#cbd8e6] hover:bg-[#192c40]'
                      }`}
                    >
                      <span className={active ? m.activeColor : 'text-[#8ea8c2]'}>{m.icon}</span>
                      <div className="flex-1 text-xs font-bold leading-tight">{m.label}</div>
                      {active && <Check className="w-3.5 h-3.5 text-[#f5b025] shrink-0" />}
                    </button>
                  );
                })}

                <div className="h-px bg-[#243d57] my-1" />

                <button
                  onClick={() => onToggleNightCycle(!enableNightCycle)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#cbd8e6] hover:bg-[#192c40] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Moon className={`w-3.5 h-3.5 ${enableNightCycle ? 'text-[#a8c4ff]' : 'text-[#6c839b]'}`} />
                    Siklus Malam
                  </span>
                  <span className={`text-[10px] font-bold ${enableNightCycle ? 'text-[#4ade80]' : 'text-[#8ea8c2]'}`}>
                    {enableNightCycle ? 'Aktif' : 'Mati'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    onFocusCenter();
                    setViewOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#cbd8e6] hover:bg-[#192c40] cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5 text-[#f5b025]" />
                  Pusat Kota
                </button>
              </div>
            )}

            <button
              onClick={() => {
                setNeedsOpen(false);
                setViewOpen((v) => !v);
              }}
              aria-expanded={viewOpen}
              className={`flex items-center gap-1.5 px-3.5 md:px-4 py-2.5 md:py-2 rounded-xl text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                viewOpen || overlay !== 'normal'
                  ? overlay === 'bahagia'
                    ? 'bg-[#16362c] text-[#8ef0c3]'
                    : overlay === 'properti'
                    ? 'bg-[#362b14] text-[#ffd980]'
                    : 'bg-[#253f59] text-white'
                  : 'text-[#cbd8e6] hover:bg-[#1d344c] hover:text-white'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>View</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

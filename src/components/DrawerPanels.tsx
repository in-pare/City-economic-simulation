import React, { useState } from 'react';
import {
  Users,
  BarChart3,
  SlidersHorizontal,
  Store,
  ScrollText,
  Building2,
  X,
  Search,
  AlertTriangle,
  Gift,
  ArrowUpRight,
} from 'lucide-react';
import {
  BUILDINGS,
  CRISES,
  CityState,
  CityStats,
  CrisisKey,
  DrawerTab,
  EDU_LABELS,
  JOBS,
  OWNER_JOB_ID,
  POLICY_GROUPS,
  PolicyKey,
  countHouseholdsInTile,
  formatRp,
} from '../game/types';
import { BuildingIcon } from './BuildingIcon';
import { UNIFIED_POPUP_CLASS } from './BuildDock';

interface DrawerPanelsProps {
  activeTab: DrawerTab;
  W: CityState;
  stats: CityStats;
  getPay: (id: number) => number;
  onChangeTab: (tab: DrawerTab) => void;
  onSelectCitizen: (id: number) => void;
  onFocusTile: (tileIdx: number) => void;
  onPolicyChange: (key: PolicyKey, val: number) => void;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (amount: number) => void;
  onTriggerCrisis: (k: CrisisKey) => void;
  onTriggerBansos: () => void;
  onToggleAutoBuild: (val: boolean) => void;
  onToggleAutoCrisis: (val: boolean) => void;
}

export const RAIL_ITEMS: { id: Exclude<DrawerTab, null>; label: string; icon: React.ReactNode }[] = [
  { id: 'warga', label: 'Warga', icon: <Users className="w-4 h-4" /> },
  { id: 'ekonomi', label: 'Ekonomi', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'properti', label: 'Properti', icon: <Building2 className="w-4 h-4" /> },
  { id: 'kebijakan', label: 'Kebijakan', icon: <SlidersHorizontal className="w-4 h-4" /> },
  { id: 'usaha', label: 'Usaha', icon: <Store className="w-4 h-4" /> },
  { id: 'jurnal', label: 'Jurnal', icon: <ScrollText className="w-4 h-4" /> },
];

const ECO_HUB_TABS: { id: Exclude<DrawerTab, null>; label: string }[] = [
  { id: 'ekonomi', label: 'Indeks Ekonomi' },
  { id: 'kebijakan', label: 'Kebijakan' },
  { id: 'properti', label: 'Properti & KPR' },
];

const KOTA_HUB_TABS: { id: Exclude<DrawerTab, null>; label: string }[] = [
  { id: 'warga', label: 'Warga' },
  { id: 'usaha', label: 'Usaha' },
  { id: 'jurnal', label: 'Jurnal' },
];

const isEcoHub = (tab: DrawerTab) => tab === 'ekonomi' || tab === 'kebijakan' || tab === 'properti';
const isKotaHub = (tab: DrawerTab) => tab === 'warga' || tab === 'usaha' || tab === 'jurnal';

const StatBar: React.FC<{ label: string; value: number; display: string; color?: string }> = ({
  label,
  value,
  display,
  color = '#f5b025',
}) => (
  <div className="py-1">
    <div className="flex justify-between text-[12px] mb-1">
      <span className="text-[#9bb3cb]">{label}</span>
      <span className="font-bold text-white tabular-nums">{display}</span>
    </div>
    <div className="h-2 bg-[#0e1b29] rounded-full overflow-hidden">
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
      />
    </div>
  </div>
);

const SparkChart: React.FC<{ title: string; values: number[]; decimals?: number; color?: string; suffix?: string }> = ({
  title,
  values,
  decimals = 1,
  color = '#f5b025',
  suffix = '',
}) => {
  const lo = values.length ? Math.min(0, ...values) : 0;
  const hi = values.length ? Math.max(lo + 0.01, ...values) : 1;
  const latest = values.length ? values[values.length - 1] : 0;
  const pts = values.map((v, i) => {
    const x = values.length > 1 ? (i / (values.length - 1)) * 220 : 110;
    const y = 54 - ((v - lo) / (hi - lo)) * 48;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPts = pts.length > 1 ? `0,58 ${pts.join(' ')} 220,58` : '';

  return (
    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3">
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[12px] font-semibold text-[#cbd8e6]">{title}</span>
        <span className="text-[14px] font-bold text-white tabular-nums">
          {latest.toFixed(decimals)}
          {suffix}
        </span>
      </div>
      <svg viewBox="0 0 220 60" className="w-full h-16 overflow-visible">
        {areaPts && <polygon points={areaPts} fill={color} fillOpacity="0.16" />}
        {pts.length > 1 && <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" points={pts.join(' ')} />}
      </svg>
      <div className="flex justify-between text-[10px] text-[#7e98b3] tabular-nums mt-1">
        <span>Min {lo.toFixed(decimals)}</span>
        <span>Maks {hi.toFixed(decimals)}</span>
      </div>
    </div>
  );
};

export const DrawerPanels: React.FC<DrawerPanelsProps> = ({
  activeTab,
  W,
  stats,
  getPay,
  onChangeTab,
  onSelectCitizen,
  onFocusTile,
  onPolicyChange,
  onTakeLoan,
  onRepayLoan,
  onTriggerCrisis,
  onTriggerBansos,
  onToggleAutoBuild,
  onToggleAutoCrisis,
}) => {
  const [search, setSearch] = useState('');
  const [citizenFilter, setCitizenFilter] = useState<'semua' | 'kerja' | 'nganggur' | 'kredit' | 'pengusaha'>('semua');
  const [ecoSubTab, setEcoSubTab] = useState<'ringkasan' | 'fiskal' | 'sosial' | 'grafik'>('ringkasan');
  const [propSubTab, setPropSubTab] = useState<'pasar' | 'kredit'>('pasar');
  const [polSubTab, setPolSubTab] = useState<'ekonomi' | 'publik' | 'pinjaman' | 'peristiwa'>('ekonomi');
  const [logFilter, setLogFilter] = useState<'semua' | 'ekonomi' | 'properti' | 'krisis' | 'warga'>('semua');

  const hdiLabel =
    stats.ipm >= 0.8 ? 'Sangat tinggi' : stats.ipm >= 0.7 ? 'Tinggi' : stats.ipm >= 0.55 ? 'Sedang' : 'Rendah';

  const hasBank = W.b.some((t) => t === 'B');
  const hubTabs = isEcoHub(activeTab) ? ECO_HUB_TABS : KOTA_HUB_TABS;
  const hubTitle = isEcoHub(activeTab) ? 'Ekonomi & Kebijakan' : 'Data Kota & Warga';

  const showPanel = isEcoHub(activeTab) || isKotaHub(activeTab);

  if (!showPanel) return null;

  return (
    <div className={UNIFIED_POPUP_CLASS}>
          {/* Popup Header with Multi-Tab Hub Switcher */}
          <div className="flex flex-col bg-[#0e1b29] border-b border-[#243d57] shrink-0">
            <div className="md:hidden w-10 h-1 bg-[#2f4b69] rounded-full mx-auto mt-2" />
            <div className="flex items-center justify-between px-4 py-2.5">
              <h2 className="font-display font-extrabold text-[16px] text-white">{hubTitle}</h2>
              <button
                onClick={() => onChangeTab(null)}
                className="p-1.5 rounded-lg text-[#8ea8c2] hover:bg-[#1e344b] hover:text-white cursor-pointer"
                title="Tutup popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1 px-3 pb-2.5">
              {hubTabs.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onChangeTab(t.id)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#f5b025] text-[#132232]'
                        : 'bg-[#182b3f] text-[#9bb3cb] hover:bg-[#223a54] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto game-scroll p-3.5 md:p-4 space-y-3">
            {/* ===== WARGA TAB ===== */}
            {activeTab === 'warga' && (
              <>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7e98b3] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau profesi..."
                    className="w-full bg-[#0e1b29] border border-[#294461] rounded-lg pl-8 pr-3 py-2 text-[12px] text-white placeholder-[#68829e] outline-none focus:border-[#f5b025]"
                  />
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      ['semua', 'Semua'],
                      ['kerja', 'Bekerja'],
                      ['nganggur', 'Nganggur'],
                      ['kredit', 'Debitur'],
                      ['pengusaha', 'Pengusaha'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setCitizenFilter(id)}
                      className={`px-2.5 py-1.5 md:py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        citizenFilter === id
                          ? 'bg-[#f5b025] text-[#132232]'
                          : 'bg-[#1a2f44] text-[#9bb3cb] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {W.a
                    .filter((p) => {
                      const jobName = p.job >= 0 ? JOBS[p.job]?.name || '' : '';
                      const matchesText = (p.n + ' ' + jobName).toLowerCase().includes(search.toLowerCase());
                      if (!matchesText) return false;
                      if (citizenFilter === 'kerja') return p.job >= 0;
                      if (citizenFilter === 'nganggur') return p.age >= 18 && p.age <= 60 && !p.study && p.job < 0;
                      if (citizenFilter === 'kredit') return (p.debt || 0) > 0;
                      if (citizenFilter === 'pengusaha') return p.job === OWNER_JOB_ID;
                      return true;
                    })
                    .slice(0, 60)
                    .map((p) => (
                      <button
                        key={p.id}
                        onClick={() => onSelectCitizen(p.id)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 md:py-2 rounded-xl bg-[#192c40] hover:bg-[#223b56] border border-[#243d57] transition-colors cursor-pointer text-left"
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-white truncate">{p.n}</div>
                          <div className="text-[11px] text-[#8ea8c2] truncate">
                            {p.job >= 0 ? JOBS[p.job]?.name : p.study ? 'Mahasiswa' : p.age < 18 ? 'Pelajar' : 'Belum bekerja'} · {p.age | 0} th
                            {(p.debt || 0) > 0 ? ` · Utang ${formatRp(p.debt || 0)}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-bold text-[#f5b025] tabular-nums">
                            {p.job >= 0 ? formatRp(getPay(p.id)) : '-'}
                          </div>
                          <div className={`text-[10px] tabular-nums ${p.hap < 45 ? 'text-[#ff7a94]' : 'text-[#8fd9b6]'}`}>
                            Skor {Math.round(p.creditScore ?? 70)}
                          </div>
                        </div>
                      </button>
                    ))}
                </div>
              </>
            )}

            {/* ===== PROPERTI & KREDIT TAB ===== */}
            {activeTab === 'properti' && (
              <>
                <div className="flex items-center gap-1 bg-[#0e1b29] p-1 rounded-lg border border-[#243d57]">
                  {(
                    [
                      ['pasar', 'Pasar Properti'],
                      ['kredit', 'Kredit & KPR'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setPropSubTab(id)}
                      className={`flex-1 py-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        propSubTab === id ? 'bg-[#f5b025] text-[#132232]' : 'text-[#9bb3cb] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {propSubTab === 'pasar' && (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-2.5">
                        <div className="text-[10px] text-[#8ea8c2]">Blok Milik Warga</div>
                        <div className="font-display text-xl font-extrabold text-[#f5b025] tabular-nums">
                          {stats.ownedPropCount}/{stats.totalPropCount}
                        </div>
                        <div className="text-[10px] text-[#8ea8c2] tabular-nums mt-0.5">
                          {W.props.reduce((s, pr) => s + BUILDINGS[pr.t].capacity, 0)} unit hunian
                        </div>
                      </div>
                      <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-2.5">
                        <div className="text-[10px] text-[#8ea8c2]">Rata-rata / Blok</div>
                        <div className="font-display text-xl font-extrabold text-white tabular-nums">
                          {formatRp(stats.avgPropValue)}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3 text-[12px] grid grid-cols-2 gap-y-1.5">
                      <span className="text-[#8ea8c2]">Sewa Pemkot/bln</span>
                      <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastRentRevenue || 0)}</span>
                      <span className="text-[#8ea8c2]">Pajak PBB/bln</span>
                      <span className="text-right font-semibold text-[#f5b025] tabular-nums">{formatRp(W.lastPbbRevenue || 0)}</span>
                      <span className="text-[#8ea8c2]">Disita bank</span>
                      <span className="text-right font-semibold text-[#ff9bb0] tabular-nums">{W.foreclosed || 0} blok</span>
                    </div>

                    {!hasBank && (
                      <div className="bg-[#362614] border border-[#6e4c1d] rounded-xl p-2.5 text-[11px] font-semibold text-[#ffd996]">
                        Bangun Bank untuk mengaktifkan KPR &amp; kredit warga.
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {[...W.props]
                        .sort((a, b) => b.value - a.value)
                        .map((pr) => {
                          const owner = pr.ownerId !== null ? W.a.find((o) => o.id === pr.ownerId) : null;
                          const hh = countHouseholdsInTile(pr.i, W.a);
                          return (
                            <button
                              key={pr.i}
                              onClick={() => onFocusTile(pr.i)}
                              className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#192c40] hover:bg-[#223b56] border border-[#243d57] transition-colors cursor-pointer text-left"
                            >
                              <BuildingIcon code={pr.t} className="w-9 h-9 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[12px] font-bold text-white truncate">
                                    {BUILDINGS[pr.t].name} · Blok #{pr.i}
                                  </span>
                                  <span className="text-[11px] font-bold text-[#f5b025] tabular-nums shrink-0">
                                    {formatRp(pr.value)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-[#8ea8c2] mt-0.5">
                                  <span className="truncate">
                                    {owner ? owner.n : 'Pemkot'} · {hh}/{BUILDINGS[pr.t].capacity}{' '}
                                    {pr.t === 'R' ? 'rumah' : 'unit'}
                                  </span>
                                  <span className="tabular-nums shrink-0 ml-2">{formatRp(pr.rentPerUnit)}/KK</span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </>
                )}

                {propSubTab === 'kredit' && (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-2.5">
                        <div className="text-[10px] text-[#8ea8c2]">Total Kredit Warga</div>
                        <div className="font-display text-lg font-extrabold text-white tabular-nums">
                          {formatRp(stats.citizenDebtTotal)}
                        </div>
                      </div>
                      <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-2.5">
                        <div className="text-[10px] text-[#8ea8c2]">Kredit Macet (NPL)</div>
                        <div className={`font-display text-lg font-extrabold tabular-nums ${stats.nplRatio > 20 ? 'text-[#ff7a94]' : 'text-[#4ade80]'}`}>
                          {stats.nplRatio.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3 text-[12px] space-y-1.5">
                      <div className="grid grid-cols-2 gap-y-1.5">
                        <span className="text-[#8ea8c2]">Bunga KPR aktif</span>
                        <span className="text-right font-bold text-[#f5b025] tabular-nums">{(W.rate + 3.5).toFixed(2)}%</span>
                        <span className="text-[#8ea8c2]">Jumlah debitur</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.borrowerCount} warga</span>
                        <span className="text-[#8ea8c2]">Pemilik KPR</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.kprCount} warga</span>
                        <span className="text-[#8ea8c2]">Rata-rata skor kredit</span>
                        <span className="text-right font-semibold text-white tabular-nums">{Math.round(stats.avgCreditScore)}/100</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {W.a.filter((p) => (p.debt || 0) > 0).length === 0 ? (
                        <p className="text-[12px] text-[#8ea8c2] text-center py-6">
                          Belum ada warga yang memiliki pinjaman aktif atau KPR.
                        </p>
                      ) : (
                        W.a
                          .filter((p) => (p.debt || 0) > 0)
                          .sort((a, b) => (b.debt || 0) - (a.debt || 0))
                          .map((p) => (
                            <button
                              key={p.id}
                              onClick={() => onSelectCitizen(p.id)}
                              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#192c40] hover:bg-[#223b56] border border-[#243d57] transition-colors cursor-pointer text-left"
                            >
                              <div className="min-w-0">
                                <div className="text-[12px] font-bold text-white truncate">{p.n}</div>
                                <div className="text-[10px] text-[#8ea8c2]">
                                  {p.kprTile !== null && p.kprTile !== undefined ? 'KPR Rumah' : 'Kredit Warga'} · Tenor {p.loanTerm || 0} bln
                                </div>
                              </div>
                              <div className="text-right shrink-0 tabular-nums">
                                <div className="text-[12px] font-bold text-[#ff9bb0]">{formatRp(p.debt || 0)}</div>
                                <div className={`text-[10px] ${(p.creditScore ?? 70) < 40 ? 'text-[#ff7a94]' : 'text-[#8fd9b6]'}`}>
                                  Skor {Math.round(p.creditScore ?? 70)}
                                </div>
                              </div>
                            </button>
                          ))
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ===== EKONOMI TAB ===== */}
            {activeTab === 'ekonomi' && (
              <>
                <div className="flex items-center gap-1 bg-[#0e1b29] p-1 rounded-lg border border-[#243d57]">
                  {(
                    [
                      ['ringkasan', 'IPM'],
                      ['fiskal', 'Fiskal'],
                      ['sosial', 'Sosial'],
                      ['grafik', 'Grafik'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setEcoSubTab(id)}
                      className={`flex-1 py-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        ecoSubTab === id ? 'bg-[#f5b025] text-[#132232]' : 'text-[#9bb3cb] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {ecoSubTab === 'ringkasan' && (
                  <>
                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-4">
                      <div className="text-[11px] font-semibold text-[#9bb3cb]">Indeks Pembangunan Manusia</div>
                      <div className="flex items-baseline gap-2.5 mt-1 mb-3">
                        <span className="font-display text-4xl font-extrabold text-white tabular-nums">
                          {stats.ipm.toFixed(3)}
                        </span>
                        <span className="text-xs font-bold text-[#f5b025]">{hdiLabel}</span>
                      </div>
                      <div className="space-y-1.5">
                        <StatBar label="Indeks kesehatan" value={stats.ih * 100} display={stats.ih.toFixed(3)} color="#48a9c5" />
                        <StatBar label="Indeks pendidikan" value={stats.ie * 100} display={stats.ie.toFixed(3)} color="#9b7ede" />
                        <StatBar label="Indeks pendapatan" value={stats.ii * 100} display={stats.ii.toFixed(3)} color="#2db37a" />
                        <StatBar label="Lapangan kerja" value={100 - stats.tpt} display={(1 - stats.tpt / 100).toFixed(3)} color="#f5b025" />
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5">
                      <h3 className="text-[12px] font-bold text-white mb-2">Produksi &amp; Harga</h3>
                      <div className="grid grid-cols-2 gap-y-1.5 text-[12px]">
                        <span className="text-[#8ea8c2]">PDB / bulan</span>
                        <span className="text-right font-semibold text-white tabular-nums">{formatRp(W.gdp)}</span>
                        <span className="text-[#8ea8c2]">PDB / tahun</span>
                        <span className="text-right font-semibold text-white tabular-nums">{formatRp(W.gdp * 12)}</span>
                        <span className="text-[#8ea8c2]">PDB per kapita</span>
                        <span className="text-right font-semibold text-white tabular-nums">{formatRp(stats.pdbk)}</span>
                        <span className="text-[#8ea8c2]">PDB PPP</span>
                        <span className="text-right font-semibold text-white tabular-nums">US${Math.round(stats.ppp).toLocaleString('id-ID')}</span>
                        <span className="text-[#8ea8c2]">Pertumbuhan 12 bln</span>
                        <span className={`text-right font-semibold tabular-nums ${stats.tumbuh >= 0 ? 'text-[#4ade80]' : 'text-[#ff7a94]'}`}>
                          {stats.tumbuh.toFixed(1)}%
                        </span>
                        <span className="text-[#8ea8c2]">Inflasi tahunan</span>
                        <span className="text-right font-semibold text-white tabular-nums">{W.infl.toFixed(1)}%</span>
                        <span className="text-[#8ea8c2]">Suku bunga riil</span>
                        <span className="text-right font-semibold text-white tabular-nums">{(W.rate - W.infl).toFixed(1)}%</span>
                      </div>
                    </div>
                  </>
                )}

                {ecoSubTab === 'fiskal' && (
                  <>
                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 space-y-1.5 text-[12px]">
                      <h3 className="text-[12px] font-bold text-white mb-2">Keuangan Pemerintah Kota</h3>
                      <div className="grid grid-cols-2 gap-y-1.5">
                        <span className="text-[#8ea8c2]">Kas kota</span>
                        <span className="text-right font-bold text-[#f5b025] tabular-nums">{formatRp(W.kas)}</span>
                        <span className="text-[#8ea8c2]">Utang kota</span>
                        <span className="text-right font-semibold text-white tabular-nums">{formatRp(W.debt)}</span>
                        <span className="text-[#8ea8c2]">Batas aman utang</span>
                        <span className="text-right font-semibold text-white tabular-nums">{formatRp(stats.debtLimit)}</span>
                        <span className="text-[#8ea8c2]">Rasio utang / PDB</span>
                        <span className="text-right font-semibold text-white tabular-nums">
                          {(W.gdp ? (W.debt / (W.gdp * 12)) * 100 : 0).toFixed(1)}%
                        </span>
                        <span className="text-[#8ea8c2]">Surplus / defisit</span>
                        <span className={`text-right font-bold tabular-nums ${W.bal >= 0 ? 'text-[#4ade80]' : 'text-[#ff7a94]'}`}>
                          {formatRp(W.bal)}
                        </span>
                      </div>
                      <div className="pt-2">
                        <StatBar
                          label="Pemakaian batas utang"
                          value={(W.debt / Math.max(1, stats.debtLimit)) * 100}
                          display={`${Math.round((W.debt / Math.max(1, stats.debtLimit)) * 100)}%`}
                          color={W.debt > stats.debtLimit * 0.8 ? '#e8526f' : '#2db37a'}
                        />
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 text-[12px]">
                      <h3 className="text-[12px] font-bold text-white mb-2">Rincian Pemasukan Pajak &amp; Retribusi / bln</h3>
                      <div className="grid grid-cols-2 gap-y-1.5">
                        <span className="text-[#8ea8c2]">PPh penghasilan ({W.tax}%)</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastIncomeTaxRevenue || 0)}</span>
                        <span className="text-[#8ea8c2]">PPN belanja ({W.ppn}%)</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastPpnRevenue || 0)}</span>
                        <span className="text-[#8ea8c2]">Pajak usaha ({W.pajakUsaha ?? 10}%)</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastBusinessTaxRevenue || 0)}</span>
                        <span className="text-[#8ea8c2]">Pajak PBB ({W.pajakPbb ?? 2}%/th)</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastPbbRevenue || 0)}</span>
                        <span className="text-[#8ea8c2]">Pajak kendaraan ({W.pajakKendaraan ?? 5}%)</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastVehicleTaxRevenue || 0)}</span>
                        <span className="text-[#8ea8c2]">Retribusi terminal bus</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastBusRevenue || 0)}</span>
                        <span className="text-[#8ea8c2]">Sewa properti Pemkot</span>
                        <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(W.lastRentRevenue || 0)}</span>
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 text-[12px]">
                      <h3 className="text-[12px] font-bold text-white mb-2">Ketenagakerjaan</h3>
                      <div className="grid grid-cols-2 gap-y-1.5">
                        <span className="text-[#8ea8c2]">Angkatan kerja</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.lfCount}</span>
                        <span className="text-[#8ea8c2]">Bekerja</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.workCount}</span>
                        <span className="text-[#8ea8c2]">Menganggur</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.nj}</span>
                        <span className="text-[#8ea8c2]">Tingkat pengangguran</span>
                        <span className="text-right font-bold text-white tabular-nums">{stats.tpt.toFixed(1)}%</span>
                        <span className="text-[#8ea8c2]">Partisipasi kerja</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.tpak.toFixed(1)}%</span>
                      </div>
                    </div>
                  </>
                )}

                {ecoSubTab === 'sosial' && (
                  <>
                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 text-[12px]">
                      <h3 className="text-[12px] font-bold text-white mb-2">Sosial &amp; Kesehatan</h3>
                      <div className="grid grid-cols-2 gap-y-1.5">
                        <span className="text-[#8ea8c2]">Harapan hidup</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.ahh.toFixed(1)} th</span>
                        <span className="text-[#8ea8c2]">Rata-rata sekolah</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.mys.toFixed(1)} th</span>
                        <span className="text-[#8ea8c2]">Rasio Gini</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.gini.toFixed(3)}</span>
                        <span className="text-[#8ea8c2]">Tabungan &lt; 3 jt</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.miskin.toFixed(1)}%</span>
                        <span className="text-[#8ea8c2]">Kemacetan</span>
                        <span className="text-right font-semibold text-white tabular-nums">{Math.round(stats.macet * 100)}%</span>
                        <span className="text-[#8ea8c2]">RS / 1.000 warga</span>
                        <span className="text-right font-semibold text-white tabular-nums">{stats.dr.toFixed(1)}</span>
                        <span className="text-[#8ea8c2]">Pindah keluar</span>
                        <span className="text-right font-semibold text-white tabular-nums">{W.pergi} org</span>
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5">
                      <h3 className="text-[12px] font-bold text-white mb-2">Pendidikan Dewasa</h3>
                      {EDU_LABELS.map((label, i) => {
                        const cnt = W.a.filter((p) => p.age >= 18 && p.edu === i).length;
                        const totalAdult = W.a.filter((p) => p.age >= 18).length || 1;
                        return <StatBar key={label} label={label} value={(cnt / totalAdult) * 100} display={`${cnt} org`} color="#9b7ede" />;
                      })}
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5">
                      <h3 className="text-[12px] font-bold text-white mb-2">Sebaran Profesi</h3>
                      {JOBS.map((j, i) => ({ name: j.name, count: W.a.filter((p) => p.job === i).length }))
                        .filter((v) => v.count > 0)
                        .sort((a, b) => b.count - a.count)
                        .map((item) => (
                          <StatBar
                            key={item.name}
                            label={item.name}
                            value={(item.count / Math.max(1, stats.workCount)) * 100}
                            display={`${item.count}`}
                            color="#5bb9d6"
                          />
                        ))}
                    </div>
                  </>
                )}

                {ecoSubTab === 'grafik' && (
                  <div className="space-y-3">
                    <SparkChart title="Populasi Warga" values={W.hist.map((h) => h[0])} decimals={0} color="#5bb9d6" suffix=" org" />
                    <SparkChart title="PDB per Bulan (Rp jt)" values={W.hist.map((h) => h[1])} decimals={1} color="#2db37a" />
                    <SparkChart title="Inflasi Tahunan" values={W.hist.map((h) => h[2])} decimals={1} color="#f5b025" suffix="%" />
                    <SparkChart title="Pengangguran (TPT)" values={W.hist.map((h) => h[3])} decimals={1} color="#e8526f" suffix="%" />
                    <SparkChart title="IPM Kota" values={W.hist.map((h) => h[4])} decimals={3} color="#9b7ede" />
                  </div>
                )}
              </>
            )}

            {/* ===== KEBIJAKAN TAB ===== */}
            {activeTab === 'kebijakan' && (
              <>
                <div className="flex items-center gap-1 bg-[#0e1b29] p-1 rounded-lg border border-[#243d57]">
                  {(
                    [
                      ['ekonomi', 'Ekonomi'],
                      ['publik', 'Publik'],
                      ['pinjaman', 'Utang'],
                      ['peristiwa', 'Peristiwa'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setPolSubTab(id)}
                      className={`flex-1 py-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        polSubTab === id ? 'bg-[#f5b025] text-[#132232]' : 'text-[#9bb3cb] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {(polSubTab === 'ekonomi' || polSubTab === 'publik') && (
                  <div className="space-y-3">
                    {POLICY_GROUPS.filter((g) => g.tab === polSubTab).map((grp) => (
                      <div key={grp.id} className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 space-y-4">
                        <h3 className="text-[12px] font-bold text-white">{grp.title}</h3>
                        {grp.fields.map((f) => {
                          const curVal = W[f.key] ?? 0;
                          const dec = () => {
                            const next = Math.max(f.min, Math.round((curVal - f.step) * 100) / 100);
                            onPolicyChange(f.key, next);
                          };
                          const inc = () => {
                            const next = Math.min(f.max, Math.round((curVal + f.step) * 100) / 100);
                            onPolicyChange(f.key, next);
                          };
                          return (
                            <div key={f.key}>
                              <div className="flex items-center justify-between gap-2 text-[12px] mb-1">
                                <span className="text-[#cbd8e6] font-medium truncate">{f.label}</span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={dec}
                                    disabled={curVal <= f.min}
                                    className="w-6 h-6 rounded-md bg-[#0e1b29] hover:bg-[#243f5c] disabled:opacity-35 border border-[#2b4663] text-white font-bold text-[13px] leading-none flex items-center justify-center cursor-pointer"
                                    aria-label={`Kurangi ${f.label}`}
                                  >
                                    −
                                  </button>
                                  <span className="font-bold text-[#f5b025] tabular-nums min-w-[54px] text-center">
                                    {curVal}
                                    {f.unit}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={inc}
                                    disabled={curVal >= f.max}
                                    className="w-6 h-6 rounded-md bg-[#0e1b29] hover:bg-[#243f5c] disabled:opacity-35 border border-[#2b4663] text-white font-bold text-[13px] leading-none flex items-center justify-center cursor-pointer"
                                    aria-label={`Tambah ${f.label}`}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                              <input
                                type="range"
                                className="game-slider"
                                min={f.min}
                                max={f.max}
                                step={f.step}
                                value={curVal}
                                onChange={(e) => onPolicyChange(f.key, Number(e.target.value))}
                              />
                              <p className="text-[11px] text-[#839cb5] mt-0.5 leading-snug">{f.desc}</p>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}

                {polSubTab === 'pinjaman' && (
                  <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-4 space-y-3">
                    <h3 className="text-[13px] font-bold text-white">Pinjaman Daerah</h3>
                    <p className="text-[12px] text-[#9bb3cb] leading-relaxed">
                      Utang saat ini <b className="text-white tabular-nums">{formatRp(W.debt)}</b> dari batas aman{' '}
                      <b className="text-white tabular-nums">{formatRp(stats.debtLimit)}</b>. Cicilan otomatis sekitar{' '}
                      <b className="text-white tabular-nums">
                        {formatRp(W.debt ? Math.min(W.debt, Math.max(5, W.debt / 60)) : 0)}
                      </b>{' '}
                      per bulan.
                    </p>
                    <StatBar
                      label="Utilisasi batas kredit"
                      value={(W.debt / Math.max(1, stats.debtLimit)) * 100}
                      display={`${Math.round((W.debt / Math.max(1, stats.debtLimit)) * 100)}%`}
                      color={W.debt > stats.debtLimit * 0.8 ? '#e8526f' : '#2db37a'}
                    />
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => onTakeLoan(100)}
                        className="py-2.5 px-3 rounded-lg bg-[#2db37a] hover:bg-[#38c78b] text-[#0b1f16] font-bold text-[12px] transition-colors cursor-pointer"
                      >
                        Ajukan Rp100 jt
                      </button>
                      <button
                        onClick={() => onRepayLoan(100)}
                        className="py-2.5 px-3 rounded-lg bg-[#26425f] hover:bg-[#315478] text-white font-bold text-[12px] transition-colors cursor-pointer"
                      >
                        Bayar Rp100 jt
                      </button>
                    </div>
                  </div>
                )}

                {polSubTab === 'peristiwa' && (
                  <div className="space-y-3">
                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 space-y-2.5">
                      <h3 className="text-[12px] font-bold text-white">Stimulus &amp; Picu Peristiwa</h3>
                      <button
                        onClick={onTriggerBansos}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#f5b025] hover:bg-[#ffbe3b] text-[#132232] font-bold text-[12px] transition-colors cursor-pointer"
                      >
                        <Gift className="w-4 h-4" />
                        Bansos Massal (Rp{W.a.length * 2} jt)
                      </button>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(Object.keys(CRISES) as CrisisKey[]).map((k) => {
                          const info = CRISES[k];
                          return (
                            <button
                              key={k}
                              onClick={() => onTriggerCrisis(k)}
                              className={`flex items-center justify-center gap-1 py-2.5 md:py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                                info.severity === 'good'
                                  ? 'bg-[#173b2f] border-[#26634f] text-[#8ef0c3] hover:bg-[#1f4d3d]'
                                  : 'bg-[#361c28] border-[#592b3f] text-[#ffb0c0] hover:bg-[#472434]'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span className="truncate">{info.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-3.5 space-y-2.5">
                      <h3 className="text-[12px] font-bold text-white">Otomatisasi Kota</h3>
                      <label className="flex items-center justify-between gap-2 text-[12px] text-[#d6e2ee] cursor-pointer">
                        <span>Pemkot membangun otomatis</span>
                        <input
                          type="checkbox"
                          checked={W.auto}
                          onChange={(e) => onToggleAutoBuild(e.target.checked)}
                          className="accent-[#f5b025] w-4 h-4 cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-[12px] text-[#d6e2ee] cursor-pointer">
                        <span>Krisis terjadi otomatis</span>
                        <input
                          type="checkbox"
                          checked={W.crisis}
                          onChange={(e) => onToggleAutoCrisis(e.target.checked)}
                          className="accent-[#f5b025] w-4 h-4 cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ===== USAHA TAB ===== */}
            {activeTab === 'usaha' && (
              <>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-2.5">
                    <div className="text-[10px] text-[#8ea8c2]">Usaha Aktif</div>
                    <div className="font-display text-2xl font-extrabold text-white tabular-nums">{W.biz.length}</div>
                  </div>
                  <div className="bg-[#192c40] border border-[#28435f] rounded-xl p-2.5">
                    <div className="text-[10px] text-[#8ea8c2]">Tutup / Bangkrut</div>
                    <div className="font-display text-2xl font-extrabold text-[#ff8fa3] tabular-nums">{W.tutup}</div>
                  </div>
                </div>

                {W.biz.length === 0 ? (
                  <p className="text-[12px] text-[#8ea8c2] text-center py-6">
                    Belum ada usaha swasta yang dibuka warga. Warga ambisius akan membuka Warung, Kafe, Startup, atau Konveksi saat suku bunga terjangkau.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {W.biz.map((b) => (
                      <button
                        key={b.i}
                        onClick={() => onFocusTile(b.i)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#192c40] hover:bg-[#223b56] border border-[#243d57] transition-colors cursor-pointer text-left"
                      >
                        <BuildingIcon code={b.t} className="w-9 h-9 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold text-white truncate">{b.n}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7e98b3] shrink-0" />
                          </div>
                          <div className="text-[10px] text-[#8ea8c2] truncate">
                            {BUILDINGS[b.t]?.name} · {b.umur} bln
                          </div>
                          <div className="flex items-center justify-between text-[11px] mt-1 tabular-nums">
                            <span className="text-[#9bb3cb]">Kas {formatRp(b.kas)}</span>
                            <span className={b.laba >= 0 ? 'text-[#4ade80] font-semibold' : 'text-[#ff7a94] font-semibold'}>
                              {b.laba >= 0 ? '+' : ''}
                              {formatRp(b.laba)}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* ===== JURNAL TAB ===== */}
            {activeTab === 'jurnal' && (
              <>
                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      ['semua', 'Semua'],
                      ['ekonomi', 'Ekonomi'],
                      ['properti', 'Properti'],
                      ['krisis', 'Krisis'],
                      ['warga', 'Warga'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setLogFilter(id)}
                      className={`px-2.5 py-1.5 md:py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                        logFilter === id ? 'bg-[#f5b025] text-[#132232]' : 'bg-[#1a2f44] text-[#9bb3cb] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {W.log
                    .map((entry) => (typeof entry === 'string' ? { text: entry, category: 'info' as const } : entry))
                    .filter((entry) => logFilter === 'semua' || entry.category === logFilter)
                    .map((entry, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 rounded-lg bg-[#192c40] border border-[#243d57] text-[12px] text-[#dce6f0] leading-snug"
                      >
                        {entry.text}
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
    </div>
  );
};

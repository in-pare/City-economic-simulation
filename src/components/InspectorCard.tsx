import React, { useEffect, useState } from 'react';
import { X, Crosshair, Home, Briefcase, Trash2, Heart, User } from 'lucide-react';
import {
  BUILDINGS,
  BuildingCode,
  CityState,
  EDU_LABELS,
  JOBS,
  citizenMood,
  countHouseholdsInTile,
  formatRp,
} from '../game/types';
import { BuildingIcon } from './BuildingIcon';

interface InspectorCardProps {
  W: CityState;
  selectedCitizenId: number | null;
  selectedBuildingTile: number | null;
  following: boolean;
  getPay: (id: number) => number;
  onClose: () => void;
  onSelectCitizen: (id: number) => void;
  onFocusTile: (tileIdx: number) => void;
  onToggleFollow: (id: number) => void;
  onDemolish: (tileIdx: number) => void;
}

const MeterRow: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div>
    <div className="flex justify-between text-[11px] mb-1">
      <span className="text-[#9bb3cb]">{label}</span>
      <span className="font-bold text-white tabular-nums">{Math.round(value)}%</span>
    </div>
    <div className="h-1.5 bg-[#0e1b29] rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-transform duration-150 origin-left"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
      />
    </div>
  </div>
);

export const InspectorCard: React.FC<InspectorCardProps> = ({
  W,
  selectedCitizenId,
  selectedBuildingTile,
  following,
  getPay,
  onClose,
  onSelectCitizen,
  onFocusTile,
  onToggleFollow,
  onDemolish,
}) => {
  const [confirmDemolish, setConfirmDemolish] = useState(false);

  useEffect(() => {
    setConfirmDemolish(false);
  }, [selectedBuildingTile, selectedCitizenId]);

  const citizen = selectedCitizenId !== null ? W.a.find((p) => p.id === selectedCitizenId) : null;
  const tileVal = selectedBuildingTile !== null ? W.b[selectedBuildingTile] : '';
  const buildingCode = tileVal && tileVal !== '~' ? (tileVal as BuildingCode) : null;

  if (!citizen && !buildingCode) return null;

  // Responsive shell: bottom-sheet above compact FooterBar on mobile portrait, left floating card on desktop
  const shellClass =
    'fixed z-25 bg-[#132232] border border-[#2b4663] shadow-2xl overflow-y-auto game-scroll p-4 ' +
    'left-2 right-2 bottom-[calc(env(safe-area-inset-bottom,0px)+66px)] max-h-[54vh] rounded-2xl ' +
    'md:top-16 md:left-3 md:right-auto md:bottom-auto md:w-[295px] md:max-h-[calc(100vh-146px)]';

  if (citizen) {
    const jobName = citizen.job >= 0 ? JOBS[citizen.job]?.name : citizen.age < 18 ? 'Pelajar' : citizen.study ? 'Mahasiswa' : 'Belum bekerja';
    const eduName = citizen.age < 18 ? 'Pelajar' : citizen.study ? 'Sedang kuliah' : EDU_LABELS[citizen.edu] || 'SMA';
    const spouse = citizen.sp ? W.a.find((o) => o.id === citizen.sp) : null;
    const payVal = citizen.job >= 0 ? getPay(citizen.id) : 0;
    const ownedProps = W.props.filter((pr) => pr.ownerId === citizen.id);
    const creditScore = Math.round(citizen.creditScore ?? 70);

    return (
      <div className={shellClass}>
        <div className="md:hidden w-10 h-1 bg-[#2f4b69] rounded-full mx-auto mb-2.5" />
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${citizen.s === 'P' ? 'bg-[#5c2c42] text-[#ff9ec4]' : 'bg-[#1e3e5e] text-[#7cc4ff]'}`}>
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[15px] text-white leading-tight truncate">{citizen.n}</h3>
              <p className="text-[11px] text-[#9bb3cb] truncate">{jobName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8ea8c2] hover:bg-[#1e344b] hover:text-white cursor-pointer shrink-0"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[12px] text-[#d6e2ee] italic bg-[#0e1b29] border border-[#223952] rounded-lg px-3 py-2 mb-3">
          “{citizenMood(citizen)}”
        </p>

        <div className="space-y-2.5 mb-3">
          <MeterRow
            label="Kebahagiaan"
            value={citizen.hap}
            color={citizen.hap >= 65 ? '#2db37a' : citizen.hap >= 40 ? '#f5b025' : '#e8526f'}
          />
          <MeterRow
            label="Kesehatan"
            value={citizen.hp}
            color={citizen.hp >= 65 ? '#48a9c5' : citizen.hp >= 40 ? '#f5b025' : '#e8526f'}
          />
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px] border-t border-[#243d57] pt-3 mb-3">
          <span className="text-[#8ea8c2]">Umur</span>
          <span className="text-right font-semibold text-white tabular-nums">{citizen.age | 0} th</span>
          <span className="text-[#8ea8c2]">Pendidikan</span>
          <span className="text-right font-semibold text-white">{eduName}</span>
          <span className="text-[#8ea8c2]">Sifat</span>
          <span className="text-right font-semibold text-white">{citizen.tr}</span>
          <span className="text-[#8ea8c2]">Gaji / bln</span>
          <span className="text-right font-semibold text-[#f5b025] tabular-nums">{citizen.job >= 0 ? formatRp(payVal) : '-'}</span>
          <span className="text-[#8ea8c2]">Tabungan</span>
          <span className={`text-right font-semibold tabular-nums ${citizen.cash < 0 ? 'text-[#ff7a94]' : 'text-white'}`}>{formatRp(citizen.cash)}</span>
          <span className="text-[#8ea8c2]">Transportasi</span>
          <span className="text-right font-semibold text-white capitalize">{citizen.mode || 'jalan'}</span>
        </div>

        {/* Kredit & Properti Section */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px] border-t border-[#243d57] pt-2.5 mb-3">
          <span className="text-[#8ea8c2]">Skor kredit</span>
          <span className={`text-right font-bold tabular-nums ${creditScore >= 65 ? 'text-[#4ade80]' : creditScore >= 40 ? 'text-[#f5b025]' : 'text-[#ff7a94]'}`}>
            {creditScore}/100
          </span>
          {(citizen.debt || 0) > 0 && (
            <>
              <span className="text-[#8ea8c2]">
                {citizen.kprTile !== null && citizen.kprTile !== undefined ? 'Sisa KPR' : 'Utang kredit'}
              </span>
              <span className="text-right font-semibold text-[#ff9bb0] tabular-nums">
                {formatRp(citizen.debt || 0)}
              </span>
              <span className="text-[#8ea8c2]">Cicilan / bln</span>
              <span className="text-right font-semibold text-white tabular-nums">
                {formatRp(citizen.lastInstallment || 0)} ({citizen.loanTerm || 0} bln)
              </span>
            </>
          )}
          {(citizen.rentPaid || 0) > 0 && (
            <>
              <span className="text-[#8ea8c2]">Sewa rumah/bln</span>
              <span className="text-right font-semibold text-white tabular-nums">{formatRp(citizen.rentPaid || 0)}</span>
            </>
          )}
          {ownedProps.length > 0 && (
            <>
              <span className="text-[#8ea8c2]">Aset properti</span>
              <span className="text-right font-semibold text-[#f5b025] tabular-nums">
                {ownedProps.length} unit
              </span>
              <span className="text-[#8ea8c2]">Pendapatan sewa</span>
              <span className="text-right font-semibold text-[#4ade80] tabular-nums">
                +{formatRp(citizen.propIncome || 0)}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#243d57]">
          <button
            onClick={() => onToggleFollow(citizen.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              following
                ? 'bg-[#f5b025] text-[#132232]'
                : 'bg-[#1d344c] hover:bg-[#274666] text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            {following ? 'Berhenti Ikuti' : 'Ikuti'}
          </button>

          {citizen.home !== null && (
            <button
              onClick={() => onFocusTile(citizen.home!)}
              className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#1d344c] hover:bg-[#274666] text-[11px] font-semibold text-white cursor-pointer"
              title="Lihat rumah"
            >
              <Home className="w-3.5 h-3.5" />
              Rumah
            </button>
          )}

          {citizen.work !== null && (
            <button
              onClick={() => onFocusTile(citizen.work!)}
              className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#1d344c] hover:bg-[#274666] text-[11px] font-semibold text-white cursor-pointer"
              title="Lihat tempat kerja"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Kerja
            </button>
          )}

          {spouse && (
            <button
              onClick={() => onSelectCitizen(spouse.id)}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#3c2435] hover:bg-[#4e2f45] text-[11px] font-semibold text-[#ffb3cf] cursor-pointer mt-1"
            >
              <Heart className="w-3.5 h-3.5" />
              Pasangan: {spouse.n}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Building Inspector
  const tileIdx = selectedBuildingTile!;
  const def = BUILDINGS[buildingCode!];
  const isHome = buildingCode === 'R' || buildingCode === 'N';
  const occupants = W.a.filter((o) => (isHome ? o.home : o.work) === tileIdx);
  const biz = W.biz.find((b) => b.i === tileIdx);
  const prop = isHome ? W.props.find((pr) => pr.i === tileIdx) : null;
  const propOwner = prop && prop.ownerId !== null ? W.a.find((o) => o.id === prop.ownerId) : null;
  const totalWages = occupants.reduce((s, o) => s + (o.job >= 0 ? getPay(o.id) : 0), 0);
  const marketCount = W.b.filter((t) => t === 'W').length;

  return (
    <div className={shellClass}>
      <div className="md:hidden w-10 h-1 bg-[#2f4b69] rounded-full mx-auto mb-2.5" />
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BuildingIcon code={buildingCode!} className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-display font-bold text-[15px] text-white leading-tight truncate">
              {biz ? biz.n : def.name}
            </h3>
            <p className="text-[11px] text-[#9bb3cb] truncate">
              {biz ? 'Usaha warga' : prop?.privateBuilt ? 'Properti swasta' : def.shortDesc}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-[#8ea8c2] hover:bg-[#1e344b] hover:text-white cursor-pointer shrink-0"
          title="Tutup"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {def.capacity > 0 && (() => {
        const usedVal = isHome ? countHouseholdsInTile(tileIdx, W.a) : occupants.length;
        return (
          <div className="mb-3">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-[#9bb3cb]">
                {isHome
                  ? buildingCode === 'R'
                    ? 'Rumah terisi (KK)'
                    : 'Unit terisi (KK)'
                  : buildingCode === 'S'
                  ? 'Guru'
                  : buildingCode === 'H'
                  ? 'Staf medis'
                  : 'Pekerja'}
              </span>
              <span className="font-bold text-white tabular-nums">
                {usedVal} / {def.capacity} {isHome ? (buildingCode === 'R' ? 'rumah' : 'unit') : 'org'}
                {isHome ? ` · ${occupants.length} jiwa` : ''}
              </span>
            </div>
            <div className="h-1.5 bg-[#0e1b29] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-[#f5b025]"
                style={{ width: `${Math.min(100, (usedVal / def.capacity) * 100)}%` }}
              />
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px] border-t border-[#243d57] pt-3 mb-3">
        {biz ? (
          <>
            <span className="text-[#8ea8c2]">Pemilik</span>
            <span className="text-right font-semibold text-white truncate">
              {W.a.find((o) => o.id === biz.o)?.n || '-'}
            </span>
            <span className="text-[#8ea8c2]">Omzet / bln</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(biz.omzet)}</span>
            <span className="text-[#8ea8c2]">Sewa</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(biz.sewa)}</span>
            <span className="text-[#8ea8c2]">Bunga kredit</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(biz.bunga)}</span>
            <span className="text-[#8ea8c2]">Laba bersih</span>
            <span className={`text-right font-semibold tabular-nums ${biz.laba >= 0 ? 'text-[#4ade80]' : 'text-[#ff7a94]'}`}>
              {formatRp(biz.laba)}
            </span>
            <span className="text-[#8ea8c2]">Kas usaha</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(biz.kas)}</span>
            <span className="text-[#8ea8c2]">Utang</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(biz.utang)}</span>
          </>
        ) : isHome && prop ? (
          <>
            <span className="text-[#8ea8c2]">Pemilik</span>
            <span className="text-right font-semibold text-white truncate">
              {propOwner ? (
                <button onClick={() => onSelectCitizen(propOwner.id)} className="text-[#f5b025] hover:underline cursor-pointer">
                  {propOwner.n}
                </button>
              ) : (
                'Pemkot'
              )}
            </span>
            <span className="text-[#8ea8c2]">Harga pasar</span>
            <span className="text-right font-bold text-[#f5b025] tabular-nums">{formatRp(prop.value)}</span>
            <span className="text-[#8ea8c2]">Tarif sewa/org</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(prop.rentPerUnit)}</span>
            <span className="text-[#8ea8c2]">Hasil sewa/bln</span>
            <span className="text-right font-semibold text-[#4ade80] tabular-nums">{formatRp(prop.lastRentIncome)}</span>
            {propOwner && (
              <>
                <span className="text-[#8ea8c2]">PBB / bln</span>
                <span className="text-right font-semibold text-white tabular-nums">{formatRp(prop.pbbPaid)}</span>
              </>
            )}
            <span className="text-[#8ea8c2]">Total tabungan</span>
            <span className="text-right font-semibold text-white tabular-nums">
              {formatRp(occupants.reduce((s, o) => s + o.cash, 0))}
            </span>
          </>
        ) : (
          <>
            <span className="text-[#8ea8c2]">Gaji dibayar/bln</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(totalWages)}</span>
            <span className="text-[#8ea8c2]">Nilai produksi</span>
            <span className="text-right font-semibold text-white tabular-nums">{formatRp(totalWages * 1.4 * W.dem)}</span>
            <span className="text-[#8ea8c2]">PPh ke kas/bln</span>
            <span className="text-right font-semibold text-[#f5b025] tabular-nums">{formatRp((totalWages * W.tax) / 100)}</span>
            {'FLV'.includes(buildingCode!) && (
              <>
                <span className="text-[#8ea8c2]">Pasokan pangan</span>
                <span className="text-right font-semibold text-[#9fd185] tabular-nums">{occupants.length * 9} org</span>
              </>
            )}
            {buildingCode === 'W' && marketCount > 0 && (
              <>
                <span className="text-[#8ea8c2]">PPN pasar/bln</span>
                <span className="text-right font-semibold text-white tabular-nums">
                  {formatRp(
                    (W.a.reduce((s, o) => s + (o.job >= 0 ? (2 * W.price) / 100 : 0), 0) * W.ppn) /
                      100 /
                      marketCount
                  )}
                </span>
              </>
            )}
            {buildingCode === 'B' && (
              <>
                <span className="text-[#8ea8c2]">Bunga KPR</span>
                <span className="text-right font-semibold text-[#4ade80] tabular-nums">{(W.rate + 3.5).toFixed(2)}%</span>
                <span className="text-[#8ea8c2]">Debitur aktif</span>
                <span className="text-right font-semibold text-white tabular-nums">
                  {W.a.filter((o) => (o.debt || 0) > 0).length} warga
                </span>
              </>
            )}
            {buildingCode === 'T' && (
              <>
                <span className="text-[#8ea8c2]">Penumpang bus</span>
                <span className="text-right font-semibold text-white tabular-nums">
                  {W.a.filter((o) => o.mode === 'bus').length} warga
                </span>
                <span className="text-[#8ea8c2]">Retribusi bus/bln</span>
                <span className="text-right font-semibold text-[#4ade80] tabular-nums">
                  {formatRp(W.lastBusRevenue || 0)}
                </span>
                <span className="text-[#8ea8c2]">Operasional/bln</span>
                <span className="text-right font-semibold text-white tabular-nums">{formatRp((1.5 * W.price) / 100)}</span>
              </>
            )}
            {buildingCode === 'S' && (
              <>
                <span className="text-[#8ea8c2]">Kapasitas murid</span>
                <span className="text-right font-semibold text-[#9fd185] tabular-nums">
                  {W.a.filter((o) => o.age < 18).length} / {Math.max(1, W.b.filter((t) => t === 'S').length) * 25} anak
                </span>
              </>
            )}
            {buildingCode === 'H' && (
              <>
                <span className="text-[#8ea8c2]">Cakupan layanan</span>
                <span className="text-right font-semibold text-[#9fd185] tabular-nums">
                  {W.a.length} / {Math.max(1, W.b.filter((t) => t === 'H').length) * 60} warga
                </span>
              </>
            )}
            {'SUHGM'.includes(buildingCode!) && (
              <>
                <span className="text-[#8ea8c2]">Operasional/bln</span>
                <span className="text-right font-semibold text-white tabular-nums">{formatRp((2 * W.price) / 100)}</span>
              </>
            )}
          </>
        )}
      </div>

      {occupants.length > 0 && (
        <div className="border-t border-[#243d57] pt-2.5 mb-3">
          <div className="text-[11px] font-semibold text-[#9bb3cb] mb-1.5">
            Daftar {isHome ? 'penghuni' : 'pekerja'}
          </div>
          <div className="flex flex-col gap-1 max-h-32 overflow-y-auto game-scroll pr-1">
            {occupants.slice(0, 12).map((o) => (
              <button
                key={o.id}
                onClick={() => onSelectCitizen(o.id)}
                className="flex items-center justify-between px-2.5 py-2 md:py-1.5 rounded-lg bg-[#192c40] hover:bg-[#233d57] text-[12px] text-white transition-colors cursor-pointer text-left"
              >
                <span className="truncate font-medium">{o.n}</span>
                <span className="text-[10px] text-[#8ea8c2] shrink-0 ml-2 tabular-nums">
                  {o.age | 0} th
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[#243d57]">
        {!confirmDemolish ? (
          <button
            onClick={() => setConfirmDemolish(true)}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 md:py-2 rounded-lg bg-[#2e1e2b] hover:bg-[#4a2232] border border-[#5e2c3e] text-[12px] font-semibold text-[#ff9bb0] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Gusur Bangunan
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setConfirmDemolish(false);
                onDemolish(tileIdx);
              }}
              className="flex-1 py-2.5 md:py-2 rounded-lg bg-[#e8526f] hover:bg-[#f2607d] text-[12px] font-bold text-white cursor-pointer"
            >
              Ya, Gusur
            </button>
            <button
              onClick={() => setConfirmDemolish(false)}
              className="px-3 py-2.5 md:py-2 rounded-lg bg-[#1d344c] hover:bg-[#26425f] text-[12px] font-semibold text-white cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

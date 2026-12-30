export type BuildingCode =
  | 'R'
  | 'N'
  | 'S'
  | 'U'
  | 'K'
  | 'P'
  | 'W'
  | 'H'
  | 'B'
  | 'G'
  | 'F'
  | 'L'
  | 'V'
  | 'M'
  | 'T'
  | 'A'
  | 'C'
  | 'D'
  | 'E'
  | 'I';

export type TileValue = '' | '~' | BuildingCode;

export type BuildCategory = 'hunian' | 'pangan' | 'kerja' | 'publik';

export type ToolMode = '' | '+' | 'x' | BuildingCode;

export type MapOverlayMode = 'normal' | 'bahagia' | 'properti';

export type DrawerTab = 'bangun' | 'warga' | 'ekonomi' | 'kebijakan' | 'properti' | 'usaha' | 'jurnal' | null;

export type PopupHub = 'bangun' | 'ekonomi' | 'kota' | null;

export type GameScreen = 'TITLE' | 'PLAYING';

export type TransportMode = 'jalan' | 'bus' | 'motor' | 'mobil';

export interface BuildingDef {
  code: BuildingCode;
  name: string;
  color: string;
  cost: number;
  capacity: number;
  category?: BuildCategory;
  buildable: boolean;
  business?: boolean;
  shortDesc: string;
}

export const BUILDINGS: Record<BuildingCode, BuildingDef> = {
  R: { code: 'R', name: 'Rumah', color: '#e59a5b', cost: 60, capacity: 4, category: 'hunian', buildable: true, shortDesc: '4 rumah' },
  N: { code: 'N', name: 'Apartemen', color: '#457b9d', cost: 150, capacity: 12, category: 'hunian', buildable: true, shortDesc: '12 unit' },
  F: { code: 'F', name: 'Sawah', color: '#b7c95b', cost: 50, capacity: 6, category: 'pangan', buildable: true, shortDesc: '6 petani' },
  L: { code: 'L', name: 'Peternakan', color: '#d4a373', cost: 70, capacity: 6, category: 'pangan', buildable: true, shortDesc: '6 staf' },
  V: { code: 'V', name: 'Tambak Ikan', color: '#48a9c5', cost: 70, capacity: 5, category: 'pangan', buildable: true, shortDesc: '5 staf' },
  W: { code: 'W', name: 'Pasar', color: '#e56b6f', cost: 100, capacity: 8, category: 'kerja', buildable: true, shortDesc: '8 staf' },
  K: { code: 'K', name: 'Kantor', color: '#4d96d9', cost: 200, capacity: 10, category: 'kerja', buildable: true, shortDesc: '10 staf' },
  P: { code: 'P', name: 'Pabrik', color: '#8795a1', cost: 250, capacity: 12, category: 'kerja', buildable: true, shortDesc: '12 staf' },
  B: { code: 'B', name: 'Bank', color: '#2bb3a3', cost: 220, capacity: 6, category: 'kerja', buildable: true, shortDesc: '6 staf' },
  S: { code: 'S', name: 'Sekolah', color: '#f2c94c', cost: 150, capacity: 5, category: 'publik', buildable: true, shortDesc: '5 guru' },
  U: { code: 'U', name: 'Universitas', color: '#9b7ede', cost: 300, capacity: 7, category: 'publik', buildable: true, shortDesc: '7 dosen' },
  H: { code: 'H', name: 'Rumah Sakit', color: '#f4f4f4', cost: 300, capacity: 8, category: 'publik', buildable: true, shortDesc: '8 staf' },
  G: { code: 'G', name: 'Balai Kota', color: '#b5838d', cost: 300, capacity: 6, category: 'publik', buildable: true, shortDesc: '6 ASN' },
  M: { code: 'M', name: 'Taman', color: '#3f9d5a', cost: 40, capacity: 0, category: 'publik', buildable: true, shortDesc: 'Ruang hijau' },
  T: { code: 'T', name: 'Terminal Bus', color: '#f5a623', cost: 120, capacity: 6, category: 'publik', buildable: true, shortDesc: '6 supir' },
  // Citizen-opened businesses (not manually built)
  A: { code: 'A', name: 'Warung', color: '#f4845f', cost: 40, capacity: 4, buildable: false, business: true, shortDesc: 'Usaha warga' },
  C: { code: 'C', name: 'Kafe', color: '#a47148', cost: 60, capacity: 5, buildable: false, business: true, shortDesc: 'Usaha warga' },
  D: { code: 'D', name: 'Bengkel', color: '#6c757d', cost: 70, capacity: 5, buildable: false, business: true, shortDesc: 'Usaha warga' },
  E: { code: 'E', name: 'Startup', color: '#06b6d4', cost: 120, capacity: 7, buildable: false, business: true, shortDesc: 'Usaha warga' },
  I: { code: 'I', name: 'Konveksi', color: '#c77dff', cost: 100, capacity: 8, buildable: false, business: true, shortDesc: 'Usaha warga' },
};

export const BUILD_CATEGORIES: { id: BuildCategory; label: string; items: BuildingCode[] }[] = [
  { id: 'hunian', label: 'Hunian', items: ['R', 'N'] },
  { id: 'pangan', label: 'Pangan', items: ['F', 'L', 'V'] },
  { id: 'kerja', label: 'Ekonomi', items: ['W', 'K', 'P', 'B'] },
  { id: 'publik', label: 'Publik', items: ['M', 'T', 'S', 'U', 'H', 'G'] },
];

export interface JobDef {
  name: string;
  building: BuildingCode | 'Z';
  eduReq: number;
  degree: string;
  baseSalary: number;
}

export const JOBS: JobDef[] = [
  { name: 'Petani', building: 'F', eduReq: 0, degree: '', baseSalary: 3 },
  { name: 'Buruh Pabrik', building: 'P', eduReq: 0, degree: '', baseSalary: 4 },
  { name: 'Pedagang', building: 'W', eduReq: 0, degree: '', baseSalary: 4 },
  { name: 'Teknisi', building: 'P', eduReq: 1, degree: 'A.Md.T.', baseSalary: 6 },
  { name: 'Perawat', building: 'H', eduReq: 1, degree: 'A.Md.Kep.', baseSalary: 6 },
  { name: 'Guru', building: 'S', eduReq: 2, degree: 'S.Pd.', baseSalary: 6 },
  { name: 'Akuntan', building: 'K', eduReq: 2, degree: 'S.Ak.', baseSalary: 9 },
  { name: 'Programmer', building: 'K', eduReq: 2, degree: 'S.Kom.', baseSalary: 12 },
  { name: 'Manajer', building: 'K', eduReq: 2, degree: 'S.M.', baseSalary: 13 },
  { name: 'Insinyur', building: 'P', eduReq: 2, degree: 'S.T.', baseSalary: 11 },
  { name: 'Analis Bank', building: 'B', eduReq: 2, degree: 'S.E.', baseSalary: 10 },
  { name: 'ASN', building: 'G', eduReq: 2, degree: 'S.AP.', baseSalary: 7 },
  { name: 'Dokter', building: 'H', eduReq: 3, degree: 'dr.', baseSalary: 18 },
  { name: 'Dosen', building: 'U', eduReq: 3, degree: 'M.M.', baseSalary: 12 },
  { name: 'Pengusaha', building: 'Z', eduReq: 0, degree: '', baseSalary: 99 }, // index 14 (OWNER_JOB_ID)
  { name: 'Pramuniaga', building: 'A', eduReq: 0, degree: '', baseSalary: 3.5 },
  { name: 'Barista', building: 'C', eduReq: 0, degree: '', baseSalary: 3.5 },
  { name: 'Montir', building: 'D', eduReq: 0, degree: '', baseSalary: 4.5 },
  { name: 'Developer', building: 'E', eduReq: 2, degree: 'S.Kom.', baseSalary: 11 },
  { name: 'Penjahit', building: 'I', eduReq: 0, degree: '', baseSalary: 4 },
  { name: 'Peternak', building: 'L', eduReq: 0, degree: '', baseSalary: 4 },
  { name: 'Pembudidaya', building: 'V', eduReq: 0, degree: '', baseSalary: 4 },
  { name: 'Supir Bus', building: 'T', eduReq: 0, degree: '', baseSalary: 4.5 },
];

export const OWNER_JOB_ID = 14;

export type CrisisKey = 'inflasi' | 'resesi' | 'wabah' | 'kredit macet' | 'banjir' | 'boom';

export const CRISES: Record<CrisisKey, { label: string; desc: string; eco: number; severity: 'bad' | 'good' }> = {
  inflasi: { label: 'Inflasi Tinggi', desc: 'Harga melonjak tajam. Coba naikkan suku bunga acuan.', eco: 1, severity: 'bad' },
  resesi: { label: 'Resesi', desc: 'Ekonomi melambat. Coba turunkan suku bunga atau pajak.', eco: 0.6, severity: 'bad' },
  wabah: { label: 'Wabah Penyakit', desc: 'Kesehatan warga turun. Coba naikkan anggaran kesehatan.', eco: 0.8, severity: 'bad' },
  'kredit macet': { label: 'Kredit Macet', desc: 'Bunga pinjaman usaha, KPR & warga melonjak. Turunkan suku bunga.', eco: 0.9, severity: 'bad' },
  banjir: { label: 'Banjir Besar', desc: 'Banjir merusak usaha dan kesehatan warga kota.', eco: 0.9, severity: 'bad' },
  boom: { label: 'Ledakan Ekonomi', desc: 'Pertumbuhan pesat! Waspadai lonjakan inflasi.', eco: 1.4, severity: 'good' },
};

export interface MissionDef {
  title: string;
  desc: string;
  costFactor: number;
  penalty: { eco?: number; hap?: number; food?: number; banjir?: number; m: number };
}

export const MISSIONS: MissionDef[] = [
  {
    title: 'Jembatan rusak!',
    desc: 'Jalur utama terputus, truk logistik dan warga harus memutar jauh.',
    costFactor: 0.15,
    penalty: { eco: -0.06, m: 12 },
  },
  {
    title: 'Tanggul retak!',
    desc: 'Sawah, tambak, dan area usaha warga terancam diterjang banjir.',
    costFactor: 0.2,
    penalty: { m: 4, banjir: 1 },
  },
  {
    title: 'Guru mogok!',
    desc: 'Sekolah berhenti beroperasi sementara dan orang tua mulai mengeluh.',
    costFactor: 0.08,
    penalty: { hap: -8, m: 8 },
  },
  {
    title: 'Wabah ternak!',
    desc: 'Pasokan daging dan telur di pasar kota terancam menyusut drastis.',
    costFactor: 0.1,
    penalty: { food: -0.35, m: 9 },
  },
];

export type PolicyKey =
  | 'rate'
  | 'tax'
  | 'ppn'
  | 'pajakKendaraan'
  | 'pajakPbb'
  | 'pajakUsaha'
  | 'bansos'
  | 'umr'
  | 'spangan'
  | 'transit'
  | 'sub'
  | 'kes'
  | 'infra';

export interface PolicyField {
  key: PolicyKey;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  desc: string;
}

export const POLICY_GROUPS: { id: string; title: string; tab: 'ekonomi' | 'publik'; fields: PolicyField[] }[] = [
  {
    id: 'moneter',
    title: 'Moneter',
    tab: 'ekonomi',
    fields: [
      { key: 'rate', label: 'Suku bunga acuan', min: 0, max: 20, step: 0.25, unit: '%', desc: 'Naik: inflasi turun, tetapi bunga kredit usaha, KPR, dan pinjaman warga ikut naik.' },
    ],
  },
  {
    id: 'fiskal',
    title: 'Fiskal & Pajak',
    tab: 'ekonomi',
    fields: [
      { key: 'tax', label: 'Pajak penghasilan (PPh)', min: 0, max: 40, step: 1, unit: '%', desc: 'Menambah kas kota, tetapi menekan tabungan warga.' },
      { key: 'ppn', label: 'PPN belanja', min: 0, max: 25, step: 1, unit: '%', desc: 'Menambah kas kota, mendorong harga dan menekan daya beli.' },
      { key: 'pajakUsaha', label: 'Pajak usaha / UMKM', min: 0, max: 35, step: 1, unit: '%', desc: 'Dipotong dari laba usaha warga. Terlalu tinggi memicu kebangkrutan.' },
      { key: 'pajakPbb', label: 'Pajak tanah & bangunan (PBB)', min: 0, max: 10, step: 0.5, unit: '%/th', desc: 'Dipungut dari pemilik rumah/apartemen swasta berdasarkan nilai pasar.' },
      { key: 'pajakKendaraan', label: 'Pajak kendaraan pribadi', min: 0, max: 20, step: 1, unit: '%', desc: 'Dipungut dari pemilik motor/mobil. Mendorong warga pindah ke bus.' },
      { key: 'bansos', label: 'Bansos rutin per warga', min: 0, max: 2, step: 0.1, unit: ' jt/bln', desc: 'Meningkatkan daya beli dan inflasi; membebani kas.' },
    ],
  },
  {
    id: 'kerja',
    title: 'Tenaga Kerja',
    tab: 'ekonomi',
    fields: [
      { key: 'umr', label: 'Upah minimum (UMR)', min: 1, max: 10, step: 0.5, unit: ' jt', desc: 'Terlalu tinggi berisiko memicu PHK dan inflasi.' },
    ],
  },
  {
    id: 'pangan',
    title: 'Pangan & Transportasi',
    tab: 'publik',
    fields: [
      { key: 'spangan', label: 'Subsidi pangan', min: 0, max: 100, step: 5, unit: '', desc: 'Menambah pasokan pangan dan meredam inflasi.' },
      { key: 'transit', label: 'Subsidi transportasi umum', min: 0, max: 100, step: 5, unit: '', desc: 'Efektif bersama Terminal Bus agar kemacetan turun drastis.' },
    ],
  },
  {
    id: 'layanan',
    title: 'Pelayanan Publik',
    tab: 'publik',
    fields: [
      { key: 'sub', label: 'Subsidi pendidikan', min: 0, max: 100, step: 5, unit: '', desc: 'Meningkatkan peluang warga menempuh kuliah D3–S2.' },
      { key: 'kes', label: 'Anggaran kesehatan', min: 0, max: 100, step: 5, unit: '', desc: 'Menaikkan derajat kesehatan dan harapan hidup.' },
      { key: 'infra', label: 'Anggaran infrastruktur', min: 0, max: 100, step: 5, unit: '', desc: 'Mendorong permintaan dan nilai properti kota.' },
    ],
  },
];

export interface Citizen {
  id: number;
  tr: string;
  s: 'L' | 'P';
  n: string;
  age: number;
  edu: number;
  job: number;
  work: number | null;
  home: number | null;
  cash: number;
  hap: number;
  hp: number;
  sp: number;
  kid: number;
  study: number;
  next?: number;
  ortu?: number;
  low?: number;
  x: number;
  y: number;
  path: [number, number][];
  key?: string;
  wait?: number;
  mode?: TransportMode;
  // Kredit warga & KPR
  debt?: number;
  kprTile?: number | null;
  loanTerm?: number;
  loanRate?: number;
  creditScore?: number;
  rentPaid?: number;
  propIncome?: number;
  lastInstallment?: number;
}

export interface PropertyRecord {
  i: number;
  t: 'R' | 'N';
  ownerId: number | null; // null = Pemkot
  value: number;
  rentPerUnit: number;
  boughtPrice: number;
  boughtMonth: number;
  lastRentIncome: number;
  pbbPaid: number;
  privateBuilt?: boolean;
}

export interface Business {
  i: number;
  t: BuildingCode;
  o: number;
  n: string;
  kas: number;
  utang: number;
  umur: number;
  laba: number;
  ambil: number;
  omzet: number;
  sewa: number;
  bunga: number;
}

export interface Modifier {
  eco?: number;
  hap?: number;
  food?: number;
  banjir?: number;
  m: number;
}

export interface CityLogEntry {
  text: string;
  category: 'info' | 'ekonomi' | 'krisis' | 'warga' | 'properti';
  month: number;
}

export interface CityState {
  seed: number;
  biz: Business[];
  props: PropertyRecord[];
  tutup: number;
  foreclosed: number;
  crisis: boolean;
  b: TileValue[];
  a: Citizen[];
  m: number;
  id: number;
  kas: number;
  tax: number;
  umr: number;
  sub: number;
  price: number;
  eco: number;
  ev: 0 | CrisisKey;
  evT?: number;
  auto: boolean;
  gdp: number;
  hist: [number, number, number, number, number][]; // pop, gdp, infl, tpt, ipm
  log: (string | CityLogEntry)[];
  rate: number;
  ppn: number;
  pajakKendaraan: number;
  pajakPbb: number;
  pajakUsaha: number;
  kes: number;
  infra: number;
  bansos: number;
  debt: number;
  sat: number;
  mods: Modifier[];
  tm: number;
  next: number;
  missionIntervalV2?: boolean;
  belanja: number;
  misi: number | null;
  lalu?: number;
  pergi: number;
  krisisSat: number;
  transit: number;
  spangan: number;
  food: number;
  infl: number;
  dem: number;
  bal: number;
  over?: 1;
  overReason?: string;
  peakPop?: number;
  lastRentRevenue?: number;
  lastPbbRevenue?: number;
  lastVehicleTaxRevenue?: number;
  lastBusinessTaxRevenue?: number;
  lastBusRevenue?: number;
  lastIncomeTaxRevenue?: number;
  lastPpnRevenue?: number;
}

export interface CashDeltaItem {
  id: number;
  amount: number;
}

export interface CityStats {
  ahh: number;
  mys: number;
  eys: number;
  pdbk: number;
  ppp: number;
  ih: number;
  ie: number;
  ii: number;
  ipm: number;
  gini: number;
  nj: number;
  workCount: number;
  lfCount: number;
  tpt: number;
  tpak: number;
  miskin: number;
  hap: number;
  tumbuh: number;
  tab: number;
  dr: number;
  macet: number;
  debtLimit: number;
  // Kredit warga & properti
  citizenDebtTotal: number;
  borrowerCount: number;
  kprCount: number;
  nplRatio: number;
  avgCreditScore: number;
  ownedPropCount: number;
  totalPropCount: number;
  avgPropValue: number;
}

export interface SaveSlotMeta {
  slotId: number;
  name: string;
  seed: number;
  month: number;
  pop: number;
  kas: number;
  ipm: number;
  updatedAt: number;
  empty: boolean;
}

export interface ToastItem {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'good';
}

export interface FloatingEmoji {
  text: string;
  end: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export const formatRp = (n: number): string =>
  'Rp' + n.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';

export const formatRpShort = (n: number): string => {
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}M`;
  return `${Math.round(n)}jt`;
};

export const formatDate = (m: number): string =>
  `Th ${1 + ((m / 12) | 0)}, Bln ${(m % 12) + 1}`;

export const EDU_LABELS = ['SMA', 'D3', 'S1', 'Profesi/S2'];

export function citizenMood(p: Citizen): string {
  if (p.hp < 35) return 'Badanku kurang sehat…';
  if ((p.debt || 0) > 40 && (p.creditScore ?? 70) < 40) return 'Cicilan KPR terasa sangat berat.';
  if (p.cash < 0) return 'Tabungan habis, utang menumpuk.';
  if (p.study) return 'Fokus kuliah agar cepat lulus!';
  if (p.age < 18) return 'Ayo bermain di taman kota!';
  if (p.job < 0) return 'Sedang mencari pekerjaan baru.';
  if (p.home === null) return 'Belum kebagian rumah tinggal.';
  if ((p.propIncome || 0) > 0.5) return 'Senang dapat pemasukan sewa properti!';
  if (p.hap > 75) return 'Hidup di kota ini nyaman sekali!';
  return 'Bekerja, pulang, menabung.';
}

export function isHouseholdHead(p: Citizen, all: Citizen[]): boolean {
  if (p.age < 18 && p.ortu && all.some((o) => o.id === p.ortu && o.home === p.home)) return false;
  if (p.sp && p.id > p.sp && all.some((o) => o.id === p.sp && o.home === p.home)) return false;
  return true;
}

export function countHouseholdsInTile(tileIdx: number, all: Citizen[]): number {
  let count = 0;
  for (const p of all) {
    if (p.home === tileIdx && isHouseholdHead(p, all)) count++;
  }
  return count;
}

export const colOf = (i: number) => (i % 20) * 6 + 1;
export const rowOf = (i: number) => ((i / 20) | 0) * 6 + 1;

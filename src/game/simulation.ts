import {
  deleteSaveSlot,
  getActiveSlotId,
  listSaveSlots,
  loadFromSlot,
  migrateLegacySaveIfNeeded,
  renameSaveSlot,
  saveToSlot,
  setActiveSlotId,
} from './saves';
import {
  BUILDINGS,
  BuildingCode,
  CRISES,
  CityLogEntry,
  CityState,
  CityStats,
  Citizen,
  CrisisKey,
  FloatingEmoji,
  JOBS,
  MISSIONS,
  OWNER_JOB_ID,
  Particle,
  PolicyKey,
  PropertyRecord,
  SaveSlotMeta,
  colOf,
  countHouseholdsInTile,
  formatDate,
  isHouseholdHead,
  rowOf,
} from './types';

const TRAITS = ['Ambisius', 'Hemat', 'Malas', 'Inovatif', 'Biasa', 'Biasa'];
const FIRST_NAMES = {
  L: ['Budi', 'Agus', 'Rizky', 'Dimas', 'Andi', 'Bayu', 'Fajar', 'Eko', 'Hendra', 'Yoga', 'Raka', 'Farhan'],
  P: ['Sari', 'Dewi', 'Putri', 'Ayu', 'Rina', 'Nisa', 'Laras', 'Wulan', 'Citra', 'Maya', 'Nadia', 'Intan'],
};
const LAST_NAMES = ['Pratama', 'Wijaya', 'Santoso', 'Lestari', 'Saputra', 'Nugroho', 'Utami', 'Hidayat', 'Kusuma', 'Mahendra'];
const SPEED_MAP: Record<string, number> = { jalan: 2.2, bus: 4.5, motor: 6, mobil: 5.5 };

const randInt = (n: number) => (Math.random() * n) | 0;
const pick = <T,>(arr: readonly T[]): T => arr[randInt(arr.length)];

export function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function coastRadiusFn(seed: number) {
  const r = mulberry32(seed);
  const f = [r() * 7, r() * 7, r() * 7, r() * 7];
  return (a: number) =>
    0.93 +
    0.06 * Math.sin(2 * a + f[0]) +
    0.05 * Math.sin(3 * a + f[1]) +
    0.03 * Math.sin(5 * a + f[2]) +
    0.015 * Math.sin(11 * a + f[3]);
}

export function isLandTile(i: number, radiusFn: (a: number) => number): boolean {
  const x = (i % 20) * 96;
  const y = ((i / 20) | 0) * 96;
  return (
    [
      [0, 0],
      [112, 0],
      [0, 112],
      [112, 112],
    ] as const
  ).every(([a, b]) => {
    const nx = (x + a - 968) / 1030;
    const ny = (y + b - 680) / 730;
    return Math.hypot(nx, ny) < radiusFn(Math.atan2(ny, nx)) - 0.015;
  });
}

export interface SimCallbacks {
  onToast: (text: string, tone: 'info' | 'warn' | 'good') => void;
  onMission: () => void;
  onAlertSound: () => void;
  onCoinSound: () => void;
  onGameOver: () => void;
}

export class CitySimulation {
  public W: CityState;
  public day = 0;
  public speed = 1;
  public activeSlotId: number;
  public emojis = new Map<number, FloatingEmoji>();
  public particles: Particle[] = [];
  private cb: SimCallbacks;
  private hadExistingSave = false;

  constructor(cb: SimCallbacks) {
    this.cb = cb;
    migrateLegacySaveIfNeeded();
    this.activeSlotId = getActiveSlotId();
    const loaded = loadFromSlot(this.activeSlotId);
    if (loaded) {
      this.hadExistingSave = true;
      this.W = loaded;
      this.ensureDefaults();
      this.syncProperties();
    } else {
      // Fall back to any non-empty slot before creating fresh city
      const firstUsed = listSaveSlots().find((s) => !s.empty);
      if (firstUsed) {
        const alt = loadFromSlot(firstUsed.slotId);
        if (alt) {
          this.activeSlotId = firstUsed.slotId;
          setActiveSlotId(firstUsed.slotId);
          this.hadExistingSave = true;
          this.W = alt;
          this.ensureDefaults();
          this.syncProperties();
          return;
        }
      }
      this.hadExistingSave = false;
      this.W = this.createEmptyState();
      this.generateNewIsland(undefined, false);
    }
  }

  public hasExistingSave(): boolean {
    return this.hadExistingSave || listSaveSlots().some((s) => !s.empty);
  }

  public getSaveSlots(): SaveSlotMeta[] {
    return listSaveSlots();
  }

  public loadSlot(slotId: number): boolean {
    const data = loadFromSlot(slotId);
    if (!data) return false;
    this.activeSlotId = slotId;
    setActiveSlotId(slotId);
    this.W = data;
    this.day = 0;
    this.speed = data.misi !== null || data.over ? 0 : 1;
    this.emojis.clear();
    this.particles = [];
    this.hadExistingSave = true;
    this.ensureDefaults();
    this.syncProperties();
    return true;
  }

  public saveToSlotNumber(slotId: number, customName?: string): boolean {
    this.activeSlotId = slotId;
    setActiveSlotId(slotId);
    const ipm = this.calcStats().ipm;
    const ok = saveToSlot(slotId, this.W, customName, ipm);
    if (ok) this.hadExistingSave = true;
    return ok;
  }

  public renameSlot(slotId: number, newName: string) {
    renameSaveSlot(slotId, newName);
  }

  public deleteSlot(slotId: number) {
    deleteSaveSlot(slotId);
    this.hadExistingSave = listSaveSlots().some((s) => !s.empty);
  }

  private createEmptyState(): CityState {
    return {
      seed: 1,
      biz: [],
      props: [],
      tutup: 0,
      foreclosed: 0,
      crisis: true,
      b: Array(280).fill(''),
      a: [],
      m: 0,
      id: 1,
      kas: 300,
      tax: 10,
      umr: 3,
      sub: 30,
      price: 100,
      eco: 1,
      ev: 0,
      auto: true,
      gdp: 0,
      hist: [],
      log: [],
      rate: 5.75,
      ppn: 11,
      pajakKendaraan: 5,
      pajakPbb: 2,
      pajakUsaha: 10,
      kes: 30,
      infra: 30,
      bansos: 0,
      debt: 0,
      sat: 60,
      mods: [],
      tm: 0,
      next: 12, // 2x longer than original 6
      missionIntervalV2: true,
      belanja: 0,
      misi: null,
      pergi: 0,
      krisisSat: 0,
      transit: 30,
      spangan: 0,
      food: 1,
      infl: 3,
      dem: 1,
      bal: 0,
      peakPop: 12,
      lastRentRevenue: 0,
      lastPbbRevenue: 0,
      lastVehicleTaxRevenue: 0,
      lastBusinessTaxRevenue: 0,
      lastBusRevenue: 0,
      lastIncomeTaxRevenue: 0,
      lastPpnRevenue: 0,
    };
  }

  private ensureDefaults() {
    const defaults: Partial<CityState> = {
      props: [],
      foreclosed: 0,
      rate: 5.75,
      ppn: 11,
      pajakKendaraan: 5,
      pajakPbb: 2,
      pajakUsaha: 10,
      kes: 30,
      infra: 30,
      bansos: 0,
      debt: 0,
      sat: 60,
      mods: [],
      tm: 0,
      next: 12,
      belanja: 0,
      misi: null,
      pergi: 0,
      krisisSat: 0,
      transit: 30,
      spangan: 0,
      food: 1,
      infl: 3,
      dem: 1,
      bal: 0,
      peakPop: this.W.a.length,
      lastRentRevenue: 0,
      lastPbbRevenue: 0,
      lastVehicleTaxRevenue: 0,
      lastBusinessTaxRevenue: 0,
      lastBusRevenue: 0,
      lastIncomeTaxRevenue: 0,
      lastPpnRevenue: 0,
    };
    for (const k of Object.keys(defaults) as (keyof CityState)[]) {
      if (this.W[k] === undefined) {
        (this.W as unknown as Record<string, unknown>)[k] = defaults[k];
      }
    }
    // Migrate existing saves once to 2x slower mission interval
    if (!this.W.missionIntervalV2) {
      this.W.missionIntervalV2 = true;
      if (this.W.misi === null && this.W.next < 10) {
        this.W.next = Math.max(10, this.W.next * 2);
      }
    }
    for (const p of this.W.a) {
      if (p.debt === undefined) p.debt = 0;
      if (p.kprTile === undefined) p.kprTile = null;
      if (p.loanTerm === undefined) p.loanTerm = 0;
      if (p.loanRate === undefined) p.loanRate = this.W.rate + 3.5;
      if (p.creditScore === undefined) p.creditScore = 70;
      if (p.rentPaid === undefined) p.rentPaid = 0;
      if (p.propIncome === undefined) p.propIncome = 0;
      if (p.lastInstallment === undefined) p.lastInstallment = 0;
    }
  }

  public save() {
    const ipm = this.calcStats().ipm;
    saveToSlot(this.activeSlotId, this.W, undefined, ipm);
  }

  public generateNewIsland(rawSeed?: number, persistToSlot = true, targetSlotId?: number) {
    if (targetSlotId !== undefined) {
      this.activeSlotId = targetSlotId;
      setActiveSlotId(targetSlotId);
    }
    this.W = this.createEmptyState();
    this.day = 0;
    this.emojis.clear();
    this.particles = [];
    const seed = rawSeed && rawSeed > 0 ? Math.floor(rawSeed) : 1 + randInt(999999);
    this.W.seed = seed;

    const r = mulberry32(seed + 1);
    const radiusFn = coastRadiusFn(seed);
    const c0 = 7 + ((r() * 4) | 0);
    const r0 = 5 + ((r() * 3) | 0);

    this.W.b = Array.from({ length: 280 }, (_, i) => (isLandTile(i, radiusFn) ? '' : '~'));
    const at = (c: number, d: number) => (r0 + d) * 20 + c0 + c;
    const starter: [number, number, BuildingCode][] = [
      [0, 0, 'R'],
      [1, 0, 'R'],
      [0, 1, 'R'],
      [2, 0, 'F'],
      [1, 1, 'W'],
    ];
    starter.forEach(([c, d, t]) => {
      if (this.W.b[at(c, d)] !== undefined) this.W.b[at(c, d)] = t;
    });

    // Small scenic lakes
    for (let n = 0, k = 0; n < 6 && k < 600; k++) {
      const i = (r() * 280) | 0;
      const x = i % 20;
      const y = (i / 20) | 0;
      if (
        !this.W.b[i] &&
        (x < c0 - 1 || x > c0 + 3 || y < r0 - 1 || y > r0 + 2) &&
        [i - 1, i + 1, i - 20, i + 20].every((j) => this.W.b[j] === '')
      ) {
        this.W.b[i] = '~';
        n++;
      }
    }

    this.W.kas = 300;
    for (let i = 0; i < 10; i++) this.spawnCitizen(19 + randInt(25), randInt(10) < 8 ? 0 : 1 + randInt(2));
    for (let i = 0; i < 2; i++) this.spawnCitizen(5 + randInt(10), 0);
    this.syncProperties();
    this.hireAll();
    this.addLog('Kota baru berdiri di pulau #' + seed, 'info');
    this.speed = 1;
    if (persistToSlot) {
      this.hadExistingSave = true;
      saveToSlot(this.activeSlotId, this.W, `Kota #${seed}`, this.calcStats().ipm);
    }
  }

  public getHomeFocus(): { x: number; y: number } {
    const idx = Math.max(0, this.W.b.indexOf('R'));
    return { x: colOf(idx) * 16 + 44, y: rowOf(idx) * 16 + 44 };
  }

  private countTiles(t: BuildingCode): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.W.b.length; i++) {
      if (this.W.b[i] === t) out.push(i);
    }
    return out;
  }

  private findFreeSlot(t: BuildingCode | 'Z'): number | undefined {
    if (t === 'Z') return undefined;
    const candidates = t === 'R' ? this.countTiles('N').concat(this.countTiles('R')) : this.countTiles(t);
    return candidates.find((i) => {
      const code = this.W.b[i] as BuildingCode;
      const cap = BUILDINGS[code]?.capacity ?? 0;
      const used =
        t === 'R'
          ? countHouseholdsInTile(i, this.W.a)
          : this.W.a.filter((p) => p.work === i).length;
      return used < cap;
    });
  }

  public spawnCitizen(age: number, edu: number, forcedHome?: number | null): Citizen {
    const s: 'L' | 'P' = Math.random() < 0.5 ? 'L' : 'P';
    const home = forcedHome !== undefined ? forcedHome : (this.findFreeSlot('R') ?? null);
    const p: Citizen = {
      id: this.W.id++,
      tr: pick(TRAITS),
      s,
      n: `${pick(FIRST_NAMES[s])} ${pick(LAST_NAMES)}`,
      age,
      edu,
      job: -1,
      work: null,
      home,
      cash: 5 + randInt(30),
      hap: 70,
      hp: 90,
      sp: 0,
      kid: 0,
      study: 0,
      x: colOf(home ?? 14) + randInt(5),
      y: rowOf(home ?? 14) + randInt(5),
      path: [],
      debt: 0,
      kprTile: null,
      loanTerm: 0,
      loanRate: this.W.rate + 3.5,
      creditScore: 68 + randInt(14),
      rentPaid: 0,
      propIncome: 0,
      lastInstallment: 0,
    };
    this.W.a.push(p);
    if (this.W.a.length > (this.W.peakPop || 0)) this.W.peakPop = this.W.a.length;
    return p;
  }

  public getPay(p: Citizen): number {
    if (p.job === OWNER_JOB_ID) {
      return this.W.biz.find((b) => b.i === p.work)?.ambil || 0;
    }
    if (p.job < 0) return 0;
    return Math.max(this.W.umr, (JOBS[p.job].baseSalary * this.W.price) / 100);
  }

  public getDebtLimit(): number {
    return Math.max(300, this.W.gdp * 12 * 0.6);
  }

  public getFoodSupply(): number {
    const farmers = this.W.a.filter((p) => {
      const code = p.work !== null ? this.W.b[p.work] : '';
      return code && 'FLV'.includes(code);
    }).length;
    return (farmers * 9) / (this.W.a.length || 1) + this.W.spangan / 200;
  }

  public getCongestion(): number {
    const movingVehicles = this.W.a.filter((p) => p.path.length && (p.mode === 'mobil' || p.mode === 'motor')).length;
    const terminals = this.countTiles('T').length;
    const reduction = Math.min(0.45, terminals * 0.08 * (1 + this.W.transit / 160));
    return Math.max(0, Math.min(0.7, (movingVehicles / 80) * (1 - reduction)));
  }

  private addLog(text: string, category: CityLogEntry['category'] = 'info') {
    this.W.log.unshift({ text: `${formatDate(this.W.m)}: ${text}`, category, month: this.W.m });
    if (this.W.log.length > 80) this.W.log.length = 80;
  }

  private emitEmoji(p: Citizen, text: string) {
    this.emojis.set(p.id, { text, end: Date.now() + 2600 });
  }

  public spawnBurst(wx: number, wy: number, color: string, count = 12, speed = 75) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 12,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 3.5,
        color,
      });
    }
  }

  private notify(text: string, tone: 'info' | 'warn' | 'good' = 'info', category: CityLogEntry['category'] = 'info') {
    this.addLog(text, category);
    this.cb.onToast(text, tone);
  }

  private modSum(key: 'eco' | 'hap' | 'food'): number {
    return this.W.mods.reduce((s, m) => s + (m[key] || 0), 0);
  }

  // ===== PROPERTY VALUATION & SYNC =====
  private calcPropertyValue(tileIdx: number, code: 'R' | 'N'): number {
    const base = BUILDINGS[code].cost * (this.W.price / 100);
    const popFactor = 0.92 + Math.min(0.65, this.W.a.length / 200);
    const infraFactor = 1 + (this.W.infra - 30) * 0.003;
    const tx = tileIdx % 20;
    const ty = (tileIdx / 20) | 0;
    let hoodBonus = 1;
    for (let j = 0; j < 280; j++) {
      if (j === tileIdx) continue;
      const t = this.W.b[j];
      if (!t || t === '~') continue;
      const dist = Math.hypot((j % 20) - tx, ((j / 20) | 0) - ty);
      if (dist > 2.8) continue;
      if (t === 'M') hoodBonus += 0.12;
      else if (t === 'S' || t === 'U') hoodBonus += 0.08;
      else if (t === 'H') hoodBonus += 0.1;
      else if (t === 'B' || t === 'W') hoodBonus += 0.04;
      else if (t === 'P') hoodBonus -= 0.1;
    }
    hoodBonus = Math.max(0.65, Math.min(1.65, hoodBonus));
    return Math.round(base * popFactor * infraFactor * hoodBonus * 10) / 10;
  }

  public syncProperties() {
    const byTile = new Map<number, PropertyRecord>();
    for (const pr of this.W.props) {
      byTile.set(pr.i, pr);
    }
    const next: PropertyRecord[] = [];
    for (let i = 0; i < 280; i++) {
      const t = this.W.b[i];
      if (t !== 'R' && t !== 'N') continue;
      const existing = byTile.get(i);
      const value = this.calcPropertyValue(i, t);
      const cap = BUILDINGS[t].capacity;
      const rentPerUnit = Math.max(0.15, (value * 0.022) / cap);
      if (existing) {
        const validOwner = existing.ownerId !== null && this.W.a.some((p) => p.id === existing.ownerId);
        next.push({
          ...existing,
          t,
          ownerId: validOwner ? existing.ownerId : null,
          value,
          rentPerUnit,
        });
      } else {
        next.push({
          i,
          t,
          ownerId: null,
          value,
          rentPerUnit,
          boughtPrice: value,
          boughtMonth: this.W.m,
          lastRentIncome: 0,
          pbbPaid: 0,
        });
      }
    }
    this.W.props = next;
  }

  private runPropertyAndCredit() {
    this.syncProperties();
    const hasBank = this.countTiles('B').length > 0;
    const crisisSpread = this.W.ev === 'kredit macet' ? 7 : 0;

    // Reset monthly trackers
    for (const p of this.W.a) {
      p.rentPaid = 0;
      p.propIncome = 0;
      p.lastInstallment = 0;
    }

    let cityRent = 0;
    let cityPbb = 0;
    const propByTile = new Map<number, PropertyRecord>();
    for (const pr of this.W.props) {
      pr.lastRentIncome = 0;
      pr.pbbPaid = 0;
      propByTile.set(pr.i, pr);
    }

    // 1. Collect Rent (per household/family unit) & PBB Property Tax
    for (const p of this.W.a) {
      if (p.age < 18 || p.home === null) continue;
      if (!isHouseholdHead(p, this.W.a)) continue;
      const prop = propByTile.get(p.home);
      if (!prop) continue;
      if (prop.ownerId === p.id) continue; // owner lives rent-free
      const rent = prop.rentPerUnit;
      p.cash -= rent;
      p.rentPaid = rent;
      if (prop.ownerId === null) {
        this.W.kas += rent;
        cityRent += rent;
        prop.lastRentIncome += rent;
      } else {
        const owner = this.W.a.find((o) => o.id === prop.ownerId);
        if (owner) {
          owner.cash += rent;
          owner.propIncome = (owner.propIncome || 0) + rent;
          prop.lastRentIncome += rent;
        } else {
          this.W.kas += rent;
          cityRent += rent;
        }
      }
    }

    // PBB (annual configurable % paid monthly by private owners)
    const pbbRate = (this.W.pajakPbb ?? 2) / 100;
    for (const prop of this.W.props) {
      if (prop.ownerId === null) continue;
      const owner = this.W.a.find((o) => o.id === prop.ownerId);
      if (!owner) {
        prop.ownerId = null;
        continue;
      }
      const pbb = (prop.value * pbbRate) / 12;
      owner.cash -= pbb;
      this.W.kas += pbb;
      cityPbb += pbb;
      prop.pbbPaid = pbb;
    }

    this.W.lastRentRevenue = cityRent;
    this.W.lastPbbRevenue = cityPbb;

    // 2. Service Citizen Credit / KPR Loans
    for (const p of this.W.a) {
      const d = p.debt || 0;
      if (d <= 0) continue;
      const effRate = (p.loanRate ?? this.W.rate + 3.5) + crisisSpread;
      const term = Math.max(1, p.loanTerm || 24);
      const interest = (d * effRate) / 1200;
      const principal = Math.min(d, d / term);
      const installment = interest + principal;
      p.lastInstallment = installment;

      if (p.cash >= installment * 0.5) {
        p.cash -= installment;
        p.debt = Math.max(0, d - principal);
        p.loanTerm = Math.max(0, term - 1);
        this.W.kas += interest * 0.12; // subtle banking fee / tax contribution
        p.creditScore = Math.min(100, (p.creditScore ?? 70) + 0.6);
        if (p.debt < 0.1) {
          p.debt = 0;
          p.kprTile = null;
          p.loanTerm = 0;
          this.addLog(`${p.n} melunasi seluruh kredit`, 'properti');
        }
      } else {
        // Missed / partial payment hits credit score
        p.cash -= interest * 0.4;
        p.creditScore = Math.max(5, (p.creditScore ?? 70) - 3.5);
        if (p.creditScore <= 18 && p.kprTile !== null && p.kprTile !== undefined) {
          const prop = propByTile.get(p.kprTile);
          if (prop && prop.ownerId === p.id) {
            prop.ownerId = null;
            this.W.foreclosed++;
            this.emitEmoji(p, '⚠️');
            this.notify(`Bank menyita properti ${p.n} akibat gagal bayar KPR.`, 'warn', 'properti');
          }
          p.debt = Math.max(0, d * 0.25);
          p.kprTile = null;
          p.loanTerm = 0;
        }
      }
    }

    // 3. Citizen Credit (Consumer Loan for temporary cash crunch)
    if (hasBank && this.W.rate < 16) {
      for (const p of this.W.a) {
        if (p.age < 21 || p.age > 58 || p.job < 0 || (p.debt || 0) > 10) continue;
        if (p.cash > -1.5 || (p.creditScore ?? 70) < 48) continue;
        if (Math.random() > 0.22) continue;
        const loanAmt = Math.min(25, Math.max(8, this.getPay(p) * 3.5));
        p.cash += loanAmt;
        p.debt = (p.debt || 0) + loanAmt;
        p.loanTerm = 36;
        p.loanRate = this.W.rate + 4.5;
        this.emitEmoji(p, '🏦');
        this.addLog(`${p.n} mengambil kredit warga Rp${Math.round(loanAmt)} jt`, 'ekonomi');
      }
    }

    // 4. Citizens Buying Existing Pemkot Properties (Cash or KPR)
    const cityProps = this.W.props.filter((pr) => pr.ownerId === null);
    if (cityProps.length > 0) {
      for (const p of this.W.a) {
        if (p.age < 22 || p.age > 58 || p.study > 0 || p.job < 0) continue;
        if ((p.debt || 0) > 0) continue;
        if ((p.creditScore ?? 70) < 50) continue;
        const chance = p.tr === 'Hemat' || p.tr === 'Ambisius' ? 0.035 : 0.015;
        if (Math.random() > chance) continue;

        const target = cityProps.find((pr) => pr.i === p.home) || pick(cityProps);
        if (!target || target.ownerId !== null) continue;
        const price = target.value;
        const salary = this.getPay(p);

        // Cash purchase
        if (p.cash >= price * 1.1) {
          p.cash -= price;
          this.W.kas += price;
          target.ownerId = p.id;
          target.boughtPrice = price;
          target.boughtMonth = this.W.m;
          this.emitEmoji(p, '🏠');
          this.addLog(`${p.n} membeli ${BUILDINGS[target.t].name} tunai (Rp${Math.round(price)} jt)`, 'properti');
          continue;
        }

        // KPR mortgage purchase (requires Bank, 20% DP, affordable rate)
        if (hasBank && this.W.rate <= 14) {
          const dp = price * 0.2;
          const loanAmt = price - dp;
          const estMonthly = loanAmt / 120 + (loanAmt * (this.W.rate + 3.5)) / 1200;
          if (p.cash >= dp && estMonthly <= salary * 0.55) {
            p.cash -= dp;
            this.W.kas += price; // bank disburses full purchase price to Pemkot
            p.debt = loanAmt;
            p.kprTile = target.i;
            p.loanTerm = 120;
            p.loanRate = this.W.rate + 3.5;
            target.ownerId = p.id;
            target.boughtPrice = price;
            target.boughtMonth = this.W.m;
            this.emitEmoji(p, '🔑');
            this.addLog(`${p.n} membeli ${BUILDINGS[target.t].name} via KPR (Rp${Math.round(price)} jt)`, 'properti');
          }
        }
      }
    }

    // 5. Wealthy Citizens Building Private Homes / Apartments when demand is tight
    const totalHomeCap = this.W.props.reduce((s, pr) => s + BUILDINGS[pr.t].capacity, 0) || 1;
    const totalHouseholds = this.W.props.reduce((s, pr) => s + countHouseholdsInTile(pr.i, this.W.a), 0);
    const occupancy = totalHouseholds / totalHomeCap;
    if (occupancy > 0.72) {
      const emptyTiles = this.W.b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (emptyTiles.length >= 6) {
        for (const p of this.W.a) {
          if (p.age < 25 || p.age > 58 || p.cash < 85 || (p.debt || 0) > 20) continue;
          if (Math.random() > 0.008 * (p.tr === 'Ambisius' || p.tr === 'Inovatif' ? 2.5 : 1)) continue;
          const buildCode: 'R' | 'N' = occupancy > 0.88 && (p.cash >= 165 || hasBank) ? 'N' : 'R';
          const cost = Math.round(BUILDINGS[buildCode].cost * (this.W.price / 100));
          const dp = hasBank ? cost * 0.45 : cost;
          if (p.cash < dp) continue;

          const tile = pick(emptyTiles);
          this.W.b[tile] = buildCode;
          const loanNeeded = Math.max(0, cost - p.cash * 0.8);
          const cashUsed = cost - loanNeeded;
          p.cash -= cashUsed;
          if (loanNeeded > 0) {
            p.debt = (p.debt || 0) + loanNeeded;
            p.kprTile = tile;
            p.loanTerm = 120;
            p.loanRate = this.W.rate + 3.5;
          }
          const val = this.calcPropertyValue(tile, buildCode);
          this.W.props.push({
            i: tile,
            t: buildCode,
            ownerId: p.id,
            value: val,
            rentPerUnit: Math.max(0.15, (val * 0.022) / BUILDINGS[buildCode].capacity),
            boughtPrice: cost,
            boughtMonth: this.W.m,
            lastRentIncome: 0,
            pbbPaid: 0,
            privateBuilt: true,
          });
          this.spawnBurst(colOf(tile) * 16 + 40, rowOf(tile) * 16 + 40, '#f5b025', 12, 85);
          this.emitEmoji(p, '🏗️');
          this.notify(`${p.n} membangun ${BUILDINGS[buildCode].name} pribadi.`, 'good', 'properti');
          break;
        }
      }
    }
  }

  private hireAll() {
    for (const p of this.W.a) {
      if (p.age < 18 || p.age > 60 || p.study > 0) continue;
      const eligible = JOBS.map((_, i) => i)
        .filter((i) => i !== OWNER_JOB_ID && JOBS[i].eduReq <= p.edu && this.findFreeSlot(JOBS[i].building) !== undefined)
        .sort((a, b) => JOBS[b].baseSalary - JOBS[a].baseSalary);
      if (!eligible.length) continue;
      const best = eligible[0];
      const curBuilding = p.job >= 0 ? JOBS[p.job].building : '';
      const lockedFarm = this.W.food < 1.2 && 'FLV'.includes(curBuilding);
      if (p.job < 0 || (JOBS[best].baseSalary > JOBS[p.job].baseSalary * 1.3 && !lockedFarm)) {
        p.job = best;
        p.work = this.findFreeSlot(JOBS[best].building) ?? null;
      }
    }
  }

  private closeBusiness(bIdx: number, reason: string) {
    const biz = this.W.biz[bIdx];
    if (!biz) return;
    for (const p of this.W.a) {
      if (p.work === biz.i) {
        p.work = null;
        p.job = -1;
        p.key = '';
        this.emitEmoji(p, '💥');
      }
    }
    this.W.b[biz.i] = '';
    this.W.biz.splice(bIdx, 1);
    this.W.tutup++;
    this.addLog(`${biz.n} ${reason}`, 'ekonomi');
  }

  private runBusinesses() {
    const totalSlots = this.W.biz.reduce((s, b) => s + (BUILDINGS[b.t]?.capacity || 4), 0) || 1;
    const footTraffic = Math.min(1.2, Math.max(0.65, this.W.a.length / (totalSlots * 2)));
    const bizTaxRate = this.W.pajakUsaha ?? 10;
    let bizTaxTotal = 0;

    for (const biz of [...this.W.biz]) {
      const idx = this.W.biz.indexOf(biz);
      if (idx < 0) continue;
      const owner = this.W.a.find((p) => p.id === biz.o);
      if (!owner) {
        this.closeBusiness(idx, 'tutup karena pemilik tiada');
        continue;
      }
      const staff = this.W.a.filter((p) => p.work === biz.i && p.id !== biz.o);
      const wages = staff.reduce((s, p) => s + this.getPay(p), 0);
      const skill = owner.tr === 'Inovatif' ? 1.25 : owner.tr === 'Malas' ? 0.8 : 1;
      biz.omzet = (wages * 1.4 + (6 * this.W.price) / 100) * this.W.dem * footTraffic * skill * (0.75 + Math.random() * 0.5);
      biz.sewa = (BUILDINGS[biz.t].cost * 0.03 * this.W.price) / 100;
      biz.bunga = (biz.utang * (this.W.rate + 4 + (this.W.ev === 'kredit macet' ? 8 : 0))) / 1200;

      let profit = biz.omzet - wages - biz.sewa - biz.bunga;
      if (profit > 0) {
        const tx = (profit * bizTaxRate) / 100;
        this.W.kas += tx;
        bizTaxTotal += tx;
        profit -= tx;
      }
      this.W.kas += biz.sewa;
      biz.laba = profit;
      biz.ambil = Math.max(0, profit * 0.6);
      biz.kas += profit - biz.ambil;
      biz.umur++;

      if (biz.kas > 20 && biz.utang > 0) {
        const repay = Math.min(biz.utang, biz.kas - 20);
        biz.utang -= repay;
        biz.kas -= repay;
      }

      if (biz.kas < -25) {
        owner.cash -= biz.utang * 0.5;
        this.closeBusiness(idx, 'bangkrut');
      } else if (biz.kas < -8 && staff.length > 0) {
        const fired = pick(staff);
        fired.job = -1;
        fired.work = null;
        this.addLog(`${biz.n} mem-PHK ${fired.n}`, 'ekonomi');
      }
    }
    this.W.lastBusinessTaxRevenue = bizTaxTotal;

    // Citizens starting new businesses
    for (const p of this.W.a) {
      if (p.age < 21 || p.age > 55 || p.study || p.job === OWNER_JOB_ID) continue;
      const chance = 0.001 * (p.tr === 'Ambisius' ? 5 : 1) * Math.max(0.1, 1 - (this.W.rate - 5.75) * 0.08);
      if (Math.random() > chance) continue;

      const empty = this.W.b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (empty.length < 12) break;
      const code: BuildingCode = pick(p.edu >= 2 ? ['A', 'C', 'E', 'E'] : ['A', 'C', 'D', 'I']);
      const modal = (BUILDINGS[code].cost * this.W.price) / 100;
      const loan = Math.max(0, modal - Math.max(0, p.cash) * 0.7);
      if (loan > 0 && (!this.countTiles('B').length || this.W.rate > 14)) continue;

      p.cash -= modal - loan;
      const tile = pick(empty);
      this.W.b[tile] = code;
      p.job = OWNER_JOB_ID;
      p.work = tile;
      p.key = '';
      this.W.biz.push({
        i: tile,
        t: code,
        o: p.id,
        n: `${BUILDINGS[code].name} ${p.n.split(' ')[0]}`,
        kas: modal * 0.3,
        utang: loan,
        umur: 0,
        laba: 0,
        ambil: 0,
        omzet: 0,
        sewa: 0,
        bunga: 0,
      });
      this.emitEmoji(p, '🏪');
      this.spawnBurst(colOf(tile) * 16 + 40, rowOf(tile) * 16 + 40, '#f5b025', 10);
      this.addLog(`${p.n} membuka ${BUILDINGS[code].name}${loan ? ' (kredit bank)' : ''}`, 'ekonomi');
    }
  }

  public triggerCrisis(k: CrisisKey) {
    const info = CRISES[k];
    this.W.ev = k;
    this.W.evT = k === 'banjir' ? 3 : 12;
    this.W.eco = info.eco;
    if (k === 'banjir') {
      this.W.biz.forEach((b) => (b.kas -= 15));
      this.W.a.forEach((p) => (p.hp = Math.max(10, p.hp - 8)));
    }
    this.cb.onAlertSound();
    this.notify(`${info.label}: ${info.desc}`, info.severity === 'good' ? 'good' : 'warn', 'krisis');
  }

  public triggerSpecialBansos(): boolean {
    const cost = this.W.a.length * 2;
    if (this.W.kas < cost) {
      this.notify(`Kas tidak cukup untuk bansos massal (butuh Rp${cost} jt).`, 'warn', 'ekonomi');
      return false;
    }
    this.W.kas -= cost;
    this.W.a.forEach((p) => {
      p.cash += 2;
      p.hap = Math.min(100, p.hap + 10);
      this.emitEmoji(p, '💰');
    });
    this.cb.onCoinSound();
    this.notify(`Bansos massal Rp${cost} jt dibagikan ke seluruh warga.`, 'good', 'ekonomi');
    return true;
  }

  private ensureFarmWorker() {
    const p = this.W.a.find((o) => {
      const code = o.work !== null ? this.W.b[o.work] : '';
      return o.age >= 18 && o.age <= 60 && !o.study && o.job !== OWNER_JOB_ID && o.edu < 2 && !(code && 'FLV'.includes(code));
    });
    const t = pick(['F', 'L', 'V'] as BuildingCode[]);
    const slot = this.findFreeSlot(t);
    if (p && slot !== undefined) {
      p.work = slot;
      p.job = JOBS.findIndex((j) => j.building === t);
      p.key = '';
    }
  }

  private runCityTick() {
    for (let i = 0; i < 4 && this.getFoodSupply() < 1.15; i++) this.ensureFarmWorker();
    this.W.food = Math.max(0, Math.min(1.5, this.getFoodSupply()) + this.modSum('food'));

    const publicCount = this.W.b.filter((t) => t && t !== '~' && 'SUHGM'.includes(t)).length;
    const terminalCount = this.countTiles('T').length;
    this.W.kas -= (this.W.a.length * 0.15 + publicCount * 2 + terminalCount * 1.5) * (this.W.price / 100);
    this.W.kas -= this.W.a.length * (this.W.transit + this.W.spangan) * 0.0008;

    if (this.W.food < 1) {
      for (const p of this.W.a) p.hp = Math.max(1, p.hp - (1 - this.W.food) * 3);
    }

    if (this.W.auto && this.W.m % 8 === 0) {
      const empty = this.W.b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (this.W.food < 1.05 && empty.length && this.W.kas >= 70) {
        const t = pick(['F', 'L', 'V'] as BuildingCode[]);
        this.W.b[pick(empty)] = t;
        this.W.kas -= BUILDINGS[t].cost;
        this.addLog(`Pemkot membangun ${BUILDINGS[t].name} untuk pangan`, 'info');
      }
      const r = this.countTiles('R')[0];
      if (this.W.a.length > 110 && this.findFreeSlot('R') === undefined && r !== undefined && this.W.kas >= 150) {
        this.W.b[r] = 'N';
        this.W.kas -= 150;
        this.syncProperties();
        this.notify('Rumah ditingkatkan menjadi Apartemen.', 'info', 'properti');
      }
    }

    if (this.W.debt > this.getDebtLimit() * 1.3 && !this.W.over) {
      this.W.over = 1;
      this.W.overReason = 'Utang kota melewati batas aman dan kas daerah mengalami gagal bayar.';
      this.speed = 0;
      this.cb.onAlertSound();
      this.notify('KOTA BANGKRUT! Utang melewati batas aman.', 'warn', 'krisis');
      this.cb.onGameOver();
    } else if (this.W.debt > this.getDebtLimit() && this.W.m % 6 === 0) {
      this.notify('Peringatan: utang kota sudah melewati batas aman!', 'warn', 'ekonomi');
    }
  }

  private runPolitics() {
    for (const m of this.W.mods) m.m--;
    for (const m of this.W.mods.filter((m) => m.m <= 0)) {
      if (m.banjir && !this.W.ev) this.triggerCrisis('banjir');
    }
    this.W.mods = this.W.mods.filter((m) => m.m > 0);

    const avgHap = this.W.a.reduce((s, p) => s + p.hap, 0) / (this.W.a.length || 1);
    this.W.sat += (avgHap - this.W.sat) * 0.04;

    if (this.W.sat < 40 && this.W.m % 6 === 0) {
      this.W.mods.push({ eco: -0.05, m: 2 });
      this.notify('Warga berdemo menolak kebijakan wali kota!', 'warn', 'krisis');
    }
    this.W.krisisSat = this.W.sat < 20 ? this.W.krisisSat + 1 : 0;
    if (this.W.krisisSat >= 12 && !this.W.over) {
      this.W.over = 1;
      this.W.overReason = 'Kepuasan warga bertahan di bawah 20% selama satu tahun penuh.';
      this.speed = 0;
      this.cb.onAlertSound();
      this.notify('KAMU DILENGSERKAN! Warga menuntut pemimpin baru.', 'warn', 'krisis');
      this.cb.onGameOver();
    }
  }

  private emigrateFamily(p: Citizen) {
    const fam = this.W.a.filter((o) => o === p || o.id === p.sp || (o.age < 18 && (o.ortu === p.id || (p.sp && o.ortu === p.sp))));
    // Release any properties owned by emigrating members back to Pemkot
    const famIds = new Set(fam.map((f) => f.id));
    for (const pr of this.W.props) {
      if (pr.ownerId !== null && famIds.has(pr.ownerId)) pr.ownerId = null;
    }
    this.W.a = this.W.a.filter((o) => !fam.includes(o));
    this.W.pergi += fam.length;
    this.notify(`${p.n} pindah kota${fam.length > 1 ? ' bersama keluarga' : ''}`, 'warn', 'warga');
  }

  public getMissionCost(idx: number): number {
    const f = MISSIONS[idx].costFactor;
    return Math.round(Math.max(8, this.W.a.length * f * 12 + Math.max(0, this.W.kas) * f));
  }

  public resolveMission(choice: 1 | 2 | 3) {
    const i = this.W.misi;
    if (i === null) return;
    const def = MISSIONS[i];
    const mult = [1, 0.4, 0][choice - 1];
    const cost = this.getMissionCost(i) * mult;
    const paidFromCash = Math.min(cost, Math.max(0, this.W.kas));
    this.W.kas -= paidFromCash;
    this.W.debt += cost - paidFromCash;
    this.W.sat = Math.max(0, Math.min(100, this.W.sat + [8, 2, -8][choice - 1]));

    if (choice === 1) this.W.mods.push({ hap: 6, m: 6 });
    if (choice === 3 || (choice === 2 && Math.random() < 0.4)) this.W.mods.push({ ...def.penalty });

    const outcome = ['Diperbaiki penuh.', 'Ditambal sementara.', 'Diabaikan.'][choice - 1];
    this.notify(`${def.title} ${outcome}`, choice === 1 ? 'good' : choice === 2 ? 'info' : 'warn', 'krisis');
    this.W.misi = null;
    this.W.tm = 0;
    this.W.next = 10 + randInt(6); // 2x slower (10-15 months instead of 5-7)
    this.speed = this.W.lalu || 1;
    this.save();
  }

  private tickMissionTimer() {
    if (this.W.misi !== null || this.W.over) return;
    if (++this.W.tm >= this.W.next) {
      this.W.misi = randInt(MISSIONS.length);
      this.W.lalu = this.speed || 1;
      this.speed = 0;
      this.cb.onMission();
      this.save();
    }
  }

  public advanceMonth() {
    this.ensureDefaults();
    const net0 = this.W.kas - this.W.debt;
    this.W.dem = Math.max(
      0.4,
      this.W.eco *
        (1 - (this.W.rate - 5.75) * 0.025 - (this.W.ppn - 11) * 0.008 + (this.W.infra - 30) * 0.002 + this.W.bansos * 0.03) *
        (1 + this.modSum('eco'))
    );
    this.W.m++;
    let gdp = 0;
    const isPlague = this.W.ev === 'wabah';
    if (this.W.evT && this.W.evT > 0 && --this.W.evT <= 0) {
      this.W.ev = 0;
      this.W.eco = 1;
      this.notify('Kondisi kota kembali normal.', 'good', 'ekonomi');
    }

    const hasHospital = this.countTiles('H').length > 0;
    const hasSchool = this.countTiles('S').length > 0;
    const hasManyParks = this.countTiles('M').length > 1;
    const hasUni = this.countTiles('U').length > 0;
    const terminalCount = this.countTiles('T').length;
    const vehTaxRate = this.W.pajakKendaraan ?? 5;
    let incomeTaxTotal = 0;
    let ppnTotal = 0;
    let vehicleTaxTotal = 0;
    let busRiderCount = 0;

    for (const p of [...this.W.a]) {
      p.age += 1 / 12;
      if (p.age > 60 && p.job >= 0 && p.job !== OWNER_JOB_ID) {
        p.job = -1;
        p.work = null;
        this.addLog(`${p.n} pensiun`, 'warga');
      }

      if (p.job >= 0) {
        const g = this.getPay(p);
        const tx = (g * this.W.tax) / 100;
        const live = ((2 + p.kid * 0.5) * this.W.price) / 100 * (p.tr === 'Hemat' ? 0.8 : 1);
        const ppnPaid = (live * this.W.ppn) / 100;
        p.cash += g - tx - live - ppnPaid;
        const bCode = JOBS[p.job].building;
        incomeTaxTotal += tx;
        ppnTotal += ppnPaid;
        this.W.kas += tx + ppnPaid + g * 0.08 * this.W.dem - ('SUHGT'.includes(bCode) ? g * 0.3 : 0);
        gdp += g * 1.4 * this.W.dem;

        const isPrivate = p.job !== OWNER_JOB_ID && !'SUHGT'.includes(bCode);
        const layoffChance = this.W.dem < 0.95 ? (1 - this.W.dem) * 0.08 : this.W.umr > 5 ? (this.W.umr - 5) * 0.008 : 0.001;
        if (isPrivate && Math.random() < layoffChance) {
          this.addLog(`${p.n} terkena PHK`, 'ekonomi');
          this.emitEmoji(p, '💼');
          p.job = -1;
          p.work = null;
        }
      } else if (p.age >= 18 && !p.study) {
        p.cash -= 1;
      }

      // Pajak kendaraan pribadi (motor/mobil) & penumpang bus
      const hasVeh = p.age >= 18 && (p.mode === 'motor' || p.mode === 'mobil');
      if (hasVeh && vehTaxRate > 0) {
        const vTax = ((p.mode === 'mobil' ? 0.08 : 0.03) * this.W.price * vehTaxRate) / 100;
        p.cash -= vTax;
        this.W.kas += vTax;
        vehicleTaxTotal += vTax;
      }
      if (p.mode === 'bus' && terminalCount > 0) {
        busRiderCount++;
      }

      if (p.study > 0 && --p.study <= 0) {
        p.edu = p.next || 1;
        this.emitEmoji(p, '🎓');
        this.addLog(`${p.n} lulus (${['SMA', 'D3', 'S1', 'Profesi/S2'][p.edu]})`, 'warga');
      }
      if (!p.study && p.age >= 18 && p.age < 18.09 && hasUni && Math.random() < 0.25 + this.W.sub / 150) {
        p.next = 1 + randInt(3);
        p.study = [0, 36, 48, 66][p.next];
        this.emitEmoji(p, '📚');
      }

      p.cash += (p.cash * (p.cash > 0 ? this.W.rate - 2 : this.W.rate + 5)) / 1200 + this.W.bansos;
      if (p.home === null) p.home = this.findFreeSlot('R') ?? null;

      // Happiness
      const adult = p.age >= 18 && p.age <= 60 && !p.study;
      const costOfLiving = ((2 + p.kid * 0.5) * this.W.price) / 100;
      const ownsHome = this.W.props.some((pr) => pr.ownerId === p.id);
      const busHap = Math.min(6, terminalCount * 2);
      let targetHap = 62 + (hasHospital ? 4 : 0) + (hasSchool ? 3 : 0) + (hasManyParks ? 4 : 0) + (ownsHome ? 5 : 0) + busHap + (this.W.kes + this.W.infra) / 50 + this.modSum('hap');
      if (adult && p.job < 0) targetHap -= 25;
      else if (adult && this.getPay(p) < costOfLiving * 1.3) targetHap -= 20;
      if (p.cash < 0) targetHap -= 10;
      if (p.home === null) targetHap -= 15;
      if ((p.creditScore ?? 70) < 35) targetHap -= 8;
      if (hasVeh && vehTaxRate > 6) targetHap -= (vehTaxRate - 6) * 0.5;
      targetHap -= Math.max(0, 1 - this.W.food) * 20 + Math.min(20, Math.max(0, this.W.infl - 4) * 2) + Math.max(0, this.W.tax - 10) * 1.5;
      p.hap = Math.max(0, Math.min(100, p.hap + (targetHap - p.hap) * 0.25));

      // Health
      p.hp = Math.max(
        0,
        Math.min(
          100,
          p.hp + (hasHospital ? 1 : 0.1) + (isPlague ? 0 : Math.max(0, 85 - p.hp) * 0.05) - (isPlague ? randInt(12) : 0) + (this.W.kes - 30) / 60 - (p.age > 60 ? 1 : 0)
        )
      );

      if (p.hp <= 0 || Math.random() < Math.max(0, p.age - 62) * 0.002) {
        const idx = this.W.a.indexOf(p);
        if (idx >= 0) this.W.a.splice(idx, 1);
        const spouse = this.W.a.find((o) => o.id === p.sp);
        if (spouse) {
          spouse.sp = 0;
          spouse.cash += p.cash;
          if ((p.debt || 0) > 0) {
            spouse.debt = (spouse.debt || 0) + (p.debt || 0) * 0.5;
            if (p.kprTile !== null && p.kprTile !== undefined) spouse.kprTile = p.kprTile;
          }
          for (const pr of this.W.props) {
            if (pr.ownerId === p.id) pr.ownerId = spouse.id;
          }
        } else {
          for (const pr of this.W.props) {
            if (pr.ownerId === p.id) pr.ownerId = null;
          }
        }
        this.addLog(`${p.n} wafat (${p.age | 0} th)`, 'warga');
        continue;
      }

      if (!p.sp && p.age >= 21 && p.age < 45 && Math.random() < 0.02) {
        const partner = this.W.a.find((o) => o !== p && !o.sp && o.s !== p.s && o.age >= 21 && Math.abs(o.age - p.age) < 8);
        if (partner) {
          p.sp = partner.id;
          partner.sp = p.id;
          if (p.home !== null) partner.home = p.home;
          else if (partner.home !== null) p.home = partner.home;
          this.emitEmoji(p, '💍');
          this.emitEmoji(partner, '💍');
          this.addLog(`${p.n} menikah dengan ${partner.n}`, 'warga');
        }
      }

      if (p.sp && p.s === 'P' && p.age < 42 && p.kid < 3 && this.W.a.length < 600 && p.home !== null && Math.random() < 0.015) {
        const baby = this.spawnCitizen(0, 0, p.home);
        if (Math.random() < 0.6) baby.tr = p.tr;
        baby.cash = 0;
        baby.ortu = p.id;
        p.kid++;
        const sp = this.W.a.find((o) => o.id === p.sp);
        if (sp) sp.kid++;
        this.emitEmoji(p, '👶');
        this.addLog(`${p.n} melahirkan ${baby.n}`, 'warga');
      }
    }

    const busRevenue = (busRiderCount * 0.12 * this.W.price) / 100;
    this.W.kas += busRevenue;
    this.W.lastIncomeTaxRevenue = incomeTaxTotal;
    this.W.lastPpnRevenue = ppnTotal;
    this.W.lastVehicleTaxRevenue = vehicleTaxTotal;
    this.W.lastBusRevenue = busRevenue;

    this.runBusinesses();
    this.runPropertyAndCredit();
    if (this.W.crisis && !this.W.ev && this.W.m > 12 && Math.random() < 0.025) {
      this.triggerCrisis(pick(Object.keys(CRISES) as CrisisKey[]));
    }
    this.runCityTick();

    for (const p of [...this.W.a]) {
      p.low = p.hap < 35 ? (p.low || 0) + 1 : 0;
      if (p.age >= 18 && p.low >= 6 && this.W.a.length > 8 && this.W.a.includes(p) && Math.random() < 0.15) {
        this.emigrateFamily(p);
      }
    }

    this.runPolitics();
    this.hireAll();
    this.tickMissionTimer();

    this.W.gdp = gdp;
    const inflTarget =
      3 +
      (this.W.eco - 1) * 10 +
      Math.max(0, this.W.umr - 4) * 0.7 -
      (this.W.rate - 5.75) * 0.8 +
      (this.W.ppn - 11) * 0.15 +
      this.W.bansos * 1.5 +
      (this.W.ev === 'inflasi' ? 10 : 0) +
      Math.max(0, 1 - this.W.food) * 12 -
      this.W.spangan * 0.02;
    this.W.infl += (Math.max(-2, Math.min(25, inflTarget)) - this.W.infl) * 0.15;
    this.W.price *= 1 + this.W.infl / 1200;

    this.W.kas -= this.W.a.length * ((this.W.kes + this.W.infra) * 0.0012 + this.W.bansos) + (this.W.debt * (this.W.rate + 2)) / 1200;
    const youthCount = this.W.a.filter((p) => p.age < 22).length;
    this.W.kas -= (youthCount * this.W.sub) / 100 + this.countTiles('M').length;

    const avgHapNow = this.W.a.reduce((s, p) => s + p.hap, 0) / (this.W.a.length || 1);
    if (
      this.W.a.length < 600 &&
      this.findFreeSlot('R') !== undefined &&
      JOBS.some((j) => this.findFreeSlot(j.building) !== undefined) &&
      avgHapNow > 50 &&
      Math.random() < 0.1
    ) {
      const newcomer = this.spawnCitizen(20 + randInt(15), randInt(3));
      this.addLog(`${newcomer.n} pindah ke kota`, 'warga');
    }

    if (this.W.auto && this.W.m % 10 === 0) {
      const emptyIdx = this.W.b.indexOf('');
      const jobless = this.W.a.filter((p) => p.job < 0 && p.age >= 18 && !p.study).length;
      const kids = this.W.a.filter((p) => p.age < 18).length;
      const schools = this.countTiles('S').length;
      const hospitals = this.countTiles('H').length;
      const banks = this.countTiles('B').length;
      const terminals = this.countTiles('T').length;
      const macet = this.getCongestion();

      let autoBuild: BuildingCode | null = null;
      if (this.findFreeSlot('R') === undefined) {
        autoBuild = 'R';
      } else if (kids >= 4 && schools === 0) {
        autoBuild = 'S';
      } else if (this.W.a.length >= 30 && hospitals === 0) {
        autoBuild = 'H';
      } else if (this.W.a.length >= 26 && banks === 0) {
        autoBuild = 'B';
      } else if (macet >= 0.35 && terminals === 0) {
        autoBuild = 'T';
      } else if (kids > schools * 25) {
        autoBuild = 'S';
      } else if (this.W.a.length > hospitals * 60 && hospitals > 0) {
        autoBuild = 'H';
      } else if (jobless > 4) {
        autoBuild = pick(['K', 'P', 'W', 'F'] as BuildingCode[]);
      }

      const reserve = 60; // keep cash buffer so Pemkot doesn't drain player treasury
      if (autoBuild && emptyIdx >= 0 && this.W.kas >= BUILDINGS[autoBuild].cost + reserve) {
        this.W.b[emptyIdx] = autoBuild;
        this.W.kas -= BUILDINGS[autoBuild].cost;
        this.syncProperties();
        this.addLog(`Pemkot membangun ${BUILDINGS[autoBuild].name}`, 'info');
      }
    }

    this.W.belanja = 0;

    if (this.W.kas < 0) {
      this.W.debt -= this.W.kas;
      this.W.kas = 0;
    } else if (this.W.debt > 0) {
      const autoPay = Math.min(this.W.debt, Math.max(5, this.W.debt / 60));
      if (this.W.kas >= autoPay) {
        this.W.debt -= autoPay;
        this.W.kas -= autoPay;
      }
    }

    this.W.bal = this.W.kas - this.W.debt - net0;
    const st = this.calcStats();
    this.W.hist.push([this.W.a.length, gdp, this.W.infl, st.tpt, st.ipm]);
    if (this.W.hist.length > 120) this.W.hist.shift();
    if (this.W.a.length > (this.W.peakPop || 0)) this.W.peakPop = this.W.a.length;
    if (this.W.m % 6 === 0) this.save();
  }

  private routeCitizen(p: Citizen, destTile: number) {
    const offset = ((p.id % 5) - 2) * 0.09;
    const tx = colOf(destTile) + 0.5 + randInt(30) / 10;
    const ty = rowOf(destTile) + 0.5 + randInt(30) / 10;
    const ry = Math.round(p.y / 6) * 6 + offset;
    const rx = Math.round(tx / 6) * 6 + offset;
    const dist = Math.abs(tx - p.x) + Math.abs(ty - p.y);
    const terminals = this.countTiles('T').length;
    const vehTax = this.W.pajakKendaraan ?? 5;
    const busChance = Math.min(0.92, 0.35 + this.W.transit / 160 + terminals * 0.14 + vehTax * 0.015);
    p.mode =
      dist < 12
        ? 'jalan'
        : terminals > 0 && Math.random() < busChance * 0.72
        ? 'bus'
        : p.age >= 18 && p.cash > 80
        ? 'mobil'
        : p.age >= 18 && p.cash > 25
        ? 'motor'
        : Math.random() < busChance
        ? 'bus'
        : 'jalan';
    p.path = [
      [p.x, ry],
      [rx, ry],
      [rx, ty],
      [tx, ty],
    ];
  }

  public step(dt: number, animateWorldOnly = false): boolean {
    let monthChanged = false;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 90 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    const effSpeed = animateWorldOnly ? 1 : this.speed;
    if (effSpeed > 0 && (animateWorldOnly || !this.W.over)) {
      if (!animateWorldOnly) {
        this.day += (dt * effSpeed) / 20;
      } else {
        this.day = (this.day + dt * 0.015) % 1;
      }
      const mc = this.getCongestion();

      for (const p of this.W.a) {
        const off = (p.id * 0.618) % 1;
        const goingToWork = (this.day + off * 0.35) % 1 < 0.5 && (p.work !== null || p.age < 18 || p.study > 0);
        const dest = goingToWork
          ? p.work ?? this.countTiles(p.age < 18 ? 'S' : 'U')[0]
          : p.home ?? this.countTiles('M')[0];
        const key = `${dest}:${goingToWork}`;
        if (dest !== undefined && p.key !== key) {
          p.key = key;
          p.wait = Math.random() * 1.5;
          this.routeCitizen(p, dest);
        }
        if (p.wait && p.wait > 0) {
          p.wait -= dt * effSpeed;
          continue;
        }
        let stepDist = dt * effSpeed * (SPEED_MAP[p.mode || 'jalan'] || 4) * (0.8 + (p.id % 7) * 0.06) * (p.mode === 'mobil' || p.mode === 'bus' ? 1 - mc * 0.6 : 1);
        while (stepDist > 0 && p.path.length > 0) {
          const [tx, ty] = p.path[0];
          const dx = tx - p.x;
          const dy = ty - p.y;
          const d = Math.hypot(dx, dy);
          if (d <= stepDist) {
            p.x = tx;
            p.y = ty;
            stepDist -= d;
            p.path.shift();
          } else {
            p.x += (dx / d) * stepDist;
            p.y += (dy / d) * stepDist;
            stepDist = 0;
          }
        }
      }

      if (!animateWorldOnly && this.day >= 1) {
        this.day -= 1;
        this.advanceMonth();
        monthChanged = true;
      }
    }
    return monthChanged;
  }

  public placeBuilding(tileIdx: number, code: BuildingCode): boolean {
    if (tileIdx < 0 || tileIdx >= 280) return false;
    if (this.W.b[tileIdx] === '~') {
      this.notify('Tidak bisa membangun di atas air.', 'warn');
      return false;
    }
    if (this.W.b[tileIdx] !== '') {
      this.notify('Lahan ini sudah terisi bangunan.', 'warn');
      return false;
    }
    const def = BUILDINGS[code];
    if (this.W.kas < def.cost) {
      this.notify(`Kas kurang untuk ${def.name} (butuh Rp${def.cost} jt).`, 'warn');
      return false;
    }
    this.W.b[tileIdx] = code;
    this.W.kas -= def.cost;
    this.syncProperties();
    this.spawnBurst(colOf(tileIdx) * 16 + 40, rowOf(tileIdx) * 16 + 40, def.color, 14, 90);
    this.addLog(`Membangun ${def.name} (-Rp${def.cost} jt)`, 'info');
    this.hireAll();
    this.save();
    return true;
  }

  public demolishTile(tileIdx: number): boolean {
    if (tileIdx < 0 || tileIdx >= 280) return false;
    const t = this.W.b[tileIdx];
    if (!t || t === '~') return false;
    const name = BUILDINGS[t]?.name || 'Bangunan';
    this.W.b[tileIdx] = '';
    this.W.biz = this.W.biz.filter((b) => b.i !== tileIdx);
    this.W.props = this.W.props.filter((pr) => pr.i !== tileIdx);
    for (const p of this.W.a) {
      if (p.home === tileIdx) p.home = null;
      if (p.work === tileIdx) {
        p.work = null;
        p.job = -1;
      }
      if (p.kprTile === tileIdx) p.kprTile = null;
      p.key = '';
    }
    this.spawnBurst(colOf(tileIdx) * 16 + 40, rowOf(tileIdx) * 16 + 40, '#e8dcc8', 14, 85);
    this.addLog(`Menggusur ${name}`, 'info');
    this.save();
    return true;
  }

  public addManualCitizen(tileIdx?: number): Citizen {
    const p = this.spawnCitizen(20 + randInt(15), randInt(4));
    if (tileIdx !== undefined && tileIdx >= 0 && tileIdx < 280 && this.W.b[tileIdx] !== '~') {
      p.x = colOf(tileIdx) + 2;
      p.y = rowOf(tileIdx) + 2;
    }
    this.hireAll();
    this.emitEmoji(p, '👋');
    this.spawnBurst(p.x * 16 + 8, p.y * 16 + 8, '#38bdf8', 8, 60);
    this.addLog(`${p.n} datang ke kota`, 'warga');
    this.save();
    return p;
  }

  public setPolicy(key: PolicyKey, val: number) {
    this.W[key] = val;
    this.save();
  }

  public takeLoan(amount = 100): boolean {
    this.ensureDefaults();
    if (this.W.debt + amount > this.getDebtLimit()) {
      this.notify('Bank menolak: pinjaman akan melewati batas aman utang.', 'warn', 'ekonomi');
      return false;
    }
    this.W.debt += amount;
    this.W.kas += amount;
    this.cb.onCoinSound();
    this.notify(`Pinjaman Rp${amount} jt cair ke kas kota.`, 'good', 'ekonomi');
    this.save();
    return true;
  }

  public repayLoan(amount = 100): boolean {
    const payAmt = Math.min(amount, this.W.kas, this.W.debt);
    if (payAmt <= 0) {
      this.notify(this.W.debt > 0 ? 'Kas kosong, tidak dapat membayar cicilan.' : 'Tidak ada utang yang perlu dibayar.', 'warn', 'ekonomi');
      return false;
    }
    this.W.kas -= payAmt;
    this.W.debt -= payAmt;
    this.cb.onCoinSound();
    this.notify(`Membayar pokok utang sebesar Rp${Math.round(payAmt)} jt.`, 'good', 'ekonomi');
    this.save();
    return true;
  }

  public calcStats(): CityStats {
    const a = this.W.a;
    const n = a.length || 1;
    const avg = (f: (p: Citizen) => number) => a.reduce((s, p) => s + f(p), 0) / n;

    const u15 = a.filter((p) => p.age >= 15);
    const lf = a.filter((p) => p.age >= 18 && p.age <= 60 && !p.study);
    const nj = lf.filter((p) => p.job < 0).length;
    const work = a.filter((p) => p.job >= 0);

    const ad = a.filter((p) => p.age >= 25);
    const mys = ad.reduce((s, p) => s + [12, 15, 16, 18][p.edu], 0) / (ad.length || 1);
    const eys = Math.min(18, 12 + 4 * Math.min(1, 0.25 + this.W.sub / 150) * (this.countTiles('U').length ? 1 : 0));
    const ahh = Math.min(85, 52 + avg((p) => p.hp) * 0.2 + (this.countTiles('H').length ? 5 : 0) + this.W.kes * 0.08);
    const pdbk = (this.W.gdp * 12) / n;
    const ppp = (pdbk * 1e6) / 4800 / (this.W.price / 100);

    const ih = (ahh - 20) / 65;
    const ie = (mys / 15 + eys / 18) / 2;
    const ii = Math.max(0, Math.min(1, Math.log(Math.max(100, ppp) / 100) / Math.log(750)));
    const ipm = Math.cbrt(Math.max(0.001, ih * ie * ii));

    const inc = work
      .map((p) => this.getPay(p))
      .concat(lf.filter((p) => p.job < 0).map(() => 0))
      .sort((x, y) => x - y);
    const totInc = inc.reduce((s, v) => s + v, 0) || 1;
    const gini = inc.length ? inc.reduce((s, v, i) => s + (2 * i + 1 - inc.length) * v, 0) / (inc.length * totInc) : 0;

    const old = this.W.hist[this.W.hist.length - 12];
    const tumbuh = old && old[1] ? (this.W.gdp / old[1] - 1) * 100 : 0;

    const borrowers = a.filter((p) => (p.debt || 0) > 0);
    const badBorrowers = borrowers.filter((p) => (p.creditScore ?? 70) < 40);
    const citizenDebtTotal = borrowers.reduce((s, p) => s + (p.debt || 0), 0);
    const kprCount = borrowers.filter((p) => p.kprTile !== null && p.kprTile !== undefined).length;
    const totalPropCount = this.W.props.length;
    const ownedPropCount = this.W.props.filter((pr) => pr.ownerId !== null).length;
    const avgPropValue = totalPropCount > 0 ? this.W.props.reduce((s, pr) => s + pr.value, 0) / totalPropCount : 0;

    return {
      ahh,
      mys,
      eys,
      pdbk,
      ppp,
      ih,
      ie,
      ii,
      ipm,
      gini,
      nj,
      workCount: work.length,
      lfCount: lf.length,
      tpt: lf.length ? (nj / lf.length) * 100 : 0,
      tpak: u15.length ? (lf.length / u15.length) * 100 : 0,
      miskin: avg((p) => (p.age >= 18 && p.cash < 3 ? 1 : 0)) * 100,
      hap: avg((p) => p.hap),
      tumbuh,
      tab: a.reduce((s, p) => s + p.cash, 0),
      dr: (this.countTiles('H').length * 1000) / n,
      macet: this.getCongestion(),
      debtLimit: this.getDebtLimit(),
      citizenDebtTotal,
      borrowerCount: borrowers.length,
      kprCount,
      nplRatio: borrowers.length ? (badBorrowers.length / borrowers.length) * 100 : 0,
      avgCreditScore: avg((p) => p.creditScore ?? 70),
      ownedPropCount,
      totalPropCount,
      avgPropValue,
    };
  }
}

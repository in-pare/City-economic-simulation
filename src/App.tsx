import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from './game/audio';
import { CameraState, renderWorld } from './game/renderer';
import { CitySimulation } from './game/simulation';
import {
  BUILDINGS,
  BuildingCode,
  CashDeltaItem,
  CrisisKey,
  DrawerTab,
  GameScreen,
  MapOverlayMode,
  PolicyKey,
  PopupHub,
  ToastItem,
  ToolMode,
  colOf,
  rowOf,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { TopBar } from './components/TopBar';
import { BuildDock } from './components/BuildDock';
import { InspectorCard } from './components/InspectorCard';
import { DrawerPanels } from './components/DrawerPanels';
import { GameOverModal, MenuModal, MissionModal, ToastStack } from './components/Modals';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<CitySimulation | null>(null);
  const camRef = useRef<CameraState>({ x: 520, y: 360, z: 1.4 });
  const dragRef = useRef<{ x: number; y: number; cx: number; cy: number; moved: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; z: number; midX: number; midY: number } | null>(null);
  const toastIdRef = useRef(1);
  const cashDeltaIdRef = useRef(1);
  const lastKasRef = useRef<number | null>(null);

  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [tool, setTool] = useState<ToolMode>('');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>(null);
  const [overlay, setOverlay] = useState<MapOverlayMode>('normal');
  const [enableNightCycle, setEnableNightCycle] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kotahidup_night') !== '0';
    } catch {
      return true;
    }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [lockBuildMode, setLockBuildMode] = useState(false);
  const [selectedCitizenId, setSelectedCitizenId] = useState<number | null>(null);
  const [selectedBuildingTile, setSelectedBuildingTile] = useState<number | null>(null);
  const [followCitizenId, setFollowCitizenId] = useState<number | null>(null);
  const [hoverTile, setHoverTile] = useState<number | null>(null);
  const [muted, setMuted] = useState(sound.muted);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cashDeltas, setCashDeltas] = useState<CashDeltaItem[]>([]);
  const [, setTick] = useState(0);

  const stateRef = useRef({
    screen,
    tool,
    overlay,
    enableNightCycle,
    selectedCitizenId,
    selectedBuildingTile,
    followCitizenId,
    hoverTile,
  });
  stateRef.current = {
    screen,
    tool,
    overlay,
    enableNightCycle,
    selectedCitizenId,
    selectedBuildingTile,
    followCitizenId,
    hoverTile,
  };

  const bumpUI = useCallback(() => {
    const simInst = simRef.current;
    if (simInst && stateRef.current.screen === 'PLAYING') {
      const curKas = simInst.W.kas;
      if (lastKasRef.current !== null) {
        const delta = curKas - lastKasRef.current;
        if (Math.abs(delta) >= 0.05) {
          const id = cashDeltaIdRef.current++;
          setCashDeltas((prev) => [...prev, { id, amount: delta }].slice(-3));
          setTimeout(() => {
            setCashDeltas((prev) => prev.filter((item) => item.id !== id));
          }, 1450);
        }
      }
      lastKasRef.current = curKas;
    }
    setTick((t) => t + 1);
  }, []);

  const pushToast = useCallback((text: string, tone: 'info' | 'warn' | 'good' = 'info') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [{ id, text, tone }, ...prev].slice(0, 3));
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  if (!simRef.current) {
    simRef.current = new CitySimulation({
      onToast: pushToast,
      onMission: () => {
        sound.mission();
        bumpUI();
      },
      onAlertSound: () => sound.alert(),
      onCoinSound: () => sound.coin(),
      onGameOver: () => bumpUI(),
    });
    lastKasRef.current = simRef.current.W.kas;
    const focus = simRef.current.getHomeFocus();
    camRef.current = { x: focus.x - 400, y: focus.y - 260, z: 1.5 };
  }

  const sim = simRef.current;

  const isMobileViewport = () => window.innerWidth < 768;

  const focusOnWorld = useCallback((wx: number, wy: number, targetZ?: number) => {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : window.innerWidth;
    const h = canvas ? canvas.clientHeight : window.innerHeight;
    const cam = camRef.current;
    const z = targetZ ?? Math.max(cam.z, 1.55);
    cam.targetZ = targetZ;
    cam.targetX = wx - w / (2 * z);
    cam.targetY = wy - h / (2 * z);
  }, []);

  const focusCenter = useCallback(() => {
    const f = sim.getHomeFocus();
    focusOnWorld(f.x, f.y, window.innerWidth < 768 ? 1.1 : 1.6);
  }, [focusOnWorld, sim]);

  // 60fps canvas loop (isolated from React renders)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const cur = stateRef.current;
      const isTitle = cur.screen === 'TITLE';

      if (isTitle) {
        const f = sim.getHomeFocus();
        const cam = camRef.current;
        const w = window.innerWidth;
        const h = window.innerHeight;
        cam.z = w < 768 ? 0.95 : 1.45;
        cam.x = f.x + Math.sin(now / 9000) * 140 - (w * (w < 768 ? 0.5 : 0.62)) / cam.z;
        cam.y = f.y + Math.cos(now / 11000) * 55 - (h * (w < 768 ? 0.35 : 0.52)) / cam.z;
      }

      const monthChanged = sim.step(dt, isTitle);
      uiSyncAccum += dt;
      if (monthChanged || (!isTitle && uiSyncAccum >= 0.45)) {
        uiSyncAccum = 0;
        bumpUI();
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderWorld(ctx, window.innerWidth, window.innerHeight, sim, camRef.current, {
            selectedCitizenId: cur.selectedCitizenId,
            selectedBuildingTile: cur.selectedBuildingTile,
            hoverTile: cur.hoverTile,
            tool: cur.tool,
            overlay: cur.overlay,
            isTitleScreen: isTitle,
            followCitizenId: cur.followCitizenId,
            enableNightCycle: cur.enableNightCycle,
          });
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [sim, bumpUI]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (screen === 'TITLE') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          sound.click();
          setScreen('PLAYING');
          focusCenter();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (tool !== '') setTool('');
        else if (menuOpen) setMenuOpen(false);
        else if (drawerTab) setDrawerTab(null);
        else {
          setSelectedCitizenId(null);
          setSelectedBuildingTile(null);
          setFollowCitizenId(null);
        }
        sound.click();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (sim.W.misi !== null || sim.W.over) return;
        sim.speed = sim.speed === 0 ? 1 : 0;
        sound.click();
        bumpUI();
      } else if (e.key === '1' && sim.W.misi === null && !sim.W.over) {
        sim.speed = 1;
        sound.click();
        bumpUI();
      } else if (e.key === '2' && sim.W.misi === null && !sim.W.over) {
        sim.speed = 4;
        sound.click();
        bumpUI();
      } else if (e.key === '3' && sim.W.misi === null && !sim.W.over) {
        sim.speed = 16;
        sound.click();
        bumpUI();
      }
    };

    const onBlur = () => {
      dragRef.current = null;
      pointersRef.current.clear();
      pinchRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen, tool, menuOpen, drawerTab, sim, bumpUI, focusCenter]);

  const screenToTile = (clientX: number, clientY: number) => {
    const cam = camRef.current;
    const wx = (cam.x + clientX / cam.z) / 16;
    const wy = (cam.y + clientY / cam.z) / 16;
    const bx = (wx / 6) | 0;
    const by = (wy / 6) | 0;
    const inBounds = wx >= 0 && wy >= 0 && bx >= 0 && bx < 20 && by >= 0 && by < 14;
    return { wx, wy, bx, by, tileIdx: inBounds ? by * 20 + bx : -1 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING') return;
    if (e.button === 2) {
      if (tool !== '') {
        setTool('');
        sound.click();
      }
      return;
    }

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRef.current = {
        dist: Math.max(10, dist),
        z: camRef.current.z,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      dragRef.current = null;
      return;
    }

    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      cx: camRef.current.x,
      cy: camRef.current.y,
      moved: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING') return;

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch-to-zoom on touch screens
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const cam = camRef.current;
      cam.targetX = undefined;
      cam.targetY = undefined;
      cam.targetZ = undefined;
      const wx = cam.x + pinchRef.current.midX / cam.z;
      const wy = cam.y + pinchRef.current.midY / cam.z;
      const nextZ = Math.max(0.42, Math.min(3.4, pinchRef.current.z * (dist / pinchRef.current.dist)));
      cam.z = nextZ;
      cam.x = wx - midX / cam.z;
      cam.y = wy - midY / cam.z;
      pinchRef.current.midX = midX;
      pinchRef.current.midY = midY;
      setHoverTile(null);
      return;
    }

    if (e.pointerType !== 'touch') {
      const { tileIdx } = screenToTile(e.clientX, e.clientY);
      setHoverTile(tileIdx >= 0 ? tileIdx : null);
    }

    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 5) {
      camRef.current.targetX = undefined;
      camRef.current.targetY = undefined;
      setFollowCitizenId(null);
      camRef.current.x = drag.cx - dx / camRef.current.z;
      camRef.current.y = drag.cy - dy / camRef.current.z;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }

    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.moved > 10 || screen !== 'PLAYING' || e.button !== 0) return;

    const { wx, wy, tileIdx } = screenToTile(e.clientX, e.clientY);
    if (tileIdx < 0) return;

    if (tool === '+') {
      sim.addManualCitizen(tileIdx);
      sound.popCitizen();
      bumpUI();
      return;
    }

    if (tool === 'x') {
      if (sim.demolishTile(tileIdx)) {
        sound.demolish();
        if (selectedBuildingTile === tileIdx) setSelectedBuildingTile(null);
        if (!lockBuildMode) setTool('');
        bumpUI();
      } else {
        sound.error();
      }
      return;
    }

    if (tool in BUILDINGS) {
      if (sim.placeBuilding(tileIdx, tool as BuildingCode)) {
        sound.build();
        if (!lockBuildMode) setTool('');
        bumpUI();
      } else {
        sound.error();
      }
      return;
    }

    let nearestId: number | null = null;
    let bestDist = e.pointerType === 'touch' ? 1.15 : 0.85;
    for (const p of sim.W.a) {
      const d = Math.hypot(p.x + 0.5 - wx, p.y + 0.5 - wy);
      if (d < bestDist) {
        bestDist = d;
        nearestId = p.id;
      }
    }

    if (nearestId !== null) {
      setSelectedCitizenId(nearestId);
      setSelectedBuildingTile(null);
      if (isMobileViewport()) setDrawerTab(null);
      sound.select();
    } else if (sim.W.b[tileIdx] && sim.W.b[tileIdx] !== '~') {
      setSelectedBuildingTile(tileIdx);
      setSelectedCitizenId(null);
      setFollowCitizenId(null);
      if (isMobileViewport()) setDrawerTab(null);
      sound.select();
    } else {
      setSelectedCitizenId(null);
      setSelectedBuildingTile(null);
      setFollowCitizenId(null);
    }
    bumpUI();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (screen !== 'PLAYING') return;
    const cam = camRef.current;
    cam.targetZ = undefined;
    cam.targetX = undefined;
    cam.targetY = undefined;
    const wx = cam.x + e.clientX / cam.z;
    const wy = cam.y + e.clientY / cam.z;
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    cam.z = Math.max(0.42, Math.min(3.4, cam.z * factor));
    cam.x = wx - e.clientX / cam.z;
    cam.y = wy - e.clientY / cam.z;
  };

  const handleLoadSlot = (slotId: number) => {
    if (sim.loadSlot(slotId)) {
      lastKasRef.current = sim.W.kas;
      setCashDeltas([]);
      setSelectedCitizenId(null);
      setSelectedBuildingTile(null);
      setFollowCitizenId(null);
      setTool('');
      setDrawerTab(null);
      sound.click();
      setScreen('PLAYING');
      focusCenter();
      pushToast(`Berhasil memuat Slot ${slotId}.`, 'good');
      bumpUI();
    }
  };

  const handleNewIslandInSlot = (slotId: number, seed?: number) => {
    sim.generateNewIsland(seed, true, slotId);
    lastKasRef.current = sim.W.kas;
    setCashDeltas([]);
    setSelectedCitizenId(null);
    setSelectedBuildingTile(null);
    setFollowCitizenId(null);
    setTool('');
    setDrawerTab(null);
    sound.coin();
    setScreen('PLAYING');
    focusCenter();
    pushToast(`Pulau baru #${sim.W.seed} disimpan di Slot ${slotId}.`, 'good');
    bumpUI();
  };

  const handleSaveToSlot = (slotId: number, name?: string) => {
    if (sim.saveToSlotNumber(slotId, name)) {
      sound.coin();
      pushToast(`Kota tersimpan di Slot ${slotId}.`, 'good');
      bumpUI();
    } else {
      sound.error();
      pushToast('Gagal menyimpan ke penyimpanan browser.', 'warn');
    }
  };

  const handleDeleteSlot = (slotId: number) => {
    sim.deleteSlot(slotId);
    sound.demolish();
    pushToast(`Slot ${slotId} telah dihapus.`, 'info');
    bumpUI();
  };

  const handleSelectCitizen = (id: number) => {
    const p = sim.W.a.find((o) => o.id === id);
    if (!p) return;
    setSelectedCitizenId(id);
    setSelectedBuildingTile(null);
    if (isMobileViewport()) setDrawerTab(null);
    sound.select();
    focusOnWorld(p.x * 16 + 8, p.y * 16 + 8, Math.max(camRef.current.z, 1.7));
    bumpUI();
  };

  const handleFocusTile = (tileIdx: number) => {
    if (tileIdx < 0 || tileIdx >= 280) return;
    setSelectedBuildingTile(tileIdx);
    setSelectedCitizenId(null);
    setFollowCitizenId(null);
    if (isMobileViewport()) setDrawerTab(null);
    sound.select();
    focusOnWorld(colOf(tileIdx) * 16 + 40, rowOf(tileIdx) * 16 + 40, Math.max(camRef.current.z, 1.65));
    bumpUI();
  };

  const handleOpenDrawer = (tab: DrawerTab) => {
    sound.click();
    setDrawerTab((cur) => {
      const next = cur === tab ? null : tab;
      if (next && isMobileViewport()) {
        setSelectedCitizenId(null);
        setSelectedBuildingTile(null);
      }
      return next;
    });
  };

  const handleOpenHub = (hub: Exclude<PopupHub, null>) => {
    sound.click();
    setDrawerTab((cur) => {
      const isBangun = cur === 'bangun';
      const isEco = cur === 'ekonomi' || cur === 'kebijakan' || cur === 'properti';
      const isKota = cur === 'warga' || cur === 'usaha' || cur === 'jurnal';
      const next: DrawerTab =
        hub === 'bangun'
          ? isBangun
            ? null
            : 'bangun'
          : hub === 'ekonomi'
          ? isEco
            ? null
            : 'ekonomi'
          : isKota
          ? null
          : 'warga';
      if (next && isMobileViewport()) {
        setSelectedCitizenId(null);
        setSelectedBuildingTile(null);
      }
      return next;
    });
  };

  const handleToggleNightCycle = (val: boolean) => {
    setEnableNightCycle(val);
    try {
      localStorage.setItem('kotahidup_night', val ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    sound.click();
  };

  const getCitizenPay = (id: number) => {
    const p = sim.W.a.find((o) => o.id === id);
    return p ? sim.getPay(p) : 0;
  };

  const W = sim.W;
  const stats = sim.calcStats();
  const isNight = sim.day % 1 > 0.75;
  const slots = sim.getSaveSlots();

  const cursorClass =
    screen !== 'PLAYING'
      ? 'cursor-default'
      : tool === 'x' || tool === '+' || tool in BUILDINGS
      ? 'cursor-crosshair'
      : 'cursor-grab active:cursor-grabbing';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#3f9bb8]">
      {/* Full-Viewport Live Simulation Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(e) => {
          pointersRef.current.delete(e.pointerId);
          dragRef.current = null;
          pinchRef.current = null;
        }}
        onPointerLeave={() => setHoverTile(null)}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`block w-full h-full touch-none ${cursorClass}`}
      />

      {/* Title Screen Overlay */}
      {screen === 'TITLE' && (
        <TitleScreen
          slots={slots}
          activeSlotId={sim.activeSlotId}
          onLoadSlot={handleLoadSlot}
          onNewIslandInSlot={handleNewIslandInSlot}
          onDeleteSlot={handleDeleteSlot}
        />
      )}

      {/* Active Playing Game HUD */}
      {screen === 'PLAYING' && (
        <>
          <TopBar
            seed={W.seed}
            month={W.m}
            isNight={isNight}
            kas={W.kas}
            cashDeltas={cashDeltas}
            debt={W.debt}
            debtLimit={stats.debtLimit}
            pop={W.a.length}
            hap={stats.hap}
            sat={W.sat}
            food={W.food}
            infl={W.infl}
            crisis={W.ev}
            speed={sim.speed}
            onSetSpeed={(s) => {
              if (W.misi !== null || W.over) return;
              sim.speed = s;
              sound.click();
              bumpUI();
            }}
            onOpenMenu={() => {
              sound.click();
              setMenuOpen(true);
            }}
            onOpenDrawer={handleOpenDrawer}
          />

          <ToastStack toasts={toasts} />

          <InspectorCard
            W={W}
            selectedCitizenId={selectedCitizenId}
            selectedBuildingTile={selectedBuildingTile}
            following={followCitizenId !== null && followCitizenId === selectedCitizenId}
            getPay={getCitizenPay}
            onClose={() => {
              setSelectedCitizenId(null);
              setSelectedBuildingTile(null);
              setFollowCitizenId(null);
              sound.click();
            }}
            onSelectCitizen={handleSelectCitizen}
            onFocusTile={handleFocusTile}
            onToggleFollow={(id) => {
              setFollowCitizenId((cur) => (cur === id ? null : id));
              sound.click();
            }}
            onDemolish={(tileIdx) => {
              if (sim.demolishTile(tileIdx)) {
                sound.demolish();
                setSelectedBuildingTile(null);
                bumpUI();
              }
            }}
          />

          <DrawerPanels
            activeTab={drawerTab}
            W={W}
            stats={stats}
            getPay={getCitizenPay}
            onChangeTab={handleOpenDrawer}
            onSelectCitizen={handleSelectCitizen}
            onFocusTile={handleFocusTile}
            onPolicyChange={(k: PolicyKey, v: number) => {
              sim.setPolicy(k, v);
              bumpUI();
            }}
            onTakeLoan={(amt) => {
              sim.takeLoan(amt);
              bumpUI();
            }}
            onRepayLoan={(amt) => {
              sim.repayLoan(amt);
              bumpUI();
            }}
            onTriggerCrisis={(k: CrisisKey) => {
              sim.triggerCrisis(k);
              bumpUI();
            }}
            onTriggerBansos={() => {
              sim.triggerSpecialBansos();
              bumpUI();
            }}
            onToggleAutoBuild={(v) => {
              sim.W.auto = v;
              sim.save();
              bumpUI();
            }}
            onToggleAutoCrisis={(v) => {
              sim.W.crisis = v;
              sim.save();
              bumpUI();
            }}
          />

          <BuildDock
            tool={tool}
            kas={W.kas}
            W={W}
            stats={stats}
            drawerTab={drawerTab}
            overlay={overlay}
            enableNightCycle={enableNightCycle}
            lockBuildMode={lockBuildMode}
            onToggleLockBuildMode={() => {
              setLockBuildMode((v) => !v);
              sound.click();
            }}
            onSelectTool={(t) => {
              setTool(t);
              sound.click();
            }}
            onOpenHub={handleOpenHub}
            onClosePopup={() => {
              setDrawerTab(null);
              sound.click();
            }}
            onChangeOverlay={(mode) => {
              setOverlay(mode);
              sound.click();
            }}
            onToggleNightCycle={handleToggleNightCycle}
            onFocusCenter={() => {
              focusCenter();
              sound.click();
            }}
          />

          <MissionModal
            missionIdx={W.misi}
            kas={W.kas}
            cost={W.misi !== null ? sim.getMissionCost(W.misi) : 0}
            onChoose={(c) => {
              sim.resolveMission(c);
              sound.click();
              bumpUI();
            }}
          />

          <MenuModal
            open={menuOpen}
            seed={W.seed}
            activeSlotId={sim.activeSlotId}
            slots={slots}
            autoBuild={W.auto}
            autoCrisis={W.crisis}
            muted={muted}
            onClose={() => setMenuOpen(false)}
            onToggleMute={() => {
              const next = !muted;
              sound.setMuted(next);
              setMuted(next);
            }}
            onToggleAutoBuild={(v) => {
              sim.W.auto = v;
              sim.save();
              bumpUI();
            }}
            onToggleAutoCrisis={(v) => {
              sim.W.crisis = v;
              sim.save();
              bumpUI();
            }}
            onSaveToSlot={handleSaveToSlot}
            onLoadSlot={handleLoadSlot}
            onDeleteSlot={handleDeleteSlot}
            onNewIsland={(seed) => handleNewIslandInSlot(sim.activeSlotId, seed)}
            onBackToTitle={() => {
              setScreen('TITLE');
              setDrawerTab(null);
            }}
          />

          <GameOverModal
            open={Boolean(W.over)}
            reason={W.overReason}
            month={W.m}
            peakPop={W.peakPop || W.a.length}
            ipm={stats.ipm}
            gdp={W.gdp}
            onRestart={() => handleNewIslandInSlot(sim.activeSlotId)}
          />
        </>
      )}
    </div>
  );
}

import { FURNITURE_MAP } from '../data/housing';
import { getSpellsForClass } from '../data/spells';
import { canTurn, getNextTurn } from '../sim/cottageRoom';
import type { AreaId, ClassId, FurnitureId, ResidentId, SpellId, Vec2 } from '../sim/types';

export interface HeroInputController {
  readonly pressedKeys: Set<string>;
  isHoldingBasicAttack: () => boolean;
  isRightMouseHeld: () => boolean;
  getRightMouseScreen: () => Vec2;
  clearInputs: () => void;
  dispose: () => void;
}

export interface HeroInputContext {
  canvas: HTMLCanvasElement;
  getScreenSize: () => { width: number; height: number };
  getCamera: () => Vec2 & { zoom: number };
  getCurrentArea: () => AreaId;
  getClassId: () => ClassId;
  isOnTitle: () => boolean;
  isPaused: () => boolean;
  isSceneLocked: () => boolean;
  isFinaleCardBeat: () => boolean;
  isDeleteAsked: () => boolean;
  getPlacingFurnitureId: () => FurnitureId | null;
  getPlacingTurn: () => number;
  setPlacingTurn: (next: number) => void;
  togglePlacingFlip: () => void;
  setPlacingSnap: (snap: boolean) => void;
  setLastWorldMouse: (pos: Vec2) => void;
  getMarkedUid: () => string | null;
  onStopPlacing: () => void;
  onAskDeletePlacing: () => void;
  onAskDeleteMarked: (uid: string) => void;
  onFlipMarked: (uid: string) => void;
  onAnswerDelete: (yes: boolean) => void;
  onSkipFinale: () => void;
  onContinueFinale: () => void;
  onToggleDevConsole: () => void;
  onEscape: () => void;
  onTabTarget: () => void;
  onUseFlask: () => void;
  onInteract: () => void;
  onEatSupper: () => void;
  onToggleMount: () => void;
  onFish: () => void;
  onToggleDrawer: (drawer: 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | 'orin' | 'travel' | 'quests' | 'housing' | 'map' | ResidentId | null) => void;
  onDismissHint: () => void;
  onHearthKey: () => void;
  onHopKey: () => void;
  onCastSpell: (spellId: SpellId) => void;
  onSetMoveTargetFromScreen: (clientX: number, clientY: number) => void;
  onSetStatus: (msg: string) => void;
  onResize: () => void;
}

export function attachHeroInputController(ctx: HeroInputContext): HeroInputController {
  const pressedKeys = new Set<string>();
  let holdingBasicAttack = false;
  let rightMouseHeld = false;
  let rightMouseScreen: Vec2 = { x: 0, y: 0 };
  let wheelSum = 0;

  const clearInputs = () => {
    pressedKeys.clear();
    holdingBasicAttack = false;
    rightMouseHeld = false;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const targetEl = e.target as HTMLElement | null;
    if (targetEl && (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.isContentEditable)) {
      return;
    }
    if (ctx.isOnTitle()) return;
    if (ctx.isSceneLocked()) {
      if (ctx.isFinaleCardBeat()) return;
      const isSkip = e.key === 'Escape';
      const isContinue = e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 'e';
      if (!isSkip && !isContinue) return;
      e.preventDefault();
      if (e.repeat) return;
      if (isSkip) ctx.onSkipFinale();
      else ctx.onContinueFinale();
      return;
    }
    if (e.key === 'F9') {
      e.preventDefault();
      ctx.onToggleDevConsole();
      return;
    }
    if (ctx.isDeleteAsked()) {
      const answer = { y: true, n: false, escape: false }[e.key.toLowerCase()];
      if (answer === undefined) return;
      e.preventDefault();
      if (!e.repeat) ctx.onAnswerDelete(answer);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (ctx.getPlacingFurnitureId() && !ctx.isPaused()) {
        ctx.onStopPlacing();
      } else {
        ctx.onEscape();
      }
      return;
    }
    if (ctx.isPaused()) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      ctx.onTabTarget();
      return;
    }
    const lower = e.key.toLowerCase();
    if (lower === 'q') {
      ctx.onUseFlask();
      return;
    }
    if (lower === 'e') {
      if (!e.repeat) ctx.onInteract();
      return;
    }
    if (lower === 'f') {
      if (!e.repeat) ctx.onEatSupper();
      return;
    }
    if (lower === 'z') {
      if (!e.repeat) ctx.onToggleMount();
      return;
    }
    if (lower === 'x') {
      if (!e.repeat) ctx.onFish();
      return;
    }
    const placingId = ctx.getPlacingFurnitureId();
    if ((e.key === 'Delete' || e.key === 'Backspace') && placingId) {
      e.preventDefault();
      if (!e.repeat) ctx.onAskDeletePlacing();
      return;
    }
    if (lower === 'r' && placingId) {
      ctx.togglePlacingFlip();
      return;
    }
    const markedUid = ctx.getMarkedUid();
    if (markedUid && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      if (!e.repeat) ctx.onAskDeleteMarked(markedUid);
      return;
    }
    if (markedUid && lower === 'r') {
      if (!e.repeat) ctx.onFlipMarked(markedUid);
      return;
    }
    if (lower === 'r') {
      ctx.onToggleDrawer('rowan');
      return;
    }
    if (lower === 'o') {
      ctx.onToggleDrawer('orin');
      return;
    }
    if (lower === 'v') {
      ctx.onToggleDrawer('stash');
      return;
    }
    if (lower === 'b') {
      ctx.onToggleDrawer('camp');
      return;
    }
    if (lower === 'c') {
      ctx.onToggleDrawer('character');
      return;
    }
    if (lower === 'n') {
      ctx.onToggleDrawer('talents');
      return;
    }
    if (lower === 'g') {
      ctx.onDismissHint();
      return;
    }
    if (lower === 'j') {
      ctx.onToggleDrawer('quests');
      return;
    }
    if (lower === 't') {
      ctx.onToggleDrawer('travel');
      return;
    }
    if (lower === 'l') {
      ctx.onToggleDrawer('map');
      return;
    }
    if (lower === 'm') {
      ctx.onToggleDrawer('acts');
      return;
    }
    if (lower === 'h') {
      ctx.onHearthKey();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      ctx.onHopKey();
      return;
    }
    const activeSpells = getSpellsForClass(ctx.getClassId());
    const matchedSpell = activeSpells.find(
      (s) => s.hotkey === e.key || e.code === `Digit${s.hotkey}` || e.code === `Numpad${s.hotkey}`,
    );
    if (matchedSpell) {
      e.preventDefault();
      if (matchedSpell.hotkey === '1') holdingBasicAttack = true;
      ctx.onCastSpell(matchedSpell.id);
      return;
    }
    pressedKeys.add(lower);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    pressedKeys.delete(e.key.toLowerCase());
    if (e.key === '1' || e.code === 'Digit1' || e.code === 'Numpad1') holdingBasicAttack = false;
  };

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    ctx.onSetMoveTargetFromScreen(e.clientX, e.clientY);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button === 2) {
      rightMouseHeld = true;
      rightMouseScreen = { x: e.clientX, y: e.clientY };
      ctx.onSetMoveTargetFromScreen(e.clientX, e.clientY);
    }
  };

  const onWheel = (e: WheelEvent) => {
    const placingId = ctx.getPlacingFurnitureId();
    if (!placingId || ctx.isDeleteAsked() || e.ctrlKey || ctx.isPaused()) return;
    e.preventDefault();
    if (!canTurn(placingId)) {
      ctx.onSetStatus(`🪑 ${FURNITURE_MAP[placingId].name} looks the same from every side. R flips it.`);
      return;
    }
    const delta = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? e.deltaY : e.deltaY * 40;
    wheelSum = Math.sign(delta) === Math.sign(wheelSum) ? wheelSum + delta : delta;
    if (Math.abs(wheelSum) < 50) return;
    ctx.setPlacingTurn(getNextTurn(placingId, ctx.getPlacingTurn(), wheelSum > 0 ? 1 : -1));
    wheelSum = 0;
  };

  const onPointerMove = (e: PointerEvent) => {
    ctx.setPlacingSnap(e.shiftKey);
    if (ctx.getCurrentArea() === 'player_cottage' && ctx.getPlacingFurnitureId()) {
      const rect = ctx.canvas.getBoundingClientRect();
      const { width, height } = ctx.getScreenSize();
      const cam = ctx.getCamera();
      ctx.setLastWorldMouse({
        x: cam.x + (e.clientX - rect.left - width * 0.5) / cam.zoom,
        y: cam.y + (e.clientY - rect.top - height * 0.5) / cam.zoom,
      });
    }
    if (rightMouseHeld) {
      rightMouseScreen = { x: e.clientX, y: e.clientY };
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.button === 2) rightMouseHeld = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearInputs);
  window.addEventListener('resize', ctx.onResize);
  window.addEventListener('pointerup', onPointerUp);
  ctx.canvas.addEventListener('contextmenu', onContextMenu);
  ctx.canvas.addEventListener('pointerdown', onPointerDown);
  ctx.canvas.addEventListener('pointermove', onPointerMove);
  ctx.canvas.addEventListener('wheel', onWheel, { passive: false });

  return {
    pressedKeys,
    isHoldingBasicAttack: () => holdingBasicAttack,
    isRightMouseHeld: () => rightMouseHeld,
    getRightMouseScreen: () => rightMouseScreen,
    clearInputs,
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      window.removeEventListener('resize', ctx.onResize);
      window.removeEventListener('pointerup', onPointerUp);
      ctx.canvas.removeEventListener('contextmenu', onContextMenu);
      ctx.canvas.removeEventListener('pointerdown', onPointerDown);
      ctx.canvas.removeEventListener('pointermove', onPointerMove);
      ctx.canvas.removeEventListener('wheel', onWheel);
    },
  };
}

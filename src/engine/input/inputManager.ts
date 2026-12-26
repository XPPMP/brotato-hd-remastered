import type { AimMode, SimInput } from '../sim/types';

const GAMEPAD_DEADZONE = 0.18;

function clampUnit(x: number, y: number): { x: number; y: number; mag: number } {
  const lenSq = x * x + y * y;
  if (lenSq <= 0.000001) {
    return { x: 0, y: 0, mag: 0 };
  }
  const len = Math.sqrt(lenSq);
  if (len > 1) {
    return { x: x / len, y: y / len, mag: 1 };
  }
  return { x, y, mag: len };
}

function applyDeadzone(rawX: number, rawY: number, deadzone = GAMEPAD_DEADZONE): { x: number; y: number; mag: number } {
  const len = Math.hypot(rawX, rawY);
  if (len < deadzone) {
    return { x: 0, y: 0, mag: 0 };
  }
  const scaled = Math.min(1, (len - deadzone) / (1 - deadzone));
  return { x: (rawX / len) * scaled, y: (rawY / len) * scaled, mag: scaled };
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Unified keyboard, mouse, touch joystick, and HTML5 Gamepad input controller.
 * Coordinates match the attached container element's local pixel space so
 * `poll(playerScreenX, playerScreenY)` aligns precisely with `ArenaRenderer.getScreenPlayerPos()`.
 */
export class InputManager {
  private target: HTMLElement | null = null;
  private attached = false;

  private readonly keys = new Set<string>();
  private aimMode: AimMode = 'auto';

  private mouseLocalX = 0;
  private mouseLocalY = 0;
  private hasMousePosition = false;
  private mouseDown = false;

  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchAimX = 0;
  private touchAimY = 0;

  private pauseLatched = false;
  private prevGamepadStart = false;
  private prevGamepadAimToggle = false;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (isEditableElement(e.target)) return;

    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (code === 'Space' || code === 'KeyM') {
        this.toggleAimMode();
      } else if (code === 'Escape' || code === 'KeyP') {
        this.pauseLatched = true;
      }
    }

    this.keys.add(code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onWindowBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchAimX = 0;
    this.touchAimY = 0;
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.updateMouseCoords(e.clientX, e.clientY);
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    this.updateMouseCoords(e.clientX, e.clientY);
    if (e.button === 0) {
      this.mouseDown = true;
    }
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (e.button === 0) {
      this.mouseDown = false;
    }
  };

  private readonly onMouseMoveFallback = (e: MouseEvent): void => {
    this.updateMouseCoords(e.clientX, e.clientY);
  };

  private updateMouseCoords(clientX: number, clientY: number): void {
    if (!this.target) return;
    const rect = this.target.getBoundingClientRect();
    this.mouseLocalX = clientX - rect.left;
    this.mouseLocalY = clientY - rect.top;
    this.hasMousePosition = true;
  }

  public attach(target: HTMLElement): void {
    if (this.attached && this.target === target) return;
    this.detach();
    this.target = target;
    this.attached = true;

    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    target.addEventListener('pointermove', this.onPointerMove);
    target.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    target.addEventListener('mousemove', this.onMouseMoveFallback);
  }

  public detach(): void {
    if (!this.attached) return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    if (this.target) {
      this.target.removeEventListener('pointermove', this.onPointerMove);
      this.target.removeEventListener('pointerdown', this.onPointerDown);
      this.target.removeEventListener('mousemove', this.onMouseMoveFallback);
    }
    window.removeEventListener('pointerup', this.onPointerUp);

    this.target = null;
    this.attached = false;
    this.onWindowBlur();
    this.pauseLatched = false;
  }

  public setAimMode(mode: AimMode): void {
    this.aimMode = mode;
  }

  public toggleAimMode(): AimMode {
    this.aimMode = this.aimMode === 'auto' ? 'manual' : 'auto';
    return this.aimMode;
  }

  public getAimMode(): AimMode {
    return this.aimMode;
  }

  public setTouchMove(x: number, y: number): void {
    const clamped = clampUnit(x, y);
    this.touchMoveX = clamped.x;
    this.touchMoveY = clamped.y;
  }

  public setTouchAim(x: number, y: number): void {
    const clamped = clampUnit(x, y);
    this.touchAimX = clamped.x;
    this.touchAimY = clamped.y;
  }

  public consumePausePressed(): boolean {
    const was = this.pauseLatched;
    this.pauseLatched = false;
    return was;
  }

  private pollGamepad(): {
    moveX: number;
    moveY: number;
    aimX: number;
    aimY: number;
    aimActive: boolean;
  } {
    let moveX = 0;
    let moveY = 0;
    let aimX = 0;
    let aimY = 0;
    let aimActive = false;

    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return { moveX, moveY, aimX, aimY, aimActive };
    }

    const pads = navigator.getGamepads();
    let pad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i]!.connected) {
        pad = pads[i];
        break;
      }
    }
    if (!pad) {
      this.prevGamepadStart = false;
      this.prevGamepadAimToggle = false;
      return { moveX, moveY, aimX, aimY, aimActive };
    }

    const left = applyDeadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
    moveX = left.x;
    moveY = left.y;

    // D-pad fallback movement
    if (left.mag === 0) {
      const up = pad.buttons[12]?.pressed ? -1 : 0;
      const down = pad.buttons[13]?.pressed ? 1 : 0;
      const lt = pad.buttons[14]?.pressed ? -1 : 0;
      const rt = pad.buttons[15]?.pressed ? 1 : 0;
      const dpad = clampUnit(lt + rt, up + down);
      moveX = dpad.x;
      moveY = dpad.y;
    }

    const right = applyDeadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
    if (right.mag > 0) {
      aimX = right.x / right.mag;
      aimY = right.y / right.mag;
      aimActive = true;
    }

    // Start (button 9) triggers pause on press edge
    const startPressed = Boolean(pad.buttons[9]?.pressed);
    if (startPressed && !this.prevGamepadStart) {
      this.pauseLatched = true;
    }
    this.prevGamepadStart = startPressed;

    // Y (3) or LB (4) toggles aim mode on press edge
    const aimTogglePressed = Boolean(pad.buttons[3]?.pressed || pad.buttons[4]?.pressed);
    if (aimTogglePressed && !this.prevGamepadAimToggle) {
      this.toggleAimMode();
    }
    this.prevGamepadAimToggle = aimTogglePressed;

    return { moveX, moveY, aimX, aimY, aimActive };
  }

  public poll(playerScreenX: number, playerScreenY: number): SimInput {
    // 1. Keyboard movement
    let kbX = 0;
    let kbY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbY += 1;
    const kb = clampUnit(kbX, kbY);

    // 2. Gamepad
    const gp = this.pollGamepad();

    // 3. Combine keyboard + touch + gamepad movement
    const combinedMove = clampUnit(
      kb.x + this.touchMoveX + gp.moveX,
      kb.y + this.touchMoveY + gp.moveY
    );

    // 4. Aim resolution (touch right stick > gamepad right stick > mouse in manual mode)
    let aimX = 1;
    let aimY = 0;
    let aimActive = false;

    const touchAimMag = Math.hypot(this.touchAimX, this.touchAimY);
    if (touchAimMag > 0.1) {
      aimX = this.touchAimX / touchAimMag;
      aimY = this.touchAimY / touchAimMag;
      aimActive = true;
    } else if (gp.aimActive) {
      aimX = gp.aimX;
      aimY = gp.aimY;
      aimActive = true;
    } else if (this.hasMousePosition && (this.aimMode === 'manual' || this.mouseDown)) {
      const dx = this.mouseLocalX - playerScreenX;
      const dy = this.mouseLocalY - playerScreenY;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        aimX = dx / dist;
        aimY = dy / dist;
        aimActive = this.aimMode === 'manual' || this.mouseDown;
      }
    }

    const pausePressed = this.consumePausePressed();

    return {
      moveX: combinedMove.x,
      moveY: combinedMove.y,
      aimX,
      aimY,
      aimMode: this.aimMode,
      aimActive,
      pausePressed,
    };
  }
}

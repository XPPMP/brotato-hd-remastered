import React, { useEffect, useRef, useState } from 'react';
import type { AimMode } from '../engine/sim/types';

export interface TouchControlsProps {
  visible: boolean;
  aimMode: AimMode;
  hint?: string;
  onMoveChange: (x: number, y: number) => void;
  onAimChange: (x: number, y: number) => void;
}

interface StickProps {
  label: string;
  color: string;
  onChange: (x: number, y: number) => void;
}

const RADIUS = 54;

const VirtualStick: React.FC<StickProps> = ({ label, color, onChange }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > RADIUS) {
      dx = (dx / dist) * RADIUS;
      dy = (dy / dist) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / RADIUS, dy / RADIUS);
  };

  const reset = () => {
    activePointerId.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      className="relative w-32 h-32 rounded-full border-4 border-[#0f0d14] bg-black/35 backdrop-blur-sm touch-none select-none flex items-center justify-center"
      style={{ boxShadow: '0 4px 0 rgba(15,13,20,0.9), inset 0 0 18px rgba(0,0,0,0.55)' }}
      onPointerDown={(e) => {
        if (activePointerId.current !== null) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        activePointerId.current = e.pointerId;
        setActive(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
    >
      <span className="text-[11px] font-black uppercase tracking-wider text-white/45 pointer-events-none">
        {label}
      </span>
      <div
        className="absolute w-14 h-14 rounded-full border-4 border-[#0f0d14] pointer-events-none transition-transform duration-75"
        style={{
          backgroundColor: color,
          opacity: active ? 0.96 : 0.72,
          transform: `translate(${knob.x}px, ${knob.y}px)`,
          boxShadow: '0 3px 0 #0f0d14, inset 0 3px 0 rgba(255,255,255,0.35)',
        }}
      />
    </div>
  );
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  aimMode,
  hint,
  onMoveChange,
  onAimChange,
}) => {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const update = () => {
      setIsTouchDevice(Boolean(mq?.matches || navigator.maxTouchPoints > 0));
    };
    update();
    mq?.addEventListener?.('change', update);
    return () => mq?.removeEventListener?.('change', update);
  }, []);

  if (!visible && !isTouchDevice) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 pointer-events-none flex items-end justify-between px-5 pb-6 sm:px-8 sm:pb-8"
      aria-label={hint}
    >
      <div className="pointer-events-auto">
        <VirtualStick label="MOVE" color="#facc15" onChange={onMoveChange} />
      </div>
      {aimMode === 'manual' && (
        <div className="pointer-events-auto">
          <VirtualStick label="AIM" color="#fb7185" onChange={onAimChange} />
        </div>
      )}
    </div>
  );
};

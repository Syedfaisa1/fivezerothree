import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const gestureRef = useRef<{
    pointerId: number;
    startY: number;
    startTime: number;
    fromHeader: boolean;
    active: boolean;
    isMouse: boolean;
  } | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      setIsDragging(false);
      setIsClosing(false);
      gestureRef.current = null;
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;

      const dy = e.clientY - g.startY;
      if (!g.active) {
        if (Math.abs(dy) < 6) return;

        // If started in scrollable body, only drag sheet when pulling down from top
        if (!g.fromHeader) {
          const atTop = (bodyRef.current?.scrollTop ?? 0) <= 0;
          if (dy <= 0 || !atTop) {
            gestureRef.current = null;
            return;
          }
        }
        g.active = true;
        setIsDragging(true);
      }

      if (g.isMouse) {
        window.getSelection()?.removeAllRanges();
      }

      if (dy < 0) {
        setDragY(Math.max(-18, dy * 0.16));
      } else {
        setDragY(dy);
      }
    };

    const finishDrag = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;
      gestureRef.current = null;

      if (!g.active) {
        setIsDragging(false);
        return;
      }

      const dy = Math.max(0, e.clientY - g.startY);
      const elapsed = Math.max(1, performance.now() - g.startTime);
      const velocity = dy / elapsed; // px per ms
      const panelHeight = panelRef.current?.clientHeight || 420;
      const shouldClose = dy > Math.min(120, panelHeight * 0.28) || (velocity > 0.45 && dy > 32);

      setIsDragging(false);

      if (shouldClose) {
        setIsClosing(true);
        setDragY(panelHeight + 48);
        if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = window.setTimeout(() => {
          onCloseRef.current();
        }, 180);
      } else {
        setDragY(0);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const startGesture = (e: React.PointerEvent, fromHeader: boolean) => {
    if (isClosing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a')) return;

    gestureRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startTime: performance.now(),
      fromHeader,
      active: false,
      isMouse: e.pointerType === 'mouse',
    };
  };

  const backdropOpacity = isClosing
    ? 0
    : dragY > 0
    ? Math.max(0.2, 1 - dragY / 380)
    : 1;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        opacity: backdropOpacity,
        transition: isDragging ? 'none' : 'opacity 180ms ease',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isClosing) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="sheet-panel"
        style={{
          transform: `translate3d(0, ${dragY}px, 0)`,
          transition: isDragging
            ? 'none'
            : isClosing
            ? 'transform 180ms ease-in'
            : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
          userSelect: isDragging ? 'none' : undefined,
        }}
      >
        <div
          className="sheet-drag-zone"
          onPointerDown={(e) => startGesture(e, true)}
        >
          <div className="sheet-handle" aria-hidden="true" />
          <div className="sheet-header">
            <div>
              <div className="t-title" style={{ fontSize: 18 }}>
                {title}
              </div>
              {subtitle && <div className="t-caption">{subtitle}</div>}
            </div>
            <button
              type="button"
              className="icon-btn-48"
              onClick={onClose}
              aria-label={`Close ${title}`}
              style={{ color: 'var(--text-secondary)' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div
          ref={bodyRef}
          className="sheet-body"
          onPointerDown={(e) => startGesture(e, false)}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

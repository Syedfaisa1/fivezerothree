import React, { useEffect, useRef, useState } from 'react';

interface SwipeTabPagerProps<T extends string> {
  tabs: readonly T[];
  activeTab: T;
  disabled?: boolean;
  onSelectTab: (tab: T) => void;
  renderTab: (tab: T) => React.ReactNode;
}

/**
 * Checks whether a gesture started inside an inner horizontal scroller,
 * swipeable row, form control, or modal backdrop that should own the gesture.
 */
function isInnerHorizontalTarget(target: EventTarget | null, boundary: HTMLElement | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      '.h-strip, [data-swipe-row="true"], [data-no-tab-swipe="true"], input, textarea, select, [role="dialog"], .sheet-backdrop'
    )
  ) {
    return true;
  }

  let el: HTMLElement | null = target instanceof HTMLElement ? target : target.parentElement;
  while (el && el !== boundary) {
    if (el.scrollWidth > el.clientWidth + 2) {
      const overflowX = window.getComputedStyle(el).overflowX;
      if (overflowX === 'auto' || overflowX === 'scroll') {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Instagram/Snapchat-style horizontal swipe pager for primary bottom tabs.
 * Tracks live horizontal finger/mouse drag and slides smoothly between tabs.
 */
export function SwipeTabPager<T extends string>({
  tabs,
  activeTab,
  disabled = false,
  onSelectTab,
  renderTab,
}: SwipeTabPagerProps<T>) {
  const activeIndex = Math.max(0, tabs.indexOf(activeTab));
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [animateSlide, setAnimateSlide] = useState(false);

  const didDragRef = useRef(false);
  const dragCleanupTimerRef = useRef<number | null>(null);
  const slideTimerRef = useRef<number | null>(null);
  const lastWheelAtRef = useRef(0);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const onSelectTabRef = useRef(onSelectTab);
  onSelectTabRef.current = onSelectTab;

  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lastDx: number;
    axis: 'horizontal' | 'vertical' | null;
    isMouse: boolean;
  } | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      g.lastDx = dx;

      if (g.axis === null) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          g.axis = 'vertical';
          gestureRef.current = null;
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          g.axis = 'horizontal';
          didDragRef.current = true;
          setIsDragging(true);
        } else {
          return;
        }
      }

      if (g.isMouse) {
        window.getSelection()?.removeAllRanges();
      }

      const idx = activeIndexRef.current;
      const pullingPastEdge = (idx === 0 && dx > 0) || (idx === tabsRef.current.length - 1 && dx < 0);
      setDragOffsetPx(pullingPastEdge ? dx * 0.25 : dx);
    };

    const finishGesture = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;
      gestureRef.current = null;

      if (g.axis !== 'horizontal') {
        setIsDragging(false);
        setDragOffsetPx(0);
        return;
      }

      const dx = e.clientX - g.startX;
      const elapsed = Math.max(1, performance.now() - g.startTime);
      const velocity = dx / elapsed; // px per ms
      const width = viewportRef.current?.clientWidth || 360;
      const distanceThreshold = Math.min(72, width * 0.22);
      const passedSwipe =
        Math.abs(dx) > distanceThreshold || (Math.abs(velocity) > 0.35 && Math.abs(dx) > 22);

      const idx = activeIndexRef.current;
      const currentTabs = tabsRef.current;
      if (passedSwipe) {
        if (dx < 0 && idx < currentTabs.length - 1) {
          onSelectTabRef.current(currentTabs[idx + 1]);
        } else if (dx > 0 && idx > 0) {
          onSelectTabRef.current(currentTabs[idx - 1]);
        }
      }

      setAnimateSlide(true);
      if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
      slideTimerRef.current = window.setTimeout(() => setAnimateSlide(false), 300);

      setIsDragging(false);
      setDragOffsetPx(0);

      if (dragCleanupTimerRef.current) {
        window.clearTimeout(dragCleanupTimerRef.current);
      }
      dragCleanupTimerRef.current = window.setTimeout(() => {
        didDragRef.current = false;
      }, 90);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
      if (dragCleanupTimerRef.current) {
        window.clearTimeout(dragCleanupTimerRef.current);
      }
      if (slideTimerRef.current) {
        window.clearTimeout(slideTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (document.querySelector('.sheet-backdrop')) return;
    if (isInnerHorizontalTarget(e.target, viewportRef.current)) return;

    didDragRef.current = false;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lastDx: 0,
      axis: null,
      isMouse: e.pointerType === 'mouse',
    };
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (document.querySelector('.sheet-backdrop')) return;
    if (isInnerHorizontalTarget(e.target, viewportRef.current)) return;

    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.6 && Math.abs(e.deltaX) > 28) {
      const now = performance.now();
      if (now - lastWheelAtRef.current < 420) return;
      lastWheelAtRef.current = now;

      if (e.deltaX > 0 && activeIndex < tabs.length - 1) {
        setAnimateSlide(true);
        if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
        slideTimerRef.current = window.setTimeout(() => setAnimateSlide(false), 300);
        onSelectTab(tabs[activeIndex + 1]);
      } else if (e.deltaX < 0 && activeIndex > 0) {
        setAnimateSlide(true);
        if (slideTimerRef.current) window.clearTimeout(slideTimerRef.current);
        slideTimerRef.current = window.setTimeout(() => setAnimateSlide(false), 300);
        onSelectTab(tabs[activeIndex - 1]);
      }
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      e.preventDefault();
      e.stopPropagation();
      didDragRef.current = false;
    }
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onWheel={handleWheel}
      onClickCapture={handleClickCapture}
      style={{
        position: 'relative',
        flex: 1,
        minHeight: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        touchAction: 'pan-y',
        userSelect: isDragging ? 'none' : undefined,
      }}
    >
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 0,
          width: '100%',
          height: '100%',
          transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          transition:
            isDragging || !animateSlide
              ? 'none'
              : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        {tabs.map((tab) => (
          <div
            key={tab}
            aria-hidden={tab !== activeTab}
            style={{
              flex: '0 0 100%',
              width: '100%',
              minWidth: '100%',
              height: '100%',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div className="screen-scroll" style={{ height: '100%' }}>
              {renderTab(tab)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

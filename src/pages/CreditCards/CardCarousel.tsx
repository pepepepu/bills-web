import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import styled from "styled-components";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { CreditCard3D } from "../../components";
import type { CreditCard } from "../../interfaces/creditCard";
import { media } from "../../styles/medias";

const THRESHOLD = 8;
const GAP = 16;
const RUBBER = 0.32;
const SPRING = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 } as const;

const Viewport = styled.div`
  margin: 0 -1.25rem;
  padding: 10px 1.25rem 14px;
  overflow: hidden;

  ${media.tabletAndUp} {
    margin: 0 -10px;
    padding: 10px;
  }
`;

const Track = styled(motion.div)<{ $dragging: boolean }>`
  display: flex;
  gap: ${GAP}px;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  cursor: ${({ $dragging }) => ($dragging ? "grabbing" : "grab")};

  * {
    cursor: inherit;
  }
`;

const Slot = styled(motion.div)`
  flex: 0 0 min(84%, 340px);
  min-width: 0;
  transform-origin: 50% 60%;

  ${media.tabletAndUp} {
    flex-basis: 340px;
  }
`;

interface CardCarouselProps {
  cards: CreditCard[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

type Gesture = {
  id: number;
  startX: number;
  startY: number;
  originX: number;
  active: boolean;
  cancelled: boolean;
  samples: { x: number; t: number }[];
  index: number;
};

const CardCarousel = ({ cards, selectedId, onSelect }: CardCarouselProps) => {
  const reduced = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const x = useMotionValue(0);
  const pull = useMotionValue(0);
  const rotate = useTransform(pull, [-240, 240], [-2, 2], { clamp: true });
  const [metrics, setMetrics] = useState({ step: 0, max: 0 });
  const [pressed, setPressed] = useState<number | null>(null);
  const [tilted, setTilted] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const selectedIndex = Math.max(0, cards.findIndex((c) => c.id === selectedId));

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!viewport || !track || !first) return;
    const step = first.offsetWidth + GAP;
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    setMetrics((m) => (m.step === step && m.max === max ? m : { step, max }));
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, [measure, cards.length]);

  const targetFor = useCallback(
    (index: number) => -Math.min(index * metrics.step, metrics.max),
    [metrics],
  );

  const settle = useCallback(
    (index: number) => {
      const transition = reduced ? { duration: 0 } : SPRING;
      animate(x, targetFor(index), transition);
      animate(pull, 0, transition);
    },
    [reduced, targetFor, x, pull],
  );

  useEffect(() => {
    if (gesture.current?.active) return;
    settle(selectedIndex);
  }, [selectedIndex, settle]);

  const bounded = (value: number) => {
    const min = -metrics.max;
    if (value > 0) return value * RUBBER;
    if (value < min) return min + (value - min) * RUBBER;
    return value;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const slot = (e.target as HTMLElement).closest<HTMLElement>("[data-slot]");
    gesture.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: x.get(),
      active: false,
      cancelled: false,
      samples: [{ x: e.clientX, t: e.timeStamp }],
      index: slot ? Number(slot.dataset.slot) : selectedIndex,
    };
    suppressClick.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId || g.cancelled) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.active) {
      if (Math.abs(dx) < THRESHOLD && Math.abs(dy) < THRESHOLD) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        g.cancelled = true;
        return;
      }
      g.active = true;
      suppressClick.current = true;
      x.stop();
      g.originX = x.get();
      g.startX = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      setPressed(g.index);
      setTilted(g.index);
      setDragging(true);
    }
    const delta = e.clientX - g.startX;
    x.set(bounded(g.originX + delta));
    pull.set(reduced ? 0 : delta);
    g.samples.push({ x: e.clientX, t: e.timeStamp });
    if (g.samples.length > 6) g.samples.shift();
  };

  const finish = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== e.pointerId || !g.active) return;
    setPressed(null);
    setDragging(false);
    const first = g.samples[0];
    const last = g.samples[g.samples.length - 1];
    const dt = Math.max(1, last.t - first.t);
    const velocity = ((last.x - first.x) / dt) * 1000;
    const delta = e.clientX - g.startX;
    let next = selectedIndex;
    if (cards.length > 1 && metrics.step > 0) {
      const far = Math.abs(delta) > metrics.step * 0.22;
      const flick = Math.abs(velocity) > 420;
      if (far || flick) {
        const direction = (flick ? velocity : delta) < 0 ? 1 : -1;
        next = Math.min(cards.length - 1, Math.max(0, selectedIndex + direction));
      }
    }
    settle(next);
    if (next !== selectedIndex) onSelect(cards[next].id);
  };

  return (
    <Viewport ref={viewportRef}>
      <Track
        ref={trackRef}
        role="group"
        aria-label="Seus cartões"
        $dragging={dragging}
        style={{ x }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onClickCapture={(e) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {cards.map((c, i) => (
          <Slot
            key={c.id}
            data-slot={i}
            animate={{ scale: pressed === i && !reduced ? 1.015 : 1 }}
            transition={reduced ? { duration: 0 } : SPRING}
            style={{ rotate: tilted === i ? rotate : 0 }}
          >
            <CreditCard3D
              bank={c.bank}
              limit={c.limit}
              availableLimit={c.availableLimit}
              usedLimit={c.usedLimit}
              overLimit={c.overLimit}
              closingDay={c.closingDay}
              dueDay={c.dueDay}
              selected={c.id === selectedId}
              onSelect={() => onSelect(c.id)}
            />
          </Slot>
        ))}
      </Track>
    </Viewport>
  );
};

export default CardCarousel;

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import type { BillingCycle, PricingPlan, TierId } from "../data/plans";
import { PlanCard } from "./PlanCard";

const PEEK = 44;
const SCALE_STEP = 0.04;
const SWIPE_THRESHOLD = 40;
const AXIS_LOCK = 10;
const MIN_STACK_CARD_HEIGHT = 80;
/** Stack cards use natural content height — no viewport-based cap (long phones). */
const STACK_HEIGHT_PAD = 24;

function signedOffset(index: number, active: number, count: number) {
  let delta = index - active;
  const half = count / 2;
  if (delta > half) delta -= count;
  if (delta < -half) delta += count;
  return delta;
}

/** Mobile-only overlapping plan deck. Hidden from sm and up via CSS. */
export function PlanCardStack({
  cycle,
  plans,
  currentPlanTier = null,
}: {
  cycle: BillingCycle;
  plans: PricingPlan[];
  currentPlanTier?: TierId | null;
}) {
  const count = plans.length;
  const featuredIndex = plans.findIndex((plan) => plan.featured);
  const [active, setActive] = useState(featuredIndex >= 0 ? featuredIndex : 0);
  const [cardHeight, setCardHeight] = useState(0);
  const [dragX, setDragX] = useState(0);
  const stackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    dragging: boolean;
    axis: "pending" | "x" | "y";
  } | null>(null);
  const skipClick = useRef(false);
  const labelId = useId();

  useEffect(() => {
    if (featuredIndex >= 0) setActive(featuredIndex);
  }, [featuredIndex]);

  const measure = useCallback(() => {
    const stack = stackRef.current;
    if (!stack || cardRefs.current.length === 0) return;

    const itemWidthPx = Math.min(
      Math.max(0, stack.clientWidth - 56),
      Math.round(20.5 * 16),
    );

    const next = Math.round(
      Math.max(
        0,
        ...cardRefs.current.map((node) => {
          const action = node?.querySelector<HTMLElement>(".pricing-plan-card-action");
          const card = node?.querySelector<HTMLElement>(".pricing-plan-card");
          if (!node || !card) return 0;

          const previousItemHeight = node.style.height;
          const previousItemWidth = node.style.width;
          const previousActionHeight = action?.style.height ?? "";
          const previousCardHeight = card.style.height;
          const previousCardMinHeight = card.style.minHeight;

          if (itemWidthPx > 0) node.style.width = `${itemWidthPx}px`;
          node.style.height = "auto";
          if (action) action.style.height = "auto";
          card.style.setProperty("height", "auto", "important");
          card.style.setProperty("min-height", "0", "important");
          card.style.setProperty("max-height", "none", "important");

          const spacers = card.querySelectorAll<HTMLElement>(".pricing-plan-card__spacer");
          const spacerFlex: string[] = [];
          spacers.forEach((spacer, index) => {
            spacerFlex[index] = spacer.style.flex;
            spacer.style.flex = "0 0 auto";
          });

          const natural = card.scrollHeight;

          spacers.forEach((spacer, index) => {
            if (spacerFlex[index]) spacer.style.flex = spacerFlex[index];
            else spacer.style.removeProperty("flex");
          });

          node.style.height = previousItemHeight;
          if (itemWidthPx > 0) {
            if (previousItemWidth) node.style.width = previousItemWidth;
            else node.style.removeProperty("width");
          }
          if (action) {
            if (previousActionHeight) action.style.height = previousActionHeight;
            else action.style.removeProperty("height");
          }
          if (previousCardHeight) card.style.height = previousCardHeight;
          else card.style.removeProperty("height");
          if (previousCardMinHeight) card.style.minHeight = previousCardMinHeight;
          else card.style.removeProperty("min-height");
          card.style.removeProperty("max-height");

          return natural;
        }),
      ),
    );
    if (next < MIN_STACK_CARD_HEIGHT) return;
    setCardHeight((current) => (current === next ? current : next));
  }, []);

  useLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const node of cardRefs.current) {
      if (!node) continue;
      observer.observe(node);
      const card = node.querySelector(".pricing-plan-card");
      if (card) observer.observe(card);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, cycle, plans]);

  const goTo = useCallback(
    (index: number) => {
      if (count === 0) return;
      setActive(((index % count) + count) % count);
      setDragX(0);
    },
    [count],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      axis: "pending",
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const session = pointer.current;
    if (!session || session.id !== event.pointerId) return;
    if (session.axis === "y") return;

    const dx = event.clientX - session.x;
    const dy = event.clientY - session.y;

    if (session.axis === "pending") {
      if (Math.abs(dx) < AXIS_LOCK && Math.abs(dy) < AXIS_LOCK) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        session.axis = "y";
        return;
      }
      session.axis = "x";
      session.dragging = true;
      stackRef.current?.setPointerCapture(event.pointerId);
    }

    if (session.dragging) {
      event.preventDefault();
      setDragX(dx);
    }
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const session = pointer.current;
    if (!session || session.id !== event.pointerId) return;
    const dx = event.clientX - session.x;
    const wasDragging = session.dragging;
    pointer.current = null;
    setDragX(0);
    if (!wasDragging) return;
    skipClick.current = true;
    event.preventDefault();
    if (dx <= -SWIPE_THRESHOLD) goTo(active + 1);
    else if (dx >= SWIPE_THRESHOLD) goTo(active - 1);
  };

  const stackHeight = cardHeight > 0 ? cardHeight + STACK_HEIGHT_PAD : undefined;

  return (
    <div
      ref={stackRef}
      className="pricing-card-stack"
      role="list"
      aria-labelledby={labelId}
      style={stackHeight ? { height: stackHeight } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onClickCapture={(event) => {
        if (pointer.current?.dragging || skipClick.current) {
          event.preventDefault();
          event.stopPropagation();
          skipClick.current = false;
        }
      }}
    >
      <p id={labelId} className="sr-only">
        Membership plans. Swipe left or right, or tap a card to bring it forward.
      </p>
      {plans.map((plan, index) => {
        const offset = signedOffset(index, active, count);
        const isFront = offset === 0;
        const x = offset * PEEK + dragX * 0.72;
        const scale = 1 - Math.min(Math.abs(offset), 3) * SCALE_STEP;

        return (
          <div
            key={plan.id}
            ref={(node) => {
              cardRefs.current[index] = node;
            }}
            role="listitem"
            className={cn(
              "pricing-card-stack__item",
              isFront && "pricing-card-stack__item--front",
              dragX !== 0 && "pricing-card-stack__item--dragging",
            )}
            style={{
              height: cardHeight > 0 ? cardHeight : undefined,
              transform: `translate3d(-50%, 0, 0) translate3d(${x}px, 0, 0) scale(${scale})`,
              zIndex: count - Math.abs(offset),
            }}
            aria-current={isFront ? "true" : undefined}
            aria-hidden={isFront ? undefined : true}
            onClick={() => {
              if (pointer.current?.dragging) return;
              if (!isFront) goTo(index);
            }}
          >
            <PlanCard
              plan={plan}
              cycle={cycle}
              isCurrentPlan={currentPlanTier !== null && plan.id === currentPlanTier}
            />
          </div>
        );
      })}
    </div>
  );
}

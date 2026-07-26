"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import "./scroll-stack.css";

type ScrollStackItemProps = {
  children: ReactNode;
  itemClassName?: string;
};

type ScrollStackProps = {
  children: ReactNode;
  className?: string;
  itemDistance?: number;
  itemScale?: number;
  itemStackDistance?: number;
  stackPosition?: string;
  scaleEndPosition?: string;
  baseScale?: number;
  scaleDuration?: number;
  rotationAmount?: number;
  blurAmount?: number;
  useWindowScroll?: boolean;
  onStackComplete?: () => void;
};

type CardTransform = {
  scale: number;
};

type CardMetrics = {
  triggerStart: number;
  triggerEnd: number;
  targetScale: number;
};

export function ScrollStackItem({
  children,
  itemClassName = "",
}: ScrollStackItemProps) {
  return (
    <div className={`scroll-stack-card ${itemClassName}`.trim()}>
      {children}
    </div>
  );
}

function ScrollStack({
  children,
  className = "",
  itemDistance = 100,
  itemScale = 0.03,
  itemStackDistance = 30,
  stackPosition = "20%",
  scaleEndPosition = "10%",
  baseScale = 0.85,
  scaleDuration = 0.5,
  useWindowScroll = false,
  onStackComplete,
}: ScrollStackProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stackCompletedRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const cardsRef = useRef<HTMLElement[]>([]);
  const metricsRef = useRef<CardMetrics[]>([]);
  const endElementTopRef = useRef(0);
  const lastTransformsRef = useRef(new Map<number, CardTransform>());
  const isActiveRef = useRef(true);

  const calculateProgress = useCallback(
    (scrollTop: number, start: number, end: number) => {
      if (scrollTop < start) return 0;
      if (scrollTop > end) return 1;
      return (scrollTop - start) / Math.max(end - start, 1);
    },
    [],
  );

  const parsePercentage = useCallback(
    (value: string, containerHeight: number) => {
      if (value.includes("%")) {
        return (Number.parseFloat(value) / 100) * containerHeight;
      }
      return Number.parseFloat(value);
    },
    [],
  );

  const getScrollData = useCallback(() => {
    if (useWindowScroll) {
      return {
        scrollTop: window.scrollY,
        containerHeight: window.innerHeight,
      };
    }

    const scroller = scrollerRef.current;
    return {
      scrollTop: scroller?.scrollTop ?? 0,
      containerHeight: scroller?.clientHeight ?? window.innerHeight,
    };
  }, [useWindowScroll]);

  const getElementOffset = useCallback(
    (element: HTMLElement) => {
      if (!useWindowScroll) return element.offsetTop;

      let offset = 0;
      let current: HTMLElement | null = element;
      while (current) {
        offset += current.offsetTop;
        current = current.offsetParent as HTMLElement | null;
      }
      return offset;
    },
    [useWindowScroll],
  );

  const measureLayout = useCallback(() => {
    const cards = cardsRef.current;
    if (!cards.length) return;

    const { containerHeight } = getScrollData();
    const stackPositionPx = parsePercentage(stackPosition, containerHeight);
    const scaleEndPositionPx = parsePercentage(
      scaleEndPosition,
      containerHeight,
    );
    const endElement = scrollerRef.current?.querySelector<HTMLElement>(
      ".scroll-stack-end",
    );

    endElementTopRef.current = endElement ? getElementOffset(endElement) : 0;
    metricsRef.current = cards.map((card, index) => {
      const cardTop = getElementOffset(card);
      const stickyTop = stackPositionPx + itemStackDistance * index;

      card.style.position = "sticky";
      card.style.top = `${stickyTop}px`;
      card.style.zIndex = String(index + 1);

      return {
        triggerStart: cardTop - stickyTop,
        triggerEnd: cardTop - scaleEndPositionPx,
        targetScale: baseScale + index * itemScale,
      };
    });
  }, [
    baseScale,
    getElementOffset,
    getScrollData,
    itemScale,
    itemStackDistance,
    parsePercentage,
    scaleEndPosition,
    stackPosition,
  ]);

  const updateCardTransforms = useCallback(() => {
    if (!isActiveRef.current || !cardsRef.current.length) return;

    const { scrollTop } = getScrollData();

    cardsRef.current.forEach((card, index) => {
      const metrics = metricsRef.current[index];
      if (!metrics) return;

      const scaleProgress = calculateProgress(
        scrollTop,
        metrics.triggerStart,
        metrics.triggerEnd,
      );
      const easedProgress =
        1 -
        Math.pow(
          1 - scaleProgress,
          1 / Math.max(1, scaleDuration),
        );
      const scale =
        1 - easedProgress * (1 - metrics.targetScale);
      const nextTransform: CardTransform = {
        scale: Math.round(scale * 10000) / 10000,
      };
      const previousTransform = lastTransformsRef.current.get(index);
      const changed =
        !previousTransform ||
        Math.abs(previousTransform.scale - nextTransform.scale) > 0.0005;

      if (changed) {
        card.style.transform = `translateZ(0) scale(${nextTransform.scale})`;
        lastTransformsRef.current.set(index, nextTransform);
      }

      if (index === cardsRef.current.length - 1) {
        const isInView =
          scrollTop >= metrics.triggerStart &&
          scrollTop <= endElementTopRef.current;
        if (isInView && !stackCompletedRef.current) {
          stackCompletedRef.current = true;
          onStackComplete?.();
        } else if (!isInView && stackCompletedRef.current) {
          stackCompletedRef.current = false;
        }
      }
    });
  }, [
    calculateProgress,
    getScrollData,
    onStackComplete,
    scaleDuration,
  ]);

  const scheduleUpdate = useCallback(() => {
    if (animationFrameRef.current !== null) return;
    animationFrameRef.current = requestAnimationFrame(() => {
      animationFrameRef.current = null;
      updateCardTransforms();
    });
  }, [updateCardTransforms]);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const cards = Array.from(
      scroller.querySelectorAll<HTMLElement>(".scroll-stack-card"),
    );
    cardsRef.current = cards;
    const transformsCache = lastTransformsRef.current;

    cards.forEach((card, index) => {
      if (index < cards.length - 1) {
        card.style.marginBottom = `${itemDistance}px`;
      }
      card.style.willChange = "transform";
      card.style.transformOrigin = "top center";
      card.style.backfaceVisibility = "hidden";
      card.style.transform = "translateZ(0)";
      card.style.filter = "";
    });

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const scrollTarget = useWindowScroll ? window : scroller;
    measureLayout();
    if (!reduceMotion) {
      scrollTarget.addEventListener("scroll", scheduleUpdate, {
        passive: true,
      });
    }
    scheduleUpdate();

    const handleResize = () => {
      transformsCache.clear();
      measureLayout();
      scheduleUpdate();
    };
    window.addEventListener("resize", handleResize, { passive: true });

    const observer = new IntersectionObserver(
      ([entry]) => {
        isActiveRef.current = entry.isIntersecting;
        if (entry.isIntersecting) scheduleUpdate();
      },
      {
        root: useWindowScroll ? null : scroller,
        rootMargin: "100% 0px",
      },
    );
    observer.observe(scroller);

    void document.fonts.ready.then(() => {
      measureLayout();
      scheduleUpdate();
    });

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      scrollTarget.removeEventListener("scroll", scheduleUpdate);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      stackCompletedRef.current = false;
      cardsRef.current = [];
      metricsRef.current = [];
      transformsCache.clear();
      isActiveRef.current = true;
    };
  }, [
    itemDistance,
    itemScale,
    itemStackDistance,
    measureLayout,
    onStackComplete,
    scaleDuration,
    scaleEndPosition,
    scheduleUpdate,
    stackPosition,
    useWindowScroll,
  ]);

  return (
    <div
      className={`scroll-stack-scroller ${useWindowScroll ? "scroll-stack-window" : ""} ${className}`.trim()}
      ref={scrollerRef}
    >
      <div className="scroll-stack-inner">
        {children}
        <div className="scroll-stack-end" />
      </div>
    </div>
  );
}

export default ScrollStack;

import { onUnmounted, ref, watch, type Ref } from 'vue';

/**
 * Restringe um valor numérico ao intervalo [min, max].
 */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Interpolação Hermite cúbica suave entre edge0 e edge1.
 */
export function smoothStep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) {
    return x < edge0 ? 0 : 1;
  }
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Interpola suavemente vetores numéricos distribuídos uniformemente em [0, 1].
 */
export function interpolateKeyframes(
  keys: ReadonlyArray<readonly number[]>,
  t: number,
): number[] {
  if (keys.length === 0) {
    return [];
  }

  const first = keys[0];
  if (!first) {
    return [];
  }

  if (keys.length === 1) {
    return [...first];
  }

  const progress = clamp(t, 0, 1);
  const maxIndex = keys.length - 1;
  const scaled = progress * maxIndex;
  const index = Math.min(maxIndex - 1, Math.floor(scaled));
  const localT = smoothStep(0, 1, scaled - index);

  const from = keys[index] ?? first;
  const to = keys[index + 1] ?? from;
  const length = Math.max(from.length, to.length);
  const result = new Array<number>(length);

  for (let i = 0; i < length; i++) {
    const a = from[i] ?? 0;
    const b = to[i] ?? a;
    result[i] = a + (b - a) * localT;
  }

  return result;
}

/**
 * Divide uma frase em palavras para renderização declarativa com v-for.
 */
export function splitWords(text: string): string[] {
  const normalized = text.trim();
  if (!normalized) {
    return [];
  }
  return normalized.split(/\s+/);
}

/**
 * Observa a preferência do sistema `prefers-reduced-motion: reduce`.
 */
export function useReducedMotion(): Ref<boolean> {
  const hasMatchMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const mediaQuery = hasMatchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = ref<boolean>(mediaQuery?.matches ?? false);

  const handleChange = (event: MediaQueryListEvent) => {
    reduced.value = event.matches;
  };

  if (mediaQuery) {
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleChange);
    }
  }

  onUnmounted(() => {
    if (!mediaQuery) return;
    if (typeof mediaQuery.removeEventListener === 'function') {
      mediaQuery.removeEventListener('change', handleChange);
    } else if (typeof mediaQuery.removeListener === 'function') {
      mediaQuery.removeListener(handleChange);
    }
  });

  return reduced;
}

export interface ScrollProgressOptions {
  /** Fator de suavização por quadro (0.04 a 1). Padrão: 0.12. */
  lerp?: number;
  /** Modo de cálculo: seção sticky ou topo hero. Padrão: 'section'. */
  mode?: 'section' | 'hero';
}

export interface ScrollProgressState {
  /** Progresso suavizado com inércia [0, 1]. */
  progress: Ref<number>;
  /** Progresso instantâneo do scroll [0, 1]. */
  rawProgress: Ref<number>;
}

/**
 * Calcula o progresso normalizado de rolagem com inércia em rAF sob demanda.
 * O loop para automaticamente ao estabilizar e respeita `prefers-reduced-motion`.
 */
export function useScrollProgress(
  targetRef: Ref<HTMLElement | null>,
  options: ScrollProgressOptions = {},
): ScrollProgressState {
  const lerp = clamp(options.lerp ?? 0.12, 0.02, 1);
  const mode = options.mode ?? 'section';

  const progress = ref(0);
  const rawProgress = ref(0);
  const reducedMotion = useReducedMotion();

  let targetValue = 0;
  let currentValue = 0;
  let rafId: number | null = null;
  let resizeObserver: ResizeObserver | null = null;

  const measure = (): number => {
    if (typeof window === 'undefined') {
      return 0;
    }

    const el = targetRef.value;
    const viewportHeight = Math.max(window.innerHeight || 1, 1);

    if (mode === 'hero') {
      const heroHeight = Math.max(el?.getBoundingClientRect().height || viewportHeight, 1);
      return clamp(window.scrollY / heroHeight, 0, 1);
    }

    if (!el) {
      return 0;
    }

    const rect = el.getBoundingClientRect();
    if (rect.height > viewportHeight) {
      const travel = Math.max(rect.height - viewportHeight, 1);
      return clamp(-rect.top / travel, 0, 1);
    }

    const naturalTravel = Math.max(viewportHeight + rect.height, 1);
    return clamp((viewportHeight - rect.top) / naturalTravel, 0, 1);
  };

  const stopLoop = () => {
    if (rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const step = () => {
    rafId = null;
    const diff = targetValue - currentValue;

    if (reducedMotion.value || Math.abs(diff) < 0.0004) {
      currentValue = targetValue;
      progress.value = targetValue;
      return;
    }

    currentValue += diff * lerp;
    progress.value = currentValue;
    rafId = window.requestAnimationFrame(step);
  };

  const schedule = () => {
    targetValue = measure();
    rawProgress.value = targetValue;

    if (reducedMotion.value) {
      stopLoop();
      currentValue = targetValue;
      progress.value = targetValue;
      return;
    }

    if (rafId === null && typeof window !== 'undefined') {
      rafId = window.requestAnimationFrame(step);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
  }

  const attachResizeObserver = (el: HTMLElement | null) => {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (el && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(el);
    }
    schedule();
  };

  watch(targetRef, (el) => {
    attachResizeObserver(el);
  }, { immediate: true });

  watch(reducedMotion, (isReduced) => {
    if (isReduced) {
      stopLoop();
      currentValue = targetValue;
      progress.value = targetValue;
    } else {
      schedule();
    }
  });

  onUnmounted(() => {
    stopLoop();
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    }
  });

  return {
    progress,
    rawProgress,
  };
}

/**
 * Revela um elemento uma única vez quando entra na viewport via IntersectionObserver.
 * Se `prefers-reduced-motion` estiver ativo, inicia visível (`true`).
 */
export function useRevealOnScroll(
  targetRef: Ref<HTMLElement | null>,
  threshold = 0.14,
): Ref<boolean> {
  const reducedMotion = useReducedMotion();
  const revealed = ref<boolean>(reducedMotion.value);
  let observer: IntersectionObserver | null = null;

  const disconnect = () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  };

  const observeElement = (el: HTMLElement | null) => {
    disconnect();

    if (revealed.value) {
      return;
    }

    if (reducedMotion.value) {
      revealed.value = true;
      return;
    }

    if (!el || typeof IntersectionObserver === 'undefined') {
      revealed.value = true;
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          revealed.value = true;
          disconnect();
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -6% 0px',
      },
    );

    observer.observe(el);
  };

  watch(targetRef, (el) => {
    observeElement(el);
  }, { immediate: true });

  watch(reducedMotion, (isReduced) => {
    if (isReduced) {
      revealed.value = true;
      disconnect();
    }
  });

  onUnmounted(() => {
    disconnect();
  });

  return revealed;
}

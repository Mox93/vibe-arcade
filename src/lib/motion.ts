import {
  useAnimationControls,
  useReducedMotion,
  type MotionProps,
} from "motion/react";
import { useCallback } from "react";

/** Shared motion vocabulary (lifted from Candy Bingo). Every preset is static under reduced motion. */
type Reduce = boolean | null;

const spring = (bounce: number) => ({ type: "spring" as const, bounce });
const fade: MotionProps = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.2 },
};

export const popKeyframes = [1, 1.35, 0.85, 1];
export const SHAKE_X = [0, -10, 10, -6, 6, 0];

export const tap = (r: Reduce): MotionProps =>
  r ? {} : { whileTap: { scale: 0.9 } };
export const place = (r: Reduce): MotionProps =>
  r
    ? fade
    : {
        initial: { scale: 0.6, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: spring(0.5),
      };
export const flipIn = (r: Reduce, i: number, step = 0.05): MotionProps =>
  r
    ? fade
    : {
        initial: { rotateY: 90, scale: 0.6, opacity: 0 },
        animate: { rotateY: 0, scale: 1, opacity: 1 },
        transition: { delay: i * step, ...spring(0.5) },
      };
export const dropIn = (r: Reduce): MotionProps =>
  r
    ? fade
    : {
        initial: { y: -50, scale: 0.4, opacity: 0 },
        animate: { y: 0, scale: 1, opacity: 1 },
        transition: spring(0.6),
      };
export const pulse = (r: Reduce, on = true): MotionProps =>
  r || !on
    ? {}
    : {
        animate: { scale: [1, 1.08, 1] },
        transition: { repeat: Infinity, duration: 1 },
      };
export const bob = (r: Reduce): MotionProps =>
  r
    ? {}
    : {
        animate: { y: [0, -12, 0] },
        transition: { repeat: Infinity, duration: 1.2 },
      };
export const rowIn = (r: Reduce): MotionProps =>
  r
    ? fade
    : {
        initial: { y: -24, opacity: 0 },
        animate: { y: 0, opacity: 1 },
        transition: { duration: 0.35 },
      };

/** Imperative one-shot shake: attach `controls` to a motion element's `animate`. */
export function useShake() {
  const reduce = useReducedMotion();
  const controls = useAnimationControls();
  const shake = useCallback(() => {
    if (!reduce) controls.start({ x: SHAKE_X, transition: { duration: 0.35 } });
  }, [reduce, controls]);
  return { controls, shake };
}

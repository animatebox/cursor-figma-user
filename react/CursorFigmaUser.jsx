"use client";

/**
 * AnimateBox.dev — Cursor Figma User (React)
 * https://animatebox.dev
 *
 * Spring-smoothed custom cursor with trailing name pill.
 * Client component — mount on a sized host container.
 * © AnimateBox.dev — free / licensed use per product terms.
 */

import { useEffect, useRef } from "react";
import { createCursorFigmaUser } from "./cursor-figma-user.js";
import "./CursorFigmaUser.css";

/**
 * @param {{
 *   children?: import("react").ReactNode,
 *   name?: string,
 *   color?: string,
 *   textColor?: string,
 *   size?: number,
 *   showLabel?: boolean,
 *   labelTiltStrength?: number,
 *   pressScale?: number,
 *   offsetX?: number,
 *   offsetY?: number,
 *   labelOffsetUseDefault?: boolean,
 *   labelOffsetX?: number,
 *   labelOffsetY?: number,
 *   hideNativeCursor?: boolean,
 *   hideOnTouch?: boolean,
 *   arrowStiffness?: number,
 *   arrowDamping?: number,
 *   arrowMass?: number,
 *   labelStiffness?: number,
 *   labelDamping?: number,
 *   labelMass?: number,
 *   pressStiffness?: number,
 *   pressDamping?: number,
 *   pressMass?: number,
 *   tiltStiffness?: number,
 *   tiltDamping?: number,
 *   tiltMass?: number,
 *   className?: string,
 *   style?: import("react").CSSProperties,
 * }} props
 */
export function CursorFigmaUser({
  children,
  name = "Mr.Animate",
  color = "#99C493",
  textColor = "#0b0b0c",
  size = 31,
  showLabel = true,
  labelTiltStrength = 25,
  pressScale = 0.92,
  offsetX = 0,
  offsetY = 0,
  labelOffsetUseDefault = true,
  labelOffsetX = 25,
  labelOffsetY = 12,
  hideNativeCursor = true,
  hideOnTouch = true,
  arrowStiffness = 380,
  arrowDamping = 32,
  arrowMass = 0.6,
  labelStiffness = 220,
  labelDamping = 26,
  labelMass = 0.7,
  pressStiffness = 500,
  pressDamping = 28,
  pressMass = 0.5,
  tiltStiffness = 200,
  tiltDamping = 24,
  tiltMass = 0.6,
  className = "",
  style,
}) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const instance = createCursorFigmaUser(root, {
      name,
      color,
      textColor,
      size,
      showLabel,
      labelTiltStrength,
      pressScale,
      offsetX,
      offsetY,
      labelOffsetUseDefault,
      labelOffsetX,
      labelOffsetY,
      hideNativeCursor,
      hideOnTouch,
      arrowStiffness,
      arrowDamping,
      arrowMass,
      labelStiffness,
      labelDamping,
      labelMass,
      pressStiffness,
      pressDamping,
      pressMass,
      tiltStiffness,
      tiltDamping,
      tiltMass,
    });

    return () => instance.destroy();
  }, [
    name,
    color,
    textColor,
    size,
    showLabel,
    labelTiltStrength,
    pressScale,
    offsetX,
    offsetY,
    labelOffsetUseDefault,
    labelOffsetX,
    labelOffsetY,
    hideNativeCursor,
    hideOnTouch,
    arrowStiffness,
    arrowDamping,
    arrowMass,
    labelStiffness,
    labelDamping,
    labelMass,
    pressStiffness,
    pressDamping,
    pressMass,
    tiltStiffness,
    tiltDamping,
    tiltMass,
  ]);

  return (
    <div
      ref={rootRef}
      className={`ab-cursor-figma-user ${className}`.trim()}
      style={style}
      data-animatebox="cursor-figma-user"
      data-ab-brand="AnimateBox.dev"
    >
      {children}
    </div>
  );
}

export default CursorFigmaUser;

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { BASE_ANIMATION_DURATION_MS, THEME } from '../constants';
import { MosaicCell } from '../types';
import { MosaicStageHandle, MosaicStageProps } from './MosaicStage.types';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function cellDelayForStyle(cell: MosaicCell, style: MosaicStageProps['settings']['animationStyle']): number {
  switch (style) {
    case 'scatter':
      return cell.seedDelay * 0.45;
    case 'vortex': {
      const dx = cell.nx - 0.5;
      const dy = cell.ny - 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy) / 0.72;
      return clamp01(dist * 0.4 + cell.seedDelay * 0.14);
    }
    case 'rain': {
      const colWave = Math.sin(cell.nx * 19.3) * 0.5 + 0.5;
      return clamp01(colWave * 0.28 + (1 - cell.ny) * 0.22 + cell.seedDelay * 0.1);
    }
    case 'wave': {
      const diag = (cell.nx + cell.ny) / 2;
      return clamp01(diag * 0.48 + cell.seedDelay * 0.08);
    }
    case 'burst': {
      const dx = cell.nx - 0.5;
      const dy = cell.ny - 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy) / 0.72;
      return clamp01(dist * 0.44 + cell.seedDelay * 0.1);
    }
    case 'scan': {
      return clamp01(cell.nx * 0.58 + cell.seedDelay * 0.03);
    }
  }
}

export const MosaicStage = forwardRef<MosaicStageHandle, MosaicStageProps>(
  (
    {
      mosaic,
      settings,
      originalUri,
      isPlaying,
      scrubProgress,
      onProgressChange,
      onComplete,
      replayToken,
    },
    ref
  ) => {
    const containerRef = useRef<React.ComponentRef<typeof View>>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [stageSize, setStageSize] = useState({ width: 720, height: 520 });

    // Mutable animation refs so 60fps loop never triggers React re-renders
    const progressRef = useRef(0);
    const lastTimeRef = useRef<number | null>(null);
    const completedRef = useRef(false);
    const pointerRef = useRef({ x: -9999, y: -9999, active: false });
    const origImageRef = useRef<HTMLImageElement | null>(null);
    const reportThrottleRef = useRef(0);

    // Latest props stored in refs for the RAF loop
    const stateRef = useRef({
      mosaic,
      settings,
      isPlaying,
      scrubProgress,
      onProgressChange,
      onComplete,
    });
    stateRef.current = {
      mosaic,
      settings,
      isPlaying,
      scrubProgress,
      onProgressChange,
      onComplete,
    };

    // Load original image for crossfade & export
    useEffect(() => {
      if (!originalUri) {
        origImageRef.current = null;
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        origImageRef.current = img;
      };
      img.src = originalUri;
    }, [originalUri]);

    // Restart animation on replayToken change
    useEffect(() => {
      progressRef.current = 0;
      lastTimeRef.current = null;
      completedRef.current = false;
      onProgressChange?.(0);
    }, [replayToken]);

    // Sync progress when user explicitly scrubs
    useEffect(() => {
      if (scrubProgress !== null) {
        progressRef.current = clamp01(scrubProgress);
        completedRef.current = scrubProgress >= 1;
      }
    }, [scrubProgress]);

    useImperativeHandle(ref, () => ({
      replay: () => {
        progressRef.current = 0;
        lastTimeRef.current = null;
        completedRef.current = false;
        onProgressChange?.(0);
      },
      exportImage: () => {
        const canvas = canvasRef.current;
        if (!canvas) return false;
        try {
          const url = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.download = `chromatext-${Date.now()}.png`;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          return true;
        } catch {
          return false;
        }
      },
    }));

    // Track container dimensions dynamically
    useEffect(() => {
      const node = containerRef.current as unknown as HTMLElement | null;
      if (!node || typeof ResizeObserver === 'undefined') return;

      const updateSize = () => {
        const rect = node.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setStageSize({ width: rect.width, height: rect.height });
        }
      };
      updateSize();

      const observer = new ResizeObserver(updateSize);
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    // Compute fitted image rectangle inside container
    const pad = 20;
    const availW = Math.max(120, stageSize.width - pad * 2);
    const availH = Math.max(120, stageSize.height - pad * 2);
    const aspect = mosaic.aspectRatio || 1.33;
    let drawW = availW;
    let drawH = drawW / aspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * aspect;
    }

    // Main 60fps Canvas render loop
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let rafId = 0;

      const render = (now: number) => {
        const {
          mosaic: curMosaic,
          settings: curSettings,
          isPlaying: playing,
          scrubProgress: scrub,
          onProgressChange: notifyProgress,
          onComplete: notifyComplete,
        } = stateRef.current;

        if (lastTimeRef.current === null) {
          lastTimeRef.current = now;
        }
        const dt = Math.min(64, now - lastTimeRef.current);
        lastTimeRef.current = now;

        const duration = BASE_ANIMATION_DURATION_MS / Math.max(0.3, curSettings.speed);

        if (scrub !== null) {
          progressRef.current = clamp01(scrub);
        } else if (playing && progressRef.current < 1) {
          progressRef.current = Math.min(1, progressRef.current + dt / duration);
          if (now - reportThrottleRef.current > 45 || progressRef.current >= 1) {
            reportThrottleRef.current = now;
            notifyProgress?.(progressRef.current);
          }
          if (progressRef.current >= 1 && !completedRef.current) {
            completedRef.current = true;
            notifyComplete?.();
          }
        }

        const pGlobal = progressRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(1, Math.round(stageSize.width));
        const cssH = Math.max(1, Math.round(stageSize.height));

        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Background canvas fill with subtle radial studio vignette
        ctx.fillStyle = THEME.bg;
        ctx.fillRect(0, 0, cssW, cssH);

        const bgGlow = ctx.createRadialGradient(
          cssW * 0.5,
          cssH * 0.5,
          Math.min(cssW, cssH) * 0.08,
          cssW * 0.5,
          cssH * 0.5,
          Math.max(cssW, cssH) * 0.65
        );
        bgGlow.addColorStop(0, 'rgba(124, 92, 252, 0.08)');
        bgGlow.addColorStop(1, 'rgba(8, 8, 12, 0)');
        ctx.fillStyle = bgGlow;
        ctx.fillRect(0, 0, cssW, cssH);

        const innerPad = 18;
        const aW = Math.max(100, cssW - innerPad * 2);
        const aH = Math.max(100, cssH - innerPad * 2);
        const ar = curMosaic.aspectRatio || 1.33;
        let imgW = aW;
        let imgH = imgW / ar;
        if (imgH > aH) {
          imgH = aH;
          imgW = imgH * ar;
        }
        const offsetX = (cssW - imgW) / 2;
        const offsetY = (cssH - imgH) / 2;

        // Soft framed artboard backdrop
        ctx.save();
        ctx.fillStyle = '#060609';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        const radius = 14;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(offsetX - 8, offsetY - 8, imgW + 16, imgH + 16, radius);
        } else {
          ctx.rect(offsetX - 8, offsetY - 8, imgW + 16, imgH + 16);
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const cellW = imgW / Math.max(1, curMosaic.cols);
        const cellH = imgH / Math.max(1, curMosaic.rows);
        const baseFontSize = Math.max(5.5, Math.min(cellW * 1.18, cellH * 1.16));

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${baseFontSize.toFixed(1)}px "JetBrains Mono", "SF Mono", "Menlo", monospace`;

        const style = curSettings.animationStyle;
        const visualStyle = curSettings.visualStyle;
        const pointer = pointerRef.current;
        const interactiveOn = curSettings.interactive && pointer.active;
        const reveal = curSettings.revealOriginal;
        const timeSec = now * 0.001;
        const span = 0.44;
        const cx = cssW * 0.5;
        const cy = cssH * 0.5;
        const maxRad = Math.sqrt(imgW * imgW + imgH * imgH) * 0.62;

        // Optional subtle under-layer of original image when reveal slider > 0
        if (reveal > 0.01 && origImageRef.current) {
          ctx.save();
          ctx.globalAlpha = reveal * 0.92;
          ctx.drawImage(origImageRef.current, offsetX, offsetY, imgW, imgH);
          ctx.restore();
        }

        const textAlphaMaster = Math.max(0.08, 1 - reveal * 0.88);
        const showTrail = curSettings.showColorTrail;

        // Render each colored character cell
        const cells = curMosaic.cells;
        for (let i = 0; i < cells.length; i++) {
          const cell = cells[i];
          const delay = cellDelayForStyle(cell, style);
          const local = clamp01((pGlobal - delay) / span);

          if (local <= 0.002 && style !== 'rain') continue;

          const tx = offsetX + (cell.col + 0.5) * cellW;
          const ty = offsetY + (cell.row + 0.5) * cellH;

          let x = tx;
          let y = ty;
          let rot = 0;
          let scale = 1;
          let alpha = 1;
          let trailX = tx;
          let trailY = ty;
          let showDotTrail = false;

          if (local < 1) {
            const e = style === 'wave' || style === 'burst'
              ? easeOutBack(local)
              : easeOutExpo(local);
            const inv = 1 - e;

            if (style === 'scatter') {
              const sx = (cell.seedX - 0.5) * cssW * 1.45 + cx;
              const sy = (cell.seedY - 0.5) * cssH * 1.45 + cy;
              x = tx + (sx - tx) * inv;
              y = ty + (sy - ty) * inv;
              rot = (cell.seedRot - 0.5) * Math.PI * 3.5 * inv;
              scale = 0.35 + e * 0.65 + inv * (cell.seedScale * 0.9);
              alpha = easeOutCubic(Math.min(1, local * 2.2));
              if (showTrail && local > 0.08 && local < 0.86) {
                const prevInv = 1 - easeOutExpo(Math.max(0, local - 0.08));
                trailX = tx + (sx - tx) * prevInv;
                trailY = ty + (sy - ty) * prevInv;
                showDotTrail = true;
              }
            } else if (style === 'vortex') {
              const dx = tx - cx;
              const dy = ty - cy;
              const targetAngle = Math.atan2(dy, dx);
              const targetDist = Math.sqrt(dx * dx + dy * dy);
              const spin = (1 - e) * (3.8 + cell.seedRot * 1.8);
              const curAngle = targetAngle + spin;
              const curDist = targetDist + inv * (maxRad * (0.55 + cell.seedScale * 0.65));
              x = cx + Math.cos(curAngle) * curDist;
              y = cy + Math.sin(curAngle) * curDist;
              rot = spin * 0.6;
              scale = 0.4 + e * 0.6 + inv * 0.65;
              alpha = easeOutCubic(Math.min(1, local * 2.4));
              if (showTrail && local > 0.06 && local < 0.88) {
                const pInv = 1 - easeOutExpo(Math.max(0, local - 0.07));
                const pSpin = pInv * (3.8 + cell.seedRot * 1.8);
                const pDist = targetDist + pInv * (maxRad * (0.55 + cell.seedScale * 0.65));
                trailX = cx + Math.cos(targetAngle + pSpin) * pDist;
                trailY = cy + Math.sin(targetAngle + pSpin) * pDist;
                showDotTrail = true;
              }
            } else if (style === 'rain') {
              const fallDist = (imgH * 0.8 + cell.seedY * imgH * 0.55);
              y = ty - fallDist * inv;
              x = tx;
              scale = 0.85 + Math.sin(local * Math.PI) * 0.35;
              alpha = local <= 0.002 ? 0 : Math.min(1, local * 2.5);
              if (showTrail && local > 0.05 && local < 0.92) {
                trailX = x;
                trailY = y - 16 * inv - 5;
                showDotTrail = true;
              }
            } else if (style === 'wave') {
              const lift = Math.sin(inv * Math.PI) * (42 + cell.seedY * 26);
              y = ty - lift - inv * 34;
              x = tx + Math.sin(inv * Math.PI * 2 + cell.ny * 4) * 18 * inv;
              rot = inv * 0.8 * (cell.seedRot > 0.5 ? 1 : -1);
              scale = Math.max(0.15, e);
              alpha = easeOutCubic(Math.min(1, local * 2.1));
            } else if (style === 'burst') {
              x = cx + (tx - cx) * e;
              y = cy + (ty - cy) * e;
              rot = (cell.seedRot - 0.5) * 1.8 * inv;
              scale = Math.max(0.12, 0.25 + e * 0.75);
              alpha = easeOutCubic(Math.min(1, local * 2.3));
              if (showTrail && local > 0.08 && local < 0.88) {
                const pe = easeOutBack(Math.max(0, local - 0.07));
                trailX = cx + (tx - cx) * pe;
                trailY = cy + (ty - cy) * pe;
                showDotTrail = true;
              }
            } else {
              // scan
              x = tx + inv * 26;
              y = ty;
              scale = 0.55 + e * 0.45;
              alpha = easeOutCubic(Math.min(1, local * 2.8));
            }
          }

          // Subtle ambient shimmer once settled so image feels alive
          if (pGlobal > 0.96 && cell.lum > 0.65) {
            const pulse = Math.sin(timeSec * 2.2 + cell.seedX * 14 + cell.ny * 6) * 0.5 + 0.5;
            scale *= 0.97 + pulse * 0.08;
          }

          // Interactive magnetic cursor hover scatter
          if (interactiveOn && local > 0.75) {
            const mx = x - pointer.x;
            const my = y - pointer.y;
            const distSq = mx * mx + my * my;
            const radiusR = 92;
            if (distSq < radiusR * radiusR && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = Math.pow(1 - dist / radiusR, 2);
              x += (mx / dist) * force * 34;
              y += (my / dist) * force * 34;
              scale *= 1 + force * 0.55;
              rot += force * 0.9 * (cell.seedRot > 0.5 ? 1 : -1);
            }
          }

          const finalAlpha = alpha * textAlphaMaster;
          if (finalAlpha < 0.015) continue;

          // Luminous motion trail while flying in
          if (showDotTrail) {
            ctx.globalAlpha = finalAlpha * 0.34;
            ctx.fillStyle = cell.color;
            ctx.beginPath();
            ctx.arc(trailX, trailY, Math.max(1.2, cellW * 0.22), 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalAlpha = finalAlpha;

          if (visualStyle === 'tile') {
            const tw = cellW * 0.94 * scale;
            const th = cellH * 0.94 * scale;
            ctx.save();
            ctx.translate(x, y);
            if (rot !== 0) ctx.rotate(rot);
            ctx.fillStyle = cell.color;
            ctx.globalAlpha = finalAlpha * (0.62 + cell.lum * 0.28);
            ctx.fillRect(-tw / 2, -th / 2, tw, th);
            ctx.globalAlpha = finalAlpha * 0.95;
            ctx.fillStyle = cell.lum > 0.62 ? 'rgba(8,8,12,0.86)' : 'rgba(255,255,255,0.92)';
            ctx.fillText(cell.char, 0, 0.5);
            ctx.restore();
          } else if (visualStyle === 'glow') {
            const dotR = Math.max(1.4, Math.min(cellW, cellH) * (0.28 + cell.lum * 0.26) * scale);
            ctx.save();
            ctx.translate(x, y);
            if (rot !== 0) ctx.rotate(rot);
            ctx.fillStyle = cell.color;
            ctx.globalAlpha = finalAlpha * 0.32;
            ctx.beginPath();
            ctx.arc(0, 0, dotR * 1.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = finalAlpha * 0.96;
            ctx.beginPath();
            ctx.arc(0, 0, dotR * 0.88, 0, Math.PI * 2);
            ctx.fill();
            if (cell.char !== ' ' && cell.char !== '·' && cellW > 8) {
              ctx.fillStyle = '#08080C';
              ctx.globalAlpha = finalAlpha * 0.72;
              ctx.fillText(cell.char, 0, 0.5);
            }
            ctx.restore();
          } else {
            // Pure colored typography — brightest & crispest look!
            ctx.save();
            ctx.translate(x, y);
            if (rot !== 0) ctx.rotate(rot);
            if (Math.abs(scale - 1) > 0.02) ctx.scale(scale, scale);
            ctx.fillStyle = cell.color;
            ctx.fillText(cell.char, 0, 0);
            ctx.restore();
          }
        }

        // Crisp glowing scanner laser line for Scan mode
        if (style === 'scan' && pGlobal > 0.01 && pGlobal < 0.98) {
          const scanX = offsetX + Math.min(1, pGlobal * 1.08) * imgW;
          const grad = ctx.createLinearGradient(scanX - 36, 0, scanX + 10, 0);
          grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
          grad.addColorStop(0.82, 'rgba(34, 211, 238, 0.55)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = grad;
          ctx.fillRect(scanX - 36, offsetY, 46, imgH);
        }

        ctx.globalAlpha = 1;
        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);
      return () => cancelAnimationFrame(rafId);
    }, [stageSize]);

    const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    const handleCanvasClick = () => {
      // Gentle burst ripple feel: replay if animation already finished? No, only explicit button replays.
    };

    const handleLayout = (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      if (width > 0 && height > 0) {
        setStageSize((prev) =>
          Math.abs(prev.width - width) > 1 || Math.abs(prev.height - height) > 1
            ? { width, height }
            : prev
        );
      }
    };

    return (
      <View ref={containerRef} style={styles.container} onLayout={handleLayout}>
        <canvas
          ref={canvasRef}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          onClick={handleCanvasClick}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            cursor: settings.interactive ? 'crosshair' : 'default',
          }}
        />
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: THEME.bg,
    borderRadius: 16,
    overflow: 'hidden',
  },
});

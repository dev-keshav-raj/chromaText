import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { BASE_ANIMATION_DURATION_MS, THEME } from '../constants';
import { MosaicCell } from '../types';
import { MosaicStageHandle, MosaicStageProps } from './MosaicStage.types';

const BUCKETS = 18;

function getBucket(cell: MosaicCell, style: MosaicStageProps['settings']['animationStyle']): number {
  let v = cell.seedDelay;
  if (style === 'wave') v = (cell.nx + cell.ny) * 0.5;
  else if (style === 'scan') v = cell.nx;
  else if (style === 'rain') v = 1 - cell.ny;
  else if (style === 'vortex' || style === 'burst') {
    const dx = cell.nx - 0.5;
    const dy = cell.ny - 0.5;
    v = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 0.72);
  }
  return Math.max(0, Math.min(BUCKETS - 1, Math.floor(v * BUCKETS)));
}

/**
 * Native (iOS / Android) MosaicStage.
 * Animates a responsive grid of colored text cells using a single driver Animated.Value
 * interpolated into smooth staggered wave buckets for great 60fps performance on mobile.
 */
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
    const [layout, setLayout] = useState({ width: 340, height: 300 });
    const progress = useRef(new Animated.Value(0)).current;
    const animRef = useRef<Animated.CompositeAnimation | null>(null);
    const currentValueRef = useRef(0);

    // Cap rendered cells on mobile RN View tree to keep frame rate silky smooth
    const renderMosaic = useMemo(() => {
      const maxCols = 32;
      if (mosaic.cols <= maxCols) return mosaic;
      const stride = mosaic.cols / maxCols;
      const newCols = maxCols;
      const newRows = Math.max(10, Math.round(mosaic.rows / stride));
      const cells: MosaicCell[] = [];
      for (let r = 0; r < newRows; r++) {
        for (let c = 0; c < newCols; c++) {
          const sr = Math.min(mosaic.rows - 1, Math.floor(r * stride));
          const sc = Math.min(mosaic.cols - 1, Math.floor(c * stride));
          cells.push(mosaic.cells[sr * mosaic.cols + sc]);
        }
      }
      return { ...mosaic, cols: newCols, rows: newRows, cells };
    }, [mosaic]);

    // Precompute interpolations for each wave bucket
    const bucketStyles = useMemo(() => {
      return Array.from({ length: BUCKETS }, (_, b) => {
        const start = (b / BUCKETS) * 0.55;
        const end = Math.min(1, start + 0.45);
        return {
          opacity: progress.interpolate({
            inputRange: [0, start, Math.min(1, start + 0.12), end, 1],
            outputRange: [0, 0, 0.85, 1, 1],
            extrapolate: 'clamp',
          }),
          scale: progress.interpolate({
            inputRange: [0, start, end, 1],
            outputRange: [0.25, 0.25, 1, 1],
            extrapolate: 'clamp',
          }),
          translateY: progress.interpolate({
            inputRange: [0, start, end, 1],
            outputRange: [
              settings.animationStyle === 'rain' ? -72 : 34,
              settings.animationStyle === 'rain' ? -72 : 34,
              0,
              0,
            ],
            extrapolate: 'clamp',
          }),
        };
      });
    }, [progress, settings.animationStyle]);

    const startAnimation = (fromValue = 0) => {
      animRef.current?.stop();
      progress.setValue(fromValue);
      const duration = Math.max(
        400,
        (BASE_ANIMATION_DURATION_MS / Math.max(0.3, settings.speed)) * (1 - fromValue)
      );
      const anim = Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      animRef.current = anim;
      anim.start(({ finished }) => {
        if (finished) {
          onProgressChange?.(1);
          onComplete?.();
        }
      });
    };

    useEffect(() => {
      const subId = progress.addListener(({ value }) => {
        currentValueRef.current = value;
      });
      return () => progress.removeListener(subId);
    }, [progress]);

    useEffect(() => {
      if (isPlaying && scrubProgress === null) {
        startAnimation(0);
      }
      return () => animRef.current?.stop();
    }, [replayToken]);

    useEffect(() => {
      if (scrubProgress !== null) {
        animRef.current?.stop();
        progress.setValue(scrubProgress);
      } else if (isPlaying && currentValueRef.current < 0.99) {
        startAnimation(currentValueRef.current);
      } else if (!isPlaying) {
        animRef.current?.stop();
      }
    }, [isPlaying, scrubProgress]);

    useImperativeHandle(ref, () => ({
      replay: () => startAnimation(0),
      exportImage: () => false,
    }));

    const handleLayout = (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      if (width > 0 && height > 0) setLayout({ width, height });
    };

    const pad = 12;
    const availW = Math.max(120, layout.width - pad * 2);
    const availH = Math.max(120, layout.height - pad * 2);
    let drawW = availW;
    let drawH = drawW / (renderMosaic.aspectRatio || 1.33);
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * (renderMosaic.aspectRatio || 1.33);
    }

    const cellW = drawW / Math.max(1, renderMosaic.cols);
    const cellH = drawH / Math.max(1, renderMosaic.rows);
    const fontSize = Math.max(6, Math.min(cellW * 1.1, cellH * 1.05));

    const groupedRows = useMemo(() => {
      const rows: MosaicCell[][] = [];
      for (let r = 0; r < renderMosaic.rows; r++) {
        rows.push(renderMosaic.cells.slice(r * renderMosaic.cols, (r + 1) * renderMosaic.cols));
      }
      return rows;
    }, [renderMosaic]);

    return (
      <View style={styles.container} onLayout={handleLayout}>
        <View style={[styles.frame, { width: drawW, height: drawH }]}>
          {settings.revealOriginal > 0.01 && originalUri && (
            <Image
              source={{ uri: originalUri }}
              style={[StyleSheet.absoluteFill, { opacity: settings.revealOriginal }]}
              resizeMode="cover"
            />
          )}
          <View
            style={[
              styles.grid,
              { opacity: Math.max(0.1, 1 - settings.revealOriginal * 0.85) },
            ]}
          >
            {groupedRows.map((rowCells, rIdx) => (
              <View key={rIdx} style={[styles.row, { height: cellH }]}>
                {rowCells.map((cell, cIdx) => {
                  const b = bucketStyles[getBucket(cell, settings.animationStyle)];
                  return (
                    <Animated.View
                      key={cIdx}
                      style={[
                        styles.cell,
                        {
                          width: cellW,
                          height: cellH,
                          opacity: b.opacity,
                          transform: [{ translateY: b.translateY }, { scale: b.scale }],
                          backgroundColor:
                            settings.visualStyle === 'tile' ? cell.color : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize,
                          lineHeight: fontSize * 1.1,
                          fontWeight: '700',
                          color:
                            settings.visualStyle === 'tile'
                              ? cell.lum > 0.6
                                ? '#08080C'
                                : '#FFFFFF'
                              : cell.color,
                        }}
                      >
                        {cell.char}
                      </Text>
                    </Animated.View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.bg,
    borderRadius: 16,
    overflow: 'hidden',
  },
  frame: {
    backgroundColor: '#060609',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  grid: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

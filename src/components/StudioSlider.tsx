import React, { useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import { THEME } from '../constants';

interface StudioSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  accentColor?: string;
  onChange: (value: number) => void;
  onComplete?: (value: number) => void;
}

/**
 * Lightweight cross-platform slider built with PanResponder.
 * Works identically on Web, iOS, and Android with zero native deps.
 */
export const StudioSlider: React.FC<StudioSliderProps> = ({
  value,
  min,
  max,
  step,
  accentColor = THEME.accent,
  onChange,
  onComplete,
}) => {
  const [trackWidth, setTrackWidth] = useState(200);
  const trackXRef = useRef(0);
  const trackRef = useRef<React.ComponentRef<typeof View>>(null);
  const latestRef = useRef({ min, max, step, trackWidth, onChange, onComplete });
  latestRef.current = { min, max, step, trackWidth, onChange, onComplete };

  const computeVal = (pageX: number): number => {
    const { min: lo, max: hi, step: st, trackWidth: tw } = latestRef.current;
    const ratio = Math.max(0, Math.min(1, (pageX - trackXRef.current) / Math.max(1, tw)));
    let raw = lo + ratio * (hi - lo);
    if (st && st > 0) {
      raw = Math.round(raw / st) * st;
    }
    return Math.max(lo, Math.min(hi, raw));
  };

  const measureAndSet = (evt: GestureResponderEvent, done: boolean) => {
    const pageX = evt.nativeEvent.pageX;
    const node = trackRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x: number) => {
        trackXRef.current = x;
        const v = computeVal(pageX);
        latestRef.current.onChange(v);
        if (done) latestRef.current.onComplete?.(v);
      });
    } else {
      const v = computeVal(evt.nativeEvent.locationX + trackXRef.current);
      latestRef.current.onChange(v);
      if (done) latestRef.current.onComplete?.(v);
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          measureAndSet(evt, false);
        },
        onPanResponderMove: (evt) => {
          const v = computeVal(evt.nativeEvent.pageX);
          latestRef.current.onChange(v);
        },
        onPanResponderRelease: (evt) => {
          const v = computeVal(evt.nativeEvent.pageX);
          latestRef.current.onChange(v);
          latestRef.current.onComplete?.(v);
        },
      }),
    []
  );

  const ratio = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;

  const handleLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      ref={trackRef}
      style={styles.hitArea}
      onLayout={handleLayout}
      {...panResponder.panHandlers}
    >
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${ratio * 100}%`,
              backgroundColor: accentColor,
            },
          ]}
        />
      </View>
      <View
        style={[
          styles.thumb,
          {
            left: `${ratio * 100}%`,
            borderColor: accentColor,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hitArea: {
    height: 26,
    justifyContent: 'center',
    position: 'relative',
    width: '100%',
    // @ts-ignore web cursor
    cursor: 'pointer',
  },
  track: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    width: 15,
    height: 15,
    borderRadius: 8,
    marginLeft: -7.5,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
});

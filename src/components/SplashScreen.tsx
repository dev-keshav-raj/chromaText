import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { THEME } from '../constants';

interface SplashScreenProps {
  onFinish: () => void;
  durationMs?: number;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const FLOATING_GLYPHS = [
  { char: '@', x: -125, y: -155, color: '#22D3EE', size: 18, delay: 0 },
  { char: 'A', x: 118, y: -135, color: '#9E85FF', size: 22, delay: 90 },
  { char: '#', x: -145, y: -35, color: '#F472B6', size: 16, delay: 160 },
  { char: '◆', x: 148, y: -25, color: '#FBBF24', size: 17, delay: 120 },
  { char: '0', x: -110, y: 95, color: '#34D399', size: 15, delay: 200 },
  { char: '1', x: 128, y: 105, color: '#38BDF8', size: 16, delay: 240 },
  { char: '░', x: -65, y: -195, color: '#7C5CFC', size: 15, delay: 60 },
  { char: '✦', x: 75, y: -185, color: '#22D3EE', size: 14, delay: 180 },
  { char: '%', x: -155, y: 40, color: '#FF7B54', size: 14, delay: 140 },
  { char: '●', x: 105, y: 155, color: '#F472B6', size: 11, delay: 220 },
  { char: 'K', x: -85, y: 165, color: '#9E85FF', size: 16, delay: 260 },
  { char: 'R', x: 160, y: 48, color: '#34D399', size: 15, delay: 150 },
];

const LOADING_STEPS = [
  'Initializing canvas engine...',
  'Calibrating color palettes...',
  'Preparing text mosaic renderer...',
  'All for YEOBO................',
  'Ready',
];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onFinish,
  durationMs = 2600,
}) => {
  const [percent, setPercent] = useState(0);
  const [statusIdx, setStatusIdx] = useState(0);

  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(16)).current;
  const creditOpacity = useRef(new Animated.Value(0)).current;
  const creditTranslateY = useRef(new Animated.Value(14)).current;
  const ringScale = useRef(new Animated.Value(0.8)).current;
  const ringOpacity = useRef(new Animated.Value(0.6)).current;
  const glyphProgress = useRef(new Animated.Value(0)).current;
  const progressValue = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;
  const exitScale = useRef(new Animated.Value(1)).current;
  const finishedRef = useRef(false);

  const runExit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    Animated.parallel([
      Animated.timing(exitOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(exitScale, {
        toValue: 1.045,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      onFinish();
    });
  };

  useEffect(() => {
    const subId = progressValue.addListener(({ value }) => {
      const pct = Math.min(100, Math.round(value * 100));
      setPercent(pct);
      if (pct >= 98) setStatusIdx(3);
      else if (pct >= 62) setStatusIdx(2);
      else if (pct >= 28) setStatusIdx(1);
      else setStatusIdx(0);
    });

    // Breathing pulse ring loop
    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(ringScale, {
            toValue: 1.48,
            duration: 1400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(ringScale, {
            toValue: 0.85,
            duration: 0,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.sequence([
          Animated.timing(ringOpacity, {
            toValue: 0,
            duration: 1400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(ringOpacity, {
            toValue: 0.55,
            duration: 0,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ])
    );
    pulseLoop.start();

    // Main staggered entrance sequence
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 65,
        friction: 7,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(glyphProgress, {
        toValue: 1,
        duration: Math.round(durationMs * 0.72),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(380),
        Animated.parallel([
          Animated.timing(creditOpacity, {
            toValue: 1,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(creditTranslateY, {
            toValue: 0,
            duration: 550,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.timing(progressValue, {
        toValue: 1,
        duration: durationMs - 260,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setTimeout(() => runExit(), 220);
      }
    });

    return () => {
      progressValue.removeListener(subId);
      pulseLoop.stop();
    };
  }, []);

  const barWidth = progressValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: exitOpacity,
          transform: [{ scale: exitScale }],
        },
      ]}
    >
      <Pressable style={styles.pressLayer} onPress={runExit}>
        {/* Ambient Studio Glows */}
        <View style={styles.glowViolet} pointerEvents="none" />
        <View style={styles.glowCyan} pointerEvents="none" />

        {/* Center Brand & Floating Glyphs */}
        <View style={styles.centerBlock}>
          <View style={styles.emblemWrap}>
            {FLOATING_GLYPHS.map((g, idx) => {
              const translateX = glyphProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [g.x * 1.45, g.x * 0.72],
              });
              const translateY = glyphProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [g.y * 1.45, g.y * 0.72],
              });
              const opacity = glyphProgress.interpolate({
                inputRange: [0, 0.25, 0.85, 1],
                outputRange: [0, 0.85, 0.55, 0.35],
              });
              const rotate = glyphProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [idx % 2 === 0 ? '-45deg' : '45deg', '0deg'],
              });
              return (
                <Animated.Text
                  key={idx}
                  style={[
                    styles.floatingGlyph,
                    {
                      color: g.color,
                      fontSize: g.size,
                      opacity,
                      transform: [{ translateX }, { translateY }, { rotate }],
                    },
                  ]}
                >
                  {g.char}
                </Animated.Text>
              );
            })}

            <Animated.View
              style={[
                styles.pulseRing,
                {
                  opacity: ringOpacity,
                  transform: [{ scale: ringScale }],
                },
              ]}
            />

            <Animated.View
              style={[
                styles.logoBox,
                {
                  opacity: logoOpacity,
                  transform: [{ scale: logoScale }],
                },
              ]}
            >
              <Text style={styles.logoGlyph}>A</Text>
              <View style={styles.logoDot} />
            </Animated.View>
          </View>

          <Animated.View
            style={[
              styles.titleBlock,
              {
                opacity: textOpacity,
                transform: [{ translateY: textTranslateY }],
              },
            ]}
          >
            <Text style={styles.brandTitle}>
              Chroma<Text style={styles.brandTitleAccent}>Text</Text>
            </Text>
            <Text style={styles.tagline}>
              Animated Text & Color Image Builder
            </Text>
          </Animated.View>

          {/* Progress Bar */}
          <Animated.View style={[styles.loaderBlock, { opacity: textOpacity }]}>
            <View style={styles.track}>
              <Animated.View style={[styles.fill, { width: barWidth }]} />
            </View>
            <View style={styles.loaderMeta}>
              <Text style={styles.statusLabel}>{LOADING_STEPS[statusIdx]}</Text>
              <Text style={styles.percentLabel}>{percent}%</Text>
            </View>
          </Animated.View>
        </View>

        {/* Designer & Developer Credit */}
        <Animated.View
          style={[
            styles.creditWrap,
            {
              opacity: creditOpacity,
              transform: [{ translateY: creditTranslateY }],
            },
          ]}
        >
          <View style={styles.creditLine} />
          <Text style={styles.creditLabel}>DESIGNED &amp; DEVELOPED BY</Text>
          <Text style={styles.creditName}>Keshav Raj</Text>
          <Text style={styles.skipHint}>Tap anywhere to skip</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: THEME.bg,
    zIndex: 1000,
    elevation: 20,
  },
  pressLayer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 56,
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  glowViolet: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: 'rgba(124, 92, 252, 0.16)',
    top: '20%',
    left: '50%',
    marginLeft: -240,
  },
  glowCyan: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    top: '34%',
    left: '50%',
    marginLeft: -40,
  },
  centerBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
    width: '100%',
    maxWidth: 340,
  },
  emblemWrap: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floatingGlyph: {
    position: 'absolute',
    fontWeight: '800',
    fontFamily: Platform.select({
      web: '"JetBrains Mono", "SF Mono", monospace',
      ios: 'Menlo',
      android: 'monospace',
    }),
  },
  pulseRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: THEME.accentCyan,
  },
  logoBox: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: THEME.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.24)',
    shadowColor: THEME.accent,
    shadowOpacity: 0.55,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  logoGlyph: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  logoDot: {
    position: 'absolute',
    right: 11,
    bottom: 11,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: THEME.accentCyan,
    borderWidth: 2,
    borderColor: THEME.accent,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    color: THEME.text,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  brandTitleAccent: {
    color: THEME.accentCyan,
  },
  tagline: {
    color: THEME.textSecondary,
    fontSize: 13.5,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  loaderBlock: {
    width: '100%',
    maxWidth: 260,
    gap: 9,
    marginTop: 4,
  },
  track: {
    height: 5,
    width: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: THEME.accentCyan,
  },
  loaderMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    color: THEME.textMuted,
    fontSize: 11.5,
    fontWeight: '500',
  },
  percentLabel: {
    color: THEME.accentBright,
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  creditWrap: {
    alignItems: 'center',
    gap: 6,
  },
  creditLine: {
    width: 48,
    height: 2,
    borderRadius: 2,
    backgroundColor: THEME.accent,
    marginBottom: 4,
    opacity: 0.85,
  },
  creditLabel: {
    color: THEME.textMuted,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 2.2,
  },
  creditName: {
    color: THEME.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  skipHint: {
    color: 'rgba(162, 163, 184, 0.48)',
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 6,
  },
});

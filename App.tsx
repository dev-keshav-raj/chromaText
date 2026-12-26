import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DEFAULT_SETTINGS, THEME } from './src/constants';
import { ImageSource, PixelBuffer, SampleId, StudioSettings } from './src/types';
import { buildMosaicFromPixels } from './src/utils/mosaicBuilder';
import { sampleImagePixels } from './src/utils/pixelSampler';
import { generateSamplePixels, pixelBufferToDataUrlWeb } from './src/utils/sampleImages';
import { MosaicStage } from './src/components/MosaicStage';
import { MosaicStageHandle } from './src/components/MosaicStage.types';
import { ControlPanel } from './src/components/ControlPanel';
import { StudioSlider } from './src/components/StudioSlider';
import { DropZone } from './src/components/DropZone';
import { SplashScreen } from './src/components/SplashScreen';

function StudioApp() {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;

  const stageRef = useRef<MosaicStageHandle>(null);

  const [settings, setSettings] = useState<StudioSettings>(() => ({
    ...DEFAULT_SETTINGS,
    density: Platform.OS === 'web' ? 58 : 30,
  }));

  // Initial built-in sample loads instantaneously with zero network delay
  const initialPixels = useMemo(() => generateSamplePixels('sunset', 160, 120), []);
  const initialSampleUrl = useMemo(
    () => (Platform.OS === 'web' ? pixelBufferToDataUrlWeb(initialPixels) : null),
    [initialPixels]
  );

  const [source, setSource] = useState<ImageSource>({
    id: 'sample-sunset',
    label: 'Sunset Peaks',
    isSample: true,
    sampleId: 'sunset',
  });
  const [pixels, setPixels] = useState<PixelBuffer>(initialPixels);
  const [originalUri, setOriginalUri] = useState<string | null>(initialSampleUrl);

  const [showSplash, setShowSplash] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrubProgress, setScrubProgress] = useState<number | null>(null);
  const [replayToken, setReplayToken] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Rebuild mosaic grid whenever pixels or visual settings change
  const mosaic = useMemo(
    () =>
      buildMosaicFromPixels(
        pixels,
        {
          density: settings.density,
          colorMode: settings.colorMode,
          charPreset: settings.charPreset,
          customText: settings.customText,
        },
        // Web monospace glyphs are nearly square inside our centered canvas cells
        1.0
      ),
    [pixels, settings.density, settings.colorMode, settings.charPreset, settings.customText]
  );

  const triggerReplay = useCallback(() => {
    setScrubProgress(null);
    setProgress(0);
    setIsPlaying(true);
    setReplayToken((t) => t + 1);
  }, []);

  const handleLoadImageUri = useCallback(
    async (uri: string, label: string) => {
      setIsUploading(true);
      try {
        const sampled = await sampleImagePixels(uri, Platform.OS === 'web' ? 220 : 160);
        setPixels(sampled);
        setOriginalUri(uri);
        setSource({
          id: `upload-${Date.now()}`,
          label: label || 'Uploaded Photo',
          uri,
          isSample: false,
        });
        setScrubProgress(null);
        setProgress(0);
        setIsPlaying(true);
        setReplayToken((t) => t + 1);
        showToast(`Building "${label || 'your photo'}" with text & color`);
      } catch (err) {
        showToast(
          err instanceof Error ? `Could not load image: ${err.message}` : 'Image load failed'
        );
      } finally {
        setIsUploading(false);
      }
    },
    [showToast]
  );

  const handleUploadPress = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      const name = asset.fileName
        ? asset.fileName.replace(/\.[^/.]+$/, '')
        : 'Your Photo';
      await handleLoadImageUri(asset.uri, name);
    } catch {
      showToast('Permission needed to pick a photo');
    }
  }, [handleLoadImageUri, showToast]);

  const handleSelectSample = useCallback(
    (id: SampleId) => {
      const sampleMap: Record<SampleId, string> = {
        sunset: 'Sunset Peaks',
        neon: 'Cyber City',
        prism: 'Cosmic Orb',
        portrait: 'Golden Iris',
      };
      const newPixels = generateSamplePixels(id, 160, 120);
      setPixels(newPixels);
      setOriginalUri(Platform.OS === 'web' ? pixelBufferToDataUrlWeb(newPixels) : null);
      setSource({
        id: `sample-${id}`,
        label: sampleMap[id],
        isSample: true,
        sampleId: id,
      });
      triggerReplay();
    },
    [triggerReplay]
  );

  const handleChangeSettings = useCallback(
    (patch: Partial<StudioSettings>, shouldReplay = false) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      if (shouldReplay) {
        triggerReplay();
      }
    },
    [triggerReplay]
  );

  const handleTogglePlay = useCallback(() => {
    if (progress >= 0.99 && !isPlaying) {
      triggerReplay();
      return;
    }
    setScrubProgress(null);
    setIsPlaying((p) => !p);
  }, [progress, isPlaying, triggerReplay]);

  const handleComplete = useCallback(() => {
    setProgress(1);
    setIsPlaying(false);
  }, []);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
    setScrubProgress(null);
    setProgress(0);
    setIsPlaying(true);
    setReplayToken((t) => t + 1);
  }, []);

  const handleExport = useCallback(() => {
    const ok = stageRef.current?.exportImage();
    if (ok) showToast('Saved high-res PNG artwork!');
    else showToast('Export is available on Web canvas');
  }, [showToast]);

  return (
    <View style={styles.root}>
      <DropZone onFileDropped={handleLoadImageUri}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="light" />

          {/* Top Studio Bar */}
          <View style={styles.header}>
            <View style={styles.brand}>
              <View style={styles.logoMark}>
                <Text style={styles.logoGlyph}>A</Text>
                <View style={styles.logoDot} />
              </View>
              <View>
                <Text style={styles.brandTitle}>ChromaText</Text>
                <Text style={styles.brandSub}>Animated Text & Image For your loved once..</Text>
                <Text style={styles.brandSub}>Forever my Yeobo</Text>

              </View>
            </View>

            <View style={styles.headerRight}>
              <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText} numberOfLines={1}>
                  {source.label}
                </Text>
              </View>

              <Pressable
                style={({ pressed }) => [styles.topUploadBtn, pressed && { opacity: 0.85 }]}
                onPress={handleUploadPress}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text style={styles.topUploadText}>Upload</Text>
              </Pressable>
            </View>
          </View>

          {/* Main Workspace */}
          <View style={[styles.workspace, !isWide && styles.workspaceStacked]}>
            {/* Canvas & Playback Column */}
            <View style={[styles.stageCol, !isWide && styles.stageColStacked]}>
              <View style={styles.stageCard}>
                <MosaicStage
                  ref={stageRef}
                  mosaic={mosaic}
                  settings={settings}
                  originalUri={originalUri}
                  isPlaying={isPlaying}
                  scrubProgress={scrubProgress}
                  onProgressChange={setProgress}
                  onComplete={handleComplete}
                  replayToken={replayToken}
                />

                {/* Subtle floating toast feedback */}
                {toast && (
                  <View style={styles.toast} pointerEvents="none">
                    <Ionicons name="sparkles" size={13} color={THEME.accentCyan} />
                    <Text style={styles.toastText}>{toast}</Text>
                  </View>
                )}

                {/* Subtle hint when animation completes on web */}
                {Platform.OS === 'web' && progress >= 0.99 && settings.interactive && (
                  <View style={styles.canvasHint} pointerEvents="none">
                    <Text style={styles.canvasHintText}>
                      Move cursor over art to scatter letters
                    </Text>
                  </View>
                )}
              </View>

              {/* Playback & Timeline Scrubber Bar */}
              <View style={styles.playbackBar}>
                <Pressable
                  style={({ pressed }) => [styles.iconBtnPrimary, pressed && { opacity: 0.85 }]}
                  onPress={handleTogglePlay}
                >
                  <Ionicons
                    name={isPlaying ? 'pause' : progress >= 0.99 ? 'refresh' : 'play'}
                    size={17}
                    color="#FFFFFF"
                  />
                </Pressable>

                <Pressable
                  style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.8 }]}
                  onPress={triggerReplay}
                >
                  <Ionicons name="play-skip-back" size={15} color={THEME.textSecondary} />
                </Pressable>

                <View style={styles.scrubberWrap}>
                  <StudioSlider
                    value={scrubProgress ?? progress}
                    min={0}
                    max={1}
                    accentColor={THEME.accentCyan}
                    onChange={(v) => {
                      setIsPlaying(false);
                      setScrubProgress(v);
                      setProgress(v);
                    }}
                    onComplete={(v) => {
                      setProgress(v);
                    }}
                  />
                </View>

                <Text style={styles.pctText}>{Math.round((scrubProgress ?? progress) * 100)}%</Text>

                <Pressable
                  style={[
                    styles.compareBtn,
                    settings.revealOriginal > 0.5 && styles.compareBtnActive,
                  ]}
                  onPress={() =>
                    handleChangeSettings(
                      { revealOriginal: settings.revealOriginal > 0.5 ? 0 : 0.88 },
                      false
                    )
                  }
                >
                  <Ionicons
                    name={settings.revealOriginal > 0.5 ? 'eye' : 'eye-outline'}
                    size={14}
                    color={settings.revealOriginal > 0.5 ? THEME.accentCyan : THEME.textSecondary}
                  />
                  {isWide && (
                    <Text
                      style={[
                        styles.compareText,
                        settings.revealOriginal > 0.5 && { color: THEME.accentCyan },
                      ]}
                    >
                      Original
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>

            {/* Studio Inspector Panel */}
            <View style={[styles.panel, !isWide && styles.panelStacked]}>
              <ControlPanel
                settings={settings}
                activeSampleId={source.isSample ? source.sampleId : undefined}
                isUploading={isUploading}
                onUploadPress={handleUploadPress}
                onSelectSample={handleSelectSample}
                onChangeSettings={handleChangeSettings}
                onExport={Platform.OS === 'web' ? handleExport : undefined}
                cellCount={mosaic.cells.length}
                compact={!isWide}
              />
            </View>
          </View>
        </SafeAreaView>
      </DropZone>
      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StudioApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    backgroundColor: THEME.surface,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: THEME.accent,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoGlyph: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  logoDot: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: THEME.accentCyan,
  },
  brandTitle: {
    color: THEME.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  brandSub: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    maxWidth: 180,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.success,
  },
  statusText: {
    color: THEME.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  topUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.surfaceHover,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  topUploadText: {
    color: THEME.text,
    fontSize: 12,
    fontWeight: '700',
  },
  workspace: {
    flex: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  workspaceStacked: {
    flexDirection: 'column',
  },
  stageCol: {
    flex: 1,
    padding: 16,
    gap: 12,
    minWidth: 0,
  },
  stageColStacked: {
    flex: 0,
    height: '48%',
    minHeight: 300,
    padding: 10,
    gap: 8,
  },
  stageCard: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.bg,
    position: 'relative',
  },
  toast: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(17, 17, 24, 0.92)',
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  toastText: {
    color: THEME.text,
    fontSize: 12,
    fontWeight: '600',
  },
  canvasHint: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    backgroundColor: 'rgba(8, 8, 12, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  canvasHintText: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  playbackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  iconBtnPrimary: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: THEME.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrubberWrap: {
    flex: 1,
    paddingHorizontal: 4,
  },
  pctText: {
    color: THEME.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
    minWidth: 34,
    textAlign: 'right',
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  compareBtnActive: {
    borderColor: 'rgba(34,211,238,0.5)',
    backgroundColor: 'rgba(34,211,238,0.12)',
  },
  compareText: {
    color: THEME.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  panel: {
    width: 332,
    borderLeftWidth: 1,
    borderLeftColor: THEME.border,
    backgroundColor: THEME.surface,
  },
  panelStacked: {
    flex: 1,
    width: '100%',
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
});

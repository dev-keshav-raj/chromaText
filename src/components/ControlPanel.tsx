import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ANIMATION_STYLES,
  CHAR_PRESETS,
  COLOR_MODES,
  THEME,
  VISUAL_STYLES,
} from '../constants';
import { AnimationStyle, SampleId, StudioSettings } from '../types';
import { SAMPLE_PRESETS } from '../utils/sampleImages';
import { StudioSlider } from './StudioSlider';

interface ControlPanelProps {
  settings: StudioSettings;
  activeSampleId?: SampleId;
  isUploading: boolean;
  onUploadPress: () => void;
  onSelectSample: (id: SampleId) => void;
  onChangeSettings: (patch: Partial<StudioSettings>, shouldReplay?: boolean) => void;
  onExport?: () => void;
  cellCount: number;
  compact?: boolean;
}

const SectionLabel: React.FC<{ title: string; right?: string }> = ({ title, right }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {right ? <Text style={styles.sectionValue}>{right}</Text> : null}
  </View>
);

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  activeSampleId,
  isUploading,
  onUploadPress,
  onSelectSample,
  onChangeSettings,
  onExport,
  cellCount,
  compact = false,
}) => {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, compact && styles.contentCompact]}
      showsVerticalScrollIndicator={false}
    >
      {/* Upload CTA */}
      <Pressable
        style={({ pressed }) => [
          styles.uploadBtn,
          pressed && styles.uploadBtnPressed,
        ]}
        onPress={onUploadPress}
        disabled={isUploading}
      >
        <View style={styles.uploadIconWrap}>
          <Ionicons
            name={isUploading ? 'hourglass-outline' : 'image-outline'}
            size={20}
            color="#FFFFFF"
          />
        </View>
        <View style={styles.uploadTextCol}>
          <Text style={styles.uploadTitle}>
            {isUploading ? 'Processing Picture...' : 'Upload Your Picture'}
          </Text>
          <Text style={styles.uploadHint}>
            {Platform.OS === 'web'
              ? 'Click or drag & drop PNG, JPG, WebP'
              : 'Pick from your photo library'}
          </Text>
        </View>
        <Ionicons name="add-circle" size={22} color="rgba(255,255,255,0.9)" />
      </Pressable>

      {/* Quick Sample Presets */}
      <View style={styles.section}>
        <SectionLabel title="SAMPLE ART" />
        <View style={styles.sampleRow}>
          {SAMPLE_PRESETS.map((sample) => {
            const active = activeSampleId === sample.id;
            return (
              <Pressable
                key={sample.id}
                onPress={() => onSelectSample(sample.id)}
                style={[styles.sampleChip, active && styles.sampleChipActive]}
              >
                <View style={[styles.sampleDot, { backgroundColor: sample.accent }]} />
                <Text style={[styles.sampleLabel, active && styles.sampleLabelActive]} numberOfLines={1}>
                  {sample.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Animation Choreography */}
      <View style={styles.section}>
        <SectionLabel title="ANIMATION STYLE" right="Tap to replay" />
        <View style={styles.animGrid}>
          {ANIMATION_STYLES.map((item) => {
            const active = settings.animationStyle === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  onChangeSettings({ animationStyle: item.id as AnimationStyle }, true)
                }
                style={({ pressed }) => [
                  styles.animCard,
                  active && styles.animCardActive,
                  pressed && styles.pressedScale,
                ]}
              >
                <Ionicons
                  name={item.icon as keyof typeof Ionicons.glyphMap}
                  size={16}
                  color={active ? THEME.accentCyan : THEME.textSecondary}
                />
                <Text style={[styles.animLabel, active && styles.animLabelActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Text / Characters */}
      <View style={styles.section}>
        <SectionLabel title="TEXT & CHARACTERS" />
        <View style={styles.pillGrid}>
          {CHAR_PRESETS.map((preset) => {
            const active = settings.charPreset === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => onChangeSettings({ charPreset: preset.id }, false)}
                style={[styles.charChip, active && styles.charChipActive]}
              >
                <Text style={[styles.charPreview, active && styles.charPreviewActive]}>
                  {preset.preview}
                </Text>
                <Text style={[styles.charLabel, active && styles.charLabelActive]}>
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.inputWrap}>
          <Ionicons name="text-outline" size={16} color={THEME.textMuted} />
          <TextInput
            value={settings.customText}
            onChangeText={(txt) =>
              onChangeSettings({ customText: txt, charPreset: 'custom' }, false)
            }
            onFocus={() => {
              if (settings.charPreset !== 'custom') {
                onChangeSettings({ charPreset: 'custom' }, false);
              }
            }}
            placeholder="Type words to build your image..."
            placeholderTextColor={THEME.textMuted}
            style={styles.textInput}
            maxLength={60}
          />
          {settings.customText.length > 0 && (
            <Pressable
              onPress={() => onChangeSettings({ customText: '' }, false)}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={16} color={THEME.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Color Palette Mode */}
      <View style={styles.section}>
        <SectionLabel title="COLOR MODE" />
        <View style={styles.colorRow}>
          {COLOR_MODES.map((mode) => {
            const active = settings.colorMode === mode.id;
            return (
              <Pressable
                key={mode.id}
                onPress={() => onChangeSettings({ colorMode: mode.id }, false)}
                style={[styles.colorChip, active && styles.colorChipActive]}
              >
                <View style={styles.swatchRow}>
                  {mode.swatch.map((hex, i) => (
                    <View key={i} style={[styles.swatchDot, { backgroundColor: hex }]} />
                  ))}
                </View>
                <Text style={[styles.colorLabel, active && styles.colorLabelActive]}>
                  {mode.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Visual Style */}
      <View style={styles.section}>
        <SectionLabel title="RENDER LOOK" />
        <View style={styles.segmented}>
          {VISUAL_STYLES.map((vs) => {
            const active = settings.visualStyle === vs.id;
            return (
              <Pressable
                key={vs.id}
                onPress={() => onChangeSettings({ visualStyle: vs.id }, false)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {vs.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Sliders */}
      <View style={styles.section}>
        <SectionLabel title="DETAIL DENSITY" right={`${cellCount.toLocaleString()} chars`} />
        <StudioSlider
          value={settings.density}
          min={22}
          max={82}
          step={2}
          accentColor={THEME.accentCyan}
          onChange={(v) => onChangeSettings({ density: v }, false)}
        />
      </View>

      <View style={styles.section}>
        <SectionLabel title="ANIMATION SPEED" right={`${settings.speed.toFixed(1)}×`} />
        <StudioSlider
          value={settings.speed}
          min={0.5}
          max={2.0}
          step={0.1}
          accentColor={THEME.accent}
          onChange={(v) => onChangeSettings({ speed: Number(v.toFixed(1)) }, false)}
        />
      </View>

      <View style={styles.section}>
        <SectionLabel
          title="BLEND ORIGINAL PHOTO"
          right={`${Math.round(settings.revealOriginal * 100)}%`}
        />
        <StudioSlider
          value={settings.revealOriginal}
          min={0}
          max={1}
          step={0.02}
          accentColor={THEME.accentPink}
          onChange={(v) => onChangeSettings({ revealOriginal: v }, false)}
        />
      </View>

      {Platform.OS === 'web' && (
        <View style={styles.toggleRow}>
          <Pressable
            onPress={() =>
              onChangeSettings({ interactive: !settings.interactive }, false)
            }
            style={[styles.togglePill, settings.interactive && styles.togglePillActive]}
          >
            <Ionicons
              name="hand-left-outline"
              size={14}
              color={settings.interactive ? THEME.accentCyan : THEME.textMuted}
            />
            <Text
              style={[
                styles.toggleLabel,
                settings.interactive && styles.toggleLabelActive,
              ]}
            >
              Hover Scatter
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              onChangeSettings({ showColorTrail: !settings.showColorTrail }, false)
            }
            style={[styles.togglePill, settings.showColorTrail && styles.togglePillActive]}
          >
            <Ionicons
              name="flash-outline"
              size={14}
              color={settings.showColorTrail ? THEME.accentCyan : THEME.textMuted}
            />
            <Text
              style={[
                styles.toggleLabel,
                settings.showColorTrail && styles.toggleLabelActive,
              ]}
            >
              Color Trails
            </Text>
          </Pressable>
        </View>
      )}

      {Platform.OS === 'web' && onExport && (
        <Pressable
          style={({ pressed }) => [styles.exportBtn, pressed && styles.pressedScale]}
          onPress={onExport}
        >
          <Ionicons name="download-outline" size={17} color={THEME.text} />
          <Text style={styles.exportText}>Save Artwork as PNG</Text>
        </Pressable>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    padding: 18,
    gap: 16,
    paddingBottom: 32,
  },
  contentCompact: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: THEME.accent,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  uploadBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  uploadIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTextCol: {
    flex: 1,
  },
  uploadTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  uploadHint: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11.5,
    marginTop: 1,
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.0,
  },
  sectionValue: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: THEME.border,
  },
  sampleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sampleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    flexBasis: '46%',
    flexGrow: 1,
  },
  sampleChipActive: {
    borderColor: THEME.accentBright,
    backgroundColor: THEME.accentSoft,
  },
  sampleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sampleLabel: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  sampleLabelActive: {
    color: THEME.text,
  },
  animGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  animCard: {
    flexBasis: '30%',
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    gap: 5,
  },
  animCardActive: {
    borderColor: THEME.accentCyan,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
  },
  animLabel: {
    color: THEME.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  animLabelActive: {
    color: '#FFFFFF',
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  charChip: {
    flexBasis: '30%',
    flexGrow: 1,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    gap: 2,
  },
  charChipActive: {
    borderColor: THEME.accentBright,
    backgroundColor: THEME.accentSoft,
  },
  charPreview: {
    color: THEME.text,
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.select({ web: 'monospace', ios: 'Menlo', android: 'monospace' }),
  },
  charPreviewActive: {
    color: THEME.accentCyan,
  },
  charLabel: {
    color: THEME.textMuted,
    fontSize: 10.5,
    fontWeight: '600',
  },
  charLabelActive: {
    color: THEME.text,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.bg,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
    paddingHorizontal: 11,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    marginTop: 2,
  },
  textInput: {
    flex: 1,
    color: THEME.text,
    fontSize: 13,
    fontWeight: '500',
    padding: 0,
    // @ts-ignore remove default web focus ring
    outlineStyle: 'none',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 6,
  },
  colorChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    gap: 5,
  },
  colorChipActive: {
    borderColor: THEME.accentBright,
    backgroundColor: THEME.accentSoft,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 2,
  },
  swatchDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  colorLabel: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  colorLabelActive: {
    color: THEME.text,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: THEME.bg,
    borderRadius: 11,
    padding: 3,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: THEME.surfaceHover,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
  },
  segText: {
    color: THEME.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  segTextActive: {
    color: THEME.text,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  togglePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  togglePillActive: {
    borderColor: 'rgba(34,211,238,0.45)',
    backgroundColor: 'rgba(34,211,238,0.1)',
  },
  toggleLabel: {
    color: THEME.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  toggleLabelActive: {
    color: THEME.text,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.borderStrong,
  },
  exportText: {
    color: THEME.text,
    fontSize: 13,
    fontWeight: '600',
  },
  pressedScale: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});

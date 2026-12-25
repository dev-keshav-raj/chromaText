import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../constants';

interface DropZoneProps {
  children: React.ReactNode;
  onFileDropped: (uri: string, label: string) => void;
}

export const DropZone: React.FC<DropZoneProps> = ({ children, onFileDropped }) => {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.types?.includes('Files')) {
        dragCounter++;
        setDragging(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) setDragging(false);
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounter = 0;
      setDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onFileDropped(reader.result, file.name.replace(/\.[^/.]+$/, ''));
        }
      };
      reader.readAsDataURL(file);
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [onFileDropped]);

  return (
    <View style={styles.container}>
      {children}
      {dragging && (
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.card}>
            <Ionicons name="cloud-upload-outline" size={44} color={THEME.accentCyan} />
            <Text style={styles.title}>Drop your picture here</Text>
            <Text style={styles.subtitle}>We will rebuild it with animated text & color</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 8, 12, 0.84)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  card: {
    paddingHorizontal: 36,
    paddingVertical: 28,
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: THEME.accentCyan,
    backgroundColor: 'rgba(17, 17, 24, 0.96)',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    color: THEME.text,
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 13,
  },
});

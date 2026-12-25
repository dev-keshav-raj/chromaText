import React from 'react';
import { StyleSheet, View } from 'react-native';

interface DropZoneProps {
  children: React.ReactNode;
  onFileDropped: (uri: string, label: string) => void;
}

export const DropZone: React.FC<DropZoneProps> = ({ children }) => {
  return <View style={styles.container}>{children}</View>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

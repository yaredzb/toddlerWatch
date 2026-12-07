import { Image } from 'expo-image';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useTheme } from '../../../design';

type PhotoPanelProps = PropsWithChildren<{
  source: ImageSourcePropType;
  /** expo-image content position, e.g. 'center' or { left: '30%' }. */
  position?: 'center' | 'top' | 'bottom' | 'left' | 'right';
}>;

/** Rounded photo that fills its parent, with optional overlay content. */
export function PhotoPanel({ source, position = 'center', children }: PhotoPanelProps) {
  const theme = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: theme.radius.lg, overflow: 'hidden', backgroundColor: theme.color.video }]}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={position} accessible={false} />
      {children}
    </View>
  );
}

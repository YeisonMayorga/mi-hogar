import type { ComponentProps } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { vibrar } from '@/lib/vibrar';

const PressableAnimado = Animated.createAnimatedComponent(Pressable);

type Props = Omit<ComponentProps<typeof Pressable>, 'style' | 'onPressIn' | 'onPressOut'> & {
  style?: StyleProp<ViewStyle>;
  escala?: number;
};

// Se encoge un poco y vibra suave al tocarlo
export function Presionable({ style, escala = 0.96, onPress, ...props }: Props) {
  const tamano = useSharedValue(1);
  const animado = useAnimatedStyle(() => ({ transform: [{ scale: tamano.get() }] }));

  return (
    <PressableAnimado
      {...props}
      onPress={
        onPress &&
        ((evento) => {
          vibrar();
          onPress(evento);
        })
      }
      onPressIn={() => tamano.set(withSpring(escala, { duration: 180 }))}
      onPressOut={() => tamano.set(withSpring(1, { duration: 350 }))}
      style={[style, animado]}
    />
  );
}

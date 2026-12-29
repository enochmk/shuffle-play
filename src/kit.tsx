import Svg, { Path, G, Ellipse } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import { memo, useEffect } from "react";
export const Kit = memo(function Kit({
  color,
  size = 110,
}: {
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Ellipse cx="60" cy="110" rx="37" ry="5" fill="#001d19" opacity={0.45} />
      <G transform="rotate(9 60 60)">
        <Path
          fill="#032821"
          d="M42 15L20 24 4 52 25 65 31 57V104H89V57L95 65 116 52 100 24 78 15Z"
        />
        <Path
          fill={color}
          d="M42 10L20 19 4 47 25 60 31 52V99H89V52L95 60 116 47 100 19 78 10Q60 30 42 10"
        />
        <Path
          fill="white"
          opacity={0.25}
          d="M42 10L20 19 4 47 9 50 24 24 43 17 51 79 60 20Z"
        />
        <Path
          fill="black"
          opacity={0.22}
          d="M89 52L79 31 74 91 31 99H89ZM95 60L116 47 100 19 105 43Z"
        />
        <Path
          stroke="white"
          strokeWidth={4}
          fill="none"
          d="M42 11Q60 36 78 11M8 42L28 54M92 54L112 42"
        />
        <Path fill="white" d="M51 40V72L77 56Z" />
      </G>
    </Svg>
  );
});
export const Deal = memo(function Deal({
  index,
  count,
  color,
}: {
  index: number;
  count: number;
  color: string;
}) {
  const progress = useSharedValue(0),
    slot = index - (count - 1) / 2;
  useEffect(() => {
    progress.value = withDelay(
      index * 100,
      withSpring(1, { duration: 400, dampingRatio: 0.8 }),
    );
  }, [index, progress]);
  const style = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      opacity: t,
      transform: [
        { perspective: 500 },
        { translateX: slot * 55 * t },
        { translateY: (1 - t) * 65 + Math.abs(slot) * 14 * t },
        { rotateY: (1 - t) * 85 + "deg" },
        { rotateZ: slot * 14 * t - 9 + "deg" },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: "absolute" }, style]}>
      <Kit color={color} size={116} />
    </Animated.View>
  );
});

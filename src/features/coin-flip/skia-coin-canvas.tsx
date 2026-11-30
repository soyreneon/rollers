import {
  Canvas,
  Circle,
  Group,
  Path,
  RoundedRect,
  vec,
} from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { useAppTheme } from "@/theme/use-app-theme";

import { styles } from "./skia-coin-canvas.styles";

const CENTER = 140;
const SMILE_CENTER = vec(11.2, 16);
const CASTLE_CENTER = vec(12, 14);
const SMILE_PATH =
  "M11.188 5.094c6.188 0 11.219 4.844 11.219 10.906s-5.031 10.906-11.219 10.906-11.188-4.844-11.188-10.906 5-10.906 11.188-10.906zM8.063 10.438h-1.281c-0.344 0-0.594 0.281-0.594 0.625v3.125c0 0.344 0.25 0.656 0.594 0.656h1.281c0.313 0 0.625-0.313 0.625-0.656v-3.125c0-0.344-0.313-0.625-0.625-0.625zM15.625 10.438h-1.281c-0.313 0-0.625 0.281-0.625 0.625v3.125c0 0.344 0.313 0.656 0.625 0.656h1.281c0.344 0 0.594-0.313 0.594-0.656v-3.125c0-0.344-0.25-0.625-0.594-0.625zM7.125 18l-1.219 0.406c-0.125 0.031-0.219 0.125-0.25 0.219-0.063 0.094-0.063 0.219-0.031 0.344s1.125 3.281 5.563 3.25c4.438 0.031 5.563-3.125 5.594-3.25s0.031-0.25-0.031-0.344c-0.031-0.094-0.156-0.188-0.281-0.219l-1.063-0.375-0.156-0.031c-0.188 0-0.344 0.156-0.406 0.313 0 0.031-0.688 1.906-3.656 1.906-2.938 0-3.594-1.813-3.625-1.906-0.063-0.156-0.25-0.313-0.438-0.313z";
const CASTLE_PATH =
  "M24 24h-24v-2h1v-7c-.014-.563-.427-.985-1-1v-5h2v2h2v-2h2v3h1v-6h2v2h2v-8l5 2-4 2v2h1v2h2v-2h2v6h1v-3h2v2h2v-2h2v5c-.523 0-.982.392-1 .999v7.001h1v2zm-11-1v-4c0-.552-.448-1-1-1s-1 .448-1 1v4h2zm2-13h-6v4h-5v-1h-1.764c.509.587.746 1.218.764 1.975v7.025h6v-3c0-1.656 1.344-3 3-3 1.655 0 3 1.345 3 3v3h6v-7.026c.019-.748.251-1.389.764-1.974h-1.764v1h-5v-4zm-8 9h-2v-2c0-.552.448-1 1-1s1 .448 1 1v2zm12 0h-2v-2c0-.552.448-1 1-1s1 .448 1 1v2zm-6-5h-2v-2c0-.552.448-1 1-1s1 .448 1 1v2z";

type SkiaCoinCanvasProps = {
  angle: SharedValue<number>;
  accessibilityLabel: string;
};

export default function SkiaCoinCanvas({
  angle,
  accessibilityLabel,
}: SkiaCoinCanvasProps) {
  const theme = useAppTheme();
  const faceTransform = useDerivedValue(() => [
    { scaleX: Math.max(Math.abs(Math.cos(angle.value)), 0.015) },
  ]);
  const edgeTransform = useDerivedValue(() => [
    { scaleX: Math.max(Math.abs(Math.sin(angle.value)), 0.025) },
  ]);
  const headsOpacity = useDerivedValue(() =>
    Math.cos(angle.value) >= 0 ? 1 : 0,
  );
  const tailsOpacity = useDerivedValue(() =>
    Math.cos(angle.value) < 0 ? 1 : 0,
  );

  return (
    <Canvas
      accessible
      accessibilityLabel={accessibilityLabel}
      style={styles.canvas}
    >
      <Group opacity={0.45}>
        <Circle
          cx={CENTER}
          cy={CENTER}
          r={104}
          color={theme.colors.coin.glow}
        />
      </Group>

      <Group origin={vec(CENTER, CENTER)} transform={edgeTransform}>
        <RoundedRect
          x={CENTER - 10}
          y={CENTER - 87}
          width={20}
          height={174}
          r={10}
          color={theme.colors.coin.accent}
        />
        <Path
          path={`M ${CENTER - 5} ${CENTER - 76} L ${CENTER - 5} ${CENTER + 76}`}
          color={theme.colors.coin.outline}
          strokeWidth={2}
          style="stroke"
        />
      </Group>

      <Group origin={vec(CENTER, CENTER)} transform={faceTransform}>
        <Circle cx={CENTER} cy={CENTER} r={90} color={theme.colors.coin.face} />
        <Circle
          cx={CENTER}
          cy={CENTER}
          r={81}
          color={theme.colors.background}
        />
        <Group opacity={headsOpacity}>
          <Group
            transform={[
              { translateX: CENTER - SMILE_CENTER.x },
              { translateY: CENTER - SMILE_CENTER.y },
            ]}
          >
            <Group origin={SMILE_CENTER} transform={[{ scale: 7.5 }]}>
              <Path path={SMILE_PATH} color={theme.colors.coin.accent} />
            </Group>
          </Group>
        </Group>
        <Group opacity={tailsOpacity}>
          <Group
            transform={[
              { translateX: CENTER - CASTLE_CENTER.x },
              { translateY: CENTER - CASTLE_CENTER.y },
            ]}
          >
            <Group origin={CASTLE_CENTER} transform={[{ scale: 4.5 }]}>
              <Path
                path={CASTLE_PATH}
                fillType="evenOdd"
                color={theme.colors.coin.accent}
              />
            </Group>
          </Group>
        </Group>
      </Group>
    </Canvas>
  );
}

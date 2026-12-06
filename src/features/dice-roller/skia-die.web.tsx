import { WithSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { ActivityIndicator } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { useHydrated } from "@/hooks/use-hydrated";
import { useAppTheme } from "@/theme/use-app-theme";

import type { DieSides } from "./dice-geometry";

type SkiaDieProps = {
  rotationX: SharedValue<number>;
  rotationY: SharedValue<number>;
  rotationZ: SharedValue<number>;
  scale: SharedValue<number>;
  sides: DieSides;
  size: number;
  accessibilityLabel: string;
};

export default function SkiaDie(props: SkiaDieProps) {
  const hydrated = useHydrated();
  const theme = useAppTheme();

  if (!hydrated) {
    return <ActivityIndicator color={theme.colors.dice.accent} />;
  }

  return (
    <WithSkiaWeb
      getComponent={() => import("./skia-die-canvas")}
      componentProps={props}
      fallback={<ActivityIndicator color={theme.colors.dice.accent} />}
    />
  );
}

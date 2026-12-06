import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { useTranslation } from "@/i18n/use-translation";
import { Clover, SecondaryClover } from "@/icons";
import { useAppTheme } from "@/theme/use-app-theme";

import { styles } from "./startup-splash.styles";

const decorations = [
  { size: 34, style: styles.decorationTopLeft },
  { size: 26, style: styles.decorationTopCenter },
  { size: 36, style: styles.decorationTopRight },
  { size: 34, style: styles.decorationMiddleLeft },
  { size: 40, style: styles.decorationMiddleRight },
  { size: 36, style: styles.decorationBottomLeft },
  { size: 24, style: styles.decorationBottomCenter },
  { size: 32, style: styles.decorationBottomRight },
];

export function StartupSplash() {
  const [visible, setVisible] = useState(true);
  const t = useTranslation();
  const theme = useAppTheme();

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(false), 1600);
    return () => clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      {decorations.map(({ size, style }, index) => (
        <SecondaryClover
          key={index}
          size={size}
          color={theme.colors.dice.accent}
          opacity={0.28}
          style={[styles.decoration, style]}
        />
      ))}
      <View style={styles.brand}>
        <Clover
          size={136}
          color={theme.colors.dice.accent}
          strokeColor={theme.colors.background}
        />
        <Text style={styles.title}>{t("home.brand")}</Text>
      </View>
    </View>
  );
}

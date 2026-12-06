import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from "react-native";
import {
  default as Animated,
  Easing,
  FadeIn,
  runOnJS,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { BackButton } from "@/components/atoms/back-button";
import { ScreenFrame } from "@/components/templates/screen-frame";
import type { TranslationKey } from "@/i18n";
import { useTranslation } from "@/i18n/use-translation";
import { useAppTheme } from "@/theme/use-app-theme";
import { POLYHEDRON_FACES, type DieSides } from "./dice-geometry";
import SkiaDie from "./skia-die";

import { styles } from "./dice-roller-screen.styles";

type DiceCount = 1 | 2 | 3;

const diceCounts: readonly DiceCount[] = [1, 2, 3];
const countAccessibilityLabels = [
  "dice.countOneAccessibility",
  "dice.countTwoAccessibility",
  "dice.countThreeAccessibility",
] as const;
const diceSides = [4, 6, 8, 10, 12] as const satisfies readonly DieSides[];
const sideAccessibilityLabels: Record<DieSides, TranslationKey> = {
  4: "dice.sidesFourAccessibility",
  6: "dice.sidesSixAccessibility",
  8: "dice.sidesEightAccessibility",
  10: "dice.sidesTenAccessibility",
  12: "dice.sidesTwelveAccessibility",
};
const DICE_COUNT_STORAGE_KEY = "rollers.dice-count";
const DICE_SIDES_STORAGE_KEY = "rollers.dice-sides";

function isDiceCount(value: unknown): value is DiceCount {
  return value === 1 || value === 2 || value === 3;
}

function isDieSides(value: unknown): value is DieSides {
  return diceSides.some((sides) => value === sides);
}

function getDieResult(sides: DieSides): number {
  return Math.floor(Math.random() * sides) + 1;
}

function getTargetOrientation(
  result: number,
  sides: DieSides,
): { x: number; y: number; z: number } {
  if (sides !== 6) {
    const face = POLYHEDRON_FACES[sides][result - 1];
    const normal = face.normal;
    const x = Math.atan2(normal[1], normal[2]);
    const y = Math.atan2(-normal[0], Math.hypot(normal[1], normal[2]));
    const sinX = Math.sin(x);
    const cosX = Math.cos(x);
    const sinY = Math.sin(y);
    const cosY = Math.cos(y);
    const labelZ = face.labelUp[1] * sinX + face.labelUp[2] * cosX;
    const labelX = face.labelUp[0] * cosY + labelZ * sinY;
    const labelY = face.labelUp[1] * cosX - face.labelUp[2] * sinX;

    return {
      x,
      y,
      z: Math.atan2(labelX, labelY),
    };
  }

  switch (result) {
    case 2:
      return { x: Math.PI / 2, y: 0, z: 0 };
    case 3:
      return { x: 0, y: -Math.PI / 2, z: 0 };
    case 4:
      return { x: 0, y: Math.PI / 2, z: 0 };
    case 5:
      return { x: -Math.PI / 2, y: 0, z: 0 };
    case 6:
      return { x: 0, y: Math.PI, z: 0 };
    default:
      return { x: 0, y: 0, z: 0 };
  }
}

function useDieAnimation() {
  return {
    rotationX: useSharedValue(0),
    rotationY: useSharedValue(0),
    rotationZ: useSharedValue(0),
    scale: useSharedValue(1),
  };
}

export default function DiceRollerScreen() {
  const t = useTranslation();
  const theme = useAppTheme();
  const { height, width } = useWindowDimensions();
  const dieAnimations = [
    useDieAnimation(),
    useDieAnimation(),
    useDieAnimation(),
  ];
  const remainingDice = useSharedValue(0);
  const [results, setResults] = useState([1]);
  const [diceCount, setDiceCount] = useState<DiceCount>(1);
  const [selectedSides, setSelectedSides] = useState<DieSides>(6);
  const [diceSettingsLoaded, setDiceSettingsLoaded] = useState(false);
  const [rolling, setRolling] = useState(false);
  const availableWidth = Math.min(width, 500) - 48;
  const availableHeight = Math.max(120, Math.min(280, height - 386));
  const dieSize =
    diceCount === 1
      ? Math.min(availableHeight, availableWidth)
      : Math.min(190, (availableWidth - 12) / 2, availableHeight);
  useEffect(() => {
    let active = true;

    AsyncStorage.multiGet([DICE_COUNT_STORAGE_KEY, DICE_SIDES_STORAGE_KEY])
      .then(([savedCountEntry, savedSidesEntry]) => {
        if (!active) return;

        const savedCount = savedCountEntry[1];
        const savedSides = savedSidesEntry[1];

        if (savedCount !== null) {
          try {
            const parsed: unknown = JSON.parse(savedCount);
            if (isDiceCount(parsed)) {
              setDiceCount(parsed);
              setResults(Array.from({ length: parsed }, () => 1));
            } else {
              console.error("Saved dice count has an invalid format.");
            }
          } catch (error) {
            console.error("Unable to parse saved dice count.", error);
          }
        }

        if (savedSides !== null) {
          try {
            const parsed: unknown = JSON.parse(savedSides);
            if (isDieSides(parsed)) {
              setSelectedSides(parsed);
            } else {
              console.error("Saved dice sides has an invalid format.");
            }
          } catch (error) {
            console.error("Unable to parse saved dice sides.", error);
          }
        }

        setDiceSettingsLoaded(true);
      })
      .catch((error: unknown) => {
        console.error("Unable to load saved dice settings.", error);
        if (active) setDiceSettingsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const saveDiceCount = (count: DiceCount) => {
    AsyncStorage.setItem(DICE_COUNT_STORAGE_KEY, JSON.stringify(count)).catch(
      (error: unknown) => {
        console.error("Unable to save dice count.", error);
      },
    );
  };

  const saveDiceSides = (sides: DieSides) => {
    AsyncStorage.setItem(DICE_SIDES_STORAGE_KEY, JSON.stringify(sides)).catch(
      (error: unknown) => {
        console.error("Unable to save dice sides.", error);
      },
    );
  };

  const finishRoll = useCallback((nextResults: number[]) => {
    setResults(nextResults);
    setRolling(false);
  }, []);

  const rollDie = () => {
    if (rolling) return;

    const nextResults = Array.from({ length: diceCount }, () =>
      getDieResult(selectedSides),
    );
    setRolling(true);
    remainingDice.value = diceCount;
    if (Platform.OS !== "web") {
      Vibration.vibrate([0, 45, 35, 90]);
    }

    const fullTurn = Math.PI * 2;
    dieAnimations.slice(0, diceCount).forEach((die, index) => {
      const target = getTargetOrientation(nextResults[index], selectedSides);
      const xTurns =
        Math.ceil((die.rotationX.value - target.x) / fullTurn) +
        2 +
        Math.floor(Math.random() * 2);
      const yTurns =
        Math.ceil((die.rotationY.value - target.y) / fullTurn) +
        2 +
        Math.floor(Math.random() * 2);
      const zTurns =
        Math.ceil((die.rotationZ.value - target.z) / fullTurn) +
        2 +
        Math.floor(Math.random() * 2);

      die.rotationX.value = withTiming(
        target.x + xTurns * fullTurn,
        {
          duration: 2500,
          easing: Easing.out(Easing.cubic),
        },
        (finished) => {
          if (finished) {
            remainingDice.value -= 1;
            if (remainingDice.value === 0) {
              runOnJS(finishRoll)(nextResults);
            }
          }
        },
      );
      die.rotationY.value = withTiming(target.y + yTurns * fullTurn, {
        duration: 2500,
        easing: Easing.out(Easing.cubic),
      });
      die.rotationZ.value = withTiming(target.z + zTurns * fullTurn, {
        duration: 2500,
        easing: Easing.out(Easing.cubic),
      });
      die.scale.value = withSequence(
        withTiming(0.84, {
          duration: 900,
          easing: Easing.inOut(Easing.cubic),
        }),
        withSpring(1, { damping: 12, stiffness: 150 }),
      );
    });
  };

  const resultLabel =
    diceCount === 1
      ? t("dice.result", { result: results[0] })
      : t("dice.results", {
          results: results.join(", "),
          total: results.reduce((sum, result) => sum + result, 0),
        });

  return (
    <ScreenFrame>
      <ScrollView
        contentContainerStyle={styles.screen}
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
      >
        <BackButton
          accent={theme.colors.dice.accent}
          onPress={() => router.back()}
        />

        <View style={styles.heading}>
          <Text style={[styles.eyebrow, { color: theme.colors.dice.accent }]}>
            {t("dice.eyebrow")}
          </Text>
          <Text style={styles.title}>{t("dice.title")}</Text>
          <Text style={styles.subtitle}>{t("dice.subtitle")}</Text>
        </View>

        <View style={styles.diceCount}>
          <Text style={styles.diceCountLabel}>{t("dice.countLabel")}</Text>
          <View style={styles.diceCountOptions}>
            {diceCounts.map((count) => (
              <Pressable
                key={count}
                accessibilityRole="button"
                accessibilityLabel={t(countAccessibilityLabels[count - 1])}
                accessibilityState={{
                  selected: count === diceCount,
                  disabled: rolling || !diceSettingsLoaded,
                }}
                disabled={rolling || !diceSettingsLoaded}
                onPress={() => {
                  setDiceCount(count);
                  saveDiceCount(count);
                  setResults((currentResults) =>
                    Array.from(
                      { length: count },
                      (_, index) => currentResults[index] ?? 1,
                    ),
                  );
                }}
                style={({ pressed }) => [
                  styles.diceCountOption,
                  count === diceCount && {
                    backgroundColor: theme.colors.dice.accent,
                    borderColor: theme.colors.dice.accent,
                  },
                  pressed && !rolling && styles.buttonPressed,
                  (rolling || !diceSettingsLoaded) && styles.buttonDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.diceCountOptionText,
                    count === diceCount && styles.diceCountOptionTextSelected,
                  ]}
                >
                  {count}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.diceCountLabel}>{t("dice.sidesLabel")}</Text>
          <View style={styles.diceCountOptions}>
            {diceSides.map((sides) => (
              <Pressable
                key={sides}
                accessibilityRole="button"
                accessibilityLabel={t(sideAccessibilityLabels[sides])}
                accessibilityState={{
                  selected: sides === selectedSides,
                  disabled: rolling || !diceSettingsLoaded,
                }}
                disabled={rolling || !diceSettingsLoaded}
                onPress={() => {
                  setSelectedSides(sides);
                  saveDiceSides(sides);
                  setResults(Array.from({ length: diceCount }, () => 1));
                }}
                style={({ pressed }) => [
                  styles.diceCountOption,
                  sides === selectedSides && {
                    backgroundColor: theme.colors.dice.accent,
                    borderColor: theme.colors.dice.accent,
                  },
                  pressed && !rolling && styles.buttonPressed,
                  (rolling || !diceSettingsLoaded) && styles.buttonDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.diceCountOptionText,
                    sides === selectedSides &&
                      styles.diceCountOptionTextSelected,
                  ]}
                >
                  {sides}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.stage}>
          {dieAnimations.slice(0, diceCount).map((die, index) => (
            <View key={index} style={{ width: dieSize, height: dieSize }}>
              <SkiaDie
                rotationX={die.rotationX}
                rotationY={die.rotationY}
                rotationZ={die.rotationZ}
                scale={die.scale}
                sides={selectedSides}
                size={dieSize}
                accessibilityLabel={
                  rolling
                    ? t("dice.rolling")
                    : t("dice.result", { result: results[index] })
                }
              />
            </View>
          ))}
        </View>
        <Animated.Text
          key={rolling ? "rolling" : `result-${results.join("-")}`}
          entering={FadeIn.duration(500)}
          style={[styles.resultLabel, { color: theme.colors.dice.accent }]}
        >
          {rolling ? t("dice.rolling") : resultLabel}
        </Animated.Text>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("dice.accessibility")}
            disabled={rolling || !diceSettingsLoaded}
            onPress={rollDie}
            style={({ pressed }) => [
              styles.rollButton,
              {
                backgroundColor: theme.colors.dice.accent,
                shadowColor: theme.colors.dice.accent,
              },
              pressed && !rolling && diceSettingsLoaded && styles.buttonPressed,
              (rolling || !diceSettingsLoaded) && styles.buttonDisabled,
            ]}
          >
            <Text style={styles.rollButtonText}>
              {rolling ? t("dice.rolling") : t("dice.rollButton")}
            </Text>
          </Pressable>
          <Text style={styles.helper}>{t("dice.helper")}</Text>
        </View>
      </ScrollView>
    </ScreenFrame>
  );
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Line } from "react-native-svg";

import { BackButton } from "@/components/atoms/back-button";
import { ScreenFrame } from "@/components/templates/screen-frame";
import { useTranslation } from "@/i18n/use-translation";
import { Ribbon, Roulette } from "@/icons";
import { useAppTheme } from "@/theme/use-app-theme";

import { styles } from "./roulette-screen.styles";

const DEFAULT_OPTIONS = Array.from({ length: 4 }, (_, number) =>
  String(number + 1),
);
const STORAGE_KEY = "rollers.roulette-options";
const MAX_LISTS = 3;

type RouletteConfig = {
  lists: string[][];
  activeListIndex: number;
};

type RouletteResult = {
  listIndex: number;
  option: string;
};

const DEFAULT_CONFIG: RouletteConfig = {
  lists: [DEFAULT_OPTIONS],
  activeListIndex: 0,
};

function chooseOption(options: string[]) {
  return options[Math.floor(Math.random() * options.length)];
}

function isOptionList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((option) => typeof option === "string" && option.trim() !== "")
  );
}

function isRouletteConfig(value: unknown): value is RouletteConfig {
  if (typeof value !== "object" || value === null) return false;

  const config = value as Partial<RouletteConfig>;
  const activeListIndex = config.activeListIndex;
  return (
    Array.isArray(config.lists) &&
    config.lists.length > 0 &&
    config.lists.length <= MAX_LISTS &&
    config.lists.every(isOptionList) &&
    typeof activeListIndex === "number" &&
    Number.isInteger(activeListIndex) &&
    activeListIndex >= 0 &&
    activeListIndex < config.lists.length
  );
}

export default function RouletteScreen() {
  const t = useTranslation();
  const theme = useAppTheme();
  const rotation = useSharedValue(0);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [customName, setCustomName] = useState("");
  const [duplicateName, setDuplicateName] = useState(false);
  const [addNameVisible, setAddNameVisible] = useState(false);
  const [result, setResult] = useState<RouletteResult[] | null>(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((savedOptions) => {
        if (!active) return;

        if (savedOptions !== null) {
          try {
            const parsed: unknown = JSON.parse(savedOptions);
            if (isRouletteConfig(parsed)) {
              setConfig(parsed);
            } else if (isOptionList(parsed)) {
              setConfig({ lists: [parsed], activeListIndex: 0 });
            } else {
              console.error("Saved roulette settings have an invalid format.");
            }
          } catch (error) {
            console.error("Unable to parse saved roulette settings.", error);
          }
        }

        setOptionsLoaded(true);
      })
      .catch((error: unknown) => {
        console.error("Unable to load saved roulette options.", error);
        if (active) setOptionsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const options = config.lists[config.activeListIndex] ?? [];
  const hasOptions = config.lists.some((list) => list.length > 0);

  const saveConfig = (nextConfig: RouletteConfig) => {
    setConfig(nextConfig);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextConfig)).catch(
      (error: unknown) => {
        console.error("Unable to save roulette settings.", error);
      },
    );
  };

  const finishSpin = useCallback((nextResult: RouletteResult[]) => {
    setResult(nextResult);
    setSpinning(false);
  }, []);

  const spin = () => {
    if (spinning || !hasOptions) return;

    const nextResult = config.lists.flatMap((list, listIndex) =>
      list.length > 0 ? [{ listIndex, option: chooseOption(list) }] : [],
    );
    setResult(null);
    setSpinning(true);
    rotation.value = withTiming(
      rotation.value + Math.PI * 2 * (6 + Math.random() * 4),
      { duration: 3200, easing: Easing.out(Easing.cubic) },
      (finished) => {
        if (finished) runOnJS(finishSpin)(nextResult);
      },
    );
  };

  const addName = () => {
    const name = customName.trim();
    if (!name) return;
    if (options.some((option) => option.toLowerCase() === name.toLowerCase())) {
      setDuplicateName(true);
      return;
    }

    const nextLists = [...config.lists];
    nextLists[config.activeListIndex] = [...options, name];
    saveConfig({ ...config, lists: nextLists });
    closeAddName();
  };

  const closeAddName = () => {
    setAddNameVisible(false);
    setCustomName("");
    setDuplicateName(false);
  };

  const removeName = (nameToRemove: string) => {
    const nextLists = [...config.lists];
    nextLists[config.activeListIndex] = options.filter(
      (option) => option !== nameToRemove,
    );
    saveConfig({ ...config, lists: nextLists });
    if (
      result?.some(
        (item) =>
          item.listIndex === config.activeListIndex &&
          item.option === nameToRemove,
      )
    ) {
      setResult(null);
    }
  };

  const addList = () => {
    if (config.lists.length >= MAX_LISTS || spinning || !optionsLoaded) return;

    const nextLists = [...config.lists, []];
    saveConfig({
      lists: nextLists,
      activeListIndex: nextLists.length - 1,
    });
    setResult(null);
  };

  const removeActiveList = () => {
    if (config.lists.length <= 1 || spinning || !optionsLoaded) return;

    const nextLists = config.lists.filter(
      (_, index) => index !== config.activeListIndex,
    );
    const nextIndex =
      config.activeListIndex === 0 ? 0 : config.activeListIndex - 1;
    saveConfig({ lists: nextLists, activeListIndex: nextIndex });
    setResult(null);
  };

  const selectList = (index: number) => {
    if (index === config.activeListIndex || spinning || !optionsLoaded) return;

    saveConfig({ ...config, activeListIndex: index });
    setResult(null);
  };

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}rad` }],
  }));

  return (
    <ScreenFrame>
      <ScrollView
        contentContainerStyle={styles.screen}
        showsVerticalScrollIndicator={false}
      >
        <BackButton
          accent={theme.colors.dice.accent}
          onPress={() => router.back()}
        />

        <View style={styles.heading}>
          <Text style={[styles.eyebrow, { color: theme.colors.dice.accent }]}>
            {t("roulette.eyebrow")}
          </Text>
          <Text style={styles.title}>{t("roulette.title")}</Text>
          <Text style={styles.subtitle}>{t("roulette.subtitle")}</Text>
        </View>

        <View style={styles.stage}>
          <View style={styles.wheel}>
            <Roulette
              size={168}
              color={theme.colors.dice.accent}
              strokeColor={theme.colors.background}
            />
            <Animated.View style={[styles.spinningWheel, wheelStyle]}>
              <Svg width="100%" height="100%" viewBox="0 0 128 128">
                <Circle
                  cx={64}
                  cy={64}
                  r={61}
                  fill={theme.colors.background}
                  stroke={theme.colors.dice.accent}
                  strokeWidth={2}
                />
                {Array.from({ length: 8 }, (_, index) => (
                  <G key={index} transform={`rotate(${index * 45} 64 64)`}>
                    <Line
                      x1={64}
                      y1={4}
                      x2={64}
                      y2={124}
                      stroke={theme.colors.dice.accent}
                      strokeWidth={2}
                    />
                  </G>
                ))}
                <Circle
                  cx={64}
                  cy={64}
                  r={14}
                  fill={theme.colors.background}
                  stroke={theme.colors.dice.accent}
                  strokeWidth={2}
                />
              </Svg>
            </Animated.View>
          </View>
          <View accessibilityLiveRegion="polite" style={styles.results}>
            {spinning ? (
              <Text
                style={[styles.result, { color: theme.colors.dice.accent }]}
              >
                {t("roulette.spinning")}
              </Text>
            ) : result ? (
              result.map(({ listIndex, option }) => (
                <View key={listIndex} style={styles.resultBadge}>
                  <Ribbon
                    size={176}
                    color={theme.colors.dice.accent}
                    strokeColor={theme.colors.background}
                    style={styles.resultRibbon}
                  />
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.resultBadgeText,
                      {
                        color: theme.colors.background,
                      },
                    ]}
                  >
                    {option}
                  </Text>
                </View>
              ))
            ) : (
              <Text
                style={[styles.result, { color: theme.colors.dice.accent }]}
              >
                {t("roulette.waiting")}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.optionsSection}>
          <View style={styles.optionsHeading}>
            <Text style={styles.optionsLabel}>
              {t("roulette.optionsLabel")}
            </Text>
            {config.lists.length > 1 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("roulette.removeListAccessibility", {
                  number: config.activeListIndex + 1,
                })}
                disabled={spinning || !optionsLoaded}
                onPress={removeActiveList}
                style={({ pressed }) => [
                  styles.removeListButton,
                  { borderColor: theme.colors.dice.accent },
                  pressed && styles.buttonPressed,
                  (spinning || !optionsLoaded) && styles.buttonDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.removeListButtonText,
                    { color: theme.colors.dice.accent },
                  ]}
                >
                  {t("roulette.removeListButton")}
                </Text>
              </Pressable>
            )}
          </View>
          <ScrollView
            horizontal
            contentContainerStyle={styles.listSelector}
            showsHorizontalScrollIndicator={false}
          >
            {config.lists.map((_, index) => {
              const isSelected = index === config.activeListIndex;
              return (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={t("roulette.selectListAccessibility", {
                    number: index + 1,
                  })}
                  accessibilityState={{
                    selected: isSelected,
                    disabled: spinning || !optionsLoaded,
                  }}
                  disabled={spinning || !optionsLoaded}
                  onPress={() => selectList(index)}
                  style={({ pressed }) => [
                    styles.listTab,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.dice.accent
                        : theme.colors.background,
                      borderColor: theme.colors.dice.accent,
                    },
                    pressed && styles.buttonPressed,
                    (spinning || !optionsLoaded) && styles.buttonDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.listTabText,
                      {
                        color: isSelected
                          ? theme.colors.background
                          : theme.colors.dice.accent,
                      },
                    ]}
                  >
                    {t("roulette.listLabel", { number: index + 1 })}
                  </Text>
                </Pressable>
              );
            })}
            {config.lists.length < MAX_LISTS && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("roulette.addListAccessibility")}
                disabled={spinning || !optionsLoaded}
                onPress={addList}
                style={({ pressed }) => [
                  styles.addListButton,
                  { borderColor: theme.colors.dice.accent },
                  pressed && styles.buttonPressed,
                  (spinning || !optionsLoaded) && styles.buttonDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.addListButtonText,
                    { color: theme.colors.dice.accent },
                  ]}
                >
                  +
                </Text>
              </Pressable>
            )}
          </ScrollView>
          <ScrollView
            horizontal
            contentContainerStyle={styles.optionList}
            showsHorizontalScrollIndicator={false}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("roulette.addNameAccessibility")}
              disabled={spinning || !optionsLoaded}
              onPress={() => setAddNameVisible(true)}
              style={({ pressed }) => [
                styles.openAddButton,
                { backgroundColor: theme.colors.dice.accent },
                pressed && styles.buttonPressed,
                (spinning || !optionsLoaded) && styles.buttonDisabled,
              ]}
            >
              <Text style={styles.openAddButtonText}>+</Text>
            </Pressable>
            {options.map((option, index) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={t("roulette.removeName", {
                  name: option,
                })}
                accessibilityState={{ disabled: spinning || !optionsLoaded }}
                disabled={spinning || !optionsLoaded}
                onPress={() => removeName(option)}
                style={[
                  styles.optionChip,
                  { borderColor: theme.colors.dice.accent },
                  (spinning || !optionsLoaded) && styles.buttonDisabled,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    { color: theme.colors.dice.accent },
                  ]}
                >
                  {option} ×
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
              config.lists.length > 1
                ? "roulette.spinAllAccessibility"
                : "roulette.accessibility",
            )}
            disabled={spinning || !optionsLoaded || !hasOptions}
            onPress={spin}
            style={({ pressed }) => [
              styles.spinButton,
              {
                backgroundColor: theme.colors.dice.accent,
                shadowColor: theme.colors.dice.accent,
              },
              pressed && !spinning && optionsLoaded && styles.buttonPressed,
              (spinning || !optionsLoaded || !hasOptions) &&
                styles.buttonDisabled,
            ]}
          >
            <Text style={styles.spinButtonText}>
              {spinning
                ? t("roulette.spinning")
                : t(
                    config.lists.length > 1
                      ? "roulette.spinAllButton"
                      : "roulette.spinButton",
                  )}
            </Text>
          </Pressable>
          <Text style={styles.helper}>{t("roulette.helper")}</Text>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={closeAddName}
        transparent
        visible={addNameVisible}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <View
            style={[
              styles.addModal,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.dice.accent,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text
                style={[styles.modalTitle, { color: theme.colors.dice.accent }]}
              >
                {t("roulette.addNameTitle")}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("roulette.closeAddNameAccessibility")}
                onPress={closeAddName}
                style={[
                  styles.closeButton,
                  { borderColor: theme.colors.dice.accent },
                ]}
              >
                <Text
                  style={[
                    styles.closeButtonText,
                    { color: theme.colors.dice.accent },
                  ]}
                >
                  ×
                </Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel={t("roulette.nameInputAccessibility")}
              editable={!spinning}
              onChangeText={(name) => {
                setCustomName(name);
                setDuplicateName(false);
              }}
              onSubmitEditing={addName}
              placeholder={t("roulette.namePlaceholder")}
              placeholderTextColor={theme.colors.muted}
              returnKeyType="done"
              style={[
                styles.input,
                {
                  borderColor: theme.colors.dice.accent,
                  color: theme.colors.foreground,
                },
              ]}
              value={customName}
            />
            {duplicateName && (
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.inputHint, { color: theme.colors.dice.accent }]}
              >
                {t("roulette.duplicateName")}
              </Text>
            )}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                onPress={closeAddName}
                style={[
                  styles.cancelButton,
                  { borderColor: theme.colors.dice.accent },
                ]}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
                    { color: theme.colors.dice.accent },
                  ]}
                >
                  {t("roulette.cancelButton")}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("roulette.addNameAccessibility")}
                disabled={spinning || !optionsLoaded || !customName.trim()}
                onPress={addName}
                style={({ pressed }) => [
                  styles.addButton,
                  { backgroundColor: theme.colors.dice.accent },
                  pressed && styles.buttonPressed,
                  (!customName.trim() || spinning || !optionsLoaded) &&
                    styles.buttonDisabled,
                ]}
              >
                <Text style={styles.addButtonText}>
                  {t("roulette.addButton")}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenFrame>
  );
}

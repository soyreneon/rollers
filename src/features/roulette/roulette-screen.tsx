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
import { Roulette } from "@/icons";
import { useAppTheme } from "@/theme/use-app-theme";

import { styles } from "./roulette-screen.styles";

const DEFAULT_OPTIONS = Array.from({ length: 4 }, (_, number) =>
  String(number + 1),
);
const STORAGE_KEY = "rollers.roulette-options";

function chooseOption(options: string[]) {
  return options[Math.floor(Math.random() * options.length)];
}

function isOptionList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((option) => typeof option === "string" && option.trim() !== "")
  );
}

export default function RouletteScreen() {
  const t = useTranslation();
  const theme = useAppTheme();
  const rotation = useSharedValue(0);
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [customName, setCustomName] = useState("");
  const [duplicateName, setDuplicateName] = useState(false);
  const [addNameVisible, setAddNameVisible] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((savedOptions) => {
        if (!active) return;

        if (savedOptions !== null) {
          try {
            const parsed: unknown = JSON.parse(savedOptions);
            if (isOptionList(parsed)) {
              setOptions(parsed);
            } else {
              console.error("Saved roulette options have an invalid format.");
            }
          } catch (error) {
            console.error("Unable to parse saved roulette options.", error);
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

  const saveOptions = (nextOptions: string[]) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextOptions)).catch(
      (error: unknown) => {
        console.error("Unable to save roulette options.", error);
      },
    );
  };

  const finishSpin = useCallback((nextResult: string) => {
    setResult(nextResult);
    setSpinning(false);
  }, []);

  const spin = () => {
    if (spinning || options.length === 0) return;

    const nextResult = chooseOption(options);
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

    const nextOptions = [...options, name];
    setOptions(nextOptions);
    saveOptions(nextOptions);
    closeAddName();
  };

  const closeAddName = () => {
    setAddNameVisible(false);
    setCustomName("");
    setDuplicateName(false);
  };

  const removeName = (nameToRemove: string) => {
    const nextOptions = options.filter((option) => option !== nameToRemove);
    setOptions(nextOptions);
    saveOptions(nextOptions);
    if (result === nameToRemove) setResult(null);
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
              size={220}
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
                {Array.from({ length: 12 }, (_, index) => (
                  <G key={index} transform={`rotate(${index * 30} 64 64)`}>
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
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.result, { color: theme.colors.dice.accent }]}
          >
            {spinning
              ? t("roulette.spinning")
              : (result ?? t("roulette.waiting"))}
          </Text>
        </View>

        <View style={styles.optionsSection}>
          <Text style={styles.optionsLabel}>{t("roulette.optionsLabel")}</Text>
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
                accessibilityState={{ disabled: !optionsLoaded }}
                disabled={!optionsLoaded}
                onPress={() => removeName(option)}
                style={[
                  styles.optionChip,
                  { borderColor: theme.colors.dice.accent },
                  !optionsLoaded && styles.buttonDisabled,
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
            accessibilityLabel={t("roulette.accessibility")}
            disabled={spinning || !optionsLoaded}
            onPress={spin}
            style={({ pressed }) => [
              styles.spinButton,
              {
                backgroundColor: theme.colors.dice.accent,
                shadowColor: theme.colors.dice.accent,
              },
              pressed && !spinning && optionsLoaded && styles.buttonPressed,
              (spinning || !optionsLoaded) && styles.buttonDisabled,
            ]}
          >
            <Text style={styles.spinButtonText}>
              {spinning ? t("roulette.spinning") : t("roulette.spinButton")}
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

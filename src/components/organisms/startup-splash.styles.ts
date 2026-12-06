import { StyleSheet } from "react-native";

import { theme } from "@/theme";

export const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: theme.colors.background,
    zIndex: 10,
  },
  decoration: {
    position: "absolute",
  },
  decorationTopLeft: {
    left: "10%",
    top: "16%",
    transform: [{ rotate: "24deg" }],
  },
  decorationTopCenter: {
    left: "38%",
    top: "9%",
    transform: [{ rotate: "-35deg" }, { scaleX: -1 }],
  },
  decorationTopRight: {
    right: "12%",
    top: "17%",
    transform: [{ rotate: "52deg" }, { scaleX: -1 }],
  },
  decorationMiddleLeft: {
    left: "4%",
    top: "38%",
    transform: [{ rotate: "-48deg" }, { scaleX: -1 }],
  },
  decorationMiddleRight: {
    right: "5%",
    top: "45%",
    transform: [{ rotate: "68deg" }],
  },
  decorationBottomLeft: {
    left: "12%",
    top: "71%",
    transform: [{ rotate: "-22deg" }, { scaleX: -1 }],
  },
  decorationBottomCenter: {
    left: "37%",
    top: "84%",
    transform: [{ rotate: "38deg" }],
  },
  decorationBottomRight: {
    right: "11%",
    top: "77%",
    transform: [{ rotate: "-62deg" }, { scaleX: -1 }],
  },
  brand: {
    alignItems: "center",
    zIndex: 1,
  },
  title: {
    color: theme.colors.foreground,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 4,
    marginTop: 18,
  },
});

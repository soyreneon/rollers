import { StyleSheet } from "react-native";

import { theme } from "@/theme";

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  backgroundDecorations: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  backgroundDecoration: {
    position: "absolute",
  },
  decorationTopLeft: {
    left: -16,
    top: "16%",
    transform: [{ rotate: "24deg" }],
  },
  decorationTopRight: {
    right: -14,
    top: "25%",
    transform: [{ rotate: "-52deg" }, { scaleX: -1 }],
  },
  decorationMiddleLeft: {
    left: 148,
    top: "22%",
    transform: [{ rotate: "48deg" }, { scaleX: -1 }],
  },
  decorationMiddleRight: {
    right: 210,
    top: "89%",
    transform: [{ rotate: "-68deg" }],
  },
  decorationBottomLeft: {
    left: -12,
    top: "74%",
    transform: [{ rotate: "-22deg" }, { scaleX: -1 }],
  },
  decorationBottomRight: {
    right: -14,
    top: "86%",
    transform: [{ rotate: "62deg" }],
  },
  content: {
    flexGrow: 1,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 28,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  brandName: {
    color: theme.colors.foreground,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 3,
  },
  settingsButton: {
    marginLeft: "auto",
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  settingsIcon: {
    color: theme.colors.muted,
    fontSize: 17,
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
    alignContent: "center",
    height: "95%",
  },
  optionCard: {
    width: "48.5%",
    aspectRatio: 1,
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: theme.colors.surface,
    gap: 16,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  optionTitle: {
    color: theme.colors.foreground,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1.1,
    textAlign: "center",
  },
});

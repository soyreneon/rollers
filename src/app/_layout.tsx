import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppConfigProvider } from "@/config/app-config-provider";
import { StartupSplash } from "@/components/organisms/startup-splash";
import { screenOptions } from "@/styles/app/layout.styles";

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default function RootLayout() {
  return (
    <AppConfigProvider>
      <View style={styles.container}>
        <Stack screenOptions={screenOptions} />
        <StartupSplash />
      </View>
    </AppConfigProvider>
  );
}

import React, { useCallback, useEffect, useState } from "react";
import * as ExpoSplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { HomeScreen } from "./src/screens/HomeScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { WelcomeScreen } from "./src/screens/WelcomeScreen";
import { ThemeProvider } from "./src/theme";

ExpoSplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore on platforms or environments where native splash auto-hide is unsupported.
});

type AppStage = "splash" | "welcome" | "home";

export default function App(): React.ReactElement {
  const [stage, setStage] = useState<AppStage>("splash");

  useEffect(() => {
    ExpoSplashScreen.hideAsync().catch(() => {
      // Safe fallback if native splash is already hidden.
    });
  }, []);

  const handleSplashFinish = useCallback(() => {
    setStage("welcome");
  }, []);

  const handleGetStarted = useCallback(() => {
    setStage("home");
  }, []);

  const handleBackToWelcome = useCallback(() => {
    setStage("welcome");
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        {stage === "splash" ? (
          <SplashScreen onFinish={handleSplashFinish} />
        ) : stage === "welcome" ? (
          <WelcomeScreen onGetStarted={handleGetStarted} />
        ) : (
          <HomeScreen onBackToWelcome={handleBackToWelcome} />
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

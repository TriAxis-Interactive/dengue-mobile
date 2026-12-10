import React, { useCallback, useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import * as ExpoSplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BottomTabBar, type MainTab } from "./src/components/BottomTabBar";
import { CameraReportScreen } from "./src/screens/CameraReportScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ReportDetailScreen } from "./src/screens/ReportDetailScreen";
import { ReportHistoryScreen } from "./src/screens/ReportHistoryScreen";
import { SplashScreen } from "./src/screens/SplashScreen";
import { WelcomeScreen } from "./src/screens/WelcomeScreen";
import {
  flushOfflineQueue,
  getQueuedReports,
  removeQueuedReport,
  type QueuedReport,
} from "./src/services/offlineQueue";
import { ThemeProvider } from "./src/theme";
import type { Report } from "./src/types/contract";

ExpoSplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore on platforms or environments where native splash auto-hide is unsupported.
});

type AppStage = "splash" | "welcome" | "app";

export default function App(): React.ReactElement {
  const [stage, setStage] = useState<AppStage>("splash");
  const [activeTab, setActiveTab] = useState<MainTab>("home");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [queuedReports, setQueuedReports] = useState<QueuedReport[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    ExpoSplashScreen.hideAsync().catch(() => {
      // Safe fallback if native splash is already hidden.
    });
  }, []);

  const reloadQueue = useCallback(async () => {
    const items = await getQueuedReports();
    setQueuedReports(items);
  }, []);

  useEffect(() => {
    if (stage !== "app") {
      return;
    }
    let cancelled = false;
    void getQueuedReports().then((items) => {
      if (!cancelled) {
        setQueuedReports(items);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [stage]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (stage !== "app") {
          return false;
        }
        if (selectedReport) {
          setSelectedReport(null);
          return true;
        }
        if (activeTab !== "home") {
          setActiveTab("home");
          return true;
        }
        return false;
      },
    );

    return () => subscription.remove();
  }, [activeTab, selectedReport, stage]);

  const handleSplashFinish = useCallback(() => {
    setStage("welcome");
  }, []);

  const handleGetStarted = useCallback(() => {
    setStage("app");
  }, []);

  const handleSyncQueue = useCallback(async () => {
    if (syncingQueue) {
      return;
    }
    setSyncingQueue(true);
    try {
      const result = await flushOfflineQueue();
      setQueuedReports(result.failed);
      if (result.synced.length > 0) {
        setRefreshVersion((prev) => prev + 1);
      }
    } finally {
      setSyncingQueue(false);
    }
  }, [syncingQueue]);

  const handleRemoveQueued = useCallback(
    async (localId: string) => {
      await removeQueuedReport(localId);
      await reloadQueue();
    },
    [reloadQueue],
  );

  const handleReportCreated = useCallback((report: Report) => {
    setRefreshVersion((prev) => prev + 1);
    setSelectedReport(report);
  }, []);

  const handleReportQueued = useCallback(() => {
    void reloadQueue();
  }, [reloadQueue]);

  const handleReportUpdated = useCallback((updated: Report) => {
    setSelectedReport(updated);
    setRefreshVersion((prev) => prev + 1);
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        {stage === "splash" ? (
          <SplashScreen onFinish={handleSplashFinish} />
        ) : stage === "welcome" ? (
          <WelcomeScreen onGetStarted={handleGetStarted} />
        ) : selectedReport ? (
          <ReportDetailScreen
            report={selectedReport}
            onBack={() => setSelectedReport(null)}
            onReportUpdated={handleReportUpdated}
          />
        ) : (
          <View style={styles.appShell}>
            <View style={styles.screenArea}>
              {activeTab === "home" ? (
                <HomeScreen
                  onOpenCamera={() => setActiveTab("camera")}
                  onOpenHistory={() => setActiveTab("history")}
                  onSelectReport={setSelectedReport}
                  queuedCount={queuedReports.length}
                  onSyncQueue={handleSyncQueue}
                  syncingQueue={syncingQueue}
                  refreshVersion={refreshVersion}
                />
              ) : activeTab === "camera" ? (
                <CameraReportScreen
                  onReportCreated={handleReportCreated}
                  onReportQueued={handleReportQueued}
                  onOpenHistory={() => setActiveTab("history")}
                />
              ) : (
                <ReportHistoryScreen
                  onSelectReport={setSelectedReport}
                  onOpenCamera={() => setActiveTab("camera")}
                  queuedReports={queuedReports}
                  onSyncQueue={handleSyncQueue}
                  onRemoveQueued={handleRemoveQueued}
                  syncingQueue={syncingQueue}
                  refreshVersion={refreshVersion}
                />
              )}
            </View>

            <BottomTabBar
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              queuedCount={queuedReports.length}
            />
          </View>
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appShell: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
  },
});

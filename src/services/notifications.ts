import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permissionRequested = false;

async function ensurePermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }
    if (permissionRequested) {
      return false;
    }
    permissionRequested = true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

async function present(title: string, body: string): Promise<void> {
  if (!(await ensurePermission())) {
    return;
  }
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
  } catch {
    // Local notifications are best-effort on unsupported runtimes.
  }
}

export function notifyQueued(): Promise<void> {
  return present("Report queued", "The photo is saved on this device until the backend is reachable.");
}

export function notifySynced(count: number): Promise<void> {
  return present(
    "Reports synced",
    count === 1 ? "1 queued report uploaded." : `${count} queued reports uploaded.`,
  );
}

export function notifySyncFailed(count: number): Promise<void> {
  return present(
    "Sync failed",
    count === 1
      ? "1 queued report could not be uploaded."
      : `${count} queued reports could not be uploaded.`,
  );
}

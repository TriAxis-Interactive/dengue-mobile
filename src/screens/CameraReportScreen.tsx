import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "../components/Button";
import { CameraCapture } from "../components/CameraCapture";
import { DistrictPickerModal } from "../components/DistrictPickerModal";
import { ApiClientError, createReport } from "../services/api";
import { enqueueReport } from "../services/offlineQueue";
import { useTheme } from "../theme";
import {
  getDistrictLabel,
  type CreateReportInput,
  type DistrictCode,
  type Report,
} from "../types/contract";
import type { PreparedPhoto } from "../utils/image";

export interface CameraReportScreenProps {
  onReportCreated: (report: Report) => void;
  onReportQueued: () => void;
  onOpenHistory: () => void;
}

const MAX_NOTES_LENGTH = 2000;

/**
 * Citizen breeding-site photo capture and report submission screen.
 */
export function CameraReportScreen({
  onReportCreated,
  onReportQueued,
  onOpenHistory,
}: CameraReportScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();

  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [latitudeText, setLatitudeText] = useState("");
  const [longitudeText, setLongitudeText] = useState("");
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [districtCode, setDistrictCode] = useState<DistrictCode | null>(null);
  const [districtModalOpen, setDistrictModalOpen] = useState(false);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [queuedNotice, setQueuedNotice] = useState(false);

  const parsedLat = Number.parseFloat(latitudeText.trim());
  const parsedLon = Number.parseFloat(longitudeText.trim());
  const hasValidCoordinates =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLon) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLon >= -180 &&
    parsedLon <= 180;

  const handleDetectLocation = async () => {
    if (locating || submitting) {
      return;
    }
    setLocating(true);
    setLocationError(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationError(
          "Location permission was denied. Enable GPS or enter coordinates manually.",
        );
        setShowManualCoords(true);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLatitudeText(position.coords.latitude.toFixed(6));
      setLongitudeText(position.coords.longitude.toFixed(6));
      setAccuracyMeters(
        position.coords.accuracy !== null &&
          position.coords.accuracy !== undefined &&
          position.coords.accuracy >= 0
          ? Math.round(position.coords.accuracy)
          : null,
      );
    } catch {
      setLocationError(
        "Could not read GPS location. You can enter coordinates manually below.",
      );
      setShowManualCoords(true);
    } finally {
      setLocating(false);
    }
  };

  const resetForm = () => {
    setPhoto(null);
    setNotes("");
    setSubmitError(null);
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }
    setSubmitError(null);
    setQueuedNotice(false);

    if (!photo) {
      setSubmitError("Please take or choose a breeding-site photo first.");
      return;
    }

    if (!hasValidCoordinates) {
      setSubmitError(
        "Valid latitude (-90 to 90) and longitude (-180 to 180) are required.",
      );
      setShowManualCoords(true);
      return;
    }

    const payload: CreateReportInput = {
      latitude: parsedLat,
      longitude: parsedLon,
      accuracyMeters: accuracyMeters ?? undefined,
      districtCode: districtCode ?? undefined,
      notes: notes.trim() ? notes.trim() : undefined,
      capturedAt: photo.capturedAt || new Date().toISOString(),
      photo,
    };

    setSubmitting(true);
    try {
      const created = await createReport(payload);
      resetForm();
      onReportCreated(created);
    } catch (err) {
      if (err instanceof ApiClientError && err.isNetworkError) {
        await enqueueReport(payload, err.message);
        resetForm();
        setQueuedNotice(true);
        onReportQueued();
      } else if (err instanceof ApiClientError && err.status === 401) {
        setSubmitError(
          "Authentication is required by the backend (401). Sign in or provide a valid Bearer token when enabled.",
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Could not submit report. Please review your details and retry.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: layout.screenPaddingHorizontal,
              paddingTop: spacing.md,
              paddingBottom: spacing.xxl,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.container, { maxWidth: layout.maxContentWidth }]}
          >
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              Report breeding site
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, marginTop: spacing.xxs },
              ]}
            >
              Reports are uploaded to the public health backend for review and
              automated image analysis.
            </Text>

            {queuedNotice ? (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warning,
                    borderRadius: radii.lg,
                    padding: spacing.md,
                    marginTop: spacing.md,
                  },
                ]}
              >
                <Text
                  style={[typography.bodyMedium, { color: colors.warning }]}
                >
                  Saved to offline queue
                </Text>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.xxs },
                  ]}
                >
                  The backend could not be reached. Your report is safely queued
                  and can be synced from History when back online.
                </Text>
                <Button
                  title="Open History"
                  variant="secondary"
                  onPress={onOpenHistory}
                  fullWidth
                  style={{ marginTop: spacing.sm }}
                />
              </View>
            ) : null}

            {/* Photo capture */}
            <View style={{ marginTop: spacing.lg }}>
              <CameraCapture
                photo={photo}
                onPhotoChange={setPhoto}
                disabled={submitting}
              />
            </View>

            {/* Location card */}
            <View
              style={[
                styles.card,
                shadows.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.lg,
                  padding: spacing.lg,
                  marginTop: spacing.md,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Site location
                </Text>
                <View
                  style={[
                    styles.pill,
                    {
                      backgroundColor: colors.primarySoft,
                      borderRadius: radii.pill,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xxs,
                    },
                  ]}
                >
                  <Text
                    style={[typography.caption, { color: colors.primaryDark }]}
                  >
                    Required
                  </Text>
                </View>
              </View>

              {hasValidCoordinates ? (
                <View
                  style={[
                    styles.coordSummary,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primaryBorder,
                      borderRadius: radii.md,
                      padding: spacing.sm,
                      marginTop: spacing.sm,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.bodyMedium,
                      { color: colors.primaryDark },
                    ]}
                  >
                    {parsedLat.toFixed(5)}, {parsedLon.toFixed(5)}
                  </Text>
                  {accuracyMeters !== null ? (
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary, marginTop: 2 },
                      ]}
                    >
                      GPS accuracy: ±{accuracyMeters} m
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, marginTop: spacing.xs },
                  ]}
                >
                  Attach GPS coordinates or enter latitude and longitude.
                </Text>
              )}

              <Button
                title={locating ? "Detecting GPS..." : "Detect GPS Location"}
                variant="secondary"
                onPress={() => void handleDetectLocation()}
                disabled={locating || submitting}
                fullWidth
                style={{ marginTop: spacing.md }}
              />

              <Button
                title={
                  showManualCoords
                    ? "Hide manual coordinates"
                    : "Enter coordinates manually"
                }
                variant="ghost"
                onPress={() => setShowManualCoords((prev) => !prev)}
                fullWidth
                style={{ marginTop: spacing.xs }}
              />

              {showManualCoords ? (
                <View
                  style={[
                    styles.coordInputs,
                    { marginTop: spacing.sm, gap: spacing.sm },
                  ]}
                >
                  <View style={styles.flex}>
                    <Text
                      style={[
                        typography.label,
                        { color: colors.textSecondary, marginBottom: 4 },
                      ]}
                    >
                      Latitude
                    </Text>
                    <TextInput
                      value={latitudeText}
                      onChangeText={(text) => {
                        setLatitudeText(text);
                        setAccuracyMeters(null);
                      }}
                      placeholder="e.g. 6.9271"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numbers-and-punctuation"
                      style={[
                        typography.body,
                        styles.input,
                        {
                          minHeight: layout.minTouchTarget,
                          borderColor: colors.borderStrong,
                          borderRadius: radii.md,
                          backgroundColor: colors.background,
                          color: colors.textPrimary,
                          paddingHorizontal: spacing.sm,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.flex}>
                    <Text
                      style={[
                        typography.label,
                        { color: colors.textSecondary, marginBottom: 4 },
                      ]}
                    >
                      Longitude
                    </Text>
                    <TextInput
                      value={longitudeText}
                      onChangeText={(text) => {
                        setLongitudeText(text);
                        setAccuracyMeters(null);
                      }}
                      placeholder="e.g. 79.8612"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numbers-and-punctuation"
                      style={[
                        typography.body,
                        styles.input,
                        {
                          minHeight: layout.minTouchTarget,
                          borderColor: colors.borderStrong,
                          borderRadius: radii.md,
                          backgroundColor: colors.background,
                          color: colors.textPrimary,
                          paddingHorizontal: spacing.sm,
                        },
                      ]}
                    />
                  </View>
                </View>
              ) : null}

              {locationError ? (
                <Text
                  style={[
                    typography.caption,
                    { color: colors.warning, marginTop: spacing.sm },
                  ]}
                >
                  {locationError}
                </Text>
              ) : null}
            </View>

            {/* District & Notes card */}
            <View
              style={[
                styles.card,
                shadows.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.lg,
                  padding: spacing.lg,
                  marginTop: spacing.md,
                },
              ]}
            >
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                Additional details
              </Text>

              <Text
                style={[
                  typography.label,
                  {
                    color: colors.textSecondary,
                    marginTop: spacing.md,
                    marginBottom: spacing.xxs + 2,
                  },
                ]}
              >
                District (optional)
              </Text>

              <Pressable
                onPress={() => setDistrictModalOpen(true)}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityLabel="Select administrative district"
                style={({ pressed }) => [
                  styles.selectorRow,
                  {
                    minHeight: layout.minTouchTarget,
                    borderColor: colors.borderStrong,
                    borderRadius: radii.md,
                    backgroundColor: colors.background,
                    paddingHorizontal: spacing.md,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    {
                      color: districtCode
                        ? colors.textPrimary
                        : colors.textMuted,
                    },
                  ]}
                >
                  {districtCode
                    ? getDistrictLabel(districtCode)
                    : "Choose district (optional)"}
                </Text>
                <Text style={[typography.label, { color: colors.primary }]}>
                  Select
                </Text>
              </Pressable>

              <View
                style={[
                  styles.rowBetween,
                  { marginTop: spacing.md, marginBottom: spacing.xxs + 2 },
                ]}
              >
                <Text
                  style={[typography.label, { color: colors.textSecondary }]}
                >
                  Notes (optional)
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {notes.length}/{MAX_NOTES_LENGTH}
                </Text>
              </View>

              <TextInput
                value={notes}
                onChangeText={setNotes}
                maxLength={MAX_NOTES_LENGTH}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholder="Describe the container, water source, or landmark..."
                placeholderTextColor={colors.textMuted}
                editable={!submitting}
                style={[
                  typography.body,
                  styles.notesInput,
                  {
                    borderColor: colors.borderStrong,
                    borderRadius: radii.md,
                    backgroundColor: colors.background,
                    color: colors.textPrimary,
                    padding: spacing.sm,
                  },
                ]}
              />
            </View>

            {submitError ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderRadius: radii.md,
                    padding: spacing.md,
                    marginTop: spacing.md,
                  },
                ]}
              >
                <Text style={[typography.body, { color: colors.danger }]}>
                  {submitError}
                </Text>
              </View>
            ) : null}

            <View style={{ marginTop: spacing.lg }}>
              <Button
                title={submitting ? "Submitting Report..." : "Submit Report"}
                onPress={() => void handleSubmit()}
                disabled={submitting}
                fullWidth
                testID="submit-report-button"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <DistrictPickerModal
        visible={districtModalOpen}
        selectedCode={districtCode}
        onSelect={setDistrictCode}
        onClose={() => setDistrictModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
  },
  container: {
    width: "100%",
  },
  card: {
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pill: {},
  coordSummary: {
    borderWidth: 1,
  },
  coordInputs: {
    flexDirection: "row",
  },
  input: {
    borderWidth: 1,
  },
  selectorRow: {
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  notesInput: {
    borderWidth: 1,
    minHeight: 96,
  },
  errorBox: {},
});

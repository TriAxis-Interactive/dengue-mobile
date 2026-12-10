import React, { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import Svg, { Circle, Path } from "react-native-svg";

import { useTheme } from "../theme";
import { prepareReportPhoto, type PreparedPhoto } from "../utils/image";
import { Button } from "./Button";

export interface CameraCaptureProps {
  photo: PreparedPhoto | null;
  onPhotoChange: (photo: PreparedPhoto | null) => void;
  disabled?: boolean;
}

function CameraVectorIcon({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24">
      <Path
        d="M4 7.5C4 6.4 4.9 5.5 6 5.5H8.2L9.6 3.8C9.9 3.4 10.4 3.2 10.9 3.2H13.1C13.6 3.2 14.1 3.4 14.4 3.8L15.8 5.5H18C19.1 5.5 20 6.4 20 7.5V17.5C20 18.6 19.1 19.5 18 19.5H6C4.9 19.5 4 18.6 4 17.5V7.5Z"
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
      <Circle
        cx={12}
        cy={12.5}
        r={3.2}
        fill="none"
        stroke={color}
        strokeWidth={1.9}
      />
    </Svg>
  );
}

/**
 * Reusable camera and gallery capture card for citizen breeding-site reports.
 */
export function CameraCapture({
  photo,
  onPhotoChange,
  disabled = false,
}: CameraCaptureProps): React.ReactElement {
  const { colors, radii, shadows, spacing, typography } = useTheme();
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    setProcessing(true);
    try {
      const prepared = await prepareReportPhoto(asset.uri, {
        originalWidth: asset.width,
        originalHeight: asset.height,
      });
      onPhotoChange(prepared);
      setErrorMessage(null);
    } catch {
      setErrorMessage(
        "Could not prepare the selected photo. Please try again.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleTakePhoto = async () => {
    if (disabled || processing) {
      return;
    }
    setErrorMessage(null);

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage(
          "Camera permission is required to capture a breeding-site photo.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets.length > 0) {
        await handleAsset(result.assets[0]);
      }
    } catch {
      setErrorMessage(
        "Camera is unavailable on this device. Try choosing a photo from your library.",
      );
    }
  };

  const handlePickFromLibrary = async () => {
    if (disabled || processing) {
      return;
    }
    setErrorMessage(null);

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage(
          "Photo library permission is required to select an image.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets.length > 0) {
        await handleAsset(result.assets[0]);
      }
    } catch {
      setErrorMessage("Could not open photo library. Please try again.");
    }
  };

  return (
    <View
      style={[
        styles.card,
        shadows.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
          padding: spacing.lg,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[typography.h3, { color: colors.textPrimary }]}>
          Breeding-site photo
        </Text>
        <View
          style={[
            styles.requiredPill,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radii.pill,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.primaryDark }]}>
            Required
          </Text>
        </View>
      </View>

      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, marginTop: spacing.xxs },
        ]}
      >
        Capture clear standing water, containers, drains, or tires in good
        lighting.
      </Text>

      {processing ? (
        <View
          style={[
            styles.loadingBox,
            {
              backgroundColor: colors.surfaceMuted,
              borderRadius: radii.md,
              marginTop: spacing.md,
              padding: spacing.xl,
            },
          ]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
          <Text
            style={[
              typography.bodyMedium,
              { color: colors.textSecondary, marginTop: spacing.sm },
            ]}
          >
            Optimizing photo for upload...
          </Text>
        </View>
      ) : photo ? (
        <View style={{ marginTop: spacing.md }}>
          <View
            style={[
              styles.previewWrapper,
              {
                borderRadius: radii.md,
                borderColor: colors.border,
                backgroundColor: colors.surfaceMuted,
              },
            ]}
          >
            <Image
              source={{ uri: photo.uri }}
              style={styles.previewImage}
              resizeMode="cover"
              accessibilityLabel="Captured breeding-site photo preview"
            />
            {photo.width && photo.height ? (
              <View
                style={[
                  styles.dimensionBadge,
                  {
                    backgroundColor: "rgba(16, 42, 38, 0.78)",
                    borderRadius: radii.pill,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.xxs,
                  },
                ]}
              >
                <Text
                  style={[typography.caption, { color: colors.textOnPrimary }]}
                >
                  {photo.width} × {photo.height}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.actionRow,
              { marginTop: spacing.md, gap: spacing.xs },
            ]}
          >
            <View style={styles.flexButton}>
              <Button
                title="Retake"
                variant="secondary"
                onPress={handleTakePhoto}
                disabled={disabled}
                fullWidth
              />
            </View>
            <View style={styles.flexButton}>
              <Button
                title="Gallery"
                variant="secondary"
                onPress={handlePickFromLibrary}
                disabled={disabled}
                fullWidth
              />
            </View>
          </View>

          <Button
            title="Remove Photo"
            variant="ghost"
            onPress={() => onPhotoChange(null)}
            disabled={disabled}
            fullWidth
            style={{ marginTop: spacing.xs }}
          />
        </View>
      ) : (
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: colors.background,
              borderColor: colors.primaryBorder,
              borderRadius: radii.md,
              padding: spacing.lg,
              marginTop: spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.pill,
              },
            ]}
          >
            <CameraVectorIcon color={colors.primary} />
          </View>

          <Text
            style={[
              typography.bodyMedium,
              {
                color: colors.textPrimary,
                marginTop: spacing.sm,
                textAlign: "center",
              },
            ]}
          >
            No photo selected yet
          </Text>
          <Text
            style={[
              typography.caption,
              {
                color: colors.textMuted,
                marginTop: spacing.xxs,
                textAlign: "center",
              },
            ]}
          >
            Photos are resized on-device and sent securely through the backend.
          </Text>

          <View
            style={[
              styles.emptyButtons,
              { marginTop: spacing.md, gap: spacing.xs },
            ]}
          >
            <Button
              title="Take Photo"
              onPress={handleTakePhoto}
              disabled={disabled}
              fullWidth
            />
            <Button
              title="Choose from Gallery"
              variant="secondary"
              onPress={handlePickFromLibrary}
              disabled={disabled}
              fullWidth
            />
          </View>
        </View>
      )}

      {errorMessage ? (
        <View
          style={[
            styles.errorBox,
            {
              backgroundColor: colors.dangerSoft,
              borderRadius: radii.sm,
              padding: spacing.sm,
              marginTop: spacing.md,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.danger }]}>
            {errorMessage}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  requiredPill: {},
  loadingBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  previewWrapper: {
    width: "100%",
    height: 220,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  dimensionBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
  },
  actionRow: {
    flexDirection: "row",
  },
  flexButton: {
    flex: 1,
  },
  emptyBox: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
  },
  iconCircle: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyButtons: {
    width: "100%",
  },
  errorBox: {},
});

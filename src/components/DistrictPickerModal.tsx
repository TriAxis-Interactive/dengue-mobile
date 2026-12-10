import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTheme } from "../theme";
import {
  DISTRICTS,
  type DistrictCode,
  type DistrictInfo,
} from "../types/contract";
import { Button } from "./Button";

export interface DistrictPickerModalProps {
  visible: boolean;
  selectedCode: DistrictCode | null;
  onSelect: (code: DistrictCode | null) => void;
  onClose: () => void;
}

/**
 * Searchable modal selector for Sri Lanka's 25 administrative districts (v0.1.0).
 */
export function DistrictPickerModal({
  visible,
  selectedCode,
  onSelect,
  onClose,
}: DistrictPickerModalProps): React.ReactElement {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const [query, setQuery] = useState("");

  const filteredDistricts = useMemo<readonly DistrictInfo[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return DISTRICTS;
    }
    return DISTRICTS.filter(
      (d) =>
        d.name.toLowerCase().includes(term) ||
        d.province.toLowerCase().includes(term) ||
        d.code.toLowerCase().includes(term),
    );
  }, [query]);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const handleChoose = (code: DistrictCode | null) => {
    setQuery("");
    onSelect(code);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
      >
        <View
          style={[
            styles.container,
            {
              maxWidth: layout.maxContentWidth,
              paddingHorizontal: layout.screenPaddingHorizontal,
              paddingTop: spacing.md,
              paddingBottom: spacing.md,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              Select district
            </Text>
            <Button
              title="Close"
              variant="ghost"
              onPress={handleClose}
              accessibilityLabel="Close district picker"
            />
          </View>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by district, province, or code (e.g. COL)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              typography.body,
              styles.searchInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderRadius: radii.md,
                color: colors.textPrimary,
                paddingHorizontal: spacing.md,
                marginTop: spacing.sm,
                minHeight: layout.minTouchTarget,
              },
            ]}
          />

          {selectedCode ? (
            <Button
              title="Clear district selection"
              variant="secondary"
              onPress={() => handleChoose(null)}
              fullWidth
              style={{ marginTop: spacing.sm }}
            />
          ) : null}

          <FlatList
            data={filteredDistricts}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingVertical: spacing.md }}
            ItemSeparatorComponent={() => (
              <View style={{ height: spacing.xs }} />
            )}
            renderItem={({ item }) => {
              const isSelected = item.code === selectedCode;
              return (
                <Pressable
                  onPress={() => handleChoose(item.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.itemRow,
                    {
                      minHeight: layout.minTouchTarget + 8,
                      backgroundColor: isSelected
                        ? colors.primarySoft
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderRadius: radii.md,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={styles.itemText}>
                    <Text
                      style={[
                        typography.bodyMedium,
                        {
                          color: isSelected
                            ? colors.primaryDark
                            : colors.textPrimary,
                        },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {item.province} Province
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.codePill,
                      {
                        backgroundColor: isSelected
                          ? colors.primary
                          : colors.surfaceMuted,
                        borderRadius: radii.pill,
                        paddingHorizontal: spacing.sm,
                        paddingVertical: 4,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.label,
                        {
                          color: isSelected
                            ? colors.textOnPrimary
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {item.code}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text
                style={[
                  typography.body,
                  {
                    color: colors.textMuted,
                    textAlign: "center",
                    marginTop: spacing.xl,
                  },
                ]}
              >
                No matching districts found.
              </Text>
            }
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: "center",
  },
  container: {
    width: "100%",
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  searchInput: {
    borderWidth: 1,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
  },
  itemText: {
    flex: 1,
  },
  codePill: {},
});

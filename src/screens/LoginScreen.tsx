import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/Button";
import { ApiClientError } from "../services/api";
import { login } from "../services/auth";
import { useTheme } from "../theme";

export interface LoginScreenProps {
  onLoggedIn: () => void;
}

export function LoginScreen({ onLoggedIn }: LoginScreenProps): React.ReactElement {
  const { colors, layout, radii, shadows, spacing, typography } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      onLoggedIn();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to sign in.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { padding: spacing.lg, maxWidth: layout.maxContentWidth },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <BrandMark />
          <Text
            style={[
              typography.h2,
              { color: colors.textPrimary, marginTop: spacing.lg },
            ]}
          >
            Sign in to report
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, marginTop: spacing.xs },
            ]}
          >
            Use your citizen account. Reports and alerts stay on the Dengue
            Watch backend.
          </Text>

          <View
            style={[
              styles.card,
              shadows.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.lg,
                padding: spacing.lg,
                marginTop: spacing.lg,
              },
            ]}
          >
            <Text style={[typography.label, { color: colors.textSecondary }]}>
              Username
            </Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="citizen"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Username"
              style={[
                styles.input,
                typography.body,
                {
                  color: colors.textPrimary,
                  borderColor: colors.borderStrong,
                  borderRadius: radii.md,
                  marginTop: spacing.xs,
                  backgroundColor: colors.background,
                },
              ]}
            />

            <Text
              style={[
                typography.label,
                { color: colors.textSecondary, marginTop: spacing.md },
              ]}
            >
              Password
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Password"
              style={[
                styles.input,
                typography.body,
                {
                  color: colors.textPrimary,
                  borderColor: colors.borderStrong,
                  borderRadius: radii.md,
                  marginTop: spacing.xs,
                  backgroundColor: colors.background,
                },
              ]}
            />

            {error ? (
              <Text
                style={[
                  typography.body,
                  { color: colors.danger, marginTop: spacing.md },
                ]}
              >
                {error}
              </Text>
            ) : null}

            <Button
              title={submitting ? "Signing in..." : "Sign in"}
              onPress={() => void handleSubmit()}
              disabled={submitting || !username.trim() || !password}
              fullWidth
              style={{ marginTop: spacing.lg }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    width: "100%",
    alignSelf: "center",
    justifyContent: "center",
  },
  card: { borderWidth: 1 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
});

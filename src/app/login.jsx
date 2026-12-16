import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import AppButton from "../components/AppButton";
import AppScreen from "../components/AppScreen";
import AppTextInput from "../components/AppTextInput";
import BackBar from "../components/BackBar";
import Brand from "../components/Brand";
import FeedbackBanner from "../components/FeedbackBanner";
import { colors } from "../constants/theme";
import { useApp } from "../context/AppContext";
import { getFieldErrors, loginSchema } from "../utils/validation";

export default function LoginScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { signIn } = useApp();

    async function handleLogin() {
        if (isSubmitting) return;
        setError("");
        const parsed = loginSchema.safeParse({ email, password });
        if (!parsed.success) {
            setErrors(getFieldErrors(parsed.error));
            return;
        }
        setErrors({});
        setIsSubmitting(true);
        try {
            const result = await signIn(parsed.data.email, parsed.data.password);
            if (result.success) {
                setPassword("");
                router.replace("/today");
            } else {
                setErrors(result.errors || {});
                setError(result.error || "Sign in failed. Check your email and password.");
            }
        } catch {
            setError("Sign in failed. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AppScreen>
            <BackBar
                onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                right={<Brand compact />}
            />
            <Text style={styles.eyebrow}>Your practice account</Text>
            <Text accessibilityRole="header" style={styles.heading}>
                Sign in
            </Text>
            <Text style={styles.description}>
                Sign in to open your saved exercises and progress.
            </Text>
            <View style={styles.form}>
                <AppTextInput
                    label="Email address"
                    value={email}
                    onChangeText={(value) => {
                        setEmail(value);
                        setErrors((current) => ({ ...current, email: "" }));
                        setError("");
                    }}
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    placeholder="Enter your email"
                    editable={!isSubmitting}
                    error={errors.email}
                />
                <AppTextInput
                    label="Password"
                    value={password}
                    onChangeText={(value) => {
                        setPassword(value);
                        setErrors((current) => ({ ...current, password: "" }));
                        setError("");
                    }}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry
                    placeholder="Enter your password"
                    editable={!isSubmitting}
                    error={errors.password}
                    onSubmitEditing={handleLogin}
                />
                {!!error && (
                    <FeedbackBanner type="error" message={error} onDismiss={() => setError("")} />
                )}
                <AppButton
                    text="Sign in"
                    icon="arrow-forward"
                    onPress={handleLogin}
                    loading={isSubmitting}
                />
            </View>
            <View style={styles.accountLink}>
                <Text style={styles.accountText}>Need an account?</Text>
                <AppButton
                    text="Create account"
                    variant="ghost"
                    disabled={isSubmitting}
                    onPress={() => router.replace("/register")}
                />
            </View>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    eyebrow: {
        color: colors.primary,
        fontSize: 13,
        fontWeight: "600",
        marginTop: 24,
        marginBottom: 10,
    },
    heading: {
        fontSize: 32,
        fontWeight: "700",
        letterSpacing: -0.8,
        lineHeight: 39,
        color: colors.text,
        marginBottom: 10,
    },
    description: { fontSize: 16, lineHeight: 24, color: colors.muted, marginBottom: 28 },
    form: {
        gap: 6,
        padding: 20,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    accountLink: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        marginTop: 18,
    },
    accountText: { fontSize: 14, color: colors.muted },
});

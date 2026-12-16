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
import { getFieldErrors, registerSchema } from "../utils/validation";

export default function RegisterScreen() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { signUp } = useApp();

    async function handleRegister() {
        if (isSubmitting) return;
        setError("");
        const parsed = registerSchema.safeParse({ name, email, password });
        if (!parsed.success) {
            setErrors(getFieldErrors(parsed.error));
            return;
        }
        setErrors({});
        setIsSubmitting(true);
        try {
            const result = await signUp(parsed.data.name, parsed.data.email, parsed.data.password);
            if (result.success) {
                setPassword("");
                router.replace("/today");
            } else {
                setErrors(result.errors || {});
                setError(result.error || "Creating your account failed. Please try again.");
            }
        } catch {
            setError("Creating your account failed. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    }

    function changeField(field, value) {
        if (field === "name") setName(value);
        if (field === "email") setEmail(value);
        if (field === "password") setPassword(value);
        setErrors((current) => ({ ...current, [field]: "" }));
        setError("");
    }

    return (
        <AppScreen>
            <BackBar
                onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                right={<Brand compact />}
            />
            <Text style={styles.eyebrow}>Your practice account</Text>
            <Text accessibilityRole="header" style={styles.heading}>
                Create account
            </Text>
            <Text style={styles.description}>Keep your exercises and progress in one account.</Text>
            <View style={styles.form}>
                <AppTextInput
                    label="Name"
                    value={name}
                    onChangeText={(value) => changeField("name", value)}
                    autoComplete="name"
                    autoCapitalize="words"
                    placeholder="Enter your name"
                    editable={!isSubmitting}
                    error={errors.name}
                />
                <AppTextInput
                    label="Email address"
                    value={email}
                    onChangeText={(value) => changeField("email", value)}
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
                    onChangeText={(value) => changeField("password", value)}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry
                    placeholder="Use at least 8 characters"
                    editable={!isSubmitting}
                    error={errors.password}
                    onSubmitEditing={handleRegister}
                />
                {!!error && (
                    <FeedbackBanner type="error" message={error} onDismiss={() => setError("")} />
                )}
                <AppButton
                    text="Create account"
                    icon="arrow-forward"
                    onPress={handleRegister}
                    loading={isSubmitting}
                />
            </View>
            <View style={styles.accountLink}>
                <Text style={styles.accountText}>Already have an account?</Text>
                <AppButton
                    text="Sign in"
                    variant="ghost"
                    disabled={isSubmitting}
                    onPress={() => router.replace("/login")}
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
        marginTop: 20,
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
    description: { fontSize: 16, lineHeight: 24, color: colors.muted, marginBottom: 24 },
    form: {
        gap: 4,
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
        marginTop: 16,
    },
    accountText: { fontSize: 14, color: colors.muted },
});

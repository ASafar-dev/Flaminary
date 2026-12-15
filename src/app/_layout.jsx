import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import AppScreen from "../components/AppScreen";
import Brand from "../components/Brand";
import { colors } from "../constants/theme";
import { AppProvider, useApp } from "../context/AppContext";

function Navigation() {
    const { signedIn, isBootstrapping } = useApp();

    if (isBootstrapping) {
        return (
            <AppScreen centered>
                <Brand />
                <ActivityIndicator color={colors.primary} size="large" style={styles.loader} />
                <Text style={styles.loadingText}>Restoring your account...</Text>
            </AppScreen>
        );
    }

    return (
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.background }}>
            <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="index" />
                <Stack.Screen name="login" />
                <Stack.Screen name="register" />
            </Stack.Protected>
            <Stack.Protected guard={signedIn}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="challenge/[id]" />
                <Stack.Screen name="editor" />
            </Stack.Protected>
        </Stack>
    );
}

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <AppProvider>
                <StatusBar style="dark" />
                <Navigation />
            </AppProvider>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    background: { backgroundColor: colors.background },
    loader: { marginTop: 40, marginBottom: 20 },
    loadingText: { color: colors.muted, textAlign: "center", fontSize: 15 },
});

import { router } from "expo-router";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { StyleSheet, Text, View } from "react-native";
import AppButton from "../components/AppButton";
import AppScreen from "../components/AppScreen";
import Brand from "../components/Brand";
import BeatStrip from "../components/BeatStrip";
import FeedbackBanner from "../components/FeedbackBanner";
import { colors } from "../constants/theme";
import { useApp } from "../context/AppContext";

export default function WelcomeScreen() {
    const { operationError, clearOperationError } = useApp();
    return (
        <AppScreen contentStyle={styles.page}>
            <View style={styles.brand}>
                <Brand />
            </View>
            <Text accessibilityRole="header" style={styles.heading}>
                My drum practice
            </Text>
            <Text style={styles.description}>
                Create exercises for your kit, practise with limits, and keep a record of your
                progress.
            </Text>
            <View style={styles.card}>
                <BeatStrip count={4} tone="dark" style={styles.beats} />
                <View style={styles.feature}>
                    <View style={styles.featureIcon}>
                        <Ionicons
                            name="musical-notes-outline"
                            size={23}
                            color={colors.beat}
                            accessible={false}
                        />
                    </View>
                    <View style={styles.featureCopy}>
                        <Text style={styles.title}>Daily challenge</Text>
                        <Text style={styles.body}>One exercise from your collection each day.</Text>
                    </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.feature}>
                    <View style={styles.featureIcon}>
                        <Ionicons
                            name="albums-outline"
                            size={23}
                            color={colors.beat}
                            accessible={false}
                        />
                    </View>
                    <View style={styles.featureCopy}>
                        <Text style={styles.title}>My challenges</Text>
                        <Text style={styles.body}>
                            Choose the kit pieces, tempo, and time for your practice.
                        </Text>
                    </View>
                </View>
            </View>
            {!!operationError && (
                <FeedbackBanner message={operationError} onDismiss={clearOperationError} />
            )}
            <View style={styles.actions}>
                <AppButton
                    text="Sign in"
                    icon="arrow-forward"
                    onPress={() => router.push("/login")}
                />
                <AppButton
                    text="Create account"
                    variant="secondary"
                    onPress={() => router.push("/register")}
                />
            </View>
            <Text style={styles.storage}>
                Your challenges and progress are saved to your account.
            </Text>
        </AppScreen>
    );
}
const styles = StyleSheet.create({
    page: { justifyContent: "center" },
    brand: { marginBottom: 32 },
    heading: {
        fontSize: 32,
        fontWeight: "700",
        letterSpacing: -0.9,
        lineHeight: 39,
        color: colors.text,
        marginBottom: 12,
    },
    description: { fontSize: 16, lineHeight: 25, color: colors.muted, marginBottom: 28 },
    card: {
        backgroundColor: colors.ink,
        borderRadius: 18,
        padding: 22,
        marginBottom: 28,
    },
    beats: { marginBottom: 22 },
    feature: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
    featureIcon: { width: 28, paddingTop: 3 },
    featureCopy: { flex: 1 },
    title: { fontSize: 17, fontWeight: "600", color: colors.onInk, marginBottom: 5 },
    body: { fontSize: 14, lineHeight: 22, color: colors.inkMuted },
    divider: { height: 1, backgroundColor: "#4A4139", marginVertical: 20 },
    actions: { gap: 10 },
    storage: {
        fontSize: 13,
        lineHeight: 20,
        color: colors.muted,
        marginTop: 20,
        textAlign: "center",
    },
});

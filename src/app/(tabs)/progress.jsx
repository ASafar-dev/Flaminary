import { Ionicons } from "@react-native-vector-icons/ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/AppButton";
import AppScreen from "../../components/AppScreen";
import ChallengeCard from "../../components/ChallengeCard";
import EmptyState from "../../components/EmptyState";
import FeedbackBanner from "../../components/FeedbackBanner";
import { colors } from "../../constants/theme";
import { useApp } from "../../context/AppContext.jsx";

export default function ProgressScreen() {
    const {
        user,
        challenges,
        signOut,
        isLoading,
        loadError,
        retryLoad,
        operationError,
        clearOperationError,
    } = useApp();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const completedChallenges = challenges
        .filter((challenge) => challenge.completedAt)
        .sort((first, second) => new Date(second.completedAt) - new Date(first.completedAt));
    const practiceMinutes = completedChallenges.reduce(
        (total, challenge) => total + challenge.minutes,
        0,
    );
    const myChallengeCount = challenges.length;

    function openChallenge(challenge) {
        router.push({ pathname: "/challenge/[id]", params: { id: challenge.id } });
    }

    async function handleLogout() {
        if (isSigningOut) return;
        setLogoutError("");
        setIsSigningOut(true);
        try {
            const result = await signOut();
            if (result?.success === false) {
                setLogoutError(result.error || "Signing out failed. Try again.");
            } else {
                router.replace("/login");
            }
        } catch {
            setLogoutError("Signing out failed. Try again.");
        } finally {
            setIsSigningOut(false);
        }
    }

    return (
        <AppScreen>
            <View style={styles.headingRow}>
                <Text accessibilityRole="header" style={styles.heading}>
                    My progress
                </Text>
                <AppButton
                    text="Log out"
                    variant="ghost"
                    onPress={handleLogout}
                    loading={isSigningOut}
                    style={styles.logout}
                />
            </View>
            <View style={styles.account}>
                <View style={styles.accountIcon}>
                    <Ionicons
                        name="person-outline"
                        size={23}
                        color={colors.primary}
                        accessible={false}
                        importantForAccessibility="no"
                    />
                </View>
                <View style={styles.accountDetails}>
                    <Text style={styles.accountName}>{user?.name || "My account"}</Text>
                    {!!user?.email && (
                        <Text selectable style={styles.accountEmail}>
                            {user.email}
                        </Text>
                    )}
                </View>
            </View>
            {!!logoutError && (
                <FeedbackBanner
                    message={logoutError}
                    type="error"
                    onDismiss={() => setLogoutError("")}
                />
            )}
            {!!operationError && (
                <FeedbackBanner
                    message={operationError}
                    type="error"
                    onDismiss={clearOperationError}
                />
            )}

            {isLoading ? (
                <View style={styles.loading}>
                    <ActivityIndicator color={colors.primary} size="large" />
                    <Text style={styles.loadingText}>Loading challenges...</Text>
                </View>
            ) : loadError ? (
                <EmptyState
                    title="Challenges did not load"
                    message={loadError}
                    actionText="Try again"
                    onAction={retryLoad}
                />
            ) : (
                <>
                    <View style={styles.summary}>
                        <View style={styles.completedSummary}>
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={25}
                                color={colors.primary}
                                accessible={false}
                                importantForAccessibility="no"
                            />
                            <Text style={styles.completedCount}>
                                Completed: {completedChallenges.length} of {challenges.length}
                            </Text>
                        </View>
                        <View style={styles.statRow}>
                            <Ionicons
                                name="time-outline"
                                size={20}
                                color={colors.muted}
                                accessible={false}
                                importantForAccessibility="no"
                            />
                            <Text style={styles.count}>
                                Suggested practice time: {practiceMinutes} minutes
                            </Text>
                        </View>
                        <View style={styles.statRow}>
                            <Ionicons
                                name="albums-outline"
                                size={20}
                                color={colors.muted}
                                accessible={false}
                                importantForAccessibility="no"
                            />
                            <Text style={styles.count}>My challenges: {myChallengeCount}</Text>
                        </View>
                        <Text style={styles.note}>
                            Practice time is the total suggested duration of my completed
                            challenges.
                        </Text>
                    </View>

                    <Text accessibilityRole="header" style={styles.sectionHeading}>
                        My completed challenges
                    </Text>
                    {completedChallenges.length > 0 ? (
                        completedChallenges.map((challenge) => (
                            <View key={challenge.id} style={styles.completedItem}>
                                <Text style={styles.date}>
                                    Completed{" "}
                                    {new Date(challenge.completedAt).toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                    })}
                                </Text>
                                <ChallengeCard
                                    challenge={challenge}
                                    onPress={() => openChallenge(challenge)}
                                />
                            </View>
                        ))
                    ) : (
                        <EmptyState
                            title="I haven’t completed any challenges."
                            message="Open a challenge and mark it complete after practice."
                            actionText={
                                challenges.length > 0 ? "View challenges" : "Add a challenge"
                            }
                            onAction={() =>
                                router.navigate(challenges.length > 0 ? "/explore" : "/editor")
                            }
                        />
                    )}
                </>
            )}
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    headingRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 24,
    },
    heading: {
        color: colors.text,
        fontSize: 29,
        lineHeight: 36,
        letterSpacing: -0.8,
        fontWeight: "700",
        flex: 1,
    },
    logout: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 4 },
    account: { flexDirection: "row", alignItems: "center", marginBottom: 24, gap: 13 },
    accountIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: colors.primarySurface,
        alignItems: "center",
        justifyContent: "center",
    },
    accountDetails: { flex: 1, gap: 3 },
    accountName: { fontSize: 17, lineHeight: 24, fontWeight: "600", color: colors.text },
    accountEmail: { fontSize: 14, lineHeight: 21, color: colors.muted },
    summary: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        padding: 20,
        marginBottom: 30,
    },
    completedSummary: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingBottom: 18,
        marginBottom: 18,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    completedCount: {
        color: colors.text,
        fontSize: 23,
        lineHeight: 30,
        fontWeight: "600",
        letterSpacing: -0.4,
        flex: 1,
    },
    statRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 13 },
    count: { color: colors.text, fontSize: 15, lineHeight: 22, flex: 1 },
    note: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 2 },
    sectionHeading: {
        color: colors.text,
        fontSize: 21,
        lineHeight: 28,
        fontWeight: "600",
        letterSpacing: -0.3,
        marginBottom: 16,
    },
    completedItem: { marginBottom: 8 },
    date: { color: colors.muted, fontSize: 13, lineHeight: 20, marginBottom: 8 },
    loading: { alignItems: "center", gap: 16, paddingVertical: 36 },
    loadingText: { color: colors.muted, fontSize: 16 },
});

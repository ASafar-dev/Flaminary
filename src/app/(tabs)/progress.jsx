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
        user, challenges, signOut, isLoading, loadError, retryLoad,
        operationError, clearOperationError,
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
                <AppButton text="Log out" variant="ghost" onPress={handleLogout} loading={isSigningOut} />
            </View>
            <View style={styles.account}>
                <Text style={styles.accountName}>{user?.name || "My account"}</Text>
                {!!user?.email && <Text selectable style={styles.accountEmail}>{user.email}</Text>}
            </View>
            {!!logoutError && <FeedbackBanner message={logoutError} type="error" onDismiss={() => setLogoutError("")} />}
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
                <EmptyState title="Challenges did not load" message={loadError}
                    actionText="Try again" onAction={retryLoad} />
            ) : (
                <>
                    <View style={styles.summary}>
                        <Text style={styles.count}>
                            Completed: {completedChallenges.length} of {challenges.length}
                        </Text>
                        <Text style={styles.count}>Suggested practice time: {practiceMinutes} minutes</Text>
                        <Text style={styles.count}>My challenges: {myChallengeCount}</Text>
                        <Text style={styles.note}>
                            Practice time is the total suggested duration of my completed challenges.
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
                            actionText={challenges.length > 0 ? "View challenges" : "Add a challenge"}
                            onAction={() => router.navigate(challenges.length > 0 ? "/explore" : "/editor")}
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
        gap: 16,
        marginBottom: 24,
    },
    heading: { color: colors.text, fontSize: 26, fontWeight: "700", flex: 1 },
    account: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 10, padding: 18, marginBottom: 20, gap: 6 },
    accountName: { fontSize: 18, fontWeight: "600", color: colors.text },
    accountEmail: { fontSize: 15, lineHeight: 22, color: colors.muted },
    summary: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        padding: 20,
        marginBottom: 26,
    },
    count: { color: colors.text, fontSize: 16, lineHeight: 25, marginBottom: 10 },
    note: { color: colors.muted, fontSize: 14, lineHeight: 22, marginTop: 4 },
    sectionHeading: { color: colors.text, fontSize: 20, fontWeight: "600", marginBottom: 16 },
    completedItem: { marginBottom: 8 },
    date: { color: colors.muted, fontSize: 14, marginBottom: 8 },
    loading: { alignItems: "center", gap: 16, paddingVertical: 36 },
    loadingText: { color: colors.muted, fontSize: 16 },
});

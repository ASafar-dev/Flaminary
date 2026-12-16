import { router } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/AppButton";
import AppScreen from "../../components/AppScreen";
import BeatStrip from "../../components/BeatStrip";
import EmptyState from "../../components/EmptyState";
import FeedbackBanner from "../../components/FeedbackBanner";
import { colors } from "../../constants/theme";
import { useApp } from "../../context/AppContext.jsx";
import { KIT_PIECES } from "../../data/constants.js";

export default function TodayScreen() {
    const {
        todayChallenge,
        todayKey,
        challenges,
        isLoading,
        loadError,
        operationError,
        clearOperationError,
        retryLoad,
    } = useApp();
    const date = todayKey ? new Date(`${todayKey}T12:00:00`) : new Date();
    const dateLabel = date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
    });
    const kitNames = todayChallenge
        ? KIT_PIECES.filter((piece) => todayChallenge.kitPieces.includes(piece.id)).map(
              (piece) => piece.label,
          )
        : [];
    const beatsPerBar = todayChallenge ? Number(todayChallenge.timeSignature.split("/")[0]) : 4;

    function openChallenge() {
        if (!todayChallenge) return;
        router.push({ pathname: "/challenge/[id]", params: { id: todayChallenge.id } });
    }

    return (
        <AppScreen>
            <Text style={styles.date}>{dateLabel}</Text>
            <Text accessibilityRole="header" style={styles.heading}>
                Today’s challenge
            </Text>
            <Text style={styles.subtitle}>A different drum challenge each day.</Text>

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
            ) : todayChallenge ? (
                <View style={styles.card}>
                    <View style={styles.exerciseHeading}>
                        <View style={styles.tags}>
                            <Text
                                style={[
                                    styles.category,
                                    todayChallenge.category === "Fill" && styles.fill,
                                ]}
                            >
                                {todayChallenge.category}
                            </Text>
                            <Text style={styles.difficulty}>{todayChallenge.difficulty}</Text>
                        </View>
                        <Text style={styles.title}>{todayChallenge.title}</Text>
                    </View>
                    <View style={styles.practicePanel}>
                        <View style={styles.metrics}>
                            <View style={styles.metric}>
                                <Text style={styles.metricLabel}>Tempo</Text>
                                <Text style={styles.metricValue}>{todayChallenge.bpm}</Text>
                                <Text style={styles.metricUnit}>BPM</Text>
                            </View>
                            <View style={styles.metric}>
                                <Text style={styles.metricLabel}>Time signature</Text>
                                <Text style={styles.metricValue}>
                                    {todayChallenge.timeSignature}
                                </Text>
                                <Text style={styles.metricUnit}>Meter</Text>
                            </View>
                            <View style={styles.metric}>
                                <Text style={styles.metricLabel}>Suggested time</Text>
                                <Text style={styles.metricValue}>{todayChallenge.minutes}</Text>
                                <Text style={styles.metricUnit}>Minutes</Text>
                            </View>
                        </View>
                        <BeatStrip count={beatsPerBar} tone="dark" style={styles.beats} />
                    </View>
                    <View style={styles.exercise}>
                        <Text style={styles.label}>Restrictions</Text>
                        <Text style={styles.body}>{todayChallenge.restrictions}</Text>
                        <Text style={styles.label}>Allowed kit pieces</Text>
                        <View style={styles.kitPieces}>
                            {kitNames.map((name) => (
                                <Text key={name} style={styles.kitPiece}>
                                    {name}
                                </Text>
                            ))}
                        </View>
                        {!!todayChallenge.completedAt && (
                            <Text style={styles.completed}>Completed</Text>
                        )}
                        <AppButton
                            text="Open challenge"
                            onPress={openChallenge}
                            icon="arrow-forward-outline"
                            style={styles.openAction}
                        />
                    </View>
                </View>
            ) : challenges.length > 0 ? (
                <EmptyState
                    title="Today’s challenge did not load"
                    message="Retry loading the challenge list."
                    actionText="Retry"
                    onAction={retryLoad}
                />
            ) : (
                <EmptyState
                    title="No challenges yet"
                    message="Add a challenge to get started."
                    actionText="Add a challenge"
                    onAction={() => router.push("/editor")}
                />
            )}
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    date: { color: colors.muted, fontSize: 14, lineHeight: 21, marginBottom: 7 },
    heading: {
        color: colors.text,
        fontSize: 30,
        lineHeight: 37,
        fontWeight: "700",
        letterSpacing: -0.8,
        marginBottom: 8,
    },
    subtitle: { color: colors.muted, fontSize: 16, lineHeight: 24, marginBottom: 22 },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 18,
        overflow: "hidden",
    },
    exerciseHeading: { padding: 20 },
    exercise: { padding: 20 },
    tags: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
        marginBottom: 12,
    },
    category: {
        color: colors.groove,
        backgroundColor: colors.grooveSurface,
        fontSize: 13,
        lineHeight: 19,
        fontWeight: "600",
        borderRadius: 6,
        paddingHorizontal: 9,
        paddingVertical: 4,
    },
    fill: { color: colors.fill, backgroundColor: colors.fillSurface },
    difficulty: { color: colors.muted, fontSize: 14, lineHeight: 21 },
    title: {
        color: colors.text,
        fontSize: 27,
        lineHeight: 34,
        fontWeight: "600",
        letterSpacing: -0.5,
    },
    label: {
        color: colors.muted,
        fontSize: 13,
        lineHeight: 20,
        fontWeight: "600",
        marginBottom: 5,
    },
    body: { color: colors.text, fontSize: 16, lineHeight: 25, marginBottom: 18 },
    kitPieces: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 3 },
    kitPiece: {
        color: colors.text,
        fontSize: 14,
        lineHeight: 21,
        backgroundColor: colors.surfaceRaised,
        borderRadius: 6,
        paddingHorizontal: 9,
        paddingVertical: 4,
    },
    practicePanel: { padding: 20, backgroundColor: colors.ink },
    metrics: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 18 },
    metric: { flex: 1, minWidth: 74 },
    metricLabel: { color: colors.inkMuted, fontSize: 12, lineHeight: 18, marginBottom: 8 },
    metricValue: {
        color: colors.onInk,
        fontSize: 27,
        lineHeight: 33,
        fontWeight: "600",
        letterSpacing: -0.5,
    },
    metricUnit: { color: colors.inkMuted, fontSize: 12, lineHeight: 18, marginTop: 2 },
    beats: { marginTop: 18 },
    openAction: { marginTop: 20 },
    completed: {
        color: colors.success,
        fontSize: 14,
        lineHeight: 21,
        fontWeight: "600",
        marginTop: 16,
    },
    loading: { alignItems: "center", gap: 16, paddingVertical: 36 },
    loadingText: { color: colors.muted, fontSize: 16 },
});

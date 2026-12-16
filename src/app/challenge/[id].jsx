import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/AppButton";
import AppScreen from "../../components/AppScreen";
import BackBar from "../../components/BackBar";
import BeatStrip from "../../components/BeatStrip";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import FeedbackBanner from "../../components/FeedbackBanner";
import { colors } from "../../constants/theme";
import { useApp } from "../../context/AppContext";
import { KIT_PIECES } from "../../data/constants";

export default function ChallengeDetailsScreen() {
    const { id, saved } = useLocalSearchParams();
    const { user } = useApp();
    const challengeId = typeof id === "string" ? id : "";

    return (
        <ChallengeDetails
            key={`${user?.id || "signed-out"}:${challengeId}`}
            challengeId={challengeId}
            saved={saved}
        />
    );
}

function ChallengeDetails({ challengeId, saved }) {
    const {
        challenges,
        user,
        signedIn,
        isBootstrapping,
        fetchChallenge,
        toggleCompletion,
        deleteChallenge,
        isSaving,
        operationError,
        clearOperationError,
    } = useApp();
    const challenge = challenges.find((item) => item.id === challengeId);
    const [loadState, setLoadState] = useState({ status: "loading", error: "" });
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [message, setMessage] = useState("");
    const [actionError, setActionError] = useState("");

    useEffect(() => {
        if (!signedIn || isBootstrapping || !challengeId) return;
        let active = true;

        fetchChallenge(challengeId)
            .then((result) => {
                if (!active) return;
                setLoadState(
                    result.success && result.challenge
                        ? { status: "ready", error: "" }
                        : {
                              status: result.status === 404 ? "not-found" : "error",
                              error: result.error || "I could not load this challenge. Try again.",
                          },
                );
            })
            .catch(() => {
                if (active)
                    setLoadState({
                        status: "error",
                        error: "I could not load this challenge. Check the connection and try again.",
                    });
            });

        return () => {
            active = false;
        };
    }, [challengeId, user?.id, signedIn, isBootstrapping, fetchChallenge, loadAttempt]);

    function retryChallenge() {
        setLoadState({ status: "loading", error: "" });
        setLoadAttempt((current) => current + 1);
    }

    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace("/explore");
    }
    async function handleCompletion() {
        const wasCompleted = !!challenge.completedAt;
        setMessage("");
        setActionError("");
        clearOperationError();
        const result = await toggleCompletion(challenge.id);
        if (result.success)
            setMessage(
                wasCompleted
                    ? "I marked this challenge as unfinished."
                    : "I recorded this challenge as complete.",
            );
        else setActionError(result.error || "I could not update completion. Try again.");
    }
    async function handleDelete() {
        setActionError("");
        const result = await deleteChallenge(challenge.id);
        if (result.success) {
            setConfirmDelete(false);
            goBack();
        } else setActionError(result.error || "I could not delete this challenge. Try again.");
    }
    if (isBootstrapping || !signedIn || (challengeId && loadState.status === "loading")) {
        return (
            <AppScreen>
                <BackBar onBack={goBack} />
                <View style={styles.loading}>
                    <ActivityIndicator color={colors.primary} />
                    <Text accessibilityLiveRegion="polite" style={styles.loadingText}>
                        {isBootstrapping || !signedIn
                            ? "Checking my account..."
                            : "Loading challenge..."}
                    </Text>
                </View>
            </AppScreen>
        );
    }
    if (loadState.status === "error") {
        return (
            <AppScreen>
                <BackBar onBack={goBack} />
                <EmptyState
                    title="I could not load this challenge"
                    message={loadState.error}
                    actionText="Try again"
                    onAction={retryChallenge}
                    icon="alert-circle-outline"
                />
            </AppScreen>
        );
    }
    if (!challengeId || loadState.status === "not-found" || !challenge) {
        return (
            <AppScreen>
                <BackBar onBack={goBack} />
                <EmptyState
                    title="Challenge not found"
                    message="This challenge is not available in my account."
                    actionText="Open challenges"
                    onAction={() => router.replace("/explore")}
                />
                {!!challengeId && (
                    <AppButton text="Try again" variant="ghost" onPress={retryChallenge} />
                )}
            </AppScreen>
        );
    }

    const kitNames = KIT_PIECES.filter((piece) => challenge.kitPieces.includes(piece.id));
    return (
        <AppScreen>
            <BackBar onBack={goBack} title="Challenge" />
            <View style={styles.tags}>
                <View
                    style={[
                        styles.categoryTag,
                        challenge.category === "Fill" ? styles.fillTag : styles.grooveTag,
                    ]}
                >
                    <Text
                        style={[
                            styles.categoryText,
                            challenge.category === "Fill" ? styles.fillText : styles.grooveText,
                        ]}
                    >
                        {challenge.category}
                    </Text>
                </View>
                <Text style={styles.difficulty}>{challenge.difficulty}</Text>
                {challenge.isCustom && <Text style={styles.difficulty}>My challenge</Text>}
            </View>
            <Text accessibilityRole="header" style={styles.heading}>
                {challenge.title}
            </Text>
            <Text style={styles.description}>{challenge.description}</Text>
            {(saved === "created" || saved === "updated") && (
                <FeedbackBanner
                    type="success"
                    message={
                        saved === "created" ? "I saved a new challenge." : "I saved my changes."
                    }
                    onDismiss={() => router.setParams({ saved: "" })}
                />
            )}
            <View style={styles.practiceCard}>
                <View style={styles.practiceHeading}>
                    <Text style={styles.practiceTitle}>Practice</Text>
                    <BeatStrip
                        count={Number(challenge.timeSignature.split("/")[0])}
                        tone="dark"
                        style={styles.beatStrip}
                    />
                </View>
                <View style={styles.metrics}>
                    <View style={styles.metric}>
                        <Text style={styles.metricLabel}>Tempo</Text>
                        <Text style={styles.metricValue}>{challenge.bpm}</Text>
                        <Text style={styles.metricLabel}>BPM</Text>
                    </View>
                    <View style={[styles.metric, styles.metricDivider]}>
                        <Text style={styles.metricLabel}>Time signature</Text>
                        <Text style={styles.metricValue}>{challenge.timeSignature}</Text>
                        <Text style={styles.metricLabel}>Meter</Text>
                    </View>
                    <View style={[styles.metric, styles.metricDivider]}>
                        <Text style={styles.metricLabel}>Practice time</Text>
                        <Text style={styles.metricValue}>{challenge.minutes}</Text>
                        <Text style={styles.metricLabel}>Minutes</Text>
                    </View>
                </View>
            </View>
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Restrictions</Text>
                <Text style={styles.body}>{challenge.restrictions}</Text>
                <Text style={[styles.sectionTitle, styles.kitHeading]}>Kit pieces</Text>
                <View style={styles.kitLabels}>
                    {kitNames.map((piece) => (
                        <Text key={piece.id} style={styles.kitLabel}>
                            {piece.label}
                        </Text>
                    ))}
                </View>
            </View>
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Practice steps</Text>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNumber}>1</Text>
                    <Text style={styles.step}>Set a steady pulse at {challenge.bpm} BPM.</Text>
                </View>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNumber}>2</Text>
                    <Text style={styles.step}>
                        Use the listed kit pieces and restrictions for {challenge.minutes} minutes.
                    </Text>
                </View>
                <View style={styles.stepRow}>
                    <Text style={styles.stepNumber}>3</Text>
                    <Text style={styles.step}>Record completion after your practice.</Text>
                </View>
            </View>
            {!!challenge.completedAt && (
                <Text style={styles.completed}>
                    I completed this on{" "}
                    {new Date(challenge.completedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                    })}
                    .
                </Text>
            )}
            {!!message && (
                <FeedbackBanner message={message} type="success" onDismiss={() => setMessage("")} />
            )}
            {!!(actionError || operationError) && (
                <FeedbackBanner
                    message={actionError || operationError}
                    type="error"
                    onDismiss={() => {
                        setActionError("");
                        clearOperationError();
                    }}
                />
            )}
            <View style={styles.actions}>
                <AppButton
                    text={challenge.completedAt ? "Mark unfinished" : "I finished this"}
                    icon={challenge.completedAt ? "checkmark-circle" : "checkmark-circle-outline"}
                    onPress={handleCompletion}
                    loading={isSaving}
                />
            </View>
            <View style={styles.manageActions}>
                <AppButton
                    text="Edit challenge"
                    icon="create-outline"
                    variant="secondary"
                    disabled={isSaving}
                    onPress={() =>
                        router.push({ pathname: "/editor", params: { id: challenge.id } })
                    }
                />
                <AppButton
                    text="Delete challenge"
                    variant="danger"
                    disabled={isSaving}
                    onPress={() => {
                        clearOperationError();
                        setActionError("");
                        setConfirmDelete(true);
                    }}
                />
            </View>
            <ConfirmDialog
                visible={confirmDelete}
                title="Delete challenge"
                message={"“" + challenge.title + "” will be deleted with its completion record."}
                confirmText="Delete challenge"
                onConfirm={handleDelete}
                onCancel={() => setConfirmDelete(false)}
                loading={isSaving}
                error={actionError || operationError}
            />
        </AppScreen>
    );
}
const styles = StyleSheet.create({
    loading: { alignItems: "center", paddingVertical: 40, gap: 12 },
    loadingText: { fontSize: 16, lineHeight: 24, color: colors.muted },
    heading: {
        fontSize: 32,
        lineHeight: 39,
        fontWeight: "600",
        color: colors.text,
        marginBottom: 12,
    },
    tags: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 10,
        marginBottom: 16,
    },
    categoryTag: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 7 },
    categoryText: { fontSize: 13, lineHeight: 18, fontWeight: "600" },
    fillTag: { backgroundColor: colors.fillSurface },
    grooveTag: { backgroundColor: colors.grooveSurface },
    fillText: { color: colors.fill },
    grooveText: { color: colors.groove },
    difficulty: { fontSize: 13, lineHeight: 19, color: colors.muted },
    description: { fontSize: 16, lineHeight: 25, color: colors.muted, marginBottom: 24 },
    practiceCard: {
        backgroundColor: colors.ink,
        borderRadius: 12,
        padding: 20,
        marginBottom: 18,
    },
    practiceHeading: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        marginBottom: 22,
    },
    practiceTitle: { fontSize: 16, lineHeight: 23, fontWeight: "600", color: colors.onInk },
    beatStrip: { width: 108, flexShrink: 1 },
    metrics: { flexDirection: "row" },
    metric: { flex: 1, gap: 7 },
    metricDivider: {
        borderLeftWidth: 1,
        borderLeftColor: "#51483F",
        paddingLeft: 10,
        marginLeft: 10,
    },
    metricLabel: { fontSize: 11, lineHeight: 16, color: colors.inkMuted },
    metricValue: { fontSize: 18, lineHeight: 26, fontWeight: "600", color: colors.onInk },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 20,
        marginBottom: 18,
    },
    sectionTitle: {
        fontSize: 17,
        lineHeight: 24,
        fontWeight: "600",
        color: colors.text,
        marginBottom: 12,
    },
    body: { fontSize: 16, lineHeight: 24, color: colors.text },
    kitHeading: {
        marginTop: 24,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    kitLabels: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    kitLabel: {
        fontSize: 14,
        color: colors.text,
        lineHeight: 20,
        backgroundColor: colors.surfaceRaised,
        paddingHorizontal: 11,
        paddingVertical: 8,
        borderRadius: 7,
    },
    stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginTop: 10 },
    stepNumber: {
        width: 26,
        height: 26,
        textAlign: "center",
        fontSize: 13,
        lineHeight: 26,
        fontWeight: "600",
        color: colors.primary,
        backgroundColor: colors.primarySurface,
        borderRadius: 13,
    },
    step: { flex: 1, fontSize: 15, lineHeight: 24, color: colors.muted },
    completed: { fontSize: 14, lineHeight: 22, color: colors.success, marginBottom: 16 },
    actions: { marginTop: 6 },
    manageActions: {
        gap: 10,
        marginTop: 24,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
});

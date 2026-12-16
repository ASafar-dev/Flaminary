import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import AppButton from "../components/AppButton";
import AppScreen from "../components/AppScreen";
import AppTextInput from "../components/AppTextInput";
import BackBar from "../components/BackBar";
import EmptyState from "../components/EmptyState";
import FeedbackBanner from "../components/FeedbackBanner";
import FilterChips from "../components/FilterChips";
import { colors } from "../constants/theme";
import { useApp } from "../context/AppContext";
import { CHALLENGE_CATEGORIES, DIFFICULTIES, KIT_PIECES, TIME_SIGNATURES } from "../data/constants";
import { challengeSchema, getFieldErrors } from "../utils/validation";

function initialValues(challenge) {
    return {
        title: challenge?.title || "",
        description: challenge?.description || "",
        category: challenge?.category || "Fill",
        difficulty: challenge?.difficulty || "Beginner",
        kitPieces: challenge?.kitPieces || ["kick", "snare"],
        restrictions: challenge?.restrictions || "",
        bpm: String(challenge?.bpm || 80),
        timeSignature: challenge?.timeSignature || "4/4",
        minutes: String(challenge?.minutes || 10),
    };
}
export default function ChallengeEditorScreen() {
    const { id } = useLocalSearchParams();
    const { user } = useApp();
    const challengeId = typeof id === "string" ? id : "";
    const editing = id !== undefined;

    // A different account or item starts a fresh form. Collection updates keep the draft.
    return (
        <ChallengeEditorForm
            key={`${user?.id || "signed-out"}:${editing ? challengeId || "missing" : "new"}`}
            challengeId={challengeId}
            editing={editing}
        />
    );
}

function ChallengeEditorForm({ challengeId, editing }) {
    const {
        user,
        signedIn,
        isBootstrapping,
        fetchChallenge,
        createChallenge,
        updateChallenge,
        isSaving,
        operationError,
        clearOperationError,
    } = useApp();
    const [values, setValues] = useState(() => initialValues());
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [loadState, setLoadState] = useState({
        status: editing ? "loading" : "ready",
        error: "",
    });
    const [loadAttempt, setLoadAttempt] = useState(0);

    useEffect(() => {
        if (!editing || !challengeId || !signedIn || isBootstrapping) return;
        let active = true;

        fetchChallenge(challengeId)
            .then((result) => {
                if (!active) return;
                if (result.success && result.challenge) {
                    setValues(initialValues(result.challenge));
                    setLoadState({ status: "ready", error: "" });
                } else {
                    setLoadState({
                        status: result.status === 404 ? "not-found" : "error",
                        error: result.error || "I could not load this challenge. Try again.",
                    });
                }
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
    }, [editing, challengeId, user?.id, signedIn, isBootstrapping, fetchChallenge, loadAttempt]);

    function retryChallenge() {
        setLoadState({ status: "loading", error: "" });
        setLoadAttempt((current) => current + 1);
    }

    function setField(field, value) {
        setValues((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: "" }));
    }
    function toggleKit(pieceId) {
        const selected = values.kitPieces.includes(pieceId);
        setField(
            "kitPieces",
            selected
                ? values.kitPieces.filter((piece) => piece !== pieceId)
                : [...values.kitPieces, pieceId],
        );
    }
    function goBack() {
        if (router.canGoBack()) router.back();
        else router.replace("/explore");
    }
    async function handleSave() {
        setSubmitted(true);
        setSubmitError("");
        clearOperationError();
        const result = challengeSchema.safeParse({
            ...values,
            bpm: Number(values.bpm),
            minutes: Number(values.minutes),
        });
        if (!result.success) {
            setErrors(getFieldErrors(result.error));
            return;
        }
        setErrors({});
        const saved = editing
            ? await updateChallenge(challengeId, result.data)
            : await createChallenge(result.data);
        if (saved.success)
            router.dismissTo({
                pathname: "/challenge/[id]",
                params: { id: saved.id, saved: editing ? "updated" : "created" },
            });
        else {
            if (saved.errors) setErrors(saved.errors);
            setSubmitError(saved.error || "I could not save this challenge. Try again.");
        }
    }
    if (
        isBootstrapping ||
        !signedIn ||
        (editing && challengeId && loadState.status === "loading")
    ) {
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
    if (editing && loadState.status === "error") {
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
    if (editing && (!challengeId || loadState.status === "not-found")) {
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
    return (
        <AppScreen>
            <BackBar onBack={goBack} />
            <Text accessibilityRole="header" style={styles.heading}>
                {editing ? "Edit challenge" : "Add challenge"}
            </Text>
            <Text style={styles.description}>Enter the exercise and its restrictions.</Text>
            {submitted && Object.values(errors).some(Boolean) && (
                <FeedbackBanner message="Check the highlighted fields." type="error" />
            )}
            <View style={styles.form}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Exercise</Text>
                    <View style={styles.field}>
                        <FieldLabel text="Title" hint="3–70 characters" />
                        <AppTextInput
                            accessibilityLabel="Title"
                            value={values.title}
                            onChangeText={(value) => setField("title", value)}
                            placeholder="Two-tom fill"
                            maxLength={90}
                            containerStyle={styles.inputField}
                            error={errors.title}
                        />
                    </View>
                    <View style={styles.field}>
                        <FieldLabel text="Description" hint="20–600 characters" />
                        <AppTextInput
                            accessibilityLabel="Description"
                            value={values.description}
                            onChangeText={(value) => setField("description", value)}
                            placeholder="Describe the exercise."
                            multiline
                            numberOfLines={4}
                            style={styles.multiline}
                            containerStyle={styles.inputField}
                            error={errors.description}
                        />
                    </View>
                    <View style={styles.field}>
                        <FieldLabel text="Type" />
                        <FilterChips
                            options={CHALLENGE_CATEGORIES}
                            selected={values.category}
                            onChange={(value) => setField("category", value)}
                            wrap
                            style={styles.chips}
                        />
                        <FieldError error={errors.category} />
                    </View>
                    <View style={styles.field}>
                        <FieldLabel text="Difficulty" />
                        <FilterChips
                            options={DIFFICULTIES}
                            selected={values.difficulty}
                            onChange={(value) => setField("difficulty", value)}
                            wrap
                            style={styles.chips}
                        />
                        <FieldError error={errors.difficulty} />
                    </View>
                </View>
                <View style={styles.section}>
                    <View style={styles.field}>
                        <FieldLabel text="Kit pieces" hint="Choose at least one" />
                        <View style={styles.kitOptions}>
                            {KIT_PIECES.map((piece) => {
                                const selected = values.kitPieces.includes(piece.id);
                                return (
                                    <Pressable
                                        key={piece.id}
                                        accessibilityRole="checkbox"
                                        accessibilityLabel={piece.label}
                                        accessibilityState={{ checked: selected }}
                                        onPress={() => toggleKit(piece.id)}
                                        style={({ pressed }) => [
                                            styles.kitOption,
                                            selected && styles.kitSelected,
                                            pressed && styles.kitPressed,
                                        ]}
                                    >
                                        <View
                                            style={[
                                                styles.checkBox,
                                                selected && styles.checkBoxSelected,
                                            ]}
                                        >
                                            {selected && <Text style={styles.checkMark}>✓</Text>}
                                        </View>
                                        <Text
                                            style={[
                                                styles.kitText,
                                                selected && styles.kitTextSelected,
                                            ]}
                                        >
                                            {piece.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                        <FieldError error={errors.kitPieces} />
                    </View>
                    <View style={styles.field}>
                        <FieldLabel text="Restrictions" hint="10–300 characters" />
                        <AppTextInput
                            accessibilityLabel="Restrictions"
                            value={values.restrictions}
                            onChangeText={(value) => setField("restrictions", value)}
                            placeholder="Use only rack tom, floor tom, and kick."
                            multiline
                            numberOfLines={3}
                            style={styles.multiline}
                            containerStyle={styles.inputField}
                            error={errors.restrictions}
                        />
                    </View>
                </View>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Practice settings</Text>
                    <View style={styles.numbers}>
                        <View style={styles.numberField}>
                            <FieldLabel text="Tempo" hint="40–240 BPM" stacked />
                            <AppTextInput
                                accessibilityLabel="Tempo"
                                keyboardType="numeric"
                                value={values.bpm}
                                onChangeText={(value) => setField("bpm", value)}
                                style={styles.numberInput}
                                containerStyle={styles.inputField}
                                error={errors.bpm}
                            />
                        </View>
                        <View style={styles.numberField}>
                            <FieldLabel text="Practice time" hint="5–45 minutes" stacked />
                            <AppTextInput
                                accessibilityLabel="Practice time"
                                keyboardType="numeric"
                                value={values.minutes}
                                onChangeText={(value) => setField("minutes", value)}
                                style={styles.numberInput}
                                containerStyle={styles.inputField}
                                error={errors.minutes}
                            />
                        </View>
                    </View>
                    <View style={styles.field}>
                        <FieldLabel text="Time signature" />
                        <FilterChips
                            options={TIME_SIGNATURES}
                            selected={values.timeSignature}
                            onChange={(value) => setField("timeSignature", value)}
                            wrap
                            style={styles.chips}
                        />
                        <FieldError error={errors.timeSignature} />
                    </View>
                </View>
                {!!(submitError || operationError) && (
                    <FeedbackBanner
                        message={submitError || operationError}
                        type="error"
                        onDismiss={() => {
                            setSubmitError("");
                            clearOperationError();
                        }}
                    />
                )}
                <View style={styles.actions}>
                    <AppButton
                        text={editing ? "Save changes" : "Save challenge"}
                        icon="checkmark-outline"
                        onPress={handleSave}
                        loading={isSaving}
                    />
                    <AppButton
                        text="Cancel"
                        variant="secondary"
                        onPress={goBack}
                        disabled={isSaving}
                    />
                </View>
            </View>
        </AppScreen>
    );
}
function FieldLabel({ text, hint, stacked = false }) {
    return (
        <View style={[styles.labelRow, stacked && styles.labelStack]}>
            <Text style={styles.label}>{text}</Text>
            {!!hint && <Text style={styles.hint}>{hint}</Text>}
        </View>
    );
}
function FieldError({ error }) {
    return error ? (
        <Text accessibilityRole="alert" style={styles.error}>
            {error}
        </Text>
    ) : null;
}
const styles = StyleSheet.create({
    loading: { alignItems: "center", paddingVertical: 40, gap: 12 },
    loadingText: { fontSize: 16, lineHeight: 24, color: colors.muted },
    heading: {
        fontSize: 30,
        lineHeight: 38,
        fontWeight: "600",
        color: colors.text,
        marginBottom: 10,
    },
    description: { fontSize: 16, lineHeight: 24, color: colors.muted, marginBottom: 24 },
    form: { gap: 18 },
    section: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 12,
        padding: 18,
        gap: 22,
    },
    sectionTitle: { fontSize: 18, lineHeight: 25, fontWeight: "600", color: colors.text },
    field: { gap: 8 },
    inputField: { marginBottom: 0 },
    chips: { marginBottom: 0 },
    labelRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 4,
        alignItems: "baseline",
        justifyContent: "space-between",
    },
    labelStack: { flexDirection: "column", alignItems: "flex-start", gap: 2 },
    label: { fontSize: 15, lineHeight: 22, fontWeight: "600", color: colors.text },
    hint: { fontSize: 12, lineHeight: 18, color: colors.muted },
    multiline: { minHeight: 112, textAlignVertical: "top", lineHeight: 24 },
    kitOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    kitOption: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    kitSelected: { backgroundColor: colors.primarySurface, borderColor: colors.primary },
    kitPressed: { opacity: 0.7 },
    checkBox: {
        width: 17,
        height: 17,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 4,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
    },
    checkBoxSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    checkMark: { color: colors.onPrimary, fontSize: 12, lineHeight: 15, fontWeight: "600" },
    kitText: { fontSize: 14, lineHeight: 21, color: colors.text },
    kitTextSelected: { color: colors.primary, fontWeight: "600" },
    numbers: { flexDirection: "row", gap: 14 },
    numberField: { flex: 1, gap: 8, minWidth: 0 },
    numberInput: { fontSize: 20, fontWeight: "500" },
    error: { fontSize: 13, lineHeight: 20, color: colors.error },
    actions: { paddingTop: 6, gap: 10 },
});

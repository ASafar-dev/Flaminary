import { Ionicons } from "@react-native-vector-icons/ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/AppButton";
import AppScreen from "../../components/AppScreen";
import AppTextInput from "../../components/AppTextInput";
import ChallengeCard from "../../components/ChallengeCard";
import EmptyState from "../../components/EmptyState";
import FeedbackBanner from "../../components/FeedbackBanner";
import FilterChips from "../../components/FilterChips";
import { colors } from "../../constants/theme";
import { useApp } from "../../context/AppContext.jsx";

export default function ExploreScreen() {
    const {
        challenges,
        isLoading,
        loadError,
        isSaving,
        operationError,
        clearOperationError,
        retryLoad,
    } = useApp();
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [status, setStatus] = useState("All");
    const query = search.trim().toLowerCase();

    const visibleChallenges = challenges.filter((challenge) => {
        const searchableText = [
            challenge.title,
            challenge.description,
            challenge.restrictions,
            challenge.difficulty,
            ...challenge.kitPieces.map((piece) => piece.replaceAll("-", " ")),
        ]
            .join(" ")
            .toLowerCase();
        const matchesSearch = !query || searchableText.includes(query);
        const matchesCategory = category === "All" || challenge.category === category;
        const matchesStatus =
            status === "All" ||
            (status === "To try" && !challenge.completedAt) ||
            (status === "Completed" && !!challenge.completedAt);
        return matchesSearch && matchesCategory && matchesStatus;
    });

    function clearFilters() {
        setSearch("");
        setCategory("All");
        setStatus("All");
    }

    function openChallenge(challenge) {
        router.push({ pathname: "/challenge/[id]", params: { id: challenge.id } });
    }

    const hasFilters = query.length > 0 || category !== "All" || status !== "All";

    return (
        <AppScreen>
            <View style={styles.headingRow}>
                <Text accessibilityRole="header" style={styles.heading}>
                    Challenges
                </Text>
                <View style={styles.headingActions}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Refresh challenges"
                        accessibilityState={{ disabled: isLoading || isSaving, busy: isLoading }}
                        disabled={isLoading || isSaving}
                        onPress={retryLoad}
                        style={({ pressed }) => [
                            styles.refreshAction,
                            (isLoading || isSaving) && styles.disabled,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Ionicons
                            name="refresh-outline"
                            size={21}
                            color={colors.primary}
                            accessible={false}
                            importantForAccessibility="no"
                        />
                    </Pressable>
                    <AppButton
                        text="Add"
                        icon="add-outline"
                        onPress={() => router.push("/editor")}
                        style={styles.addAction}
                        disabled={isLoading || isSaving}
                    />
                </View>
            </View>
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
                <EmptyState title="Challenges did not load" message={loadError} />
            ) : challenges.length > 0 ? (
                <>
                    <AppTextInput
                        label="Search challenges"
                        placeholder="Search by title, kit piece, or restriction"
                        value={search}
                        onChangeText={setSearch}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    <View style={styles.filters}>
                        <View style={styles.filterGroup}>
                            <Text style={styles.label}>Type</Text>
                            <FilterChips
                                options={[
                                    { label: "All", value: "All" },
                                    { label: "Grooves", value: "Groove" },
                                    { label: "Fills", value: "Fill" },
                                ]}
                                selected={category}
                                onChange={setCategory}
                                wrap
                                style={styles.chips}
                            />
                        </View>
                        <View style={styles.filterGroup}>
                            <Text style={styles.label}>Status</Text>
                            <FilterChips
                                options={["All", "To try", "Completed"]}
                                selected={status}
                                onChange={setStatus}
                                wrap
                                style={styles.chips}
                            />
                        </View>
                    </View>
                    <View style={styles.resultsRow}>
                        <Text style={styles.resultCount}>
                            {visibleChallenges.length} of {challenges.length} challenges
                        </Text>
                        {hasFilters && (
                            <Pressable
                                accessibilityRole="button"
                                onPress={clearFilters}
                                style={styles.clearAction}
                            >
                                <Text style={styles.clearText}>Clear filters</Text>
                            </Pressable>
                        )}
                    </View>
                    {visibleChallenges.length > 0 ? (
                        visibleChallenges.map((challenge) => (
                            <ChallengeCard
                                key={challenge.id}
                                challenge={challenge}
                                onPress={() => openChallenge(challenge)}
                            />
                        ))
                    ) : (
                        <EmptyState
                            title="No matching challenges"
                            message="Change the search or filters."
                            actionText="Clear search and filters"
                            onAction={clearFilters}
                        />
                    )}
                </>
            ) : (
                <EmptyState
                    title="No challenges yet"
                    message="Add a challenge to start a list."
                    actionText="Add a challenge"
                    onAction={() => router.push("/editor")}
                />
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
        flex: 1,
        color: colors.text,
        fontSize: 29,
        lineHeight: 36,
        letterSpacing: -0.8,
        fontWeight: "700",
    },
    headingActions: { flexDirection: "row", alignItems: "center", gap: 8 },
    addAction: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 9 },
    refreshAction: {
        width: 44,
        height: 46,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
    },
    disabled: { opacity: 0.45 },
    pressed: { backgroundColor: colors.surfaceRaised },
    filters: { gap: 14, marginTop: 2, marginBottom: 12 },
    filterGroup: { gap: 5 },
    label: { color: colors.muted, fontSize: 13, lineHeight: 20, fontWeight: "600" },
    chips: { marginBottom: 0 },
    resultsRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        marginTop: 0,
        marginBottom: 10,
    },
    resultCount: { color: colors.muted, fontSize: 14, flex: 1 },
    clearAction: { minHeight: 44, justifyContent: "center", paddingLeft: 8 },
    clearText: { color: colors.primary, fontSize: 14, fontWeight: "600" },
    loading: { alignItems: "center", gap: 16, paddingVertical: 36 },
    loadingText: { color: colors.muted, fontSize: 16 },
});

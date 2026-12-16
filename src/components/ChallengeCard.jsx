import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radii, typography } from "../constants/theme";

export default function ChallengeCard({ challenge, onPress, style }) {
    const completed = Boolean(challenge.completedAt);
    const restrictions = Array.isArray(challenge.restrictions)
        ? challenge.restrictions.join(" · ")
        : challenge.restrictions;
    const bpm = challenge.bpm || challenge.tempo;
    const minutes = challenge.minutes || challenge.practiceMinutes;
    const fill = challenge.category === "Fill";
    const categoryColor = fill ? colors.fill : colors.groove;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${challenge.title}, ${challenge.category}, ${challenge.difficulty}${completed ? ", completed" : ""}`}
            onPress={() => onPress(challenge)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
        >
            <View style={styles.topRow}>
                <View style={styles.tags}>
                    <View
                        style={[
                            styles.categoryBadge,
                            { backgroundColor: fill ? colors.fillSurface : colors.grooveSurface },
                        ]}
                    >
                        <Ionicons
                            name={fill ? "musical-note-outline" : "musical-notes-outline"}
                            size={15}
                            color={categoryColor}
                            accessible={false}
                            importantForAccessibility="no"
                        />
                        <Text style={[styles.category, { color: categoryColor }]}>
                            {challenge.category}
                        </Text>
                    </View>
                    <Text style={styles.difficulty}>{challenge.difficulty}</Text>
                </View>
                {completed ? (
                    <Ionicons
                        name="checkmark-circle"
                        size={21}
                        color={colors.success}
                        accessible={false}
                        importantForAccessibility="no"
                    />
                ) : (
                    <Ionicons
                        name="chevron-forward"
                        size={19}
                        color={colors.muted}
                        accessible={false}
                        importantForAccessibility="no"
                    />
                )}
            </View>
            <Text style={styles.title}>{challenge.title}</Text>
            {restrictions || challenge.description ? (
                <Text numberOfLines={2} style={styles.description}>
                    {restrictions || challenge.description}
                </Text>
            ) : null}
            <View style={styles.bottomRow}>
                <View style={styles.metadata}>
                    {bpm ? (
                        <View style={styles.metric}>
                            <Ionicons
                                name="pulse-outline"
                                size={15}
                                color={colors.muted}
                                accessible={false}
                                importantForAccessibility="no"
                            />
                            <Text style={styles.metaText}>{bpm} BPM</Text>
                        </View>
                    ) : null}
                    {challenge.timeSignature ? (
                        <View style={styles.metric}>
                            <Ionicons
                                name="musical-notes-outline"
                                size={15}
                                color={colors.muted}
                                accessible={false}
                                importantForAccessibility="no"
                            />
                            <Text style={styles.metaText}>{challenge.timeSignature}</Text>
                        </View>
                    ) : null}
                    {minutes ? (
                        <View style={styles.metric}>
                            <Ionicons
                                name="time-outline"
                                size={15}
                                color={colors.muted}
                                accessible={false}
                                importantForAccessibility="no"
                            />
                            <Text style={styles.metaText}>{minutes} min</Text>
                        </View>
                    ) : null}
                </View>
                {completed ? (
                    <Text style={styles.completed}>Completed</Text>
                ) : challenge.isCustom ? (
                    <Text style={styles.custom}>My challenge</Text>
                ) : null}
            </View>
        </Pressable>
    );
}
const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.lg,
        padding: 20,
        marginBottom: 14,
    },
    pressed: { backgroundColor: colors.surfaceRaised, borderColor: colors.accent },
    topRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 15,
        gap: 10,
    },
    tags: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1, flexWrap: "wrap" },
    categoryBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingVertical: 5,
        paddingHorizontal: 9,
        borderRadius: radii.sm,
    },
    category: {
        fontSize: 13,
        lineHeight: 20,
        fontWeight: "600",
    },
    difficulty: { fontSize: 13, lineHeight: 20, color: colors.muted },
    title: { ...typography.heading, fontSize: 22, lineHeight: 29, color: colors.text },
    description: {
        ...typography.body,
        fontSize: 15,
        lineHeight: 23,
        color: colors.muted,
        marginTop: 10,
    },
    bottomRow: {
        borderTopWidth: 1,
        borderTopColor: colors.border,
        marginTop: 16,
        paddingTop: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
    },
    metadata: { flexDirection: "row", gap: 14, flexWrap: "wrap" },
    metric: { flexDirection: "row", alignItems: "center", gap: 5 },
    metaText: { fontSize: 13, fontWeight: "500", lineHeight: 20, color: colors.text },
    completed: { fontSize: 13, fontWeight: "600", lineHeight: 20, color: colors.success },
    custom: { fontSize: 13, lineHeight: 20, color: colors.muted },
});

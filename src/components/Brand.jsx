import { StyleSheet, Text, View } from "react-native";
import { colors } from "../constants/theme";

export default function Brand({ compact = false, inverse = false, tone, style }) {
    const light = inverse || tone === "inverse";
    const markColor = light ? colors.beat : colors.primary;
    const headColor = light ? colors.ink : colors.surface;
    return (
        <View
            accessibilityLabel="Flaminary"
            style={[styles.brand, compact && styles.compact, style]}
        >
            <View
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                style={styles.mark}
            >
                <View style={[styles.drumBody, { backgroundColor: markColor }]} />
                <View
                    style={[
                        styles.drumHead,
                        { backgroundColor: headColor, borderColor: markColor },
                    ]}
                />
                <View style={[styles.lug, styles.leftLug, { backgroundColor: headColor }]} />
                <View style={[styles.lug, styles.rightLug, { backgroundColor: headColor }]} />
                <View style={[styles.stickOne, { backgroundColor: markColor }]} />
                <View style={[styles.stickTwo, { backgroundColor: markColor }]} />
            </View>
            <Text
                numberOfLines={1}
                style={[styles.name, compact && styles.compactName, light && styles.inverseName]}
            >
                Flaminary
            </Text>
        </View>
    );
}
const styles = StyleSheet.create({
    brand: { flexDirection: "row", alignItems: "center", gap: 11 },
    compact: { gap: 8 },
    mark: { width: 40, height: 40 },
    drumBody: {
        position: "absolute",
        left: 6,
        top: 20,
        width: 28,
        height: 13,
        borderRadius: 3,
        backgroundColor: colors.primary,
    },
    drumHead: {
        position: "absolute",
        left: 6,
        top: 16,
        width: 28,
        height: 9,
        borderRadius: 14,
        backgroundColor: colors.surface,
        borderWidth: 2,
        borderColor: colors.primary,
    },
    lug: { position: "absolute", top: 25, width: 2, height: 6, backgroundColor: colors.surface },
    leftLug: { left: 12 },
    rightLug: { left: 26 },
    stickOne: {
        position: "absolute",
        left: 6,
        top: 10,
        width: 18,
        height: 2,
        borderRadius: 2,
        backgroundColor: colors.primary,
        transform: [{ rotate: "25deg" }],
    },
    stickTwo: {
        position: "absolute",
        left: 17,
        top: 7,
        width: 18,
        height: 2,
        borderRadius: 2,
        backgroundColor: colors.primary,
        transform: [{ rotate: "25deg" }],
    },
    name: {
        fontSize: 24,
        fontWeight: "700",
        color: colors.ink,
        lineHeight: 31,
        letterSpacing: -0.7,
        flexShrink: 1,
    },
    compactName: { fontSize: 21, lineHeight: 28, letterSpacing: -0.5 },
    inverseName: { color: colors.onInk },
});

import { StyleSheet, View } from "react-native";
import { colors } from "../constants/theme";

export default function BeatStrip({ count = 4, tone = "light", style }) {
    const units = Math.max(1, Math.min(12, Math.floor(Number(count) || 4)));
    const dark = tone === "dark";

    return (
        <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.strip, style]}
        >
            {Array.from({ length: units }, (_, index) => (
                <View
                    key={index}
                    style={[
                        styles.beat,
                        dark && styles.darkBeat,
                        index === 0 && styles.firstBeat,
                        index === 0 && dark && styles.firstDarkBeat,
                    ]}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    strip: { flexDirection: "row", alignItems: "center", gap: 6, height: 22, width: "100%" },
    beat: { flex: 1, height: 8, borderRadius: 2, backgroundColor: colors.border },
    darkBeat: { backgroundColor: colors.inkMuted, opacity: 0.4 },
    firstBeat: { height: 20, backgroundColor: colors.primary },
    firstDarkBeat: { backgroundColor: colors.beat, opacity: 1 },
});

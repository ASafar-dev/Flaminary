import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radii, typography } from "../constants/theme";

export default function AppTextInput({
    label,
    error,
    style,
    containerStyle,
    onFocus,
    onBlur,
    multiline,
    ...props
}) {
    const [focused, setFocused] = useState(false);
    return (
        <View style={[styles.field, containerStyle]}>
            {label ? <Text style={styles.label}>{label}</Text> : null}
            <TextInput
                placeholderTextColor={colors.muted}
                selectionColor={colors.primary}
                underlineColorAndroid="transparent"
                accessibilityLabel={label || props.accessibilityLabel || props.placeholder}
                multiline={multiline}
                textAlignVertical={multiline ? "top" : "center"}
                {...props}
                onFocus={(event) => {
                    setFocused(true);
                    if (onFocus) onFocus(event);
                }}
                onBlur={(event) => {
                    setFocused(false);
                    if (onBlur) onBlur(event);
                }}
                style={[
                    styles.input,
                    multiline && styles.multiline,
                    style,
                    focused && styles.focused,
                    error && styles.invalid,
                ]}
            />
            {error ? (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                    {error}
                </Text>
            ) : null}
        </View>
    );
}
const styles = StyleSheet.create({
    field: { marginBottom: 16 },
    label: { ...typography.label, color: colors.text, marginBottom: 9 },
    input: {
        minHeight: 54,
        backgroundColor: colors.surface,
        color: colors.text,
        borderColor: colors.inputBorder,
        borderWidth: 1,
        borderRadius: radii.md,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
        lineHeight: 24,
    },
    multiline: { minHeight: 124 },
    focused: {
        borderColor: colors.primary,
        borderWidth: 2,
        paddingHorizontal: 13,
        paddingVertical: 11,
    },
    invalid: {
        borderColor: colors.error,
        backgroundColor: colors.errorSurface,
        borderWidth: 2,
        paddingHorizontal: 13,
        paddingVertical: 11,
    },
    error: { ...typography.small, color: colors.error, marginTop: 8, marginLeft: 2 },
});

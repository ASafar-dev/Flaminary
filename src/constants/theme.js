export const colors = {
    background: "#F7F2EC",
    surface: "#FFFEFC",
    card: "#FFFEFC",
    surfaceRaised: "#F0E7DD",
    border: "#DED4CA",
    inputBorder: "#9C8E81",
    text: "#292521",
    muted: "#6D6259",
    subtle: "#7A7067",
    primary: "#9F412C",
    onPrimary: "#FFFAF5",
    accent: "#B96942",
    ink: "#272522",
    onInk: "#FFF9F2",
    inkMuted: "#D9CEC4",
    beat: "#EDB981",
    primarySurface: "#F8E7DD",
    focusRing: "#D7A591",
    groove: "#9F412C",
    grooveSurface: "#F8E7DD",
    fill: "#6A5269",
    fillSurface: "#F0E8F0",
    success: "#35644B",
    successSurface: "#EEF5EF",
    successBorder: "#BFD4C4",
    error: "#AC263E",
    errorSurface: "#FFF0F2",
    errorBorder: "#E9BBC4",
};
export const spacing = { xs: 4, sm: 8, md: 12, lg: 20, xl: 24, xxl: 32, screen: 24 };
export const radii = { sm: 8, md: 14, lg: 16, pill: 14 };
export const typography = {
    eyebrow: { fontSize: 12, fontWeight: "600", lineHeight: 18, letterSpacing: 1.3 },
    title: { fontSize: 34, fontWeight: "700", lineHeight: 41, letterSpacing: -1 },
    heading: { fontSize: 24, fontWeight: "600", lineHeight: 31, letterSpacing: -0.5 },
    body: { fontSize: 16, lineHeight: 25 },
    small: { fontSize: 14, lineHeight: 21 },
    label: { fontSize: 15, fontWeight: "600", lineHeight: 22 },
};
export const theme = { colors, spacing, radii, typography };
export default theme;

import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../constants/theme";

export default function PracticeTabs() {
    const insets = useSafeAreaInsets();
    return (
        <Tabs
            initialRouteName="today"
            backBehavior="history"
            screenOptions={{
                headerShown: false,
                sceneStyle: { backgroundColor: colors.background },
                tabBarActiveTintColor: colors.primary,
                tabBarActiveBackgroundColor: colors.primarySurface,
                tabBarInactiveTintColor: colors.muted,
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                    height: 64 + Math.max(insets.bottom, 10),
                    paddingTop: 6,
                    paddingHorizontal: 12,
                    paddingBottom: Math.max(insets.bottom, 10),
                },
                tabBarItemStyle: { borderRadius: 12, marginHorizontal: 4 },
                tabBarLabelStyle: { fontSize: 12, lineHeight: 16, fontWeight: "600", flexShrink: 0 },
            }}
        >
            <Tabs.Screen
                name="today"
                options={{
                    title: "Today",
                    tabBarAccessibilityLabel: "Today",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons
                            accessible={false}
                            importantForAccessibility="no"
                            name="musical-notes-outline"
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="explore"
                options={{
                    title: "Challenges",
                    tabBarAccessibilityLabel: "Challenges",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons
                            accessible={false}
                            importantForAccessibility="no"
                            name="albums-outline"
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="progress"
                options={{
                    title: "Progress",
                    tabBarAccessibilityLabel: "Progress",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons
                            accessible={false}
                            importantForAccessibility="no"
                            name="stats-chart-outline"
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}

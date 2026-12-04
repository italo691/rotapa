import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Tabs } from "expo-router/js-tabs";
import { CalendarDays, House, Plus, Users } from "lucide-react-native";
export const unstable_settings = { anchor: "index" };
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="initialRoute"
      detachInactiveScreens={false}
      screenOptions={{
        freezeOnBlur: false,
        animation: "none",
        headerShown: false,
        headerStyle: { backgroundColor: "white" },
        headerTintColor: "black",
        headerTitleStyle: { fontWeight: "700" },
        sceneStyle: { backgroundColor: "white" },
        tabBarActiveTintColor: "#000",
        tabBarInactiveTintColor: "#000",
        tabBarActiveBackgroundColor: "#B4EEEA",
        tabBarStyle: {
          height: 70 + insets.bottom,
          paddingBottom: insets.bottom,
          backgroundColor: "white",
          borderTopColor: "#A8B8DC",
          borderTopWidth: 1,
        },
        tabBarItemStyle: {
          minHeight: 56,
          paddingVertical: 4,
          borderRadius: 18,
          marginHorizontal: 3,
          marginTop: 5,
          marginBottom: 5,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ color, size }) => (
            <House color={color} size={size} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="create-combo"
        options={{
          title: "Criar",
          tabBarIcon: ({ color, size }) => (
            <Plus color={color} size={size} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Reservas",
          tabBarIcon: ({ color, size }) => (
            <CalendarDays color={color} size={size} strokeWidth={2.5} />
          ),
        }}
      />
      <Tabs.Screen
        name="partners"
        options={{
          title: "Parceiros",
          tabBarIcon: ({ color, size }) => (
            <Users color={color} size={size} strokeWidth={2.5} />
          ),
        }}
      />
    </Tabs>
  );
}

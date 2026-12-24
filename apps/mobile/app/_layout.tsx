import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

export default function RootLayout() {
  const isDark = useColorScheme() === "dark";
  const backgroundColor = isDark ? "#101714" : "#F7F8F5";

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} backgroundColor={backgroundColor} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }} />
    </>
  );
}

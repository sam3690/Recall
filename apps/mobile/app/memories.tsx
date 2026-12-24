import { Link } from "expo-router";
import { StyleSheet, Text, View, useColorScheme } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const light = { background: "#F7F8F5", ink: "#17211D", muted: "#66736B", accent: "#245B48", empty: "#66736B" };
const dark = { background: "#101714", ink: "#F2F6F3", muted: "#B0BDB5", accent: "#75D5A8", empty: "#A0ADA5" };

export default function MemoriesScreen() {
  const colors = useColorScheme() === "dark" ? dark : light;
  const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background, padding: 24 },
    back: { color: colors.accent, fontSize: 15, fontWeight: "600" },
    content: { flex: 1, paddingTop: 54 },
    eyebrow: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
    title: { color: colors.ink, fontSize: 30, fontWeight: "700", marginTop: 7 },
    body: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 10 },
    empty: { color: colors.empty, textAlign: "center", marginTop: 110, fontSize: 13 },
  });
  return (
    <SafeAreaView style={styles.screen}>
      <Link href="/" style={styles.back}>‹  Home</Link>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>YOUR KNOWLEDGE</Text>
        <Text style={styles.title}>Memories</Text>
        <Text style={styles.body}>Your saved conversations, notes, and useful details will live here.</Text>
        <Text style={styles.empty}>Nothing saved yet.</Text>
      </View>
    </SafeAreaView>
  );
}

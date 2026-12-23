import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MemoriesScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <Link href="/" style={styles.back}>‹  Home</Link>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>YOUR KNOWLEDGE</Text>
        <Text style={styles.title}>Memories</Text>
        <Text style={styles.body}>
          Your saved conversations, notes, and useful details will live here.
        </Text>
        <Text style={styles.empty}>Nothing saved yet.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F8F5", padding: 24 },
  back: { color: "#245B48", fontSize: 15, fontWeight: "600" },
  content: { flex: 1, paddingTop: 54 },
  eyebrow: { color: "#78827C", fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  title: { color: "#17211D", fontSize: 30, fontWeight: "700", marginTop: 7 },
  body: { color: "#78827C", fontSize: 14, lineHeight: 21, marginTop: 10 },
  empty: { color: "#9AA39D", textAlign: "center", marginTop: 110, fontSize: 13 },
});

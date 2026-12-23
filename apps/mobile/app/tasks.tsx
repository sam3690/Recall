import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TasksScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <Link href="/" style={styles.back}>‹  Home</Link>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>FOLLOW THROUGH</Text>
        <Text style={styles.title}>Tasks</Text>
        <Text style={styles.body}>
          Suggested action items will appear here for you to review and confirm.
        </Text>
        <Text style={styles.empty}>No tasks to review.</Text>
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

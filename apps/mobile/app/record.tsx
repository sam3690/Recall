import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RecordScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <Link href="/" style={styles.back}>‹  Home</Link>
      <View style={styles.content}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>●</Text>
        </View>
        <Text style={styles.title}>Recording comes next.</Text>
        <Text style={styles.body}>
          This screen is a placeholder. The next milestone adds microphone
          permission, foreground recording controls, local audio storage, and
          session history.
        </Text>
        <Text style={styles.caption}>
          Recall only records when you choose to start.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F8F5", padding: 24 },
  back: { color: "#245B48", fontSize: 15, fontWeight: "600" },
  content: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 18 },
  icon: { width: 76, height: 76, borderRadius: 26, backgroundColor: "#E7F0EA", alignItems: "center", justifyContent: "center" },
  iconText: { color: "#245B48", fontSize: 26 },
  title: { color: "#17211D", fontWeight: "700", fontSize: 23, marginTop: 25, textAlign: "center" },
  body: { color: "#78827C", fontSize: 14, lineHeight: 22, textAlign: "center", marginTop: 12 },
  caption: { color: "#245B48", fontSize: 12, fontWeight: "600", marginTop: 25 },
});

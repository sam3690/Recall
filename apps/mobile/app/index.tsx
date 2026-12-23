import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const colors = {
  background: "#F7F8F5",
  surface: "#FFFFFF",
  ink: "#17211D",
  muted: "#78827C",
  accent: "#245B48",
  accentSoft: "#E7F0EA",
  border: "#E7EBE6",
};

function ActionCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: "/record" | "/memories" | "/tasks";
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.actionCard,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.actionCopy}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardDescription}>{description}</Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </Pressable>
    </Link>
  );
}

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR PERSONAL MEMORY</Text>
          <Text style={styles.wordmark}>Recall</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>R</Text>
        </View>
      </View>

      <View style={styles.intro}>
        <Text style={styles.greeting}>Make it memorable.</Text>
        <Text style={styles.subtitle}>
          Capture a conversation today. Find what matters when you need it.
        </Text>
      </View>

      <Link href="/record" asChild>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.recordCard,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.recordIcon}>
            <View style={styles.recordDot} />
          </View>
          <View style={styles.recordCopy}>
            <Text style={styles.recordTitle}>Start a recording</Text>
            <Text style={styles.recordSubtitle}>
              Save a conversation to come back to
            </Text>
          </View>
          <Text style={styles.recordArrow}>↗</Text>
        </Pressable>
      </Link>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your space</Text>
        <Text style={styles.sectionHint}>A little at a time</Text>
      </View>

      <View style={styles.actions}>
        <ActionCard
          title="Memories"
          description="Browse saved conversations and notes"
          href="/memories"
        />
        <ActionCard
          title="Tasks"
          description="Review actions worth following up"
          href="/tasks"
        />
      </View>

      <View style={styles.note}>
        <Text style={styles.noteMark}>✳</Text>
        <View style={styles.noteCopy}>
          <Text style={styles.noteTitle}>Your memory, your control</Text>
          <Text style={styles.noteBody}>
            Record only when you choose. Review what Recall extracts before it
            becomes part of your day.
          </Text>
        </View>
      </View>

      <Text style={styles.footer}>A clearer mind starts with remembering.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.7,
  },
  wordmark: {
    color: colors.ink,
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: -1.2,
    marginTop: 3,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.accent,
    fontWeight: "800",
    fontSize: 15,
  },
  intro: {
    marginTop: 52,
    marginBottom: 26,
  },
  greeting: {
    color: colors.ink,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -1.1,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
    maxWidth: 290,
  },
  recordCard: {
    minHeight: 112,
    borderRadius: 22,
    backgroundColor: colors.accent,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  recordIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  recordDot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },
  recordCopy: {
    flex: 1,
    marginLeft: 14,
  },
  recordTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  recordSubtitle: {
    color: "rgba(255,255,255,0.76)",
    fontSize: 12,
    marginTop: 6,
  },
  recordArrow: {
    color: "#FFFFFF",
    fontSize: 23,
    marginLeft: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 35,
    marginBottom: 14,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700",
  },
  sectionHint: {
    color: colors.muted,
    fontSize: 11,
  },
  actions: {
    gap: 10,
  },
  actionCard: {
    backgroundColor: colors.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 17,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
  },
  actionCopy: {
    flex: 1,
  },
  cardTitle: {
    color: colors.ink,
    fontWeight: "700",
    fontSize: 14,
  },
  cardDescription: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
  },
  arrow: {
    color: colors.muted,
    fontSize: 24,
    marginLeft: 12,
  },
  note: {
    flexDirection: "row",
    backgroundColor: colors.accentSoft,
    borderRadius: 17,
    padding: 16,
    marginTop: 24,
  },
  noteMark: {
    color: colors.accent,
    fontSize: 20,
    marginRight: 12,
  },
  noteCopy: {
    flex: 1,
  },
  noteTitle: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "700",
  },
  noteBody: {
    color: "#5E6D64",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  footer: {
    color: "#9AA39D",
    fontSize: 10,
    textAlign: "center",
    marginTop: "auto",
    paddingTop: 20,
    paddingBottom: 16,
  },
  pressed: {
    opacity: 0.82,
  },
});

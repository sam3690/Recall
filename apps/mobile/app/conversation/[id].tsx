
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { Link, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import { SafeAreaView } from "react-native-safe-area-context";

type SavedRecording = {
  id: string;
  uri: string;
  createdAt: string;
  durationMillis: number;
  title: string;
};

type LocalTranscript = {
  text: string;
  language: string;
  segments: {
    text: string;
    startMs: number;
    endMs: number;
  }[];
  createdAt: string;
  model: string;
};

const RECORDINGS_KEY = "@recall/local-recordings";
const TRANSCRIPTS_KEY = "@recall/local-transcripts";

const light = {
  background: "#F7F8F5",
  surface: "#FFFFFF",
  ink: "#17211D",
  muted: "#66736B",
  accent: "#245B48",
  accentSoft: "#E7F0EA",
  border: "#DCE4DD",
};

const dark = {
  background: "#101714",
  surface: "#1A2420",
  ink: "#F2F6F3",
  muted: "#B0BDB5",
  accent: "#75D5A8",
  accentSoft: "#203B30",
  border: "#34463C",
};

function formatDuration(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function ConversationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColorScheme() === "dark" ? dark : light;
  const styles = createStyles(colors);

  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [recording, setRecording] = useState<SavedRecording | null>(null);
  const [transcript, setTranscript] = useState<LocalTranscript | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingPlayback, setPendingPlayback] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadConversation() {
      try {
        const [recordingsJson, transcriptsJson] = await Promise.all([
          AsyncStorage.getItem(RECORDINGS_KEY),
          AsyncStorage.getItem(TRANSCRIPTS_KEY),
        ]);

        const recordings: SavedRecording[] = recordingsJson
          ? JSON.parse(recordingsJson)
          : [];

        const transcripts: Record<string, LocalTranscript> = transcriptsJson
          ? JSON.parse(transcriptsJson)
          : {};

        const found = recordings.find((item) => item.id === id);

        if (!active) return;

        setRecording(found ?? null);
        setTranscript(transcripts[id] ?? null);
      } catch {
        if (active) {
          Alert.alert(
            "Couldn't load conversation",
            "Your saved conversation data could not be read.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadConversation();

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (pendingPlayback && playerStatus.isLoaded) {
      player.play();
      setPendingPlayback(false);
    }
  }, [pendingPlayback, playerStatus.isLoaded, player]);

  const togglePlayback = () => {
    if (!recording) return;

    if (playerStatus.playing) {
      player.pause();
      return;
    }

    if (playerStatus.isLoaded) {
      player.play();
      return;
    }

    player.replace(recording.uri);
    setPendingPlayback(true);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Link href="/record" style={styles.back}>
          ‹  Recordings
        </Link>
        <Text style={styles.headerLabel}>CONVERSATION</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : !recording ? (
          <View style={styles.empty}>
            <Text style={styles.title}>Conversation not found</Text>
            <Text style={styles.muted}>
              This recording may have been deleted.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>SAVED CONVERSATION</Text>
              <Text style={styles.title}>{recording.title}</Text>
              <Text style={styles.muted}>
                {new Date(recording.createdAt).toLocaleString()}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Recording</Text>
              <Text style={styles.duration}>
                {formatDuration(recording.durationMillis)}
              </Text>
              <Text style={styles.muted}>Audio stored on this device</Text>

              <Pressable
                accessibilityRole="button"
                onPress={togglePlayback}
                style={({ pressed }) => [
                  styles.playButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.playButtonText}>
                  {playerStatus.playing ? "Ⅱ  Pause playback" : "▶  Play recording"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Transcript</Text>
              {transcript && (
                <Text style={styles.language}>
                  {transcript.language}
                </Text>
              )}
            </View>

            {transcript ? (
              <View style={styles.card}>
                <Text style={styles.transcript}>
                  {transcript.text}
                </Text>
                <Text style={styles.transcriptMeta}>
                  {transcript.segments.length} timestamped segments
                  {" · "}
                  {transcript.model}
                </Text>
              </View>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>
                  No transcript yet
                </Text>
                <Text style={styles.muted}>
                  Once offline transcription is available, the transcript
                  will appear here.
                </Text>
              </View>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Coming next</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.placeholderTitle}>Summary</Text>
              <Text style={styles.muted}>
                Key points and a concise conversation summary will appear here.
              </Text>
              <View style={styles.separator} />
              <Text style={styles.placeholderTitle}>Memories</Text>
              <Text style={styles.muted}>
                Useful personal details, ideas, preferences, and commitments
                extracted from this conversation will appear here.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: typeof light) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: 24,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    back: {
      color: colors.accent,
      fontSize: 14,
      fontWeight: "600",
    },
    headerLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 1.5,
    },
    content: {
      padding: 24,
      paddingBottom: 40,
    },
    intro: {
      marginTop: 20,
      marginBottom: 24,
    },
    eyebrow: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 1.5,
    },
    title: {
      color: colors.ink,
      fontSize: 27,
      fontWeight: "700",
      marginTop: 9,
      marginBottom: 8,
    },
    muted: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 5,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 18,
      marginBottom: 20,
    },
    sectionTitle: {
      color: colors.ink,
      fontSize: 16,
      fontWeight: "700",
    },
    duration: {
      color: colors.ink,
      fontSize: 38,
      fontWeight: "300",
      marginTop: 15,
    },
    playButton: {
      backgroundColor: colors.accent,
      borderRadius: 13,
      padding: 16,
      alignItems: "center",
      marginTop: 20,
    },
    playButtonText: {
      color: "#FFFFFF",
      fontWeight: "700",
      fontSize: 13,
    },
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 10,
      marginBottom: 13,
    },
    language: {
      color: colors.accent,
      fontSize: 11,
      fontWeight: "700",
    },
    transcript: {
      color: colors.ink,
      fontSize: 14,
      lineHeight: 23,
    },
    transcriptMeta: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 15,
    },
    empty: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 22,
      marginBottom: 20,
    },
    emptyTitle: {
      color: colors.ink,
      fontSize: 14,
      fontWeight: "700",
    },
    placeholderTitle: {
      color: colors.ink,
      fontSize: 13,
      fontWeight: "700",
      marginTop: 3,
    },
    separator: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 16,
    },
    loader: {
      marginTop: 60,
    },
    pressed: {
      opacity: 0.8,
    },
  });
}

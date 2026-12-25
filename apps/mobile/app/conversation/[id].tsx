
import { useEffect, useState } from "react";
import {
  analyzeConversation,
  type ConversationAnalysis,
} from "../../src/services/conversation-analysis";

import type { LocalTranscript } from "../../src/services/local-transcription";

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

// type LocalTranscript = {
//   text: string;
//   language: string;
//   segments: {
//     text: string;
//     startMs: number;
//     endMs: number;
//   }[];
//   createdAt: string;
//   model: string;
// };

const RECORDINGS_KEY = "@recall/local-recordings";
const TRANSCRIPTS_KEY = "@recall/local-transcripts";
const ANALYSES_KEY = "@recall/conversation-analyses";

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

    const [analysis, setAnalysis] = useState<ConversationAnalysis | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisProgress, setAnalysisProgress] = useState("");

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
        const [recordingsJson, transcriptsJson, analysesJson] = await Promise.all([
                AsyncStorage.getItem(RECORDINGS_KEY),
                AsyncStorage.getItem(TRANSCRIPTS_KEY),
                AsyncStorage.getItem(ANALYSES_KEY),
            ]);

        const recordings: SavedRecording[] = recordingsJson
          ? JSON.parse(recordingsJson)
          : [];

        const transcripts: Record<string, LocalTranscript> = transcriptsJson
          ? JSON.parse(transcriptsJson)
          : {};

        const analyses: Record<string, ConversationAnalysis> = analysesJson
            ? JSON.parse(analysesJson)
            : {};

        const found = recordings.find((item) => item.id === id);

        if (!active) return;

        setRecording(found ?? null);
        setTranscript(transcripts[id] ?? null);
        setAnalysis(analyses[id] ?? null);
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

  const runAnalysis = async () => {
    if (!transcript || !id || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisProgress("Preparing on-device AI...");

    try {
        const result = await analyzeConversation(
        id,
        transcript,
        ({ stage, progress }) => {
            const percentage = Math.round(progress * 100);

            if (stage === "downloading") {
            setAnalysisProgress(`Downloading AI model: ${percentage}%`);
            } else if (stage === "loading") {
            setAnalysisProgress("Loading AI model...");
            } else {
            setAnalysisProgress("Analyzing conversation...");
            }
        },
        );

        const savedJson = await AsyncStorage.getItem(ANALYSES_KEY);
        const saved: Record<string, ConversationAnalysis> = savedJson
        ? JSON.parse(savedJson)
        : {};

        saved[id] = result;

        await AsyncStorage.setItem(ANALYSES_KEY, JSON.stringify(saved));

        setAnalysis(result);
        setAnalysisProgress("");
    } catch (error) {
        Alert.alert(
        "Analysis failed",
        error instanceof Error
            ? error.message
            : "Something went wrong during on-device analysis.",
        );
    } finally {
        setIsAnalyzing(false);
    }
    };

    const updateCandidateStatus = async (
    candidateId: string,
    status: "approved" | "rejected",
    ) => {
    if (!analysis || !id) return;

    const updated: ConversationAnalysis = {
        ...analysis,
        candidates: analysis.candidates.map((candidate) =>
        candidate.id === candidateId
            ? { ...candidate, status }
            : candidate,
        ),
    };

    const savedJson = await AsyncStorage.getItem(ANALYSES_KEY);
    const saved: Record<string, ConversationAnalysis> = savedJson
        ? JSON.parse(savedJson)
        : {};

    saved[id] = updated;

    await AsyncStorage.setItem(ANALYSES_KEY, JSON.stringify(saved));
    setAnalysis(updated);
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
                <Text style={styles.sectionTitle}>AI Analysis</Text>
                {analysis && (
                    <Text style={styles.language}>ON DEVICE</Text>
                )}
                </View>

                <View style={styles.card}>
                {!transcript ? (
                    <Text style={styles.muted}>
                    A transcript is required before this conversation can be analyzed.
                    </Text>
                ) : (
                    <>
                    <Text style={styles.placeholderTitle}>
                        {analysis ? "Analysis available" : "Understand this conversation"}
                    </Text>

                    <Text style={styles.muted}>
                        Generate a summary, key points and potential personal memories
                        using the on-device language model.
                    </Text>

                    <Pressable
                        accessibilityRole="button"
                        disabled={isAnalyzing}
                        onPress={runAnalysis}
                        style={({ pressed }) => [
                        styles.playButton,
                        (pressed || isAnalyzing) && styles.pressed,
                        ]}
                    >
                        {isAnalyzing ? (
                        <ActivityIndicator color="#FFFFFF" />
                        ) : (
                        <Text style={styles.playButtonText}>
                            {analysis ? "↻  Regenerate analysis" : "✦  Analyze conversation"}
                        </Text>
                        )}
                    </Pressable>

                    {isAnalyzing && (
                        <Text style={styles.muted}>{analysisProgress}</Text>
                    )}
                    </>
                )}
                </View>

                {analysis && (
                <>
                    <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Summary</Text>
                    </View>

                    <View style={styles.card}>
                    <Text style={styles.transcript}>{analysis.summary}</Text>

                    {analysis.keyPoints.length > 0 && (
                        <>
                        <View style={styles.separator} />
                        <Text style={styles.placeholderTitle}>Key points</Text>

                        {analysis.keyPoints.map((point, index) => (
                            <Text key={index} style={styles.keyPoint}>
                            •  {point}
                            </Text>
                        ))}
                        </>
                    )}
                    </View>

                    <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                        Potential memories ({analysis.candidates.length})
                    </Text>
                    </View>

                    {analysis.candidates.length === 0 ? (
                    <View style={styles.empty}>
                        <Text style={styles.muted}>
                        No sufficiently supported memory candidates were found.
                        </Text>
                    </View>
                    ) : (
                    analysis.candidates.map((candidate) => (
                        <View key={candidate.id} style={styles.card}>
                        <View style={styles.memoryHeader}>
                            <Text style={styles.memoryCategory}>
                            {candidate.category.replace("_", " ").toUpperCase()}
                            </Text>

                            <Text style={styles.memoryStatus}>
                            {candidate.status.toUpperCase()}
                            </Text>
                        </View>

                        <Text style={styles.memoryContent}>
                            {candidate.content}
                        </Text>

                        <Text style={styles.evidence}>
                            Evidence: "{candidate.evidence.quote}"
                        </Text>

                        <Text style={styles.transcriptMeta}>
                            {formatDuration(candidate.evidence.startMs)} -{" "}
                            {formatDuration(candidate.evidence.endMs)}
                            {" · "}
                            Confidence: {Math.round(candidate.confidence * 100)}%
                        </Text>

                        {candidate.status === "pending" && (
                            <View style={styles.candidateActions}>
                            <Pressable
                                accessibilityRole="button"
                                onPress={() =>
                                void updateCandidateStatus(candidate.id, "approved")
                                }
                                style={styles.approveButton}
                            >
                                <Text style={styles.approveButtonText}>Approve</Text>
                            </Pressable>

                            <Pressable
                                accessibilityRole="button"
                                onPress={() =>
                                void updateCandidateStatus(candidate.id, "rejected")
                                }
                                style={styles.rejectButton}
                            >
                                <Text style={styles.rejectButtonText}>Reject</Text>
                            </Pressable>
                            </View>
                        )}
                        </View>
                    ))
                    )}
                </>
                )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: typeof light) {
  return StyleSheet.create({
    keyPoint: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
    },

    memoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    },

    memoryCategory: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    },

    memoryStatus: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    },

    memoryContent: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 14,
    },

    evidence: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
    fontStyle: "italic",
    marginTop: 12,
    },

    candidateActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    },

    approveButton: {
    flex: 1,
    backgroundColor: colors.accent,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    },

    approveButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    },

    rejectButton: {
    flex: 1,
    backgroundColor: colors.accentSoft,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    },

    rejectButtonText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "700",
    },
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

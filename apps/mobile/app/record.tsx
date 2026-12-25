import Constants, { ExecutionEnvironment } from "expo-constants";
import { useCallback, useEffect, useState } from "react";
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
import { Link } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { deleteAsync } from "expo-file-system/legacy";
import { SafeAreaView } from "react-native-safe-area-context";
import type { LocalTranscript } from "../src/services/local-transcription";

type SavedRecording = {
  id: string;
  uri: string;
  createdAt: string;
  durationMillis: number;
  title: string;
};

const STORAGE_KEY = "@recall/local-recordings";
const TRANSCRIPTS_STORAGE_KEY = "@recall/local-transcripts";
const lightColors = {
  background: "#F7F8F5", surface: "#FFFFFF", ink: "#17211D",
  muted: "#66736B", accent: "#245B48", accentSoft: "#E7F0EA",
  border: "#DCE4DD", danger: "#B42318", buttonText: "#FFFFFF",
  notice: "#FFF4DF", noticeBorder: "#E8C98C",
};
const darkColors = {
  background: "#101714", surface: "#1A2420", ink: "#F2F6F3",
  muted: "#B0BDB5", accent: "#75D5A8", accentSoft: "#203B30",
  border: "#34463C", danger: "#FF8A80", buttonText: "#102219",
  notice: "#382D1B", noticeBorder: "#71572C",
};

function formatDuration(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function RecordScreen() {
  const colors = useColorScheme() === "dark" ? darkColors : lightColors;
  const styles = createStyles(colors);
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    directory: "document",
  });
  const recorderState = useAudioRecorderState(recorder, 250);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [recordings, setRecordings] = useState<SavedRecording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [permissionCanAskAgain, setPermissionCanAskAgain] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedUri, setSelectedUri] = useState<string | null>(null);
  const [pendingPlayback, setPendingPlayback] = useState(false);
  const [transcripts, setTranscripts] = useState<Record<string, LocalTranscript>>({});
  const [transcribingId, setTranscribingId] = useState<string | null>(null);
  const [transcriptionProgress, setTranscriptionProgress] = useState(0);
  const [transcriptionStage, setTranscriptionStage] = useState<string | null>(null);

  const isRecording = recorderState.isRecording;
  const hasActiveRecording = isRecording || isPaused;

  const loadRecordings = useCallback(async () => {
    try {
      const [stored, savedTranscripts] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(TRANSCRIPTS_STORAGE_KEY),
      ]);
      setRecordings(stored ? JSON.parse(stored) as SavedRecording[] : []);
      setTranscripts(savedTranscripts ? JSON.parse(savedTranscripts) as Record<string, LocalTranscript> : {});
    } catch {
      Alert.alert("Couldn't load recordings", "Your saved recording list could not be read.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecordings();
    AudioModule.getRecordingPermissionsAsync()
      .then((permission) => {
        setPermissionGranted(permission.granted);
        setPermissionCanAskAgain(permission.canAskAgain);
      })
      .catch(() => setPermissionGranted(false));

    void setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
    }).catch(() => undefined);
  }, [loadRecordings]);

  const persistRecordings = async (next: SavedRecording[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setRecordings(next);
  };

  const requestPermission = async () => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      setPermissionGranted(permission.granted);
      setPermissionCanAskAgain(permission.canAskAgain);
      return permission.granted;
    } catch {
      Alert.alert("Microphone unavailable", "Recall couldn't request microphone access.");
      return false;
    }
  };

  const startRecording = async () => {
    if (permissionGranted !== true && !(await requestPermission())) {
      Alert.alert(
        "Microphone access needed",
        permissionCanAskAgain
          ? "Allow microphone access to record a conversation."
          : "Microphone access is disabled. Enable it in your device settings to record.",
      );
      return;
    }

    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        interruptionMode: "doNotMix",
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsPaused(false);
    } catch (error) {
      Alert.alert(
        "Couldn't start recording",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  const pauseRecording = () => {
    recorder.pause();
    setIsPaused(true);
  };

  const resumeRecording = () => {
    recorder.record();
    setIsPaused(false);
  };

  const stopRecording = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      const durationMillis = recorder.getStatus().durationMillis;
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, interruptionMode: "doNotMix" });
      const uri = recorder.uri;

      if (!uri) throw new Error("The recording file wasn't created.");

      const createdAt = new Date().toISOString();
      const item: SavedRecording = {
        id: String(Date.now()),
        uri,
        createdAt,
        durationMillis,
        title: `Recording ${new Date(createdAt).toLocaleDateString()}`,
      };

      await persistRecordings([item, ...recordings]);
      setIsPaused(false);
      Alert.alert("Recording saved", "Your audio is saved on this device.");
    } catch (error) {
      Alert.alert(
        "Couldn't save recording",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };


  const runTranscription = async (item: SavedRecording) => {
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
      Alert.alert(
        "Development build required",
        "Offline transcription requires a custom development build. Your recording is safe. You can still record and play audio in Expo Go.",
      );
      return;
    }

    if (transcribingId) return;

    setTranscribingId(item.id);
    setTranscriptionProgress(0);
    setTranscriptionStage("Preparing");
    
    try {
      const { transcribeLocalRecording } = await import(
        "../src/services/local-transcription"
      );

      const transcript = await transcribeLocalRecording(item.uri, {
        onProgress: ({ stage, progress }) => {
          setTranscriptionStage(
            stage === "downloading-model" ? "Downloading Whisper model" :
            stage === "decoding" ? "Preparing audio" : "Transcribing offline",
          );
          setTranscriptionProgress(progress);
        },
      });
      const nextTranscripts = { ...transcripts, [item.id]: transcript };
      await AsyncStorage.setItem(TRANSCRIPTS_STORAGE_KEY, JSON.stringify(nextTranscripts));
      setTranscripts(nextTranscripts);
      Alert.alert("Transcription complete", "The transcript is available below this recording.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (
        /Failed to install react-native-audio-api|native module could not be found/i.test(
          message,
        )
      ) {
        Alert.alert(
          "Development build required",
          "Offline transcription requires native modules that aren't available in Expo Go. Your recording is safe. Install a custom development build to use Whisper.",
        );
      } else {
        Alert.alert("Transcription failed", message);
      }
    } finally {
      setTranscribingId(null);
      setTranscriptionStage(null);
      setTranscriptionProgress(0);
    }
  };

  const togglePlayback = (item: SavedRecording) => {
    if (selectedUri === item.uri && playerStatus.playing) {
      player.pause();
      return;
    }

    if (selectedUri === item.uri && playerStatus.isLoaded) {
      player.play();
      return;
    }

    player.pause();
    player.replace(item.uri);
    setSelectedUri(item.uri);
    setPendingPlayback(true);
  };

  useEffect(() => {
    if (pendingPlayback && playerStatus.isLoaded) {
      player.play();
      setPendingPlayback(false);
    }
  }, [pendingPlayback, playerStatus.isLoaded, player]);

  const deleteRecording = (item: SavedRecording) => {
    Alert.alert(
      "Delete recording?",
      "This permanently deletes the audio file from this device.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (selectedUri === item.uri) {
                player.pause();
                setSelectedUri(null);
                setPendingPlayback(false);
                player.replace(null);
              }
              await deleteAsync(item.uri, { idempotent: true });
              await persistRecordings(recordings.filter((recording) => recording.id !== item.id));
              const nextTranscripts = { ...transcripts };
              delete nextTranscripts[item.id];
              await AsyncStorage.setItem(TRANSCRIPTS_STORAGE_KEY, JSON.stringify(nextTranscripts));
              setTranscripts(nextTranscripts);
            } catch {
              Alert.alert("Couldn't delete recording", "Please try again.");
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Link href="/" style={styles.back}>‹  Home</Link>
        <Text style={styles.headerLabel}>CAPTURE</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>YOUR PERSONAL MEMORY</Text>
          <Text style={styles.title}>Capture the moment.</Text>
          <Text style={styles.subtitle}>
            Start when you're ready. Your recording stays on this device.
          </Text>
        </View>

        <View style={styles.recorderCard}>
          <View style={styles.statusRow}>
            <View style={[
              styles.statusDot,
              isRecording && styles.statusDotLive,
              isPaused && styles.statusDotPaused,
            ]} />
            <Text style={styles.statusText}>
              {isSaving ? "SAVING RECORDING" : isRecording ? "RECORDING" : isPaused ? "PAUSED" : "READY WHEN YOU ARE"}
            </Text>
          </View>

          <Text style={styles.timer}>{formatDuration(recorderState.durationMillis)}</Text>
          <Text style={styles.timerCaption}>
            {hasActiveRecording ? "Recording duration" : "Your next memory starts here"}
          </Text>

          {isSaving ? (
            <ActivityIndicator color={colors.accent} size="large" style={styles.loader} />
          ) : !hasActiveRecording ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start recording"
              onPress={startRecording}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <View style={styles.recordButtonDot} />
              <Text style={styles.primaryButtonText}>Start recording</Text>
            </Pressable>
          ) : (
            <View style={styles.controls}>
              <Pressable
                accessibilityRole="button"
                onPress={isPaused ? resumeRecording : pauseRecording}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryButtonText}>{isPaused ? "Resume" : "Pause"}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={stopRecording}
                style={({ pressed }) => [styles.stopButton, pressed && styles.pressed]}
              >
                <View style={styles.stopSquare} />
                <Text style={styles.stopButtonText}>Stop & save</Text>
              </Pressable>
            </View>
          )}

          <Text style={styles.privacyNote}>●  Recording only happens when you start it.</Text>
        </View>

        {permissionGranted === false && (
          <View style={styles.permissionNotice}>
            <Text style={styles.permissionTitle}>Microphone permission is off</Text>
            <Text style={styles.permissionBody}>
              Enable microphone access to capture audio on this device.
            </Text>
            <Pressable onPress={requestPermission}>
              <Text style={styles.permissionAction}>
                {permissionCanAskAgain ? "Allow microphone access" : "Try microphone permission again"}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Saved on this device</Text>
            <Text style={styles.sectionSubtitle}>Private local recordings</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{recordings.length}</Text>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.listLoader} />
        ) : recordings.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Nothing recorded yet</Text>
            <Text style={styles.emptyBody}>
              Your saved audio will appear here after you stop a recording.
            </Text>
          </View>
        ) : (
          <View style={styles.recordingList}>
            {recordings.map((item) => (
              <View key={item.id} style={styles.recordingItem}>
                <View style={styles.recordingRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      playerStatus.playing && selectedUri === item.uri
                        ? "Pause playback"
                        : "Play recording"
                    }
                    onPress={() => togglePlayback(item)}
                    style={styles.playButton}
                  >
                    <Text style={styles.playIcon}>
                      {selectedUri === item.uri && playerStatus.playing ? "Ⅱ" : "▶"}
                    </Text>
                  </Pressable>

                  <Link
                    href={{
                      pathname: "/conversation/[id]",
                      params: { id: item.id },
                    }}
                    asChild
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`View ${item.title}`}
                      style={styles.recordingInfo}
                    >
                      <Text style={styles.recordingTitle}>{item.title}</Text>
                      <Text style={styles.recordingMeta}>
                        {new Date(item.createdAt).toLocaleString()} ·{" "}
                        {formatDuration(item.durationMillis)}
                      </Text>
                      <Text style={styles.detailHint}>View conversation ›</Text>
                    </Pressable>
                  </Link>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Transcribe recording"
                    disabled={transcribingId === item.id}
                    onPress={() => void runTranscription(item)}
                    hitSlop={10}
                    style={[
                      styles.transcribeButton,
                      transcribingId === item.id && styles.disabledButton,
                    ]}
                  >
                    <Text style={styles.transcribeText}>
                      {transcribingId === item.id
                        ? "…"
                        : transcripts[item.id]
                          ? "✓"
                          : "TXT"}
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete recording"
                    onPress={() => deleteRecording(item)}
                    hitSlop={10}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteText}>×</Text>
                  </Pressable>
                </View>

                {transcribingId === item.id && (
                  <Text style={styles.transcriptionProgress}>
                    {transcriptionStage ?? "Preparing"} ·{" "}
                    {Math.round(transcriptionProgress * 100)}%
                  </Text>
                )}

                {transcripts[item.id] && (
                  <View style={styles.transcriptCard}>
                    <Text style={styles.transcriptHeading}>
                      Transcript · {transcripts[item.id].language}
                    </Text>
                    <Text style={styles.transcriptText}>
                      {transcripts[item.id].text}
                    </Text>
                    <Text style={styles.transcriptMeta}>
                      {transcripts[item.id].segments.length} timestamped segments · Whisper Tiny
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: typeof lightColors) {  return StyleSheet.create({
  detailHint: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 5,
  },
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: 24, paddingTop: 10, paddingBottom: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  back: { color: colors.accent, fontSize: 15, fontWeight: "600" },
  headerLabel: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  content: { paddingHorizontal: 24, paddingBottom: 36 },
  intro: { marginTop: 24, marginBottom: 24 },
  eyebrow: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.7 },
  title: { color: colors.ink, fontSize: 29, fontWeight: "700", letterSpacing: -1, marginTop: 9 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8, maxWidth: 300 },
  recorderCard: {
    backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: 22, paddingTop: 22,
    paddingBottom: 20, alignItems: "center",
  },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#AAB3AD" },
  statusDotLive: { backgroundColor: "#D84D48" },
  statusDotPaused: { backgroundColor: "#D49B3D" },
  statusText: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1.3 },
  timer: { color: colors.ink, fontSize: 54, fontWeight: "300", letterSpacing: -2, fontVariant: ["tabular-nums"], marginTop: 25 },
  timerCaption: { color: colors.muted, fontSize: 12, marginTop: 2 },
  primaryButton: {
    marginTop: 29, height: 54, width: "100%", borderRadius: 16,
    backgroundColor: colors.accent, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 11,
  },
  recordButtonDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.buttonText },
  primaryButtonText: { color: colors.buttonText, fontSize: 14, fontWeight: "700" },
  controls: { flexDirection: "row", gap: 10, width: "100%", marginTop: 29 },
  secondaryButton: {
    flex: 1, height: 52, borderRadius: 15, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  secondaryButtonText: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  stopButton: {
    flex: 1.35, height: 52, borderRadius: 15, backgroundColor: colors.accent,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9,
  },
  stopSquare: { width: 10, height: 10, borderRadius: 2, backgroundColor: colors.buttonText },
  stopButtonText: { color: colors.buttonText, fontSize: 14, fontWeight: "700" },
  privacyNote: { color: colors.muted, fontSize: 10, marginTop: 19 },
  loader: { marginTop: 34, marginBottom: 18 },
  permissionNotice: { marginTop: 14, backgroundColor: colors.notice, borderWidth: 1, borderColor: colors.noticeBorder, borderRadius: 15, padding: 15 },
  permissionTitle: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  permissionBody: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  permissionAction: { color: colors.accent, fontSize: 12, fontWeight: "700", marginTop: 10 },
  sectionHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginTop: 30, marginBottom: 13,
  },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  sectionSubtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  countPill: {
    minWidth: 28, height: 28, borderRadius: 14, backgroundColor: colors.accentSoft,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 8,
  },
  countText: { color: colors.accent, fontSize: 12, fontWeight: "700" },
  listLoader: { marginTop: 28 },
  emptyState: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: 18, padding: 22, alignItems: "center",
  },
  emptyTitle: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  emptyBody: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 5, maxWidth: 230 },
  recordingList: { gap: 9 },
  recordingItem: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: 16, padding: 13,
  },
  recordingRow: { flexDirection: "row", alignItems: "center" },
  playButton: {
    width: 38, height: 38, borderRadius: 13, backgroundColor: colors.accentSoft,
    alignItems: "center", justifyContent: "center",
  },
  playIcon: { color: colors.accent, fontSize: 13 },
  recordingInfo: { flex: 1, marginLeft: 12 },
  recordingTitle: { color: colors.ink, fontSize: 12, fontWeight: "700" },
  recordingMeta: { color: colors.muted, fontSize: 10, marginTop: 4 },
  deleteButton: { width: 28, height: 32, alignItems: "center", justifyContent: "center", marginLeft: 5 },
  deleteText: { color: colors.danger, fontSize: 23, fontWeight: "300" },
  transcribeButton: { minWidth: 36, height: 32, borderRadius: 10, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", marginLeft: 5, paddingHorizontal: 7 },
  transcribeText: { color: colors.accent, fontSize: 10, fontWeight: "800" },
  disabledButton: { opacity: 0.45 },
  transcriptionProgress: { color: colors.muted, fontSize: 10, marginTop: 8 },
  transcriptCard: { marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: colors.accentSoft },
  transcriptHeading: { color: colors.accent, fontSize: 11, fontWeight: "800", marginBottom: 7 },
  transcriptText: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  transcriptMeta: { color: colors.muted, fontSize: 10, marginTop: 8 },
  pressed: { opacity: 0.78 },
  });
}

import * as FileSystem from "expo-file-system/legacy";
import { decodeAudioData } from "react-native-audio-api";
import { initWhisper } from "whisper.rn/index";

const MODEL_DIRECTORY = `${FileSystem.documentDirectory}models/`;
const MODEL_NAME = "ggml-tiny.bin";
const MODEL_URI = `${MODEL_DIRECTORY}${MODEL_NAME}`;
const MODEL_DOWNLOAD_URI =
  "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin";

const SAMPLE_RATE = 16_000;
const CHUNK_SECONDS = 30;
const CHUNK_OVERLAP_SECONDS = 2;
const CHUNK_SAMPLES = SAMPLE_RATE * CHUNK_SECONDS;
const CHUNK_STEP_SAMPLES =
  SAMPLE_RATE * (CHUNK_SECONDS - CHUNK_OVERLAP_SECONDS);
const MAX_THREADS = 2;

export type TranscriptSegment = {
  text: string;
  startMs: number;
  endMs: number;
};

export type LocalTranscript = {
  text: string;
  language: string;
  segments: TranscriptSegment[];
  createdAt: string;
  model: "whisper-tiny";
};

type TranscriptionProgress = {
  stage: "downloading-model" | "decoding" | "transcribing";
  progress: number;
};

type TranscriptionOptions = {
  onProgress?: (progress: TranscriptionProgress) => void;
};

function fileUriToPath(uri: string) {
  return uri.startsWith("file://") ? uri.slice(7) : uri;
}

export async function getLocalWhisperModelUri(
  onProgress?: (progress: number) => void,
): Promise<string> {
  if (!FileSystem.documentDirectory) {
    throw new Error("The app's document directory is unavailable.");
  }

  const modelInfo = await FileSystem.getInfoAsync(MODEL_URI);
  if (modelInfo.exists && !modelInfo.isDirectory && (modelInfo.size ?? 0) > 0) {
    onProgress?.(1);
    return MODEL_URI;
  }

  await FileSystem.makeDirectoryAsync(MODEL_DIRECTORY, {
    intermediates: true,
  });

  const temporaryUri = `${MODEL_URI}.download`;
  await FileSystem.deleteAsync(temporaryUri, { idempotent: true });

  const download = FileSystem.createDownloadResumable(
    MODEL_DOWNLOAD_URI,
    temporaryUri,
    {},
    ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      if (totalBytesExpectedToWrite > 0) {
        onProgress?.(totalBytesWritten / totalBytesExpectedToWrite);
      }
    },
  );

  try {
    const result = await download.downloadAsync();
    if (!result || result.status !== 200) {
      throw new Error(
        `Whisper model download failed (HTTP ${result?.status ?? "unknown"}).`,
      );
    }

    const downloaded = await FileSystem.getInfoAsync(temporaryUri);
    if (!downloaded.exists || downloaded.isDirectory || !downloaded.size) {
      throw new Error("The Whisper model download was incomplete.");
    }

    await FileSystem.moveAsync({ from: temporaryUri, to: MODEL_URI });
    onProgress?.(1);
    return MODEL_URI;
  } catch (error) {
    await FileSystem.deleteAsync(temporaryUri, { idempotent: true });
    throw error;
  }
}

function toMonoChunk(
  channels: Float32Array[],
  start: number,
  length: number,
): Float32Array {
  if (channels.length === 1) {
    return channels[0].slice(start, start + length);
  }

  const mono = new Float32Array(length);
  const channelCount = channels.length;

  for (let channelIndex = 0; channelIndex < channelCount; channelIndex += 1) {
    const channel = channels[channelIndex];
    for (let sampleIndex = 0; sampleIndex < length; sampleIndex += 1) {
      mono[sampleIndex] += channel[start + sampleIndex] / channelCount;
    }
  }

  return mono;
}

function toArrayBuffer(samples: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(samples.byteLength);
  new Float32Array(buffer).set(samples);
  return buffer;
}

/**
 * Transcribes a saved M4A recording fully on-device.
 *
 * react-native-audio-api 1.0.3 exposes decodeAudioData rather than the
 * streaming decoder API introduced in a later release. The source is therefore
 * decoded once at 16 kHz, then passed to Whisper in sequential 30-second
 * windows. The decoded AudioBuffer remains resident until transcription ends.
 */
export async function transcribeLocalRecording(
  recordingUri: string,
  options: TranscriptionOptions = {},
): Promise<LocalTranscript> {
  const modelUri = await getLocalWhisperModelUri((progress) => {
    options.onProgress?.({ stage: "downloading-model", progress });
  });

  options.onProgress?.({ stage: "decoding", progress: 0 });
  const audioBuffer = await decodeAudioData(recordingUri, SAMPLE_RATE);

  if (audioBuffer.numberOfChannels <= 0 || audioBuffer.length <= 0) {
    throw new Error("This recording doesn't contain decodable audio.");
  }

  if (audioBuffer.sampleRate !== SAMPLE_RATE) {
    throw new Error(
      `Audio decoder returned ${audioBuffer.sampleRate} Hz; expected ${SAMPLE_RATE} Hz.`,
    );
  }

  const channels = Array.from(
    { length: audioBuffer.numberOfChannels },
    (_, index) => audioBuffer.getChannelData(index),
  );
  const totalSamples = audioBuffer.length;

  let whisper: Awaited<ReturnType<typeof initWhisper>> | null = null;
  const segments: TranscriptSegment[] = [];
  let detectedLanguage = "unknown";

  try {
    whisper = await initWhisper({
      filePath: fileUriToPath(modelUri),
      useGpu: true,
      useCoreMLIos: true,
    });

    for (
      let chunkStartSample = 0;
      chunkStartSample < totalSamples;
      chunkStartSample += CHUNK_STEP_SAMPLES
    ) {
      const chunkLength = Math.min(
        CHUNK_SAMPLES,
        totalSamples - chunkStartSample,
      );
      if (chunkLength <= 0) break;

      const monoAudio = toMonoChunk(
        channels,
        chunkStartSample,
        chunkLength,
      );
      const pcmBuffer = toArrayBuffer(monoAudio);

      options.onProgress?.({
        stage: "transcribing",
        progress: chunkStartSample / totalSamples,
      });

      const { promise } = whisper.transcribeData(pcmBuffer, {
        language: "auto",
        translate: false,
        maxThreads: MAX_THREADS,
      });

      const result = await promise;
      if (result.isAborted) {
        throw new Error("Transcription was interrupted.");
      }

      if (result.language && detectedLanguage === "unknown") {
        detectedLanguage = result.language;
      }

      const chunkOffsetMs = Math.round(
        (chunkStartSample / SAMPLE_RATE) * 1000,
      );
      const overlapMs = CHUNK_OVERLAP_SECONDS * 1000;

      for (const segment of result.segments) {
        // Whisper timestamps are in 10 ms units.
        if (
          chunkStartSample > 0 &&
          segment.t1 * 10 <= overlapMs
        ) {
          continue;
        }

        segments.push({
          text: segment.text.trim(),
          startMs: Math.round(segment.t0 * 10) + chunkOffsetMs,
          endMs: Math.round(segment.t1 * 10) + chunkOffsetMs,
        });
      }
    }
  } finally {
    if (whisper) {
      await whisper.release();
    }
  }

  const text = segments.map((segment) => segment.text).filter(Boolean).join(" ").trim();
  if (!text) {
    throw new Error(
      "Whisper couldn't detect speech in this recording. Try a clearer recording.",
    );
  }

  options.onProgress?.({ stage: "transcribing", progress: 1 });

  return {
    text,
    language: detectedLanguage,
    segments,
    createdAt: new Date().toISOString(),
    model: "whisper-tiny",
  };
}

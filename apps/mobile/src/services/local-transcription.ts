import * as FileSystem from "expo-file-system/legacy";
import { openAudioDecodeStream } from "react-native-audio-api";
import { initWhisper } from "whisper.rn";

const MODEL_DIRECTORY = `${FileSystem.documentDirectory}models/`;
const MODEL_NAME = "ggml-tiny.bin";
const MODEL_URI = `${MODEL_DIRECTORY}${MODEL_NAME}`;
const MODEL_DOWNLOAD_URI =
  "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin";

const SAMPLE_RATE = 16_000;
const CHUNK_SECONDS = 30;
const CHUNK_OVERLAP_SECONDS = 2;
const CHUNK_SAMPLES = SAMPLE_RATE * CHUNK_SECONDS;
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

/**
 * Transcribes a saved recording fully on-device.
 *
 * The decoder reads 30-second windows at 16 kHz. Audio is never decoded into
 * one giant in-memory buffer, which is important for long recordings on a
 * 4 GB device.
 */
export async function transcribeLocalRecording(
  recordingUri: string,
  options: TranscriptionOptions = {},
): Promise<LocalTranscript> {
  const modelUri = await getLocalWhisperModelUri((progress) => {
    options.onProgress?.({ stage: "downloading-model", progress });
  });

  options.onProgress?.({ stage: "decoding", progress: 0 });
  const stream = await openAudioDecodeStream(recordingUri, {
    sampleRate: SAMPLE_RATE,
  });

  if (stream.numberOfChannels <= 0) {
    stream.close();
    throw new Error("This recording doesn't contain decodable audio.");
  }

  let whisper: Awaited<ReturnType<typeof initWhisper>> | null = null;
  const segments: TranscriptSegment[] = [];
  let detectedLanguage = "unknown";
  let processedSamples = 0;
  const totalSamples = stream.duration > 0
    ? Math.ceil(stream.duration * SAMPLE_RATE)
    : 0;

  try {
    whisper = await initWhisper({
      filePath: fileUriToPath(modelUri),
      useGpu: true,
      useCoreMLIos: true,
    });

    while (true) {
      if (processedSamples > 0) {
        await stream.seek(processedSamples / SAMPLE_RATE);
      }

      const audioBuffer = await stream.read(CHUNK_SAMPLES);
      if (!audioBuffer) break;

      const sampleCount = audioBuffer.length;
      if (sampleCount <= 0) break;

      // A final read containing only the already-transcribed overlap adds no
      // new audio, so skip it (this also handles exact 30-second boundaries).
      if (processedSamples > 0 && sampleCount <= CHUNK_OVERLAP_SECONDS * SAMPLE_RATE) {
        break;
      }

      const startSample = processedSamples;
      const channels = Array.from(
        { length: audioBuffer.numberOfChannels },
        (_, index) => audioBuffer.getChannelData(index),
      );
      const monoAudio = toMonoChunk(channels, 0, sampleCount);
      const pcmBuffer = monoAudio.buffer.slice(
        monoAudio.byteOffset,
        monoAudio.byteOffset + monoAudio.byteLength,
      );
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

      const chunkOffsetMs = Math.round((startSample / SAMPLE_RATE) * 1000);
      const overlapMs = CHUNK_OVERLAP_SECONDS * 1000;
      for (const segment of result.segments) {
        if (startSample > 0 && segment.t1 * 10 <= overlapMs) continue;
        segments.push({
          text: segment.text.trim(),
          startMs: Math.round(segment.t0 * 10) + chunkOffsetMs,
          endMs: Math.round(segment.t1 * 10) + chunkOffsetMs,
        });
      }

      const hasMoreThanOneChunk = sampleCount === CHUNK_SAMPLES;
      processedSamples = startSample + sampleCount -
        (hasMoreThanOneChunk ? CHUNK_OVERLAP_SECONDS * SAMPLE_RATE : 0);

      if (stream.duration > 0) {
        options.onProgress?.({
          stage: "transcribing",
          progress: Math.min(1, processedSamples / totalSamples),
        });
      }

      if (!hasMoreThanOneChunk) break;
    }
  } finally {
    stream.close();
    if (whisper) await whisper.release();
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

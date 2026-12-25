# Architecture overview

## 1. Architectural approach

Recall is an **offline-first, on-device personal memory assistant**. The first release must capture, transcribe, summarize, extract memories, store, and retrieve without a cloud service or network connection after model installation.

The mobile application is the product runtime. Do not introduce a remote API, database server, job queue, or object-storage service for the initial personal-use version. Keep the design modular enough to add optional sync or cloud inference later, but neither is a core dependency.

## 2. High-level system

```text
Expo + React Native application
  |
  +-- Foreground audio capture (expo-audio)
  +-- Local audio files (app document directory)
  +-- Native speech inference (whisper.rn / whisper.cpp)
  +-- Local language model inference (planned)
  +-- Local persistence (SQLite + file system, planned)
  +-- Keyword retrieval (SQLite FTS, planned)
  +-- Optional semantic retrieval (later, on-device)
```

### Mobile client

- Expo + React Native + TypeScript.
- Expo Router for navigation.
- Expo Go for UI-only work and supported capture testing.
- Custom development builds for native inference modules.
- Keep inference behind small service interfaces so model implementations can be replaced without rewriting screens.
- Do not load speech and language models simultaneously on memory-constrained devices.

### Device targets

The initial runtime target is iPhone 13 (A15 Bionic, 4 GB RAM), with Android support retained. Development-laptop performance is not a substitute for measuring on the phone.

Use conservative model sizes and benchmark cold start, inference speed, peak memory, battery use, and transcription quality on actual devices. The initial speech candidate is multilingual Whisper Tiny. It is a starting point, not a claim that Tiny is accurate enough for every Urdu-English conversation.

## 3. Capture and processing

```text
User starts recording
  -> local audio file
  -> user stops recording
  -> local audio decoder / resampler
  -> chunked speech transcription
  -> release speech model
  -> local language model (planned)
  -> summary and memory extraction (planned)
  -> local persistence and search (planned)
```

- Recording is explicit and user initiated. No covert or always-on capture.
- Preserve the original audio until the user deletes it.
- Whisper inference runs in bounded overlapping chunks. With the currently pinned stable audio decoder, decoding first creates a full 16 kHz AudioBuffer, so the decoded audio remains in memory during transcription. Measure peak memory on iPhone 13 and replace this with streaming decode when a compatible stable API is available.
- Keep timestamps and source identifiers for transcript segments and extracted memories.
- Process the speech model and language model sequentially to reduce memory pressure.
- If a stage fails, retain the source and any completed outputs so the user can retry.

## 4. Native speech inference

Use `whisper.rn` as the initial React Native binding for whisper.cpp. It requires native iOS and Android code and therefore a development/production build, not Expo Go.

- Download the multilingual model on demand into app-private storage.
- Model download requires internet once; inference must work in Airplane Mode afterwards.
- Start with Whisper Tiny multilingual. Do not use English-only model variants.
- Preserve the source language. Translation is disabled.
- Test Urdu, English, and Urdu-English code-switching with real recordings.
- Release the native model context after transcription before loading a local language model.
- Keep the speech provider behind a narrow service boundary.

The current implementation is an initial transcription slice. It uses the stable `decodeAudioData` API to decode the recording to 16 kHz before chunked Whisper inference. This is compatible with common local M4A/AAC recordings, but the full decoded AudioBuffer remains resident during inference. Model compatibility, memory use, timestamps, and performance still require physical-device validation.

## 5. Local data and provenance

Initial persistence uses the app file system and lightweight local metadata. SQLite is the planned system of record as structured memory features are introduced. Avoid adding a server database.

Each transcript segment and extracted memory should retain:
- source recording identifier
- start/end timestamp when available
- explicit vs inferred classification
- confidence or uncertainty when meaningful
- model and extraction schema version
- current/superseded/disputed state when applicable

Do not silently overwrite conflicting history. Keep original source evidence available and let the user correct extracted records.

## 6. Local model strategy

Speech recognition and language generation have different runtime constraints and should have independent adapters.

- Speech: whisper.cpp through `whisper.rn`.
- Language model: choose only after on-device benchmarking of small quantized models.
- Embeddings: defer until keyword search is working and a local model is justified.

For long transcripts, use bounded transcript chunks and combine structured results in a second pass. Validate structured output before saving. The model may return uncertainty or no result; it must not invent facts.

## 7. Privacy and offline behavior

- Core capture, transcription, analysis, storage, and retrieval must not require network access.
- Download model files explicitly and show download progress.
- Do not upload audio or transcripts by default.
- Keep recordings and derived data in app-private storage.
- Provide clear deletion/export controls as the product matures.
- Optional future sync must be opt-in and documented separately from core offline behavior.

## 8. Deferred architecture

The following are deliberately not part of the first personal-use release:
- NestJS API
- PostgreSQL / pgvector
- Redis / BullMQ
- S3-compatible object storage
- authentication and multi-user authorization
- cloud transcription or LLM APIs
- multi-agent orchestration

Reconsider these only when a concrete sync, multi-device, collaboration, or hosted-product requirement exists.

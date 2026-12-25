# Architecture decisions

Revisit decisions when implementation evidence changes the trade-offs.

## ADR-001: Expo + React Native + TypeScript

**Status:** Accepted.

Use Expo, React Native, TypeScript, and Expo Router for a shared iOS/Android app. Expo Go remains useful for UI iteration, but native inference requires a custom development build.

## ADR-002: Offline-first on-device architecture

**Status:** Accepted.

Recall's core capture, transcription, analysis, storage, and retrieval should run locally. Do not introduce a server API, remote database, object storage, or queue for the first personal-use release.

**Consequences:** More work is required to optimize native inference and local storage, but user data stays on device and core usage has no API cost or internet dependency.

## ADR-003: whisper.cpp through whisper.rn for speech

**Status:** Accepted for initial implementation; device validation pending.

Use multilingual Whisper Tiny as the first candidate. Do not use English-only variants. Keep translation disabled and preserve original language. Benchmark Urdu, English, and code-switching quality on iPhone 13 and Android devices before deciding whether a larger or specialized model is justified.

## ADR-004: Local persistence

**Status:** Accepted direction; SQLite schema to be introduced with structured memory.

Keep audio files in app-private storage. Use SQLite for structured records and FTS for initial keyword search. Do not add PostgreSQL or pgvector to the personal-use app without a demonstrated requirement.

## ADR-005: Sequential model loading and bounded audio chunks

**Status:** Accepted.

Transcribe sequentially in bounded overlapping chunks and release the Whisper context before loading a local language model. The currently pinned stable audio decoder decodes the full recording into an AudioBuffer first, so this does not yet bound decoded-audio memory. Measure peak memory on target devices and adopt a compatible stable streaming decoder when available.

## ADR-006: Optional cloud capabilities only

**Status:** Deferred.

Future sync, hosted APIs, or cloud inference may be offered as opt-in capabilities. They must not be required for the core workflow or silently upload recordings.

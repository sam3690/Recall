# Roadmap

Ship one working offline vertical slice at a time. The first runtime target is iPhone 13, with Android support retained.

## Milestone 0: Foundation and capture

- [x] Create repository and product/architecture documentation.
- [x] Create Expo Router mobile app.
- [x] Foreground recording, pause/resume/stop, playback, local recording list.
- [ ] Verify recording quality and lifecycle on physical iPhone and Android devices.

## Milestone 1: Offline transcription

- [x] Add whisper.rn native dependency.
- [x] Add on-demand multilingual Whisper Tiny model download.
- [x] Add local audio decoding/resampling and overlapping Whisper chunks.
- [ ] Replace full-file decode with streaming decode when a compatible stable API is available; measure peak memory on iPhone 13.
- [x] Add a transcription action to saved recordings.
- [x] Preserve detected language and segment timestamps in the transcription result.
- [x] Persist transcripts locally alongside recordings.
- [ ] Build custom iOS and Android development clients.
- [ ] Confirm native dependency integration with Expo SDK 58 / React Native 0.88.
- [ ] Verify audio decoding on iOS and Android recording formats.
- [ ] Test Urdu, English, and Urdu-English code-switching on iPhone 13.
- [ ] Test Airplane Mode after model download.
- [ ] Measure cold start, transcription speed, peak memory, battery, and thermal behavior.
- [ ] Decide whether Tiny quality is acceptable or Base is required.

## Milestone 2: Local summaries and memory extraction

- [ ] Benchmark small quantized local language models on iPhone 13.
- [ ] Choose model based on quality, RAM, speed, and license.
- [ ] Process speech and language models sequentially.
- [ ] Extract summary, key points, and potentially useful memories.
- [ ] Preserve seemingly minor details with importance ranking.
- [ ] Store explicit/inferred classification, confidence, provenance, and lifecycle state.
- [ ] Add user review and correction.

## Milestone 3: Local memory store and retrieval

- [ ] Introduce SQLite schema for recordings, transcripts, segments, and memories.
- [ ] Add SQLite FTS keyword search.
- [ ] Search across source conversations and derived memories.
- [ ] Show source and timestamp for retrieved information.
- [ ] Evaluate local embeddings only if keyword search is insufficient.

## Milestone 4: Product hardening

- [ ] Handle interrupted processing and recoverable retries.
- [ ] Add export, backup, and deletion across source and derived data.
- [ ] Test low-storage and low-memory conditions.
- [ ] Validate iOS and Android offline behavior.

## Later exploration

- Optional opt-in sync between devices.
- Optional cloud inference as a separate mode.
- Web/desktop clients.
- Commercial distribution after license and privacy review.

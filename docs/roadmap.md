# Roadmap

This is a sequence of validated increments, not a commitment to implement every planned subsystem at once.

## Milestone 0: Foundation

- [x] Create repository and product/architecture documentation.
- [x] Create minimal Expo Router mobile app.
- [ ] Run the app on iOS and Android with Expo Go.
- [ ] Agree on the first screen and recording interaction.

## Milestone 1: Capture vertical slice

- [ ] Microphone permission and clear permission-denied states.
- [ ] Foreground start/pause/resume/stop recording.
- [ ] Elapsed-time and recording-state UI.
- [ ] Persist audio file and session metadata locally.
- [ ] Session history and playback.
- [ ] Handle app interruption and failed saves.

## Milestone 2: Backend ingestion and transcription

- [ ] NestJS API skeleton and health endpoint.
- [ ] Authentication and per-user authorization.
- [ ] Private object storage and signed upload flow.
- [ ] Source/session persistence.
- [ ] Queue and processing-run state.
- [ ] Speech provider adapter and transcript persistence.

## Milestone 3: Structured understanding

- [ ] Versioned extraction schema and prompts.
- [ ] Summary, topics, key points, decisions, instructions, and possible tasks.
- [ ] Provenance to transcript segments and timestamps.
- [ ] Review/edit extracted content.
- [ ] Retry failed stages without repeating completed stages.

## Milestone 4: Search and recall

- [ ] Full-text search.
- [ ] Embedding provider and semantic retrieval.
- [ ] Hybrid retrieval and filters.
- [ ] Assistant responses grounded in retrieved sources.
- [ ] Source links and evidence coverage checks.
- [ ] Explicit insufficient-evidence behavior.

## Milestone 5: Tasks and reminders

- [ ] User review and confirmation flow.
- [ ] Task lifecycle and source references.
- [ ] Reminder scheduling and notifications.
- [ ] No implicit activation of model-extracted actions.

## Later exploration

- Import manual notes and documents.
- Optional speaker diarization.
- Web and desktop clients.
- Local transcription or other hybrid processing.
- Export, backup, and advanced retention controls.

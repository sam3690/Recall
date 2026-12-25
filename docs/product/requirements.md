# Product requirements

## 1. Product summary

Recall is an offline-first personal AI memory assistant. It listens to user-initiated conversations, summarizes them, extracts important and seemingly minor details, and makes that information searchable and retrievable later.

The user explicitly starts and stops a recording. Core processing and storage happen on the device. Internet access is needed only to install or download model files, not to use the core workflow.

## 2. Primary user journey

1. The user explicitly starts a recording.
2. Recall records locally and shows recording state and elapsed time.
3. The user pauses, resumes, or stops the recording.
4. The audio remains stored locally.
5. The user starts offline transcription.
6. Recall transcribes in the original language(s), preserving Urdu and English rather than translating by default.
7. A local language model produces a summary and candidate memories (planned).
8. The user reviews and corrects extracted information.
9. Recall stores the transcript, summary, and memories locally with source/timestamp provenance.
10. The user searches or asks a question later and receives answers grounded in saved sources.

## 3. Functional requirements

### Capture and source management

- Start, pause, resume, and stop a recording.
- Show elapsed time and recording state.
- Request and explain microphone permission.
- Save audio and metadata in app-private local storage.
- List, play, and delete recordings.
- Keep recording user initiated. No covert or always-on capture.
- Preserve source audio until the user deletes it.
- Support recovery from interrupted recordings where platform APIs permit.

### Offline transcription

- Run on-device with no network connection after model download.
- Download the model on demand and show progress.
- Start with multilingual Whisper Tiny, not an English-only variant.
- Preserve original language and script; translation is off by default.
- Support Urdu, English, and Urdu-English code-switching as a quality target.
- Transcribe long recordings in bounded overlapping chunks. Decoding should also be memory-bounded; the initial stable decoder currently materializes a full decoded AudioBuffer, so this remains a device-validation and optimization item.
- Save transcript text, detected language, and segment timestamps.
- Allow retry after failure without losing the original audio.
- Release speech-model memory after transcription.

Urdu-English code-switching quality is not assumed. It must be tested against representative recordings on the target device. A smaller model may trade accuracy for speed and memory.

### Summaries and memory extraction

A local language model should produce:
1. Conversation summary.
2. Key points.
3. Personal details and preferences.
4. People and relationships.
5. Ideas and observations.
6. Plans and commitments.
7. Useful facts and lessons.
8. Minor details that may matter later.

Preserve potentially useful details broadly and rank them by importance. Do not discard a detail merely because it appears minor. Do not turn every utterance into a permanent fact.

Every extracted memory should retain:
- source recording identifier
- supporting transcript segment and timestamp where available
- explicit vs inferred classification
- confidence or uncertainty where meaningful
- current, superseded, disputed, or uncertain status
- model/schema version

### Search and recall

- Search recordings, transcripts, summaries, and memories locally.
- Start with keyword search (SQLite FTS).
- Consider semantic search only after local keyword retrieval works and device constraints are measured.
- Return source recording and relevant timestamp with retrieved facts.
- Answer from retrieved evidence, not unsupported model recall.
- Say when available evidence is insufficient.
- Preserve conflicting historical information rather than silently overwriting it.

### User control

- User initiates and stops recording.
- User can review, correct, and delete recordings and derived memories.
- No automatic external upload.
- Any future sync or cloud processing must be opt-in.
- Recording conversations must respect applicable consent and privacy expectations.

## 4. Non-functional requirements

- Core workflow operates in Airplane Mode after model installation.
- iPhone 13 is the first performance target; Android remains supported.
- Measure memory, latency, battery, thermal behavior, and accuracy on real devices.
- Process speech and language models sequentially on memory-constrained devices.
- Long recordings use bounded chunks.
- Data stays in app-private local storage.
- No paid API or subscription is required for core use.
- Model licenses must be checked before redistributing model weights or commercializing.

## 5. Explicitly out of scope for the first release

- Always-on listening.
- Covert recording.
- Automatic phone-call recording.
- Real-time AI interpretation during capture.
- Cloud-required transcription or summarization.
- Autonomous task execution or sending messages.
- Complex multi-agent orchestration.
- Team collaboration, billing, and enterprise administration.
- Large language models that exceed practical device memory.

## 6. Quality measures

Track:
- recording completion and recovery success
- Urdu, English, and code-switch transcription quality
- transcription time relative to recording duration
- peak memory and battery use
- extraction precision and evidence coverage
- retrieval relevance and source correctness
- offline success rate

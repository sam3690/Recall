# Architecture overview

## 1. Architectural approach

Start with a mobile-first client and a modular backend. Keep a path open for web/desktop clients and optional local processing, but do not build those before the mobile capture-to-recall workflow works.

The first implementation should be a **modular monolith with asynchronous workers**, not a distributed microservice system. Modules can be separated later if scale or team boundaries justify it.

## 2. High-level system

```text
Expo Mobile App
  | HTTPS
  v
NestJS API
  |                 \
  v                  v
PostgreSQL        S3-compatible object storage
  |                  ^
  v                  |
Redis + BullMQ --> Processing workers
                       |
                       +--> Speech provider
                       +--> Language model provider
                       +--> Embedding provider
```

### Mobile client

- Expo + React Native + TypeScript.
- Expo Router for navigation.
- Start with foreground recording and session management.
- Use Expo-compatible APIs initially; evaluate a development build if background recording or other native capabilities become necessary.
- Keep API access and local persistence behind small service/repository interfaces.

Expo Go is the initial test environment, not a promise that every future native capability will run inside Expo Go. Background behavior and native integrations must be validated against current Expo and OS constraints.

### API

Planned NestJS modules:
- identity and users
- sources and recordings
- uploads and storage
- transcription
- processing orchestration
- summaries and extracted memories
- entities and relationships
- retrieval and assistant
- tasks and notifications

Keep business/domain logic independent from HTTP controllers and vendor SDKs.

### Persistence

PostgreSQL is the system of record. Use relational tables for important queryable concepts and JSONB only for flexible provider metadata or schema extensions.

pgvector is the initial candidate for semantic retrieval. Keep embeddings versioned by model/provider so they can be rebuilt.

Store original audio in private S3-compatible object storage. Database rows should contain object keys and metadata, not large audio blobs.

Redis + BullMQ can coordinate processing jobs. API and worker processes may share application modules but should run independently.

## 3. Ingestion and processing pipeline

```text
Source created
  -> upload complete
  -> queued
  -> transcribing
  -> analyzing
  -> indexing
  -> completed

Any stage may fail and be retried independently.
```

Persist each processing run and stage state. A retry should not redo a successful transcription merely because a later extraction step failed.

Normalize inputs into a common representation:
- source identifier and source type
- text content
- segments with optional timestamps/speaker labels
- metadata and original storage reference

Audio is the first adapter. Future adapters may support manual notes, PDFs, DOCX, images, and imported messages.

## 4. AI provider boundaries

Use separate interfaces because speech, language generation, and embeddings have different capabilities and lifecycle constraints.

```ts
interface SpeechProvider {
  transcribe(input: AudioInput, options?: TranscriptionOptions): Promise<Transcript>;
}

interface LanguageModelProvider {
  generateStructured<T>(
    input: StructuredGenerationInput,
    schema: JsonSchema,
  ): Promise<T>;
}

interface EmbeddingProvider {
  embed(texts: string[]): Promise<number[][]>;
}
```

Validate every structured model response against a schema. Store provider/model identifiers and prompt/schema versions with each processing run. Provider adapters should handle retries, timeouts, rate limits, and normalized errors.

## 5. Provenance and trust

Every extracted memory should record:
- source identifier
- supporting segment identifier(s), when available
- whether it is explicit or inferred
- model/prompt version
- confidence or uncertainty metadata where meaningful
- whether the user reviewed or confirmed it

Assistant answers should be assembled from retrieved evidence and link back to sources. The model must be allowed to say that the available sources do not answer the question.

When two sources conflict, retain both and represent the newer item as superseding the older one only when the relationship is supported or confirmed. Do not silently overwrite history.

## 6. Cloud and local processing

Initial direction: cloud-first transcription and AI analysis, with the architecture kept ready for hybrid processing.

The mobile app handles capture and temporary local storage. Cloud services handle transcription, summarization, structured extraction, embeddings, and retrieval initially.

Hybrid-ready does not automatically mean private. Security still requires explicit upload controls, access control, encrypted transport/storage, clear retention, deletion, and careful provider selection. Local transcription can be evaluated later without changing the domain contracts.

## 7. Initial data model candidates

- users
- sources
- audio_files
- transcripts
- transcript_segments
- speakers
- summaries
- topics
- entities
- memories
- memory_sources
- memory_relations
- action_items
- reminders
- embeddings
- processing_runs
- processing_jobs
- user_memory_preferences

Do not implement every table before the first vertical slice. Start with sources, audio metadata, transcript, transcript segments, and processing runs; add structured memory tables as their behavior becomes concrete.

## 8. Initial API surface (planned)

- POST /sources
- POST /sources/:id/upload
- GET /sources
- GET /sources/:id
- GET /sources/:id/transcript
- GET /sources/:id/summary
- POST /sources/:id/reprocess
- GET /memories
- POST /assistant/chat
- GET /tasks
- PATCH /tasks/:id
- POST /reminders

These are design candidates, not implemented endpoints. Define request/response schemas and authentication before exposing them.

## 9. Security and privacy baseline

- Require authentication before storing personal sources in a shared cloud environment.
- Use private object storage and short-lived signed upload/download URLs.
- Enforce per-user authorization on every source, memory, task, and audio object.
- Encrypt traffic in transit and use provider/storage encryption at rest.
- Avoid logging transcript or audio content by default.
- Support deletion across source files, derived transcripts, embeddings, and extracted records.
- Document third-party processing and retention behavior before enabling cloud transcription.

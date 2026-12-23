# Architecture decisions

This document records current choices and their reasoning. Revisit a decision when implementation evidence changes the trade-offs.

## ADR-001: Expo + React Native + TypeScript for mobile

**Status:** Accepted for initial client.

**Context:** The first test target is iOS, while Android must remain supported. The project should use one mobile codebase and allow rapid iteration.

**Decision:** Use Expo, React Native, TypeScript, and Expo Router. Use Expo Go for the initial foreground capture prototype.

**Consequences:** Shared UI and domain code across iOS and Android. Some native capabilities may require an Expo development build; do not design the product around Expo Go limitations.

## ADR-002: NestJS modular monolith for the planned API

**Status:** Proposed; implementation not started.

**Context:** TypeScript is already used on the client and is a productive fit for API and worker code.

**Decision:** Prefer NestJS modules and separate worker processes over microservices initially.

**Consequences:** Shared types and validation can be reused. Module boundaries must remain clear to avoid a tightly coupled monolith.

## ADR-003: PostgreSQL as system of record

**Status:** Proposed.

**Decision:** Use PostgreSQL for user data, sources, transcripts, structured memories, tasks, and processing state. Evaluate pgvector for semantic search.

**Consequences:** Relational constraints and provenance remain explicit. Embeddings must be versioned and rebuildable.

## ADR-004: Async, retryable processing

**Status:** Accepted as a design principle.

**Decision:** Transcription, analysis, and indexing run as independently retryable stages, coordinated by a queue.

**Consequences:** The client can show processing state and recover from partial failures. Each stage needs idempotency and persisted results.

## ADR-005: Cloud-first AI, hybrid-ready boundaries

**Status:** Accepted for initial direction; privacy details must be resolved before production.

**Decision:** Begin with cloud transcription and analysis behind provider interfaces. Keep local processing possible later.

**Consequences:** Faster initial capability, but uploaded personal data introduces privacy, security, cost, and provider-retention considerations. These must be documented and user controlled.

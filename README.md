# Recall

**A personal memory assistant for conversations, notes, and things worth remembering.**

Recall helps you capture information from real-life conversations, understand what matters, and find it again later. Audio recording is the first capture workflow; the long-term product is a personal knowledge system with searchable, source-grounded memory.

## Product direction

- **Capture intentionally:** the user starts and stops recordings. Recall is not an always-on listener.
- **Understand after capture:** completed recordings can be transcribed and analyzed into summaries, key points, decisions, instructions, and possible tasks.
- **Preserve evidence:** extracted information links back to its source and, where available, a transcript timestamp.
- **Recall across sessions:** search and assistant answers should use both keyword and semantic retrieval, with source references.
- **Keep the user in control:** extracted tasks and reminders require confirmation before activation. Users control retention and deletion.

## Current status

This repository is the initial project foundation. The mobile app is a minimal Expo Router application intended to run in Expo Go on iOS and Android. Recording, backend APIs, persistence, and AI processing are not implemented yet.

## Repository structure

```text
apps/
  mobile/          Expo + React Native + TypeScript app
docs/
  product/         Product requirements and scope
  architecture/    System architecture and technical decisions
```

## Getting started

Requirements:
- Node.js LTS
- npm
- Expo Go on an iOS or Android device, or an iOS simulator / Android emulator

Run the mobile app:

```bash
cd apps/mobile
npm install
npx expo start
```

Scan the QR code with Expo Go. For platform-specific setup and native capabilities, see the [Expo documentation](https://docs.expo.dev/).

## Initial technical direction

| Area | Initial choice |
| --- | --- |
| Mobile | Expo, React Native, TypeScript |
| Navigation | Expo Router |
| API | NestJS, TypeScript (planned) |
| Database | PostgreSQL (planned) |
| Vector search | pgvector (planned) |
| Object storage | S3-compatible storage (planned) |
| Background jobs | Redis + BullMQ (planned) |
| AI | Provider adapters for transcription, language models, and embeddings (planned) |

These are architectural starting points, not irreversible commitments. Decisions should be revisited when a working vertical slice exposes real constraints.

## Build sequence

1. Mobile shell and navigation.
2. Foreground audio recording, permissions, playback, and session history.
3. Upload and transcription pipeline.
4. Structured extraction with source/timestamp provenance.
5. Search and conversational recall grounded in saved sources.
6. User-confirmed tasks and reminders.

## Principles

- Ship a complete vertical slice before expanding the architecture.
- Keep providers replaceable; do not couple domain logic to one AI vendor.
- Make processing asynchronous and retryable.
- Treat model output as proposed data until validated and, where needed, user-confirmed.
- Do not invent facts, deadlines, or source evidence.
- Keep original source material available according to the user's retention settings.

## Documentation

- [Product requirements](docs/product/requirements.md)
- [Architecture](docs/architecture/overview.md)
- [Technical decisions](docs/architecture/decisions.md)
- [Roadmap](docs/roadmap.md)

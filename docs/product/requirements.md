# Product requirements

## 1. Product summary

Recall is a personal memory assistant. It captures information the user chooses to save, organizes it into useful knowledge, and helps the user retrieve it later.

The first supported input is a manually initiated audio recording. Audio is an input channel, not the product's entire identity. The same knowledge model should eventually support manual notes, documents, and imported content.

## 2. Primary user journey

1. The user creates a recording session and optionally gives it a title/category.
2. The user explicitly starts, pauses/resumes, and stops recording.
3. The app saves the recording and session metadata.
4. After capture, the source is uploaded for transcription and analysis.
5. Recall presents a transcript, summary, key points, decisions, instructions, and possible action items.
6. The user reviews and edits extracted information.
7. The user searches or asks questions later and receives answers linked to the original source.

## 3. Functional requirements

### Capture and session management

- Start, pause, resume, and stop a recording.
- Show elapsed time and recording state.
- Request and explain microphone permission.
- Save a recording as a session with created time, duration, optional title, category, and description.
- List previous sessions and open session details.
- Support interrupted-recording recovery where platform capabilities permit.
- Keep original audio until the user deletes it or a configured retention policy removes it.
- Make upload/processing status visible.
- Support audio import in a later iteration.

Recording is user initiated. Automatic phone-call recording and covert/always-on capture are out of scope.

### Transcription and understanding

For a completed source, the processing pipeline may produce:
- Transcript, optionally segmented with timestamps.
- Summary and overview.
- Topics and key points.
- Explicit instructions and decisions.
- Possible tasks, due dates, questions, and follow-ups.
- Relevant people, projects, and organizations when clearly supported by the source.

Each extracted item should retain provenance to the source and the supporting transcript segment when available. The system must distinguish explicit statements from model interpretations. Unknown or ambiguous information stays unknown; deadlines must not be invented.

Speaker diarization/identification is optional and should not block the first usable version.

### Personal memory

Recall should maintain three related representations:
- **Source memory:** original audio, transcript, timestamps, and metadata.
- **Structured memory:** facts, instructions, decisions, entities, tasks, and relationships.
- **Semantic index:** embeddings or other retrieval features for finding related content.

Memory records should have lifecycle states such as active, superseded, disputed, archived, and deleted. New information should not silently erase conflicting history.

### Search and assistant

- Search across sessions, transcripts, summaries, and saved memories.
- Combine keyword and semantic retrieval where useful.
- Filter by date, category, source, and entity as data grows.
- Answer from retrieved evidence, not unsupported model recall.
- Cite the source session and relevant transcript location.
- State clearly when there is insufficient evidence.
- Preserve the distinction between a direct quote, an explicit fact, and an AI interpretation.

### Tasks and reminders

- Extract possible action items from sources.
- Present them as suggestions for review.
- Require user confirmation before creating an active task or reminder.
- Never infer a due date when none was stated.
- Allow editing, completion, dismissal, and links back to evidence.

## 4. Initial categories

Suggested categories: Work, Client, Education, Healthcare, Personal, and General. Categories should be editable and should not constrain the underlying memory model.

## 5. Non-functional requirements

- Reliable local recording and recoverable session state.
- Secure transport and storage.
- Clear user control over upload, retention, export, and deletion.
- Asynchronous and retryable processing.
- Observable processing states and useful error messages.
- Provider-independent AI integrations.
- Source-backed answers and measurable extraction quality.
- Accessibility and usable layouts across iOS and Android.

## 6. Explicitly out of scope for the first release

- Always-on listening.
- Automatic phone-call recording.
- Real-time AI interpretation during a recording.
- Autonomous task execution or sending messages.
- Complex multi-agent orchestration.
- Large on-device language models.
- Team collaboration, billing, and enterprise administration.
- Desktop meeting capture.

## 7. Quality measures

Track at least:
- Recording completion and recovery success.
- Transcription quality.
- Extraction precision and evidence coverage.
- Percentage of assistant claims supported by retrieved sources.
- Recall usefulness and retrieval relevance.
- Processing failure and retry rates.

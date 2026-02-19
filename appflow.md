app_flow.md — Application Flow & User Interaction
1. Source Ingestion Flow
User Uploads Source
      ↓
API registers Source Record
      ↓
File stored in Object Storage
      ↓
Checksum generated
      ↓
Async Job Created
      ↓
Processing Queue

2. Document Processing Flow
Worker Picks Job
      ↓
Detect Source Type
      ↓
IF PDF:
    Extract Text OR OCR
IF Image:
    Preprocess → OCR
      ↓
Raw Text Generated
      ↓
Text Cleaning / Normalization
      ↓
Structured Content Stored

3. Prompt Creation Flow
User Creates Prompt
      ↓
Prompt Entity Stored
      ↓
User Adds Version
      ↓
PromptVersion Record Created
      ↓
Optional: Link Sources

4. Generation / Output Flow
User Runs Prompt Version
      ↓
Model Invocation
      ↓
Output Generated
      ↓
Store Output Record
      ↓
Optional: Attach Images
      ↓
Optional: Emotion Analysis Triggered

5. Emotion Analysis Flow
Text / Output / Poem
      ↓
Language Detection
      ↓
Emotion Classifier
      ↓
Emotion Vector Produced
      ↓
Dominant Emotion Computed
      ↓
Stored in Emotion Store

6. Exploration / Analysis Flow
User Opens Analysis Workspace
      ↓
Query by:
  • Tags
  • Emotion
  • Source
  • Model
      ↓
Results Aggregated
      ↓
Visualizations / Insights

7. Versioning Behavior

Rules:

✔ Prompt edits → New Version
✔ Outputs immutable
✔ Sources reprocessable
✔ Metadata mutable
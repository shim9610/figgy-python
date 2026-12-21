# Review sessions (protocol 1)

The figgyplot 0.4.0 wheel includes `figgyplot.review.Session`. Starting a
session enables checkpoints, comments and approval for a set of figures.
Ordinary plots and editor windows create no review files and require no agent.
See the [review controller example](../examples/review_workflow.py),
[feedback views](REVIEW_FEEDBACK_VIEWS.md) and [validation record](REVIEW_MODE_VALIDATION.md).

## API and lifecycle

```python
from figgyplot.review import Session

with Session() as session:
    fig = session.figure(id="signal")
    fig.axes[0].plot([0, 1], [1, 3], id="measurement")
    print(session.cache_dir)
    session.present()
    session.run_events()
```

For a first run, click **Accept** without making changes. The window closes
and `run_events()` returns. Closing the window with the system close button
leaves that figure pending, so the controller keeps waiting. When you make
edits, use **Save and finish** to record them without requesting a new round.
This example has no source entry point or external worker. The printed cache
directory contains the checkpoint.

![Native review window with comments, Accept and Save and finish](images/renderer-019-review.png)

For a controller that can regenerate figures from a source entry point, see
[`review_workflow.py`](../examples/review_workflow.py). To review a single figure
in Jupyter, leave the session open while the widget is displayed.

```python
from figgyplot.review import Session

session = Session(backend="webgpu")
fig = session.figure(id="signal")
fig.axes[0].plot([0, 1], [1, 3], id="measurement")
display(session.widget(fig))
```

After the review, call `session.close()` in a separate cell.

Native and notebook review panels contain a dedicated **Review comments** input,
**Request changes**, and **Accept**. Chart text/annotations stay chart data.
Approval flushes input, checks the displayed revision, publishes durable feedback,
then closes the approved view. Failed publication keeps the view editable with
the comment intact. Closing a window manually leaves its disposition pending.
`session.submit(figure_id, disposition, comments=..., expected_revision=...)`
is the synchronous native/headless interface; `await session.submit_async(...)`
first acknowledges notebook edits. `skip` is an explicit programmatic disposition.
`session.start()` seals a complete set for headless use without opening views.
`session.comment(figure_id, text, target=...)` appends a targeted API comment.
The editable UI comment has its own channel; changing or clearing it preserves
API comments and their targets. All comment channels are included in feedback.
Runtime revision counters are scoped to recorded Figure instance IDs. Recovery
creates a new instance; baseline and approved instance/revision pairs therefore
remain explicit. Persistent hashes and stable IDs identify the compared states.
The session round number, rather than a process-local Figure counter, drives
successor publication and cleanup.

Figure IDs use the existing document identity namespace. Choose a Figure ID
different from its panel IDs (the default panel is `main`).
Review mode supports one active interactive view per Figure in a round. A second
native window is rejected; duplicate notebook views must be closed before
approval, so another view's pending input cannot be discarded. Native PNG
fallback editors must also be closed before review approval. Ordinary manual
Figures retain their existing multiple-view behavior.

All required Figures form one sealed review set. Only when all have an explicit
disposition can `session.events()` emit the batch's stable work ID and manifest
location. Repeated polling returns the same pending work. Accepting every Figure
without edits/comments finishes the round without requesting code changes.
Source writes belong to one agent/staging workspace, outside the UI event loop.

`Session.open(cache_dir)` resumes a session. `restore(figure_id)` reconstructs a
Figure from the last complete settings and binary payloads. It does not depend
on the original Python process, GPU resources, notebook transfer buffers or an
unbounded undo journal. `cancel()` preserves the last recoverable round.

`regenerate(work_id, superseded=...)` loads the recorded source entry point,
calls its `build(session, **arguments)` function, validates every candidate by
rendering, and publishes a complete new round. Build/render failure preserves
the pending work and previous checkpoint. The source hash must stay unchanged
during validation. Stable Figure IDs must remain present unless explicitly
superseded. Human property changes must be reproduced by source, or explicitly
superseded with a reason. Merely acknowledging an operation is insufficient.
The next complete set is shown only after publication. Agent integration can
use the CLI and filesystem protocol without importing private Python objects.
Source imports, recorded working directory and rendering execute in an isolated
Python worker process, with a configurable timeout. They cannot change the
controller's working directory, module state or UI event loop.

## Feedback and persistence

For native agent use, `python -m figgyplot.review connect CACHE` combines window
presentation and feedback waiting in one main-thread process. Keep the execution
call pending, then reconnect after regeneration. It has no default timeout.
The builder calls `session.start()` before handing its cache to that command;
an in-process `session.connect()` can seal the Figures it still owns directly.
Existing `present()` / `run_events()`, notebook `watch()` with `subscribe`, and
manual `events` remain available. The library does not launch a model SDK.

Successor rounds retain an accepted chart's approval only when its complete
persistent settings, DPI, column references and bounded numeric payloads match
the accepted checkpoint exactly. Matching settings or min/max alone are not
sufficient. Changed and new charts still require approval.

`Save and finish` submits an accepted checkpoint with `intent="finish"` through
both hosts. The complete-batch event carries that intent separately from review
comments. `finish CACHE WORK_ID --claim-token TOKEN` validates any recorded
builder against the exact accepted settings and data and terminates without
another review window. A session without recorded source saves its approved
settings and binary data as a terminal checkpoint. File exports remain explicit
in source/agent instructions; this button does not invent export paths.

On Windows, the store locks a byte beyond EOF without reading or initializing
it first. Lock acquisition and atomic replacement retry bounded sharing
contention, while unrelated errors still propagate. Same-thread nested store
transactions reuse the outer lock. Separate Windows CI exercises real process
contention; deterministic tests cover transient failures and timeout behavior.

The versioned session manifest carries session/round/work IDs, source entry point,
function, arguments and digest, per-Figure schema/renderer versions, baseline and
approved revisions, full baseline/approved settings, canonical persistent hashes,
exact edit operations, separately entered comments, and binary references.
Runtime hover/selection is removed using the same Rust projection as edit history.
Operations use JSON Pointer paths, before/after existence and values, and stable
identity selectors. Object creation, removal and ordering are explicit operations;
there is no guessed gesture delta. The baseline and approved snapshots remain
available to interpret derived layout/link changes.

At upload time, the session caches columns as content-addressed NumPy
binary files (`allow_pickle=False`) with a dtype, shape, byte size and SHA-256.
These include bar values, box statistics, radar values and the fields of
composite columns. The checkpoint records how to reassemble composite fields.
Radial slices, energy levels and Feynman diagram records stay in the saved
settings. Appearance edits reuse the cached data. Review recovery does not
require a GPU readback or permanent copies of the arrays in memory.

Create sessions in a dedicated empty directory, or omit `cache_dir` to allocate
one. `Session.open` requires an existing manifest. Cache creation rejects
nonempty foreign directories before creating files or running cleanup.

Writers and readers hold a process/file lock. Payloads are flushed before a
temporary manifest is flushed and atomically replaced; the directory is flushed
where supported. Only the published manifest defines a complete revision.
Interrupted writes cannot replace the previous complete state. Garbage collection
runs after commits and on reopen/access. It retains the newest complete round,
unfinished work and every referenced baseline/data file. Higher complete rounds
allow reclamation of superseded completed rounds in the same session lineage.
Readers and active writers are protected by the same lock. Cleanup never depends
on an agent acknowledgement or compares unrelated Figure revision counters.

The filesystem adapter is local and agent-neutral. A disconnected agent resumes
through `python -m figgyplot.review subscribe CACHE --timeout 50`; raw arrays never enter the
feedback text. `feedback CACHE WORK` reads structured feedback. Before editing
source, `claim CACHE WORK --worker ID` obtains a renewable writer lease;
`regenerate CACHE WORK --claim-token TOKEN` validates updated source and publishes
its next round. Expired/stale leases cannot publish; duplicate completion returns
the existing successor. `status CACHE` reports pending Figures and rerun errors.
The bundled companion skill documents protocol/version discovery and this loop.
Jupyter controllers use `await session.watch()` to display published successors;
native controllers use `run_events(on_status=...)` to observe progress while
their approved windows are closed.

The [bundled skill](../python/figgyplot/skills/figgyplot-review/SKILL.md) is also
available through `python -m figgyplot.review skill`. Agent hosts use their
existing terminal/tool runner to keep a feedback subscription pending while a human reviews the figures.
The adapter does not require a vendor model SDK. A disconnected agent resumes
the same durable work ID instead of relying on an in-memory notification.

Run adapter commands on the rendering host through the agent's execution tool.
Remote agents need an explicit execution bridge with access to the cache,
recorded source paths and Python environment. A manifest location alone does not
connect a remote chat service. The validation worker needs a native GPU or a
software GPU runtime, including for notebook-built candidates; the notebook
controller itself continues to use its GPU-free document model.

The cache preserves registered renderer columns and canonical bounded values.
For histograms and boxes these include counts/edges or computed statistics;
original samples, external computation inputs and random seeds belong to the
source builder's reproducible inputs/arguments. The checkpoint restores the
chart without inferring those computations from its rendered result.

![One of two validated next-round Figures in the live browser review controller](images/review-mode-browser.png)


## Review fonts and element comments

Initialize `Session(..., review_font="Noto Sans CJK KR", review_font_size=14)`
with an installed family that supports the user's primary language. This is
review UI typography, separate from document typography. Native review inputs
load the actual font face; notebook widgets transfer the selected standalone
face to the browser. Unknown families fail at initialization rather than silently
substituting a Latin face. Font metadata survives reopening the cache.

Right-click a chart object or an object-tree row and choose **Add review comment**.
The comment is addressed by its stable object ID and is stored in the `ui_target`
metadata channel. **Element comments** reopens the list for editing/deletion.

![Element review comment using the configured Korean font](images/review-element-comment-cjk.png)
General UI comments, targeted UI comments and API comments are preserved
independently; they are never inserted into chart annotations or SSOT.

`Session.open(cache).subscribe(after=last_work_id, timeout=50)` waits for one
complete durable feedback event. Use it from an agent execution process while
the controller continues `run_events()` or `watch()`. The last required Figure's
disposition publishes a requested-change batch and wakes the subscription.
Timeout or session completion returns `None` (`null` from the CLI), not approval.
Check `status`: stop for `completed`/`cancelled`, otherwise resubscribe.
Reconnect using the cache and the last
delivered work ID. Manual `events` lookup remains available. Subscription does
not invoke a model vendor or create an automatic conversation turn on its own;
the waiting execution-tool result delivers the signal to the attached agent.

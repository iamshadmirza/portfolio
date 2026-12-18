---
title: "Optimizing a Codebase for Agents"
description: "Shared understanding between human and coding agent lives in the repo: human judgment encoded as durable artifacts so the agent does not invent the approach."
date: 2026-12-18
tag: agents, codebase, cursor, developer-experience
canonical: https://iamshadmirza.com/posts/optimizing-codebase-for-agents
draft: true
---

You prompt a coding agent. It invents an approach. It implements that approach in a black box. You review a diff that somehow "works," and you realize the model never shared your judgment. It guessed a shape, a seam, a name, a test style, and a place to put the change. Sometimes the guess is fine. Often it is not, and you spend the next hour teaching the agent what the codebase already knew in someone's head.

That is the failure mode this article is about.

**Optimizing a codebase for agents** means encoding human judgment as **artifacts** in the repo so the human and the coding agent share understanding *before* the implementation turn. When a human prompts an LLM against an empty or thin repo, the model has only its pretraining and the prompt. So it invents: where modules live, what words mean, which folders are fair game, what a good test looks like, how errors cross a boundary. The implementation is then a black box relative to your intent. You did not agree on the approach. You only got an approach.

The fix is not a cleverer prompt. The fix is a codebase that already carries the approach as files a cold agent can open.

**Terms used in this article:**

* **Artifacts** are the repo-resident files and enforced shapes (a `GLOSSARY.md`, a test-writing doc, a runbook, entry-point rules in config).
* **Primitives** are the ten categories of artifact this article names.
* **Guidelines** and **rules** are kinds of content inside those artifacts (review criteria, architecture rules, package entry-point rules), not synonyms for the whole set.

Put those artifacts **in the tree**. A prompted agent reads them (directly, or via `AGENTS.md` / `CLAUDE.md` pointers) and inherits how and where to implement. Human and agent then work from the same files: same words, same bounds, same seams, same "why we did it this way." Shared understanding is not a vibe in the chat. It is human judgment encoded as artifacts.

This article is about those **end-state artifacts**. The sessions that produce them matter in practice. They are out of scope here. If it only lives in a session, it is not an artifact yet.

At volume, the human's durable job is to refine the artifacts. The agent reads them, implements within them, and reviews against the guidelines they contain. Spot-checking a diff still happens; it is not the scalability story.

> **I needed a repo that teaches the next agent the same judgment I would teach a new teammate, without inventing a parallel design in the black box of a single prompt.**

```mermaid
flowchart LR
  A[Human judgment] --> B[Repo artifacts]
  B --> C[Agent implements within them]
  C --> D[Agent reviews against them]
  D -.->|human refines| B
```

The loop closes when the human refines the artifacts and the next prompt starts from that shared layer instead of a fresh invention.

## The ten primitives

Each **primitive** is a category of **artifact** that should exist in the repo. Together they encode the approach and stop the agent learning the wrong thing from silence, stale signal, or contradiction.

### 1. Shared vocabulary

Merge glossary, architecture rules, interface-first contracts, and **where-to-edit maps** into one durable artifact:

* **Glossary:** canonical domain terms, short definitions, and `_Avoid_` synonyms so the agent does not invent parallel language ("account" meaning three things).
* **Architecture rules:** the judgment calls you want inherited (where seams go, what depth looks like here, what must not leak across a module).
* **Interface-first contracts:** the surface callers and tests will use (types, invariants, ordering, error modes) agreed *before* implementation.
* **Where-to-edit maps:** every major flow or stage names the **concrete file path** an agent opens to change it (concern → path → what lives there), not only a conceptual label. Naming the concern without the path lets an agent understand the flow and still open the wrong file.

Without this artifact, the agent names things from vibes, places logic wherever the last file suggested, and invents an interface while writing the body. With it, the prompt lands on a shared language, a fixed surface, and a named file. The black box shrinks to "implement against this."

### 2. Bounding where the agent may operate

Merge do-not-touch zones, package entry-point rules, **registration paths**, and file-level bans into one kind of artifact: **where change is allowed**.

* **Do-not-touch zones:** generated, vendored, or otherwise off-limits trees, named so the agent does not "improve" them.
* **Package entry-point rules:** outsiders import only package root entry points; subfolders are private. Prefer tooling that enforces this (dependency cruiser or equivalent) so the bound is not a polite comment.
* **Registration paths:** where new activities, handlers, workflows, or entry points must be wired (for example a central registry, stage order, worker registration). Agents see usage; they cannot infer registration from one call site.
* **File- and module-level prohibitions:** state the ban as a concrete path or import rule (this module only; do not place the public HTTP entry point in this package), not only a conceptual zone. Conceptual "don't touch the control plane" still leaves the agent guessing which files count.

Silence here is permission. An unbounded agent will edit generated code, deep-import internals, skip registration, and learn that private folders are public. Explicit bounds stop that lesson.

### 3. Comments carry placement and intent, never behavior

Comments in an agent-optimized repo answer: *why is this here, and what must a future reader not miss?* They do not narrate what the next five lines do. Behavior belongs in code and tests. Placement and intent belong in the comment.

Behavior comments go stale the moment the code moves. The agent then learns a lie: the comment says X, the code does Y, and the model will reconcile that by inventing a third story. Intent comments age better. They teach judgment without becoming a second, drifting source of truth.

### 4. Anti-patterns that stop wrong learning (written as positive guardrails)

Keep a short, living artifact: a catalog of signals that teach the agent the wrong lesson, phrased as the **target behavior**, not a ban list. Ban lists keep the forbidden pattern in context; positive guardrails state what good looks like.

The catalog should at least cover:

* **Stale comments** that disagree with the code
* **Dead code that looks live** (unused paths that still read as the pattern to copy)
* **Misleading names** that hide what a type or function actually does
* **Wrong-contract tests** (coupled to internals, tautological, or mock-drifted)
* **Folder structures that imply dead patterns** (layouts that advertise an architecture you abandoned)
* **Hidden implementation layers** that own real behavior off the architecture diagram (retry stores, journals, leases). If the diagram labels a stage but retries live elsewhere, silence teaches the agent to "fix" the stage body. Name the layer as a positive guardrail: document where that behavior lives and what good edits look like there.

Agents learn from whatever looks authoritative. If the wrong thing looks live, or the right layer is invisible, they will extend the wrong lesson. Removing, labeling, or documenting that signal is how you stop it.

### 5. Test-writing docs

A short artifact that says **what** to cover and **how**: test at pre-agreed seams (boundary behavior callers care about), not implementation details. Say explicitly that expected values come from an independent source of truth, and that mocks belong at system boundaries, not internal collaborators.

Without this, agents write tests that lock today's private shape, recompute the implementation in the assertion, or mock a dependency into a fantasy. Those tests then teach every later agent that the fantasy *is* the contract.

### 6. Review guidelines baked into the repo

An artifact whose content is **guidelines**: criteria the agent uses to review the code it just generated (standards, smells, spec checks) that it can load cold. Human review of every LLM diff at scale is impossible; the bar has to live in the tree so the agent can apply it itself. The human's leverage is refining those guidelines when the bar was wrong.

Without this, "looks good" means whatever the same model invents twice. With it, implementation and review share one verification surface, next to the test-writing docs.

### 7. Decisions log of short why-records

Ultra-short ADR artifacts: a paragraph that records a hard-to-reverse, surprising, trade-off decision and why. Not a process diary. Not a novel.

The code says *what*. The log says *why*. Without the why, the agent "fixes" deliberate deviations, re-suggests rejected alternatives, and re-litigates choices you already paid for. A one-paragraph record is enough to stop that.

### 8. Error and boundary conventions

Shared conventions as an artifact for system edges: how errors are shaped, what is allowed to cross a seam, what stays inside, how failures are reported to callers.

If every module invents its own error shape, the agent invents a twelfth. Conventions make the next boundary boring, which is the point. Boring boundaries are learnable. Invented ones are not shared understanding.

### 9. Agent-facing runbook for manual end-to-end testing

A runbook artifact the agent can follow the way a human would verify the system: which endpoints to hit, which UI to spin up, which fixtures matter, and what a **passing run** looks like.

Without it, "test it" means whatever the model imagines counts as green. With it, agent and human share the same bar encoded in the tree. That bar is an artifact, not a remembered ritual.

### 10. Environment-as-truth

`package.json` scripts, config files, directory layout, and `--help` output are the source of truth. Markdown that restates them is a **cache**, not a peer artifact. Prefer pointers to the environment over restating facts that will go stale.

Stale caches are how agents learn last year's commands and last quarter's layout. If the environment already answers the question, do not teach a second, drifting answer in Markdown.

## What this is not

This is not a session playbook. Sessions can produce artifacts; the **primitive** is the category, and the **artifact** is what lives in the tree.

This is also not "paste a longer system prompt." Always-on dumps in `AGENTS.md` that restate the environment or bury judgment behind sprawl recreate the black box at doc scale. Prefer short **pointers** to the artifacts named by the ten primitives above.

## Adoption

Putting the primitives into a real tree clarifies what must live in the repo, not only in someone's head.

* **Entry point first.** A short agent-facing file at the package root names which docs to read before editing, and leads with a maintenance practice: update the matching doc in the same change as the code; if a term or flow is removed, remove it from the docs too.
* **Verify diagrams against the live system.** An architecture diagram copied from an older source can be stale. Check it against the running codebase before publishing it as agent-facing truth. Freshness beats a prettier incomplete picture.
* **Removed components stay removed from docs.** If a piece of the system is gone, it must not appear in agent-facing diagrams or glossary entries, including entries that only mention it to say it was removed while still teaching the old name.
* **Ownership boundaries must match reality.** When responsibility between services has shifted, agent docs must say who owns what now. Stale ownership sends the agent to the wrong tree.
* **Glossary needs a code cross-check.** Entries that contradict live code or the current diagram should be dropped. A glossary is shared vocabulary for the system as it is, not as an older note described it.
* **One docs home.** Agent-facing material lives under a single `docs/` folder. The package root keeps only the agent entry file and a thin README with one link to that folder.
* **Test docs match the suite you already have.** The test-writing artifact points at the existing local style in tree (seam guards, stubbed boundaries) instead of inventing a second house style.

**Three of the ten primitives got broader so the destination stays actionable.** Shared vocabulary expects concrete file paths beside concepts. Anti-patterns call out hidden layers that own real behavior off the diagram. Bounding covers registration locations and file-level bans, not only conceptual zones. Same ten primitives; wider coverage so an agent can open the right file without inventing a parallel map.

## Takeaway

When a human prompts an LLM, the default is invention inside a black box. Encode judgment as repo artifacts (the ten primitives above) so the agent reads the approach instead of inventing one. The human refines those artifacts; the agent implements and reviews within them. Optimize the codebase by leaving shared understanding as files and enforced shapes the next agent can open cold.

This article builds on [Matt Pocock](https://www.aihero.dev/)'s work on agents and shared understanding. A lot of the foundation here is his thinking carried forward.


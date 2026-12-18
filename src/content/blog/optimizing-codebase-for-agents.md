---
title: "Optimizing a Codebase for Agents"
description: "What broke when I ran coding agents against a real package, and the repo artifacts that stopped the agent inventing the approach."
date: 2026-12-18
tag: agents, codebase, developer-experience
canonical: https://iamshadmirza.com/posts/optimizing-codebase-for-agents
draft: false
---

You prompt a coding agent. It invents an approach. It implements that approach in a black box. You review a diff that somehow "works," and you realize the model never shared your judgment. It guessed a shape, a seam, a name, a test style, and a place to put the change. Sometimes the guess is fine. Often it is not, and you spend the next hour teaching the agent what the codebase already knew in someone's head.

That is the failure mode this article is about.

**Optimizing a codebase for agents** means encoding human judgment as **artifacts** in the repo so the human and the coding agent share understanding *before* the agent writes code. When a human prompts an LLM against an empty or thin repo, the model has only its pretraining and the prompt. So it invents: where modules live, what words mean, which folders are fair game, what a good test looks like, how errors cross a boundary. The implementation is then a black box relative to your intent. You did not agree on the approach. You only got an approach.

The fix is not a cleverer prompt. The fix is a codebase that already carries the approach as files a cold agent can open.

**Terms used in this article:**

* **Artifacts** are the repo-resident files and enforced shapes (a `GLOSSARY.md`, a test-writing doc, a runbook, entry-point rules in config).
* **Primitives** are the ten categories of artifact this article names.
* **Guidelines** and **rules** are kinds of content inside those artifacts (review criteria, architecture rules, package entry-point rules).

Put those artifacts **in the tree**. A prompted agent reads them (directly, or via `AGENTS.md` / `CLAUDE.md` pointers) and inherits how and where to implement. Human and agent then work from the same files: same words, same bounds, same seams, same "why we did it this way." Shared understanding is not a vibe in the chat. It is human judgment encoded as artifacts.

This article is about those **end-state artifacts**. If it only lives in a session, it is not an artifact yet.

> **I needed a repo that teaches the next agent the same judgment I would teach a new teammate, without inventing a parallel design in the black box of a single prompt.**

```mermaid
flowchart LR
  A[Human judgment] --> B[Repo artifacts]
  B --> C[Agent implements within them]
  C --> D[Agent reviews against them]
  D -.->|human refines| B
```

## Where I started

I already had a working package: modules, seams, ownership boundaries, tests, a README. I could ship changes myself. What I did not have was a tree that taught a cold agent the same judgment I would teach a new teammate.

So I did what most of us do first. Longer prompts. More context pasted into the chat. Occasional "read the README." The agent still invented the approach in the black box. The package was fine for humans who already knew it. It was thin for an agent that only had pretraining and the prompt.

## What kept breaking

The pattern that burned the most time was fix whack-a-mole.

An agent would close a coverage gap or a review finding in one file. The next commit introduced the same class of miss in a sibling path. Green badge. New hole. Again. The shared cause stayed untouched while the agent played local patch: assert here, mock there, special-case the path the ticket named. Review bots kept coming back on the same seam for the same reason. We were not fixing the package. We were relocating the bug.

That is what a thin codebase looks like under an agent. Without a shared bar for tests and review, and without seams named so the next edit lands in one place, every prompt becomes another mole. The invent-an-approach failure mode above is how you get there. Whack-a-mole is how you notice you arrived.

Another failure mode showed up once the architecture artifact was in front of me: **multiple truths for one system**. The same check lived in several modules. Every update had to land everywhere. Miss one copy and the agent is already lost: understanding one path is hard enough without three slightly different versions of the same gate. The artifact made that duplication visible. Chat never did. Until then, changes were not predictable: the agent drifted edits across files and recreated the same gate again.

If either of these is showing up on your team, the rest of this article is what I put in the tree to get out.

## The ten primitives

Each **primitive** is a category of **artifact** that should exist in the repo. Together they encode the approach so the agent does not learn the wrong thing from an empty or stale tree.

### 1. Shared vocabulary

Merge glossary, architecture rules, interface-first contracts, and **where-to-edit maps** into one durable artifact:

* **Glossary:** canonical domain terms, short definitions, and `_Avoid_` synonyms so the agent does not invent parallel language ("account" meaning three things).
* **Architecture rules:** the judgment calls you want inherited (where seams go, what depth looks like here, what must not leak across a module).
* **Interface-first contracts:** the surface callers and tests will use (types, invariants, ordering, error modes) agreed *before* implementation.
* **Where-to-edit maps:** every major flow or concern names the **concrete file path** an agent opens to change it (concern → path → what lives there), not only a conceptual label. Naming the concern without the path lets an agent understand the flow and still open the wrong file.

Without this artifact, the agent names things from vibes, places logic wherever the last file suggested, and invents an interface while writing the body. With it, the prompt lands on a shared language, a fixed surface, and a named file. The black box shrinks to "implement against this."

### 2. Bounding where the agent may operate

Merge do-not-touch zones, package entry-point rules, **registration paths**, and file-level bans into one kind of artifact: **where change is allowed**.

* **Do-not-touch zones:** generated, vendored, or otherwise off-limits trees, named so the agent does not "improve" them.
* **Package entry-point rules:** outsiders import only package root entry points; subfolders are private. Prefer tooling that enforces this (dependency cruiser or equivalent) so the bound is not a polite comment.
* **Registration paths:** where new handlers or entry points must be wired (for example a central registry or ordered list of steps). Agents see usage; they cannot infer registration from one call site.
* **File- and module-level prohibitions:** state the ban as a concrete path or import rule (this module only; do not place the public entry point in this package), not only a conceptual zone. Conceptual "don't touch the control plane" still leaves the agent guessing which files count.

Silence here is permission. An unbounded agent will edit generated code, deep-import internals, skip registration, and learn that private folders are public. Explicit bounds stop that lesson.

### 3. Comments carry placement and intent, never behavior

Comments in an agent-optimized repo answer: *why is this here, and what must a future reader not miss?* They do not narrate what the next five lines do. Behavior belongs in code and tests. Placement and intent belong in the comment.

Behavior comments go stale the moment the code moves. The agent then learns a lie: the comment says X, the code does Y, and the model will reconcile that by inventing a third story. Intent comments age better. They teach judgment without becoming a second, drifting source of truth.

### 4. Anti-patterns that stop wrong learning

Keep a short, living artifact: a catalog of signals that teach the agent the wrong lesson, phrased as the **target behavior**, not a ban list. Ban lists keep the forbidden pattern in context; positive guardrails state what good looks like.

The catalog should at least cover:

* **Stale comments** that disagree with the code
* **Dead code that looks live** (unused paths that still read as the pattern to copy)
* **Misleading names** that hide what a type or function actually does
* **Wrong-contract tests** (coupled to internals, tautological, or mock-drifted)
* **Folder structures that imply dead patterns** (layouts that advertise an architecture you abandoned)
* **Hidden implementation layers** that own real behavior off the architecture diagram (journals, locks, backoff held elsewhere). If the diagram labels a stage but the real behavior lives elsewhere, silence teaches the agent to "fix" the stage body. Name the layer as a positive guardrail: document where that behavior lives and what good edits look like there.

Agents learn from whatever looks authoritative. If the wrong thing looks live, or the right layer is invisible, they will extend the wrong lesson. Removing, labeling, or documenting that signal is how you stop it.

### 5. Test-writing docs

A short artifact that says **what** to cover and **how**: test at pre-agreed seams (boundary behavior callers care about), not implementation details. Say explicitly that expected values come from an independent source of truth, and that mocks belong at system boundaries, not internal collaborators.

Without this, agents write tests that lock today's private shape, recompute the implementation in the assertion, or mock a dependency into a fantasy. Those tests then teach every later agent that the fantasy *is* the contract. Coverage that only moves the gap to a sibling file is the same failure with a green badge.

### 6. Review guidelines baked into the repo

An artifact whose content is **guidelines**: criteria the agent uses to review the code it just generated (standards, smells, spec checks) that it can load cold. Human review of every LLM diff at scale is impossible; the bar has to live in the tree so the agent can apply it itself. The human's leverage is refining those guidelines when the bar was wrong.

Without this, "looks good" means whatever the same model invents twice. With it, implementation and review share one verification surface, next to the test-writing docs.

### 7. Decisions log of short why-records

Ultra-short ADR (architecture decision record) artifacts: a paragraph that records a hard-to-reverse, surprising, trade-off decision and why. Not a process diary. Not a novel.

The code says *what*. The log says *why*. Without the why, the agent "fixes" deliberate deviations, re-suggests rejected alternatives, and re-litigates choices you already paid for. A one-paragraph record is enough to stop that.

### 8. Error and boundary conventions

Shared conventions as an artifact for system edges: how errors are shaped, what is allowed to cross a seam, what stays inside, how failures are reported to callers. Fail closed when config or evidence is missing. Do not invent a fallback shape.

If every module invents its own error shape, the agent invents a twelfth. Conventions make the next boundary boring, which is the point. Boring boundaries are learnable. Invented ones are not shared understanding.

### 9. Agent-facing runbook for manual end-to-end testing

A runbook artifact the agent can follow the way a human would verify the system: which endpoints to hit, which UI to spin up, which fixtures matter, and what a **passing run** looks like.

Without it, "test it" means whatever the model imagines counts as green. With it, agent and human share the same bar encoded in the tree.

### 10. Environment-as-truth

`package.json` scripts, config files, directory layout, and `--help` output are the source of truth. Markdown that restates them is a **cache**, not a peer artifact. Prefer pointers to the environment over restating facts that will go stale.

Stale caches are how agents learn last year's commands and last quarter's layout. If the environment already answers the question, do not teach a second, drifting answer in Markdown.

## What showed up when I put them in a real package

Both failure modes above stopped when the right artifact lived in the tree. Different surfaces; same idea: stop inventing a substitute.

* **Coverage / review gap.** Closed in one file, reopened in a sibling, until test-writing docs and review guidelines named the shared cause and the bar.
* **Wrong file for a known concern.** Agent described the flow, opened a neighbor, until a where-to-edit map named the concrete path beside the concept.
* **Stale picture of the system.** Agent planned against retired pieces still drawn as live, until the architecture diagram matched the running tree and removed pieces stayed removed.
* **Dead names in the glossary.** Parallel language for things the code no longer had, until entries were cross-checked against live code and dropped when they contradicted it.
* **Ownership that had moved.** Agent edited the old tree after responsibility shifted, until agent-facing docs said who owns what now.
* **Hidden layer off the labeled box.** Agent "fixed" the stage body while real behavior lived elsewhere, until that layer was named as a positive guardrail.
* **Multiple truths.** Same gate as above: architecture artifact made the copies visible; extract to one shared module. After that, the agent could follow one truth and changes got predictable.

Entry point still comes first: a short agent-facing file that says which artifacts to read, and the rule that the matching artifact updates in the same change as the code. One docs home under `docs/` keeps those artifacts findable. None of that is the fix by itself. The fix is that each surface above stops inventing a substitute once its artifact exists.

## Before / after signals

I did not run a formal experiment. I watched those failure modes change once the artifacts existed, on coverage gaps first, then on files, diagrams, names, ownership, hidden layers, and the duplicated gate above.

| Signal | Before | After |
| --- | --- | --- |
| Fix whack-a-mole | Each commit closed one gap, opened a sibling miss | Shared cause fixed once; test and review bar in the tree |
| Wrong file for a known concern | Agent described the flow, opened a sibling | Where-to-edit map named the path |
| Stale picture of the system | Diagram still taught removed pieces | Diagram verified against the live tree; removed pieces gone |
| Dead glossary names | Agents reused retired terms in diffs and chat | Glossary cross-checked against code; dead entries dropped |
| Ownership misses | Agent edited the old tree after ownership moved | Docs named current ownership; misses dropped |
| Hidden layer | Agent "fixed" the labeled module; behavior lived elsewhere | Off-diagram layer named; edits hit the right place |
| Multiple truths | Same check, many modules | One shared module |

At volume, the human refines those artifacts. The agent reads them, implements within them, and reviews against them. Spot-checking a diff still happens; that is not how this scales.

## Takeaway

Encode judgment as repo artifacts (the ten primitives above) so the agent reads the approach instead of inventing one. I learned that on a real package when every fix just moved the bug to a sibling file, and when the same check lived in three modules until the architecture artifact made one truth obvious. The human refines the artifacts; the agent implements and reviews within them. Leave shared understanding as files the next agent can open cold.

This article builds on [Matt Pocock](https://www.aihero.dev/)'s work on agents and shared understanding. A lot of the foundation here is his thinking carried forward.

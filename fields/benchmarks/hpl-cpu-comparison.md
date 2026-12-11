<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/hpl-cpu-comparison">📍 Find in the palace</a></nav>

# Why Does Intel's HPL Binary Beat Netlib by 60% — Then Suddenly Not?

<!-- related-block -->
<div class="reading-time">Guide · 4 min read · Updated 11 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [HPL: The Benchmark That Built the TOP500 (and Why Your GFLOPS Number Lies a Little)](/fields/benchmarks/hpl.md)

</div>


> **The setup:** same 94-core node, same fixed block size (NB=384), two different `xhpl` binaries — Intel's optimized container vs. plain-vanilla Netlib. At small problem sizes Intel crushes it. At large problem sizes... it basically doesn't matter. Here's why.

---

## The headline numbers

At the smallest problem size tested, the Intel container wasn't just a little ahead — it lapped Netlib:

| Metric | Result |
|---|---|
| **N = 50,000** | Intel: `3,818.21` GFLOPS vs. Netlib: `2,364.87` GFLOPS → **+61.5%** |
| **N = 200,000** | Intel: `5,616.45` GFLOPS vs. Netlib: `5,331.69` GFLOPS → **+5.3%** |

Same CPUs. Same core count. Same NB. That's not a hardware story — that's a **software/runtime story**, and it disappears almost entirely once the problem gets big enough.

## The full curve

| Problem Size (N) | Intel Container (GFLOPS) | Netlib `xhpl` (GFLOPS) | Advantage |
|---:|---:|---:|---:|
| 50,000  | **3,818.21** | 2,364.87 | 🟢 +61.45% |
| 100,000 | **5,438.80** | 4,284.95 | 🟢 +26.93% |
| 150,000 | **5,648.35** | 5,124.94 | 🟡 +10.21% |
| 200,000 | **5,616.45** | 5,331.69 | ⚪ +5.34% |

Notice the shape: Intel plateaus almost immediately (~5,600–5,650 GFLOPS from N=100k onward), while Netlib keeps climbing and closing the gap. That convergence pattern is the clue.

---

## So what's actually causing this?

### 1. The non-DGEMM work — a race that only matters early

It's tempting to blame startup: process-grid init, thread pinning, OpenMP binding, memory allocation. But HPL's `Time` column doesn't include any of that. Since HPL 2.1 the timer wraps only the solve (`HPL_pdgesv`), and GFLOPS is the solve's operation count divided by that time. The page's own numbers show it: at N=50,000 the solve is 2/3·N³ + 3/2·N² ≈ 8.33 × 10¹³ operations, and

```text
8.33e13 / 3,818.21 GFLOPS = 21.8 s   (Intel)
8.33e13 / 2,364.87 GFLOPS = 35.2 s   (Netlib)
```

So **21.8s vs. 35.2s** is the timed solve itself, not setup. And the gap in seconds grows with N (about 13 s, 33 s, 41 s, 51 s from N=50k to 200k), which a fixed startup cost could not do.

What does shrink, relative to the total, is the work around the big matrix multiply:

```
Time(N) ≈ panel factorization + pivoting + broadcasts   (grows about like N²)
        + trailing-matrix update, DGEMM                 (grows like N³)

Small N  →  the N² part is a big share   →  the binary that does it faster wins big
Large N  →  DGEMM dominates              →  both binaries converge toward the same ceiling
```

That N² part (factoring each narrow panel, swapping rows, sending panels between ranks) is where two HPL builds differ most; the big DGEMM is the same idea in both. This is the page author's reading of the curve, not a profile of the two binaries: to confirm it, compare where each run spends its time (HPL's detailed timing output, or a profiler). Once N crosses ~150,000, DGEMM swamps the rest and Netlib naturally catches up.

### 2. Intel plays defense against a bad HPL.dat

This is the subtler one. Netlib's `xhpl` is a **literalist** — it parses `HPL.dat` exactly as written. Feed it a malformed or conflicting entry (say, `# of NBs = 1` but two values `192 256` on the line), and it just... ignores the extras. No optimization, no correction, no warning.

Intel's `xhpl_intel64_dynamic`, by contrast, is an **adaptive runtime**. It inspects the parsed config and, if it spots something suboptimal, can silently auto-tune block sizes, process-grid mappings, or BLAS call parameters underneath you — actively working around a bad config file to avoid leaving hardware on the table.

> [!NOTE]
> This means Intel's "advantage" at small N is partly *runtime intelligence covering for tuning you didn't do*, not raw compute superiority. That's important context when comparing the two.
>
> This auto-correction behaviour is not yet checked against Intel's documentation; treat it as unverified.

---

## The takeaway

```
Intel's edge at small N  =  faster panel/communication work  +  auto-correction of a suboptimal HPL.dat (unverified)
Intel's edge at large N  ≈  basically gone, because compute dominates for both binaries
```

**Neither binary has more raw FLOP capability than the other at peak workload.** The gap you see at small problem sizes is software: how each build handles the non-DGEMM part of the solve, and possibly auto-tuning — not silicon.

## What to actually do about it

If you're stuck on Netlib and want Intel-like numbers at smaller N, don't just accept the gap — go tune it yourself:

- [ ] Tune `PFACT` (panel factorization algorithm) in `HPL.dat`
- [ ] Tune `MAPS` / look-ahead depth to reduce synchronization stalls
- [ ] Explicitly set thread-to-core affinity instead of relying on defaults
- [ ] Double-check your `NB`, process grid (`P×Q`), and `# of NBs` entries are internally consistent — don't rely on any binary to save you from a sloppy config

And more broadly: **never compare two HPL binaries at a single problem size.** Run the full curve. A 61% gap at N=50,000 and a 5% gap at N=200,000 tell two completely different stories about the same hardware.

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.

</div>

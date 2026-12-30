---
name: code-audit
description: Audit a whole codebase and fix what it finds - measure speed, CPU and memory first, read all the code, fix wasteful algorithms and data structures, repeated code and tangled functions, prove nothing else changed, and measure again. Use when the user asks for a code audit, a performance, CPU or memory check, a benchmark, or to make a codebase less messy or more maintainable. Only measures and reports when that is all they asked for. For reviewing one diff, use code-review instead.
---

# Code audit

The aim is code that is easy to change and doesn't waste time or memory. Behaviour stays the same. If a fix would change what the user sees or feels, ask first.

**Asked only to measure or check?** First check what it connects to, as in step 1. Then do step 3 in a temporary copy of the project, so that even build output stays out of theirs, report the numbers and what you would fix, and stop. For an audit without changes, read the code as in step 4 before you report. Do the rest only when the user wants the code improved.

## 1. Start clean

- Before running anything, look at what it connects to. Use test accounts and local or sandboxed services, so no benchmark or replay writes to a real database, sends an email or takes a payment.
- Work on a branch, with every check passing: `.harness/hooks/check-all.sh` if it is there, otherwise the project's own lint, types and build.
- Run the whole test suite too, whichever of those you used: the hook may not. Note anything that already fails.
- Read `CLAUDE.md` and the plan for budgets: frame time, load time, bundle size, memory.

## 2. Record what must not change

Before editing anything, write throwaway scripts outside the repo that record:
- **Results:** drive the real code through every feature with fixed input and record what comes out: return values, saved data, what is shown. Leave out how the code holds it inside, or a better data structure will look like a bug.
- **Looks**, if there is a UI: screenshot every screen from a fixed state.

Run each twice, from the same starting data each time: clear anything the last run saved. If the two runs differ, a later difference proves nothing: pin the clock, the random seed and the loading in the scripts, not in the app. Report anything that still can't be compared.

## 3. Measure

Use the benchmark that is there, or add one that runs with the project's own tools (a `bench` script with Bun, `cargo bench` with Rust). It should finish in under a minute, use the **worst realistic case** (the fullest list, the longest page) and an ordinary one, so a fix for one doesn't slow the other, start from the same data and caches every time, and print a table. Keep the output from before the first change.

| Measure | How |
|---|---|
| Speed | time taken: median, 95th percentile and worst of many runs, after a warm-up round |
| CPU, hot code | processor time (user and system, such as `process.cpuUsage()`), which can rise while the time taken falls |
| CPU, idle | what still runs when nothing changes, or while paused, hidden or in the background |
| Memory in use | heap after a forced collection (`HeapProfiler.collectGarbage` over CDP; `Bun.gc(true)`, then `heapStats` from `bun:jsc`, in Bun), and what is held outside it: typed arrays, native and graphics memory (`process.memoryUsage()` or the system's own figure) |
| Allocation | bytes allocated per frame, request or item, from an allocation profiler or counter. Most of it is garbage, but not all: what the app keeps shows up under Leaks. The heap's size before and after is no substitute: a collection can come in between, and it leaves out typed arrays |
| Leaks | heap after a forced collection, at the same point each time, while repeating the same thing many times. Do the same for memory outside the heap, which can grow while the heap stays level. A rise that levels off is warm-up; one that keeps going is worth chasing: call it a leak once you find what is being kept, as the system's figure can also grow by itself |
| Web pages | load time, bytes sent, long tasks, re-renders |
| Graphics | time, draw calls, triangles **including shadow passes**, bytes uploaded per frame, texture and buffer memory |
| Servers | requests a second, slowest 1%, queries per request |
| Rust | `criterion` or `hyperfine`, and allocations with `dhat` |

Then profile the worst rows (sampling CPU or heap profiler) to find the line. Don't guess: the slow part is often not the code that looks slow.

## 4. Scan, then read

- TypeScript: `bunx fallow audit`, `bunx fallow duplication` (`dupes` in older versions) and `bunx fallow health`. Rust: `cargo clippy`. Scores based on *estimated* coverage are mostly noise; look at the functions that are really complex.
- Then read every source file. Tools miss the same idea written two ways. List what you find under:
  - **Algorithm:** a scan inside a loop, the same value worked out again for each item, all of something redone when one part changed
  - **Data structure:** an array searched by id (use a `Map`), membership by `includes` (use a `Set`), a chain of ifs that is really a table
  - **Waste:** temporary objects in hot loops, whole buffers sent for a few changes, work for things nobody can see
  - **Repeated code:** helpers, constants, styles
  - **Tangled:** functions that do several jobs, files that are hard to find things in
  - **Dead:** unused code, options and dependencies

Use subagents only when there is too much to read in one go: one per folder, read-only, reporting `file:line`, the cost and the fix.

## 5. Fix by proven value

1. What the measurements show, biggest first.
2. Repeated code and tangled functions.
3. Leave alone anything tiny in the numbers and clear to read. A faster version that is harder to follow, with no measured gain, is a loss.

After each group: checks, the recorded results, the screenshots, the benchmark. Undo what didn't help or changed the look. Split a function where it changes job, not to please a score.

## 6. Finish

- Run the whole benchmark and every test again, and use the app for real.
- Commit the fixes, so a review of the branch sees them all. Have another model review it (the `pr-review` hook lists them), check each finding, and repeat until nothing holds up.
- Report: a before and after table with the same script for both; what was fixed; what was tried and dropped, and why; what is still over budget; what couldn't be measured, such as a real device.

# 27. Caching and invalidation

[Course index](../../../../README.md)

## Learning objective

Refresh affected booking data after a confirmed mutation.

## Materials

- [Caching and invalidation code patch](resources/01-Caching-and-invalidation-code-patch.txt) — Provides the complete query-key hierarchy and confirmed-mutation invalidation hook used in the lesson.
- [Lesson demonstration commands](resources/02-Lesson-demonstration-commands.txt) — Runs the TypeScript check and starts the development application for browser verification.
- [Confirmed-mutation invalidation checklist](resources/03-Confirmed-mutation-invalidation-checklist.txt) — Helps identify and verify the cached results that must refresh after a successful mutation.

## Runnable HTTP companion

Use the [server-state exercise, contract and worked results](../../../../booking-lab/SERVER-STATE.md). The local test-persona server is newly supplied synthetic practice, not production authentication or live hosted-provider evidence.

## Check your understanding

A confirmed change now refreshes the booking views that depend on it.

## Next lesson

Next, handle a reversible update before confirmation arrives.

# 28. Optimistic updates

[Course index](../../../../README.md)

## Learning objective

Apply a reversible booking update and restore prior data after failure or conflict.

## Materials

- [optimistic-booking-update-reference](resources/01-optimistic-booking-update-reference.txt) — Provides a copyable typed mutation and component fragment for a reversible booking-status update.
- [optimistic-update-verification-checklist](resources/02-optimistic-update-verification-checklist.txt) — Helps verify the speculative, successful, failed, and conflicting mutation states without leaving misleading booking data on screen.

## Runnable HTTP companion

Use the [server-state exercise, contract and worked results](../../../../booking-lab/SERVER-STATE.md). The local test-persona server is newly supplied synthetic practice, not production authentication or live hosted-provider evidence.

## Check your understanding

An unconfirmed change can be reversed visibly when the server rejects it.

## Next lesson

Next, connect the supplied identity flow without treating UI visibility as security.

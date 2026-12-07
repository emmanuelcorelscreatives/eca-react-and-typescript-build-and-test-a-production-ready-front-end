# 33. Network mocking

[Course index](../../../../README.md)

## Learning objective

Use controlled fixtures to test slow and failed network responses.

## Materials

- [network-mocking-demo-files](resources/01-network-mocking-demo-files.txt) — Provides the complete fixture, MSW handlers, Vitest setup, and dashboard network-state tests used in the lesson.
- [network-mocking-commands](resources/02-network-mocking-commands.txt) — Lists the exact commands for installing MSW and running the focused network-state tests.
- [slow-and-failed-response-checklist](resources/03-slow-and-failed-response-checklist.txt) — Helps verify that a network mock exercises visible behavior without relying on the live API.

## Runnable automated-quality companion

See the [locked setup, fixtures, test commands and regression exercise](../../../../booking-lab/QUALITY.md). Preserve each fixture’s actual contract and distinguish mocked responses from the local HTTP and live-provider cases.

## Check your understanding

Network delay and failure can now be reproduced without relying on the live API.

## Next lesson

Next, test a complete login, edit, and recovery journey in a browser.

# 34. Browser journeys

[Course index](../../../../README.md)

## Learning objective

Test login, booking edit, and failure recovery as an end-to-end browser journey.

## Materials

- [Browser journey example](resources/01-Browser-journey-example.txt) — Copyable Playwright configuration, test, and run command. Match the example routes, accessible names, request method, and API path to the dashboard under test.

## Runnable automated-quality companion

See the [locked setup, fixtures, test commands and regression exercise](../../../../booking-lab/QUALITY.md). Preserve each fixture’s actual contract and distinguish mocked responses from the local HTTP and live-provider cases.

The [local connected recovery exercise](../../../../booking-lab/BROWSER-JOURNEY.md)
supplies a clearly adapted persona/fixture path, one narrow503 and a real local
retry/read-back. It does not replace the original dedicated-account prerequisites.

## Check your understanding

A browser test now covers the dashboard’s critical user journey.

## Next lesson

Next, make that journey repeatable across test runs.

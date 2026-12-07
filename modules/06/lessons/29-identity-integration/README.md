# 29. Identity integration

[Course index](../../../../README.md)

## Learning objective

Use the supplied identity flow while distinguishing UI guards from server authorization.

## Materials

- [Identity integration patch](resources/01-Identity-integration-patch.txt) — Provides the typed React integration files used in the demonstration while keeping the supplied identity client as the authentication boundary.
- [Identity boundary demonstration commands](resources/02-Identity-boundary-demonstration-commands.txt) — Collects the exact development and direct-request commands used to verify that a hidden control does not enforce server permission.
- [Identity integration review](resources/03-Identity-integration-review.txt) — Provides a concise implementation review for identity-aware UI and server-denial handling.

## Runnable HTTP companion

Use the [server-state exercise, contract and worked results](../../../../booking-lab/SERVER-STATE.md). The local test-persona server is newly supplied synthetic practice, not production authentication or live hosted-provider evidence.

## Check your understanding

The UI reflects identity and denial without claiming to enforce server access.

## Next lesson

Next, integrate real API reads and changes throughout the dashboard.

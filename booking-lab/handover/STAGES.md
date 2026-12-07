# Stage checklist

| Stage | Where to check | What to observe |
|---|---|---|
| Typed foundation | [Checkpoint guide](../README.md) | Three distinct rows and the contract challenge fails before repair. |
| State and effects | [Checkpoint guide](../README.md) | Search and status combine; Escape resets selection. |
| Routing | [Browser cases](../e2e/booking.spec.ts) | Search survives detail navigation; deep refresh and heading focus work. |
| Forms | [Browser cases](../e2e/booking.spec.ts) | Invalid/rejected drafts remain; only acceptance advances saved version. |
| Server state | [HTTP lab](../SERVER-STATE.md) | Viewer receives server denial, stale editor receives conflict, and refetch shows the actual value. |
| Automated quality | [Testing guide](../QUALITY.md) | Baseline passes, unchanged regression rejects the seeded defect, restored source passes again. |
| Delivery | [Delivery guide](../DELIVERY.md) | Preserve two artifacts, switch and restore the baseline; [compare eager/lazy builds](../PERFORMANCE.md); full profiling and hosted deployment remain separate. |
| Handover | [Start here](START-HERE.md) | Ask a second reviewer to reproduce selected checks from a fresh checkout and retain their own evidence. |

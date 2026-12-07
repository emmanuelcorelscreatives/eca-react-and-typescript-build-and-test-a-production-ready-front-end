# 40. Deployment configuration

[Course index](../../../../README.md)

## Learning objective

Separate public build-time settings from confidential values.

## Materials

- [Public build configuration example](resources/01-Public-build-configuration-example.txt) — Provide a copyable example of the documented public setting and the small client configuration module.
- [Deployment configuration record](resources/02-Deployment-configuration-record.txt) — Record the public build input, its owner, and an access check without storing credentials.

## Local delivery companion

See the [static preview, profiling boundaries and preserved-artifact rollback exercise](../../../../booking-lab/DELIVERY.md). Public hosting remains separate and must not be inferred from a local check.

## Check your understanding

The build has documented public settings without exposing secrets.

## Next lesson

Next, publish a versioned artifact and define its recovery path.

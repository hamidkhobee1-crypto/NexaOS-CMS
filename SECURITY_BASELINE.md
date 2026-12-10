# Security Baseline

Target: OWASP ASVS 5.0 Level 2 for applicable controls, with stricter review for identity, authorization, cryptographic key handling, and release integrity.

This file defines the target, not a certification. Each applicable requirement must be mapped to an implementation and test before claiming conformance.

## Release blockers

- Critical or High unresolved exploitable finding;
- secret detected in source or public assets;
- missing server-side authorization on protected routes;
- failed cross-site request validation;
- failed site-scope isolation test;
- SQL query built from untrusted string concatenation;
- untrusted executable package accepted by the main Worker;
- modified applied migration checksum;
- invalid product identity constant;
- deployment artifact integrity mismatch.

## Required testing

Unit tests, contract tests, integration tests against an isolated Turso database, staging DAST, dependency audit, static source scan, upload fuzzing when ZIP upload is implemented, and restore drills before destructive schema changes.

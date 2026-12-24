export const RISK_GUIDE = `
- high, read closely: sign-in, permissions, payments, secrets, database changes, CI and
  deployment, running commands, handling untrusted input, or code whose silent failure makes
  everything after it wrong.
- medium, skim: ordinary product code, and instructions an AI agent will follow.
- low: docs, sample data, generated files, exact copies, and tests.

A high finding raises its file to high. Every level needs a reason in plain words.
`;

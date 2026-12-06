## Summary
<!-- Describe what this PR changes and why. -->

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Security / RLS / RBAC hardening
- [ ] Documentation / CI
- [ ] Refactor / Chore

## BizFlow Architecture & Security Checklist
- [ ] TypeScript strict mode passes (`npm run typecheck`)
- [ ] ESLint passes (`npm run lint`)
- [ ] Unit & integration tests pass (`npm test`)
- [ ] Production build succeeds (`npx next build --webpack`)
- [ ] No secrets, `.env` files, or local databases (`*.db`) included
- [ ] All monetary calculations stay in integer paise inside `src/domain/calculations/`
- [ ] Every server action / API route validates inputs with Zod and enforces RBAC + server-resolved `organizationId`
- [ ] No existing customer/financial data or RLS policies were weakened or deleted

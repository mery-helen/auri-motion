# Parecer de Conformidade — Tarefa 2

**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA12 — Guard global `APP_GUARD` com `JwtAuthGuard`; rotas não-`@Public()` sem token → 401 antes de controller; “apenas cadastro e login são `@Public()`” (literal do CA12) | **parcialmente atendido** | `apps/api/src/app.module.ts` (registra `APP_GUARD JwtAuthGuard`), `apps/api/src/common/guards/jwt-auth.guard.ts` (respeita `IS_PUBLIC_KEY` via `Reflector`), `apps/api/src/modules/auth/auth.controller.ts` (`register`/`login` com `@Public()`), teste e2e de controller cobre `GET /protected` sem token → 401 (`apps/api/src/modules/auth/auth.controller.spec.ts`). Porém `GET /` também foi marcada como `@Public()` em `apps/api/src/app.controller.ts` (diverge do “apenas cadastro e login”). |
| CA13 — papel fixado no servidor no cadastro (ignora `role` do cliente), persistido no `User`, no payload do token | **atendido** | `apps/api/src/modules/auth/auth.service.ts` (define `role: 'CUSTOMER'` no create, retorna `role`, assina JWT com `{ sub, role }`), `apps/api/src/modules/auth/strategies/jwt.strategy.ts` (`validate` retorna `{ userId, role }`). Testes: `apps/api/src/modules/auth/auth.service.spec.ts` (cria como `CUSTOMER` e ignora `role` enviado); `apps/api/src/modules/auth/auth.controller.spec.ts` (envio de `role: 'ADMIN'` não eleva; com `forbidNonWhitelisted` pode dar 400, comportamento tratado como não elevação). |

**Evidência de execução (comandos do despacho):**
- `cd apps/api; npx vitest run src/modules/auth/auth.service.spec.ts src/modules/auth/auth.controller.spec.ts` → 2 arquivos, 21 testes passaram.
- `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/app.e2e-spec.ts` → 1 arquivo, 1 teste passou.

## Apontamentos
1. **CA12 violado: `GET /` foi marcada como `@Public()` (além de cadastro/login).** — `apps/api/src/app.controller.ts` (decorator `@Public()` em `getHello()` / rota `GET /`, além de ajuste textual).  
   Critério violado: CA12 — “apenas cadastro e login são `@Public()`.” (spec 002, seção Critérios de aceite).  
   Evidência (diff): em `app.controller.ts` foi adicionado `@Public()` ao handler `GET /`; nenhuma outra rota fora `auth.controller.ts` aparece como `@Public()` no diff. Com o guard global ativo, isso deixa a rota raiz pública indevidamente segundo o CA12.

2. **Escopo/arquivos previstos: alteração fora do conjunto listado para a Tarefa 2.** — `apps/api/src/app.controller.ts`.  
   Critério violado: conformidade de escopo da tarefa (texto: arquivos previstos não incluem `app.controller.ts`).  
   Evidência (diff): mudança em `app.controller.ts` (não previsto). Observação: não é, por si só, falha funcional de CA13, mas é desvio de escopo da tarefa e introduz o problema do apontamento 1.

Observações (não bloqueantes):
- `apps/api/src/common/decorators/public.decorator.ts`, `apps/api/src/common/guards/jwt-auth.guard.ts`, `apps/api/src/app.module.ts`, `apps/api/src/modules/auth/auth.controller.ts`, `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/modules/auth/strategies/jwt.strategy.ts` estão coerentes com CA12/CA13 no que foi solicitado pela tarefa.
- O comportamento “ignorar role do cliente”: atendido tanto por fixar `role` no servidor (`auth.service.ts`) quanto pelos testes; a rejeição 400 por `forbidNonWhitelisted` (quando aplicável) também impede elevação — o teste do controller registra esse caso explicitamente e considera correto.
- Tarefa 2 não exige `RolesGuard`/rotas admin/pacientes; não há indícios disso no diff (escopo preservado exceto o ajuste em `app.controller.ts`).

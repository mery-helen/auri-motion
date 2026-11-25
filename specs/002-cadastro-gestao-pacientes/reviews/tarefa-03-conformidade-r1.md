# Parecer de Conformidade — Tarefa 3

**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA14 — endpoint declara papel exigido com `@Roles()` | atendido | `apps/api/src/modules/admin/admin.controller.ts:11` |
| CA14 — token válido sem papel exigido → `RolesGuard` devolve 403 | atendido | `apps/api/src/common/guards/roles.guard.ts:29-31`; teste `apps/api/src/modules/admin/admin.controller.spec.ts:72-84` |
| CA14 — com papel exigido, chamada segue normalmente | atendido | `apps/api/src/common/guards/roles.guard.ts:33`; teste `apps/api/src/modules/admin/admin.controller.spec.ts:86-98` |
| CA14 — rota mínima `GET /admin/ping` protegida por `@Roles(Role.ADMIN)`, sem funcionalidade administrativa | atendido | `apps/api/src/modules/admin/admin.controller.ts:10-18` (retorna apenas `{ ok: true }`) |
| Tarefa 3 — sem token → 401 via guard global | atendido | `apps/api/src/app.module.ts:18-19` (ordem `JwtAuthGuard`, `RolesGuard`); teste `apps/api/src/modules/admin/admin.controller.spec.ts:66-70` |
| Tarefa 3 — decorator/guard/controller/specs/registro `APP_GUARD` presentes | atendido | `apps/api/src/common/decorators/roles.decorator.ts`, `apps/api/src/common/guards/roles.guard.ts`, `apps/api/src/modules/admin/admin.controller.ts`, `apps/api/src/modules/admin/admin.controller.spec.ts`, `apps/api/src/app.module.ts:6,11,15,19` |
| Regressão auth (comando solicitado) | atendido | `cd apps/api; npx vitest run src/modules/auth/auth.controller.spec.ts src/modules/auth/auth.service.spec.ts` → 2 arquivos, 21 testes passando |

## Apontamentos
1. **[Observação, não bloqueante] Evidência TDD/auditabilidade incompleta no estado atual do working tree** — `git status --short` mostra `A apps/api/src/common/decorators/roles.decorator.ts`, `A apps/api/src/common/guards/roles.guard.ts`, `A apps/api/src/modules/admin/admin.controller.ts`, `A apps/api/src/modules/admin/admin.controller.spec.ts`, `M apps/api/src/app.module.ts`; `git show --name-only 41a0801 -- <arquivos da tarefa 3>` não retorna saída.
   Critério violado: nenhum critério funcional do CA14; risco de processo/auditabilidade reportado pelo implementador (“RED real por harness/spec; GREEN após ajustes; arquivos de produção já existiam parcialmente no working tree”).
   Evidência: o estado final está conforme CA14 e os testes passam (`admin.controller.spec.ts`: 3/3; regressão auth: 21/21), mas o histórico Git não contém um commit atômico verificável da tarefa 3 mostrando a transição RED→GREEN. Isso reduz rastreabilidade da auditoria TDD, embora não invalide a conformidade funcional observada.

## Evidência de execução
- `git diff 41a08016b830f41cabe415733bec6366f806e756`: confirma adição de `@Roles` (`ROLES_KEY`, `SetMetadata`), `RolesGuard` com `Reflector.getAllAndOverride`, retorno 403 via `ForbiddenException` quando papel ausente/não exigido, bypass quando sem `@Roles`, registro `APP_GUARD` com `JwtAuthGuard` antes de `RolesGuard`, `AdminController` mínimo em `/admin/ping` com `@Roles(Role.ADMIN)` e resposta `{ ok: true }`, e spec cobrindo 401/403/200.
- `cd apps/api; npx vitest run src/modules/admin/admin.controller.spec.ts`: **1 arquivo, 3 testes passando**.
- `cd apps/api; npx vitest run src/modules/auth/auth.controller.spec.ts src/modules/auth/auth.service.spec.ts`: **2 arquivos, 21 testes passando**.

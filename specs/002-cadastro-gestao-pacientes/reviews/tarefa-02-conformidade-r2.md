# Parecer de Conformidade — Tarefa 2 (rodada 2)

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA12 — Guard global `APP_GUARD`/`JwtAuthGuard`; rotas não-`@Public()` sem token → 401 antes do controller; apenas cadastro e login são `@Public()` | atendido | `apps/api/src/app.module.ts:16` (registra `APP_GUARD`), `apps/api/src/common/guards/jwt-auth.guard.ts:12-23` (bypass por `IS_PUBLIC_KEY` via `Reflector`), `apps/api/src/common/decorators/public.decorator.ts:3-4`, `apps/api/src/modules/auth/auth.controller.ts:13,39` (únicos `@Public()`), `apps/api/src/app.controller.ts:10-17` (`GET /` sem `@Public`, documenta 401). Evidência: `git grep "@Public"` só encontra decorator, register, login e o nome do teste. |
| CA13 — papel fixado no servidor no cadastro (ignora `role` do cliente), persistido no `User`, presente no payload do token | atendido | `apps/api/src/modules/auth/auth.service.ts:46,54,81-86` (cria com `role: 'CUSTOMER'`, retorna `user.role`, assina JWT `{ sub, role }`), `apps/api/src/modules/auth/strategies/jwt.strategy.ts:16-18` (`validate` tipado com `Role` e propaga `role`), `apps/api/src/modules/auth/dto/register.dto.ts:5-21` (sem campo `role`; `ValidationPipe` com `forbidNonWhitelisted: true` em `app.module.ts:21-27`). |

## Apontamentos R1 verificados

| # R1 | Situação | Evidência |
| --- | --- | --- |
| 1. Remover `@Public()` de `GET /` e ajustar e2e para 401; CA12 literal | atendido | `apps/api/src/app.controller.ts` não tem `@Public()`; `apps/api/test/app.e2e-spec.ts:19-23` espera `GET /` sem token → `401` e `body.erro === 'Unauthorized'`. |
| 2. Atualizar `docs/architecture.md` ID9 para `{ sub, role }` com motivo/consequência | atendido | `docs/architecture.md:87` descreve payload `{ sub, role }`, `Role` fixado pelo servidor/persistido em `User`, motivo (CA14/RolesGuard sem consulta extra) e consequência (mudança de papel efetiva na expiração/renovação do token). |
| 3a. Teste de `role` no body determinístico 400 e `user.create` não chamado | atendido | `apps/api/src/modules/auth/auth.controller.spec.ts:125-136` envia `role: 'ADMIN'`, espera `400`, erro contendo `role`, `prisma.user.create` não chamado e `prisma.user.findUnique` não chamado. |
| 3b. Tipar `role` com enum `Role` do Prisma em service/strategy | atendido | `apps/api/src/modules/auth/auth.service.ts:3,15` importa/usa `Role`; `apps/api/src/modules/auth/strategies/jwt.strategy.ts:5,16-17` importa/usa `Role` no payload e retorno. |

## Evidência de execução

- `cd apps/api; npx vitest run src/modules/auth/auth.service.spec.ts src/modules/auth/auth.controller.spec.ts src/app.controller.spec.ts` → **3 arquivos, 22 testes, PASS**.
- `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/app.e2e-spec.ts` → **1 arquivo, 1 teste, PASS**.
- `git grep -n "@Public" -- apps/api/src` → ocorrências apenas em `public.decorator.ts` e `auth.controller.ts` (register/login), mais texto do teste.

## Apontamentos

Sem apontamentos bloqueantes.

## Observações (não bloqueantes)

1. **Encoding no Swagger de `GET /`.** `apps/api/src/app.controller.ts:11-13` contém caracteres corrompidos na summary/descrições (`Sauda��o`, `invǭlido`). Não afeta CA12/CA13 nem comportamento; vale corrigir para evitar ruído no Swagger/contrato.

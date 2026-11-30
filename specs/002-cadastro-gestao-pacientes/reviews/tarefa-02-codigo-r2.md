# Parecer de Código — Tarefa 2, rodada 2

**Veredito:** APROVADO

## Escopo revisado

- **Tarefa:** 2 — CA12, CA13 (rodada 2).
- **Base:** `7964050aeb0be7ef9eb17e8629e317674c71478b`.
- **Diff:** 9 arquivos, 137 inserções / 14 remoções (`git diff 7964050...`).
- **Referências:** `specs/002-cadastro-gestao-pacientes/spec.md`, `docs/architecture.md` v1.7.0, decisões R1 em `specs/002-cadastro-gestao-pacientes/reviews/tarefa-02-decisoes-r1.md`.

## Evidência de execução

- `cd apps/api; npx vitest run src/modules/auth/auth.service.spec.ts src/modules/auth/auth.controller.spec.ts --reporter=verbose` → **2 arquivos, 21 testes, PASS**.
- Contexto informado: suíte total da tarefa **3 arquivos, 22 testes PASS**; `test/app.e2e-spec.ts` **1/1 PASS**. O arquivo `apps/api/test/app.e2e-spec.ts` foi revisado e está coerente com a decisão R1 (`GET /` sem token → 401).

## Verificação dos apontamentos R1

| # | Apontamento R1 | Situação | Evidência |
|---|---|---|---|
| 1 | `GET /` não pode ser `@Public()`; CA12 exige apenas cadastro/login públicos | **Resolvido** | `git grep "@Public"` retorna apenas `auth.controller.ts:13,39` (`register`, `login`). `app.controller.ts` não tem `@Public` e documenta `401` (`apps/api/src/app.controller.ts:10-17`). `test/app.e2e-spec.ts:19-23` espera 401 sem token. |
| 2 | Conflito ID9 vs CA13 sobre `role` no JWT | **Resolvido** | `docs/architecture.md:87` (ID9) atualizado para payload `{ sub, role }`, com motivo (CA14/RolesGuard sem consulta extra) e consequência (papel só muda na expiração/renovação). Código alinhado: `auth.service.ts:81-86` assina `{ sub, role }`; `jwt.strategy.ts:16-18` valida/propaga `Role`. |
| 3a | Teste de role no body permissivo | **Resolvido** | `auth.controller.spec.ts:125-136` envia `role: 'ADMIN'`, espera `400`, afirma erro contendo `role`, `prisma.user.create` não chamado e `prisma.user.findUnique` não chamado. Coerente com `ValidationPipe` global `whitelist/forbidNonWhitelisted` (`app.module.ts:20-26`). |
| 3b | Tipagem fraca de `role` | **Resolvido** | `auth.service.ts:3,15,46,54` usa `Role` do Prisma; `jwt.strategy.ts:5,16` tipa payload/retorno com `Role`. `RegisteredUser.role` é `Role` (`auth.service.ts:11-17`). |

## Conformidade CA12/CA13

- **CA12:** `APP_GUARD` global registrado com `JwtAuthGuard` (`app.module.ts:16`). `JwtAuthGuard` respeita `IS_PUBLIC_KEY` via `Reflector.getAllAndOverride` em handler/classe (`jwt-auth.guard.ts:12-23`). Rotas não públicas sem token retornam 401 antes do controller, coberto por `GET /protected` no teste e2e de módulo (`auth.controller.spec.ts:43-49,138-142`) e por `GET /` no e2e da app (`test/app.e2e-spec.ts:19-23`). Apenas `register` e `login` estão públicos.
- **CA13:** papel fixado no servidor em `role: 'CUSTOMER'` no create (`auth.service.ts:41-47`), ignorando qualquer papel do cliente; DTO de registro não declara `role` (`register.dto.ts`) e `forbidNonWhitelisted` rejeita campo extra. Role persiste no usuário, retorna na resposta e entra no JWT. Testes provam comportamento: service ignora `role: 'ADMIN'` e persiste `CUSTOMER` (`auth.service.spec.ts:106-122`); controller rejeita com 400 e não chama create/findUnique (`auth.controller.spec.ts:125-136`); login inclui `role` no token (`auth.service.spec.ts:184-205`, `auth.controller.spec.ts:197-220`).

## Apontamentos (bloqueiam)

Nenhum.

## Sugestões (não bloqueiam)

1. **Mojibake em textos Swagger do `AppController`** — `apps/api/src/app.controller.ts:11-13` contém `sauda��o`/`invǭlido` nas strings alteradas pelo diff. Não afeta comportamento, mas degrada a documentação `/docs`. Sugestão: corrigir para “saudação”/“inválido” em UTF-8.
2. **Literal `'CUSTOMER'` em vez de enum `Role`** — `apps/api/src/modules/auth/auth.service.ts:46` usa `role: 'CUSTOMER'`. Com a tipagem atual compila, mas `role: Role.CUSTOMER` (ou `Role` importado) tornaria a intenção explícita e reduziria risco de drift caso o enum mude.
3. **Swagger de registro omite `role` na resposta** — `auth.controller.ts:31-34` documenta 201 sem schema/tipo de resposta; o payload real inclui `role` (`RegisteredUser`). Não bloqueia CA13, mas é dívida de contrato Swagger (relevante para ID14 quando ativado).

## Observações fora do escopo deste diff

- Itens US02 ainda pendentes no recorte maior: `RolesGuard`/`@Roles`/rota admin mínima (CA14), `ApiBearerAuth`/`addBearerAuth` (CA16), cobertura completa de CA17/CA18 conforme spec, e demais CAs de pacientes. Não fazem parte da Tarefa 2.
- Dívidas pré-existentes já registradas em `docs/architecture.md`: ID10, ID14, ID17 (validationSchema), ID18, ID20, ID21.

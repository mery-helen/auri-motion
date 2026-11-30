# Parecer de Código — Tarefa 2

**Veredito:** REPROVADO

## Escopo revisado

- **Tarefa:** 2 — Guard global `@Public()` + papel no servidor e no token (CA12, CA13)
- **Diff revisado:** `git diff 7964050aeb0be7ef9eb17e8629e317674c71478b` (9 arquivos, 125 inserções / 11 remoções)
- **Spec:** `specs/002-cadastro-gestao-pacientes/spec.md` (CA12, CA13)
- **Arquitetura:** `docs/architecture.md` v1.7.0

## Evidência de execução

- `cd apps/api; npx vitest run src/modules/auth/auth.service.spec.ts src/modules/auth/auth.controller.spec.ts` → **2 arquivos, 21 testes, PASS**.
- `cd apps/api; npx vitest run --config ./vitest.config.e2e.ts test/app.e2e-spec.ts` → **1 arquivo, 1 teste, PASS**.

## Apontamentos (bloqueiam)

1. **`GET /` marcado como `@Public()` viola a literalidade do CA12**
   - `apps/api/src/app.controller.ts:11` — `@Public()` adicionado em `getHello()`.
   - Regra violada: Spec CA12 — “*apenas cadastro e login são `@Public()`*”. A arquitetura §4/§5 e o desenho de guard global também pressupõem que rotas públicas sejam exceção explícita e mínima.
   - Prejuízo concreto: qualquer endpoint público além de cadastro/login amplia a superfície sem autenticação. Hoje é apenas um health/root, mas o CA é normativo e a tarefa o cita explicitamente; aceitar “mais um público” abre precedente para futuras rotas escaparem do guard global. Se a intenção é manter `GET /` público (razoável para smoke/health), o CA/arquitetura precisa ser ajustado na mesma entrega, ou a rota deve ser protegida/movida para um endpoint de health explicitamente previsto.

2. **Payload JWT inclui `role`, contrariando `docs/architecture.md` ID9 como escrito**
   - `apps/api/src/modules/auth/auth.service.ts:81-85` — `signAsync({ sub: user.id, role: user.role }, ...)`.
   - `apps/api/src/modules/auth/strategies/jwt.strategy.ts:15-17` — `validate` recebe/propaga `role`.
   - `apps/api/src/modules/auth/auth.service.spec.ts:178-201` — teste espera payload `{ sub: 'user-1', role: 'CUSTOMER' }`.
   - Regra violada: `docs/architecture.md` ID9 — “*Payload do token contém apenas `sub` (userId). Como o sistema opera com perfil único...*”. O revisor toma `architecture.md` como régua; CA13 da spec exige justamente o oposto (“*passa a constar no payload do token*”).
   - Prejuízo concreto: há divergência normativa entre spec e arquitetura no próprio repositório. Sem atualizar a arquitetura na mesma mudança, revisores futuros/implementações seguintes não têm fonte única de verdade: seguir ID9 quebra CA13/CA14; seguir CA13 viola ID9. Isso também afeta decisões de segurança (o que pode ser confiado do token). **Ação esperada:** atualizar ID9/§6/§7 conforme a decisão de US02 (papel no token, semântica de perfil) ou registrar explicitamente a exceção aprovada.

## Sugestões (não bloqueiam)

- **Tipagem do papel fraca e duplicada.** `RegisteredUser.role` é `'CUSTOMER' | 'ADMIN'` literal em `apps/api/src/modules/auth/auth.service.ts:11-17`; `JwtStrategy.validate` tipa `role` como `string` (`apps/api/src/modules/auth/strategies/jwt.strategy.ts:15`). O Prisma já declara `enum Role` (`apps/api/prisma/schema.prisma:14-17`). Usar o tipo `Role` gerado pelo Prisma (ou um tipo de domínio compartilhado) evita drift entre schema, serviço, estratégia e futuros guards (`RolesGuard`/`@Roles`). Prejuízo evitado: um valor inválido/inconsistente compila e só falha em runtime.
- **`JwtStrategy.validate` não valida a forma/valor de `role`.** `apps/api/src/modules/auth/strategies/jwt.strategy.ts:15-17` apenas repassa `payload.role`. Um token assinado com `role` ausente/inválido (ex.: chave comprometida em outro contexto, bug de emissor, migração) propagaria `role: undefined`/valor inesperado. Sugestão: validar que `sub` é string não vazia e `role` pertence ao enum antes de retornar; falhar com 401 em caso inválido.
- **Swagger de registro omite `role` na resposta.** `apps/api/src/modules/auth/auth.controller.ts:24-32` documenta `id/name/email/createdAt`, mas o serviço retorna `role` (`auth.service.ts:50-56`, `auth.controller.spec.ts:114-122`). Não bloqueia CA12/CA13, mas cria contrato Swagger divergente do payload real — relevante porque ID14/CA16 apontam o Swagger como contrato.
- **Teste de “role enviado pelo cliente” é permissivo.** `apps/api/src/modules/auth/auth.controller.spec.ts:125-152` aceita `201` *ou* `400`. Com `forbidNonWhitelisted: true` (`app.module.ts:21-25`) e sem `role` no DTO (`register.dto.ts`), o comportamento esperado é determinístico (`400`). O teste atual prova “não eleva papel”, mas mascararia regressão de validação. Sugestão: fixar a expectativa em `400` e ausência de `user.create`.

## Observações fora do escopo deste diff

- **CA14/CA16/parte de CA17 não cobertos por esta tarefa (não reprovação):** grep em `apps/api/src` não encontrou `RolesGuard`, `@Roles`, `ApiBearerAuth`/`addBearerAuth`, nem rota `admin/ping`. Compatível com o recorte “Tarefa 2 — CA12, CA13”, mas são itens obrigatórios da US02 antes do fechamento da história.
- **`docs/architecture.md` já sinaliza dívidas relacionadas:** ID10/ID14/ID17/ID18/ID20/ID21 e módulos US02-US05 ainda não implementados (seção “Dívida conhecida ao fim de US01”). Não fazem parte do diff.
- **`auth.controller.spec.ts` usa sufixo `.spec.ts` mas é e2e de módulo (sobe app Nest, usa supertest).** Pré-existente ao padrão do arquivo; não alterado em essência pelo diff, apenas estendido. Candidato a alinhamento futuro de nomenclatura/configuração de teste.

# Decisões — Tarefa 2, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | `GET /` marcado `@Public()`, viola literal do CA12 ("apenas cadastro e login são `@Public()`") e sai do escopo previsto | conformidade/código | aceito | Remover `@Public()` de `GET /` (rota de scaffold sem função no produto) e ajustar `test/app.e2e-spec.ts` para esperar 401 sem token. CA12 permanece como está. |
| 2 | JWT inclui `role` (correto por CA13) mas conflita com `docs/architecture.md` ID9 ("payload contém apenas `sub`") | código | aceito | Código correto conforme CA13; atualizar ID9 em `docs/architecture.md` para payload `{ sub, role }`, registrando motivo e consequência (papel só muda quando o token expira). |
| 3a | Teste "role enviado pelo cliente" permissivo (`201` ou `400`) | código (sugestão promovida) | aceito | Tornar determinístico: esperar 400 e `user.create` não chamado, dado `forbidNonWhitelisted: true`. |
| 3b | Tipagem de `role` fraca/duplicada (`'CUSTOMER'|'ADMIN'` literal, `string` na strategy) | código (sugestão promovida) | aceito | Tipar `role` com o enum `Role` do Prisma em `auth.service.ts` e `jwt.strategy.ts`. |

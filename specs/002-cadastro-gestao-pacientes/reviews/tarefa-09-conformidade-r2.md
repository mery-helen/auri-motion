# Parecer de Conformidade — Tarefa 9 (R2)

**Veredito:** REPROVADO

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — cadastro válido vinculado ao dono (web: formulário envia payload) | atendido | `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:133`, `patient-form.component.spec.ts:111` |
| CA2 — CPF inválido rejeitado com erro específico (web) | atendido | `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:101`, `patient-form.component.spec.ts:100` |
| CA3 — CPF duplicado na carteira, erro e campos mantidos (web) | atendido | `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:178`, `patient-form.component.spec.ts:130` |
| CA4 — obrigatórios em branco rejeitam e não submetem | atendido | `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:141`, `patient-form.component.spec.ts:78` |
| CA5 — queixa/histórico/comorbidades guardados e exibidos no perfil | parcialmente atendido | `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts:111`, `patient-profile.component.html:45`, `patient-profile.component.spec.ts:49` |
| CA6 — listagem só do dono, busca por nome, só ativos, sem CPF na lista (web) | atendido com ressalva de evidência | `apps/web/src/app/features/patients/patients-list/patients-list.component.ts:57`, `patients.service.ts:54`, `patients-list.component.spec.ts:56`; backend: `apps/api/src/modules/patients/patients.service.ts:39` |
| CA7 — empty state com sugestão de primeiro cadastro | atendido | `apps/web/src/app/features/patients/patients-list/patients-list.component.html:53`, `patients-list.component.spec.ts:74` |
| CA9 — inativar some da lista ativa, reativar devolve à listagem ativa; sem exclusão definitiva | atendido | `apps/web/src/app/features/patients/patients-list/patients-list.component.ts:30,35,46`; `apps/api/src/modules/patients/dto/list-patients-query.dto.ts:8`; `apps/api/src/modules/patients/patients.service.ts:39,121,125`; `patients-list.component.spec.ts:87,140` |
| CA10 — edição persiste alterações; CA2/CA3 valem na edição (web) | **não atendido** | `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:59,160`; `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts:1` (ausência de testes de edição) |
| CA11 — erro de rede/timeout exibe conectividade e mantém campos (web) | parcialmente atendido | `patient-form.component.spec.ts:143`; `patients-list.component.spec.ts:98,112,163`; `patient-profile.component.spec.ts:1` (ausência de cobertura de rede em carregar/inativar/reativar perfil) |
| CA19 — tratamento 401 centralizado no interceptor; token lido de `response.data` | atendido (verificação) | `apps/web/src/app/core/interceptors/jwt.interceptor.spec.ts` executado: 6/6 passando; `apps/web/src/app/features/patients/patients.service.ts:66,72,78,84,90,96` |

## Apontamentos

1. **CA10 sem cobertura de teste para fluxo de edição** — `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts:1`
   Critério violado: CA10 — "Dado que estou autenticado e edito um paciente meu, quando altero dados (...) e salvo, então as alterações são persistidas (...) e as validações de CA2 e CA3 valem também na edição." (`spec.md:29`). Decisão R1 aceita: "Testes de edição: carregar paciente, update, CPF inválido, 409 e erro de rede mantendo os campos." (`reviews/tarefa-09-decisoes-r1.md:5`).
   Evidência: o componente possui modo edição (`isEditMode/patientId`, `getById` no `ngOnInit`, `update` no submit — `patient-form.component.ts:59-90,160-163`), mas a spec do form contém apenas cenários de criação/validação/409/rede em criação. Não há teste carregando rota com `id`, verificando patch do formulário, chamando `update`, nem cobrindo CA2/CA3/CA11 no contexto de edição.

2. **CA11 sem cobertura de rede em carregar perfil, inativar e reativar no perfil** — `apps/web/src/app/features/patients/patient-profile/patient-profile.component.spec.ts:1`
   Critério violado: CA11 — "Dado que preencho o formulário de cadastro ou edição e submeto, quando a requisição falha por erro de rede ou timeout, então uma mensagem de erro de conectividade é exibida..." (`spec.md:30`), aplicado na R1 também às ações de perfil/inativar/reativar. Decisão R1 aceita: "Testes de erro de rede em inativar, reativar e carregar perfil." (`reviews/tarefa-09-decisoes-r1.md:7`).
   Evidência: o componente trata `status === 0` em `loadPatient/onInactivate/onReactivate` (`patient-profile.component.ts:48-76`), mas `patient-profile.component.spec.ts` tem apenas 2 testes (exibição CA5 e inativar sucesso). Não há teste para falha de rede ao carregar perfil, nem para falha de rede em inativar/reativar.

3. **Mojibake persistente em UI e nomes de teste** — `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:78,83,86,95,96,104,105,108,116,117,125,128,173,181,185,190`; `apps/web/src/app/features/patients/patient-profile/patient-profile.component.ts:67,72,75`; `apps/web/src/app/features/patients/patients-list/patients-list.component.ts:77,85`; specs: `patient-form.component.spec.ts:78,100,111`; `patient-profile.component.spec.ts:49,56`; `patients-list.component.spec.ts:56,74,112,126,140,163`
   Critério violado: decisão R1 aceita item 5 — "Regravar em UTF-8 sem BOM, corrigir as strings e fazer os testes assertarem o texto acentuado correto." (`reviews/tarefa-09-decisoes-r1.md:9`).
   Evidência: os HTMLs foram corrigidos, mas os componentes TS ainda contêm mensagens corrompidas (`Nǜo foi poss��vel...`, `obrigat��rio`, `invǭlido`, `nǜo encontrado`, `jǭ estǭ em uso`, `mǭximo`). Vários títulos de teste também permanecem com mojibake; algumas asserções evitam o texto acentuado completo, mascarando o defeito.

4. **CA6 teste com nome de falsa confiança sobre escopo por dono** — `apps/web/src/app/features/patients/patients-list/patients-list.component.spec.ts:56`
   Critério violado: CA6 — "o sistema exibe apenas os pacientes que pertencem a mim..." (`spec.md:25`). Decisão R1 aceita: "Renomear o teste da lista para o que ele prova." (`reviews/tarefa-09-decisoes-r1.md:8`).
   Evidência: o teste chama-se `deve exibir pacientes retornados pelo servi�o (CA6)` e apenas verifica renderização dos itens mockados e ausência de CPF; ele não prova escopo por dono. O nome continua sugerindo cobertura maior do que a exercitada.

## Verificação executada

- `git diff --name-status a59e66614d6b042d695ef8469d7a22807f0d316c` — executado.
- `cd apps/api; npx vitest run src/modules/patients` — **52/52 passando** (2 arquivos).
- `cd apps/web; npx ng test --no-watch --include="src/app/features/patients/**/*.spec.ts"` — **24/24 passando** (4 arquivos).
- `cd apps/web; npx ng test --no-watch --include="src/app/core/interceptors/jwt.interceptor.spec.ts"` — **6/6 passando** (1 arquivo).
- `cd apps/web; npx ng test --no-watch` — **não executado nesta revisão** (limitação de tempo/orçamento de execução). Não conto como evidência de regressão global.

## Observações de escopo

- A expansão mínima de contrato para CA9 (`GET /patients?status=inactive`, DTO, filtro por `userId`, testes) está presente e coerente com a decisão R1 (`list-patients-query.dto.ts`, `patients.service.ts:39-59`, testes API passando). Não identifiquei exclusão definitiva.
- Não reabri S2/S3, conforme decisões R1.

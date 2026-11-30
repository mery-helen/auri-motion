# Parecer de Conformidade — Tarefa 9

**Veredito:** APONTAMENTOS

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — cadastro válido registrado e vinculado à conta (web) | atendido | `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:130-157`, `patient-form.component.spec.ts:86-103`, `patients.service.ts:72-76` |
| CA2 — CPF inválido rejeitado com erro específico do campo, nada submetido (web) | atendido (cadastro); parcialmente comprovado na edição | `patient-form.component.ts:91-101,127-134`, `patient-form.component.html:27-31`, `patient-form.component.spec.ts:75-84` |
| CA3 — CPF duplicado na carteira impede duplicidade e exibe erro; reenvio não duplica (web) | atendido (cadastro); parcialmente comprovado na edição | `patient-form.component.ts:168-173`, `patient-form.component.html:14-18`, `patient-form.component.spec.ts:105-116` |
| CA4 — obrigatórios em branco rejeitam, apontam campos faltantes, não submetem | atendido | `patient-form.component.ts:82-121,127-134`, `patient-form.component.html:21-43`, `patient-form.component.spec.ts:53-73` |
| CA5 — queixa principal e histórico clínico salvos e exibidos no perfil, junto com comorbidades | atendido | `patient-form.component.ts:141-146`, `patient-form.component.html:45-59`, `patient-profile/patient-profile.component.html:39-50`, `patient-profile.component.spec.ts:48-53` |
| CA6 (web) — lista exibe pacientes do dono, busca por nome, sem CPF na listagem; inativados não aparecem | parcialmente atendido | `patients-list.component.html:24-68`, `patients-list.component.ts:24-61`, `patients-list.component.spec.ts:54-73`, `patients.service.ts:54-64`, `patients.service.spec.ts:23-59` |
| CA7 — empty state informa nenhum paciente e sugere primeiro cadastro | atendido | `patients-list.component.html:41-51`, `patients-list.component.spec.ts:72-83` |
| CA9 — inativar remove da lista ativa, preserva dados, sem exclusão física; reativar devolve à lista ativa (web) | não atendido integralmente | `patients-list.component.ts:28-42`, `patients-list.component.html:63`, `patient-profile.component.ts:25-41`, `patient-profile.component.html:54-58`, `patients-list.component.spec.ts:85-94`, `patient-profile.component.spec.ts:55-60` |
| CA10 — edição persiste alterações, perfil reflete novos dados; CA2/CA3 valem na edição (web) | não atendido integralmente | `patient-form.component.ts:58-79,150-152`, `patient-form.component.spec.ts:1-133` (sem caso de edição) |
| CA11 (web) — erro de rede/timeout exibe mensagem de conectividade e mantém campos preenchidos | parcialmente atendido | `patient-form.component.ts:162-166`, `patient-form.component.html:8-12`, `patient-form.component.spec.ts:118-132`, `patients-list.component.ts:52-59`, `patients-list.component.spec.ts:96-108`, `patient-profile.component.ts:57-63` |
| CA19 (verificação) — 401 só no interceptor, sem tratamento ad-hoc nas telas; token lido de `response.data` | atendido | `apps/web/src/app/core/interceptors/jwt.interceptor.spec.ts:70-148` (6/6 passando), `patients.service.ts:61-93`, `patients.service.spec.ts:23-130`; grep por `401/navigate(['/login'])` em `features/patients/**` sem ocorrências |

## Apontamentos

1. **CA10 sem cobertura de teste para fluxo de edição** — `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts:1-133`
   Critério violado: CA10 — "Dado que estou autenticado e edito um paciente meu, quando altero dados (...) e salvo, então as alterações são persistidas, o perfil reflete os novos dados e as validações de CA2 e CA3 valem também na edição." Também previsto na tarefa: "formulário com campos inválidos/nome vazio exibe erros e não submete..." e cobertura CA10.
   Evidência: o componente implementa modo edição (`isEditMode`, `getById`, `update`, `patient-form.component.ts:58-79,150-152`), mas a spec só exercita criação (`create`) e não contém nenhum teste que: carregue paciente existente, submeta alteração chamando `update`, verifique rejeição de CPF inválido na edição (CA2), verifique erro 409 na edição (CA3) ou verifique conectividade mantendo campos na edição (CA11). Não há prova automatizada do critério de edição.

2. **CA9 "reativar devolve o paciente à listagem ativa" sem fluxo web alcançável/comprovado** — `apps/web/src/app/features/patients/patients-list/patients-list.component.ts:28-42`, `apps/web/src/app/features/patients/patients-list/patients-list.component.html:53-67`, `apps/web/src/app/features/patients/patient-profile/patient-profile.component.spec.ts:55-60`
   Critério violado: CA9 — "inativar ... o paciente some da listagem ativa ... **reativar** devolve o paciente à listagem ativa. Não existe exclusão definitiva de paciente nesta história."
   Evidência: a lista só oferece ação "Inativar" e remove o item localmente; não há ação/filtro/caminho para visualizar inativos e reativá-los. O perfil possui botão "Reativar" quando `!isActive` (`patient-profile.component.html:54-58`) e chama `reactivate` (`patient-profile.component.ts:34-41`), mas a spec do perfil só testa inativar (`patient-profile.component.spec.ts:55-60`) e não testa reativar nem o retorno à lista ativa. Como a listagem não expõe pacientes inativos, o usuário não tem caminho UI claro para chegar a um paciente inativado e executar reativação.

3. **CA11 não coberto para falhas de rede nas ações de inativar/reativar/perfil** — `apps/web/src/app/features/patients/patients-list/patients-list.component.spec.ts:85-108`, `apps/web/src/app/features/patients/patient-profile/patient-profile.component.spec.ts:48-60`
   Critério violado: CA11 (web) — "quando a requisição falha por erro de rede ou timeout, então uma mensagem de erro de conectividade é exibida..." Aplicável às submissões/ações da feature.
   Evidência: há tratamento de `status === 0` em `onInactivate` da lista (`patients-list.component.ts:34-39`), `onInactivate/onReactivate/loadPatient` do perfil (`patient-profile.component.ts:57-63`), e templates exibem `data-testid="connectivity-error"`. Porém não há testes cobrindo falha de rede nessas ações: a lista testa conectividade apenas no carregamento (`patients-list.component.spec.ts:96-108`); o perfil não testa conectividade. O comportamento existe, mas não está comprovado por teste.

4. **CA6 "exibe apenas os pacientes que pertencem a mim" não é comprovável isoladamente no componente, mas o teste de lista não declara essa fronteira** — `apps/web/src/app/features/patients/patients-list/patients-list.component.spec.ts:54-59`
   Critério violado: CA6 (web) — "o sistema exibe apenas os pacientes que pertencem a mim...".
   Evidência: o teste "deve exibir pacientes retornados pelo servi�o (CA6)" verifica renderização e ausência de CPF, mas usa mock fixo do serviço sem afirmar contrato de escopo por dono. No frontend isso depende da API; o teste nomeado como CA6 pode dar falsa confiança sobre isolamento. Recomendo renomear/ajustar a descrição do teste para refletir o que efetivamente prova (renderização da lista retornada, sem CPF), mantendo a prova de isolamento no backend. *Severidade baixa (clareza de evidência de teste).*

## Observações de verificação

- Comando base inspecionado: `git diff --name-status/stat a59e66614d6b042d695ef8469d7a22807f0d316c` (14 arquivos, +1093/-19), escopo compatível com Tarefa 9.
- Remoção confirmada: `apps/web/src/app/features/patients/patients-stub/patients-stub.component.ts` deletado; TODO #2 removido de `app.routes.ts`; rotas reais `/patients`, `/patients/new`, `/patients/:id`, `/patients/:id/edit` adicionadas com `authGuard`.
- Testes executados:
  - `npm run test -- --no-watch --include="src/app/features/patients/**/*.spec.ts"` (apps/web): **4 arquivos, 19 testes, todos passando**.
  - `npm run test -- --no-watch --include="src/app/core/interceptors/jwt.interceptor.spec.ts"` (apps/web): **1 arquivo, 6 testes, todos passando**.
  - `npm run test -- --no-watch` (apps/web): **10 arquivos, 45 testes, todos passando**.
- CA19 verificado: sem `401`/redirect ad-hoc em `features/patients/**`; `PatientsService` lê `response.data` em todos os métodos (`patients.service.ts:61-93`).
- Não foram encontradas operações de exclusão definitiva em `features/patients/**` (busca por `delete/DELETE` sem ocorrências).

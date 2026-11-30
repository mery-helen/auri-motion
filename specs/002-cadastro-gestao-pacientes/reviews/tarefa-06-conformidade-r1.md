# Parecer de Conformidade — Tarefa 6

**Veredito:** APONTAMENTOS

## Insumos e evidências

- Spec lida: `specs/002-cadastro-gestao-pacientes/spec.md` (CA6, linha 25).
- Diff inspecionado: `git diff f6259c27ac539ed0caf1d3af1539d30f371cc7e3 -- apps/api/src/modules/patients` (diff completo do módulo obtido; a forma exata sem path foi bloqueada pelo hook de permissão do ambiente).
- Testes executados: `npx vitest run src/modules/patients/patients.controller.spec.ts src/modules/patients/patients.service.spec.ts` em `apps/api` — **2 arquivos, 26 testes, todos passando**.

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA6 — listagem exibe apenas pacientes que pertencem a mim (identidade pelo token, nunca query/body) | atendido (implementação); evidência de teste fraca | `patients.controller.ts:36-41`, `patients.service.ts:38-53`, `patients.controller.spec.ts:392-406` |
| CA6 — busca por nome parcial, case-insensitive (`?search`) | atendido | `patients.controller.ts:38`, `patients.service.ts:39,45-47`, `patients.controller.spec.ts:408-426`, `patients.service.spec.ts:202-215` |
| CA6 — pacientes inativados não aparecem | atendido | `patients.service.ts:44`, `patients.controller.spec.ts:356-358,402-405,418-425`, `patients.service.spec.ts:188-190,207-214` |
| CA6 — CPF não é exibido na listagem | atendido | `dto/patient-list-item.dto.ts:1-41`, `patients.controller.spec.ts:345,388-389`, `patients.service.spec.ts:193` |
| CA15/escopo — filtro por `userId` aplicado na camada de serviço | atendido | `patients.service.ts:43` |
| Escopo — sem endpoints fora da tarefa | atendido | `patients.controller.ts:31-41` (apenas `GET /patients`) |

## Apontamentos

1. **[Bloqueante] Teste não prova isolamento entre dois fisioterapeutas na listagem** — `apps/api/src/modules/patients/patients.controller.spec.ts:392-406`
   Critério violado: CA6 — "o sistema exibe apenas os pacientes que pertencem a mim" (`spec.md:25`); despacho também exige "testes provam dois fisioterapeutas...".
   Evidência: o teste `GET /patients does not return patients from another physiotherapist (CA6/CA15)` autentica apenas como `user-1`, mocka `findMany` retornando paciente de `user-1` e apenas afirma que o filtro `where` contém `userId: 'user-1', isActive: true`. Com Prisma mockado, esse teste não exercita o cenário de dois fisioterapeutas nem verifica que dados de outro dono não vazam na resposta; ele valida forma da query, não isolamento real entre contas. Comparar com o padrão já usado na Tarefa 5 (`POST /patients allows same CPF for another physiotherapist`, `patients.controller.spec.ts:233-266`), que faz duas requisições autenticadas como usuários distintos e verifica as chamadas por usuário.

## Observações (não bloqueantes)

1. **Cobertura "inativos não aparecem" é por filtro, não por cenário de dado inativo na resposta** — `patients.controller.spec.ts:345-390`, `patients.service.spec.ts:168-200`. Os testes afirmam `isActive: true` no `where`, o que é consistente com o estilo mockado do módulo; não há caso que inclua paciente inativo no mock e confirme exclusão por comportamento observável. Não reprova isoladamente porque o filtro está explícito e verificado, mas um caso com dado inativo tornaria a evidência mais direta.
2. **DTO de listagem expõe `userId`** — `dto/patient-list-item.dto.ts:3,16,29`. CA6 só proíbe CPF na listagem; `userId` não é dado clínico sensível no mesmo sentido e é consistente com `PatientResponseDto`. Registrar apenas para consciência de superfície de payload.

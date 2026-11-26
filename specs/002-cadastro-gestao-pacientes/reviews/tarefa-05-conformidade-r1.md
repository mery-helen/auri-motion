# Parecer de Conformidade — Tarefa 5

**Veredito:** APONTAMENTOS

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1 — cadastro válido cria paciente vinculado exclusivamente ao `userId` do token (RN01) | atendido | `apps/api/src/modules/patients/patients.controller.ts:22-24`, `apps/api/src/modules/patients/patients.service.ts:10-23`, `apps/api/src/modules/patients/patients.controller.spec.ts:106-139` |
| CA2 — CPF com dígitos verificadores/formato inválido rejeita com erro específico de CPF; nada salvo | atendido com ressalva (ver Apontamento 1) | `apps/api/src/modules/patients/cpf.ts:6-30`, `apps/api/src/modules/patients/dto/create-patient.dto.ts:16,18-35,72-76`, `apps/api/src/modules/patients/patients.controller.spec.ts:141-165`, `apps/api/src/modules/patients/patients.service.spec.ts:166-190` |
| CA3 — CPF duplicado na mesma carteira = 409; mesmo CPF em carteira de outro fisioterapeuta = 201 | atendido | `apps/api/src/modules/patients/patients.service.ts:24-33`, `apps/api/src/modules/patients/patients.controller.spec.ts:185-237`, `apps/api/src/modules/patients/patients.service.spec.ts:85-130` |
| CA4 — campos obrigatórios em branco rejeitados, campos faltantes apontados; nada salvo | atendido com ressalva (ver Apontamento 1) | `apps/api/src/modules/patients/dto/create-patient.dto.ts:67-86`, `apps/api/src/modules/patients/patients.controller.spec.ts:167-183`, `apps/api/src/modules/patients/patients.service.spec.ts:152-164` |
| CA15 (escopo Tarefa 5: regra de dono no Service) — operações de paciente filtram por `userId` do token na camada de serviço | atendido no escopo do diff | `apps/api/src/modules/patients/patients.service.ts:10-22,35-39`, `apps/api/src/modules/patients/patients.service.spec.ts:132-140` |

## Evidência de execução

- Diff revisado: `git diff a97d432909dd00dd3a2b75bbf068ec94081525cb` (9 arquivos; módulo `patients` novo, wiring em `app.module.ts`).
- Testes executados: `cd apps/api; npx vitest run src/modules/patients/patients.service.spec.ts src/modules/patients/patients.controller.spec.ts` → **2 arquivos, 16 testes, 16 passaram**.

## Verificações de escopo/segurança da tarefa

- `userId` vem do token, não do body: `PatientsController.create` recebe `@CurrentUser() user` e chama `patientsService.create(user.userId, dto)` (`patients.controller.ts:22-24`). `CreatePatientDto` não declara `userId` (`create-patient.dto.ts:66-101`).
- Sem endpoints fora do escopo: `PatientsController` expõe apenas `@Post()` (`patients.controller.ts:15-24`); não há GET/PUT/PATCH/DELETE/listagem.
- CPF módulo 11: `isValidCpf` rejeita não-dígitos, tamanho != 11, repetidos, e valida dois dígitos verificadores com pesos 10..2 e 11..2 (`cpf.ts:6-28`).
- Duplicidade mesma carteira: captura `Prisma.PrismaClientKnownRequestError` `P2002` e lança `ConflictException('CPF ... em uso.')` (`patients.service.ts:24-33`).

## Apontamentos

1. **[Bloqueante] Mensagens de validação/erro com encoding corrompido (mojibake), comprometendo a clareza exigida pelos CAs.** — `apps/api/src/modules/patients/cpf.ts:30`, `apps/api/src/modules/patients/dto/create-patient.dto.ts:59,67-68,72-73,75,78-79,80,83-86,93,99`, `apps/api/src/modules/patients/patients.service.ts:29`, `apps/api/src/modules/patients/patients.controller.ts:19,21`
   Critério violado: CA2 — “rejeita com erro específico do campo CPF...” (`spec.md:21`); CA4 — “aponta os campos faltantes...” (`spec.md:23`); CA3 — “retorna erro informando que o CPF já está em uso...” (`spec.md:22`).
   Evidência: no conteúdo lido, as strings aparecem corrompidas, por exemplo `CPF invǭlido.` (`cpf.ts:30`), `Nome Ǹ obrigat��rio.` / `CPF Ǹ obrigat��rio.` / `Data de nascimento Ǹ obrigat��ria.` / `Data de nascimento invǭlida.` / `nǜo pode ser futura` (`create-patient.dto.ts:59,67,72,78,83-85`), `CPF jǭ estǭ em uso.` (`patients.service.ts:29`, `patients.controller.ts:21`). Os testes passam porque verificam substrings ASCII resilientes (`expect.stringContaining('CPF')`, `'Nome'`, `'Telefone'`, `'nascimento'`, `'futura'`), mas a mensagem efetivamente retornada ao cliente fica ilegível.

## Observações (não bloqueantes)

1. **CA15 parcialmente coberto pelo diff, conforme escopo declarado da tarefa.** — `apps/api/src/modules/patients/patients.service.ts:35-39`
   A tarefa declara “CA15 (regra de dono no Service)”. O service aplica filtro por `userId` em `create` (dado pelo chamador autenticado) e `findOwnedById` (`where: { id, userId }`). A parte de CA15 “schema Prisma é migrado ... relação 1:N `User → Patient` com `userId` obrigatório” (`spec.md:34`) não aparece neste diff; não consegui confirmar migração/schema por este diff isolado.

2. **Artefatos antecipados fora do comportamento mínimo do POST.** — `apps/api/src/modules/patients/dto/update-patient.dto.ts:1-4`, `apps/api/src/modules/patients/patients.service.ts:35-39`, `apps/api/src/modules/patients/cpf.ts:3-5`
   `UpdatePatientDto`, `findOwnedById` e `normalizeCpf`/`CPF_LENGTH` não são usados pelo endpoint POST desta tarefa. Não expõem endpoint fora do escopo e não contradizem a spec, mas são superfície adicional não exigida pelo CA1-CA4/CA15 parcial da tarefa; vale manter só se já previstos para tarefas seguintes.

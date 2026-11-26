# Parecer de Código — Tarefa 9

**Veredito:** APONTAMENTOS

## Escopo revisado

- Diff base: `a59e66614d6b042d695ef8469d7a22807f0d316c`
- Arquivos da tarefa 9 no diff: `apps/web/proxy.conf.json`, `apps/web/src/app/app.routes.ts`, `apps/web/src/app/features/patients/patient-form/*`, `apps/web/src/app/features/patients/patient-profile/*`, `apps/web/src/app/features/patients/patients-list/*`, `apps/web/src/app/features/patients/patients.service.ts`, `apps/web/src/app/features/patients/patients.service.spec.ts`, remoção de `patients-stub/patients-stub.component.ts`.
- Validação executada (somente leitura): `cd apps/web; npm test -- --no-watch --include="src/app/features/patients/**/*.spec.ts"` → **4 arquivos, 19 testes, todos passando**.
- Não executei a suíte web completa; a validação acima foi a alvo da tarefa.

## Apontamentos (bloqueiam)

1. **Texto de UI corrompido (mojibake) em mensagens e labels exibidas ao usuário** — `apps/web/src/app/features/patients/patient-form/patient-form.component.html:51,52,57,58`, `apps/web/src/app/features/patients/patient-form/patient-form.component.ts:76,85,86,94,95,98,106,107,115,118,163,171,175,180`, `apps/web/src/app/features/patients/patient-profile/patient-profile.component.html:6,41,45,49`, `apps/web/src/app/features/patients/patients-list/patients-list.component.html:43`, `apps/web/src/app/features/patients/patient-profile/patient-profile.component.ts:60`.
   **Regra violada:** Qualidade sustentável/manutenibilidade; o revisor deve reprovar código que entrega comportamento quebrado ao usuário. Também afeta a legibilidade exigida pelo padrão do projeto.
   **Prejuízo concreto:** O usuário verá caracteres inválidos como `Hist�rico cl�nico`, `N�o foi poss�vel...`, `CPF j� est� em uso`, `come�ar` nas telas de cadastro/edição, perfil e lista. Isso degrada a UX clínica e pode tornar mensagens de erro/confirmação ambíguas. Os testes passam porque assertam as mesmas strings corrompidas, mascarando o defeito.

2. **Falhas não relacionadas à conectividade são engolidas silenciosamente no perfil e na inativação da lista** — `apps/web/src/app/features/patients/patient-profile/patient-profile.component.ts:29-40,45-63`, `apps/web/src/app/features/patients/patients-list/patients-list.component.ts:28-41`.
   **Regra violada:** `.agents/agents/revisor-codigo.md`, item “O que reprova”: “tratamento de erro que engole a falha silenciosamente”.
   **Prejuízo concreto:** No perfil, erros de carregamento/inativar/reativar com status diferente de `0` (ex.: 404, 409, 500, validação) apenas desligam loading ou não fazem nada visível; o usuário fica sem feedback. Na lista, falha ao inativar que não seja conectividade não mostra mensagem nem restaura contexto; o paciente parece não ter sido inativado sem explicação. O 401 já é coberto pelo `jwtInterceptor` (`apps/web/src/app/core/interceptors/jwt.interceptor.ts:29-37`), mas os demais erros não devem ser silenciosos.

## Sugestões (não bloqueiam)

- **Cobertura de testes da tarefa 9 ainda é estreita para os CAs declarados.** `apps/web/src/app/features/patients/patient-form/patient-form.component.spec.ts` cobre CA1-CA4/CA11 no fluxo de criação, mas não cobre edição (`getById` + `update`), preservação de campos em erro 400/erro genérico, nem exibição de `chiefComplaint/clinicalHistory/comorbidities` no submit. `patient-profile.component.spec.ts` não cobre reativação, erro de carregamento, nem erro de conectividade em ação. `patients-list.component.spec.ts` não cobre erro de conectividade ao inativar. Sugestão: adicionar casos focados nesses fluxos para reduzir regressão.
- **Consistência de tratamento de erro da API.** `PatientFormComponent.readApiMessage` aceita `erro` e `message` (`apps/web/src/app/features/patients/patient-form/patient-form.component.ts:185-199`), o que é defensivo. Como o padrão vigente citado no plano é `{statusCode, erro}`, vale alinhar o contrato consumido/documentado e manter fallback só se houver compatibilidade comprovada.
- **Acessibilidade básica pode melhorar.** Os erros têm `role="alert"`/`data-testid`, o que é bom; faltam associações `aria-describedby`/`aria-invalid` nos campos inválidos (`patient-form.component.html:22-43`) para leitores de tela. O estado de carregamento/lista vazia poderia usar `aria-live` onde apropriado.

## Observações fora do escopo deste diff

- `docs/architecture.md` ainda descreve `modules/patients/` e `features/patients` como não implementados/stub em seções gerais (§4, §5, histórico), enquanto a tarefa 9 já remove o stub e adiciona a feature web. Não é problema do diff da tarefa 9 por si, mas indica dívida documental a atualizar no fechamento da US02.
- O interceptor global de 401 existe no frontend (`jwtInterceptor`), atendendo CA19 no escopo web; não há tratamento ad-hoc de 401 nas telas de pacientes revisadas. Isso está conforme.

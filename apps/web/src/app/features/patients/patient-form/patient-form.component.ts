import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientsService, PatientPayload } from '../patients.service';

const CPF_FORMAT = /^\d{11}$/;

function isValidCpf(value: string): boolean {
  if (!CPF_FORMAT.test(value)) return false;
  if (/^(\d)\1{10}$/.test(value)) return false;
  const digits = value.split('').map((d) => Number(d));
  const calc = (len: number) => {
    const sum = digits.slice(0, len).reduce((acc, digit, idx) => acc + digit * (len + 1 - idx), 0);
    const rem = (sum * 10) % 11;
    return rem === 10 ? 0 : rem;
  };
  return calc(9) === digits[9] && calc(10) === digits[10];
}

function isNotFutureDate(value: string): boolean {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const today = new Date();
  const todayDateOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const valueDateOnly = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  return valueDateOnly <= todayDateOnly;
}

@Component({
  selector: 'app-patient-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patient-form.component.html',
})
export class PatientFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly patientsService = inject(PatientsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly isSubmitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly connectivityError = signal<string | null>(null);
  readonly isEditMode = signal(false);
  readonly patientId = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    cpf: ['', [Validators.required, Validators.pattern(CPF_FORMAT)]],
    phone: ['', [Validators.required, Validators.maxLength(20)]],
    birthDate: ['', [Validators.required]],
    chiefComplaint: [''],
    clinicalHistory: [''],
    comorbidities: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode.set(true);
      this.patientId.set(id);
      this.patientsService.getById(id).subscribe({
        next: (patient) => {
          this.form.patchValue({
            name: patient.name,
            cpf: patient.cpf,
            phone: patient.phone,
            birthDate: patient.birthDate.slice(0, 10),
            chiefComplaint: patient.chiefComplaint ?? '',
            clinicalHistory: patient.clinicalHistory ?? '',
            comorbidities: (patient.comorbidities ?? []).join(', '),
          });
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 0) {
            this.connectivityError.set(
              'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
            );
            return;
          }
          if (err instanceof HttpErrorResponse && err.status === 404) {
            this.formError.set('Paciente não encontrado.');
            return;
          }
          this.formError.set('Não foi possível carregar o paciente.');
        },
      });
    }
  }

  get nameError(): string | null {
    const c = this.form.controls.name;
    if (c.invalid && (c.dirty || c.touched)) {
      if (c.hasError('required')) return 'Nome é obrigatório.';
      if (c.hasError('maxlength')) return 'Nome deve ter no máximo 120 caracteres.';
    }
    return null;
  }

  get cpfError(): string | null {
    const c = this.form.controls.cpf;
    if (c.invalid && (c.dirty || c.touched)) {
      if (c.hasError('required')) return 'CPF é obrigatório.';
      if (c.hasError('pattern')) return 'CPF inválido. Informe 11 dígitos.';
    }
    if ((c.dirty || c.touched) && c.value && !isValidCpf(c.value)) {
      return 'CPF inválido.';
    }
    return null;
  }

  get phoneError(): string | null {
    const c = this.form.controls.phone;
    if (c.invalid && (c.dirty || c.touched)) {
      if (c.hasError('required')) return 'Telefone é obrigatório.';
      if (c.hasError('maxlength')) return 'Telefone deve ter no máximo 20 caracteres.';
    }
    return null;
  }

  get birthDateError(): string | null {
    const c = this.form.controls.birthDate;
    if (c.invalid && (c.dirty || c.touched)) {
      if (c.hasError('required')) return 'Data de nascimento é obrigatória.';
    }
    if ((c.dirty || c.touched) && c.value && !isNotFutureDate(c.value)) {
      return 'Data de nascimento não pode ser futura.';
    }
    return null;
  }

  onSubmit(): void {
    this.formError.set(null);
    this.connectivityError.set(null);

    const raw = this.form.getRawValue();
    const cpfInvalid = !!raw.cpf && !isValidCpf(raw.cpf);
    const birthDateInvalid = !!raw.birthDate && !isNotFutureDate(raw.birthDate);

    if (this.form.invalid || cpfInvalid || birthDateInvalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: PatientPayload = {
      name: raw.name.trim(),
      cpf: raw.cpf.trim(),
      phone: raw.phone.trim(),
      birthDate: raw.birthDate,
      chiefComplaint: raw.chiefComplaint.trim() || undefined,
      clinicalHistory: raw.clinicalHistory.trim() || undefined,
      comorbidities: raw.comorbidities
        .split(',')
        .map((v) => v.trim())
        .filter((v) => v.length > 0),
    };

    this.isSubmitting.set(true);
    const request$ = this.isEditMode() && this.patientId()
      ? this.patientsService.update(this.patientId()!, payload)
      : this.patientsService.create(payload);

    request$.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.router.navigate(['/patients']);
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        if (err instanceof HttpErrorResponse && err.status === 0) {
          this.connectivityError.set(
            'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
          );
          return;
        }

        if (err instanceof HttpErrorResponse) {
          const message = this.readApiMessage(err.error);
          if (err.status === 409) {
            this.formError.set(message ?? 'CPF já está em uso.');
            return;
          }
          if (err.status === 400) {
            this.formError.set(message ?? 'Dados inválidos. Verifique os campos.');
            return;
          }
        }

        this.formError.set('Ocorreu um erro ao salvar o paciente. Tente novamente.');
      },
    });
  }

  private readApiMessage(errorBody: unknown): string | null {
    if (typeof errorBody === 'object' && errorBody !== null) {
      const body = errorBody as { message?: unknown; erro?: unknown };
      if (typeof body.message === 'string') return body.message;
      if (typeof body.erro === 'string') return body.erro;
      if (Array.isArray(body.erro)) {
        const first = body.erro.find((v) => typeof v === 'string');
        return typeof first === 'string' ? first : null;
      }
      if (Array.isArray(body.message)) {
        const first = body.message.find((v) => typeof v === 'string');
        return typeof first === 'string' ? first : null;
      }
    }
    return null;
  }
}

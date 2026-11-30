import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientsService, Patient } from '../patients.service';

@Component({
  selector: 'app-patient-profile',
  imports: [RouterLink],
  templateUrl: './patient-profile.component.html',
})
export class PatientProfileComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly patientsService = inject(PatientsService);

  readonly patient = signal<Patient | null>(null);
  readonly connectivityError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly isLoading = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.loadPatient(id);
  }

  onInactivate(): void {
    const current = this.patient();
    if (!current) return;
    this.connectivityError.set(null);
    this.actionError.set(null);
    this.patientsService.inactivate(current.id).subscribe({
      next: (updated) => this.patient.set(updated),
      error: (err) => this.handleError(err, 'inativar'),
    });
  }

  onReactivate(): void {
    const current = this.patient();
    if (!current) return;
    this.connectivityError.set(null);
    this.actionError.set(null);
    this.patientsService.reactivate(current.id).subscribe({
      next: (updated) => this.patient.set(updated),
      error: (err) => this.handleError(err, 'reativar'),
    });
  }

  private loadPatient(id: string): void {
    this.isLoading.set(true);
    this.connectivityError.set(null);
    this.actionError.set(null);
    this.patientsService.getById(id).subscribe({
      next: (patient) => {
        this.patient.set(patient);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.handleError(err, 'carregar');
      },
    });
  }

  private handleError(err: unknown, action: string): void {
    if (err instanceof HttpErrorResponse && err.status === 0) {
      this.connectivityError.set(
        'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      );
      return;
    }
    if (err instanceof HttpErrorResponse && err.status === 404) {
      this.actionError.set('Paciente não encontrado.');
      return;
    }
    this.actionError.set(`Não foi possível ${action} o paciente. Tente novamente.`);
  }
}

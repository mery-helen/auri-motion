import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientsService, PatientListItem } from '../patients.service';

@Component({
  selector: 'app-patients-list',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patients-list.component.html',
})
export class PatientsListComponent implements OnInit {
  private readonly patientsService = inject(PatientsService);

  readonly patients = signal<PatientListItem[]>([]);
  readonly isLoading = signal(false);
  readonly connectivityError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly showInactive = signal(false);
  readonly searchControl = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    this.loadPatients();
  }

  onSearch(): void {
    this.loadPatients(this.searchControl.value);
  }

  onToggleInactive(): void {
    this.showInactive.set(!this.showInactive());
    this.loadPatients(this.searchControl.value);
  }

  onInactivate(patient: PatientListItem): void {
    this.connectivityError.set(null);
    this.actionError.set(null);
    this.patientsService.inactivate(patient.id).subscribe({
      next: () => {
        this.patients.set(this.patients().filter((p) => p.id !== patient.id));
      },
      error: (err: unknown) => this.handleActionError(err, 'inativar'),
    });
  }

  onReactivate(patient: PatientListItem): void {
    this.connectivityError.set(null);
    this.actionError.set(null);
    this.patientsService.reactivate(patient.id).subscribe({
      next: () => {
        this.patients.set(this.patients().filter((p) => p.id !== patient.id));
      },
      error: (err: unknown) => this.handleActionError(err, 'reativar'),
    });
  }

  private loadPatients(search?: string): void {
    this.isLoading.set(true);
    this.connectivityError.set(null);
    this.actionError.set(null);
    const status = this.showInactive() ? 'inactive' : 'active';
    this.patientsService.list(search, status).subscribe({
      next: (patients) => {
        this.patients.set(patients);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.handleActionError(err, 'carregar a lista');
      },
    });
  }

  private handleActionError(err: unknown, action: string): void {
    if (this.isConnectivityError(err)) {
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

  private isConnectivityError(err: unknown): boolean {
    return err instanceof HttpErrorResponse && err.status === 0;
  }
}

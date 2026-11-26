import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

interface ApiEnvelope<T> {
  data: T;
}

export interface PatientListItem {
  id: string;
  name: string;
  phone: string;
  birthDate: string;
  chiefComplaint: string | null;
  clinicalHistory: string | null;
  comorbidities: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  userId: string;
  name: string;
  cpf: string;
  phone: string;
  birthDate: string;
  chiefComplaint: string | null;
  clinicalHistory: string | null;
  comorbidities: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PatientPayload {
  name: string;
  cpf: string;
  phone: string;
  birthDate: string;
  chiefComplaint?: string;
  clinicalHistory?: string;
  comorbidities?: string[];
}

@Injectable({
  providedIn: 'root',
})
export class PatientsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/patients';

  list(search?: string, status: 'active' | 'inactive' = 'active'): Observable<PatientListItem[]> {
    let params = new HttpParams();
    const normalizedSearch = search?.trim();
    if (normalizedSearch) {
      params = params.set('search', normalizedSearch);
    }
    if (status === 'inactive') {
      params = params.set('status', 'inactive');
    }

    return this.http
      .get<ApiEnvelope<PatientListItem[]>>(this.baseUrl, { params })
      .pipe(map((response) => response.data));
  }

  getById(id: string): Observable<Patient> {
    return this.http
      .get<ApiEnvelope<Patient>>(`${this.baseUrl}/${id}`)
      .pipe(map((response) => response.data));
  }

  create(payload: PatientPayload): Observable<Patient> {
    return this.http
      .post<ApiEnvelope<Patient>>(this.baseUrl, payload)
      .pipe(map((response) => response.data));
  }

  update(id: string, payload: Partial<PatientPayload>): Observable<Patient> {
    return this.http
      .put<ApiEnvelope<Patient>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map((response) => response.data));
  }

  inactivate(id: string): Observable<Patient> {
    return this.http
      .patch<ApiEnvelope<Patient>>(`${this.baseUrl}/${id}/inactivate`, {})
      .pipe(map((response) => response.data));
  }

  reactivate(id: string): Observable<Patient> {
    return this.http
      .patch<ApiEnvelope<Patient>>(`${this.baseUrl}/${id}/reactivate`, {})
      .pipe(map((response) => response.data));
  }
}

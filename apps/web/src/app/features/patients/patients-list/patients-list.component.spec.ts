import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientsListComponent } from './patients-list.component';
import { PatientsService, PatientListItem } from '../patients.service';

describe('PatientsListComponent', () => {
  let fixture: ComponentFixture<PatientsListComponent>;
  let component: PatientsListComponent;
  let router: Router;
  let patientsServiceMock: {
    list: ReturnType<typeof vi.fn>;
    inactivate: ReturnType<typeof vi.fn>;
    reactivate: ReturnType<typeof vi.fn>;
  };

  const patients: PatientListItem[] = [
    {
      id: 'p1',
      name: 'Ana Silva',
      phone: '11999999999',
      birthDate: '1990-05-10T00:00:00.000Z',
      chiefComplaint: 'Dor lombar',
      clinicalHistory: null,
      comorbidities: ['Asma'],
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  beforeEach(async () => {
    patientsServiceMock = {
      list: vi.fn().mockReturnValue(of(patients)),
      inactivate: vi.fn(),
      reactivate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PatientsListComponent],
      providers: [
        provideRouter([]),
        { provide: PatientsService, useValue: patientsServiceMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockImplementation(() => Promise.resolve(true));

    fixture = TestBed.createComponent(PatientsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renderiza os itens retornados pelo serviço e não exibe CPF na listagem', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Ana Silva');
    expect(compiled.textContent).not.toContain('52998224725');
    expect(compiled.textContent).not.toContain('cpf');
  });

  it('deve buscar por nome ao submeter busca (CA6)', () => {
    patientsServiceMock.list.mockClear();
    patientsServiceMock.list.mockReturnValue(of([]));

    component.searchControl.setValue('ana');
    component.onSearch();
    fixture.detectChanges();

    expect(patientsServiceMock.list).toHaveBeenCalledWith('ana', 'active');
  });

  it('deve exibir empty state quando não há pacientes (CA7)', () => {
    patientsServiceMock.list.mockReturnValue(of([]));
    fixture = TestBed.createComponent(PatientsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const empty = compiled.querySelector('[data-testid="empty-state"]');
    expect(empty).toBeTruthy();
    expect(empty?.textContent).toContain('Nenhum paciente encontrado');
    expect(compiled.querySelector('[data-testid="empty-register-link"]')).toBeTruthy();
  });

  it('ao inativar, remove paciente da lista (CA9)', () => {
    patientsServiceMock.inactivate.mockReturnValue(of({ ...patients[0], isActive: false }));

    component.onInactivate(patients[0]);
    fixture.detectChanges();

    expect(patientsServiceMock.inactivate).toHaveBeenCalledWith('p1');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Ana Silva');
  });

  it('ao falhar carregamento por rede, exibe erro de conectividade (CA11)', () => {
    patientsServiceMock.list.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
    );
    fixture = TestBed.createComponent(PatientsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor',
    );
  });

  it('ao falhar inativação por rede, exibe erro de conectividade (CA11)', () => {
    patientsServiceMock.inactivate.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
    );

    component.onInactivate(patients[0]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor',
    );
  });

  it('ao falhar inativação por erro não-conectividade, exibe mensagem visível', () => {
    patientsServiceMock.inactivate.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'erro' } })),
    );

    component.onInactivate(patients[0]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="action-error"]')?.textContent).toContain(
      'Não foi possível inativar o paciente',
    );
  });

  it('ao alternar para inativos, lista inativos e reativar devolve à listagem ativa (CA9)', () => {
    const inactive = [{ ...patients[0], isActive: false }];
    patientsServiceMock.list.mockImplementation((_search?: string, status?: string) =>
      of(status === 'inactive' ? inactive : []),
    );
    patientsServiceMock.reactivate.mockReturnValue(of({ ...patients[0], isActive: true }));

    component.onToggleInactive();
    fixture.detectChanges();

    expect(patientsServiceMock.list).toHaveBeenCalledWith('', 'inactive');
    let compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Ana Silva');
    expect(compiled.querySelector('[data-testid="reactivate-button"]')).toBeTruthy();

    component.onReactivate(inactive[0]);
    fixture.detectChanges();

    expect(patientsServiceMock.reactivate).toHaveBeenCalledWith('p1');
    compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Ana Silva');
  });

  it('ao falhar reativação por rede, exibe erro de conectividade (CA11)', () => {
    const inactive = [{ ...patients[0], isActive: false }];
    patientsServiceMock.list.mockReturnValue(of(inactive));
    component.onToggleInactive();
    fixture.detectChanges();

    patientsServiceMock.reactivate.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
    );

    component.onReactivate(inactive[0]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor',
    );
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientProfileComponent } from './patient-profile.component';
import { PatientsService } from '../patients.service';

describe('PatientProfileComponent', () => {
  let fixture: ComponentFixture<PatientProfileComponent>;
  let patientsServiceMock: {
    getById: ReturnType<typeof vi.fn>;
    inactivate: ReturnType<typeof vi.fn>;
    reactivate: ReturnType<typeof vi.fn>;
  };

  const activePatient = {
    id: 'p1',
    userId: 'u1',
    name: 'Ana Silva',
    cpf: '52998224725',
    phone: '11999999999',
    birthDate: '1990-05-10T00:00:00.000Z',
    chiefComplaint: 'Dor lombar',
    clinicalHistory: 'Histórico',
    comorbidities: ['Asma'],
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  async function setup() {
    TestBed.resetTestingModule();
    patientsServiceMock = {
      getById: vi.fn().mockReturnValue(of(activePatient)),
      inactivate: vi.fn().mockReturnValue(of({ ...activePatient, isActive: false })),
      reactivate: vi.fn().mockReturnValue(of({ ...activePatient, isActive: true })),
    };

    await TestBed.configureTestingModule({
      imports: [PatientProfileComponent],
      providers: [
        provideRouter([]),
        { provide: PatientsService, useValue: patientsServiceMock },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: (key: string) => key === 'id' ? 'p1' : null } } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientProfileComponent);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await setup();
  });

  it('exibe queixa, histórico e comorbidades no perfil (CA5)', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Dor lombar');
    expect(compiled.textContent).toContain('Histórico');
    expect(compiled.textContent).toContain('Asma');
  });

  it('inativar chama serviço e atualiza estado (CA9)', () => {
    const component = fixture.componentInstance;
    component.onInactivate();
    fixture.detectChanges();
    expect(patientsServiceMock.inactivate).toHaveBeenCalledWith('p1');
  });

  it('exibe erro de conectividade quando falha ao carregar perfil (CA11)', async () => {
    TestBed.resetTestingModule();
    patientsServiceMock = {
      getById: vi.fn().mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
      ),
      inactivate: vi.fn(),
      reactivate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PatientProfileComponent],
      providers: [
        provideRouter([]),
        { provide: PatientsService, useValue: patientsServiceMock },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: (key: string) => key === 'id' ? 'p1' : null } } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientProfileComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    );
  });

  it('exibe erro de conectividade quando falha ao inativar (CA11)', () => {
    patientsServiceMock.inactivate.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
    );

    fixture.componentInstance.onInactivate();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    );
  });

  it('exibe erro de conectividade quando falha ao reativar (CA11)', async () => {
    TestBed.resetTestingModule();
    patientsServiceMock = {
      getById: vi.fn().mockReturnValue(of({ ...activePatient, isActive: false })),
      inactivate: vi.fn(),
      reactivate: vi.fn().mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [PatientProfileComponent],
      providers: [
        provideRouter([]),
        { provide: PatientsService, useValue: patientsServiceMock },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: (key: string) => key === 'id' ? 'p1' : null } } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientProfileComponent);
    fixture.detectChanges();

    fixture.componentInstance.onReactivate();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    );
  });
});

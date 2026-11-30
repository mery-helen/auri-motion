import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientFormComponent } from './patient-form.component';
import { PatientsService } from '../patients.service';

describe('PatientFormComponent', () => {
  let fixture: ComponentFixture<PatientFormComponent>;
  let component: PatientFormComponent;
  let router: Router;
  let patientsServiceMock: {
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
  };
  let routeParamId: string | null;

  const existingPatient = {
    id: 'p1',
    userId: 'u1',
    name: 'Ana Silva',
    cpf: '52998224725',
    phone: '11999999999',
    birthDate: '1990-05-10T00:00:00.000Z',
    chiefComplaint: 'Dor lombar',
    clinicalHistory: 'Sem cirurgias',
    comorbidities: ['Asma', 'Diabetes'],
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  async function setup(id: string | null = null) {
    routeParamId = id;
    TestBed.resetTestingModule();
    patientsServiceMock = {
      create: vi.fn(),
      update: vi.fn(),
      getById: vi.fn().mockReturnValue(of(existingPatient)),
    };

    await TestBed.configureTestingModule({
      imports: [PatientFormComponent],
      providers: [
        provideRouter([]),
        { provide: PatientsService, useValue: patientsServiceMock },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockImplementation(() => Promise.resolve(true));

    fixture = TestBed.createComponent(PatientFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await setup();
  });

  function fillValidForm() {
    component.form.setValue({
      name: 'Ana Silva',
      cpf: '52998224725',
      phone: '11999999999',
      birthDate: '1990-05-10',
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: 'Asma, Diabetes',
    });
  }

  it('campos obrigatórios em branco exibem erros e não submetem (CA4)', () => {
    component.form.setValue({
      name: '',
      cpf: '',
      phone: '',
      birthDate: '',
      chiefComplaint: '',
      clinicalHistory: '',
      comorbidities: '',
    });

    component.onSubmit();
    fixture.detectChanges();

    expect(patientsServiceMock.create).not.toHaveBeenCalled();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="name-error"]')?.textContent).toContain('Nome é obrigatório.');
    expect(compiled.querySelector('[data-testid="cpf-error"]')?.textContent).toContain('CPF é obrigatório.');
    expect(compiled.querySelector('[data-testid="phone-error"]')?.textContent).toContain('Telefone é obrigatório.');
    expect(compiled.querySelector('[data-testid="birthDate-error"]')?.textContent).toContain(
      'Data de nascimento é obrigatória.',
    );
  });

  it('CPF inválido exibe erro específico e não submete (CA2)', () => {
    fillValidForm();
    component.form.controls.cpf.setValue('12345678900');

    component.onSubmit();
    fixture.detectChanges();

    expect(patientsServiceMock.create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="cpf-error"]')?.textContent).toContain('CPF inválido.');
  });

  it('cadastro válido chama create e navega para /patients (CA1, CA5)', () => {
    patientsServiceMock.create.mockReturnValue(of({ id: 'p1' }));
    fillValidForm();

    component.onSubmit();
    fixture.detectChanges();

    expect(patientsServiceMock.create).toHaveBeenCalledWith({
      name: 'Ana Silva',
      cpf: '52998224725',
      phone: '11999999999',
      birthDate: '1990-05-10',
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Asma', 'Diabetes'],
    });
    expect(router.navigate).toHaveBeenCalledWith(['/patients']);
  });

  it('erro 409 exibe mensagem de CPF em uso e mantém campos (CA3)', () => {
    patientsServiceMock.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { statusCode: 409, erro: 'CPF já está em uso.' } })),
    );
    fillValidForm();

    component.onSubmit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="form-error"]')?.textContent).toContain('CPF já está em uso');
    expect(component.form.controls.name.value).toBe('Ana Silva');
  });

  it('erro de rede exibe conectividade e mantém campos preenchidos (CA11)', () => {
    patientsServiceMock.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
    );
    fillValidForm();

    component.onSubmit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor',
    );
    expect(component.form.controls.name.value).toBe('Ana Silva');
    expect(component.form.controls.cpf.value).toBe('52998224725');
  });

  it('em modo edição, carrega paciente por id e preenche o formulário', async () => {
    await setup('p1');

    expect(patientsServiceMock.getById).toHaveBeenCalledWith('p1');
    expect(component.isEditMode()).toBe(true);
    expect(component.form.controls.name.value).toBe('Ana Silva');
    expect(component.form.controls.cpf.value).toBe('52998224725');
    expect(component.form.controls.phone.value).toBe('11999999999');
    expect(component.form.controls.birthDate.value).toBe('1990-05-10');
    expect(component.form.controls.chiefComplaint.value).toBe('Dor lombar');
    expect(component.form.controls.clinicalHistory.value).toBe('Sem cirurgias');
    expect(component.form.controls.comorbidities.value).toBe('Asma, Diabetes');
  });

  it('em modo edição, submeter válido chama update e não chama create', async () => {
    await setup('p1');
    patientsServiceMock.update.mockReturnValue(of({ ...existingPatient, name: 'Ana Editada' }));

    component.form.controls.name.setValue('Ana Editada');
    component.onSubmit();
    fixture.detectChanges();

    expect(patientsServiceMock.update).toHaveBeenCalledWith('p1', {
      name: 'Ana Editada',
      cpf: '52998224725',
      phone: '11999999999',
      birthDate: '1990-05-10',
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Asma', 'Diabetes'],
    });
    expect(patientsServiceMock.create).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/patients']);
  });

  it('em modo edição, CPF inválido exibe erro específico e não submete (CA2)', async () => {
    await setup('p1');
    component.form.controls.cpf.setValue('12345678900');

    component.onSubmit();
    fixture.detectChanges();

    expect(patientsServiceMock.update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[data-testid="cpf-error"]')?.textContent).toContain('CPF inválido.');
  });

  it('em modo edição, erro 409 exibe mensagem de CPF em uso e mantém campos (CA3)', async () => {
    await setup('p1');
    patientsServiceMock.update.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { statusCode: 409, erro: 'CPF já está em uso.' } })),
    );
    component.form.controls.name.setValue('Ana Editada');

    component.onSubmit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="form-error"]')?.textContent).toContain('CPF já está em uso.');
    expect(component.form.controls.name.value).toBe('Ana Editada');
    expect(component.form.controls.cpf.value).toBe('52998224725');
  });

  it('em modo edição, erro de rede exibe conectividade e mantém campos preenchidos (CA11)', async () => {
    await setup('p1');
    patientsServiceMock.update.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', error: new ProgressEvent('error') })),
    );
    component.form.controls.name.setValue('Ana Editada');

    component.onSubmit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="connectivity-error"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    );
    expect(component.form.controls.name.value).toBe('Ana Editada');
    expect(component.form.controls.cpf.value).toBe('52998224725');
  });
});

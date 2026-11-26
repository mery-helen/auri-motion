import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PatientsService } from './patients.service';

describe('PatientsService', () => {
  let service: PatientsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(PatientsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('list() chama GET /patients e lê response.data (CA6, CA19)', () => {
    let result: unknown;
    service.list().subscribe((patients) => (result = patients));

    const req = httpMock.expectOne('/patients');
    expect(req.request.method).toBe('GET');
    req.flush({
      data: [
        {
          id: 'p1',
          name: 'Ana',
          phone: '11999999999',
          birthDate: '2000-01-01T00:00:00.000Z',
          chiefComplaint: null,
          clinicalHistory: null,
          comorbidities: [],
          isActive: true,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    expect(result).toEqual([
      expect.objectContaining({ id: 'p1', name: 'Ana' }),
    ]);
    expect((result as Array<Record<string, unknown>>)[0]['cpf']).toBeUndefined();
  });

  it('list(search) envia query string de busca (CA6)', () => {
    service.list('ana').subscribe();

    const req = httpMock.expectOne((r) => r.url === '/patients');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('ana');
    expect(req.request.params.get('status')).toBeNull();
    req.flush({ data: [] });
  });

  it('list com status inactive envia query string status=inactive (CA9)', () => {
    service.list(undefined, 'inactive').subscribe();

    const req = httpMock.expectOne((r) => r.url === '/patients');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('status')).toBe('inactive');
    req.flush({ data: [] });
  });

  it('getById() chama GET /patients/:id e lê response.data', () => {
    let result: unknown;
    service.getById('p1').subscribe((patient) => (result = patient));

    const req = httpMock.expectOne('/patients/p1');
    expect(req.request.method).toBe('GET');
    req.flush({
      data: {
        id: 'p1',
        userId: 'u1',
        name: 'Ana',
        cpf: '52998224725',
        phone: '11999999999',
        birthDate: '2000-01-01T00:00:00.000Z',
        chiefComplaint: 'Dor',
        clinicalHistory: 'Hist',
        comorbidities: ['Asma'],
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(result).toEqual(expect.objectContaining({ id: 'p1', cpf: '52998224725' }));
  });

  it('create() chama POST /patients e lê response.data (CA1)', () => {
    const payload = {
      name: 'Ana',
      cpf: '52998224725',
      phone: '11999999999',
      birthDate: '2000-01-01',
      comorbidities: [],
    };
    let result: unknown;
    service.create(payload).subscribe((patient) => (result = patient));

    const req = httpMock.expectOne('/patients');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ data: { id: 'p1', userId: 'u1', ...payload, chiefComplaint: null, clinicalHistory: null, isActive: true, createdAt: '', updatedAt: '' } });

    expect(result).toEqual(expect.objectContaining({ id: 'p1', name: 'Ana' }));
  });

  it('update() chama PUT /patients/:id e lê response.data (CA10)', () => {
    const payload = { name: 'Ana Maria' };
    service.update('p1', payload).subscribe();

    const req = httpMock.expectOne('/patients/p1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({ data: { id: 'p1', userId: 'u1', name: 'Ana Maria', cpf: '52998224725', phone: '11999999999', birthDate: '2000-01-01T00:00:00.000Z', chiefComplaint: null, clinicalHistory: null, comorbidities: [], isActive: true, createdAt: '', updatedAt: '' } });
  });

  it('inactivate() chama PATCH /patients/:id/inactivate e lê response.data (CA9)', () => {
    service.inactivate('p1').subscribe();

    const req = httpMock.expectOne('/patients/p1/inactivate');
    expect(req.request.method).toBe('PATCH');
    req.flush({ data: { id: 'p1', isActive: false } });
  });

  it('reactivate() chama PATCH /patients/:id/reactivate e lê response.data (CA9)', () => {
    service.reactivate('p1').subscribe();

    const req = httpMock.expectOne('/patients/p1/reactivate');
    expect(req.request.method).toBe('PATCH');
    req.flush({ data: { id: 'p1', isActive: true } });
  });
});

export class PatientResponseDto {
  id: string;
  userId: string;
  name: string;
  cpf: string;
  phone: string;
  birthDate: Date;
  chiefComplaint: string | null;
  clinicalHistory: string | null;
  comorbidities: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: {
    id: string;
    userId: string;
    name: string;
    cpf: string;
    phone: string;
    birthDate: Date;
    chiefComplaint: string | null;
    clinicalHistory: string | null;
    comorbidities: string[];
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): PatientResponseDto {
    const dto = new PatientResponseDto();
    dto.id = entity.id;
    dto.userId = entity.userId;
    dto.name = entity.name;
    dto.cpf = entity.cpf;
    dto.phone = entity.phone;
    dto.birthDate = entity.birthDate;
    dto.chiefComplaint = entity.chiefComplaint;
    dto.clinicalHistory = entity.clinicalHistory;
    dto.comorbidities = entity.comorbidities;
    dto.isActive = entity.isActive;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}

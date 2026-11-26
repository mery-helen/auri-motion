export class PatientListItemDto {
  id: string;
  name: string;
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
    name: string;
    phone: string;
    birthDate: Date;
    chiefComplaint: string | null;
    clinicalHistory: string | null;
    comorbidities: string[];
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): PatientListItemDto {
    const dto = new PatientListItemDto();
    dto.id = entity.id;
    dto.name = entity.name;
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

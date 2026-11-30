import { IsIn, IsOptional, IsString } from 'class-validator';

export class ListPatientsQueryDto {
  @IsOptional()
  @IsString({ message: 'Busca deve ser texto.' })
  search?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'], { message: 'Status deve ser active ou inactive.' })
  status?: 'active' | 'inactive';
}

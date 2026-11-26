import { IsOptional, IsString } from 'class-validator';

export class ListPatientsQueryDto {
  @IsOptional()
  @IsString({ message: 'Busca deve ser texto.' })
  search?: string;
}

import {
  ArrayUnique,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  registerDecorator,
  ValidationOptions,
} from 'class-validator';
import { CPF_INVALID_MESSAGE, isValidCpf } from '../cpf.js';

const CPF_FORMAT = /^\d{11}$/;

function IsCpf(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isCpf',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          return typeof value === 'string' && isValidCpf(value);
        },
        defaultMessage() {
          return CPF_INVALID_MESSAGE;
        },
      },
    });
  };
}

function IsNotFutureDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isNotFutureDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          const date = new Date(value);
          if (Number.isNaN(date.getTime())) return false;
          const today = new Date();
          const todayDateOnly = new Date(
            Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
          );
          const valueDateOnly = new Date(
            Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
          );
          return valueDateOnly <= todayDateOnly;
        },
        defaultMessage() {
          return 'Data de nascimento não pode ser futura.';
        },
      },
    });
  };
}

export class CreatePatientDto {
  @IsString({ message: 'Nome é obrigatório.' })
  @IsNotEmpty({ message: 'Nome é obrigatório.' })
  @MaxLength(120, { message: 'Nome deve ter no máximo 120 caracteres.' })
  name: string;

  @IsString({ message: 'CPF é obrigatório.' })
  @IsNotEmpty({ message: 'CPF é obrigatório.' })
  @Matches(CPF_FORMAT, { message: CPF_INVALID_MESSAGE })
  @IsCpf({ message: CPF_INVALID_MESSAGE })
  cpf: string;

  @IsString({ message: 'Telefone é obrigatório.' })
  @IsNotEmpty({ message: 'Telefone é obrigatório.' })
  @MaxLength(20, { message: 'Telefone deve ter no máximo 20 caracteres.' })
  phone: string;

  @IsDateString({}, { message: 'Data de nascimento inválida.' })
  @IsNotEmpty({ message: 'Data de nascimento é obrigatória.' })
  @IsNotFutureDate({ message: 'Data de nascimento não pode ser futura.' })
  birthDate: string;

  @IsOptional()
  @IsString({ message: 'Queixa principal deve ser texto.' })
  chiefComplaint?: string;

  @IsOptional()
  @IsString({ message: 'Histórico clínico deve ser texto.' })
  clinicalHistory?: string;

  @IsOptional()
  @IsArray({ message: 'Comorbidades devem ser uma lista.' })
  @IsString({ each: true, message: 'Cada comorbidade deve ser texto.' })
  @ArrayUnique({ message: 'Comorbidades não podem ser duplicadas.' })
  comorbidities?: string[];
}

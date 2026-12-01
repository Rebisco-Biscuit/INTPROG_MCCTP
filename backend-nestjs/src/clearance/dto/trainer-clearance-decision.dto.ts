import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  NotContains,
  Validate,
  ValidateIf,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { TRAINER_REMARKS_MAX } from '../clearance.constants';

export const TRAINER_CLEARANCE_DECISIONS = ['VALIDATE', 'REJECT'] as const;
export type TrainerClearanceDecision =
  (typeof TRAINER_CLEARANCE_DECISIONS)[number];

const isValidate = (dto: TrainerClearanceDecisionDto) =>
  dto.decision === 'VALIDATE';

/** Blank text counts as "no remarks". */
const blankToUndefined = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const CHECK_MESSAGE =
  'All four checks must be confirmed to validate: hours, assessments, portfolio and tools';

/** A check must be true to validate. On reject it may be true or false. */
@ValidatorConstraint({ name: 'confirmedToValidate' })
class ConfirmedToValidate implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    const dto = args.object as TrainerClearanceDecisionDto;
    return dto.decision !== 'VALIDATE' || value === true;
  }

  defaultMessage(): string {
    return CHECK_MESSAGE;
  }
}

/** Checked when validating (missing counts as not confirmed) or when sent. */
const checkApplies =
  (key: CheckKey) =>
  (dto: TrainerClearanceDecisionDto): boolean =>
    isValidate(dto) || dto[key] !== undefined;

type CheckKey =
  | 'hoursComplete'
  | 'assessmentsComplete'
  | 'portfolioSubmitted'
  | 'toolsReturned';

/**
 * The trainer's decision. Validate needs the four checks confirmed; reject
 * needs a reason and the checks are optional. Status, validator and the
 * Registrar and Encoder fields are never taken from the request.
 */
export class TrainerClearanceDecisionDto {
  @IsIn(TRAINER_CLEARANCE_DECISIONS)
  decision!: TrainerClearanceDecision;

  @ValidateIf(checkApplies('hoursComplete'))
  @IsBoolean({ message: CHECK_MESSAGE })
  @Validate(ConfirmedToValidate)
  hoursComplete?: boolean;

  @ValidateIf(checkApplies('assessmentsComplete'))
  @IsBoolean({ message: CHECK_MESSAGE })
  @Validate(ConfirmedToValidate)
  assessmentsComplete?: boolean;

  @ValidateIf(checkApplies('portfolioSubmitted'))
  @IsBoolean({ message: CHECK_MESSAGE })
  @Validate(ConfirmedToValidate)
  portfolioSubmitted?: boolean;

  @ValidateIf(checkApplies('toolsReturned'))
  @IsBoolean({ message: CHECK_MESSAGE })
  @Validate(ConfirmedToValidate)
  toolsReturned?: boolean;

  /** Optional on validate. Required on reject, so the trainee sees why. */
  @Transform(blankToUndefined)
  @ValidateIf(
    (dto: TrainerClearanceDecisionDto) =>
      dto.decision === 'REJECT' || dto.remarks !== undefined,
  )
  @IsString()
  @IsNotEmpty({ message: 'A reason is required to reject a request' })
  @NotContains('\u0000', { message: 'Remove the unsupported character' })
  @MaxLength(TRAINER_REMARKS_MAX)
  remarks?: string;
}

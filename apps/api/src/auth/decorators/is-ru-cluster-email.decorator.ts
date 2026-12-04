import { registerDecorator, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { isRuClusterEmail } from '@loto/shared';

@ValidatorConstraint({ name: 'isRuClusterEmail', async: false })
export class IsRuClusterEmailConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isRuClusterEmail(value);
  }

  defaultMessage(): string {
    return 'Email должен быть в зоне РФ / ru-кластера (.ru, .su, .рф)';
  }
}

export function IsRuClusterEmail(validationOptions?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName,
      constraints: [],
      validator: IsRuClusterEmailConstraint,
      ...(validationOptions !== undefined ? { options: validationOptions } : {}),
    });
  };
}

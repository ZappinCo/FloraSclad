import type {
  Coefficient,
  Color,
  Dictionaries,
  Size,
} from '@flora/shared';
import { http } from './client';

export function fetchDictionaries(): Promise<Dictionaries> {
  return http('/dictionaries');
}

export function createColor(name: string): Promise<Color> {
  return http('/dictionaries/colors', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function createSize(lengthCm: number): Promise<Size> {
  return http('/dictionaries/sizes', {
    method: 'POST',
    body: JSON.stringify({ lengthCm }),
  });
}

export function createCoefficient(value: number): Promise<Coefficient> {
  return http('/dictionaries/coefficients', {
    method: 'POST',
    body: JSON.stringify({ value }),
  });
}
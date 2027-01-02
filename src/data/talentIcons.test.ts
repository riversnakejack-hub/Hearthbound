import { expect, it } from 'vitest';
import { TALENT_PICTURES } from './talentIcons';

it('lists exactly the talent pictures that are there', () => {
  const files = Object.keys(import.meta.glob('/public/assets/icons/talents/*.svg')).map((path) => path.split('/').pop()!.replace('.svg', ''));
  expect([...TALENT_PICTURES].sort()).toEqual(files.sort());
});

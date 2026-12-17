import type { Question } from '../../types';
import { extraCh01 } from './ch01';
import { extraCh02 } from './ch02';
import { extraCh03 } from './ch03';
import { extraCh04 } from './ch04';
import { extraCh05 } from './ch05';
import { extraCh06 } from './ch06';
import { extraCh07 } from './ch07';
import { extraCh08 } from './ch08';
import { extraCh09 } from './ch09';
import { extraCh10 } from './ch10';

export const extraBySection: Record<string, Question[]> = {
  ...extraCh01,
  ...extraCh02,
  ...extraCh03,
  ...extraCh04,
  ...extraCh05,
  ...extraCh06,
  ...extraCh07,
  ...extraCh08,
  ...extraCh09,
  ...extraCh10,
};

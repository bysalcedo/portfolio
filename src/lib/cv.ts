import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { Lang } from '../i18n/ui';

export interface Cv {
  name: string;
  headline: string;
  location: string;
  // De la mas reciente a la mas antigua; sin `to`, es el puesto actual.
  jobs: { role: string; org: string; from: number; to?: number; text: string }[];
  home: string;
  // stack: el grupo sale tambien en la franja de tecnologias de la portada.
  skills: { group: string; items: string[]; stack?: boolean }[];
  education: string[];
  languages: string;
}

export function loadCv(lang: Lang): Cv {
  return parse(readFileSync(join(process.cwd(), 'src/data', `cv.${lang}.yaml`), 'utf8')) as Cv;
}

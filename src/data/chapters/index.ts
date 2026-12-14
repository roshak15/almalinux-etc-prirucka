import type { Chapter } from '../../types/content';
import { part1Chapters } from './part1';
import { part2Chapters } from './part2';

export const chapters: Chapter[] = [...part1Chapters, ...part2Chapters];

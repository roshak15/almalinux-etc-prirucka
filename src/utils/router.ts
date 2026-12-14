import type { Chapter, SubTopic } from '../types/content';

export function buildChapterHash(
  chapterSlug: string,
  subtopicId: string,
): string {
  return `#kapitola/${encodeURIComponent(chapterSlug)}/${encodeURIComponent(subtopicId)}`;
}

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

export function parseHash(
  hash: string,
  chapters: Chapter[],
): { chapter: Chapter; subtopic: SubTopic } | null {
  if (!hash || !hash.startsWith('#') || chapters.length === 0) {
    return null;
  }

  let raw = hash.slice(1);
  const queryIndex = raw.indexOf('?');
  if (queryIndex !== -1) {
    raw = raw.slice(0, queryIndex);
  }

  raw = raw.replace(/^\/+|\/+$/g, '');
  if (!raw) {
    return null;
  }

  const parts = raw.split('/');
  if (parts[0] !== 'kapitola' || parts.length < 2 || parts.length > 3) {
    return null;
  }

  const rawSlug = parts[1] ?? '';
  const slug = decodeSegment(rawSlug);
  if (!slug) {
    return null;
  }

  const chapter = chapters.find((item) => item.slug === slug);
  if (!chapter) {
    return null;
  }

  const firstSubtopic = chapter.subtopics[0];
  if (!firstSubtopic) {
    return null;
  }

  if (parts.length === 2 || !parts[2]) {
    return { chapter, subtopic: firstSubtopic };
  }

  const subtopicId = decodeSegment(parts[2]);
  if (!subtopicId) {
    return null;
  }

  const subtopic =
    chapter.subtopics.find((item) => item.id === subtopicId) ?? firstSubtopic;

  return { chapter, subtopic };
}

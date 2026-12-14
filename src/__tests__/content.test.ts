import { describe, expect, it } from 'vitest';
import { chapters } from '../data/chapters';

const FORBIDDEN = [/\/etc\/apache2/, /\bufw\b/, /update-ca-certificates/, /apt(-get)? install/, /sites-enabled/];

describe('content integrity (all 11 chapters)', () => {
  it('registers 11 chapters with unique ids, slugs and ordered numbers', () => {
    expect(chapters).toHaveLength(11);
    expect(new Set(chapters.map((c) => c.id)).size).toBe(11);
    expect(new Set(chapters.map((c) => c.slug)).size).toBe(11);
    expect(chapters.filter((c) => c.category === 'services')).toHaveLength(6);
    expect(chapters.filter((c) => c.category === 'system')).toHaveLength(5);
  });

  for (const ch of chapters) {
    describe(ch.title, () => {
      it('has subtopics with scenarios and parameters', () => {
        expect(ch.subtopics.length).toBeGreaterThan(0);
        for (const st of ch.subtopics) {
          expect(st.scenarios.length, st.id).toBeGreaterThan(0);
          for (const sc of st.scenarios) {
            expect(sc.parameters.length, `${st.id}/${sc.id}`).toBeGreaterThan(0);
            expect(sc.lines.length, `${st.id}/${sc.id}`).toBeGreaterThan(0);
          }
        }
      });

      it('every paramId resolves and every {{var}} is defined', () => {
        const problems: string[] = [];
        for (const st of ch.subtopics) {
          const vars = new Set(st.variables.map((v) => v.key));
          for (const sc of st.scenarios) {
            const params = new Set(sc.parameters.map((p) => p.id));
            for (const line of sc.lines) {
              if (line.paramId && !params.has(line.paramId)) problems.push(`${st.id}/${sc.id}: missing param ${line.paramId}`);
            }
          }
          // {{vars}} may appear in lines, recommended values and operational commands
          const text = JSON.stringify({ s: st.scenarios, o: st.operations });
          for (const m of text.matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g)) {
            if (!vars.has(m[1])) problems.push(`${st.id}: undefined var ${m[1]}`);
          }
        }
        expect([...new Set(problems)]).toEqual([]);
      });

      it('contains no Debian/Ubuntu-only paths or tools', () => {
        const text = JSON.stringify(ch);
        expect(FORBIDDEN.filter((re) => re.test(text)).map(String)).toEqual([]);
      });
    });
  }
});

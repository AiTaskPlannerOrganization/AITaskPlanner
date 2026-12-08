import { describe, expect, it } from 'vitest';
import { filterProjects, initials, projectHue, relativeDate, techTags, validateProject } from './projectUtils.js';

describe('techTags', () => {
  it('ділить за комами, крапками з комою, / і переносами, без дублікатів', () => {
    expect(techTags('React, Vite; FastAPI / sqlite\nSQLite')).toEqual(['React', 'Vite', 'FastAPI', 'sqlite']);
  });
  it('порожній контекст — порожній список', () => {
    expect(techTags('')).toEqual([]);
    expect(techTags()).toEqual([]);
  });
});

describe('projectHue / initials', () => {
  it('відтінок стабільний і в холодній гамі 190–329', () => {
    const p = { id: 5, name: 'AI Task Planner' };
    expect(projectHue(p)).toBe(projectHue({ ...p }));
    expect(projectHue(p)).toBeGreaterThanOrEqual(190);
    expect(projectHue(p)).toBeLessThan(330);
  });
  it('ініціали з двох перших слів', () => {
    expect(initials('AI Task Planner')).toBe('AT');
    expect(initials('курсова')).toBe('К');
    expect(initials('  ')).toBe('?');
  });
});

describe('relativeDate', () => {
  const now = new Date('2026-12-03T12:00:00Z').getTime();
  it('сьогодні / вчора / дні / місяці', () => {
    expect(relativeDate('2026-12-03T08:00:00Z', now)).toBe('сьогодні');
    expect(relativeDate('2026-12-02T12:00:00Z', now)).toBe('учора');
    expect(relativeDate('2026-11-30T12:00:00Z', now)).toBe('3 дні тому');
    expect(relativeDate('2026-09-03T12:00:00Z', now)).toBe('3 місяці тому');
  });
  it('некоректна дата — порожній рядок', () => {
    expect(relativeDate('не дата', now)).toBe('');
  });
});

describe('filterProjects / validateProject', () => {
  const projects = [
    { name: 'Lobby.gg', description: 'Ігри', tech_context: 'Python, WebSocket' },
    { name: 'Магазин', description: 'Солодощі', tech_context: 'Node.js' },
  ];
  it('шукає за назвою, описом і стеком без урахування регістру', () => {
    expect(filterProjects(projects, 'websocket')).toHaveLength(1);
    expect(filterProjects(projects, 'СОЛОД')).toHaveLength(1);
    expect(filterProjects(projects, '  ')).toHaveLength(2);
  });
  it('назва обовʼязкова й не довша за 255', () => {
    expect(validateProject({ name: ' ' })).toMatch(/Вкажіть/);
    expect(validateProject({ name: 'x'.repeat(256) })).toMatch(/255/);
    expect(validateProject({ name: 'Ok' })).toBe('');
  });
});

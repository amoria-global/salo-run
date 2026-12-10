import { describe, it, expect } from 'vitest';
import { displayName, realNameBelowUsername, usernameProblem } from './publicName';

describe('displayName', () => {
  it('prefers the backend displayName, then the username, then the real name', () => {
    expect(displayName({ displayName: 'Lume Creatives', firstName: 'Ada', lastName: 'Lens' })).toBe('Lume Creatives');
    expect(displayName({ preferredUsername: ' Lume ', firstName: 'Ada', lastName: 'Lens' })).toBe('Lume');
    expect(displayName({ firstName: 'Ada', lastName: 'Lens' })).toBe('Ada Lens');
    expect(displayName(null, 'Photographer')).toBe('Photographer');
  });
});

describe('realNameBelowUsername', () => {
  it('shows the real name only when a username is the name', () => {
    expect(realNameBelowUsername({ displayName: 'Lume', fullName: 'Ada Lens' })).toBe('Ada Lens');
    expect(realNameBelowUsername({ displayName: 'Ada Lens', fullName: 'Ada Lens' })).toBe('');
  });
});

describe('usernameProblem', () => {
  it('accepts brand names and refuses the rest', () => {
    expect(usernameProblem('Lume Creatives')).toBeNull();
    expect(usernameProblem("Joe's Studio")).toBeNull();
    expect(usernameProblem('')).not.toBeNull();
    expect(usernameProblem('ab')).not.toBeNull();
    expect(usernameProblem('ada@example.com')).not.toBeNull();
    expect(usernameProblem('_ada')).not.toBeNull();
  });
});

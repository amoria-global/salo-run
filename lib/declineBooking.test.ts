import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Decline on the photographer clients page posted with no body. The backend reads a JSON body on that route and
 * answered 400, so the button did nothing and said nothing. The request now carries a JSON body.
 */
describe('decline booking request', () => {
  it('posts a JSON body to the reject route', () => {
    const src = readFileSync(join(process.cwd(), 'app/components/clients/usePhotographerClients.ts'), 'utf8');
    const i = src.indexOf('/reject`');
    expect(i).toBeGreaterThan(0);
    const call = src.slice(i, i + 400);
    expect(call).toContain("method: 'POST'");
    expect(call).toContain("'Content-Type': 'application/json'");
    expect(call).toContain('body: JSON.stringify(');
  });
});

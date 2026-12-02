import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCOPE, buildAuthUrl, getToken, isFresh, parseRedirect, rejectAccount } from './auth';

const REDIRECT = 'https://djdagkcdbdfonpfhhabflpdedgemkdnp.chromiumapp.org/';

describe('buildAuthUrl', () => {
  it('asks for an access token with the Docs scope', () => {
    const url = new URL(buildAuthUrl('abc.apps.googleusercontent.com', REDIRECT, false));
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('client_id')).toBe('abc.apps.googleusercontent.com');
    expect(url.searchParams.get('redirect_uri')).toBe(REDIRECT);
    expect(url.searchParams.get('response_type')).toBe('token');
    expect(url.searchParams.get('scope')).toBe(SCOPE);
    // Always show the account chooser: the doc may belong to a different account.
    expect(url.searchParams.get('prompt')).toBe('select_account');
  });

  it('uses prompt=none for silent sign-in', () => {
    const url = new URL(buildAuthUrl('abc', REDIRECT, true));
    expect(url.searchParams.get('prompt')).toBe('none');
  });
});

describe('parseRedirect', () => {
  it('reads the token and expiry from the fragment', () => {
    const t = parseRedirect(`${REDIRECT}#access_token=ya29.x&token_type=Bearer&expires_in=3599&scope=${encodeURIComponent(SCOPE)}`, 1_000);
    expect(t).toEqual({ token: 'ya29.x', expiresAt: 1_000 + 3_599_000 });
  });

  it('throws Google’s error code', () => {
    expect(() => parseRedirect(`${REDIRECT}#error=access_denied`, 0)).toThrow('access_denied');
    expect(() => parseRedirect(`${REDIRECT}?error=interaction_required`, 0)).toThrow('interaction_required');
  });

  it('notices when the Docs permission box was left unticked', () => {
    const url = `${REDIRECT}#access_token=t&expires_in=3600&scope=${encodeURIComponent('openid email')}`;
    expect(() => parseRedirect(url, 0)).toThrow('documents_scope_not_granted');
  });

  it('throws when there is no token', () => {
    expect(() => parseRedirect(REDIRECT, 0)).toThrow();
  });
});

describe('isFresh', () => {
  it('treats a token as stale two minutes before it expires', () => {
    expect(isFresh({ token: 't', expiresAt: 10 * 60_000 }, 0)).toBe(true);
    expect(isFresh({ token: 't', expiresAt: 60_000 }, 0)).toBe(false);
    expect(isFresh(undefined, 0)).toBe(false);
  });
});

describe('switching accounts', () => {
  afterEach(() => vi.unstubAllGlobals());

  function fakeChrome() {
    const session: Record<string, unknown> = {};
    const flows: Array<{ url: string; interactive: boolean }> = [];
    let failNext = false;
    vi.stubGlobal('chrome', {
      storage: {
        session: {
          get: async (key: string | string[]) => Object.fromEntries([key].flat().filter((k) => k in session).map((k) => [k, session[k]])),
          set: async (values: object) => void Object.assign(session, values),
          remove: async (key: string | string[]) => [key].flat().forEach((k) => delete session[k]),
        },
      },
      identity: {
        getRedirectURL: () => REDIRECT,
        launchWebAuthFlow: async (o: { url: string; interactive: boolean }) => {
          flows.push(o);
          if (failNext) { failNext = false; throw new Error('The user did not approve access.'); }
          return `${REDIRECT}#access_token=token${flows.length}&expires_in=3600`;
        },
      },
    });
    return { flows, cancelNext: () => { failNext = true; } };
  }

  it('reuses a good token without opening anything', async () => {
    const { flows } = fakeChrome();
    expect(await getToken('abc')).toBe('token1');
    expect(await getToken('abc')).toBe('token1');
    expect(flows.map((f) => f.interactive)).toEqual([false]);
  });

  it('skips silent sign-in and shows the chooser after the doc rejects the account', async () => {
    const { flows } = fakeChrome();
    await getToken('abc');
    await rejectAccount();
    expect(await getToken('abc')).toBe('token2');
    expect(flows[1].interactive).toBe(true);
    expect(new URL(flows[1].url).searchParams.get('prompt')).toBe('select_account');
    // The new account is then kept as usual.
    expect(await getToken('abc')).toBe('token2');
    expect(flows).toHaveLength(2);
  });

  it('still shows the chooser next time if the reporter closes it', async () => {
    const { flows, cancelNext } = fakeChrome();
    await rejectAccount();
    cancelNext();
    await expect(getToken('abc')).rejects.toThrow('Click Check again');
    await getToken('abc');
    expect(flows.map((f) => f.interactive)).toEqual([true, true]);
  });
});

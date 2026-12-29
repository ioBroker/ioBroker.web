/**
 * Page the browser is sent to after a successful login with OAuth2
 *
 * The target comes from `?href=` of the login page, so anybody can put anything into a link to it. It is resolved with
 * the URL parser of the browser, and the result is checked and not the text: so `//host`, `/\host` or a smuggled tab
 * are seen as the foreign address that the browser makes of them.
 *
 * This file has no imports and only erasable types, so the tests load it directly.
 *
 * @param href requested page from the URL of the login page
 * @param pageUrl URL of the login page
 * @param foreignToken access token for a page on another server. Only the adapters ws and socketio, which deliver this
 *   login page too, pass it: their clients may be hosted elsewhere. Without it, only pages of this server are allowed.
 * @returns the URL to open, or `./` if there is no target or it is not allowed
 */
export function getRedirectTarget(href: string | null, pageUrl: string, foreignToken?: string): string {
    let target = './';

    if (href) {
        try {
            // a bare fragment belongs to the start page and not to the login page with its query string
            const url = new URL(href.startsWith('#') ? `./${href}` : href, pageUrl);
            const isWebPage = url.protocol === 'http:' || url.protocol === 'https:';
            if (isWebPage && (foreignToken || url.origin === new URL(pageUrl).origin)) {
                target = url.href;
            }
        } catch {
            // not a URL: open the start page
        }
    }

    if (foreignToken) {
        const url = new URL(target, pageUrl);
        // appended by hand, as `searchParams` would rewrite the other parameters: `?config` would become `?config=`
        url.search += `${url.search ? '&' : '?'}token=${encodeURIComponent(foreignToken)}`;
        return url.href;
    }

    return target;
}

/**
 * Page the browser is sent to after a successful login with OAuth2
 *
 * The target comes from `?href=` of the login page, so anybody can put anything into a link to it. It is resolved with
 * the URL parser of the browser, and the result is checked and not the text: so `//host`, `/\host` or a smuggled tab
 * are seen as the foreign address that the browser makes of them.
 *
 * This file has no imports and only erasable types, so the tests load it directly.
 */

/** Address of a web page, or null if there is no target or the browser would not open a web page */
function getWebPage(href: string | null, pageUrl: string): URL | null {
    if (!href) {
        return null;
    }
    try {
        // a bare fragment belongs to the start page and not to the login page with its query string
        const url = new URL(href.startsWith('#') ? `./${href}` : href, pageUrl);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
    } catch {
        // not a URL
        return null;
    }
}

/**
 * Target after the login at the web adapter: only pages of this server
 *
 * @param href requested page from the URL of the login page
 * @param pageUrl URL of the login page
 * @returns the URL to open, or `./` if there is no target or it is not allowed
 */
export function getRedirectTarget(href: string | null, pageUrl: string): string {
    const url = getWebPage(href, pageUrl);
    return url?.origin === new URL(pageUrl).origin ? url.href : './';
}

/**
 * Target after the login at the adapters ws and socketio, which deliver this login page too. Their clients may be hosted
 * elsewhere and get the access token in the URL. So a page of another host must be allowed in the settings of the
 * instance: otherwise everybody could get a token with a link to the login page.
 *
 * @param href requested page from the URL of the login page
 * @param pageUrl URL of the login page
 * @param token access token for the client
 * @param allowedOrigins origins from the settings of the instance, like `https://visu.example.com`
 * @returns the URL to open, or the origin of the page that is not allowed
 */
export function getClientTarget(
    href: string | null,
    pageUrl: string,
    token: string,
    allowedOrigins: string[],
): { url: string } | { refused: string } {
    const url = getWebPage(href, pageUrl) || new URL('./', pageUrl);

    // Another port of the same host is fine: there run the other web servers of ioBroker
    if (url.hostname !== new URL(pageUrl).hostname && !allowedOrigins.includes(url.origin)) {
        return { refused: url.origin };
    }

    // appended by hand, as `searchParams` would rewrite the other parameters: `?config` would become `?config=`
    url.search += `${url.search ? '&' : '?'}token=${encodeURIComponent(token)}`;
    return { url: url.href };
}

/**
 * Whether the address of a request can only be meant one way.
 *
 * A browser never sends the fragment (`#...`), and it always sends the path only. An address with one of them is read
 * differently by the router than by code that looks at `req.url`, so a check on the one would not hold for the other.
 *
 * @param url `req.url`
 */
export declare function isPlainUrl(url: string): boolean;
/**
 * Path of the file that an address names: decoded, without `..`, without repeated slashes and without the query.
 *
 * The query is cut off first: a `/../` in it is no path. A result that starts with `/..` is not possible, as the path
 * is taken from the root.
 *
 * @param url `req.url`
 */
export declare function getFilePath(url: string): string;
/**
 * Whether an address is answered without a login.
 *
 * It must hold for the path as the router takes it and for the file that the last handler reads: `/login/../x` is only
 * for the router below `/login/`.
 *
 * @param path path of the request as the router sees it, without the query
 * @param namespace namespace of this instance, e.g. `web.0`
 * @param oauth whether clients can authorize themselves with OAuth
 */
export declare function isPublicPath(path: string, namespace: string, oauth: boolean): boolean;

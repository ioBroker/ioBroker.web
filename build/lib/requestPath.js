"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPlainUrl = isPlainUrl;
exports.getFilePath = getFilePath;
exports.isPublicPath = isPublicPath;
const node_path_1 = require("node:path");
/**
 * Whether the address of a request can only be meant one way.
 *
 * A browser never sends the fragment (`#...`), and it always sends the path only. An address with one of them is read
 * differently by the router than by code that looks at `req.url`, so a check on the one would not hold for the other.
 *
 * @param url `req.url`
 */
function isPlainUrl(url) {
    return url.startsWith('/') && !url.includes('#');
}
/**
 * Path of the file that an address names: decoded, without `..`, without repeated slashes and without the query.
 *
 * The query is cut off first: a `/../` in it is no path. A result that starts with `/..` is not possible, as the path
 * is taken from the root.
 *
 * @param url `req.url`
 */
function getFilePath(url) {
    const pos = url.indexOf('?');
    let path = pos === -1 ? url : url.substring(0, pos);
    try {
        path = decodeURI(path);
    }
    catch {
        // leave the path as it is
    }
    // important: Linux does not normalize "\" but fs.readFile accepts it as '/'
    return node_path_1.posix.normalize(`/${path.replace(/\\/g, '/')}`);
}
/** The login page, its background image and, with OAuth, the documents that tell a client where to log in */
function isPublicFile(path, namespace, oauth) {
    return (path.startsWith('/login/') ||
        path === `/${namespace}/login-bg.png` ||
        // OAuth discovery documents must be readable without credentials — that is the
        // whole point of them. The authorization server metadata is registered before
        // this middleware, but the per-resource documents come from web extensions,
        // which are only activated later and would otherwise be shadowed here.
        (oauth && path.startsWith('/.well-known/oauth-')));
}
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
function isPublicPath(path, namespace, oauth) {
    return isPublicFile(path, namespace, oauth) && isPublicFile(getFilePath(path), namespace, oauth);
}
//# sourceMappingURL=requestPath.js.map
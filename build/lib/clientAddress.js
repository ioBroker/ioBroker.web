"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseTrustedProxies = parseTrustedProxies;
exports.getClientAddress = getClientAddress;
const node_net_1 = require("node:net");
/** `::ffff:192.168.1.5` is how a server that listens on IPv6 sees 192.168.1.5 */
function withoutPrefix(address) {
    return address.replace(/^::ffff:(?=\d+\.)/i, '');
}
/**
 * Whether an address belongs to one of the trusted proxies
 *
 * @param address IP address
 * @param trustedProxies IP addresses, with `*` for any value of an octet, like `192.168.1.*`
 */
function isTrusted(address, trustedProxies) {
    const parts = withoutPrefix(address).split('.');
    return trustedProxies.some(proxy => {
        if (proxy === address || proxy === withoutPrefix(address)) {
            return true;
        }
        const proxyParts = proxy.split('.');
        return (parts.length === 4 &&
            proxyParts.length === 4 &&
            proxyParts.every((part, i) => part === '*' || part === parts[i]));
    });
}
/**
 * Split the setting with the trusted proxies
 *
 * @param setting IP addresses, separated by comma, semicolon or space
 */
function parseTrustedProxies(setting) {
    return (setting || '').split(/[\s,;]+/).filter(address => address);
}
/**
 * Address of the client of a request, or an empty string if nobody trustworthy says which one it is.
 *
 * `X-Forwarded-For` is written by whoever sends the request, so only a proxy named in the settings is believed. A
 * request of another one that carries the header gets no address at all, and not that of the sender: behind a proxy
 * that the settings do not name, every visitor would have the address of the proxy and maybe the rights of its row in
 * the white list.
 *
 * @param req the request
 * @param trustedProxies addresses of the proxies whose `X-Forwarded-For` is believed
 */
function getClientAddress(req, trustedProxies) {
    const sender = req.socket?.remoteAddress || '';
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded === undefined) {
        return sender;
    }
    if (!isTrusted(sender, trustedProxies)) {
        return '';
    }
    // Every proxy appends the address it got the request from, so the last one that is no proxy is the client. All
    // before it comes from the client itself.
    const addresses = forwarded
        .toString()
        .split(',')
        .map(address => address.trim());
    const client = addresses.reverse().find(address => !isTrusted(address, trustedProxies)) ?? addresses[addresses.length - 1];
    return (0, node_net_1.isIP)(client) ? client : '';
}
//# sourceMappingURL=clientAddress.js.map
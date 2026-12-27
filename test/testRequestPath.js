const assert = require('node:assert');
const { isPlainUrl, getFilePath, isPublicPath } = require('../build/lib/requestPath');
const { getClientAddress, parseTrustedProxies } = require('../build/lib/clientAddress');

describe('Address of a request', function () {
    it('refuses a fragment and an absolute address', function () {
        assert.strictEqual(isPlainUrl('/vis-2/index.html?main'), true);
        assert.strictEqual(isPlainUrl('/state/a.0.b#.ico'), false);
        assert.strictEqual(isPlainUrl('http://127.0.0.1/state/a.0.b'), false);
    });

    it('names the file without the query and without ".."', function () {
        assert.strictEqual(getFilePath('/vis.0/main/a%20b.png?ts=1'), '/vis.0/main/a b.png');
        assert.strictEqual(getFilePath('/login/x?/../../0_userdata.0/proof.txt'), '/login/x');
        assert.strictEqual(getFilePath('/login/..%5C0_userdata.0/proof.txt'), '/0_userdata.0/proof.txt');
        assert.strictEqual(getFilePath('/../../x'), '/x');
        assert.strictEqual(getFilePath('//vis.0//main/'), '/vis.0/main/');
        assert.strictEqual(getFilePath('/bad%zz'), '/bad%zz');
    });

    it('is public only for the login page', function () {
        for (const path of ['/login/index.html', '/login/', '/web.0/login-bg.png']) {
            assert.strictEqual(isPublicPath(path, 'web.0', false), true, path);
        }
        for (const path of [
            '/',
            '/vis-2/index.html',
            '/state/a.0.b.ico',
            '/0_userdata.0/manifest.json',
            '/0_userdata.0/x.ico',
            '/0_userdata.0/web.0/login-bg.png',
            '/login/../0_userdata.0/proof.txt',
            '/login/%2e%2e/0_userdata.0/proof.txt',
            '/login\\..\\0_userdata.0/proof.txt',
            '/login/..\\0_userdata.0/proof.txt',
            '/state/..%5Clogin%5Cx',
            '/.well-known/oauth-protected-resource',
        ]) {
            assert.strictEqual(isPublicPath(path, 'web.0', false), false, path);
        }
        assert.strictEqual(isPublicPath('/.well-known/oauth-protected-resource/x', 'web.0', true), true);
        assert.strictEqual(isPublicPath('/.well-known/oauth-x/../../state/y', 'web.0', true), false);
    });
});

describe('Address of the client', function () {
    const request = (remoteAddress, forwarded) => ({
        socket: { remoteAddress },
        headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded },
    });

    it('is the one of the connection', function () {
        assert.strictEqual(getClientAddress(request('192.168.1.7'), []), '192.168.1.7');
    });

    it('is unknown if somebody sends the header who is no trusted proxy', function () {
        assert.strictEqual(getClientAddress(request('10.0.0.9', '192.168.1.5'), []), '');
        assert.strictEqual(getClientAddress(request('10.0.0.9', '192.168.1.5'), ['127.0.0.1']), '');
        assert.strictEqual(getClientAddress(request('10.0.0.9', ''), []), '');
    });

    it('is taken from the header of a trusted proxy', function () {
        const proxies = parseTrustedProxies('127.0.0.1; ::1, 10.0.0.*');
        assert.strictEqual(getClientAddress(request('127.0.0.1', '192.168.1.5'), proxies), '192.168.1.5');
        assert.strictEqual(getClientAddress(request('::ffff:10.0.0.3', '192.168.1.5'), proxies), '192.168.1.5');
        assert.strictEqual(getClientAddress(request('::1', 'fe80::5'), proxies), 'fe80::5');
    });

    it('is the last one that is no proxy, as the client can write the others', function () {
        const proxies = ['127.0.0.1', '10.0.0.*'];
        const forwarded = '192.168.1.5, 203.0.113.8, 10.0.0.2';
        assert.strictEqual(getClientAddress(request('127.0.0.1', forwarded), proxies), '203.0.113.8');
    });

    it('is no text that is no address', function () {
        assert.strictEqual(getClientAddress(request('127.0.0.1', 'default'), ['127.0.0.1']), '');
        assert.strictEqual(getClientAddress(request('127.0.0.1', '192.168.1.*'), ['127.0.0.1']), '');
    });
});

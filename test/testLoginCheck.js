'use strict';
const setup = require('@iobroker/legacy-testing');
const assert = require('node:assert');
const net = require('node:net');

const webPort = 18807;
const SECRET = 'content-only-for-users';
let objects;
let states;

/**
 * Send the address as it is: axios, fetch and the browsers clean it before
 *
 * @param target address in the first line of the request
 * @param options method, headers and body
 */
function raw(target, options = {}) {
    const body = options.body || '';
    const headers = {
        Host: `127.0.0.1:${webPort}`,
        Connection: 'close',
        'Content-Length': Buffer.byteLength(body),
        ...options.headers,
    };
    return new Promise((resolve, reject) => {
        const lines = Object.entries(headers).map(([name, value]) => `${name}: ${value}`);
        const socket = net.connect(webPort, '127.0.0.1', () =>
            socket.write(`${options.method || 'GET'} ${target} HTTP/1.1\r\n${lines.join('\r\n')}\r\n\r\n${body}`),
        );
        let data = '';
        socket.setTimeout(10000, () => socket.destroy(new Error(`No answer to ${target}`)));
        socket.on('data', chunk => (data += chunk.toString()));
        socket.on('end', () => resolve({ status: parseInt(data.split(' ')[1], 10), text: data }));
        socket.on('error', reject);
    });
}

async function waitForAdapter() {
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
        try {
            if ((await raw('/login/index.html')).status === 200) {
                return;
            }
        } catch {
            // the server does not listen yet
        }
        await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error(`Web adapter HTTP listener did not become ready on port ${webPort}`);
}

describe('Login check', function () {
    this.timeout(20000);

    before('Start Web with authentication and access list', async function () {
        this.timeout(600000);
        setup.adapterStarted = false;

        await new Promise((resolve, reject) => {
            setup.setupController(async () => {
                try {
                    const config = await setup.getAdapterConfig();
                    config.common.enabled = true;
                    config.common.loglevel = 'debug';
                    config.native = {
                        ...config.native,
                        auth: true,
                        port: webPort,
                        secure: false,
                        cache: false,
                        whiteListEnabled: true,
                        whiteListSettings: { default: { user: 'auth' }, '192.168.1.*': { user: 'admin' } },
                    };
                    await setup.setAdapterConfig(config.common, config.native);
                    setup.startController(true, null, null, (_objects, _states) => {
                        objects = _objects;
                        states = _states;
                        resolve();
                    });
                } catch (error) {
                    reject(error);
                }
            });
        });
        await waitForAdapter();

        await objects.setObject('0_userdata.0', {
            type: 'meta',
            common: { name: 'files', type: 'meta.user' },
            native: {},
        });
        await objects.setObject('0_userdata.0.lock', {
            type: 'state',
            common: { name: 'lock', type: 'string', role: 'state', read: true, write: true },
            native: {},
        });
        await states.setState('0_userdata.0.lock', { val: SECRET, ack: true });
        await objects.writeFileAsync('0_userdata.0', 'private/secret.json', SECRET);
    });

    for (const target of [
        '/state/0_userdata.0.lock',
        '/state/0_userdata.0.lock#.ico',
        '/state/0_userdata.0.lock#/login/',
        '/object/0_userdata.0.lock#.ico',
        '/0_userdata.0/private/secret.json',
        '/0_userdata.0/private/secret.json#.ico',
        '/0_userdata.0/x.ico?/../private/secret.json',
        '/0_userdata.0/manifest.json?/../private/secret.json',
        '/login/x?/../../0_userdata.0/private/secret.json',
        '/login/../0_userdata.0/private/secret.json',
        '/login/%2e%2e/0_userdata.0/private/secret.json',
        '/login/..%5C0_userdata.0/private/secret.json',
        '/login/socket.io/../0_userdata.0/private/secret.json',
    ]) {
        it(`does not answer ${target} without a login`, async function () {
            const { status, text } = await raw(target);
            assert.ok(!text.includes(SECRET), text);
            // only the manifest of the login page is delivered for every address that ends with this name
            const expected = target.includes('/manifest.json?') ? [200] : [302, 400, 401, 404];
            assert.ok(expected.includes(status), `status ${status}`);
        });
    }

    it('writes no state without a login', async function () {
        await raw('/state/0_userdata.0.lock#.ico', { method: 'POST', body: 'opened' });
        assert.strictEqual((await states.getState('0_userdata.0.lock')).val, SECRET);
    });

    it('does not believe the header of a client that is no trusted proxy', async function () {
        const { status, text } = await raw('/state/0_userdata.0.lock', {
            headers: { 'X-Forwarded-For': '192.168.1.5' },
        });
        assert.strictEqual(status, 302);
        assert.ok(!text.includes(SECRET));
    });

    it('delivers the login page and its icon', async function () {
        for (const target of ['/login/index.html', '/login/favicon.ico', '/favicon.ico', '/manifest.json']) {
            assert.strictEqual((await raw(target)).status, 200, target);
        }
    });

    after('Stop js-controller', function (done) {
        this.timeout(30000);
        setup.stopController(() => done());
    });
});

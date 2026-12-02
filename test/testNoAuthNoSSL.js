'use strict';
const setup = require('@iobroker/legacy-testing');
const tests = require('./lib/tests');

let objects = null;
let states = null;

process.env.HTTPS_PROXY = '';
process.env.HTTP_PROXY = '';
// process.env.JS_CONTROLLER_VERSION = '5.0.5-alpha.0-20230617-464b0fd6';

function initTests() {
    const _tests = tests('http', 18802);
    for (const test in _tests) {
        if (_tests.hasOwnProperty(test)) {
            it(`Test WEB: ${test}`, _tests[test]);
        }
    }
}

function checkConnectionOfAdapter(cb, counter) {
    counter = counter || 0;
    if (counter > 20) {
        cb && cb('Cannot check connection');
        return;
    }

    states.getState('system.adapter.web.0.alive', (err, state) => {
        err && console.error(err);
        if (state && state.val) {
            cb && cb();
        } else {
            setTimeout(() => checkConnectionOfAdapter(cb, counter + 1), 1000);
        }
    });
}

describe('Test WEB', function () {
    before('Test WEB: Start js-controller', function (_done) {
        this.timeout(600000); // because of first install from npm
        setup.adapterStarted = false;

        setup.setupController(async () => {
            const config = await setup.getAdapterConfig();
            // enable adapter
            config.common.enabled = true;
            config.common.loglevel = 'debug';

            if (!config.native) {
                const pack = require('../io-package.json');
                config.native = pack.native;
            }

            config.native.port = 18802;
            config.native.secure = false;
            config.native.cache = false;
            config.native.showFolderIndex = true;
            config.native.certPublic = 'defaultPublic';
            config.native.certPrivate = 'defaultPrivate';
            // settings of an older version: the socket of a socketio instance, socket.io instead of pure web
            // sockets. Both are no longer supported, web has to use its integrated socket anyway.
            config.native.socketio = 'system.adapter.socketio.0';
            config.native.usePureWebSockets = false;

            await setup.setAdapterConfig(config.common, config.native);

            setup.startController(true, null, null, (_objects, _states) => {
                objects = _objects;
                states = _states;
                _done();
            });
        });
    });

    it('Test WEB: Check if adapter started', done => {
        checkConnectionOfAdapter(error => setTimeout(() => done(error && new Error(error)), 2000));
        // checkConnectionOfAdapter polls up to 20 times with 1s pause, so the timeout must exceed 20s + 2s settle
    }).timeout(30000);

    initTests();

    it('Test WEB: the setting of an older version for another socket gives the integrated one', async () => {
        const info = await (await fetch('http://127.0.0.1:18802/_socket/info.js')).text();
        if (!info.includes('var socketUrl = "";')) {
            throw new Error(`The page is sent to another socket: ${info}`);
        }
    });

    it('Test WEB: the integrated socket is pure web sockets and answers extendObject', async function () {
        this.timeout(20000);
        // the client the pages load: @iobroker/ws with the API of socket.io, it runs in Node too
        const res = await fetch('http://127.0.0.1:18802/socket.io/socket.io.js');
        if (res.status !== 200) {
            throw new Error(`socket.io.js: ${res.status}`);
        }
        const code = await res.text();
        if (!code.includes('ioBroker WebSockets')) {
            throw new Error('socket.io.js is not the client of the pure web sockets');
        }
        new Function(code)();

        const socket = globalThis.io.connect('ws://127.0.0.1:18802/', { name: 'test' });
        socket.log = { debug: () => {}, warn: () => {}, error: () => {} };
        const emit = (command, ...args) =>
            new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error(`No answer to "${command}"`)), 5000);
                socket.emit(command, ...args, (...answer) => {
                    clearTimeout(timer);
                    resolve(answer);
                });
            });
        try {
            await new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error('No connection to the integrated socket')), 5000);
                socket.on('connect', () => {
                    clearTimeout(timer);
                    resolve();
                });
            });
            const id = 'web.0.testExtend';
            await objects.setObjectAsync(id, {
                type: 'state',
                common: { name: 'old', type: 'string', role: 'state', read: true, write: true },
                native: {},
            });
            // before socket-classes 2.13 only the socket of admin answered extendObject
            const [error] = await emit('extendObject', id, { common: { desc: 'extended' } });
            if (error) {
                throw new Error(`extendObject: ${error}`);
            }
            const obj = await objects.getObjectAsync(id);
            if (obj.common.desc !== 'extended' || obj.common.name !== 'old') {
                throw new Error(`Not extended: ${JSON.stringify(obj.common)}`);
            }
        } finally {
            socket.destroy();
        }
    });

    after('Test WEB: Stop js-controller', function (done) {
        this.timeout(9000);

        setup.stopController(normalTerminated => {
            console.log(`Adapter normal terminated: ${normalTerminated}`);
            setTimeout(done, 3000);
        });
    });
});

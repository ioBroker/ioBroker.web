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
            // integrated socket.io instead of pure web sockets (testNoAuthSSL keeps them), to check its ping
            config.native.usePureWebSockets = false;
            config.native.pingInterval = 10000;
            config.native.pingTimeout = '5000'; // admin may store a string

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

    it('Test WEB: integrated socket.io uses the configured ping', async () => {
        // the handshake of socket.io 2 (EIO 3) announces the ping settings of the server
        const res = await fetch('http://127.0.0.1:18802/socket.io/?EIO=3&transport=polling');
        const text = await res.text();
        const handshake = JSON.parse(text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1));
        if (handshake.pingInterval !== 10000 || handshake.pingTimeout !== 5000) {
            throw new Error(`Unexpected ping settings: ${handshake.pingInterval} / ${handshake.pingTimeout}`);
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

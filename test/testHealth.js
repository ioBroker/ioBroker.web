const assert = require('node:assert');
const { healthFindings } = require('../build/lib/health');

describe('Findings for the system health of admin', () => {
    it('reports nothing while all extensions work', () => {
        assert.deepStrictEqual(healthFindings([]), []);
    });

    it('reports an extension that could not be started, with the error', () => {
        const [finding] = healthFindings([{ instance: 'cameras.0', error: 'Cannot find module "sharp"' }]);
        assert.strictEqual(finding.check, 'extensionFailed');
        assert.strictEqual(finding.severity, 'error');
        assert.strictEqual(finding.lens, 'running');
        assert.strictEqual(finding.subject, 'cameras.0');
        assert.strictEqual(finding.link, '#tab-instances/config/system.adapter.cameras.0');
        assert.strictEqual(
            finding.message.en,
            'The web extension cameras.0 could not be started: Cannot find module "sharp"',
        );
        assert.strictEqual(
            finding.message.de,
            'Die Web-Erweiterung cameras.0 konnte nicht gestartet werden: Cannot find module "sharp"',
        );
    });

    it('warns about an extension that did not report that it is ready', () => {
        const findings = healthFindings([{ instance: 'cameras.0', error: 'boom' }, { instance: 'simple-api.0' }]);
        assert.deepStrictEqual(
            findings.map(f => [f.subject, f.severity]),
            [
                ['cameras.0', 'error'],
                ['simple-api.0', 'warning'],
            ],
        );
        assert.ok(findings[1].message.en.includes('simple-api.0 was started, but did not report'));
    });

    it('takes the error as it is and keeps the message short', () => {
        const [special] = healthFindings([{ instance: 'x.0', error: 'costs $& and $1' }]);
        assert.ok(special.message.en.endsWith(': costs $& and $1'), special.message.en);
        const [long] = healthFindings([{ instance: 'x.0', error: 'e'.repeat(1000) }]);
        assert.ok(long.message.en.length < 300, `${long.message.en.length}`);
    });

    it('has every text in every language', () => {
        for (const finding of healthFindings([{ instance: 'a.0', error: 'boom' }, { instance: 'b.0' }])) {
            for (const texts of [finding.title, finding.message]) {
                assert.strictEqual(Object.keys(texts).length, 11);
                assert.ok(Object.values(texts).every(text => text && !/%[se]/.test(text)));
            }
        }
    });
});

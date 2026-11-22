const assert = require('node:assert/strict');
const {
    parseCustomElements,
    parseAdditionalValidElements
} = require('../editor-elements-validator');

describe('WYSIWYG editor elements validator', function () {
    describe('custom elements', function () {
        it('accepts block and inline custom element names', function () {
            assert.deepEqual(parseCustomElements('v-select,~v-badge,mycustomblock'), {
                valid: ['v-select', '~v-badge', 'mycustomblock'],
                invalid: []
            });
        });

        it('trims entries and accepts spaces and new lines as separators', function () {
            assert.deepEqual(parseCustomElements(' v-select , v-dropdown\nmy-widget\n\n'), {
                valid: ['v-select', 'v-dropdown', 'my-widget'],
                invalid: []
            });
        });

        it('rejects names which would break the editor CSS selectors', function () {
            assert.deepEqual(parseCustomElements('<script[*]>,my-widget,o:p,my.widget,details[*],~,1abc'), {
                valid: ['my-widget'],
                invalid: ['<script[*]>', 'o:p', 'my.widget', 'details[*]', '~', '1abc']
            });
        });

        it('handles empty and non-string values', function () {
            assert.deepEqual(parseCustomElements(''), { valid: [], invalid: [] });
            assert.deepEqual(parseCustomElements(undefined), { valid: [], invalid: [] });
            assert.deepEqual(parseCustomElements(false), { valid: [], invalid: [] });
        });
    });

    describe('additional valid elements', function () {
        it('accepts rules in the editor syntax', function () {
            const rules = 'script[*],style[*],v-select[*],a[href|target<_blank?_self|rel=noopener noreferrer],#p,-span[class],+strong/b,img![src],*[*],v-*[*],@[data-test]';

            assert.deepEqual(parseAdditionalValidElements(rules), {
                valid: rules.split(','),
                invalid: []
            });
        });

        it('trims rules and accepts new lines as separators', function () {
            assert.deepEqual(parseAdditionalValidElements(' script[*] ,\nstyle[*]\r\ndetails[*], '), {
                valid: ['script[*]', 'style[*]', 'details[*]'],
                invalid: []
            });
        });

        it('rejects HTML tags and malformed rules', function () {
            assert.deepEqual(parseAdditionalValidElements('<script[*]>,</script>,<details>,script[*]>,input[type,details[*]'), {
                valid: ['details[*]'],
                invalid: ['<script[*]>', '</script>', '<details>', 'script[*]>', 'input[type']
            });
        });

        it('handles empty and non-string values', function () {
            assert.deepEqual(parseAdditionalValidElements(''), { valid: [], invalid: [] });
            assert.deepEqual(parseAdditionalValidElements(null), { valid: [], invalid: [] });
        });
    });
});

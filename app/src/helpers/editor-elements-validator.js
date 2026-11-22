/*
 * Validation of the WYSIWYG editor schema extensions from Site Settings → Advanced → Editors.
 *
 * HugeRTE uses custom element names as-is to build CSS selectors (e.g. when checking
 * links for nested block elements). A single invalid name, like "<script[*]>", makes
 * querySelector() throw and stops loading any content containing a link. Entries are
 * therefore validated before they reach the editor configuration.
 */

// Custom element names end up in CSS selectors - allow only plain identifiers
// (no angle brackets, brackets, dots or colons).
const CUSTOM_ELEMENT_NAME = /^[a-z][a-z0-9_-]*$/i;

// Same rule format as the HugeRTE valid_elements parser:
// [#+-]name[/outputName][!][attributes]
// Angle brackets are allowed only in the attributes part (e.g. "a[target<_blank?_self]").
const VALID_ELEMENT_RULE = /^([#+\-])?([^\[!\/]+)(?:\/([^\[!]+))?(?:(!?)\[([^\]]+)])?$/;

// Element names in valid elements rules may contain wildcards (*, ?, +);
// "@" is the global attributes rule.
const VALID_ELEMENT_NAME = /^(?:@|[a-z*?+][a-z0-9_*?+-]*)$/i;

function splitEntries (value, separator) {
    if (typeof value !== 'string') {
        return [];
    }

    return value.split(separator).map(entry => entry.trim()).filter(entry => entry !== '');
}

function parseCustomElements (value) {
    const result = { valid: [], invalid: [] };

    splitEntries(value, /[\s,]+/).forEach(entry => {
        const name = entry.charAt(0) === '~' ? entry.substr(1) : entry;

        if (CUSTOM_ELEMENT_NAME.test(name)) {
            result.valid.push(entry);
        } else {
            result.invalid.push(entry);
        }
    });

    return result;
}

function parseAdditionalValidElements (value) {
    const result = { valid: [], invalid: [] };

    // Attribute default values may contain spaces, so only commas and new lines separate rules.
    splitEntries(value, /[,\r\n]+/).forEach(entry => {
        const matches = VALID_ELEMENT_RULE.exec(entry);
        const isValid = !!matches &&
            VALID_ELEMENT_NAME.test(matches[2]) &&
            (!matches[3] || VALID_ELEMENT_NAME.test(matches[3]));

        if (isValid) {
            result.valid.push(entry);
        } else {
            result.invalid.push(entry);
        }
    });

    return result;
}

module.exports = {
    parseCustomElements,
    parseAdditionalValidElements
};

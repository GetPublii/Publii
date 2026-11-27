/*
 * Wrapper for @napi-rs/keyring which exposes the password storage API used across the app
 *
 * The native binding is loaded on first use - when it cannot be loaded (e.g. the .node file
 * was blocked or removed by security software), the app still starts and the reason is reported.
 */

const LOAD_ERROR_CODE = 'PASSWORD_STORAGE_UNAVAILABLE';
let keyring = null;
let loadError = null;

function loadKeyring () {
    if (keyring) {
        return keyring;
    }

    if (loadError) {
        throw loadError;
    }

    try {
        keyring = require('@napi-rs/keyring');
    } catch (error) {
        loadError = new Error('Password storage is unavailable - the native module cannot be loaded.\n\n' + describeLoadError(error), { cause: error });
        loadError.code = LOAD_ERROR_CODE;
        throw loadError;
    }

    return keyring;
}

// napi-rs hides the real reasons in error.cause (an array of errors, one per attempted binding)
function collectCauses (error, output = [], depth = 0) {
    if (error === null || typeof error === 'undefined' || depth > 5) {
        return output;
    }

    if (Array.isArray(error)) {
        error.forEach(item => collectCauses(item, output, depth));
        return output;
    }

    let line = error && error.message ? String(error.message) : String(error);

    if (error && error.code) {
        line = '[' + error.code + '] ' + line;
    }

    output.push(line);

    if (error && error.cause) {
        collectCauses(error.cause, output, depth + 1);
    }

    return output;
}

function describeLoadError (error) {
    let causes = collectCauses(error && error.cause);
    let lines = [
        'Module: @napi-rs/keyring',
        'Platform: ' + process.platform + ' / ' + process.arch,
        'Electron: ' + (process.versions.electron || 'n/a') + ', Node.js: ' + process.versions.node,
        'Location: ' + __dirname,
        '',
        'Error: ' + (error && error.message ? error.message : String(error))
    ];

    if (causes.length) {
        lines.push('', 'Details:');
        causes.forEach((cause, index) => lines.push((index + 1) + '. ' + cause));
    }

    return lines.join('\n');
}

/**
 * Tries to load the native module and returns the report of the failure
 *
 * @returns {string} - empty string when the password storage works
 */
function getLoadErrorReport () {
    try {
        loadKeyring();
    } catch (error) {
        return error.message;
    }

    return '';
}

async function getPassword (service, account) {
    let { AsyncEntry } = loadKeyring();
    return new AsyncEntry(service, account).getPassword();
}

async function setPassword (service, account, password) {
    let { AsyncEntry } = loadKeyring();
    return new AsyncEntry(service, account).setPassword(password);
}

async function deletePassword (service, account) {
    let { AsyncEntry } = loadKeyring();
    return new AsyncEntry(service, account).deletePassword();
}

const SECRET_TYPES = [
    'publii',
    'publii-passphrase',
    'publii-git-password',
    'publii-gh-token',
    'publii-gl-token',
    'publii-netlify-id',
    'publii-netlify-token',
    'publii-s3-id',
    'publii-s3-key'
];

async function deleteAllPasswords (account) {
    for (let type of SECRET_TYPES) {
        try {
            await deletePassword(type, account);
        } catch (e) {
            console.log('(!) Cannot remove keychain entry: ' + type);
        }
    }
}

module.exports = {
    getPassword,
    setPassword,
    deletePassword,
    deleteAllPasswords,
    getLoadErrorReport,
    LOAD_ERROR_CODE,
    SECRET_TYPES
};

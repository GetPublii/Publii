/*
 * Synchronous wrapper for image-size 2.x
 *
 * Since 2.0 image-size accepts only buffers and its file reader
 * (image-size/fromFile) is async-only. This helper restores the
 * synchronous sizeOf(filePath) behaviour of 1.x - it reads up to
 * the first 512 KB of the file (the same limit as image-size uses)
 * and detects dimensions from that buffer.
 */

const fs = require('fs');
const { imageSize } = require('image-size');

const MAX_INPUT_SIZE = 512 * 1024;

function sizeOf (filePath) {
    const fd = fs.openSync(filePath, 'r');

    try {
        const { size } = fs.fstatSync(fd);

        if (size <= 0) {
            throw new Error('Empty file');
        }

        const input = new Uint8Array(Math.min(size, MAX_INPUT_SIZE));
        fs.readSync(fd, input, 0, input.length, 0);

        return imageSize(input);
    } finally {
        fs.closeSync(fd);
    }
}

module.exports = sizeOf;

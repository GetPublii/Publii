/*
 * Synchronous wrapper for image-size 2.x
 *
 * Since 2.0 image-size accepts only buffers and its file reader
 * (image-size/fromFile) is async-only. This helper restores the
 * synchronous sizeOf(filePath) behaviour of 1.x - it reads up to
 * the first 512 KB of the file (the same limit as image-size uses)
 * and detects dimensions from that buffer.
 *
 * image-size returns the stored dimensions, while browsers and the
 * thumbnails use the orientation from the metadata (e.g. EXIF), so
 * width and height are swapped for images displayed rotated by 90°.
 */

const fs = require('fs');
const { imageSize } = require('image-size');

const MAX_INPUT_SIZE = 512 * 1024;
// Orientations which swap the image width and height.
const TRANSPOSED_ORIENTATIONS = [5, 6, 7, 8];

function sizeOf (filePath) {
    const fd = fs.openSync(filePath, 'r');

    try {
        const { size } = fs.fstatSync(fd);

        if (size <= 0) {
            throw new Error('Empty file');
        }

        const input = new Uint8Array(Math.min(size, MAX_INPUT_SIZE));
        fs.readSync(fd, input, 0, input.length, 0);

        const dimensions = imageSize(input);

        if (TRANSPOSED_ORIENTATIONS.includes(dimensions.orientation)) {
            return {
                ...dimensions,
                width: dimensions.height,
                height: dimensions.width
            };
        }

        return dimensions;
    } finally {
        fs.closeSync(fd);
    }
}

module.exports = sizeOf;

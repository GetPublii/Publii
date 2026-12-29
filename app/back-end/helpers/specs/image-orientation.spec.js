/*
 * Regression tests for images with the EXIF orientation (issue #2775): the dimensions
 * stored in the content have to match the displayed image, not the raw camera pixels.
 * Works on temporary websites; no user data is touched.
 *
 * Run with the full test suite from the repository root: npm test
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');
const sharp = require('sharp');
const sizeOf = require('../image-size.js');
const Image = require('../../image');
const sharpQueue = require('../sharp-queue');
const napiImageQueue = require('../napi-image-queue');

const appDirectory = path.resolve(__dirname, '../../..');

function upload(application, source, imageType) {
    return new Promise((resolve, reject) => {
        const child = fork(path.join(appDirectory, 'back-end/workers/thumbnails/post-images.js'), [], { silent: true });
        let settled = false;
        let output = '';
        const timeout = setTimeout(() => finish(new Error('Upload timed out: ' + output)), 20000);

        function finish(error, result) {
            if (settled) {
                return;
            }

            settled = true;
            clearTimeout(timeout);
            child.kill();

            if (error) {
                reject(error);
            } else {
                resolve(result);
            }
        }

        child.stdout.on('data', chunk => {
            output += chunk;
        });
        child.stderr.on('data', chunk => {
            output += chunk;
        });
        child.on('error', error => finish(error));
        child.on('exit', (code, signal) => finish(new Error(`Upload exited (${code}/${signal}): ${output}`)));
        child.on('message', message => {
            if (message.type === 'image-copied') {
                child.send({ type: 'start-regenerating' });
            } else if (message.type === 'finished') {
                finish(null, message.result);
            }
        });
        child.send({
            type: 'dependencies',
            appInstance: application,
            imageData: {
                site: 'test-site',
                id: 1,
                path: source,
                imageType,
                imagesOnly: true
            }
        });
    });
}

describe('Images with the EXIF orientation', function () {
    this.timeout(30000);

    let directory;
    let inputDirectory;
    let application;

    beforeEach(function () {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'publii-image-orientation-'));
        inputDirectory = path.join(directory, 'test-site/input');
        const themeDirectory = path.join(inputDirectory, 'themes/test-theme');
        fs.mkdirSync(themeDirectory, { recursive: true });
        fs.mkdirSync(path.join(inputDirectory, 'config'), { recursive: true });
        fs.writeFileSync(path.join(themeDirectory, 'config.json'), JSON.stringify({
            name: 'test-theme',
            files: {
                responsiveImages: {
                    contentImages: {
                        dimensions: {
                            small: { width: 60, height: 'auto', crop: false },
                            large: { width: 240, height: 'auto', crop: false }
                        }
                    },
                    galleryImages: {
                        dimensions: { thumbnail: { width: 60, height: 'auto', crop: false } }
                    }
                }
            }
        }));
        saveConfig(false);
        application = {
            appDir: appDirectory,
            sitesDir: directory,
            appConfig: { resizeEngine: 'sharp' }
        };
    });

    afterEach(function () {
        sharpQueue.shutdown();
        napiImageQueue.shutdown();
        fs.rmSync(directory, { recursive: true, force: true });
    });

    function saveConfig(forceWebp) {
        fs.writeFileSync(path.join(inputDirectory, 'config/site.config.json'), JSON.stringify({
            theme: 'test-theme',
            advanced: {
                responsiveImages: true,
                forceWebp,
                imagesQuality: 75,
                alphaQuality: 100
            }
        }));
    }

    // Raw pixels are always 120x80; only the orientation tag differs.
    async function createPhoto(orientation) {
        const filePath = path.join(directory, `photo-${orientation || 'none'}.jpg`);
        let photo = sharp({
            create: { width: 120, height: 80, channels: 3, background: { r: 30, g: 100, b: 180 } }
        }).jpeg();

        if (orientation) {
            photo = photo.withMetadata({ orientation });
        }

        await photo.toFile(filePath);

        return filePath;
    }

    it('returns the displayed dimensions for every orientation', async function () {
        for (const orientation of [null, 1, 2, 3, 4, 5, 6, 7, 8]) {
            const dimensions = sizeOf(await createPhoto(orientation));
            const expected = orientation >= 5 ? [80, 120] : [120, 80];

            assert.deepEqual([dimensions.width, dimensions.height], expected, 'orientation: ' + orientation);
            assert.equal(dimensions.type, 'jpg');
        }
    });

    for (const imageType of ['contentImages', 'galleryImages']) {
        it(`stores the displayed dimensions of uploaded ${imageType}`, async function () {
            for (const [orientation, size, thumbnail] of [[1, [120, 80], [60, 40]], [6, [80, 120], [60, 90]]]) {
                const source = await createPhoto(orientation);
                const result = await upload(application, source, imageType);

                assert.equal(result.error, undefined);
                assert.deepEqual(result.baseImage.size, size);
                assert.deepEqual([result.thumbnailDimensions.width, result.thumbnailDimensions.height], thumbnail);
                // The original has to stay untouched, including its orientation.
                assert.deepEqual(fs.readFileSync(result.baseImage.newPath), fs.readFileSync(source));
            }
        });
    }

    for (const engine of ['sharp', 'jimp', 'napi']) {
        for (const forceWebp of [false, true]) {
            it(`${engine}: fits rotated photos to the displayed width (forceWebp=${forceWebp})`, async function () {
                application.appConfig.resizeEngine = engine;
                saveConfig(forceWebp);
                const originalPath = path.join(inputDirectory, 'media/posts/1/photo.jpg');
                fs.mkdirSync(path.join(path.dirname(originalPath), 'responsive'), { recursive: true });
                fs.copyFileSync(await createPhoto(6), originalPath);
                const image = new Image(application, {
                    id: 1,
                    site: 'test-site',
                    path: originalPath,
                    imageType: 'contentImages'
                });
                const results = await Promise.all(image.createResponsiveImages(originalPath));

                for (const [index, size] of [[60, 90], [80, 120]].entries()) {
                    assert.equal(typeof results[index], 'string', JSON.stringify(results[index]));
                    const metadata = await sharp(results[index]).metadata();

                    assert.equal(metadata.format, forceWebp ? 'webp' : 'jpeg');
                    assert.deepEqual([metadata.width, metadata.height], size);
                    // The rotation is already in the pixels, so it must not be applied again.
                    assert.ok([undefined, 1].includes(metadata.orientation));
                }
            });
        }
    }
});

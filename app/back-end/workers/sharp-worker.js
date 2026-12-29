/*
 * Isolated sharp subprocess.
 */

const fs = require('fs');
const os = require('os');

let sharp = null;

try {
    sharp = require('sharp');

    if (os.platform() === 'linux') {
        sharp.concurrency(1);
    }
} catch (err) {
    process.send({ type: 'engine-unavailable', error: err && err.message });
    setTimeout(() => process.exit(1), 100);
}

function writeBuffer(destinationPath, buffer) {
    return new Promise((resolve, reject) => {
        let wstream = fs.createWriteStream(destinationPath);
        wstream.on('error', reject);
        wstream.on('finish', resolve);
        wstream.write(buffer);
        wstream.end();
    });
}

async function validateImage(job) {
    const pipeline = sharp(job.originalPath, { failOn: 'error' });
    const metadata = await pipeline.metadata();
    const format = metadata.format === 'heif' && metadata.compression === 'av1'
        ? 'avif'
        : metadata.format;

    if (format !== job.expectedFormat || !(metadata.width > 0) || !(metadata.height > 0)) {
        throw new Error('Invalid image contents');
    }

    await pipeline.stats();
}

function runJob(job) {
    if (job.operation === 'validate-image') {
        return validateImage(job);
    }

    const {
        originalPath,
        destinationPath,
        format,
        width,
        height,
        crop,
        imagesQuality,
        alphaQuality,
        webpLossless,
        avifLossless,
        avifEffort
    } = job;

    let resizeOptions = {
        fit: 'inside', 
        withoutEnlargement: true, 
        fastShrinkOnLoad: false 
    };

    if (crop) {
        resizeOptions = { 
            withoutEnlargement: true, 
            fastShrinkOnLoad: false
        };
    }

    // The requested size refers to the displayed image, so the EXIF orientation
    // has to be applied before resizing for every output format.
    let pipeline = sharp(originalPath)
        .autoOrient()
        .withMetadata()
        .resize(width, height, resizeOptions);

    if (format === 'webp') {
        let webpConfig = webpLossless
            ? { lossless: true }
            : { quality: imagesQuality, alphaQuality: alphaQuality };
        pipeline = pipeline.webp(webpConfig);
    } else if (format === 'jpeg') {
        pipeline = pipeline.jpeg({ quality: imagesQuality });
    } else if (format === 'avif') {
        pipeline = pipeline.avif(avifLossless
            ? { lossless: true, effort: avifEffort }
            : { quality: imagesQuality, effort: avifEffort });
    }

    return pipeline.toBuffer().then(buffer => writeBuffer(destinationPath, buffer));
}

process.on('message', function (msg) {
    if (!msg || msg.type !== 'job') {
        return;
    }

    if (!sharp) {
        process.send({
            type: 'job-result',
            id: msg.id,
            success: false,
            error: 'sharp-unavailable',
            code: 'ENGINE_UNAVAILABLE'
        });
        return;
    }

    runJob(msg.job)
        .then(() => {
            process.send({ type: 'job-result', id: msg.id, success: true, destinationPath: msg.job.destinationPath });
        })
        .catch(err => {
            process.send({ type: 'job-result', id: msg.id, success: false, error: err && err.message });
        });
});

process.on('uncaughtException', function (err) {
    try {
        process.send({ type: 'fatal', error: err && err.message });
    } catch (_) {}
    setTimeout(() => process.exit(1), 50);
});

process.on('disconnect', () => process.exit(0));

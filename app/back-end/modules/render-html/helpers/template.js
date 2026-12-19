// Necessary packages
const fs = require('fs-extra');
const path = require('path');
const FileHelper = require('./../../../helpers/file.js');
const Utils = require('./../../../helpers/utils.js');

/*
 * html-minifier 5.x is ESM-only and its minify() is async,
 * so it is loaded lazily via dynamic import (once per process)
 */
let minifyHTMLPromise = null;

function loadMinifyHTML () {
    if (!minifyHTMLPromise) {
        minifyHTMLPromise = import('html-minifier').then(module => module.minify);
    }

    return minifyHTMLPromise;
}

/*
 * Class used to load Theme files as a Handlebar templates
 */
class TemplateHelper {
    /*
     * Constructor retrieves necessary paths
     */
    constructor(themeDir, outputDir, siteConfig) {
        this.themeDir = themeDir;
        this.outputDir = outputDir;
        this.siteConfig = siteConfig;
        this.themeConfig = this.loadThemeConfig();
        this.loadedTemplates = {};
        this.loadedPartialTemplates = {};
        // Queue of HTML files waiting for the async compression - see writeHTMLFile()
        this.pendingWrites = Promise.resolve();
        this.pendingWriteErrors = [];
        // Latest queue entry of every HTML file waiting for the compression
        this.queuedHTMLFiles = new Map();
    }

    /*
     * Loads theme configuration object
     */
    loadThemeConfig() {
        // Load theme's config file
        let themeConfig = Utils.loadThemeConfig(this.themeDir);

        // Load default config file
        let defaultConfigPath = path.join(__dirname, '..', '..', '..', '..', 'default-files', 'theme-files', 'config.json');
        let defaultConfig = JSON.parse(FileHelper.readFileSync(defaultConfigPath, 'utf8'));

        // Return merged config
        return Utils.mergeObjects(defaultConfig, themeConfig);
    }

    /*
     * Loads a specific HBS file
     */
    loadTemplate(fileName) {
        let filePath = path.join(this.themeDir, fileName);
        let overrideFilePath = Utils.fileIsOverrided(this.themeDir, filePath);

        if (overrideFilePath) {
            filePath = overrideFilePath;
        }

        if (Utils.fileExists(filePath)) {
            if (this.loadedTemplates[filePath]) {
                return this.loadedTemplates[filePath];
            }

            this.loadedTemplates[filePath] = FileHelper.readFileSync(filePath, 'utf8');
            return this.loadedTemplates[filePath];
        }

        return false;
    }

    /*
     * Loads a specific partial HBS file
     */
    loadPartialTemplate(fileName) {
        let filePath = path.join(this.themeDir, this.themeConfig.files.partialsPath, fileName);
        let overrideFilePath = Utils.fileIsOverrided(this.themeDir, filePath);

        if(overrideFilePath) {
            filePath = overrideFilePath;
        }

        if (Utils.fileExists(filePath)) {
            if (this.loadedPartialTemplates[filePath]) {
                return this.loadedPartialTemplates[filePath];
            }

            this.loadedPartialTemplates[filePath] = FileHelper.readFileSync(filePath, 'utf8');
            return this.loadedPartialTemplates[filePath];
        }

        return false;
    }

    /*
     * Save a compiled Handlebars template under
     * a specified filename
     */
    saveOutputFile(fileName, content) {
        let filePath = path.join(this.outputDir, fileName);
        fs.ensureDirSync(path.parse(filePath).dir);

        if(path.parse(filePath).ext !== '.xml' && path.parse(filePath).ext !== '.json') {
            this.writeHTMLFile(filePath, content);
            return;
        }

        fs.writeFileSync(filePath, content, 'utf8');
    }

    saveOutputPostFile (postSlug, content) {
        let suffix = '.html';
        let baseDir = this.outputDir;

        if (this.siteConfig.advanced.urls.postsPrefix) {
            baseDir += '/' + this.siteConfig.advanced.urls.postsPrefix;
        }

        if (this.siteConfig.advanced.urls.cleanUrls) {
            suffix = '/index.html';
        }

        let filePath = path.join(baseDir, postSlug + suffix);

        if (this.siteConfig.advanced.urls.cleanUrls) {
            let dirPath = path.join(baseDir, postSlug);
            fs.ensureDirSync(dirPath);
        }

        this.writeHTMLFile(filePath, content);
    }

    saveOutputHomePaginationFile(pageNumber, content) {
        let baseDir = this.outputDir;

        if (this.siteConfig.advanced.urls.postsPrefix) {
            baseDir += '/' + this.siteConfig.advanced.urls.postsPrefix;
        }

        let filePath = path.join(baseDir, this.siteConfig.advanced.urls.pageName, pageNumber.toString(), 'index.html');
        let pageDirPath = path.join(baseDir, this.siteConfig.advanced.urls.pageName);
        let dirPath = path.join(pageDirPath, pageNumber.toString());

        // Create page directory if not exists
        fs.ensureDirSync(pageDirPath);
        // Create dir for specific page
        fs.ensureDirSync(dirPath);
        // Create index.html file in the created dir
        this.writeHTMLFile(filePath, content);
    }

    saveOutputPageFile (pageID, pageSlug, content, renderer) {
        let suffix = '.html';
        let parentItems = renderer.cachedItems.pagesStructureHierarchy[pageID];
        
        if (this.siteConfig.advanced.urls.cleanUrls) {
            suffix = '/index.html';
        }

        // If page is set as frontpage - render it in the root directory
        if (this.siteConfig.advanced.usePageAsFrontpage && this.siteConfig.advanced.pageAsFrontpage === pageID) {
            let filePath = path.join(this.outputDir, 'index.html');
            this.writeHTMLFile(filePath, content);
            return;
        }

        if (parentItems && parentItems.length) {
            let slugs = [];

            for (let i = 0; i < parentItems.length; i++) {
                if (renderer.cachedItems.pages[parentItems[i]]) {
                    slugs.push(renderer.cachedItems.pages[parentItems[i]].slug);
                }
            }

            slugs.push(pageSlug);
            pageSlug = slugs.join('/');
        }

        let filePath = path.join(this.outputDir, pageSlug + suffix);

        if (this.siteConfig.advanced.urls.cleanUrls) {
            let dirPath = path.join(this.outputDir, pageSlug);
            fs.ensureDirSync(dirPath);
        }

        this.writeHTMLFile(filePath, content);
    }

    /*
     * Save a compiled Handlebars template for tags list
     */
    saveOutputTagsListFile(content) {
        let usePostsPrefix = this.siteConfig.advanced.urls.postsPrefix && this.siteConfig.advanced.urls.tagsPrefixAfterPostsPrefix;
        let postsPrefix = this.siteConfig.advanced.urls.postsPrefix;
        let baseDir = usePostsPrefix ? path.join(this.outputDir, postsPrefix) : this.outputDir;
        let tagsPrefix = this.siteConfig.advanced.urls.tagsPrefix;
        let filePath = path.join(baseDir, tagsPrefix, 'index.html');
        let dirPath = path.join(baseDir, tagsPrefix);
        fs.ensureDirSync(dirPath);
        this.writeHTMLFile(filePath, content);
    }
    
    /*
     * Save a compiled Handlebars template under
     * a specified tag filename
     */
    saveOutputTagFile(tagSlug, content, isTagPreview = false) {
        let usePostsPrefix = this.siteConfig.advanced.urls.postsPrefix && this.siteConfig.advanced.urls.tagsPrefixAfterPostsPrefix;
        let postsPrefix = this.siteConfig.advanced.urls.postsPrefix;
        let baseDir = usePostsPrefix ? path.join(this.outputDir, postsPrefix) : this.outputDir;
        let filePath = path.join(baseDir, tagSlug, 'index.html');
        let dirPath = path.join(baseDir, tagSlug);
        let tagsPath = usePostsPrefix ? baseDir : false;
        let tagsPrefix = this.siteConfig.advanced.urls.tagsPrefix;

        if (isTagPreview) {
            filePath = path.join(this.outputDir, 'preview.html');
            this.writeHTMLFile(filePath, content);
            return;
        } else if (tagsPrefix) {
            filePath = path.join(baseDir, tagsPrefix, tagSlug, 'index.html');
            dirPath = path.join(baseDir, tagsPrefix, tagSlug);
            tagsPath = path.join(baseDir, tagsPrefix);
        }

        if (tagsPath && !Utils.dirExists(tagsPath)) {
            fs.ensureDirSync(tagsPath);
        }

        fs.ensureDirSync(dirPath);
        this.writeHTMLFile(filePath, content);
    }

    saveOutputTagPaginationFile(tagSlug, pageNumber, content) {
        let usePostsPrefix = this.siteConfig.advanced.urls.postsPrefix && this.siteConfig.advanced.urls.tagsPrefixAfterPostsPrefix;
        let postsPrefix = this.siteConfig.advanced.urls.postsPrefix;
        let baseDir = usePostsPrefix ? path.join(this.outputDir, postsPrefix) : this.outputDir;
        let pageName = this.siteConfig.advanced.urls.pageName;
        let filePath = path.join(baseDir, tagSlug, pageName, pageNumber.toString(), 'index.html');
        let pageDirPath = path.join(baseDir, tagSlug, pageName);
        let dirPath = path.join(pageDirPath, pageNumber.toString());
        let tagsPath = usePostsPrefix ? baseDir : false;
        let tagsPrefix = this.siteConfig.advanced.urls.tagsPrefix;

        if (tagsPrefix) {
            filePath = path.join(baseDir, tagsPrefix, tagSlug, pageName, pageNumber.toString(), 'index.html');
            pageDirPath = path.join(baseDir, tagsPrefix, tagSlug, pageName);
            dirPath = path.join(pageDirPath, pageNumber.toString());
            tagsPath = path.join(baseDir, tagsPrefix);
        }

        if (tagsPath && !Utils.dirExists(tagsPath)) {
            fs.ensureDirSync(tagsPath);
        }

        // Create page directory if not exists
        if(!Utils.dirExists(pageDirPath)) {
            fs.ensureDirSync(pageDirPath);
        }

        // Create dir for specific page
        if(!Utils.dirExists(dirPath)) {
            fs.ensureDirSync(dirPath);
        }

        // Create index.html file in the created dir
        this.writeHTMLFile(filePath, content);
    }

    /*
     * Save a compiled Handlebars template under
     * a specified author filename
     */
    saveOutputAuthorFile(authorSlug, content, isAuthorPreview = false) {
        let usePostsPrefix = this.siteConfig.advanced.urls.postsPrefix && this.siteConfig.advanced.urls.authorsPrefixAfterPostsPrefix;
        let postsPrefix = this.siteConfig.advanced.urls.postsPrefix;
        let baseDir = usePostsPrefix ? path.join(this.outputDir, postsPrefix) : this.outputDir;
        let filePath = path.join(baseDir, this.siteConfig.advanced.urls.authorsPrefix, authorSlug, 'index.html');
        let dirPath = path.join(baseDir, this.siteConfig.advanced.urls.authorsPrefix, authorSlug);
        
        if (isAuthorPreview) {
            filePath = path.join(this.outputDir, 'preview.html');
            this.writeHTMLFile(filePath, content);
            return;
        }

        fs.ensureDirSync(dirPath);
        this.writeHTMLFile(filePath, content);
    }

    saveOutputAuthorPaginationFile(authorSlug, pageNumber, content) {
        let usePostsPrefix = this.siteConfig.advanced.urls.postsPrefix && this.siteConfig.advanced.urls.authorsPrefixAfterPostsPrefix;
        let postsPrefix = this.siteConfig.advanced.urls.postsPrefix;
        let baseDir = usePostsPrefix ? path.join(this.outputDir, postsPrefix) : this.outputDir;
        let filePath = path.join(baseDir, this.siteConfig.advanced.urls.authorsPrefix, authorSlug, this.siteConfig.advanced.urls.pageName, pageNumber.toString(), 'index.html');
        let pageDirPath = path.join(baseDir, this.siteConfig.advanced.urls.authorsPrefix, authorSlug, this.siteConfig.advanced.urls.pageName);
        let dirPath = path.join(pageDirPath, pageNumber.toString());

        // Create page directory if not exists
        fs.ensureDirSync(pageDirPath);
        // Create dir for specific page
        fs.ensureDirSync(dirPath);
        // Create index.html file in the created dir
        this.writeHTMLFile(filePath, content);
    }

    /*
     * Writes the output HTML file. The file is always written immediately, so it exists
     * on the disk as soon as this method returns. With compression enabled the file is
     * additionally queued for the compression (the minifier is async), and the caller
     * has to await flushPendingWrites() before the final (compressed) files are used.
     * Directories must be created by the caller before this method is called.
     */
    writeHTMLFile(filePath, content) {
        fs.writeFileSync(filePath, content, 'utf8');

        if (this.siteConfig.advanced.htmlCompression) {
            this.queueHTMLCompression(filePath);
        }
    }

    /*
     * Queues the HTML file for the compression - the queue is processed sequentially:
     * the file is read, compressed and overwritten.
     * Only the path is queued - queueing the content would keep the HTML of all files
     * rendered in the given step in the memory until the queue is flushed.
     */
    queueHTMLCompression(filePath) {
        // When a file is written more than once, only its latest queue entry compresses it
        let queueEntry = {};
        this.queuedHTMLFiles.set(filePath, queueEntry);

        this.pendingWrites = this.pendingWrites.then(async () => {
            if (this.queuedHTMLFiles.get(filePath) !== queueEntry) {
                return;
            }

            let html = FileHelper.readFileSync(filePath, 'utf8');
            let compressedHTML = await this.compressHTML(html);

            // The file has been written again during the compression - leave it to the newer queue entry
            if (this.queuedHTMLFiles.get(filePath) !== queueEntry) {
                return;
            }

            this.queuedHTMLFiles.delete(filePath);

            if (compressedHTML !== html) {
                fs.writeFileSync(filePath, compressedHTML, 'utf8');
            }
        }).catch(e => {
            // Collected and re-thrown in flushPendingWrites() - the queue itself never rejects
            this.pendingWriteErrors.push(e);
        });
    }

    /*
     * Waits until all queued HTML files are compressed.
     * Re-throws the first error (if any occurred)
     */
    async flushPendingWrites() {
        if (!this.pendingWrites) {
            return;
        }

        await this.pendingWrites;

        if (this.pendingWriteErrors.length) {
            let error = this.pendingWriteErrors[0];
            this.pendingWriteErrors = [];
            throw error;
        }
    }

    /*
     * Compress the output HTML if necessary
     */
    async compressHTML(content) {
        if(!this.siteConfig.advanced.htmlCompression) {
            return content;
        }

        try {
            let minifyHTML = await loadMinifyHTML();

            return await minifyHTML(content, {
                collapseWhitespace: true,
                removeComments: !!this.siteConfig.advanced.htmlCompressionRemoveComments,
                removeEmptyAttributes: true
            });
        } catch(e) {
            // Return original content without compression and log an error message
            // @LOGTHIS
            console.log('A HTML parsing error occurred during the compression - uncompressed HTML returned. Error details: ' + (e && e.message ? e.message : e));
            return content;
        }
    }

    /*
     * Loads user partials from the theme
     */
    getUserPartials(requiredPartials, optionalPartials) {
        let userPartials = [];
        let partialsPath = path.join(this.themeDir, this.themeConfig.files.partialsPath);
        let overridedPartialsPath = path.join(this.themeDir.replace(/[\\\/]{1,1}$/, '') + '-override', this.themeConfig.files.partialsPath);
        let filesAndDirs = false;
        let overridedFilesAndDirs = false;

        if(Utils.dirExists(partialsPath)) {
            filesAndDirs = this.getHbsFilesRecursively(partialsPath);
            filesAndDirs = filesAndDirs.map(file => file.replace(partialsPath + '/', '').replace(partialsPath + '\\', ''));
        }

        if(Utils.dirExists(overridedPartialsPath)) {
            overridedFilesAndDirs = this.getHbsFilesRecursively(overridedPartialsPath);
            overridedFilesAndDirs = overridedFilesAndDirs.map(file => file.replace(overridedPartialsPath + '/', '').replace(overridedPartialsPath + '\\', ''));
        }

        if (!filesAndDirs.length && !overridedFilesAndDirs.length) {
            return userPartials;
        }

        for (let i = 0; i < filesAndDirs.length; i++) {
            if (filesAndDirs[i].substr(-4) !== '.hbs') {
                continue;
            }

            let partialFile = filesAndDirs[i].replace('.hbs', '');

            if(
                requiredPartials.indexOf(partialFile) === -1 &&
                optionalPartials.indexOf(partialFile) === -1
            ) {
                userPartials.push(partialFile);
            }
        }

        for (let i = 0; i < overridedFilesAndDirs.length; i++) {
            if (overridedFilesAndDirs[i].substr(-4) !== '.hbs') {
                continue;
            }

            let partialFile = overridedFilesAndDirs[i].replace('.hbs', '');

            if(
                requiredPartials.indexOf(partialFile) === -1 &&
                optionalPartials.indexOf(partialFile) === -1
            ) {
                userPartials.push(partialFile);
            }
        }

        // Fix for Windows
        userPartials = userPartials.map(partial => partial.replace(/\\/gmi, '/'));
        return userPartials;
    }

    getHbsFilesRecursively (dir) {
        let results = [];
        let list = fs.readdirSync(dir);
      
        list.forEach(file => {
            let filePath = path.join(dir, file);
            let stat = fs.statSync(filePath);
        
            if (stat.isDirectory()) {
                results = results.concat(this.getHbsFilesRecursively(filePath));
            } else {
                if (path.extname(file) === '.hbs') {
                    results.push(filePath);
                }
            }
        });

        return results;
    }
}

module.exports = TemplateHelper;

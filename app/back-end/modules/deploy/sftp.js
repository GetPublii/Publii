/*
 * Class used to upload files to the SFTP server
 */

const fs = require('fs-extra');
const path = require('path');
const FileHelper = require('./../../helpers/file.js');
const sftpClient = require('ssh2-sftp-client');
const passwordSafeStorage = require('./../../helpers/password-storage.js');
const slug = require('./../../helpers/slug');
const normalizePath = require('normalize-path');

class SFTP {
    constructor(deploymentInstance = false) {
        this.deployment = deploymentInstance;
        this.connection = false;
    }

    async initConnection() {
        let waitForTimeout = true;
        let ftpPassword = this.deployment.siteConfig.deployment.password;
        let passphrase = this.deployment.siteConfig.deployment.passphrase;
        let account = slug(this.deployment.siteConfig.name);
        this.connection = new sftpClient();

        if (this.deployment.siteConfig.uuid) {
            account = this.deployment.siteConfig.uuid;
        }

        if(ftpPassword === 'publii ' + account) {
            ftpPassword = await passwordSafeStorage.getPassword('publii', account);
        }

        if(passphrase === 'publii-passphrase ' + account) {
            passphrase = await passwordSafeStorage.getPassword('publii-passphrase', account);
        }

        let connectionSettings = {
            host: this.deployment.siteConfig.deployment.server,
            port: this.deployment.siteConfig.deployment.port,
            username: this.deployment.siteConfig.deployment.username
        };

        if(this.deployment.siteConfig.deployment.protocol === 'sftp') {
            connectionSettings.password = ftpPassword;
        } else {
            let keyPath = this.deployment.siteConfig.deployment.sftpkey;

            if(passphrase !== '') {
                connectionSettings.passphrase = passphrase;
            }

            connectionSettings.privateKey = FileHelper.readFileSync(keyPath);
        }

        process.send({
            type: 'web-contents',
            message: 'app-uploading-progress',
            value: {
                progress: 6,
                message: {
                    translation: 'sync.preparingFiles'
                },
                operations: false
            }
        });

        this.deployment.setInput();
        this.deployment.setOutput();
        this.deployment.prepareLocalFilesList();

        process.send({
            type: 'web-contents',
            message: 'app-uploading-progress',
            value: {
                progress: 7,
                operations: false
            }
        });

        process.send({
            type: 'web-contents',
            message: 'app-connection-in-progress'
        });

        this.connection.connect(connectionSettings).then(async () => {
            waitForTimeout = false;

            process.send({
                type: 'web-contents',
                message: 'app-connection-success'
            });

            this.deployment.outputDir = await this.resolveRemoteDir(this.connection, this.deployment.outputDir);
            console.log(`[${ new Date().toUTCString() }] Remote directory: ${this.deployment.outputDir}`);
            this.downloadFilesList();
        }).catch(err => {
            console.log(`[${ new Date().toUTCString() }] ERR (1): ${err}`);
            this.connection.end().catch(err => console.log('SFTP session end error'));

            process.send({
                type: 'web-contents',
                message: 'app-connection-error'
            });

            setTimeout(function () {
                process.kill(process.pid, 'SIGTERM');
            }, 1000);
        });

        setTimeout(() => {
            if(waitForTimeout === true) {
                this.connection.end().catch(err => console.log('SFTP session end error'));

                process.send({
                    type: 'web-contents',
                    message: 'app-connection-error'
                });

                setTimeout(function () {
                    process.kill(process.pid, 'SIGTERM');
                }, 1000);
            }
        }, 15000);
    }

    /**
     * Resolves the configured remote path to an absolute path.
     *
     * Local file paths of nested files start with a slash (e.g. "/assets/css/main.css"),
     * so an empty or relative remote path would make them absolute and point them
     * to the server root. Relative paths (and "~") are resolved against the directory
     * the SFTP session starts in (usually the user's home directory) - the same way
     * as other SFTP clients do it.
     */
    async resolveRemoteDir(client, configuredPath) {
        let remotePath = typeof configuredPath === 'string' ? configuredPath : '';

        if (remotePath.indexOf('/') === 0) {
            return remotePath;
        }

        try {
            let homeDir = await client.realPath('.');

            if (remotePath === '~') {
                return homeDir;
            }

            if (remotePath.indexOf('~/') === 0) {
                remotePath = remotePath.substr(2);
            }

            return path.posix.join(homeDir, remotePath);
        } catch (err) {
            // Fallback to the previous behaviour - let the server resolve the path
            console.log(`[${ new Date().toUTCString() }] Unable to resolve remote directory: ${err}`);
            return remotePath;
        }
    }

    downloadFilesList() {
        this.connection.get(
            normalizePath(path.join(this.deployment.outputDir, 'files.publii.json'))
        ).then((stream) => {
            console.log(`[${ new Date().toUTCString() }] <- files.publii.json`);

            process.send({
                type: 'web-contents',
                message: 'app-uploading-progress',
                value: {
                    progress: 8,
                    operations: false
                }
            });

            this.deployment.checkLocalListWithRemoteList(stream);
        }).catch(err => {
            console.log(`[${ new Date().toUTCString() }] ERR (2): ${err} (${err.stack}) [<- files.publii.json]`);
            
            try {
                this.deployment.compareFilesList(false);
            } catch (err) {
                console.log(`[${ new Date().toUTCString() }] ERR (3): ${err} (${err.stack}) [<- files.publii.json]`);
            }
        });
    }

    uploadNewFileList() {
        let self = this;

        process.send({
            type: 'web-contents',
            message: 'app-uploading-progress',
            value: {
                progress: 99,
                operations: [self.deployment.currentOperationNumber, self.deployment.operationsCounter]
            }
        });

        this.connection.put(
            normalizePath(path.join(self.deployment.inputDir, 'files.publii.json')),
            normalizePath(path.join(self.deployment.outputDir, 'files.publii.json')),
        ).then(() => {
            this.connection.chmod(normalizePath(path.join(this.deployment.outputDir, 'files.publii.json')), 0o644).then(() => {
                console.log(`[${ new Date().toUTCString() }] -> files.publii.json`);
                this.connection.end().catch(err => console.log('SFTP session end error'));

                process.send({
                    type: 'web-contents',
                    message: 'app-uploading-progress',
                    value: {
                        progress: 100,
                        operations: false
                    }
                });

                process.send({
                    type: 'sender',
                    message: 'app-deploy-uploaded',
                    value: {
                        status: true
                    }
                });

                setTimeout(function () {
                    process.kill(process.pid, 'SIGTERM');
                }, 1000);
            }).catch(err => {
                this.connection.end().catch(err => console.log('SFTP session end error'));
                console.log(`[${ new Date().toUTCString() }] ${err}`);

                setTimeout(function () {
                    process.kill(process.pid, 'SIGTERM');
                }, 1000);
            });
        }).catch(err => {
            this.connection.end().catch(err => console.log('SFTP session end error'));
            console.log(`[${ new Date().toUTCString() }] ${err}`);

            setTimeout(function () {
                process.kill(process.pid, 'SIGTERM');
            }, 1000);
        });
    }

    uploadFile(input, output) {
        this.connection.put(input, output).then(() => {
            this.connection.chmod(output, 0o644).then(() => {
                this.deployment.currentOperationNumber++;
                console.log(`[${ new Date().toUTCString() }] UPL ${input} -> ${output}`);
                this.deployment.progressOfUploading += this.deployment.progressPerFile;

                process.send({
                    type: 'web-contents',
                    message: 'app-uploading-progress',
                    value: {
                        progress: 8 + Math.floor(this.deployment.progressOfUploading),
                        operations: [
                            this.deployment.currentOperationNumber, 
                            this.deployment.operationsCounter
                        ]
                    }
                });

                this.deployment.uploadFile();
            }).catch(err => {
                console.log(`[${ new Date().toUTCString() }] ERROR UPLOAD FILE: ${normalizePath(input)}`);
                console.log(`[${ new Date().toUTCString() }] ${err}`);
                this.deployment.uploadFile();
            });
        }).catch(err => {
            console.log(`[${ new Date().toUTCString() }] ERROR UPLOAD FILE: ${normalizePath(input)}`);
            console.log(`[${ new Date().toUTCString() }] ${err}`);
            this.deployment.uploadFile();
        });
    }

    uploadDirectory(input, output) {
        this.connection.mkdir(output, true).then(() => {
            this.connection.chmod(output, 0o755).then(() => {
                this.deployment.currentOperationNumber++;
                console.log(`[${ new Date().toUTCString() }] UPL ${input} -> ${output}`);
                this.deployment.progressOfUploading += this.deployment.progressPerFile;

                process.send({
                    type: 'web-contents',
                    message: 'app-uploading-progress',
                    value: {
                        progress: 8 + Math.floor(this.deployment.progressOfUploading),
                        operations: [this.deployment.currentOperationNumber, this.deployment.operationsCounter]
                    }
                });

                this.deployment.uploadFile();
            }).catch(err => {
                this.deployment.currentOperationNumber++;
                console.log(`[${ new Date().toUTCString() }] ERROR UPLOAD DIR: ${output}`);
                console.log(`[${ new Date().toUTCString() }] ${err}`);
    
                this.deployment.progressOfUploading += this.deployment.progressPerFile;
                process.send({
                    type: 'web-contents',
                    message: 'app-uploading-progress',
                    value: {
                        progress: 8 + Math.floor(this.deployment.progressOfUploading),
                        operations: [
                            this.deployment.currentOperationNumber, 
                            this.deployment.operationsCounter
                        ]
                    }
                });
    
                this.deployment.uploadFile();
            });
        }).catch(err => {
            this.deployment.currentOperationNumber++;
            console.log(`[${ new Date().toUTCString() }] ERROR UPLOAD DIR: ${output}`);
            console.log(`[${ new Date().toUTCString() }] ${err}`);

            this.deployment.progressOfUploading += this.deployment.progressPerFile;
            process.send({
                type: 'web-contents',
                message: 'app-uploading-progress',
                value: {
                    progress: 8 + Math.floor(this.deployment.progressOfUploading),
                    operations: [
                        this.deployment.currentOperationNumber, 
                        this.deployment.operationsCounter
                    ]
                }
            });

            this.deployment.uploadFile();
        });
    }

    removeFile(input) {
        let self = this;

        this.connection.delete(input).then(function (result) {
            self.deployment.currentOperationNumber++;
            console.log(`[${ new Date().toUTCString() }] DEL ${input}`);
            self.deployment.progressOfDeleting += self.deployment.progressPerFile;

            process.send({
                type: 'web-contents',
                message: 'app-uploading-progress',
                value: {
                    progress: 8 + Math.floor(self.deployment.progressOfDeleting),
                    operations: [self.deployment.currentOperationNumber, self.deployment.operationsCounter]
                }
            });

            self.deployment.removeFile();
        }).catch(err => {
            console.log(`[${ new Date().toUTCString() }] ERROR REMOVE FILE: ${input}`);
            console.log(`[${ new Date().toUTCString() }] ${err}`);
            self.deployment.removeFile();
        });
    }

    removeDirectory(input) {
        let self = this;

        this.connection.rmdir(input, true).then(function (result) {
            self.deployment.currentOperationNumber++;
            console.log(`[${ new Date().toUTCString() }] DEL ${input}`);
            self.deployment.progressOfDeleting += self.deployment.progressPerFile;

            process.send({
                type: 'web-contents',
                message: 'app-uploading-progress',
                value: {
                    progress: 8 + Math.floor(self.deployment.progressOfDeleting),
                    operations: [self.deployment.currentOperationNumber, self.deployment.operationsCounter]
                }
            });

            self.deployment.removeFile();
        }).catch(err => {
            console.log(`[${ new Date().toUTCString() }] ERROR REMOVE DIR ${input}`);
            console.log(`[${ new Date().toUTCString() }] ${err}`);
            self.deployment.removeFile();
        });
    }

    async testConnection(app, deploymentConfig, siteName, uuid, sender) {
        let client = new sftpClient();
        let waitForTimeout = true;
        let ftpPassword = deploymentConfig.password;
        let passphrase = deploymentConfig.passphrase;
        let account = slug(siteName);

        // Credentials of websites with UUID are stored under that UUID - the same as in the other protocols
        if (uuid) {
            account = uuid;
        }

        if(ftpPassword === 'publii ' + account) {
            ftpPassword = await passwordSafeStorage.getPassword('publii', account);
        }

        if(passphrase === 'publii-passphrase ' + account) {
            passphrase = await passwordSafeStorage.getPassword('publii-passphrase', account);
        }

        let connectionSettings = {
            host: deploymentConfig.server,
            port: deploymentConfig.port,
            username: deploymentConfig.username
        };

        if(deploymentConfig.protocol === 'sftp') {
            connectionSettings.password = ftpPassword;
        } else {
            let keyPath = deploymentConfig.sftpkey;

            if(passphrase !== '') {
                connectionSettings.passphrase = passphrase;
            }

            connectionSettings.privateKey = FileHelper.readFileSync(keyPath);
        }

        let testFilePath = normalizePath(path.join(app.sitesDir, siteName, 'input', 'publii.test'));
        let timedOut = false;

        let timeoutHandler = setTimeout(function() {
            if(waitForTimeout === true) {
                timedOut = true;
                client.end().catch(err => console.log('SFTP session end error'));
                sender.send('app-deploy-test-error');
            }
        }, 15000);

        try {
            await client.connect(connectionSettings);
        } catch (err) {
            console.log(`[${ new Date().toUTCString() }] ${err}`);

            if (waitForTimeout) {
                waitForTimeout = false;
                clearTimeout(timeoutHandler);
                client.end().catch(err => console.log('SFTP session end error'));
                sender.send('app-deploy-test-error');
            }

            return;
        }

        if (timedOut) {
            client.end().catch(err => console.log('SFTP session end error'));
            return;
        }

        waitForTimeout = false;
        clearTimeout(timeoutHandler);

        let remoteDir = await this.resolveRemoteDir(client, deploymentConfig.path);
        let remoteTestFilePath = normalizePath(path.join(remoteDir, 'publii.test'));

        try {
            fs.writeFileSync(testFilePath, 'It is a test file. You can remove it.');
            await client.put(testFilePath, remoteTestFilePath);
            await client.chmod(remoteTestFilePath, 0o644);
            await client.delete(remoteTestFilePath);
            sender.send('app-deploy-test-success');
        } catch (err) {
            console.log(`[${ new Date().toUTCString() }] ERROR TEST FILE: ${remoteTestFilePath}`);
            console.log(`[${ new Date().toUTCString() }] ${err}`);
            sender.send('app-deploy-test-write-error');
        }

        if (fs.existsSync(testFilePath)) {
            fs.unlinkSync(testFilePath);
        }

        client.end().catch(err => console.log('SFTP session end error'));
    }
}

module.exports = SFTP;

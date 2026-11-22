<template>
    <div class="post-editor post-editor-wysiwyg" ref="post-editor">
        <topbar-appbar />
        <post-editor-top-bar 
            :itemType="itemType" />

        <div class="post-editor-wrapper">
            <div :class="{
                'post-editor-form': true,
                'sidebar-open': sidebarVisible
            }">
                <div>
                    <div
                        id="post-title"
                        ref="post-title"
                        class="post-editor-form-title"
                        contenteditable="true"
                        :data-translation="itemType === 'post' ? $t('post.addPostTitle') : $t('page.addPageTitle')"
                        :spellcheck="$store.state.currentSite.config.spellchecking"
                        @paste.prevent="pasteTitle"
                        @keydown="detectEnterInTitle"
                        @input="updateTitle" />

                    <editor 
                        ref="tinymceEditor" />

                    <input
                        name="image"
                        id="post-editor-fake-image-uploader"
                        class="is-hidden"
                        type="file" />
                </div>
            </div>

            <writers-panel />

            <sidebar 
                :isVisible="sidebarVisible"
                :itemType="itemType" />
            <author-popup 
                :itemType="itemType" />
            <date-popup 
                :itemType="itemType" />
            <source-code-editor 
                ref="source-code-editor" />
            <link-popup />
            <link-toolbar />
            <gallery-popup />
            <inline-editor 
                ref="inline-editor" />
        </div>
    </div>
</template>

<script>
import PostEditorSidebar from './post-editor/Sidebar';
import InlineEditor from './post-editor/InlineEditor';
import PostEditorSourceCode from './post-editor/SourceCodeEditor';
import PostEditorWritersPanel from './post-editor/WritersPanel';
import AuthorPopup from './post-editor/AuthorPopup';
import DatePopup from './post-editor/DatePopup';
import LinkPopup from './post-editor/LinkPopup';
import LinkToolbar from './post-editor/LinkToolbar';
import GalleryPopup from './post-editor/GalleryPopup';
import Editor from './post-editor/Editor';
import TopBarAppBar from './TopBarAppBar';
import PostEditorTopBar from './post-editor/TopBar';
import ItemHelper from './post-editor/ItemHelper';
import Utils from './../helpers/utils';
import PostEditorsCommon from './mixins/PostEditorsCommon';

export default {
    name: 'post-editor-tinymce',
    editorType: 'tinymce',
    mixins: [
        PostEditorsCommon
    ],
    components: {
        'author-popup': AuthorPopup,
        'date-popup': DatePopup,
        'link-popup': LinkPopup,
        'gallery-popup': GalleryPopup,
        'link-toolbar': LinkToolbar,
        'editor': Editor,
        'inline-editor': InlineEditor,
        'sidebar': PostEditorSidebar,
        'source-code-editor': PostEditorSourceCode,
        'topbar-appbar': TopBarAppBar,
        'writers-panel': PostEditorWritersPanel,
        'post-editor-top-bar': PostEditorTopBar
    },
    data () {
        return {
            postID: this.$route.params.post_id || 0,
            newPost: true,
            postSlugEdited: false,
            possibleDataLoss: false,
            unwatchDataLoss: null,
            sidebarVisible: false,
            postData: {
                editor: this.$options.editorType,
                title: '',
                text: '',
                slug: '',
                author: 1,
                tags: [],
                mainTag: '',
                template: '',
                creationDate: {
                    text: '',
                    timestamp: 0
                },
                modificationDate: {
                    text: '',
                    timestamp: 0
                },
                isFeatured: false,
                isHidden: false,
                isExcludedOnHomepage: false,
                status: '',
                metaTitle: '',
                metaDescription: '',
                metaRobots: 'index, follow',
                canonicalUrl: '',
                featuredImage: {
                    path: '',
                    alt: '',
                    caption: '',
                    credits: ''
                },
                viewOptions: {}
            }
        };
    },
    computed: {
        itemType () {
            return this.$route.path.indexOf('/pages/editor/tinymce/') > -1 ? 'page' : 'post';
        },
        isEdit () {
            return !!this.postID;
        },
        extensionsPath () {
            return [
                'file:///',
                this.$store.state.currentSite.siteDir,
                '/input/themes/',
                this.$store.state.currentSite.config.theme,
                '/'
            ].join('');
        },
        vendorPath () {
            return [
                'file:///',
                this.$store.state.vendorPath
            ].join('');
        }
    },
    mounted () {
        if (this.itemType === 'page') {
            delete this.postData.tags;
            delete this.postData.mainTag;
            delete this.postData.isExcludedOnHomepage;
            delete this.postData.isHidden;
            delete this.postData.isFeatured;
        }

        window.onbeforeunload = e => {
            if (this.possibleDataLoss) {
                e.returnValue = false;

                this.$bus.$emit('confirm-display', {
                    message: this.$t('core.sureYouWantQuit'),
                    okLabel: this.$t('core.quitWithoutSaving'),
                    cancelLabel: this.$t('ui.keepEditing'),
                    isDanger: true,
                    okClick: () => {
                        window.onbeforeunload = null;
                        mainProcessAPI.send('app-window-close-confirmed');
                    }
                });
            }
        };

        if (this.isEdit) {
            this.newPost = false;
            this.loadPostData();
        } else {
            this.$refs['tinymceEditor'].init();
            this.setDataLossWatcher();
        }

        this.loadAdditionalScripts();

        this.$bus.$on('date-changed', (timestamp) => {
            let format = 'MMM DD, YYYY  HH:mm';

            if(this.$store.state.app.config.timeFormat == 12) {
                format = 'MMM DD, YYYY  hh:mm a';
            }

            this.postData.creationDate.timestamp = timestamp;
            this.postData.creationDate.text = this.$moment(this.postData.creationDate.timestamp).format(format);
        });

        this.$bus.$on('post-editor-possible-data-loss', () => {
            this.possibleDataLoss = true;
        });

        this.$refs['post-title'].focus();
    },
    methods: {
        updateTitle () {
            this.postData.title = this.$refs['post-title'].innerText.replace(/\n/gmi, ' ');
            this.$bus.$emit('update-post-slug', false);
        },
        detectEnterInTitle (event) {
            if (event.code === 'Enter' && !event.isComposing) {
                event.preventDefault();
                this.$refs['tinymceEditor'].focus();
            }
        },
        loadPostData () {
            // Send request for a post to the back-end
            let requestType = 'app-post-load';
            let responseType = 'app-post-loaded';

            if (this.itemType === 'page') {
                requestType = 'app-page-load';
                responseType = 'app-page-loaded';
            }

            mainProcessAPI.send(requestType, {
                'site': this.$store.state.currentSite.config.name,
                'id': this.postID
            });

            // Load post data
            mainProcessAPI.receiveOnce(responseType, async (data) => {
                if (data !== false && this.postID !== 0) {
                    let loadedPostData = await ItemHelper.loadItemData(data, this.$store, this.$moment, this.itemType);
                    this.postData = Utils.deepMerge(this.postData, loadedPostData);
                    this.$refs['post-title'].innerText = this.postData.title;
                    $('#post-editor').val(this.postData.text);
                    this.$refs['tinymceEditor'].init();
                }
                
                setTimeout(() => {
                    this.possibleDataLoss = false;
                    this.setDataLossWatcher();
                }, 100);
            });
        },
        setDataLossWatcher () {
            this.unwatchDataLoss = this.$watch('postData', (newValue, oldValue) => {
                this.possibleDataLoss = true;
                this.unwatchDataLoss();
            }, { deep: true });
        },
        async savePost (newPostStatus, preview = false, closeEditor = false) {
            if (this.postData.title.trim() === '') {
                this.$bus.$emit('alert-display', {
                    message: this.itemType === 'page' ? this.$t('editor.cantSavePageWithEmptyTitle') : this.$t('editor.cantSavePostWithEmptyTitle')
                });

                return;
            }

            let editorInstance = this.$refs['tinymceEditor'] && this.$refs['tinymceEditor'].editorInstance;

            // The editor content could not be loaded - block saving to avoid
            // storing an incomplete item or losing changes typed into an empty editor
            if (!preview && editorInstance && editorInstance.contentLoadFailed) {
                this.$bus.$emit('alert-display', {
                    message: this.$t('editor.contentLoadFailed'),
                    buttonStyle: 'danger'
                });

                return;
            }

            hugerte.triggerSave();
            let postData = await ItemHelper.prepareItemData(newPostStatus, this.postID, this.$store, this.postData, this.itemType);

            if(!preview) {
                this.savingPost(newPostStatus, postData, closeEditor);
            } else {
                this.$bus.$emit('rendering-popup-display', {
                    itemID: this.postID,
                    postData: postData,
                    postOnly: true,
                    itemType: this.itemType
                });
            }
        },
        savingPost (newStatus, postData, closeEditor = false) {
            // Send form data to the back-end
            let requestType = 'app-post-save';
            let responseType = 'app-post-saved';

            if (this.itemType === 'page') {
                requestType = 'app-page-save';
                responseType = 'app-page-saved';
            }

            mainProcessAPI.send(requestType, postData);

            // Post save
            mainProcessAPI.receiveOnce(responseType, (data) => {
                if (this.postID === 0) {
                    this.postID = data.postID;
                }

                if (data.posts || data.pages) {
                    this.savedPost(newStatus, data, closeEditor);
                } else {
                    alert(this.$t('editor.errorOccurred'));
                }
            });
        },
        savedPost (newStatus, updatedData, closeEditor = false) {
            if (this.itemType === 'post') {
                this.$store.commit('refreshAfterPostUpdate', updatedData);
            } else {
                this.postID = updatedData.pageID;
                this.$bus.$emit('page-data-updated', updatedData.pageID);
                this.$store.commit('refreshAfterPageUpdate', updatedData);
            }

            if (closeEditor) {
                this.closeEditor();
                return;
            } else {
                this.$refs['tinymceEditor'].editorInstance.updateItemID(this.postID);
            }

            this.$router.push('/site/' + this.$route.params.name + '/' + this.itemType + 's/editor/tinymce/' + this.postID);
            let message = this.$t('editor.changesSaved');

            if (this.newPost) {
                this.newPost = false;

                if (newStatus === 'draft') {
                    message = this.$t('editor.newDraftCreated');
                } else {
                    if (this.itemType === 'page') {
                        message = this.$t('editor.newPageCreated');
                    } else {
                        message = this.$t('editor.newPostCreated');
                    }
                }
            }

            this.$bus.$emit('message-display', {
                message: message,
                type: 'success',
                lifeTime: 3
            });

            this.loadPostData();
            this.possibleDataLoss = false;
        },
        pasteTitle (e) {
            let text = (e.originalEvent || e).clipboardData.getData('text/plain').replace(/\n/gmi, '');
            document.execCommand('insertText', false, text);
        },
        loadAdditionalScripts () {
            // Add custom editor script
            if (
                this.$store.state.currentSite.themeSettings &&
                this.$store.state.currentSite.themeSettings.extensions &&
                this.$store.state.currentSite.themeSettings.extensions.postEditorCustomScript
            ) {
                // Load wysiwyg.script.js with a legacy fallback to tinymce.script.js
                if (!document.querySelector('#custom-post-editor-script')) {
                    let customEditorScript = document.createElement('script');
                    customEditorScript.id = 'custom-post-editor-script';
                    customEditorScript.src = this.extensionsPath + 'wysiwyg.script.js';
                    customEditorScript.onerror = () => {
                        customEditorScript.remove();

                        let legacyEditorScript = document.createElement('script');
                        legacyEditorScript.id = 'custom-post-editor-script';
                        legacyEditorScript.src = this.extensionsPath + 'tinymce.script.js';
                        legacyEditorScript.onload = () => {
                            console.warn('[DEPRECATED] Theme file tinymce.script.js — rename it to wysiwyg.script.js; support for the old file name will be removed in a future Publii release.');
                        };
                        document.body.appendChild(legacyEditorScript);
                    };
                    document.body.appendChild(customEditorScript);
                }
            }

            // Add prism.js script
            if (!document.querySelector('#custom-prismjs-script')) {
                let prismScript = document.createElement('script');
                prismScript.id = 'custom-prismjs-script';
                prismScript.src = this.vendorPath + '/prism.js';
                document.body.appendChild(prismScript);
            }
        }
    }, 
    beforeDestroy () {
        if (this.unwatchDataLoss) {
            this.unwatchDataLoss();
        }

        $('#custom-post-editor-script').remove();
        this.$bus.$off('date-changed');
        this.$bus.$off('post-editor-possible-data-loss');
        window.onbeforeunload = null;
    }
};
</script>

<style>
@import '../css/editor/post-editors-common.css';
@import '../css/editor/editor-overrides.css';

.post-editor {
    overflow-x: hidden;
    position: relative;
    width: 100%;
    z-index: 2
}

.post-editor-wysiwyg .post-editor-form {
    padding-bottom: var(--space-6);

    & > div {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
    }

    .tox-hugerte {
        flex: 1;
        height: auto !important;
        min-height: 0;
    }
}

.post-editor-form {
    #post-title {
        border: none;
        box-shadow: none;
        color: var(--headings-color);
        display: block;
        flex-shrink: 0;
        font-family: -apple-system, BlinkMacSystemFont, Arial, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif;
        font-size: 3.2rem;
        font-weight: var(--font-weight-bold);
        letter-spacing: var(--editor-heading-letter-spacing);
        line-height: 1.2;
        margin: 0 10% 2.6rem;
        padding: 0;
        text-align: center;
        width: 80%;

        &:empty {
            color: var(--color-text-muted);

            &:before {
                content: attr(data-translation);
            }

            &:focus:before {
                content: "";
            }
        }
    }

    #post-editor_ifr {
        height: 100% !important;
    }
}

@media (min-width: 1800px) {
    .post-editor-form #post-title {
        margin: 0 auto 2.6rem;
        max-width: calc(100vw - 880px);
        width: 100%;
    }
}

/*
 * Special styles for win & linux
 */

body[data-os="win"] {
    .post-editor {
        #inline-toolbar {
            padding-top: 0;
            padding-bottom: 0;

            select {
                padding-top: 0;
                padding-bottom: 0;
                top: 0;
            }
        }

        #link-toolbar {
            padding-top: .75rem;
        }
    }
}

</style>

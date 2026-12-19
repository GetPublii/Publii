import moment from 'moment';
import Vue from 'vue';
import store from './store/index';
import router from './router';
import VueI18n from 'vue-i18n';
import App from './components/App';
import DOMPurify from 'dompurify';
import ContentFieldsStore from './helpers/content-fields-store.js';
import SeoSettings from './helpers/seo-settings.js';
import {
    DEFAULT_APP_APPEARANCE,
    applyAppAppearance,
    normalizeAppAppearance,
    normalizeWorkspaceAccent
} from './helpers/app-appearance';
import 'prismjs';

// Basic elements
import ActionMenu from './components/basic-elements/ActionMenu';
import Alert from './components/basic-elements/Alert';
import AuthorsDropDown from './components/basic-elements/AuthorsDropDown';
import Button from './components/basic-elements/Button';
import ButtonDropdown from './components/basic-elements/ButtonDropdown';
import CharCounter from './components/basic-elements/CharCounter';
import Checkbox from './components/basic-elements/Checkbox';
import CodeMirrorEditor from './components/basic-elements/CodeMirrorEditor';
import Collection from './components/basic-elements/Collection';
import CollectionCell from './components/basic-elements/CollectionCell';
import CollectionHeader from './components/basic-elements/CollectionHeader';
import CollectionRow from './components/basic-elements/CollectionRow';
import ColorPicker from './components/basic-elements/ColorPicker';
import Confirm from './components/basic-elements/Confirm';
import DirSelect from './components/basic-elements/DirSelect';
import Dropdown from './components/basic-elements/Dropdown';
import EmptyState from './components/basic-elements/EmptyState';
import Field from './components/basic-elements/Field';
import FieldsGroup from './components/basic-elements/FieldsGroup';
import FileSelect from './components/basic-elements/FileSelect';
import Footer from './components/basic-elements/Footer';
import Header from './components/basic-elements/Header';
import HeaderSearch from './components/basic-elements/HeaderSearch';
import Icon from './components/basic-elements/Icon';
import ImageUpload from './components/basic-elements/ImageUpload';
import Illustration from './components/basic-elements/Illustration';
import LogoCreator from './components/basic-elements/LogoCreator';
import Overlay from './components/basic-elements/Overlay';
import PagesDropDown from './components/basic-elements/PagesDropDown';
import PostsDropDown from './components/basic-elements/PostsDropDown';
import ProgressBar from './components/basic-elements/ProgressBar';
import ProgressOrb from './components/basic-elements/ProgressOrb';
import ProtectedInput from './components/basic-elements/ProtectedInput';
import RadioButtons from './components/basic-elements/RadioButton';
import RangeSlider from './components/basic-elements/RangeSlider';
import Repeater from './components/basic-elements/Repeater';
import Separator from './components/basic-elements/Separator';
import SmallImageUpload from './components/basic-elements/SmallImageUpload';
import Switcher from './components/basic-elements/Switcher';
import Tabs from './components/basic-elements/Tabs';
import TagsDropDown from './components/basic-elements/TagsDropDown';
import TextArea from './components/basic-elements/TextArea';
import TextInput from './components/basic-elements/TextInput';
import vSelect from '../node_modules/vue-multiselect/dist/vue-multiselect.min.js';
import VuePrismEditor from 'vue-prism-editor/dist/VuePrismEditor.common';
import 'vue-prism-editor/dist/VuePrismEditor.css';

// Prism JS languages
import 'prismjs/components/prism-markup-templating.min.js';
import 'prismjs/components/prism-apacheconf.min.js';
import 'prismjs/components/prism-aspnet.min.js';
import 'prismjs/components/prism-bash.min.js';
import 'prismjs/components/prism-basic.min.js';
import 'prismjs/components/prism-batch.min.js';
import 'prismjs/components/prism-c.min.js';
import 'prismjs/components/prism-cpp.min.js';
import 'prismjs/components/prism-csharp.min.js';
import 'prismjs/components/prism-css.min.js';
import 'prismjs/components/prism-dart.min.js';
import 'prismjs/components/prism-docker.min.js';
import 'prismjs/components/prism-elixir.min.js';
import 'prismjs/components/prism-elm.min.js';
import 'prismjs/components/prism-gdscript.min.js';
import 'prismjs/components/prism-git.min.js';
import 'prismjs/components/prism-glsl.min.js';
import 'prismjs/components/prism-go.min.js';
import 'prismjs/components/prism-graphql.min.js';
import 'prismjs/components/prism-haml.min.js';
import 'prismjs/components/prism-handlebars.min.js';
import 'prismjs/components/prism-haskell.min.js';
import 'prismjs/components/prism-http.min.js';
import 'prismjs/components/prism-ini.min.js';
import 'prismjs/components/prism-java.min.js';
import 'prismjs/components/prism-javascript.min.js';
import 'prismjs/components/prism-json.min.js';
import 'prismjs/components/prism-jsonp.min.js';
import 'prismjs/components/prism-jsx.min.js';
import 'prismjs/components/prism-kotlin.min.js';
import 'prismjs/components/prism-latex.min.js';
import 'prismjs/components/prism-less.min.js';
import 'prismjs/components/prism-lisp.min.js';
import 'prismjs/components/prism-lua.min.js';
import 'prismjs/components/prism-makefile.min.js';
import 'prismjs/components/prism-markdown.min.js';
import 'prismjs/components/prism-matlab.min.js';
import 'prismjs/components/prism-nasm.min.js';
import 'prismjs/components/prism-nginx.min.js';
import 'prismjs/components/prism-objectivec.min.js';
import 'prismjs/components/prism-pascal.min.js';
import 'prismjs/components/prism-perl.min.js';
import 'prismjs/components/prism-php.min.js';
import 'prismjs/components/prism-powershell.min.js';
import 'prismjs/components/prism-pug.min.js';
import 'prismjs/components/prism-python.min.js';
import 'prismjs/components/prism-r.min.js';
import 'prismjs/components/prism-regex.min.js';
import 'prismjs/components/prism-ruby.min.js';
import 'prismjs/components/prism-rust.min.js';
import 'prismjs/components/prism-sass.min.js';
import 'prismjs/components/prism-scss.min.js';
import 'prismjs/components/prism-scala.min.js';
import 'prismjs/components/prism-sql.min.js';
import 'prismjs/components/prism-swift.min.js';
import 'prismjs/components/prism-twig.min.js';
import 'prismjs/components/prism-typescript.min.js';
import 'prismjs/components/prism-vbnet.min.js';
import 'prismjs/components/prism-visual-basic.min.js';
import 'prismjs/components/prism-yaml.min.js';
import 'prismjs/components/prism-xml-doc.min.js';

window.app = null;

// Notice for users
console.log('%c⚠️ WARNING! ⚠️', 'background: red; color: yellow; font-size: 30px; padding: 10px; font-weight: bold;');
console.log('%cUsing this console may allow hackers to impersonate you and steal your data through an attack known as Self-XSS.', 'font-size: 20px;');
console.log('%cDo not type or paste code that you do not understand.', 'font-size: 16px; color: red;');

// i18n
Vue.use(VueI18n);

['mergeDateTimeFormat', 'mergeNumberFormat'].forEach(method => {
    const originalMethod = VueI18n.prototype[method];

    VueI18n.prototype[method] = function (locale, format) {
        if (typeof locale !== 'string' || locale in Object.prototype) {
            return;
        }

        return originalMethod.call(this, locale, format);
    };
});

// DOMPurify configuration
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    // set all elements owning target to target=_blank
    if ('target' in node) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
    }
  
    // set non-HTML/MathML links to xlink:show=new
    if (!node.hasAttribute('target') && (node.hasAttribute('xlink:href') || node.hasAttribute('href'))) {
        node.setAttribute('xlink:show', 'new');
    }
});
  
// Register v-pure-html directive
Vue.directive('pure-html', {
    inserted: (el, binding) => {
        if (binding.oldValue === binding.value) {
            return;
        }
        el.innerHTML = DOMPurify.sanitize(binding.value);
    },
    update: (el, binding) => {
        if (binding.oldValue === binding.value) {
            return;
        }
        el.innerHTML = DOMPurify.sanitize(binding.value);
    }
});

// Directive for using with initial HTML code for contenteditable elements
Vue.directive('initial-html', {
    inserted: function (el, binding, vnode) {
        el.innerHTML = binding.value;
    }
});

mainProcessAPI.receive('app-data-loaded', function (initialData) {
    // Set moment locale
    if (initialData.currentLanguage.momentLocale) {
        moment.locale(initialData.currentLanguage.momentLocale);
    }

    // Add global Vue properties for commonly used libraries
    Vue.prototype.$moment = moment;

    // Declare event bus
    Vue.prototype.$bus = new Vue();

    // Register global components
    Vue.component('action-menu', ActionMenu);
    Vue.component('alert', Alert);
    Vue.component('p-button', Button);
    Vue.component('btn-dropdown', ButtonDropdown);
    Vue.component('char-counter', CharCounter);
    Vue.component('checkbox', Checkbox);
    Vue.component('codemirror-editor', CodeMirrorEditor);
    Vue.component('collection', Collection);
    Vue.component('collection-cell', CollectionCell);
    Vue.component('collection-header', CollectionHeader);
    Vue.component('collection-row', CollectionRow);
    Vue.component('color-picker', ColorPicker);
    Vue.component('confirm', Confirm);
    Vue.component('dir-select', DirSelect);
    Vue.component('dropdown', Dropdown);
    Vue.component('empty-state', EmptyState);
    Vue.component('field', Field);
    Vue.component('fields-group', FieldsGroup);
    Vue.component('file-select', FileSelect);
    Vue.component('p-footer', Footer);
    Vue.component('p-header', Header);
    Vue.component('header-search', HeaderSearch);
    Vue.component('icon', Icon);
    Vue.component('image-upload', ImageUpload);
    Vue.component('app-illustration', Illustration);
    Vue.component('logo-creator', LogoCreator);
    Vue.component('overlay', Overlay);
    Vue.component('progress-bar', ProgressBar);
    Vue.component('progress-orb', ProgressOrb);
    Vue.component('protected-input', ProtectedInput);
    Vue.component('radio-buttons', RadioButtons);
    Vue.component('range-slider', RangeSlider);
    Vue.component('separator', Separator);
    Vue.component('small-image-upload', SmallImageUpload);
    Vue.component('switcher', Switcher);
    Vue.component('tabs', Tabs);
    Vue.component('text-area', TextArea);
    Vue.component('text-input', TextInput);
    Vue.component('v-select', vSelect);
    Vue.component('prism-editor', VuePrismEditor);
    Vue.component('posts-dropdown', PostsDropDown);
    Vue.component('pages-dropdown', PagesDropDown);
    Vue.component('authors-dropdown', AuthorsDropDown);
    Vue.component('tags-dropdown', TagsDropDown);
    Vue.component('repeater', Repeater);

    const i18n = new VueI18n({
        locale: initialData.currentLanguage.name,
        fallbackLocale: 'en',
        messages: {
            [initialData.currentLanguage.name]: initialData.currentLanguage.translations,
            'en': initialData.defaultLanguage.translations
        }
    });

    // Init Publii front-end
    new Vue({
        el: '#app',
        store,
        i18n,
        router,
        render: h => h(App, {
            attrs: {
                initialData
            }
        }),
        components: {
            'App': App
        },
        computed: {
            overridedCssVariables () {
                return [
                    '--editor-font-size: ' + this.$store.state.app.config.editorFontSize + 'px', 
                    '--editor-font-family: ' + this.$store.state.app.config.editorFontFamily
                ].join(';') + ';';
            }
        },
        data () {
            return {
                skipThemeChangeEvents: false
            };
        },
        async mounted () {
            await this.setupAppTheme();
            this.$bus.$on('site-loaded', this.refreshCurrentAppAppearance);
            this.$bus.$on('add-website-form-displayed', this.refreshCurrentAppAppearance);
            
            window.app = {
                languageLoadingError: !!initialData.currentLanguage.languageLoadingError,
                getSiteName: () => this.$store.state.currentSite.config.name,
                getSiteDir: () => this.$store.state.currentSite.siteDir,
                getSiteTheme: () => this.$store.state.currentSite.config.theme,
                getThemeCustomElementsMode: () => this.$store.state.currentSite.themeSettings.customElementsMode,
                getThemeCustomElements: () => this.$store.state.currentSite.themeSettings ? this.$store.state.currentSite.themeSettings.customElements : false,
                spellcheckerIsEnabled: () => this.$store.state.currentSite.config.spellchecking,
                wysiwygAdditionalValidElements: () => this.$store.state.currentSite.config.advanced.editors.wysiwygAdditionalValidElements,
                wysiwygCustomElements: () => this.$store.state.currentSite.config.advanced.editors.wysiwygCustomElements,
                tinymceCustomConfig: () => this.$store.state.app.customConfig.tinymce,
                tinymceCustomConfigSource: () => this.$store.state.app.customConfig.editorOverrideSource,
                getCurrentAppTheme: () => this.$root.getCurrentAppTheme(),
                getCurrentAppAppearance: () => this.$root.getCurrentAppAppearance(),
                getCurrentWorkspaceAccent: () => this.$root.getCurrentWorkspaceAccent(),
                reportPossibleDataLoss: () => this.$bus.$emit('post-editor-possible-data-loss'),
                writersPanelRefresh: () => this.$bus.$emit('writers-panel-refresh'),
                sourceCodeEditorShow: (content, editor) => this.$bus.$emit('source-code-editor-show', content, editor),
                updateLinkEditor: (data) => this.$bus.$emit('update-link-editor', data),
                updateGalleryPopup: (data) => this.$bus.$emit('update-gallery-popup', data),
                hasPostEditorConfigOverride: () => this.$store.state.currentSite.themeSettings.extensions ? this.$store.state.currentSite.themeSettings.extensions.postEditorConfigOverride : false,
                initLinkPopup: (data) => this.$bus.$emit('init-link-popup', data),
                initLinkEditor: (iframe) => this.$bus.$emit('init-link-editor', iframe),
                initInlineEditor: (customFormats) => this.$bus.$emit('init-inline-editor', customFormats),
                updateInlineEditor: (data) => this.$bus.$emit('update-inline-editor', data),
                galleryPopupUpdated: (callback) => this.$bus.$once('gallery-popup-updated', callback),
                getWysiwygTranslation: () => this.$store.state.wysiwygTranslation,
                translate: (phraseKey) => this.$t(phraseKey),
                overridedCssVariables: () => this.overridedCssVariables,
                showMessage: (messageConfig) => this.showMessage(messageConfig),
                showAlert: (alertConfig) => this.$bus.$emit('alert-display', alertConfig),
                getCurrentSitePosts: () => window.structuredClone(this.$store.state.currentSite.posts),
                getCurrentSitePages: () => window.structuredClone(this.$store.state.currentSite.pages),
                getCurrentSiteTags: () => window.structuredClone(this.$store.state.currentSite.tags),
                getCurrentSiteAuthors: () => window.structuredClone(this.$store.state.currentSite.authors),
                getCurrentSiteSeoSettings: () => this.getCurrentSiteSeoSettings(),
                setContentElementField: (itemType, itemID, fieldsToUpdate, callback, options) => this.setContentElementField(itemType, itemID, fieldsToUpdate, callback, options),
                setContentElementsFields: (itemType, items, callback, options) => this.setContentElementsFields(itemType, items, callback, options),
                getContentElementsDetails: (itemType, options) => this.getContentElementsDetails(itemType, options),
                // Custom plugin settings pages: true when the page has unsaved changes - Publii asks before leaving the plugin view
                setPluginUnsavedChanges: (value) => this.$bus.$emit('plugin-settings-unsaved-changes', value === true)
            };

            // Find issues with loading languages
            if (window.app.languageLoadingError) {
                window.app.languageLoadingError = false;
                this.$bus.$emit('alert-display', {
                    message: this.$t('langs.languageLoadingError'),
                    buttonStyle: 'danger'
                });
            }

            // Object for plugins
            let pluginsAPI = {
                saveConfigFile: (fileName, fileContent) => this.pluginsApiSaveConfigFile(fileName, fileContent),
                saveLanguageFile: (fileName, fileContent) => this.pluginsApiSaveLanguageFile(fileName, fileContent),
                readConfigFile: (fileName) => this.pluginsApiReadConfigFile(fileName),
                readLanguageFile: (fileName) => this.pluginsApiReadLanguageFile(fileName),
                readThemeFile: (themeName, fileName) => this.pluginsApiReadThemeFile(themeName, fileName),
                deleteConfigFile: (fileName) => this.pluginsApiDeleteConfigFile(fileName),
                deleteLanguageFile: (fileName) => this.pluginsApiDeleteLanguageFile(fileName),
                getThemesList: () => this.pluginsApiGetThemesList(),
                getCurrentTheme: () => this.pluginsApiGetCurrentTheme()
            };

            // Make window.pluginsAPI immutable
            window.pluginsAPI = Object.freeze(pluginsAPI);
        },
        methods: {
            async setupAppTheme () {
                let currentTheme = this.$store.state.app.theme;

                if (currentTheme === 'default') {
                    mainProcessAPI.invoke('app-theme-mode:set-light');
                } else if (currentTheme === 'dark') {
                    mainProcessAPI.invoke('app-theme-mode:set-dark');
                } else {
                    currentTheme = await mainProcessAPI.invoke('app-theme-mode:get-theme');
                }

                this.applyCurrentAppAppearance(document, currentTheme);
                this.$bus.$on('app-theme-change', this.toggleTheme);

                // The native theme has changed. Only the "system" theme depends on it - an explicit theme
                // must not be re-applied here, as that would override a choice just made in another window
                mainProcessAPI.receive('app-theme-mode:changed', () => {
                    if (this.skipThemeChangeEvents || this.$store.state.app.theme !== 'system') {
                        return;
                    }

                    this.refreshCurrentAppAppearance();
                });

                // The theme has been changed in another window, which has already switched the native theme
                mainProcessAPI.receive('app-theme-updated', theme => {
                    if (['system', 'dark', 'default'].indexOf(theme) === -1) {
                        return;
                    }

                    this.$store.commit('setAppTheme', theme);
                    this.$store.commit('setAppConfig', { appTheme: theme });
                    this.refreshCurrentAppAppearance();
                });
            },
            async getCurrentAppTheme () {
                let currentTheme = this.$store.state.app.theme;

                if (currentTheme === 'system') {
                    return await mainProcessAPI.invoke('app-theme-mode:get-theme');
                }

                return currentTheme;
            },
            getCurrentAppAppearance () {
                return normalizeAppAppearance(
                    this.$store.state.app.config.appAppearance || DEFAULT_APP_APPEARANCE
                );
            },
            getCurrentWorkspaceAccent () {
                let currentSiteConfig = this.$store.state.currentSite.config || {};

                return normalizeWorkspaceAccent(
                    currentSiteConfig.workspaceAccent,
                    this.getCurrentAppAppearance()
                );
            },
            applyCurrentAppAppearance (targetDocument, theme, workspaceAccent = this.getCurrentWorkspaceAccent()) {
                applyAppAppearance(
                    targetDocument,
                    theme,
                    this.getCurrentAppAppearance(),
                    workspaceAccent
                );
            },
            async applyWorkspaceAccent (workspaceAccent) {
                let theme = await this.getCurrentAppTheme();
                let iframes = document.querySelectorAll('iframe[id$="_ifr"], iframe#plugin-settings-root');

                for (let iframe of iframes) {
                    this.applyCurrentAppAppearance(
                        iframe.contentWindow.window.document,
                        theme,
                        workspaceAccent
                    );
                }

                this.applyCurrentAppAppearance(document, theme, workspaceAccent);
            },
            refreshCurrentAppAppearance () {
                return this.applyWorkspaceAccent(this.getCurrentWorkspaceAccent());
            },
            async toggleTheme () {
                this.skipThemeChangeEvents = true;
                let currentTheme = this.$store.state.app.theme;
                let iframes = document.querySelectorAll('iframe[id$="_ifr"], iframe#plugin-settings-root');
                let theme;

                if (currentTheme === 'dark') {
                    theme = 'dark';
                    mainProcessAPI.invoke('app-theme-mode:set-dark');
                    currentTheme = 'dark';
                } else if (currentTheme === 'default') {
                    theme = 'default';
                    mainProcessAPI.invoke('app-theme-mode:set-light');
                    currentTheme = 'default';
                } else {
                    theme = 'system';
                    mainProcessAPI.invoke('app-theme-mode:set-system');
                    currentTheme = 'system';
                    theme = await mainProcessAPI.invoke('app-theme-mode:get-theme')
                }

                this.$store.commit('setAppTheme', currentTheme);
                this.$store.commit('setAppConfig', { appTheme: currentTheme });
                localStorage.setItem('publii-theme', currentTheme);
                mainProcessAPI.send('app-save-color-theme', currentTheme);

                for (let i = 0; i < iframes.length; i++) {
                    this.applyCurrentAppAppearance(iframes[i].contentWindow.window.document, theme);
                }

                this.applyCurrentAppAppearance(document, theme);

                setTimeout(() => {
                    this.skipThemeChangeEvents = false;
                }, 500);
            },
            async pluginsApiSaveConfigFile (fileName, fileContent) {
                let siteName = this.$store.state.currentSite.config.name;
                let pluginName = this.$route.params.pluginname;
                let result = await mainProcessAPI.invoke('app-plugins-api:save-config-file', {
                    fileName, 
                    siteName,
                    pluginName,
                    fileContent
                });
                return result;
            },
            async pluginsApiSaveLanguageFile (fileName, fileContent) {
                let siteName = this.$store.state.currentSite.config.name;
                let pluginName = this.$route.params.pluginname;
                let result = await mainProcessAPI.invoke('app-plugins-api:save-language-file', {
                    fileName, 
                    siteName,
                    pluginName,
                    fileContent
                });
                return result;
            },
            async pluginsApiReadConfigFile (fileName) {
                let siteName = this.$store.state.currentSite.config.name;
                let pluginName = this.$route.params.pluginname;
                let result = await mainProcessAPI.invoke('app-plugins-api:read-config-file', {
                    fileName, 
                    siteName,
                    pluginName
                });
                return result;
            },
            async pluginsApiReadLanguageFile (fileName) {
                let siteName = this.$store.state.currentSite.config.name;
                let result = await mainProcessAPI.invoke('app-plugins-api:read-language-file', {
                    fileName, 
                    siteName
                });
                return result;
            },
            async pluginsApiReadThemeFile (themeName, fileName) {
                let siteName = this.$store.state.currentSite.config.name;
                let result = await mainProcessAPI.invoke('app-plugins-api:read-theme-file', {
                    themeName,
                    fileName, 
                    siteName
                });
                return result;
            },
            async pluginsApiDeleteConfigFile (fileName) {
                let siteName = this.$store.state.currentSite.config.name;
                let pluginName = this.$route.params.pluginname;
                let result = await mainProcessAPI.invoke('app-plugins-api:delete-config-file', {
                    fileName, 
                    siteName,
                    pluginName
                });
                return result;
            },
            async pluginsApiDeleteLanguageFile (fileName) {
                let siteName = this.$store.state.currentSite.config.name;
                let pluginName = this.$route.params.pluginname;
                let result = await mainProcessAPI.invoke('app-plugins-api:delete-language-file', {
                    fileName, 
                    siteName,
                    pluginName
                });
                return result;
            },
            pluginsApiGetThemesList () {
                return JSON.parse(JSON.stringify(this.$store.state.currentSite.themes));
            },
            pluginsApiGetCurrentTheme () {
                return this.$store.state.currentSite.config.theme;
            },
            showMessage (message) {
                this.$bus.$emit('message-display', {
                    message: message.text || '',
                    type: message.type || 'warning',
                    lifeTime: message.lifeTime || 3
                });
            },
            /*
             * Returns SEO-related site settings - default values used when the item does not have its own values
             */
            getCurrentSiteSeoSettings () {
                return SeoSettings.getSeoSettings(this.$store.state.currentSite);
            },
            /*
             * Updates fields of a single item:
             * window.app.setContentElementField('post', 27, [{ field: '_core', subfield: 'metaTitle', value: 'Hello!', type: 'json' }], callback, { updateModificationDate: true })
             *
             * Fields of posts and pages: title, slug, text (type: 'field'), _core (type: 'json'),
             * featuredImage (type: 'json', subfields: alt, caption, credits) - Publii 0.48.4+, only for items with a featured image
             * (otherwise the no-featured-image error is returned). Fields of tags and authors: see content-fields.js
             *
             * options.updateModificationDate - false by default; when true, modified_at of posts and pages is updated
             * options.validateOnly - false by default; when true, nothing is saved - fields are only validated and normalized,
             *                        all errors are returned in the errors array (see setContentElementsFields)
             *
             * Returns promise with: { status: 'success', item: { itemID, fields } } or { status: 'error', errorCode, error, itemID, field }
             */
            async setContentElementField (itemType, itemID, fieldsToUpdate, callback = null, options = {}) {
                let result = await this.invokeContentFieldsUpdate(itemType, 'app-content-fields-update', {
                    itemID,
                    fieldsToUpdate
                }, options);

                // Nothing was saved in the validateOnly mode - the store must not be changed
                if (result.status === 'success' && !ContentFieldsStore.isValidateOnly(options)) {
                    this.applyContentFieldsToStore(itemType, [result.item]);
                }

                return this.returnContentFieldsResult(result, callback);
            },
            /*
             * Updates fields of many items in one transaction - when any field is invalid, nothing is saved:
             * window.app.setContentElementsFields('tag', [{ itemID: 3, fieldsToUpdate: [...] }], callback, { updateModificationDate: true })
             *
             * Returns promise with: { status: 'success', items: [{ itemID, fields }] } or { status: 'error', errorCode, error, itemID, field }
             *
             * With options.validateOnly: true nothing is saved and the result contains also validateOnly: true and
             * on error - errors: [{ errorCode, error, itemID, field, conflictingItemID }] (all errors, the first one is also in the top-level fields)
             */
            async setContentElementsFields (itemType, items, callback = null, options = {}) {
                let result = await this.invokeContentFieldsUpdate(itemType, 'app-content-fields-batch-update', {
                    items
                }, options);

                // Nothing was saved in the validateOnly mode - the store must not be changed
                if (result.status === 'success' && !ContentFieldsStore.isValidateOnly(options)) {
                    this.applyContentFieldsToStore(itemType, result.items);
                }

                return this.returnContentFieldsResult(result, callback);
            },
            async invokeContentFieldsUpdate (itemType, command, data, options) {
                let table = ContentFieldsStore.getTableForItemType(itemType);

                if (!table) {
                    return {
                        status: 'error',
                        errorCode: 'invalid-item-type',
                        error: 'Invalid item type: ' + itemType
                    };
                }

                try {
                    // JSON copy - data can come from the plugin iframe and must be serializable
                    let payload = JSON.parse(JSON.stringify(Object.assign({}, data, {
                        site: this.$store.state.currentSite.config.name,
                        table,
                        options: ContentFieldsStore.getRequestOptions(options)
                    })));
                    let result = await mainProcessAPI.invoke(command, payload);

                    if (!result || typeof result !== 'object') {
                        throw new Error('Invalid response from the main process');
                    }

                    return result;
                } catch (e) {
                    return {
                        status: 'error',
                        errorCode: 'unexpected-error',
                        error: e.message
                    };
                }
            },
            applyContentFieldsToStore (itemType, items) {
                items.forEach(item => {
                    this.$store.commit('updateCurrentSiteItem', {
                        itemType,
                        itemID: item.itemID,
                        fields: item.fields
                    });
                });
            },
            /*
             * Reads details of posts and pages which are not in the lists of the store - nothing is changed:
             * window.app.getContentElementsDetails('post', { include: ['featuredImage', 'excerpt', 'images'], ids: [27, 31] })
             *
             * options.include - featuredImage, excerpt, images (all by default); unknown values are skipped
             * options.ids - IDs of the items to read (all items of the type by default) - items are returned in the same order
             *
             * Large websites: read the items in parts of about 100 IDs - reading the content runs in the main process
             * (all details of 2000 long posts take about 0.5 s, 100 posts about 30 ms)
             *
             * Returns promise with: { status: 'success', items: [{ itemID, editor, featuredImage, excerpt, images, errors }] }
             *                       or { status: 'error', errorCode, error }
             *
             *   featuredImage - null or { file, url, alt, caption, credits } (url is the file on disk, for previews)
             *   excerpt - { text, source } - source: read-more, auto or empty - the same excerpt as the renderer creates
             *   images - [{ src, alt, title, caption, width, height, inLink, linkHref, role, ariaHidden, inGallery }]
             *            alt is null when the attribute is missing and '' when it is empty
             *   errors - only when something could not be read, e.g. [{ errorCode: 'invalid-content', error, field: 'text' }]
             */
            async getContentElementsDetails (itemType, options = {}) {
                try {
                    // JSON copy - options can come from the plugin iframe and must be serializable
                    let payload = JSON.parse(JSON.stringify({
                        site: this.$store.state.currentSite.config.name,
                        itemType,
                        options: options && typeof options === 'object' ? options : {}
                    }));
                    let result = await mainProcessAPI.invoke('app-content-details-read', payload);

                    if (!result || typeof result !== 'object') {
                        throw new Error('Invalid response from the main process');
                    }

                    return result;
                } catch (e) {
                    return {
                        status: 'error',
                        errorCode: 'unexpected-error',
                        error: e.message
                    };
                }
            },
            returnContentFieldsResult (result, callback) {
                if (typeof callback === 'function') {
                    callback(result);
                }

                return result;
            }
        },
        beforeDestroy () {
            this.$bus.$off('app-theme-change', this.toggleTheme);
        }
    });
});

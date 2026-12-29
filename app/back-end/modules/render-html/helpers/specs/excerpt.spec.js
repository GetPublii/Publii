const assert = require('node:assert/strict');
const ContentHelper = require('../content');

describe('Content excerpt', function() {
    function excerpt(html, length = 100) {
        return ContentHelper.prepareExcerpt(length, html).trim();
    }

    describe('automatic', function() {
        it('keeps the list items placed before a pre element', function() {
            const html = '<p>Intro:</p>\n<ol>\n<li>First</li>\n<li>Second</li>\n<li>Run <code>cmd</code>:\n<pre>npm test</pre>\n</li>\n</ol>\n<p>Outro</p>';

            assert.equal(excerpt(html), 'Intro: First Second Run cmd: npm test Outro');
        });

        for (const [name, html, expected] of [
            ['headings', '<h2>Title</h2>', 'Title'],
            ['lists', '<ul><li>One</li><li>Two</li></ul>', 'One Two'],
            ['nested lists', '<ul><li>One<ul><li>Two</li></ul></li></ul>', 'One Two'],
            ['tables', '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>C</td><td>D</td></tr></tbody></table>', 'A B C D'],
            ['quotes', '<blockquote>Quote</blockquote>', 'Quote'],
            ['code blocks', '<pre class="language-js"><code>let a;</code></pre>', 'let a;']
        ]) {
            it('keeps and separates the text between paragraphs: ' + name, function() {
                assert.equal(excerpt('<p>Before</p>' + html + '<p class="x">After</p>'), 'Before ' + expected + ' After');
            });
        }

        it('does not split words on inline elements', function() {
            assert.equal(excerpt('<p>Pub<strong>lii</strong> <em>app</em>, <a href="/x/">link</a>.</p>'), 'Publii app, link.');
        });

        for (const [name, html] of [
            ['scripts', '<script>let a = 1;</script>'],
            ['scripts with attributes', '<script type="text/javascript">let a = 1;</script>'],
            ['styles', '<style media="all">p { color: red; }</style>'],
            ['ToC', '<div class="post__toc">\n<h3>ToC</h3>\n<ul><li>Item</li></ul>\n</div>'],
            ['ToC with ID and additional classes', '<div id="toc" class="post__toc custom">\n<h3>ToC</h3>\n<ul><li>Item</li></ul>\n</div>'],
            ['captions', '<figure class="post__image"><img src="a.jpg" alt=""><figcaption>Caption</figcaption></figure>']
        ]) {
            it('skips elements which are not a part of the text: ' + name, function() {
                assert.equal(excerpt('<p>Before</p>' + html + '<p>After</p>'), 'Before After');
            });
        }

        it('skips the embed consent overlay', function() {
            const embed = ContentHelper.addEmbedConsents('<iframe src="https://video.example/1"></iframe>', [{
                rule: 'video.example',
                cookieGroup: 'video',
                text: 'Consent text',
                buttonLabel: 'Accept'
            }]);

            assert.ok(embed.includes('Consent text'));
            assert.equal(excerpt('<p>Before</p>' + embed + '<p>After</p>'), 'Before After');
        });

        it('limits the number of words', function() {
            assert.equal(excerpt('<p>One</p><ul><li>two</li><li>three</li></ul><p>four</p>', 3), 'One two three&hellip;');
            assert.equal(excerpt('<p>One</p><ul><li>two</li></ul>', 3), 'One two');
        });
    });

    describe('custom', function() {
        it('returns untouched content placed before the read more marker', function() {
            const intro = '<p>One two three four</p>\n<h2>Title</h2><ul><li>Item</li></ul><figure><img src="a.jpg" alt=""><figcaption>Caption</figcaption></figure><script type="module">let a;</script>';

            assert.equal(ContentHelper.prepareExcerpt(2, intro + '<hr id="read-more" data-translation="Read more"><p>Rest</p>'), intro);
        });
    });
});

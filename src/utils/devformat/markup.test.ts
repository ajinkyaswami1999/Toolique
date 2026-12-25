import { describe, it, expect } from 'vitest';
import { formatMarkup, minifyMarkup, tokenizeMarkup, type MarkupMode, type MarkupToken } from './markup';

/** Token stream with insignificant whitespace removed: must be identical before/after formatting. */
function signature(src: string, mode: MarkupMode): string[] {
  return tokenizeMarkup(src, mode)
    .map((t: MarkupToken) => (t.type === 'text' ? t.raw.replace(/\s+/g, ' ').trim() : `${t.type}:${t.raw}`))
    .filter((s) => s !== '');
}

const TRICKY_HTML = `<!DOCTYPE html>
<html><head><title>T &amp; Q</title>
<style>  a > b { content: "</div>"; }
   .x{color:red}  </style>
<script>
  if (a < b && c > d) { document.write("<p>hi</p>"); }
  const s = '</span>';
</script></head>
<body>
<!-- a comment with <tags> and > inside -->
<div data-x="a > b" title='he said "hi"' onclick="if(x>1){go('y')}"><p>One<p>Two
<ul><li>A<li>B</ul>
<pre>
  line 1
    indented   line 2
</pre>
<textarea name="t">  keep   <b>this</b>
  as is </textarea>
<img src="x.png" alt="a > b"><br/>
<span>x</span> <span>y</span> 3 < 4
</div></body></html>`;

const TRICKY_XML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE note [ <!ENTITY writer "Jani &amp; co"> ]>
<root xmlns:a="urn:a">
<!-- comment with <b> and ]]> -->
<a:item id="1" expr="x &gt; 3 &amp;&amp; y &lt; 2" quote='say "hi"'>Text &amp; more</a:item>
<code><![CDATA[ if (a < b && c > d) { return "<x/>"; } ]]></code>
<poem xml:space="preserve">  two   spaces
   kept <em>here</em>  </poem>
<empty/>
<?pi target?>
</root>`;

describe('markup formatter (HTML)', () => {
  it('preserves token stream (tags, attributes, comments) after formatting', () => {
    const formatted = formatMarkup(TRICKY_HTML, { indent: 2, mode: 'html' });
    expect(signature(formatted, 'html')).toEqual(signature(TRICKY_HTML, 'html'));
  });

  it('keeps <pre>, <textarea>, <script> and <style> bodies verbatim', () => {
    const formatted = formatMarkup(TRICKY_HTML, { mode: 'html' });
    expect(formatted).toContain('<pre>\n  line 1\n    indented   line 2\n</pre>');
    expect(formatted).toContain('<textarea name="t">  keep   <b>this</b>\n  as is </textarea>');
    expect(formatted).toContain(`const s = '</span>';`);
    expect(formatted).toContain('a > b { content: "</div>"; }');
  });

  it('does not split tags whose attribute values contain > or quotes', () => {
    const formatted = formatMarkup(TRICKY_HTML, { mode: 'html' });
    expect(formatted).toContain(`<div data-x="a > b" title='he said "hi"' onclick="if(x>1){go('y')}">`);
    expect(formatted).toContain('<img src="x.png" alt="a > b">');
  });

  it('is idempotent', () => {
    const once = formatMarkup(TRICKY_HTML, { mode: 'html' });
    expect(formatMarkup(once, { mode: 'html' })).toBe(once);
  });

  it('minify keeps raw bodies and round-trips through format', () => {
    const min = minifyMarkup(TRICKY_HTML, { mode: 'html' });
    expect(min).toContain('<pre>\n  line 1\n    indented   line 2\n</pre>');
    expect(min).not.toContain('a comment with');
    expect(min).toContain('<span>x</span> <span>y</span> 3 < 4');
    const sigNoComments = signature(TRICKY_HTML, 'html').filter((s) => !s.startsWith('comment:'));
    expect(signature(formatMarkup(min, { mode: 'html' }), 'html')).toEqual(sigNoComments);
  });
});

describe('markup formatter (XML)', () => {
  it('preserves CDATA, comments, PIs, doctype subset and escaped attributes', () => {
    const formatted = formatMarkup(TRICKY_XML, { indent: 4, mode: 'xml' });
    expect(signature(formatted, 'xml')).toEqual(signature(TRICKY_XML, 'xml'));
    expect(formatted).toContain('<![CDATA[ if (a < b && c > d) { return "<x/>"; } ]]>');
    expect(formatted).toContain('expr="x &gt; 3 &amp;&amp; y &lt; 2"');
    expect(formatted).toContain('<!DOCTYPE note [ <!ENTITY writer "Jani &amp; co"> ]>');
    expect(formatted).toContain('<a:item id="1" expr="x &gt; 3 &amp;&amp; y &lt; 2" quote=\'say "hi"\'>Text &amp; more</a:item>');
  });

  it('keeps xml:space="preserve" content verbatim', () => {
    const formatted = formatMarkup(TRICKY_XML, { mode: 'xml' });
    expect(formatted).toContain('<poem xml:space="preserve">  two   spaces\n   kept <em>here</em>  </poem>');
  });

  it('is idempotent and minify round-trips', () => {
    const once = formatMarkup(TRICKY_XML, { mode: 'xml' });
    expect(formatMarkup(once, { mode: 'xml' })).toBe(once);
    const min = minifyMarkup(TRICKY_XML, { mode: 'xml', removeComments: false });
    expect(signature(min, 'xml')).toEqual(signature(TRICKY_XML, 'xml'));
    expect(min).toContain('<poem xml:space="preserve">  two   spaces\n   kept <em>here</em>  </poem>');
  });
});

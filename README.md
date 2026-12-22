# CopyMultipleURLs

Firefox extension that lets you:
- copy the **selected tabs** or **all tabs** in the window as one block of text
- copy the current page or a right-clicked link the same way
- pick among 16 formats: Markdown, HTML (text/plain and text/html), BBCode, Textile, AsciiDoc, MediaWiki, DokuWiki, Jira, reStructuredText, LaTeX, Org Mode, CSV, title + URL, title only, URL only
- open the popup with `Alt+Shift+C`, or bind a shortcut per format
- keep Markdown on by default and switch the rest on in the options page

Firefox 153 or later. The `.xpi` is signed for self-distribution rather than listed on addons.mozilla.org, so updates never arrive on their own. URLs go through [url-sanitizer](https://github.com/asamuzaK/urlSanitizer) and [DOMPurify](https://github.com/cure53/DOMPurify), and the manifest declares no data collection.

## Build

```sh
node scripts/pack-xpi.mjs   # writes dist/copymultipleurls-<version>.xpi
```

Node only, nothing to install. The packed file is unsigned: load it from `about:debugging#/runtime/this-firefox`. Released builds are signed separately.

## Credits

Fork of [url2clipboard](https://github.com/asamuzaK/url2clipboard) by [asamuzaK](https://github.com/asamuzaK), which copies one tab at a time.

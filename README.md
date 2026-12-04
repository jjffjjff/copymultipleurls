# CopyMultipleURLs

Firefox extension. Copy the titles and URLs of the selected tabs, or all tabs, in
Markdown, CSV, plain text and 11 more formats.

Fork of [url2clipboard](https://github.com/asamuzaK/url2clipboard) by
[asamuzaK](https://github.com/asamuzaK), under MPL-2.0. By
[jjffjjff](https://github.com/jjffjjff).

## Build

```sh
node scripts/pack-xpi.mjs   # writes dist/copymultipleurls-<version>.xpi
```

Needs Node only. Unsigned: load it from `about:debugging#/runtime/this-firefox`.

## License

MPL-2.0, see [LICENSE](LICENSE).

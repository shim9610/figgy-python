# References and licenses

The integration follows the public model, picking, drag/resize, export and SSOT
contracts in shim9610/figgy (reference HEAD 84aa2783caa97d679c72b5c079fb4aea8bf1040e)
and the separation of accepted model state from UI drafts in shim9610/figgy-web
(reference HEAD b15290af0f5ca83c94bf60b066f9565b7e0d878c). Their renderer code and
Studio application are not copied into this package.

Figgy's font notices are shipped in `figgyplot/licenses/`. Liberation Sans
uses the SIL Open Font License. New Computer Modern Math uses the GUST Font
License. Dewdrop Pen and Figgy Dashboard Sans use the MIT license.
The native desktop uses winit/wgpu and egui. PySide6 is optional benchmark-only tooling.
Review image attachments use arboard, image, base64 and sha2 (MIT OR Apache-2.0)
and rfd (MIT) for clipboard access, image decoding, content hashes and native file selection.
The notebook extra uses anywidget and ipywidgets under their respective licenses.

## Packaged browser kernel

Generated JS/WASM assets use upstream `figgy` web package `0.16.0-beta.4`
and `figgy-renderer` `0.19.0-beta.4` at commit
`b4813778f6cf55d6e1c34742f28c1a87db73a714`, under MIT OR Apache-2.0.
Rebuild path and asset hashes are documented in `docs/HOSTS.md` and
`python/figgyplot/assets/provenance.json`. The same bundled font licenses apply.

## Desktop UI fonts

The native egui UI embeds `epaint_default_fonts 0.36.2`'s Hack Regular,
Ubuntu Light, Noto Emoji Regular and emoji-icon-font. Their complete font
license texts are included as `python/figgyplot/licenses/LICENSE-Egui-*.txt`
(Hack/Bitstream terms, Ubuntu Font Licence, SIL OFL and icon-font MIT).

## pdf-lib

Browser PDF page-size normalization bundles pdf-lib 1.17.1 (MIT), from
https://github.com/Hopding/pdf-lib. The license is included as
`python/figgyplot/licenses/pdf-lib-MIT.txt`.

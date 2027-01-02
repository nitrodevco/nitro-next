# Nitro Studio workflow

`nitro-studio` is a hosted, multi-user web application for the assets the hotel serves: bundles,
gamedata, texts, images and the client's UI theme. It follows Habbo's hotel and client releases,
converts SWF and `.hab` libraries, and keeps one workspace per account - Habbo's latest with
the account's own changes on top - downloaded for a hotel to serve. It is separate from the client
runtime's `AssetManager`, which loads textures and bundles while the client runs.

The application is its own git repository, checked out at `packages/nitro-studio` (this repository
ignores that folder), where it is still a Yarn workspace of this repository:
`@nitrodevco/nitro-api`, `@nitrodevco/nitro-renderer` and `@nitrodevco/nitro-theme` resolve as
workspace packages. After checking it out, run `yarn install` from this repository's root, then
follow its README to run it. Preserve this workflow even when the application is not installed
locally; a missing local installation does not mean the tool is obsolete.

## Application structure

The server (`NitroStudio.Server/`) is ASP.NET Core on .NET 11; the client is React DOM, Vite and
Tailwind, served by the same server once built. Accounts, workspaces, file metadata and history live
in Postgres, file contents in a content-addressed blob store on disk. What it has in common with the
hotel is turbo-cloud's own code, a git submodule (`turbo-cloud/`): the converter and bundler
(`Turbo.Assets`), Habbo's downloads and what is built from its client (`Turbo.Habbo`). Change those
there. The README owns setup, scripts, access and the page map; `HOSTING.md` running it for others.

What its pages have in common with the client is this repository's packages, so both draw and work
things out the same way:

- the room previews run `nitro-renderer`, whole, in a frame of their own; the UI theme and template
  pages draw with `nitro-theme`, whole;
- every other page loads neither Pixi nor the engine. They take single modules: `nitro-api`'s enums
  and settings by file (`#api/...`), chat bubbles, Flash text and template reading from `nitro-theme`
  (`/chat/*`, `/flash-text/*`, `/template/*`), and an animation's frames and a particle effect's emitter
  from `nitro-renderer` (`/visualization/*`). Such a module may import only others like it; the
  Studio's `vite.config.ts` puts them in small chunks of their own, so add one it starts to use there;
- types come from the packages, never a copy (`import type` costs a page nothing).

A workspace is laid out to be served as it is (`gamedata/`, `bundled/<kind>/`, `images/...`; the
Studio's `shared/layout.ts` maps each folder to its `nitro-config.json` key). The Studio's pages
read it at `/cdn/<workspace>/...`; a download is a copy of it for the hotel to serve. A Turbo hotel
keeps the catalog's pictures and icons under `c_images/catalogue/` and the badges under
`c_images/album1584/`, as this repository's `nitro-config.json` names them, where a workspace has
them in `images/`: a hotel serving a workspace needs the addresses of its own layout for those keys.

## Gamedata and localization

- The server scans the hotel and its client releases on its own, and every workspace is brought up to
  each release by itself: furniture and the rest, texts, the UI theme, images, chat styles, effect icons
  and client data (the room content and placeholder libraries, default localizations, avatar animations
  and tables, the renderer's bitmaps). After a client revision bump, see on New at Habbo that the
  release is in, settle what My changes > Warnings lists, then download the workspace and put it where
  the hotel serves its assets.
- The workspace provides external variables, external texts, default localizations and avatar
  data. Correct imported/generated text at its source instead of patching the client to compensate.
- The avatar data the renderer starts from - the client's avatar tables and the hotel's actions and
  animations - is the avatar render library's bundle, the workspace's
  `bundled/templates/habbo-avatar-render-lib.nitro` (read from `asset.bundles.templates`, with the
  avatar additions), built from its gamedata on import and edit and before a download. The renderer compiles
  none of it in.
- The default localizations go out the same way: every `gamedata/DefaultLocalizations_<lang>.json`
  as `default_localizations_<lang>.txt` in the localization library's bundle,
  `bundled/templates/habbo-localization-com.nitro`, built on import and edit. The client parses
  one language of it at a time (`localization.default.language`, then `:lang <code>`).
- Keep `nitro-config.json` aligned with the workspace's external variables and generated asset URLs.
  Check the files actually served to the client as well as the workspace's source files.
- An update from Habbo never overwrites what the account changed itself; it leaves a warning, settled
  by keeping one's own or taking Habbo's. My changes > History lists everything the account did,
  to compare and revert; revert there rather than replacing files wholesale.
- The drift checks read a workspace's `gamedata/` from disk: point `STUDIO_GAMEDATA` at a local
  copy (a downloaded workspace, unpacked). The Studio itself keeps workspaces in its database and blob
  store, not as folders. Without `STUDIO_GAMEDATA` the checks look where it kept one before it had
  accounts (`workspacePath` in `nitro-studio.settings.json`, else `packages/nitro-studio/workspace`),
  and report the gamedata missing when that is gone.

## Integration contracts

The detailed checks are listed in [staying in step](staying-in-step.md):

- `studio.py`: furniture categories against Turbo entities; generated configuration URLs and
  placeholders against client consumers; showroom room data; custom chat-style bundle names, files,
  fields and ID ranges against the client loader.
- `hand_items.py`: hand-item action names, part names and sprite naming against the avatar renderer
  and the workspace's item library. Updates must preserve workspace-specific hand items.
- `served_gamedata.py`: exported and served avatar actions/animations against their source tables,
  accounting for hand-item parameters recorded by the builder.
- `config_keys.py` and `localization_keys.py`: imported workspace data against the keys the client
  and AS3 reference use.

These checks need the workspace's imported data; when it is missing they say so, and the run is
not a pass.

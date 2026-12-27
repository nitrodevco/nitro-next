# Hotel view reference and checks

The hotel view draws the default reception's background and implements
`WidgetContainerLayout.activate`, `onTimingCode` and `setBackgroundGraphics`. It draws the
logged-in figure through `AvatarImageWidget` and receives the AS3 promo-article and
community-goal packet data for their reception views. Navigation is through the toolbar.

## Reference findings

- AS3: `scripts/habbo-as3/com/sulake/habbo/friendbar/landingview/`.
  `layout/WidgetContainerLayout.as` decides background scheduling, visibility and retention.
- Habbo's JavaScript port:
  `scripts/habbo-js-resources/habbo-friend-bar-com/landing_view_default_dynamic_layout.xml` is the
  layout the release bundles, and `scripts/habbo-js` holds the corresponding controller, identified
  by its background names, layout names, scheduling key and method flow. This does not assert
  that an entire release matches the AS3.

`tools/references/hotel-view.json` pins the sources the hotel view was checked against. Against
the current reference folders: the bundle's layout matches the `official-default.xml` pin, not the
`layout` pin (the layout extracted from the September SWF, which differs from it); the
`WidgetContainerLayout.as` pin no longer matches `scripts/habbo-as3`. Review the differences before
repinning; never repin only to make the test pass.

```powershell
node --test packages/nitro-react/test/hotel-view/hotelView.test.mjs
```

The background-table test reads the pinned layout from an ignored local path that no longer exists
(see `packages/nitro-react/test/hotel-view/hotelView.test.mjs`), so it is always skipped for now. The other
tests cover packet field order, composer payload, schedule filtering, room-hidden updates, activation requests,
retained images and listener cleanup.

Three review items from the layout are resolved:

- `left-right_divider` starts hidden and this controller never reveals it.
- Hotel-top and logo images are remote `image.library.url` resources, not embedded bundle art.
  The existing ThemeImage/FlashBitmap path preserves their bitmap rules.
- `hideWarningIfPresent` hides the layout editor's warning unconditionally.

The six added config values follow the hotel's external variables as captured in September
(a local workbench fixture, not in the repository), with the source image-library URL used for the
unmodified reception logo (protocol-relative host normalized to HTTPS). They are a snapshot, not
refreshed from the external variables automatically.

## Verification and limits

Against the live local emulator, reception rendered with the matching timing reply and remote
artwork at 1264x569, 1172x822 and 800x600, and the toolbar's Rooms button opened the navigator
above it. Those captures were local inspection artifacts, not approved screenshot baselines, and
are not kept.

AS3 retains a layer's last URI when the new configuration omits it, and does not apply a
replacement while the layer is hidden. A focused Jev request on this was uncertain about
retention; the AS3 branch and regression tests, not that judgment, determine the implementation.

The widget slots are ported (`DynamicLayoutManager` -> `HotelViewWidgetGrid`): the hotel's
`landing.view.dynamic.slot.*` variables put `bonusrare` in slot 1 and scheduled
`widgetcontainer`s in slots 2-5, each asking the timing code of its own schedule and drawing
the `generic` widget that code names (`caption`, `subcaption`, `bodytext`, `spacing`,
`catalogbutton`, `internallinkbutton`, `link`, `customtimer` with the window manager's
`CountdownWidget`). The reception, the grid, the generic widget and its elements, the promo
article and the empty widget container are drawn from their `habbo-friend-bar-com` templates
(`landing_view_default_dynamic_layout`, `dynamic_widget_grid`, `generic_widget`, `element_*`,
`promo_article`, `widget_container_widget`). A live emulator capture showed the bonus rare and
four scheduled promos, with offsets, pane gap and row spacing matching a capture from the AIR
client. Only the slot and code variables of the current schedule are in `nitro-config.json`.

Captions use the layout's `spacing="-0.6"`, which the advanced layouts add to the pen after each
glyph; Sulake's JS build refused it (`native letterSpacing is not implemented yet`) and dropped
those captions to browser text. At 0 no step changes; the letter-spacing path was not
hash-checked against the original renderer.

Still open: the caption's `max_lines="2"` is not enforced, and the new-identity override
(`landing.view.new_identity_override_enabled`) and a layout named by `landing.view.layoutxml` are not
ported. What the widgets' buttons cannot open yet is in [feature gaps](../docs/feature-gaps.md).

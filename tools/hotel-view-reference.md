# Hotel view reference and checks

The hotel view draws the default reception's background and implements
`WidgetContainerLayout.activate`, `onTimingCode` and `setBackgroundGraphics`. It draws the
logged-in figure through `AvatarImageWidget` and receives the AS3 promo-article and
community-goal packet data for their reception views. Navigation is through the toolbar.

## Reference findings

- AS3: `scripts/habbo-as3/com/sulake/habbo/friendbar/landingview/`.
  `layout/WidgetContainerLayout.as` decides background scheduling, visibility and retention: a layer
  keeps its last URI when the new configuration omits it, and takes no replacement while it is hidden.
- Habbo's JavaScript port:
  `scripts/habbo-js-resources/habbo-friend-bar-com/landing_view_default_dynamic_layout.xml` is the
  layout the release bundles, and `scripts/habbo-js` holds the corresponding controller, identified
  by its background names, layout names, scheduling key and method flow.
- `left-right_divider` starts hidden and this controller never reveals it.
- Hotel-top and logo images are remote `image.library.url` resources, not embedded bundle art.
- `hideWarningIfPresent` hides the layout editor's warning unconditionally.

The widget slots are `DynamicLayoutManager`'s (`HotelViewWidgetGrid`): the hotel's
`landing.view.dynamic.slot.*` variables name each slot's widget, and a `widgetcontainer` asks the
timing code of its own schedule and draws the `generic` widget that code names. The reception, the
grid and the widgets draw from their `habbo-friend-bar-com` templates.

The `landing.view.*` values in `nitro-config.json` are a snapshot of the hotel's external variables,
not refreshed from them automatically, with the slot and code variables of the current schedule only.
Their pictures are named under `${image.library.url}`, the hotel's own image library.

## Checks

```powershell
node --test packages/nitro-react/test/hotel-view/hotelView.test.mjs
```

It covers packet field order, composer payload, schedule filtering, room-hidden updates, activation
requests, retained images and listener cleanup. The background-table test needs the pinned layout at an
ignored local path and is skipped without it.

`tools/references/hotel-view.json` pins the sources the hotel view was checked against. Against the
current reference folders, the bundle's layout matches the `official-default.xml` pin, not the `layout`
pin (the layout of the September SWF, which differs from it), and the `WidgetContainerLayout.as` pin does
not match `scripts/habbo-as3`. Review the differences before repinning; never repin only to make the test
pass.

## Still open

- A caption's `max_lines="2"` is not enforced.
- The new-identity override (`landing.view.new_identity_override_enabled`) and a layout named by
  `landing.view.layoutxml` are not ported.

What the widgets' buttons cannot open yet is in [feature gaps](../docs/feature-gaps.md).

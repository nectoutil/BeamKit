# Necto Popper

Positions a floating element, such as a popover, tooltip or menu, next to
another element in Phoenix LiveView.

The server renders the markup and the options. The position is worked out in
the browser by a LiveView hook built on
[`@necto/popper`](https://www.npmjs.com/package/@necto/popper), the same
positioning code Necto's React packages use.

## Installation

Add `necto_popper` to your dependencies in `mix.exs`:

```elixir
def deps do
  [
    {:necto_popper, "~> 0.1.0"}
  ]
end
```

Then register the hook where your LiveSocket is created, usually
`assets/js/app.js`. The hook is bundled with the package, so there is nothing
to install from npm:

```js
import { hooks as nectoPopperHooks } from "necto_popper"

const liveSocket = new LiveSocket("/live", Socket, {
  hooks: { ...nectoPopperHooks }
})
```

## Usage

```heex
<button id="filters-button" phx-click={Necto.Popper.toggle("filters")}>
  Filters
</button>

<Necto.Popper.popper id="filters" reference="#filters-button" placement="bottom-start" offset={8}>
  Filter options
  <Necto.Popper.arrow class="arrow" />
</Necto.Popper.popper>
```

`show/2`, `hide/2` and `toggle/2` return `Phoenix.LiveView.JS` commands, so
opening and closing happen in the browser with no round trip to the server.

### Options

| Attribute | Default | Description |
| --- | --- | --- |
| `reference` | required | A CSS selector for the element to position against. |
| `placement` | `"bottom"` | A side (`top`, `right`, `bottom`, `left`), optionally with `-start` or `-end`. |
| `strategy` | `"absolute"` | The CSS `position` used. Use `"fixed"` when an ancestor clips its overflow. |
| `offset` | `0` | The gap in pixels between the two elements. |
| `flip` | `true` | Moves to the opposite side when there is no room. |
| `shift` | `true` | Slides along the reference to stay in view. |
| `padding` | `0` | Space in pixels to keep from the edge of the viewport. |
| `open` | `false` | Whether it starts out open. |
| `tag` | `"div"` | The HTML tag to render. |

### Styling

While it is open, the hook keeps these on the element:

- inline `position`, `left` and `top`
- `data-side` and `data-align`, for the placement used after any flipping
- `data-reference-hidden`, when the reference has scrolled out of view

`data-state` is `open` or `closed`, and the `hidden` attribute follows it.

```css
[data-necto-popper][data-side="bottom"] { transform-origin: top; }
[data-necto-popper][data-reference-hidden] { visibility: hidden; }
```

## Development

The hook's source is in `assets/js`. It is bundled into `priv/static`, which
is what the package ships. The bundle is not kept in the repository:
`mix hex.build` and `mix hex.publish` build it first.

```sh
mix assets.test
mix assets.build
```

## License

MIT. See [LICENSE](https://github.com/nectoutil/BeamKit/blob/main/LICENSE).

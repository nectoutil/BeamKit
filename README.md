# BeamKit

Standardized, modular libraries for building production applications on BEAM, for Elixir and Erlang.

## Packages

BeamKit is a Mix umbrella project. Each folder under `apps/` is published to
Hex as its own package.

| App | Hex name | Description |
| --- | --- | --- |
| [`apps/necto`](apps/necto) | `necto` | Necto's standard library for Elixir. |
| [`apps/necto_popper`](apps/necto_popper) | `necto_popper` | Positions popovers, tooltips and menus next to an element in Phoenix LiveView. |

## Development

The Erlang and Elixir versions are pinned in `.tool-versions`, which both
[mise](https://mise.jdx.dev) and [asdf](https://asdf-vm.com) read:

```sh
mise install
mix deps.get
```

From the root, Mix commands run across every app. `mix check` runs what CI
runs: the format check, a compile with warnings as errors, and the tests. To
work on one app, run the same commands from its folder.

## Adding a package

```sh
cd apps
mix new necto_strings --module Necto.Strings
```

Inside an umbrella, `mix new` sets the app up to share the root `_build`,
`deps` and `mix.lock`. Then copy the `package` and `docs` settings from
`apps/necto/mix.exs`, delete the generated `.gitignore`, and add a row to the
table above.

## License

MIT. See [LICENSE](LICENSE).

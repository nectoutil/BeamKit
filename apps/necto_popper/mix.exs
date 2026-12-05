# Copyright (c) Corinvo, LLC. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

defmodule Necto.Popper.MixProject do
  use Mix.Project

  @version "0.1.0"
  @source_url "https://github.com/nectoutil/BeamKit"

  def project do
    [
      app: :necto_popper,
      version: @version,
      build_path: "../../_build",
      config_path: "../../config/config.exs",
      deps_path: "../../deps",
      lockfile: "../../mix.lock",
      elixir: "~> 1.20",
      start_permanent: Mix.env() == :prod,
      deps: deps(),
      aliases: aliases(),

      # Hex
      description:
        "Positions popovers, tooltips and menus next to an element in Phoenix LiveView.",
      package: package(),

      # Docs
      name: "Necto Popper",
      source_url: @source_url,
      homepage_url: "https://necto.dev",
      docs: docs()
    ]
  end

  def application do
    [
      extra_applications: [:logger]
    ]
  end

  defp deps do
    [
      {:phoenix_live_view, "~> 1.0"},
      {:jason, "~> 1.4", only: [:dev, :test]},
      {:esbuild, "~> 0.10", only: [:dev, :test], runtime: false},
      {:ex_doc, "~> 0.40", only: :dev, runtime: false}
    ]
  end

  # The JavaScript hook is bundled into priv/static, which is what the package
  # ships. The bundle is not kept in the repository, so building or publishing
  # the package always builds it first.
  defp aliases do
    [
      "assets.setup": ["cmd --cd assets pnpm install --frozen-lockfile"],
      "assets.build": [
        "assets.setup",
        "esbuild.install --if-missing",
        "esbuild necto_popper_esm",
        "esbuild necto_popper_cjs"
      ],
      "assets.test": ["assets.setup", "cmd --cd assets pnpm test"],
      "hex.build": ["assets.build", "hex.build"],
      "hex.publish": ["assets.build", "hex.publish"]
    ]
  end

  defp package do
    [
      licenses: ["MIT"],
      links: %{"GitHub" => @source_url},
      files: ~w(lib priv/static package.json .formatter.exs mix.exs README.md LICENSE)
    ]
  end

  defp docs do
    [
      main: "Necto.Popper",
      source_ref: "necto_popper-v#{@version}",
      source_url_pattern:
        "#{@source_url}/blob/necto_popper-v#{@version}/apps/necto_popper/%{path}#L%{line}",
      extras: ["README.md"]
    ]
  end
end

# Copyright (c) Corinvo, LLC. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

defmodule Necto.MixProject do
  use Mix.Project

  @version "0.1.0"
  @source_url "https://github.com/nectoutil/BeamKit"

  def project do
    [
      app: :necto,
      version: @version,
      build_path: "../../_build",
      config_path: "../../config/config.exs",
      deps_path: "../../deps",
      lockfile: "../../mix.lock",
      elixir: "~> 1.20",
      start_permanent: Mix.env() == :prod,
      deps: deps(),

      # Hex
      description: "Necto's standard library for Elixir.",
      package: package(),

      # Docs
      name: "Necto",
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
      {:ex_doc, "~> 0.40", only: :dev, runtime: false}
    ]
  end

  defp package do
    [
      licenses: ["MIT"],
      links: %{"GitHub" => @source_url},
      files: ~w(lib .formatter.exs mix.exs README.md LICENSE)
    ]
  end

  defp docs do
    [
      main: "Necto",
      source_ref: "necto-v#{@version}",
      source_url_pattern: "#{@source_url}/blob/necto-v#{@version}/apps/necto/%{path}#L%{line}",
      extras: ["README.md"]
    ]
  end
end

# Copyright (c) Corinvo, LLC. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

# Shared by every app in the umbrella. Libraries should not need configuration
# of their own here; this file is for tooling and tests.
import Config

# Bundles the necto_popper LiveView hook, with @necto/popper inside it, so a
# Phoenix app can import it from its deps folder without installing anything
# from npm. Run with "mix assets.build" from apps/necto_popper.
popper_bundle = fn format, file ->
  [
    args:
      ~w(js/index.js --bundle --target=es2020 --legal-comments=none) ++
        ["--format=#{format}", "--outfile=../priv/static/#{file}"],
    cd: Path.expand("../apps/necto_popper/assets", __DIR__)
  ]
end

config :esbuild,
  version: "0.25.4",
  necto_popper_esm: popper_bundle.("esm", "necto_popper.mjs"),
  necto_popper_cjs: popper_bundle.("cjs", "necto_popper.cjs")

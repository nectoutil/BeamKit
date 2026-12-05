# Copyright (c) Corinvo, LLC. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

defmodule NectoTest do
  use ExUnit.Case, async: true

  test "the application is loaded with the version from mix.exs" do
    assert Application.spec(:necto, :vsn) == to_charlist(Mix.Project.config()[:version])
  end

  test "the root module is documented" do
    assert {:docs_v1, _, :elixir, _, %{"en" => doc}, _, _} = Code.fetch_docs(Necto)
    assert doc =~ "standard library"
  end
end

# Copyright (c) Corinvo, LLC. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

defmodule Necto.PopperTest do
  use ExUnit.Case, async: true

  import Phoenix.Component
  import Phoenix.LiveViewTest

  alias Phoenix.LiveView.JS

  # The value of an attribute on the first tag of the rendered HTML, or nil.
  # An attribute without a value comes back as an empty string.
  defp attribute(html, name) do
    [tag | _] = Regex.run(~r/<[^>]+>/, html)

    case Regex.run(~r/\s#{Regex.escape(name)}(?:="([^"]*)")?(?=[\s>])/, tag) do
      [_, value] -> value
      [_] -> ""
      nil -> nil
    end
  end

  describe "popper/1" do
    test "renders a div wired to the hook, with its content" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper id="menu" reference="#menu-button">Menu items</Necto.Popper.popper>
        """)

      assert html =~ ~r/^\s*<div\s/
      assert html =~ "Menu items"
      assert attribute(html, "id") == "menu"
      assert attribute(html, "phx-hook") == "NectoPopper"
      assert attribute(html, "data-necto-popper") == ""
      assert attribute(html, "data-reference") == "#menu-button"
    end

    test "uses the documented defaults" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper id="menu" reference="#menu-button">Menu</Necto.Popper.popper>
        """)

      assert attribute(html, "data-placement") == "bottom"
      assert attribute(html, "data-strategy") == "absolute"
      assert attribute(html, "data-offset") == "0"
      assert attribute(html, "data-flip") == "true"
      assert attribute(html, "data-shift") == "true"
      assert attribute(html, "data-padding") == "0"
    end

    test "starts closed and hidden" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper id="menu" reference="#menu-button">Menu</Necto.Popper.popper>
        """)

      assert attribute(html, "data-state") == "closed"
      assert attribute(html, "hidden") == ""
    end

    test "open renders it open and not hidden" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper id="menu" reference="#menu-button" open>Menu</Necto.Popper.popper>
        """)

      assert attribute(html, "data-state") == "open"
      assert attribute(html, "hidden") == nil
    end

    test "passes every option to the hook as a data attribute" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper
          id="menu"
          reference="[data-menu-button]"
          placement="top-end"
          strategy="fixed"
          offset={12}
          flip={false}
          shift={false}
          padding={8}
        >
          Menu
        </Necto.Popper.popper>
        """)

      assert attribute(html, "data-reference") == "[data-menu-button]"
      assert attribute(html, "data-placement") == "top-end"
      assert attribute(html, "data-strategy") == "fixed"
      assert attribute(html, "data-offset") == "12"
      assert attribute(html, "data-flip") == "false"
      assert attribute(html, "data-shift") == "false"
      assert attribute(html, "data-padding") == "8"
    end

    test "renders the given tag and passes other attributes through" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper
          id="menu"
          reference="#b"
          tag="ul"
          class="menu"
          role="menu"
          aria-label="Actions"
        >
          <li>One</li>
        </Necto.Popper.popper>
        """)

      assert html =~ ~r/^\s*<ul\s/
      assert html =~ "</ul>"
      assert html =~ "<li>One</li>"
      assert attribute(html, "class") == "menu"
      assert attribute(html, "role") == "menu"
      assert attribute(html, "aria-label") == "Actions"
    end

    test "accepts every placement" do
      assert length(Necto.Popper.placements()) == 12

      for placement <- Necto.Popper.placements() do
        assigns = %{placement: placement}

        html =
          rendered_to_string(~H"""
          <Necto.Popper.popper id="menu" reference="#b" placement={@placement}>Menu</Necto.Popper.popper>
          """)

        assert attribute(html, "data-placement") == placement
      end
    end

    test "escapes the reference selector" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper id="menu" reference={~s([data-name="a&b"])}>Menu</Necto.Popper.popper>
        """)

      assert html =~ ~s(data-reference="[data-name=&quot;a&amp;b&quot;]")
    end
  end

  describe "arrow/1" do
    test "renders a hidden-from-assistive-technology marker element" do
      assigns = %{}

      html = rendered_to_string(~H"<Necto.Popper.arrow />")

      assert html =~ ~r/^\s*<div\s/
      assert attribute(html, "data-necto-popper-arrow") == ""
      assert attribute(html, "aria-hidden") == "true"
      assert attribute(html, "data-padding") == "0"
    end

    test "takes a padding, a tag, other attributes and content" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.arrow tag="span" padding={6} class="tip-arrow">▲</Necto.Popper.arrow>
        """)

      assert html =~ ~r/^\s*<span\s/
      assert html =~ "▲"
      assert attribute(html, "data-padding") == "6"
      assert attribute(html, "class") == "tip-arrow"
    end

    test "renders inside a popper" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <Necto.Popper.popper id="tip" reference="#help">
          Help <Necto.Popper.arrow />
        </Necto.Popper.popper>
        """)

      assert html =~ ~r/<div[^>]*id="tip"[^>]*>\s*Help\s*<div[^>]*data-necto-popper-arrow/
    end
  end

  describe "show/2, hide/2 and toggle/2" do
    test "show sets the state to open on the popper" do
      assert %JS{ops: [["set_attr", %{attr: ["data-state", "open"], to: "#menu"}]]} =
               Necto.Popper.show("menu")
    end

    test "hide sets the state to closed on the popper" do
      assert %JS{ops: [["set_attr", %{attr: ["data-state", "closed"], to: "#menu"}]]} =
               Necto.Popper.hide("menu")
    end

    test "toggle switches the state between open and closed" do
      assert %JS{ops: [["toggle_attr", %{attr: ["data-state", "open", "closed"], to: "#menu"}]]} =
               Necto.Popper.toggle("menu")
    end

    test "each can be chained after other commands" do
      for command <- [&Necto.Popper.show/2, &Necto.Popper.hide/2, &Necto.Popper.toggle/2] do
        assert %JS{ops: [["push", %{event: "opened"}], [_, %{to: "#menu"}]]} =
                 JS.push("opened") |> command.("menu")
      end
    end

    test "each renders as a phx-click value" do
      assigns = %{}

      html =
        rendered_to_string(~H"""
        <button phx-click={Necto.Popper.toggle("menu")}>Menu</button>
        """)

      assert html =~ "toggle_attr"
      assert html =~ "#menu"
    end
  end
end

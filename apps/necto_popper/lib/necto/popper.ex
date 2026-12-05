# Copyright (c) Corinvo, LLC. and affiliates.
#
# This source code is licensed under the MIT license found in the
# LICENSE file in the root directory of this source tree.

defmodule Necto.Popper do
  @moduledoc """
  Positions a floating element, such as a popover, tooltip or menu, next to
  another element in Phoenix LiveView. See the README for setup and usage.
  """

  use Phoenix.Component

  alias Phoenix.LiveView.JS

  @sides ~w(top right bottom left)
  @placements for side <- @sides, suffix <- ["", "-start", "-end"], do: side <> suffix

  @doc "The placements a popper can be given."
  @spec placements() :: [String.t()]
  def placements, do: @placements

  @doc "Renders an element that the `NectoPopper` hook positions next to `reference`."
  attr :id, :string, required: true
  attr :reference, :string, required: true
  attr :placement, :string, default: "bottom", values: @placements
  attr :strategy, :string, default: "absolute", values: ~w(absolute fixed)
  attr :offset, :integer, default: 0
  attr :flip, :boolean, default: true
  attr :shift, :boolean, default: true
  attr :padding, :integer, default: 0
  attr :open, :boolean, default: false
  attr :tag, :string, default: "div"
  attr :rest, :global

  slot :inner_block, required: true

  def popper(assigns) do
    ~H"""
    <.dynamic_tag
      tag_name={@tag}
      id={@id}
      phx-hook="NectoPopper"
      data-necto-popper
      data-reference={@reference}
      data-placement={@placement}
      data-strategy={@strategy}
      data-offset={@offset}
      data-flip={to_string(@flip)}
      data-shift={to_string(@shift)}
      data-padding={@padding}
      data-state={if @open, do: "open", else: "closed"}
      hidden={!@open}
      {@rest}
    >
      {render_slot(@inner_block)}
    </.dynamic_tag>
    """
  end

  @doc "Renders the arrow of a popper. Place it inside `popper/1`."
  attr :padding, :integer, default: 0
  attr :tag, :string, default: "div"
  attr :rest, :global

  slot :inner_block

  def arrow(assigns) do
    ~H"""
    <.dynamic_tag
      tag_name={@tag}
      data-necto-popper-arrow
      data-padding={@padding}
      aria-hidden="true"
      {@rest}
    >
      {render_slot(@inner_block)}
    </.dynamic_tag>
    """
  end

  @doc "Opens the popper with the given id."
  @spec show(JS.t(), String.t()) :: JS.t()
  def show(js \\ %JS{}, id) when is_binary(id) do
    JS.set_attribute(js, {"data-state", "open"}, to: "#" <> id)
  end

  @doc "Closes the popper with the given id."
  @spec hide(JS.t(), String.t()) :: JS.t()
  def hide(js \\ %JS{}, id) when is_binary(id) do
    JS.set_attribute(js, {"data-state", "closed"}, to: "#" <> id)
  end

  @doc "Opens the popper with the given id if it is closed, and closes it if it is open."
  @spec toggle(JS.t(), String.t()) :: JS.t()
  def toggle(js \\ %JS{}, id) when is_binary(id) do
    JS.toggle_attribute(js, {"data-state", "open", "closed"}, to: "#" <> id)
  end
end

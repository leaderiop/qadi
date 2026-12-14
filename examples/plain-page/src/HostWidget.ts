/**
 * A host component with its own open shadow root, holding the marker a registered guard stands for.
 *
 * The lens must find a guard inside a shadow root it does not own, so the marker is not reachable by a
 * selector from the page's document: only by descending into this root. With the `focusable` attribute the
 * marker holds a button, so a keyboard can reach a guarded element inside the root and pick it (Enter clicks it).
 */
export const MARKER_TEXT = "Widget action";

export class HostWidget extends HTMLElement {
  /** The element a gate writer registers; present once the widget is connected. */
  marker: HTMLElement | undefined;

  connectedCallback(): void {
    if (this.shadowRoot !== null) return;
    const root = this.attachShadow({ mode: "open" });
    const marker = document.createElement("span");
    marker.setAttribute("data-testid", "widget-marker");
    if (this.hasAttribute("focusable")) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = MARKER_TEXT;
      marker.append(button);
    } else marker.textContent = MARKER_TEXT;
    root.append(marker);
    this.marker = marker;
  }
}

export const defineHostWidget = (): void => {
  if (customElements.get("host-widget") === undefined) customElements.define("host-widget", HostWidget);
};

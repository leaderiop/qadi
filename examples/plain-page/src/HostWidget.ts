/**
 * A host component with its own open shadow root, holding the marker a registered guard stands for.
 *
 * The lens must find a guard inside a shadow root it does not own, so the marker is not reachable by a
 * selector from the page's document: only by descending into this root.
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
    marker.textContent = MARKER_TEXT;
    root.append(marker);
    this.marker = marker;
  }
}

export const defineHostWidget = (): void => {
  if (customElements.get("host-widget") === undefined) customElements.define("host-widget", HostWidget);
};

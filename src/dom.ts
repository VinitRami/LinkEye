// Tiny element builders. Text always goes in as a text node, so nothing a visitor pastes or a remote
// site returns can ever become markup. There is no innerHTML anywhere in this project.

export type Child = Node | string | null | false | undefined;
type Attrs = Record<string, string | undefined>;

function fill(el: Element, attrs: Attrs, kids: Child[]): void {
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined) el.setAttribute(name, value);
  }
  for (const kid of kids) {
    if (kid) el.append(kid);
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...kids: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  fill(el, attrs, kids);
  return el;
}

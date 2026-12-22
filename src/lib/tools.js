// The tools listed on /tools, in display order. To add one: build its page at
// src/pages/tools/<slug>.js and add an entry here; the card grid picks it up.
export const TOOLS = [
  {
    slug: 'repeat-timer',
    name: 'Repeat timer',
    description: 'A repeating countdown that plays a soft marimba sound each time it reaches zero.',
  },
];

export function toolHref(tool) {
  return `/tools/${tool.slug}`;
}

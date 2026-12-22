// The tools listed on /tools, in display order. To add one: build its page at
// src/pages/tools/<slug>.js and add an entry here; the card grid picks it up.
export const TOOLS = [
  {
    slug: 'stretch-timer',
    name: 'Stretch timer',
    description: 'A repeating countdown that plays a soft marimba sound each time a stretch is up.',
  },
];

export function toolHref(tool) {
  return `/tools/${tool.slug}`;
}

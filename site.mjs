/**
 * The site, as a reader navigates it: tabs, and the pages under each.
 *
 * This is the one registration a page needs. A `.md` page that is not listed
 * here fails the build, and so does an entry here with no page behind it, so
 * the navigation cannot fall behind the content or point at nothing.
 *
 * URLs stay flat — a page's URL is its slug, whichever tab it sits under — so
 * moving a page between tabs never breaks a link to it.
 */
export const TABS = [
  {
    id: 'start',
    label: 'Start',
    pages: [
      { slug: 'index', label: 'Get started' },
      { slug: 'quickstart', label: 'Quickstart' },
      { slug: 'system-requirements', label: 'System requirements' },
      { slug: 'build-your-first-harness', label: 'Build your first harness' },
    ],
  },
  {
    id: 'build',
    label: 'Build',
    pages: [
      { slug: 'agents', label: 'Agents and orchestration' },
      { slug: 'tools', label: 'Tools' },
      { slug: 'tool-hooks', label: 'Tool hooks and guards' },
      { slug: 'typed-decisions', label: 'Typed Decisions from LLMs' },
      { slug: 'agent-policy', label: 'Agent policy' },
      { slug: 'human-approval', label: 'Human approval' },
      { slug: 'prompts', label: 'Prompts' },
      { slug: 'settings', label: 'Settings' },
      { slug: 'models', label: 'Models' },
      { slug: 'services', label: 'Services' },
      { slug: 'runtimes', label: 'Runtimes' },
      { slug: 'retrieval', label: 'Retrieval' },
      { slug: 'attachments', label: 'Attachments and documents' },
      { slug: 'interface', label: 'The interface' },
      { slug: 'testing', label: 'Testing' },
    ],
  },
  {
    id: 'video',
    label: 'Video',
    pages: [
      { slug: 'video', label: 'Video' },
      { slug: 'video-input', label: 'Video input' },
      { slug: 'video-storage', label: 'Content-addressed video storage' },
      { slug: 'video-inference', label: 'Video inference' },
      { slug: 'video-search', label: 'Search inside video' },
      { slug: 'video-playback', label: 'Playback and citations' },
      { slug: 'video-configuration', label: 'Configuring video' },
      { slug: 'video-protocol', label: 'Video protocol reference' },
      { slug: 'video-verification', label: 'How video is verified' },
    ],
  },
  {
    id: 'live',
    label: 'Live',
    pages: [
      { slug: 'live', label: 'Live' },
      { slug: 'live-hearing', label: 'Hearing' },
      { slug: 'live-speaking', label: 'Speaking' },
      { slug: 'live-protocol', label: 'Live protocol reference' },
      { slug: 'two-way-audio', label: 'Two-way audio with the model' },
    ],
  },
  {
    id: 'abilities',
    label: 'Abilities',
    pages: [
      { slug: 'abilities', label: 'Overview' },
      { slug: 'build-an-ability', label: 'Build an ability' },
      { slug: 'publish-and-install', label: 'Publish and install' },
      { slug: 'ability-security', label: 'Security model' },
      { slug: 'first-party-abilities', label: 'First-party abilities' },
    ],
  },
  {
    id: 'run',
    label: 'Run & ship',
    pages: [
      { slug: 'where-a-harness-runs', label: 'Where a harness runs' },
      { slug: 'ship', label: 'Ship a desktop app' },
      { slug: 'serve', label: 'Serve to many users' },
      { slug: 'project-root', label: 'Choose where the work lives' },
      { slug: 'traces', label: 'Debug with traces' },
      { slug: 'troubleshooting', label: 'Troubleshooting' },
    ],
  },
  {
    id: 'understand',
    label: 'Understand',
    pages: [
      { slug: 'structured-concurrency', label: 'Structured concurrency' },
      { slug: 'thinking-in-lloyal', label: 'Thinking in Lloyal' },
      { slug: 'advanced-patterns', label: 'Advanced patterns' },
      { slug: 'continuous-context', label: 'Continuous Context' },
      { slug: 'agent-policy-and-context-pressure', label: 'Adaptive compute' },
      { slug: 'scheduler', label: 'The scheduler' },
      { slug: 'focal-lens', label: 'Focus' },
    ],
  },
  {
    id: 'reference',
    label: 'Reference',
    pages: [
      { slug: 'cli', label: 'CLI' },
      { slug: 'harness-yml', label: 'harness.yml' },
      { slug: 'lookup', label: 'Lookup' },
      { slug: 'service-kinds', label: 'Adding a service kind' },
    ],
  },
];

/**
 * Pages that are published but deliberately kept out of the navigation.
 * `licensing/publisher-tos` is linked from the publisher console's terms
 * checkbox, at `#publisher-terms-of-service`, and from nowhere a reader browses.
 */
// The FAQ is discoverable from the shared footer without adding a product-docs tab.
export const HIDDEN = ['licensing/publisher-tos', 'licensing/faq'];

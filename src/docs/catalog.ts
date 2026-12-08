export interface PropRow {
  name: string
  type: string
  default?: string
  description: string
}

export interface CatalogItem {
  slug: string
  title: string
  name: string
  verb: string
  entry: string
  signature: string
  summary: string
  when: string[]
  deps: string[]
  props: PropRow[]
}

export interface RegistryItem {
  name: string
  title: string
  description: string
  entries: string[]
  deps: string[]
}

const UI_SDK_DEPS = ['@ui-sdk/core', '@ui-sdk/vue']

export const CATALOG: CatalogItem[] = [
  {
    slug: 'button',
    title: 'Button',
    name: 'GlassButton',
    verb: 'Press',
    entry: 'src/components/liquid-glass/glass-button.ts',
    signature: 'Single glass trigger with gel pull, swell highlight, pending promise lock, and blur swap.',
    summary:
      'Built on UI SDK Button for full keyboard, ARIA, and async pending semantics while the WebGL2 engine renders clear or tinted liquid glass.',
    when: [
      'Use for primary actions over colourful UI, toolbars, and navigation links (`as-child`).',
      'Return a Promise from `onClick` / `@click` to hold the button in pending state automatically.',
      'Change text or icons inside the default slot and `GlassSwap` animates the transition letter-by-letter.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Refracts the backdrop behind it or tints its own CSS background.' },
      { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", description: 'Control height and horizontal padding preset.' },
      { name: 'tint', type: 'number', default: '0.6', description: 'Tinted glass saturation/opacity balance (0 to 1).' },
      { name: 'pull', type: 'boolean', default: 'true', description: 'Stretches the gel toward a held pointer dragging away.' },
      { name: 'asChild', type: 'boolean', default: 'false', description: 'Merges glass props and layer onto the single child element (`<a>`, router link).' },
      { name: 'iconPosition', type: "'start' | 'end'", default: "'start'", description: 'Places `#icon` slot or `icon` prop before or after the label.' },
      { name: 'tempo', type: "'default' | 'quick'", default: '—', description: 'Overrides spring speed locally.' },
    ],
  },
  {
    slug: 'action-button',
    title: 'Action Button',
    name: 'GlassActionButton',
    verb: 'Merge',
    entry: 'src/components/liquid-glass/glass-action-button.ts',
    signature: 'Button with an orbiting droplet that merges in during async work and pulses on completion.',
    summary:
      'Runs an async handler through idle, pending, success, and error states, merging a satellite glass droplet into the capsule and optionally sweeping the whole page.',
    when: [
      'Use for one-shot mutations like Save, Publish, Deploy, or Sync where progress lives inside the trigger.',
      'Enable `sweep` on success to hand off seamlessly into a full-page `sweepPage` transition.',
    ],
    deps: [],
    props: [
      { name: 'onAction', type: '() => void | Promise<unknown>', default: 'required', description: 'Work executed on press; unresolved Promise shows spinner and merges droplet.' },
      { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Clear backdrop refraction or tinted glass surface.' },
      { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", description: 'Capsule sizing.' },
      { name: 'sweep', type: 'boolean | GlassSweepOptions', default: 'false', description: 'Fires `sweepPage` radially from the button when the action succeeds.' },
      { name: 'pendingLabel', type: 'string | VNode', default: '—', description: 'Label shown while the async action is running.' },
      { name: 'successLabel', type: 'string | VNode', default: '—', description: 'Label shown after resolution.' },
      { name: 'errorLabel', type: 'string | VNode', default: '—', description: 'Label shown if the Promise rejects.' },
      { name: 'resetKey', type: 'unknown', default: '—', description: 'Changing this value resets state back to idle.' },
    ],
  },
  {
    slug: 'tabs',
    title: 'Tabs',
    name: 'GlassTabs',
    verb: 'Travel',
    entry: 'src/components/liquid-glass/glass-tabs.ts',
    signature: 'Segmented tabs with a travelling liquid lens driven on the WebGL2 frame.',
    summary:
      'Combines UI SDK SegmentedControl accessibility with a spring-driven refractive glass lens (`GlassLens`) that stretches as it glides between tabs.',
    when: [
      'Use for 2–6 mutually exclusive views inside the same screen context.',
      'Bind with `v-model` in Vue templates (`value` / `defaultValue` also supported).',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'options', type: 'GlassTabOption[]', default: 'required', description: 'Array of `{ value, label, icon? }` tab definitions.' },
      { name: 'modelValue / value', type: 'string | null', default: '—', description: 'Controlled active tab value (`v-model`).' },
      { name: 'highlightClassName', type: 'string', default: "'bg-white dark:bg-neutral-700'", description: 'Classes applied to the active glass lens pill.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Track and pill height.' },
    ],
  },
  {
    slug: 'badge',
    title: 'Badge',
    name: 'GlassBadge',
    verb: 'Flow',
    entry: 'src/components/liquid-glass/glass-badge.ts',
    signature: 'Compact glass pill that optionally reacts to pointer hover and press.',
    summary:
      'Renders status pills, tags, and floating chips as genuine surface glass. Leave `interactive` off for static markers or enable it for clickable filters.',
    when: [
      'Use for status indicators, category chips, and compact metadata floating over media or colour fields.',
      'Set `interactive` to enable spring press feedback when paired with a click handler.',
    ],
    deps: [],
    props: [
      { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Clear lens or tinted pill surface.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Badge height and font scale.' },
      { name: 'interactive', type: 'boolean', default: 'false', description: 'Swells on press when clickable.' },
      { name: 'pull', type: 'boolean', default: 'true', description: 'Pulls gently toward pointer drag.' },
      { name: 'iconPosition', type: "'start' | 'end'", default: "'start'", description: 'Positions `#icon` or `icon` relative to text.' },
    ],
  },
  {
    slug: 'slide-to-confirm',
    title: 'Slide to Confirm',
    name: 'GlassSlideToConfirm',
    verb: 'Drag',
    entry: 'src/components/liquid-glass/glass-slide-to-confirm.ts',
    signature: 'High-friction drag rail with spring velocity, shimmer label, and confirm glow.',
    summary:
      'Requires an intentional pointer drag across the rail before invoking `onConfirm`, lighting the white thumb with a refractive halo upon completion.',
    when: [
      'Use for irreversible commits, payments, unlocks, or pairing directly with `sweepPage` for full-screen reveals.',
      'Keyboard users can activate with Space / Enter when focused.',
    ],
    deps: [],
    props: [
      { name: 'onConfirm', type: '() => void | Promise<void>', default: '—', description: 'Called when dragged past threshold or activated.' },
      { name: 'label', type: 'string', default: "'Slide to confirm'", description: 'Idle prompt across the track.' },
      { name: 'confirmLabel', type: 'string', default: "'Confirmed'", description: 'Text revealed after completion.' },
      { name: 'size', type: "'md' | 'lg'", default: "'lg'", description: 'Track height (`md` or `lg`).' },
      { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Track glass style.' },
      { name: 'resetOnSuccess', type: 'boolean', default: 'false', description: 'Rewinds the slider automatically after `resetDelay`.' },
    ],
  },
  {
    slug: 'card',
    title: 'Card',
    name: 'GlassCard',
    verb: 'Hold',
    entry: 'src/components/liquid-glass/glass-card.ts',
    signature: 'Frosted surface container that bends static or animated DOM backdrops.',
    summary:
      'Provides surface glass with optional frost blur, pointer swell, hover scale, and `live` continuous snapshot capture when animating elements sit behind it.',
    when: [
      'Use as a surface container for dashboard panels, media overlays, and floating summaries.',
      'Set `live` only when the backdrop behind the card animates continuously.',
    ],
    deps: [],
    props: [
      { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Clear lens or tinted card body.' },
      { name: 'tint', type: 'number', default: '0.6', description: 'Glass tint balance.' },
      { name: 'blur', type: 'number', default: '0', description: 'Additional gaussian frost blur behind the lens.' },
      { name: 'hover', type: 'boolean', default: 'false', description: 'Subtle hover lift when enabled.' },
      { name: 'press', type: 'boolean', default: 'false', description: 'Press compression feedback.' },
      { name: 'live', type: 'boolean', default: 'false', description: 'Re-captures backdrop snapshots while dynamic elements animate behind it.' },
    ],
  },
  {
    slug: 'button-group',
    title: 'Button Group',
    name: 'GlassButtonGroup',
    verb: 'Share',
    entry: 'src/components/liquid-glass/glass-button-group.ts',
    signature: 'Unified glass toolbar where items share one roving focus stop and expand on hover.',
    summary:
      'Built on UI SDK Toolbar (`GlassButtonGroupItem`, `GlassButtonGroupSeparator`). Items can stay compact icons until hovered or focused via `reveal`.',
    when: [
      'Use for dock-style toolbars, editor chrome, and media controls sharing one capsule.',
      'Pass `reveal="Word"` on `GlassButtonGroupItem` to expand icon-only controls smoothly on demand.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Glass look shared by all items.' },
      { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", description: 'Shared button sizing.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Toolbar layout and arrow-key direction.' },
      { name: 'loop', type: 'boolean', default: 'true', description: 'Wraps arrow navigation at ends.' },
      { name: 'reveal', type: 'string (on Item)', default: '—', description: 'Reveals a word beside the item icon on hover/focus (`GlassReveal`).' },
    ],
  },
  {
    slug: 'slider',
    title: 'Slider',
    name: 'RangeSlider',
    verb: 'Slide',
    entry: 'src/components/liquid-glass/controls/RangeSlider.ts',
    signature: 'Standalone WebGL2 refractive droplet thumb sliding along a UI SDK Slider track.',
    summary:
      'Restores the native iOS-style refractive glass capsule thumb on its own WebGL2 control runtime (`controls/glass/runtime.ts`) while UI SDK Slider handles range ARIA and keyboard stepping.',
    when: [
      'Use for continuous numeric settings such as volume, scrubber timelines, or blur intensity.',
      'Bind `v-model` for reactive numeric sync.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'modelValue / value', type: 'number', default: '—', description: 'Controlled slider value (`v-model`).' },
      { name: 'defaultValue', type: 'number', default: '50', description: 'Initial uncontrolled value.' },
      { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'Range bounds and keyboard increment.' },
      { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", description: 'Track and glass knob scale.' },
      { name: 'color', type: 'string', default: "'#0088ff'", description: 'Filled track accent colour.' },
      { name: 'theme', type: "'light' | 'dark'", default: 'inherits page', description: 'Overrides backdrop surface tone.' },
    ],
  },
  {
    slug: 'switch',
    title: 'Switch',
    name: 'Switch',
    verb: 'Flip',
    entry: 'src/components/liquid-glass/controls/Switch.ts',
    signature: 'Tactile toggle switch with draggable liquid-glass thumb and squeeze physics.',
    summary:
      'Combines UI SDK Switch state/ARIA with continuous pointer drag, squash-and-stretch spring physics, and standalone WebGL2 glass specular highlights.',
    when: [
      'Use for binary settings that take effect immediately.',
      'Supports both tap toggle and dragging the pill thumb horizontally.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'checked / modelValue', type: 'boolean', default: '—', description: 'Controlled toggle state.' },
      { name: 'defaultChecked', type: 'boolean', default: 'false', description: 'Initial state when uncontrolled.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Track and knob scale.' },
      { name: 'color', type: 'string', default: "'#34C759'", description: 'Track background when checked.' },
      { name: 'label', type: 'string', default: '—', description: 'Accessible associated label text.' },
    ],
  },
  {
    slug: 'checkbox',
    title: 'Checkbox',
    name: 'Checkbox',
    verb: 'Tick',
    entry: 'src/components/liquid-glass/controls/Checkbox.ts',
    signature: 'Square or circular glass checkbox with animated check path and indeterminate support.',
    summary:
      'Pairs UI SDK Checkbox (`true`, `false`, or `\'indeterminate\'`) with the controls WebGL2 refractive shader.',
    when: [
      'Use for multi-select options, confirmations, and select-all tri-state groups.',
      'Supports `shape="circle"` for reminder lists and selection rings.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'checked / modelValue', type: 'boolean', default: '—', description: 'Controlled checked state (`v-model`).' },
      { name: 'defaultChecked', type: 'boolean', default: 'true', description: 'Initial state when uncontrolled.' },
      { name: 'shape', type: "'rounded' | 'circle'", default: "'rounded'", description: 'Rounded-square or circular outline.' },
      { name: 'color', type: 'string', default: "'#0088ff'", description: 'Checked fill colour.' },
      { name: 'label', type: 'string', default: '—', description: 'Inline label rendered beside the box.' },
    ],
  },
  {
    slug: 'select',
    title: 'Select',
    name: 'GlassSelect',
    verb: 'Stretch',
    entry: 'src/components/liquid-glass/glass-select.ts',
    signature: 'Picker whose trigger stretches upward into a glass popup list anchored over choices.',
    summary:
      'Built on UI SDK Select + `GlassPopup`. Selecting an option illuminates its item surface with `data-glass-pick` while the popup folds smoothly back into the trigger.',
    when: [
      'Use for picking a single value from a concise list of named options (`GlassSelectOption`).',
      'Supports `v-model` binding and form `name`.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'options', type: 'GlassSelectOption[]', default: 'required', description: 'Array of `{ value, label, disabled? }` options.' },
      { name: 'modelValue / value', type: 'string | null', default: '—', description: 'Controlled selected value (`v-model`).' },
      { name: 'defaultValue', type: 'string | null', default: '—', description: 'Initial value when uncontrolled.' },
      { name: 'placeholder', type: 'string', default: "'Choose…'", description: 'Text displayed when nothing is selected.' },
      { name: 'label', type: 'string | VNode', default: '—', description: 'Visible field label.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables interaction.' },
    ],
  },
  {
    slug: 'dropdown-menu',
    title: 'Dropdown Menu',
    name: 'GlassDropdownMenu',
    verb: 'Open',
    entry: 'src/components/liquid-glass/glass-dropdown-menu.ts',
    signature: 'Liquid-glass menu that swells out of its trigger by a thinning neck that snaps cleanly.',
    summary:
      'Powered by UI SDK Menu and `GlassPopup`. Supports `over="center"` or `over="edge"` anchoring with staggered item entrances and spring dismissal.',
    when: [
      'Use for contextual action lists anchored directly to a pill or icon button.',
      'Choose `over="edge"` for aligned edge menus or `over="center"` for centered morphs.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'open / modelValue', type: 'boolean', default: '—', description: 'Controlled open state (`v-model:open`).' },
      { name: 'over', type: "'center' | 'edge'", default: '—', description: 'Morphs the surface over the trigger edge or center.' },
      { name: 'from', type: "'top' | 'bottom'", default: "'bottom'", description: 'Preferred opening direction.' },
      { name: 'destructive (on Item)', type: 'boolean', default: 'false', description: 'Tints danger actions in red.' },
    ],
  },
  {
    slug: 'popover',
    title: 'Popover',
    name: 'GlassPopover',
    verb: 'Unfold',
    entry: 'src/components/liquid-glass/glass-popover.ts',
    signature: 'Free-form liquid-glass panel morphing from a trigger for forms, inspectors, or previews.',
    summary:
      'Built on UI SDK Popover + `GlassPopup` with top-layer focus management, dismiss on Escape or outside click, and dynamic frosted glass surface.',
    when: [
      'Use when a floating panel holds arbitrary controls, sliders, forms, or quick inspectors instead of a flat action list.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'open / modelValue', type: 'boolean', default: '—', description: 'Controlled open state.' },
      { name: 'from', type: "'top' | 'bottom'", default: "'bottom'", description: 'Vertical opening origin relative to trigger.' },
      { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Opens immediately on mount when uncontrolled.' },
    ],
  },
  {
    slug: 'menu',
    title: 'Menu',
    name: 'GlassMenu',
    verb: 'Grow',
    entry: 'src/components/liquid-glass/glass-menu.ts',
    signature: 'Full-featured glass menu supporting checkable items, radio groups, shortcuts, and submenus.',
    summary:
      'Built on UI SDK Menu primitives: the trigger button itself expands into the frosted menu body (`opening: \'grow\'`) and supports nested `GlassMenuSub` panels.',
    when: [
      'Use for rich application menus with grouped sections, keyboard shortcuts, checkboxes, radio choices, and cascading submenus.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'open / modelValue', type: 'boolean', default: '—', description: 'Controlled open state.' },
      { name: 'checked (on CheckboxItem)', type: 'boolean', default: '—', description: 'Controlled checkmark state.' },
      { name: 'modelValue (on RadioGroup)', type: 'string', default: '—', description: 'Selected radio option value.' },
    ],
  },
  {
    slug: 'search',
    title: 'Search',
    name: 'GlassSearch',
    verb: 'Find',
    entry: 'src/components/liquid-glass/glass-search.ts',
    signature: 'Command search bar whose glass plate expands dynamically as matching results filter in.',
    summary:
      'Built on UI SDK Command: keyboard-navigable results (`GlassSearchList`, `GlassSearchGroup`, `GlassSearchItem`) rise inside a continuously resized WebGL2 glass host.',
    when: [
      'Use for command palettes, quick finders, and live filtered pickers.',
      'Also includes a clearable droplet button when text is entered.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'layers', type: 'GlassSearchLayer[]', default: 'required', description: 'Hierarchical result layers and items.' },
      { name: 'label', type: 'string', default: 'required', description: 'Accessible search field label.' },
      { name: 'placeholder', type: 'string', default: "'Search'", description: 'Input placeholder.' },
      { name: 'empty', type: 'string | VNode', default: "'No results'", description: 'Empty state content.' },
    ],
  },
  {
    slug: 'input',
    title: 'Input',
    name: 'GlassInput',
    verb: 'Type',
    entry: 'src/components/liquid-glass/glass-input.ts',
    signature: 'Clear-droplet glass text field with Lué-timed validation shake and pill error banner.',
    summary:
      'Built on UI SDK Input & Field (`GlassInputError` wraps UI SDK FieldError). Clicking inside does not ripple the field (`swell={false}`), while invalid submits shake the capsule horizontally.',
    when: [
      'Use inside `<Field>` from `@ui-sdk/vue/field` for accessible forms over vivid scenes.',
      'Pass `clearable` to sprout a glass X droplet while non-empty.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'modelValue / value', type: 'string', default: '—', description: 'Controlled text value (`v-model`).' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Field height and typography size.' },
      { name: 'clearable', type: 'boolean', default: 'true', description: 'Detaches a clear glass droplet button when non-empty.' },
      { name: 'shake', type: 'boolean', default: 'true', description: 'Shakes the field horizontally when marked invalid.' },
      { name: 'start / end', type: 'string | VNode', default: '—', description: 'Leading or trailing adornments (or `#start` / `#end` slots).' },
    ],
  },
  {
    slug: 'dialog',
    title: 'Dialog',
    name: 'GlassDialog',
    verb: 'Rise',
    entry: 'src/components/liquid-glass/glass-dialog.ts',
    signature: 'Apple HIG-proportioned frosted glass modal and alert dialog rising above the top layer.',
    summary:
      'Built on UI SDK Dialog & AlertDialog (`alert` prop). Handles focus trap, inert backdrop, Escape / Command-Period dismissal, and button action layout.',
    when: [
      'Use `GlassDialog` for confirmations, focused forms, or critical `alert` interruptions.',
      'Use `GlassDialogActions` and `GlassDialogClose` with `quiet`, `solid`, or `destructive` variants.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'alert', type: 'boolean', default: 'false', description: 'Switches underlying primitive to AlertDialog (non-dismissible backdrop).' },
      { name: 'open / modelValue', type: 'boolean', default: '—', description: 'Controlled modal open state.' },
      { name: 'variant (on Close)', type: "'quiet' | 'solid' | 'destructive'", default: "'quiet'", description: 'Action button styling inside dialog footer.' },
    ],
  },
  {
    slug: 'accordion',
    title: 'Accordion',
    name: 'GlassAccordion',
    verb: 'Part',
    entry: 'src/components/liquid-glass/glass-accordion.ts',
    signature: 'Pill accordions that expand into cards on the engine frame, or a tile stack that parts.',
    summary:
      'Built on UI SDK Accordion. Supports `variant="cards"` (detached floating glass pills with step/close header controls) and `variant="tiles"` (a unified column whose corners and gaps spring apart).',
    when: [
      'Use `variant="pills"` for rich step-by-step details and `variant="tiles"` for compact FAQ or settings lists.',
      'Height/width interpolation runs inside `engine.drive()` so the glass never lags a frame.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'variant', type: "'pills' | 'tiles'", default: "'pills'", description: 'Detached growing pills or parting stacked tiles.' },
      { name: 'modelValue / value', type: 'string[]', default: '—', description: 'Array of open item values (`v-model`).' },
      { name: 'multiple', type: 'boolean', default: 'true', description: 'Allows multiple open panels simultaneously.' },
      { name: 'collapsible', type: 'boolean', default: 'true', description: 'Allows closing the last open panel.' },
    ],
  },
  {
    slug: 'toast',
    title: 'Toast',
    name: 'GlassToaster',
    verb: 'Arrive',
    entry: 'src/components/liquid-glass/glass-toast.ts',
    signature: 'Stacked frosted notifications that lean the whole page in (`gatherPage`) as they arrive.',
    summary:
      'Built on UI SDK Toast. New toasts arrive from a screen edge with an optional WebGL2 page-lean wave, stack cleanly at top or bottom, swipe to dismiss, and expand on click under a blurred header.',
    when: [
      'Mount `<GlassToaster />` once at app root and call `toast.success()`, `toast.error()`, or `toast.promise()` anywhere.',
      'Press the collapsed stack to expand all notifications with Show less & Clear buttons.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'side', type: "'top' | 'bottom'", default: "'top'", description: 'Anchor edge for toast stack and gather lean.' },
      { name: 'align', type: "'start' | 'center' | 'end'", default: "'end'", description: 'Horizontal stack alignment.' },
      { name: 'gather', type: 'boolean', default: 'true', description: 'Leans the viewport in towards new toasts when WebGL2 is active.' },
      { name: 'title', type: 'string | VNode', default: '—', description: 'Header title displayed when stack is expanded.' },
      { name: 'maxVisible', type: 'number', default: '—', description: 'Maximum stacked cards shown while collapsed.' },
    ],
  },
  {
    slug: 'date-reel',
    title: 'Date Reel',
    name: 'GlassDateReel',
    verb: 'Spin',
    entry: 'src/components/liquid-glass/glass-date-reel.ts',
    signature: 'Arc UI drum-physics spinning date & time wheels backed by UI SDK Date/Time Input.',
    summary:
      'Opens an inline inertial cylindrical drum (`drag`, flick velocity, edge bounce, settle spring) when focused or pressed, while keyboard segment navigation and validation come from UI SDK.',
    when: [
      'Use for tactile date or time entry (`mode="time"`, `hourCycle={12|24}`) without heavy calendar popovers.',
      'Supports direct numeric keyboard typing inside each segment as well as vertical drum flicks.',
    ],
    deps: UI_SDK_DEPS,
    props: [
      { name: 'mode', type: "'date' | 'time'", default: "'date'", description: 'Selects Date Input vs Time Input primitive segments.' },
      { name: 'modelValue / value', type: 'string | null', default: '—', description: 'ISO date (`YYYY-MM-DD`) or time (`HH:mm:ss`) value.' },
      { name: 'hourCycle', type: '12 | 24', default: 'locale default', description: '12-hour AM/PM or 24-hour wheel in time mode.' },
      { name: 'granularity', type: 'Date / Time granularity', default: "'day' / 'minute'", description: 'Visible segments on the trigger and drum.' },
      { name: 'min / max', type: 'string', default: '—', description: 'Lower/upper selectable bounds.' },
    ],
  },
  {
    slug: 'sweep',
    title: 'Sweep',
    name: 'sweepPage',
    verb: 'Turn',
    entry: 'src/components/liquid-glass/glass-sweep.ts',
    signature: 'Full-page distortion wave & View Transition colour sweep triggered programmatically.',
    summary:
      'Captures the outgoing page in WebGL2, leans it toward the control that initiated the action (`sweepFrom`), strikes outward, and carries a three-tone Distortion Wave across the viewport to reveal the updated DOM.',
    when: [
      'Use for dramatic route unlocks, completion transitions (`GlassActionButton` `sweep`), or theme switches (`band` look).',
      'Falls back seamlessly when `prefers-reduced-motion` is enabled or View Transitions are unavailable.',
    ],
    deps: [],
    props: [
      { name: 'from', type: "'top' | 'bottom' | 'left' | 'right' | 'center' | { x, y }", default: "'center'", description: 'Origin or edge direction of the wave.' },
      { name: 'colors', type: '[string, string, string] | null', default: 'palette', description: 'Three hex colours for the crest wave, or null for monochromatic tones.' },
      { name: 'at / keep / above', type: 'ReturnType<typeof sweepFrom>', default: '—', description: 'Target point, unleaned keep box, and above-header selector.' },
      { name: 'work', type: 'Promise<unknown>', default: 'required', description: 'Async work awaited while the page holds before swapping.' },
      { name: 'change', type: '() => void', default: 'required', description: 'Synchronous DOM/state mutation executed inside `document.startViewTransition`.' },
    ],
  },
]

export const REGISTRY: RegistryItem[] = [
  {
    name: 'liquid-glass',
    title: 'Liquid Glass UI (Full Kit)',
    description: 'Complete Vue 3.5 WebGL2 Liquid Glass UI component kit and engine.',
    entries: ['src/components/liquid-glass/index.ts', ...CATALOG.map((c) => c.entry)],
    deps: UI_SDK_DEPS,
  },
  ...CATALOG.map((c) => ({
    name: c.slug,
    title: c.title,
    description: c.signature,
    entries: [c.entry],
    deps: c.deps,
  })),
]

# The Tailwind plugin

[`src/tailwind/index.ts`](../../src/tailwind/index.ts) is the `@styleeyes/g-element/tailwind` entry point. It adds Tailwind CSS 4 variants that match the attributes receivers render ([the React layer](react-layer.md#receivers-usereceiver-and-greceiver)):

| Attribute       | Values                           | Variants                  |
| --------------- | -------------------------------- | ------------------------- |
| `data-g-power`  | `on`, `off`                      | `g-on:`, `g-off:`         |
| `data-g-edge`   | `off`, `rising`, `on`, `falling` | `g-rising:`, `g-falling:` |
| `data-g-signal` | the signal, when there is one    | `g-signal-[…]:`           |

An element is `on` while it rises and `off` while it falls, so `g-on:` styles are what a rising transition moves toward.

## How Tailwind loads it

An app's stylesheet names the plugin with the [`@plugin` directive](https://tailwindcss.com/docs/functions-and-directives#plugin-directive):

```css
@import 'tailwindcss';
@plugin '@styleeyes/g-element/tailwind';
```

Tailwind resolves that name like a JavaScript import, through the package's `exports` map, to `dist/tailwind/index.js`, and calls the default export's `handler` with the plugin API. A plugin can be a bare function, an object with a `handler` (this one), or a `plugin.withOptions(…)` factory. The object form needs nothing from `tailwindcss` at runtime.

That matters for the dependency: the file imports only **types** from `tailwindcss/plugin` (`import type`, which [`verbatimModuleSyntax`](https://www.typescriptlang.org/tsconfig/#verbatimModuleSyntax) guarantees is erased), so the built JavaScript has no imports at all. `tailwindcss` is an optional peer dependency, and apps that don't use Tailwind never need it installed. The plugin uses whichever Tailwind 4 the app has.

## `addVariant` and `matchVariant`

Tailwind 4's JavaScript plugin API is the same one [Tailwind 3 documents](https://v3.tailwindcss.com/docs/plugins#adding-variants); in CSS, the same ideas are [`@custom-variant`](https://tailwindcss.com/docs/adding-custom-styles#adding-custom-variants).

- **`addVariant(name, selector)`** registers a fixed variant. In the selector, `&` stands for the element the utility is on, so `&[data-g-power="on"]` matches the element itself when it has that attribute. `g-on:block` compiles to `.g-on\:block[data-g-power="on"] { display: block }`.
- **`matchVariant(name, callback)`** registers a variant that takes a value in square brackets. Tailwind passes the value to the callback, after turning each `_` into a space (a class name can't contain one), and uses the selector it returns. `g-signal-[web_apps]:` matches `data-g-signal="web apps"`. With no value (`g-signal:`), it compiles to nothing.

The value goes inside a quoted [attribute selector](https://developer.mozilla.org/en-US/docs/Web/CSS/Attribute_selectors), so `quoteAttribute` escapes `"` and `\` with a backslash. Without that, a signal containing a quote would end the string early and break the rule.

## Composing with Tailwind's own variants

The variants only match the element itself. Tailwind's [state variants](https://tailwindcss.com/docs/hover-focus-and-other-states) reach the elements around it, and they wrap any variant, ours included:

| Class                  | Compiles to                                                          | Styles the element when                |
| ---------------------- | -------------------------------------------------------------------- | -------------------------------------- |
| `group-g-on:block`     | `:is(:where(.group)[data-g-power="on"] .group-g-on\:block)`          | an ancestor marked `group` is on       |
| `peer-g-falling:block` | `:is(:where(.peer)[data-g-edge="falling"] ~ .peer-g-falling\:block)` | an earlier sibling marked `peer` falls |
| `in-g-on:rotate-180`   | `:where([data-g-power="on"]) .in-g-on\:rotate-180`                   | any ancestor is on                     |
| `has-g-on:block`       | `.has-g-on\:block:has([data-g-power="on"])`                          | a descendant is on                     |
| `not-g-on:hidden`      | `.not-g-on\:hidden:not([data-g-power="on"])`                         | it isn't on                            |

So the plugin needs no "parent" or "child" variants of its own. Variants also stack: `g-on:not-g-rising:` means on and settled.

## Order decides between variants

A rising element matches both `g-on:` and `g-rising:`. Both selectors have the same [specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity) (one class, one attribute), so for the same property the rule that comes later in the CSS wins. Tailwind emits variants in the order plugins register them, so the plugin registers power first and edges after: `g-on:duration-150 g-rising:duration-300` is slower on the way in. The test `puts edge rules after power rules` fails if the order is swapped.

## Testing

[`index.test.tsx`](../../src/tailwind/index.test.tsx) compiles real CSS with Tailwind's `compile()` function, handing it the plugin through `loadModule` as an app's build would. It checks each selector, signals with spaces, quotes and backslashes, composition with the variants above, and rule order. The last test renders a receiver with React and checks that the compiled selectors match its element with `Element.matches`, which ties the plugin to the attributes the React layer actually renders.

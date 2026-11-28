---

name: design
description: Design rules for pages in an entapex-stack web app (Next.js + shadcn/ui): layout, spacing, type, states, forms and accessibility. Use when building or changing anything someone sees in apps/web.
---

# Design rules for the web app

The app already has a look: shadcn/ui on Tailwind with the theme in `apps/web/app/globals.css`.
New pages should look like they were always there.

## Layout

- Page shell: `<main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 py-16">`.
  Use `max-w-3xl` for wide content (tables, dashboards), never full-bleed text.
- Group related content in a `Card` (`CardHeader` with `CardTitle` and `CardDescription`, then
  `CardContent`). One primary action per screen.
- Spacing comes from Tailwind's scale in steps of 2 (`gap-2`, `gap-4`, `gap-6`). No pixel values.

## Colour and type

- Only theme tokens: `bg-background`, `text-foreground`, `text-muted-foreground`, `border`,
  `bg-primary`, `text-destructive`. No hex codes or Tailwind palette colours like `text-gray-500`,
  so dark mode keeps working.
- Headings: `text-4xl font-semibold tracking-tight` for the page title, `CardTitle` inside cards.
  Secondary text: `text-sm text-muted-foreground`.

## States

Every view that loads data shows all of these:

- loading: a short "Loading…" line or `Skeleton` rows, never a blank page,
- empty: a sentence that says what to do first ("Nothing yet. Add your first one above."),
- error: the message in `text-destructive`, with a way to retry,
- saving: the submit button disabled while the request runs.

## Forms

- A `Label` for every `Input` (`htmlFor` / `id`). Put `required`, `type` and `autoComplete` on
  inputs so browsers help.
- Validate on the server too; show its message next to the form.

## Accessibility

- Icon-only buttons get an `aria-label`. Checkboxes get a visible `label` or an `aria-label`.
- Everything works with the keyboard: use `Button`, `Link` and form elements, not clickable `div`s.
- Text contrast comes from the theme tokens; don't lower it with opacity.

## Components

Use `@/components/ui` (shadcn/ui on Base UI). Need another one? `pnpm dlx shadcn@latest add <name>`
inside `apps/web`, for example `dialog`, `select`, `table`, `skeleton`, `sonner` (toasts).

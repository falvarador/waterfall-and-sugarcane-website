Para **GitHub Copilot** (tanto en VS Code como en JetBrains IDEs), la configuración equivalente se guarda en `.github/copilot-instructions.md` dentro de la raíz del repositorio de **Waterfall and Sugarcane el Flaco**.

Copilot lee este archivo automáticamente en cada conversación de Copilot Chat, Copilot Edits y Agent Mode sin necesidad de repetir el contexto.

```markdown
# GitHub Copilot Instructions — Waterfall and Sugarcane el Flaco

## 1. Project Overview & Stack
- **Project:** Promotional and booking website for **Waterfall and Sugarcane el Flaco**.
- **Framework:** Astro (Static Site Generation / SSG).
- **Styling:** 100% Modern Native Vanilla CSS (zero CSS frameworks).
- **Interactivity:** Native Vanilla JavaScript using Light DOM Web Components.
- **Internationalization (i18n):** Bilingual support for Spanish (`es`, default locale) and English (`en`).

---

## 2. Strict Constraints (Do Not Violate)
- **No Tailwind CSS:** Never generate Tailwind utility classes (`class="flex p-4 text-..."`). If you encounter Tailwind dependencies (`@astrojs/tailwind`), `tailwind.config.*`, or legacy Tailwind classes in `.astro` or `.html` files while refactoring, remove them.
- **No Heavy JS Frameworks:** Do not introduce React, Vue, Svelte, Alpine.js, or jQuery.
- **No Shadow DOM:** When creating Custom Elements (`HTMLElement`), never call `this.attachShadow()`. Always render in the **Light DOM** so global CSS tokens and cascade layers apply directly.

---

## 3. Architecture & File Organization
- Organize components by domain/feature rather than technical file type (e.g., `src/features/tours/`, `src/features/gallery/`, `src/features/booking/`).
- **Colocation:** Keep HTML markup, scoped/layered CSS (`<style>`), and component interactivity (`<script>`) inside the same `.astro` file to take advantage of Astro's automatic bundling, deduplication, and scoping.
- Keep global styles in `src/styles/` (`layers.css`, `reset.css`, `tokens.css`, `base.css`).

---

## 4. Modern Vanilla CSS Guidelines
- **Cascade Layers:** Enforce deterministic specificity with explicit layers defined in `src/styles/layers.css`:
  ```css
  @layer reset, tokens, base, layout, components, utilities;

```

Wrap styles inside `.astro` `<style>` blocks within `@layer components { ... }`.

* **Design Tokens:** Use semantic custom properties defined in `src/styles/tokens.css` with `oklch()` colors (foliage greens, warm sugarcane amber/gold, earthy neutrals) and fluid scales via `clamp()` for typography and spacing.
* **Modern CSS Features:**
* Use native CSS nesting (`&`).
* Use Container Queries (`container-type: inline-size` and `@container`) for component-level responsiveness instead of viewport media queries wherever possible.
* Use `:has()`, `:is()`, `:where()`, `aspect-ratio`, intrinsic grids (`grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr))`), and `@starting-style` transitions respecting `prefers-reduced-motion`.



---

## 5. Light DOM Web Components Pattern in Astro

When client-side interactivity is needed:

1. Render semantic, progressively enhanced HTML first (ensure content and WhatsApp links work without JS).
2. Wrap interactive islands in a custom tag prefixed with `wf-` (e.g., `<wf-lang-switcher>`, `<wf-gallery-lightbox>`, `<wf-booking-cta>`).
3. Define and register the `HTMLElement` class inside the `<script>` tag of that same `.astro` file:

```astro
<wf-example data-label="Reserva">
  <button type="button" class="cta-btn">...</button>
</wf-example>

<style>
  @layer components {
    wf-example {
      display: block;
      container-type: inline-size;
    }
  }
</style>

<script>
  class WfExample extends HTMLElement {
    connectedCallback() {
      const btn = this.querySelector('button');
      btn?.addEventListener('click', () => {
        // Light DOM interaction
      });
    }
  }

  if (!customElements.get('wf-example')) {
    customElements.define('wf-example', WfExample);
  }
</script>

```

---

## 6. Internationalization (i18n) Rules

* Use Astro's built-in i18n routing (`defaultLocale: 'es'`, `locales: ['es', 'en']`, `routing: { prefixDefaultLocale: false }`), serving Spanish at `/` and English at `/en/`.
* Store typed translation dictionaries in `src/i18n/es.ts` and `src/i18n/en.ts`, accessed via a `useTranslations(lang)` helper.
* Never hardcode user-facing copy directly in templates; always pull strings from the i18n dictionary.
* Ensure the base layout dynamically sets `<html lang={lang}>`, `<link rel="alternate" hreflang="...">`, and localized `<title>` and meta descriptions.

---

## 7. Performance & Assets

* Always use `astro:assets` (`<Picture>` or `<Image>`) for photography with explicit dimensions/aspect ratios and modern formats (`avif`, `webp`).
* Prioritize high contrast, editorial spacing, and clear WhatsApp conversion actions.
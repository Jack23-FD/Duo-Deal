---
trigger: always_on
description: Duo Deals UI Design System (Inter font and centralized CSS tokens)
---

# Duo Deals UI Design System Rule

All frontend UI changes in this workspace must follow the centralized design tokens in `src/styles/variables.css`, `src/styles/global.css`, and `src/App.jsx`.

## 1. Typography
- **Font Family:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` (`--font-family`).
- **Base Line Height:** `1.5`.
- **Weights:** `400`–`500` for body/labels, `600` for buttons/controls, `700`–`800` for headings and metric highlights.
- **Scale:** `--app-zoom: 0.8` on `body` with `--app-full-height: calc(100vh / var(--app-zoom))`.

## 2. Core Color Tokens
Always reuse the CSS variables from `src/styles/variables.css` instead of introducing random hex colors:
- `--primary-orange: #ff8c00` (primary actions, active navigation, brand highlights)
- `--secondary-blue: #007bff` (secondary accents, opponent/goal states)
- `--bg-white: #ffffff` (primary surface `#root` and cards)
- `--bg-gray: #f8f9fa` (inputs and subtle neutral surfaces)
- `--text-dark: #262626` (primary text)
- `--text-gray: #8e8e8e` (secondary text and inactive icons)
- `--border-gray: #dbdbdb` (dividers, headers, inputs)

## 3. Layout & Component Rules
- Keep `#root` constrained to `max-width: 500px` centered with responsive Flexbox/Grid layouts inside and zero horizontal overflow.
- Keep `Ant Design` `ConfigProvider` tokens in `src/App.jsx` synchronized with `variables.css`.
- Never add decorative leading dots before headings, labels, navigation items, or badges.

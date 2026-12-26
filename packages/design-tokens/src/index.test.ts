import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, test } from 'vitest';

import {
  color,
  palette,
  spacing,
  typography,
  type ColorMode,
  type SemanticColors,
} from './index.js';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('@transcend-io/design-tokens', () => {
  test('exports light and dark semantic color modes', () => {
    expect(color.light.background).toBeDefined();
    expect(color.dark.background).toBeDefined();
  });

  test('exports primitive palette scales', () => {
    expect(palette.gray['500']).toMatch(/^#[0-9a-f]{6}$/i);
  });

  test('exports primitive 4px spacing scale', () => {
    expect(spacing).toEqual({
      xs: '4px',
      sm: '8px',
      md: '12px',
      lg: '16px',
      xl: '20px',
      '2xl': '24px',
      '3xl': '32px',
      '4xl': '40px',
      '5xl': '48px',
      '6xl': '64px',
    });
  });

  test('exports drop-in color types for theme consumers', () => {
    const mode: ColorMode = 'light';
    const colors: SemanticColors = color[mode];
    expect(colors.text).toBeDefined();
  });

  test('rest-state groups expose default and stringify to it', () => {
    const bold = color.light.background.brand.bold;
    expect(bold.default).toMatch(/^#/i);
    expect(String(bold)).toBe(bold.default);
    expect(bold.hovered).toMatch(/^#/i);
  });

  test('category roles keep named default leaves', () => {
    expect(color.light.text.default).toMatch(/^#/i);
    expect(color.light.link.default).toMatch(/^#/i);
    expect(color.light.border.default).toMatch(/^#/i);
  });

  test('diff highlights use the 50 step in light mode and the 900 step in dark mode', () => {
    expect(color.light.background.diff).toEqual({
      added: palette.green['50'],
      removed: palette.red['50'],
    });
    expect(color.dark.background.diff).toEqual({
      added: palette.green['900'],
      removed: palette.red['900'],
    });
  });

  test('exports semantic typography styles', () => {
    expect(typography.light.body.md.fontFamily).toBe('Manrope, Figtree, system-ui, sans-serif');
    expect(typography.light.display.lg.fontSize).toBe('36px');
    expect(typography.light.display.lg.lineHeight).toBe('1.222222');
    expect(typography.light.label.md.letterSpacing).toBe('0.05em');
    // Multi-word families are CSS-quoted inside the fallback stack.
    expect(typography.light.code.md.fontFamily).toBe('"Fragment Mono", ui-monospace, monospace');
    expect(typography.light.display.lg.fontFamily).toBe(
      'Rubik, "GT Planar VF", system-ui, sans-serif',
    );
    expect(typography.light.display.sm.fontFamily).toBe(
      'Manrope, "GT Planar VF", system-ui, sans-serif',
    );
    expect(typography.light.metric.md.fontFamily).toBe(
      'Rubik, "GT Planar VF", system-ui, sans-serif',
    );
  });

  test('generates CSS custom properties on :root', () => {
    const css = readFileSync(join(packageRoot, 'dist/tokens.css'), 'utf8');
    expect(css).toContain(':root {');
    expect(css).toContain('--palette-gray-500:');
    expect(css).toContain('--spacing-xs: 4px;');
    expect(css).toContain('--spacing-sm: 8px;');
    expect(css).toContain('--spacing-md: 12px;');
    expect(css).toContain('--spacing-lg: 16px;');
    expect(css).toContain('--spacing-2xl: 24px;');
    expect(css).toContain('--spacing-6xl: 64px;');
    expect(css).toContain('--text-default: var(--palette-gray-900)');
    expect(css).toContain('--text: var(--text-default)');
    // Rest state is a named `default` leaf with a short CSS alias.
    expect(css).toContain('--background-brand-bold-default:');
    expect(css).toContain('--background-brand-bold: var(--background-brand-bold-default)');
    expect(css).toContain('--background-brand-bold-hovered:');
    expect(css).not.toContain('--background-brand-bold-$root');
    expect(css).not.toContain('prefers-color-scheme');
  });

  test('scopes dark semantic colors to [data-theme="dark"]', () => {
    const css = readFileSync(join(packageRoot, 'dist/tokens.css'), 'utf8');
    const dark = css.slice(css.indexOf('[data-theme="dark"] {'));
    expect(dark).toContain('color-scheme: dark;');
    expect(dark).toContain('--text-default: var(--palette-gray-100)');
    // Aliases are redeclared so nested dark scopes don't inherit the light value.
    expect(dark).toContain('--text: var(--text-default)');
    expect(dark).not.toMatch(/^\s*--palette-/m);
    expect(dark).not.toMatch(/^\s*--spacing-/m);
    expect(dark).not.toMatch(/^\s*--display-/m);
  });

  test('exports raw DTCG token sources for custom pipelines', () => {
    const pkg = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as {
      files: string[];
      exports: Record<string, unknown>;
    };
    expect(pkg.files).toContain('tokens');
    expect(pkg.exports['./tokens']).toBe('./tokens/tokens.resolver.json');
    expect(pkg.exports['./tokens/primitive/spacing.tokens.json']).toBe(
      './tokens/primitive/spacing.tokens.json',
    );
    expect(pkg.exports['./tokens/semantic/typography.tokens.json']).toBe(
      './tokens/semantic/typography.tokens.json',
    );

    const resolver = JSON.parse(
      readFileSync(join(packageRoot, 'tokens/tokens.resolver.json'), 'utf8'),
    ) as {
      sets: Record<string, unknown>;
    };
    expect(resolver.sets.primitives).toBeDefined();
    expect(resolver.sets.colors).toBeDefined();
    expect(resolver.sets.typography).toBeDefined();

    for (const relative of [
      'tokens/primitive/palette.tokens.json',
      'tokens/primitive/spacing.tokens.json',
      'tokens/semantic/color.tokens.json',
      'tokens/semantic/color-dark.tokens.json',
      'tokens/semantic/typography.tokens.json',
    ]) {
      expect(() => JSON.parse(readFileSync(join(packageRoot, relative), 'utf8'))).not.toThrow();
    }
  });
});

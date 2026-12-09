import type { Preview } from '@storybook/react';
import { withThemeByClassName } from '@storybook/addon-themes';
import '../src/styles/globals.css';
import '../src/design-system/tokens.css';
import './preview.css';

/** Viewports the design is checked at: phone, tablet, laptop, desktop. */
export const VIEWPORTS = {
  mobile: { name: 'Mobile · 390', styles: { width: '390px', height: '844px' }, type: 'mobile' as const },
  tablet: { name: 'Tablet · 820', styles: { width: '820px', height: '1180px' }, type: 'tablet' as const },
  laptop: { name: 'Laptop · 1440', styles: { width: '1440px', height: '900px' }, type: 'desktop' as const },
  desktop: { name: 'Desktop · 1920', styles: { width: '1920px', height: '1080px' }, type: 'desktop' as const },
};

const preview: Preview = {
  parameters: {
    layout: 'padded',
    controls: { expanded: true, matchers: { color: /(background|color)$/i } },
    viewport: { viewports: VIEWPORTS },
    nextjs: { appDirectory: true },
    backgrounds: { disable: true },
    options: {
      storySort: {
        order: ['Introduction', 'Foundations', 'Components', 'Patterns', 'Screens'],
      },
    },
    a11y: { config: { rules: [{ id: 'color-contrast', enabled: true }] } },
  },
  decorators: [
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light', parentSelector: 'html' }),
    (Story, ctx) =>
      ctx.parameters.layout === 'fullscreen' ? (
        <Story />
      ) : (
        <div className="q-root min-h-full p-1">
          <Story />
        </div>
      ),
  ],
};

export default preview;

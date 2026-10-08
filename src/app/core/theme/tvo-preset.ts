import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';

/**
 * CRM surface system.
 * Primary 500 is petrol-700 so white label text clears WCAG AA (~5.5:1).
 * Teal-500 (#14b8a6) fails that pair and reads as a marketing accent, not a tool.
 */
export const TvoAuraPreset = definePreset(Aura, {
  primitive: {
    borderRadius: {
      sm: '6px',
      md: '8px',
      lg: '10px',
      xl: '12px',
    },
  },
  semantic: {
    transitionDuration: '0.16s',
    disabledOpacity: '0.45',
    focusRing: {
      width: '2px',
      style: 'solid',
      color: '{primary.200}',
      offset: '2px',
      shadow: 'none',
    },
    primary: {
      50: '#f0fdfa',
      100: '#ccfbf1',
      200: '#99f6e4',
      300: '#5eead4',
      400: '#14b8a6',
      500: '#0f766e',
      600: '#115e59',
      700: '#134e4a',
      800: '#134e4a',
      900: '#042f2e',
      950: '#022c22',
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f4f6f8',
          100: '#eef1f4',
          200: '#e4e7ec',
          300: '#d0d5dd',
          400: '#98a2b3',
          500: '#667085',
          600: '#475467',
          700: '#344054',
          800: '#1d2939',
          900: '#101828',
          950: '#0c111d',
        },
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.800}',
          focusColor: '{primary.900}',
        },
        formField: {
          paddingX: '0.75rem',
          paddingY: '0.5625rem',
          borderRadius: '{border.radius.md}',
          shadow: 'none',
        },
        mask: {
          background: 'rgba(16, 24, 40, 0.48)',
        },
        overlay: {
          modal: {
            borderRadius: '12px',
            padding: '1.25rem',
            shadow:
              '0 24px 48px -12px rgba(16, 24, 40, 0.18), 0 0 0 1px rgba(16, 24, 40, 0.06)',
            borderColor: '{surface.200}',
          },
          popover: {
            borderRadius: '10px',
            shadow:
              '0 12px 24px -8px rgba(16, 24, 40, 0.14), 0 0 0 1px rgba(16, 24, 40, 0.06)',
          },
        },
        text: {
          color: '{surface.800}',
          hoverColor: '{surface.900}',
          mutedColor: '{surface.500}',
        },
      },
    },
  },
  components: {
    button: {
      root: {
        borderRadius: '{border.radius.md}',
        paddingX: '0.875rem',
        paddingY: '0.5rem',
        label: {
          fontWeight: '600',
        },
        sm: {
          fontSize: '0.8125rem',
          paddingX: '0.625rem',
          paddingY: '0.375rem',
        },
        danger: {
          background: '{red.600}',
          hoverBackground: '{red.700}',
          activeBackground: '{red.800}',
          borderColor: '{red.600}',
          hoverBorderColor: '{red.700}',
          activeBorderColor: '{red.800}',
          color: '#ffffff',
          hoverColor: '#ffffff',
          activeColor: '#ffffff',
          focusRing: {
            color: '{red.600}',
            shadow: 'none',
          },
        },
      },
    },
    dialog: {
      title: {
        fontSize: '1rem',
        fontWeight: '600',
      },
      footer: {
        gap: '0.5rem',
      },
    },
    menu: {
      item: {
        padding: '0.625rem 0.875rem',
        gap: '0.75rem',
      },
    },
    confirmdialog: {
      icon: {
        size: '1rem',
        color: '{red.700}',
      },
      content: {
        gap: '0.875rem',
      },
      message: {
        fontSize: '0.875rem',
        fontWeight: '400',
      },
    },
  },
});

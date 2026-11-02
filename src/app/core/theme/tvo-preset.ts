import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';

/**
 * Notion scale for every PrimeNG control.
 * Values are pixels on purpose: rem would grow with the 16px page font,
 * and sm/lg are pinned to the same size so `size="large"` cannot inflate a field or a cell.
 * Primary 500 is darkened just enough that white label text clears WCAG AA.
 */
const font = '14px';
const fieldX = '8px';
const fieldY = '5px';
const cell = '6px 8px';
const control = '28px';
const ink = '#37352f';
const muted = '#615e59';
const line = 'rgba(55, 53, 47, 0.09)';
const fieldLine = 'rgba(55, 53, 47, 0.16)';

const fieldSize = {
  fontSize: font,
  paddingX: fieldX,
  paddingY: fieldY,
};

export const TvoAuraPreset = definePreset(Aura, {
  primitive: {
    borderRadius: {
      sm: '3px',
      md: '4px',
      lg: '6px',
      xl: '8px',
    },
  },
  semantic: {
    transitionDuration: '0.16s',
    disabledOpacity: '0.45',
    iconSize: '14px',
    typography: {
      fontSize: font,
      fontWeight: '400',
      lineHeight: '1.4',
    },
    focusRing: {
      width: '2px',
      style: 'solid',
      color: '{primary.200}',
      offset: '1px',
      shadow: 'none',
    },
    primary: {
      50: '#e8f1fc',
      100: '#d3e4f8',
      200: '#a7c9f1',
      300: '#6aa6e6',
      400: '#2f7fe0',
      500: '#0b63ce',
      600: '#0956b5',
      700: '#074a9c',
      800: '#063e82',
      900: '#042c5c',
      950: '#021833',
    },
    formField: {
      ...fieldSize,
      sm: fieldSize,
      lg: fieldSize,
      borderRadius: '{border.radius.md}',
      shadow: 'none',
    },
    list: {
      padding: '4px',
      gap: '1px',
      header: {
        padding: '6px 8px 2px',
      },
      option: {
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: font,
        fontWeight: '500',
      },
    },
    navigation: {
      list: {
        padding: '4px',
        gap: '1px',
      },
      item: {
        padding: '4px 8px',
        borderRadius: '4px',
        gap: '8px',
        icon: {
          size: '14px',
        },
        label: {
          fontSize: font,
          fontWeight: '500',
        },
      },
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f7f6f3',
          100: '#efeeeb',
          200: '#e6e5e1',
          300: '#d3d1cb',
          400: '#a4a199',
          500: muted,
          600: '#4a4844',
          700: ink,
          800: ink,
          900: '#191919',
          950: '#111111',
        },
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
        },
        highlight: {
          background: 'rgba(55, 53, 47, 0.08)',
          focusBackground: 'rgba(55, 53, 47, 0.12)',
          color: '{surface.800}',
          focusColor: '{surface.900}',
        },
        content: {
          borderColor: line,
          hoverBackground: 'rgba(55, 53, 47, 0.06)',
        },
        formField: {
          ...fieldSize,
          sm: fieldSize,
          lg: fieldSize,
          borderRadius: '{border.radius.md}',
          shadow: 'none',
          borderColor: fieldLine,
          hoverBorderColor: 'rgba(55, 53, 47, 0.35)',
          placeholderColor: muted,
          color: ink,
          iconColor: muted,
        },
        mask: {
          background: 'rgba(15, 15, 15, 0.4)',
        },
        overlay: {
          modal: {
            borderRadius: '8px',
            padding: '16px',
            shadow: '0 14px 36px rgba(15, 15, 15, 0.16), 0 0 0 1px rgba(15, 15, 15, 0.06)',
            borderColor: 'transparent',
          },
          popover: {
            borderRadius: '6px',
            padding: '4px',
            shadow: '0 4px 18px rgba(15, 15, 15, 0.12), 0 0 0 1px rgba(15, 15, 15, 0.06)',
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
        paddingX: '10px',
        paddingY: '4px',
        fontSize: font,
        iconOnlyWidth: control,
        label: {
          fontWeight: '500',
        },
        sm: {
          fontSize: font,
          paddingX: '10px',
          paddingY: '4px',
          iconOnlyWidth: control,
        },
        lg: {
          fontSize: font,
          paddingX: '10px',
          paddingY: '4px',
          iconOnlyWidth: control,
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
    datatable: {
      header: {
        padding: cell,
        sm: { padding: cell },
        lg: { padding: cell },
      },
      headerCell: {
        background: '#ffffff',
        hoverBackground: 'rgba(55, 53, 47, 0.03)',
        selectedBackground: '#ffffff',
        color: muted,
        borderColor: line,
        padding: cell,
        sm: { padding: cell },
        lg: { padding: cell },
      },
      columnTitle: {
        fontWeight: '400',
        fontSize: font,
      },
      columnFooter: {
        fontWeight: '400',
        fontSize: font,
      },
      bodyCell: {
        padding: cell,
        borderColor: line,
        sm: { padding: cell },
        lg: { padding: cell },
      },
      footer: {
        padding: cell,
        sm: { padding: cell },
        lg: { padding: cell },
      },
      footerCell: {
        padding: cell,
        sm: { padding: cell },
        lg: { padding: cell },
      },
      row: {
        hoverBackground: 'rgba(55, 53, 47, 0.03)',
      },
      sortIcon: {
        size: '12px',
      },
    },
    paginator: {
      root: {
        padding: '16px 4px 12px',
        gap: '2px',
        background: 'transparent',
      },
      navButton: {
        width: control,
        height: control,
        borderRadius: '4px',
        selectedBackground: 'rgba(55, 53, 47, 0.08)',
        selectedColor: ink,
      },
    },
    tag: {
      root: {
        fontSize: '12px',
        fontWeight: '500',
        padding: '1px 6px',
        borderRadius: '3px',
      },
      primary: { background: '#d3e5ef', color: '#183f57' },
      secondary: { background: '#e8e7e4', color: ink },
      success: { background: '#dbeddb', color: '#1c4d32' },
      info: { background: '#d3e5ef', color: '#183f57' },
      warn: { background: '#fdecc8', color: '#7a5200' },
      danger: { background: '#ffe2dd', color: '#9f2f2a' },
      contrast: { background: ink, color: '#ffffff' },
    },
    checkbox: {
      root: {
        width: '16px',
        height: '16px',
        sm: { width: '16px', height: '16px' },
        lg: { width: '16px', height: '16px' },
      },
      icon: { size: '10px' },
    },
    radiobutton: {
      root: {
        width: '16px',
        height: '16px',
        sm: { width: '16px', height: '16px' },
        lg: { width: '16px', height: '16px' },
      },
    },
    select: {
      dropdown: { width: control },
    },
    multiselect: {
      dropdown: { width: control },
    },
    datepicker: {
      date: {
        width: control,
        height: control,
      },
      dropdown: { width: control },
    },
    inputnumber: {
      button: { width: control },
    },
    dialog: {
      title: {
        fontSize: '16px',
        fontWeight: '600',
      },
      footer: {
        gap: '8px',
      },
    },
    message: {
      text: {
        fontSize: font,
        sm: { fontSize: font },
        lg: { fontSize: font },
      },
      content: {
        padding: '6px 10px',
        sm: { padding: '6px 10px' },
        lg: { padding: '6px 10px' },
      },
    },
    toast: {
      summary: { fontSize: font, fontWeight: '600' },
      detail: { fontSize: '13px', fontWeight: '400' },
    },
    confirmdialog: {
      icon: {
        size: '16px',
        color: '{red.700}',
      },
      content: {
        gap: '12px',
      },
      message: {
        fontSize: font,
        fontWeight: '400',
      },
    },
    menu: {
      item: {
        padding: '4px 8px',
        gap: '8px',
        borderRadius: '4px',
      },
    },
    tooltip: {
      root: {
        fontSize: '12px',
        padding: '4px 8px',
      },
    },
    chip: {
      root: {
        paddingX: '8px',
        paddingY: '2px',
      },
      label: {
        fontSize: '12px',
      },
    },
    avatar: {
      root: {
        width: '28px',
        height: '28px',
        fontSize: '12px',
      },
    },
  },
});

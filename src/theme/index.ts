import React, { createContext, useContext } from "react";

import { colors, type ThemeColors } from "./colors";
import { radii, type Radii } from "./radii";
import { shadows } from "./shadows";
import { layout, spacing, type Layout, type Spacing } from "./spacing";
import { typography } from "./typography";

export interface Theme {
  colors: ThemeColors;
  typography: typeof typography;
  spacing: Spacing;
  layout: Layout;
  radii: Radii;
  shadows: typeof shadows;
}

export const theme: Theme = {
  colors,
  typography,
  spacing,
  layout,
  radii,
  shadows,
};

const ThemeContext = createContext<Theme>(theme);

export interface ThemeProviderProps {
  children: React.ReactNode;
  value?: Theme;
}

/**
 * Provides the Dengue Watch design system tokens to descendant components.
 */
export function ThemeProvider({
  children,
  value = theme,
}: ThemeProviderProps): React.ReactElement {
  return React.createElement(ThemeContext.Provider, { value }, children);
}

/**
 * Returns the active Dengue Watch theme tokens.
 */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export {
  colors,
  layout,
  palette,
  radii,
  shadows,
  spacing,
  typography,
} from "./exports";

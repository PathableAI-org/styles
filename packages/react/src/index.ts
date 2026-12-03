// Entry point for @pathableai/react
//
// This module loads no CSS. Applications import `@pathableai/react/styles.css`
// once for the base and utility CSS. Each official component imports the
// per-component CSS it renders.

// Export theme vocabulary
export { themeColorToken } from './theme/index.js'
export type { ThemeColors, ThemeConfig } from './theme/index.js'

// Export theme data layer
export { defaultTheme, createTheme } from './theme/index.js'
export type { DeepPartial } from './theme/index.js'

// Export theme provider
export { ThemeProvider } from './theme/index.js'
export type { ThemeProviderProps, ColorScheme } from './theme/index.js'

// Export semantic tone and elevation types
export type {
  TextTone,
  SurfaceTone,
  BorderTone,
} from './internal/resolvers/tone.js'
export type { SurfaceElevation } from './internal/resolvers/surface.js'

// Export official components
export { TextInput } from './components/TextInput/index.js'
export { Icon } from './components/Icon/index.js'
export { Link } from './components/Link/index.js'
export { Button } from './components/Button/index.js'
export { ButtonGroup } from './components/ButtonGroup/index.js'
export { Tag } from './components/Tag/index.js'
export { Breadcrumb } from './components/Breadcrumb/index.js'
export { SideNavigation } from './components/SideNavigation/index.js'
export { StepIndicator } from './components/StepIndicator/index.js'
export { Pagination } from './components/Pagination/index.js'
export { Footer } from './components/Footer/index.js'
export { Search } from './components/Search/index.js'
export { ProcessList } from './components/ProcessList/index.js'
export { IconList } from './components/IconList/index.js'
export { Collection } from './components/Collection/index.js'
export { Card, CardGroup } from './components/Card/index.js'
export { List } from './components/List/index.js'
export { SummaryBox } from './components/SummaryBox/index.js'
export { Alert } from './components/Alert/index.js'
export { Checkbox, CheckboxGroup } from './components/Checkbox/index.js'
export { Radio, RadioGroup } from './components/Radio/index.js'
export { Form } from './components/Form/index.js'
export { RangeSlider } from './components/RangeSlider/index.js'
export { Select } from './components/Select/index.js'
export { MemorableDate } from './components/MemorableDate/index.js'
export { SiteAlert } from './components/SiteAlert/index.js'
export { Prose } from './components/Prose/index.js'
export { Table } from './components/Table/index.js'

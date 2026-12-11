export interface MenuItemCommandEvent {
  originalEvent?: Event;
  item?: MenuItem;
}

export interface MenuItem {
  label?: string;
  icon?: string;
  iconClass?: string;
  command?: (event: MenuItemCommandEvent) => void;
  url?: string;
  routerLink?: string | string[];
  queryParams?: Record<string, unknown>;
  items?: MenuItem[];
  disabled?: boolean;
  visible?: boolean;
  separator?: boolean;
  /** Marks the item as the current selection — renders a highlight and a trailing check mark. */
  selected?: boolean;
  styleClass?: string;
  badge?: string;
  badgeStyleClass?: string;
  tooltip?: string;
  tooltipPosition?: 'top' | 'bottom' | 'left' | 'right';
  target?: string;
  id?: string;
  escape?: boolean;
  tabindex?: string;
  automationId?: unknown;
  expanded?: boolean;
  state?: Record<string, unknown>;
  style?: Record<string, string>;
  [key: string]: unknown;
}

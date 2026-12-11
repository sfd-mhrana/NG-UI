export interface TreeNode<T = unknown> {
  data?: T;
  children?: TreeNode<T>[];
  expanded?: boolean;
  leaf?: boolean;
  label?: string;
  icon?: string;
  expandedIcon?: string;
  collapsedIcon?: string;
  key?: string;
  type?: string;
  selectable?: boolean;
  partialSelected?: boolean;
  styleClass?: string;
  draggable?: boolean;
  droppable?: boolean;
  parent?: TreeNode<T>;
  [key: string]: unknown;
}

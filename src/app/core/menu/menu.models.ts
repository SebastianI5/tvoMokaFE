export interface MenuTreeNode {
  id: string;
  code: string;
  route: string | null;
  icon: string | null;
  labelKey: string;
  requiredPermission: string | null;
  sortOrder: number;
  children: MenuTreeNode[];
}

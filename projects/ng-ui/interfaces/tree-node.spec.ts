import { TreeNode } from './tree-node';

describe('TreeNode', () => {
    it('should support a typed data payload with nested children and a parent back-reference', () => {
        interface Row {
            id: number;
        }

        const child: TreeNode<Row> = { key: '1-0', label: 'Child', data: { id: 2 }, leaf: true };
        const parent: TreeNode<Row> = {
            key: '1',
            label: 'Parent',
            data: { id: 1 },
            children: [child],
        };
        child.parent = parent;

        expect(parent.children?.[0]).toBe(child);
        expect(child.parent).toBe(parent);
        expect(parent.data?.id).toBe(1);
    });

    it('should support an untyped extra-data bag alongside known fields', () => {
        const node: TreeNode = { key: 'n1', label: 'Node', customFlag: true };
        expect(node['customFlag']).toBe(true);
    });

    it('should support partial selection and expansion state for checkbox trees', () => {
        const node: TreeNode = { key: 'n2', selectable: true, partialSelected: true, expanded: false };
        expect(node.partialSelected).toBe(true);
        expect(node.expanded).toBe(false);
    });

    it('should allow a minimal empty node', () => {
        const node: TreeNode = {};
        expect(node.children).toBeUndefined();
        expect(node.leaf).toBeUndefined();
    });

    it('should support deep nesting through the children array', () => {
        const leaf: TreeNode<string> = { key: 'c', data: 'leaf', leaf: true };
        const root: TreeNode<string> = { key: 'a', children: [{ key: 'b', children: [leaf] }] };
        expect(root.children?.[0].children?.[0].data).toBe('leaf');
    });
});

import { Component, signal } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate';
import {
  ChartComponent,
  DataViewComponent,
  OrderListComponent,
  OrganizationChartComponent,
  PaginatorComponent,
  PickListComponent,
  ScrollerComponent,
  ScrollPanelComponent,
  SortableColumnDirective,
  SortIconComponent,
  TableComponent,
  TagComponent,
  TimelineComponent,
  TreeComponent,
  TreeNode,
  TreeTableComponent,
  TreeTableTogglerComponent,
} from '@flusys/ng-ui';
import { DemoCardComponent } from '../../components/demo-card/demo-card.component';

interface Employee {
  id: number;
  name: string;
  role: string;
  status: 'active' | 'inactive';
}

@Component({
  selector: 'lib-data-demo',
  imports: [
    ChartComponent,
    DataViewComponent,
    OrderListComponent,
    OrganizationChartComponent,
    PaginatorComponent,
    PickListComponent,
    ScrollerComponent,
    ScrollPanelComponent,
    SortableColumnDirective,
    SortIconComponent,
    TableComponent,
    TagComponent,
    TimelineComponent,
    TreeComponent,
    TreeTableComponent,
    TreeTableTogglerComponent,
    DemoCardComponent,
    TranslatePipe,
  ],
  template: `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-(--f-text-color)">
        {{ 'showcase.data.title' | translate }}
      </h1>
      <p class="text-sm text-(--f-text-muted-color) mt-1">
        {{ 'showcase.data.subtitle' | translate }}
      </p>
    </div>

    <div class="grid grid-cols-1 gap-4">
      <lib-demo-card [title]="'showcase.data.table.title' | translate">
        <f-table [value]="employees" class="w-full">
          <ng-template #header>
            <tr>
              <th fSortableColumn="name">Name <f-sorticon field="name" /></th>
              <th fSortableColumn="role">Role <f-sorticon field="role" /></th>
              <th fSortableColumn="status">
                Status <f-sorticon field="status" />
              </th>
            </tr>
          </ng-template>
          <ng-template #body let-row>
            <tr>
              <td>{{ row.name }}</td>
              <td>{{ row.role }}</td>
              <td>
                <f-tag
                  [value]="row.status"
                  [severity]="row.status === 'active' ? 'success' : 'secondary'"
                />
              </td>
            </tr>
          </ng-template>
        </f-table>
      </lib-demo-card>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <lib-demo-card [title]="'showcase.data.tree.title' | translate">
          <f-tree
            [value]="treeNodes"
            selectionMode="checkbox"
            [filter]="true"
          />
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.treetable.title' | translate">
          <f-treetable [value]="treeNodes" class="w-full">
            <ng-template #header>
              <tr>
                <th>Name</th>
              </tr>
            </ng-template>
            <ng-template #body let-rowNode>
              <tr>
                <td>
                  <f-treetabletoggler [rowNode]="rowNode" />
                  {{ rowNode.node.label }}
                </td>
              </tr>
            </ng-template>
          </f-treetable>
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.dataview.title' | translate">
          <f-dataview
            [value]="employees"
            [showLayoutToggle]="false"
            class="w-full"
          >
            <ng-template let-item>
              <div
                class="border border-(--f-content-border-color) rounded-lg p-3 text-sm"
              >
                <div class="font-medium">{{ item.name }}</div>
                <div class="text-(--f-text-muted-color) text-xs">
                  {{ item.role }}
                </div>
              </div>
            </ng-template>
          </f-dataview>
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.timeline.title' | translate">
          <f-timeline [value]="timelineEvents">
            <ng-template let-event>
              <div class="text-sm font-medium">{{ event.title }}</div>
              <div class="text-xs text-(--f-text-muted-color)">
                {{ event.time }}
              </div>
            </ng-template>
          </f-timeline>
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.picklist.title' | translate">
          <f-picklist
            [(source)]="pickSource"
            [(target)]="pickTarget"
            sourceHeader="Available"
            targetHeader="Chosen"
            class="w-full"
          >
            <ng-template let-item>{{ item }}</ng-template>
          </f-picklist>
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.orderlist.title' | translate">
          <f-orderlist
            [(value)]="orderItems"
            header="Priority order"
            class="w-full"
          >
            <ng-template let-item>{{ item }}</ng-template>
          </f-orderlist>
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.orgchart.title' | translate">
          <f-organizationchart [value]="orgChartRoot" />
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.scrollpanel.title' | translate">
          <f-scrollpanel maxHeight="10rem" class="w-full">
            <p class="text-sm text-(--f-text-muted-color) pr-2">
              {{ longText }}
            </p>
          </f-scrollpanel>
        </lib-demo-card>

        <lib-demo-card
          [title]="'showcase.data.scroller.title' | translate"
          [description]="'showcase.data.scroller.description' | translate"
        >
          <f-scroller
            [items]="manyItems"
            [itemSize]="32"
            scrollHeight="10rem"
            class="w-full"
          >
            <ng-template let-item>
              <div
                class="px-2 py-1.5 text-sm border-b border-(--f-content-border-color)"
              >
                {{ item }}
              </div>
            </ng-template>
          </f-scroller>
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.paginator.title' | translate">
          <f-paginator [rows]="10" [totalRecords]="120" [first]="0" />
        </lib-demo-card>

        <lib-demo-card [title]="'showcase.data.chart.title' | translate">
          <f-chart type="bar" [data]="chartData" height="220" class="w-full" />
        </lib-demo-card>
      </div>
    </div>
  `,
})
export class DataDemoComponent {
  readonly employees: Employee[] = [
    { id: 1, name: 'Ava Chen', role: 'Frontend Engineer', status: 'active' },
    { id: 2, name: 'Marcus Lee', role: 'Backend Engineer', status: 'active' },
    { id: 3, name: 'Priya Nair', role: 'Designer', status: 'inactive' },
  ];

  readonly treeNodes: TreeNode[] = [
    {
      label: 'Engineering',
      children: [
        { label: 'Frontend', children: [{ label: 'Ava Chen' }] },
        { label: 'Backend', children: [{ label: 'Marcus Lee' }] },
      ],
    },
    { label: 'Design', children: [{ label: 'Priya Nair' }] },
  ];

  readonly timelineEvents = [
    { title: 'Order placed', time: '09:00 AM' },
    { title: 'Order shipped', time: '11:45 AM' },
    { title: 'Out for delivery', time: '02:30 PM' },
  ];

  readonly pickSource = signal(['Draft', 'Review', 'Archived']);
  readonly pickTarget = signal(['Published']);
  readonly orderItems = signal(['Critical', 'High', 'Medium', 'Low']);

  readonly orgChartRoot: TreeNode = {
    label: 'CEO',
    children: [
      { label: 'CTO', children: [{ label: 'Eng Lead' }] },
      { label: 'CFO', children: [{ label: 'Finance Lead' }] },
    ],
  };

  readonly longText =
    'ng-ui is a native Angular component library built on signals, standalone components and Tailwind. '.repeat(
      8,
    );

  readonly manyItems = Array.from({ length: 500 }, (_, i) => `Row ${i + 1}`);

  readonly chartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    datasets: [
      {
        label: 'Signups',
        data: [12, 19, 8, 15, 22],
        backgroundColor: '#6366f1',
      },
    ],
  };
}

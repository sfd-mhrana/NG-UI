import { Routes } from '@angular/router';

export const SHOWCASE_ROUTES: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        loadComponent: () =>
          import('../pages/showcase-index/showcase-index.component').then(
            (m) => m.ShowcaseIndexComponent,
          ),
      },
      {
        path: 'display',
        loadComponent: () =>
          import('../pages/display-demo/display-demo.component').then(
            (m) => m.DisplayDemoComponent,
          ),
      },
      {
        path: 'menu',
        loadComponent: () =>
          import('../pages/menu-demo/menu-demo.component').then(
            (m) => m.MenuDemoComponent,
          ),
      },
      {
        path: 'form',
        loadComponent: () =>
          import('../pages/form-demo/form-demo.component').then(
            (m) => m.FormDemoComponent,
          ),
      },
      {
        path: 'overlay',
        loadComponent: () =>
          import('../pages/overlay-demo/overlay-demo.component').then(
            (m) => m.OverlayDemoComponent,
          ),
      },
      {
        path: 'data',
        loadComponent: () =>
          import('../pages/data-demo/data-demo.component').then(
            (m) => m.DataDemoComponent,
          ),
      },
      {
        path: 'panel',
        loadComponent: () =>
          import('../pages/panel-demo/panel-demo.component').then(
            (m) => m.PanelDemoComponent,
          ),
      },
      {
        path: 'media',
        loadComponent: () =>
          import('../pages/media-demo/media-demo.component').then(
            (m) => m.MediaDemoComponent,
          ),
      },
      {
        path: 'misc',
        loadComponent: () =>
          import('../pages/misc-demo/misc-demo.component').then(
            (m) => m.MiscDemoComponent,
          ),
      },
    ],
  },
];

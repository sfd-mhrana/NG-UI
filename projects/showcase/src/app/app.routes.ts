import { Routes } from '@angular/router';
import { SHOWCASE_ROUTES } from './showcase/routes/showcase.routes';

export const routes: Routes = [
  { path: '', children: SHOWCASE_ROUTES },
  { path: '**', redirectTo: '' },
];

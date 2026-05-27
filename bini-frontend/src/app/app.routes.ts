import { Routes } from '@angular/router';
import { LoginComponent } from './auth/login/login';
import { MainLayoutComponent } from './layout/main-layout/main-layout';
import { DashboardComponent } from './features/dashboard/dashboard';
import { BiniComponent } from './features/bini/bini';
import { RequestFormComponent } from './features/request-form/request-form';
import { W2fComponent } from './features/w2f/w2f';
import { AdminDashboardComponent } from './dashboard/admin-dashboard/admin-dashboard';
import { TechDashboardComponent } from './dashboard/tech-dashboard/tech-dashboard';
import { NonTechDashboardComponent } from './dashboard/nontech-dashboard/nontech-dashboard';
import { DashboardRedirectComponent } from './dashboard/dashboard-redirect/dashboard-redirect';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: 'dashboard',         component: DashboardRedirectComponent },
      { path: 'dashboard/admin',   component: AdminDashboardComponent },
      { path: 'dashboard/tech',    component: TechDashboardComponent },
      { path: 'dashboard/nontech', component: NonTechDashboardComponent },

      { path: 'bini', component: BiniComponent },
      { path: ':section/new', component: RequestFormComponent },
      { path: 'w2f', component: W2fComponent },
      { path: 'general', component: DashboardComponent }
    ]
  }
];
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: '',
    component: TabsPage,   // ← Corrección: eliminar 'tabs' del path
    children: [
      { path: 'tab1', loadChildren: () => import('../tab1/tab1.module').then(m => m.Tab1PageModule) },
      { path: 'tab2', loadChildren: () => import('../tab2/tab2.module').then(m => m.Tab2PageModule) },
      { path: 'tab3', loadChildren: () => import('../tab3/tab3.module').then(m => m.Tab3PageModule) },
      { path: '', redirectTo: 'tab1', pathMatch: 'full' }
    ]
  }
];
  

@NgModule({
  imports: [RouterModule.forChild(routes)],
})
export class TabsPageRoutingModule {
  constructor() {
    console.log('[TABS-ROUTER] ✅ TabsPageRoutingModule inicializado');
    console.log('[TABS-ROUTER] 🛣️ Rutas de tabs configuradas:', routes.map(r => ({
      path: r.path || '(root)',
      children: r.children?.map(c => c.path) || 'none',
      redirectTo: r.redirectTo
    })));
  }
}

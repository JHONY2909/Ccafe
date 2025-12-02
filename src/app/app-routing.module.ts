import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { LoginPage } from './login/login.page';
import { DiagnosticsPage } from './diagnostics/diagnostics.page';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: LoginPage
  },
  {
    path: 'diagnostics',
    component: DiagnosticsPage
  },
  {
    path: 'productos',
    loadChildren: () => import('./productos/productos.module').then(m => {
      console.log('[ROUTER] ✅ Productos module cargado exitosamente');
      return m.ProductosModule;
    })
  },
  {
    path: 'tabs',
    loadChildren: () => import('./tabs/tabs.module').then(m => {
      console.log('[ROUTER] ✅ Tabs module cargado exitosamente:', m);
      return m.TabsPageModule;
    })
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { 
    preloadingStrategy: PreloadAllModules,
    enableTracing: true // Habilitar tracing para debugging
  })],
  exports: [RouterModule]
})
export class AppRoutingModule {
  constructor() {
    console.log('[ROUTER] 📋 AppRoutingModule inicializado');
    console.log('[ROUTER] 🛣️ Rutas configuradas:', routes.map(r => ({ path: r.path, hasChildren: !!r.children })));
  }
}
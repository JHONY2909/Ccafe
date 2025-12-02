import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ProductosPage } from './productos.page';
import { ProductoFormPage } from './producto-form.page';

const routes: Routes = [
  {
    path: '',
    redirectTo: '/productos/lista',
    pathMatch: 'full'
  },
  {
    path: 'lista',
    component: ProductosPage
  },
  {
    path: 'form',
    component: ProductoFormPage
  },
  {
    path: 'form/:id',
    component: ProductoFormPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProductosRoutingModule { }
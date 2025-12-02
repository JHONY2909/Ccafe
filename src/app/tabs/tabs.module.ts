import { IonicModule } from '@ionic/angular';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TabsPageRoutingModule } from './tabs-routing.module';

import { TabsPage } from './tabs.page';

@NgModule({
  imports: [
    IonicModule,
    CommonModule,
    FormsModule,
    TabsPageRoutingModule
  ],
  declarations: [TabsPage]
})
export class TabsPageModule {
  constructor() {
    console.log('[TABS] ✅ TabsPageModule cargado exitosamente');
    console.log('[TABS] 🏗️ Estructura del módulo:', {
      ionicModule: !!IonicModule,
      commonModule: !!CommonModule,
      formsModule: !!FormsModule,
      routingModule: !!TabsPageRoutingModule,
      tabsPageDeclared: !!TabsPage
    });
  }
}

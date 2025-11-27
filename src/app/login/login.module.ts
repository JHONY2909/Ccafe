import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';   // ← Esta línea
import { IonicModule } from '@ionic/angular';
import { LoginPageRoutingModule } from './login-routing.module';  // ← sigue igual

@NgModule({
  imports: [
    CommonModule,
    FormsModule,                    // ← Aquí
    IonicModule,
    LoginPageRoutingModule
  ],
})
export class LoginPageModule {}
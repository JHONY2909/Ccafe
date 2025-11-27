import { Component } from '@angular/core';
import { NavController } from '@ionic/angular';
import { Storage } from '@ionic/storage-angular';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage {
  username: string = '';
  password: string = '';

  constructor(
    private navCtrl: NavController,
    private storage: Storage
  ) {}

  async ionViewWillEnter() {
    await this.storage.create();
    // Usuario por defecto (solo la primera vez)
    const userExists = await this.storage.get('user');
    if (!userExists) {
      await this.storage.set('user', { username: 'admin', password: '1234' });
    }
  }

  async login() {
    const user = await this.storage.get('user');
    if (this.username === user.username && this.password === user.password) {
      // Navegación a tabs (se redireccionará automáticamente a tab1)
      this.navCtrl.navigateRoot('tabs');
    } else {
      alert('Usuario o contraseña incorrectos');
    }
  }
}
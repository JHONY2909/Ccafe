import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  standalone: false,
})
export class TabsPage implements OnInit, OnDestroy {

  constructor(private router: Router) {
    console.log('[TABS-PAGE] 🔧 Constructor de TabsPage llamado');
  }

  ngOnInit() {
    console.log('[TABS-PAGE] ✅ TabsPage inicializado correctamente');
    console.log('[TABS-PAGE] 🛣️ Router URL actual:', this.router.url);
    console.log('[TABS-PAGE] 🧭 Navegación disponible:', !!this.router.navigate);
  }

  ngOnDestroy() {
    console.log('[TABS-PAGE] 🔄 TabsPage destruido');
  }

}

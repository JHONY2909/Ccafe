import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

/**
 * Interfaz para configuración de loading
 */
export interface LoadingConfig {
  /** Si está cargando */
  loading: boolean;
  /** Mensaje de carga */
  message?: string;
  /** Subtítulo opcional */
  subtitle?: string;
  /** Porcentaje de progreso (0-100) */
  progress?: number;
  /** Texto de progreso personalizado */
  progressText?: string;
}

/**
 * Interfaz para tipos de loading
 */
export interface LoadingType {
  /** Nombre del tipo */
  name: string;
  /** Configuración por defecto */
  config: LoadingConfig;
}

/**
 * Componente de estado de carga reutilizable
 * 
 * @description Componente para mostrar diferentes estados de carga con
 * estilos personalizables, progress bars, y mensajes informativos.
 */
@Component({
  selector: 'app-loading-state',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './loading-state.component.html',
  styleUrls: ['./loading-state.component.scss']
})
export class LoadingStateComponent implements OnInit, OnChanges {
  /** Configuración de loading */
  @Input() config: LoadingConfig = {
    loading: false,
    message: 'Cargando...'
  };
  
  /** Tipo de loading */
  @Input() type: 'spinner' | 'dots' | 'pulse' | 'progress' | 'custom' = 'spinner';
  
  /** Tamaño del spinner */
  @Input() size: 'small' | 'medium' | 'large' = 'medium';
  
  /** Color del spinner */
  @Input() color: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'medium' = 'primary';
  
  /** Si mostrar overlay */
  @Input() overlay: boolean = true;
  
  /** Si mostrar backdrop */
  @Input() backdrop: boolean = true;
  
  /** Si mostrar progress bar */
  @Input() showProgress: boolean = false;
  
  /** Si mostrar tiempo transcurrido */
  @Input() showElapsedTime: boolean = false;
  
  /** Posición del loading */
  @Input() position: 'center' | 'top' | 'bottom' = 'center';
  
  /** Altura personalizada (para fullscreen) */
  @Input() height: string = 'auto';
  
  /** Ancho personalizado */
  @Input() width: string = 'auto';
  
  /** Si es fullscreen */
  @Input() fullscreen: boolean = false;
  
  /** Texto personalizado adicional */
  @Input() customContent: string = '';
  
  /** Si mostrar animación de entrada */
  @Input() showAnimation: boolean = true;
  
  /** Evento cuando se completa el loading */
  @Output() loadingComplete = new EventEmitter<void>();
  
  /** Evento cuando se cancela el loading */
  @Output() loadingCancel = new EventEmitter<void>();

  /** Tiempo de inicio del loading */
  private startTime: number = 0;
  
  /** Tiempo transcurrido */
  elapsedTime: number = 0;
  
  /** Interval para actualizar tiempo */
  private timeInterval: any;

  // Configuraciones predefinidas
  readonly LOADING_TYPES: LoadingType[] = [
    {
      name: 'spinner',
      config: { loading: true, message: 'Cargando...' }
    },
    {
      name: 'dots',
      config: { loading: true, message: 'Procesando' }
    },
    {
      name: 'pulse',
      config: { loading: true, message: 'Preparando datos' }
    },
    {
      name: 'progress',
      config: { loading: true, message: 'Descargando...' }
    }
  ];

  ngOnInit() {
    console.log('[LOADING-STATE] 🚀 Inicializando componente de loading');
    this.initializeLoading();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['config'] && !changes['config'].firstChange) {
      console.log('[LOADING-STATE] 🔄 Configuración actualizada:', this.config);
      this.handleLoadingChange();
    }
    
    if (changes['type']) {
      console.log('[LOADING-STATE] 🔄 Tipo cambiado:', this.type);
      this.updateTypeConfig();
    }
  }

  /**
   * Inicializar configuración de loading
   */
  private initializeLoading() {
    if (this.config.loading) {
      this.startLoading();
    }
    this.updateTypeConfig();
  }

  /**
   * Manejar cambios en el estado de loading
   */
  private handleLoadingChange() {
    if (this.config.loading) {
      this.startLoading();
    } else {
      this.stopLoading();
    }
  }

  /**
   * Iniciar loading
   */
  private startLoading() {
    this.startTime = Date.now();
    this.updateElapsedTime();
    
    if (this.showElapsedTime) {
      this.timeInterval = setInterval(() => {
        this.updateElapsedTime();
      }, 1000);
    }
    
    console.log('[LOADING-STATE] ✅ Loading iniciado');
  }

  /**
   * Detener loading
   */
  private stopLoading() {
    this.clearTimeInterval();
    this.elapsedTime = 0;
    
    console.log('[LOADING-STATE] ⏹️ Loading detenido');
    
    if (this.startTime > 0) {
      this.loadingComplete.emit();
    }
  }

  /**
   * Actualizar configuración según el tipo
   */
  private updateTypeConfig() {
    const typeConfig = this.LOADING_TYPES.find(t => t.name === this.type);
    if (typeConfig) {
      this.config = { ...typeConfig.config, ...this.config };
    }
  }

  /**
   * Actualizar tiempo transcurrido
   */
  private updateElapsedTime() {
    this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
  }

  /**
   * Limpiar interval de tiempo
   */
  private clearTimeInterval() {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
      this.timeInterval = null;
    }
  }

  /**
   * Obtener nombre del spinner según el tipo
   */
  getSpinnerName(): string {
    switch (this.type) {
      case 'spinner': return 'dots';
      case 'dots': return 'dots';
      case 'pulse': return 'bubbles';
      case 'progress': return 'lines';
      case 'custom': return 'crescent';
      default: return 'dots';
    }
  }

  /**
   * Obtener duración de animación según el tipo
   */
  getAnimationDuration(): string {
    switch (this.type) {
      case 'spinner': return '1000ms';
      case 'dots': return '1500ms';
      case 'pulse': return '2000ms';
      case 'progress': return '3000ms';
      default: return '1000ms';
    }
  }

  /**
   * Obtener clase CSS para el tipo
   */
  getTypeClass(): string {
    return `loading-${this.type}`;
  }

  /**
   * Obtener clase CSS para la posición
   */
  getPositionClass(): string {
    return `loading-${this.position}`;
  }

  /**
   * Obtener estilo personalizado
   */
  getCustomStyle(): any {
    const style: any = {};
    
    if (this.height !== 'auto') {
      style['height'] = this.height;
    }
    
    if (this.width !== 'auto') {
      style['width'] = this.width;
    }
    
    if (this.fullscreen) {
      style['position'] = 'fixed';
      style['top'] = '0';
      style['left'] = '0';
      style['width'] = '100vw';
      style['height'] = '100vh';
      style['z-index'] = '9999';
    }
    
    return style;
  }

  /**
   * Formatear tiempo transcurrido
   */
  formatElapsedTime(): string {
    const minutes = Math.floor(this.elapsedTime / 60);
    const seconds = this.elapsedTime % 60;
    
    if (minutes > 0) {
      return `${minutes}:${seconds.toString().padStart(2, '0')} min`;
    } else {
      return `${seconds} seg`;
    }
  }

  /**
   * Formatear porcentaje de progreso
   */
  getProgressText(): string {
    if (this.config.progressText) {
      return this.config.progressText;
    }
    
    if (this.config.progress !== undefined) {
      return `${this.config.progress}% completado`;
    }
    
    return '';
  }

  /**
   * Cancelar loading
   */
  cancelLoading() {
    console.log('[LOADING-STATE] ❌ Loading cancelado por el usuario');
    this.clearTimeInterval();
    this.loadingCancel.emit();
  }

  /**
   * Track by function para ngFor
   */
  trackByLoadingType(index: number, type: LoadingType): string {
    return type.name;
  }

  /**
   * Verificar si debe mostrar contenido personalizado
   */
  shouldShowCustomContent(): boolean {
    return this.type === 'custom' && this.customContent.trim().length > 0;
  }

  /**
   * Verificar si debe mostrar progress bar
   */
  shouldShowProgressBar(): boolean {
    return this.showProgress && 
           (this.type === 'progress' || this.config.progress !== undefined);
  }
}
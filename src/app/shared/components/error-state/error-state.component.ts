import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

/**
 * Interfaz para configuración de errores
 */
export interface ErrorConfig {
  /** Si hay un error */
  hasError: boolean;
  /** Tipo de error */
  type: 'network' | 'server' | 'validation' | 'not-found' | 'permission' | 'timeout' | 'custom';
  /** Mensaje principal del error */
  title?: string;
  /** Mensaje descriptivo del error */
  message?: string;
  /** Detalles adicionales */
  details?: string;
  /** Código de error */
  code?: string | number;
  /** Datos relacionados con el error */
  data?: any;
}

/**
 * Interfaz para acciones de error
 */
export interface ErrorAction {
  /** Texto del botón */
  label: string;
  /** Icono del botón */
  icon?: string;
  /** Color del botón */
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'medium';
  /** Si la acción está habilitada */
  enabled?: boolean;
  /** Handler de la acción */
  handler: () => void;
}

/**
 * Interfaz para tipos de error predefinidos
 */
export interface ErrorType {
  /** Nombre del tipo */
  name: string;
  /** Icono representativo */
  icon: string;
  /** Color del icono */
  color: string;
  /** Mensaje por defecto */
  defaultTitle: string;
  /** Descripción por defecto */
  defaultMessage: string;
}

/**
 * Componente de estado de error reutilizable
 * 
 * @description Componente para mostrar diferentes tipos de errores
 * con opciones de reintentar, ir a soporte, o navegar a otra página.
 */
@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './error-state.component.html',
  styleUrls: ['./error-state.component.scss']
})
export class ErrorStateComponent implements OnInit, OnChanges {
  /** Configuración de error */
  @Input() config: ErrorConfig = {
    hasError: false,
    type: 'custom'
  };
  
  /** Acciones disponibles */
  @Input() actions: ErrorAction[] = [];
  
  /** Si mostrar botón de reintentar por defecto */
  @Input() showRetry: boolean = true;
  
  /** Si mostrar botón de ir a soporte */
  @Input() showSupport: boolean = false;
  
  /** Si mostrar botón de ir al inicio */
  @Input() showHome: boolean = true;
  
  /** Si mostrar detalles del error */
  @Input() showDetails: boolean = false;
  
  /** Si usar diseño compacto */
  @Input() compact: boolean = false;
  
  /** Si mostrar ilustraciones */
  @Input() showIllustrations: boolean = true;
  
  /** Posición del error */
  @Input() position: 'center' | 'top' | 'bottom' = 'center';
  
  /** Si es fullscreen */
  @Input() fullscreen: boolean = false;
  
  /** Altura personalizada */
  @Input() height: string = 'auto';
  
  /** Texto del botón de reintentar personalizado */
  @Input() retryText: string = 'Reintentar';
  
  /** Texto del botón de soporte personalizado */
  @Input() supportText: string = 'Contactar Soporte';
  
  /** Texto del botón de inicio personalizado */
  @Input() homeText: string = 'Ir al Inicio';
  
  /** Evento cuando se reintenta */
  @Output() retry = new EventEmitter<void>();
  
  /** Evento cuando se contacta soporte */
  @Output() contactSupport = new EventEmitter<void>();
  
  /** Evento cuando se va al inicio */
  @Output() goHome = new EventEmitter<void>();
  
  /** Evento cuando se reporta el error */
  @Output() reportError = new EventEmitter<ErrorConfig>();

  /** Si los detalles están expandidos */
  showExpandedDetails: boolean = false;

  // Configuraciones de tipos de error
  readonly ERROR_TYPES: ErrorType[] = [
    {
      name: 'network',
      icon: 'cloud-offline-outline',
      color: 'warning',
      defaultTitle: 'Sin conexión',
      defaultMessage: 'No se puede conectar con el servidor. Verifica tu conexión a internet.'
    },
    {
      name: 'server',
      icon: 'server-outline',
      color: 'danger',
      defaultTitle: 'Error del servidor',
      defaultMessage: 'Hubo un problema en el servidor. Inténtalo de nuevo más tarde.'
    },
    {
      name: 'validation',
      icon: 'alert-circle-outline',
      color: 'warning',
      defaultTitle: 'Datos inválidos',
      defaultMessage: 'Los datos proporcionados no son válidos. Revisa la información e inténtalo de nuevo.'
    },
    {
      name: 'not-found',
      icon: 'search-outline',
      color: 'medium',
      defaultTitle: 'No encontrado',
      defaultMessage: 'El recurso que buscas no existe o ha sido movido.'
    },
    {
      name: 'permission',
      icon: 'lock-closed-outline',
      color: 'warning',
      defaultTitle: 'Acceso denegado',
      defaultMessage: 'No tienes permisos para acceder a este recurso.'
    },
    {
      name: 'timeout',
      icon: 'time-outline',
      color: 'warning',
      defaultTitle: 'Tiempo agotado',
      defaultMessage: 'La operación tardó más tiempo del esperado. Inténtalo de nuevo.'
    },
    {
      name: 'custom',
      icon: 'alert-triangle-outline',
      color: 'danger',
      defaultTitle: 'Error',
      defaultMessage: 'Ha ocurrido un error inesperado.'
    }
  ];

  ngOnInit() {
    console.log('[ERROR-STATE] 🚀 Inicializando componente de error');
    this.initializeError();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['config'] && !changes['config'].firstChange) {
      console.log('[ERROR-STATE] 🔄 Configuración actualizada:', this.config);
      this.initializeError();
    }
  }

  /**
   * Inicializar configuración de error
   */
  private initializeError() {
    if (this.config.hasError) {
      this.setupDefaultActions();
      this.logError();
    }
  }

  /**
   * Configurar acciones por defecto
   */
  private setupDefaultActions() {
    const defaultActions: ErrorAction[] = [];

    // Botón de reintentar
    if (this.showRetry) {
      defaultActions.push({
        label: this.retryText,
        icon: 'refresh-outline',
        color: 'primary',
        handler: () => this.handleRetry()
      });
    }

    // Botón de soporte
    if (this.showSupport) {
      defaultActions.push({
        label: this.supportText,
        icon: 'help-circle-outline',
        color: 'medium',
        handler: () => this.handleSupport()
      });
    }

    // Botón de inicio
    if (this.showHome) {
      defaultActions.push({
        label: this.homeText,
        icon: 'home-outline',
        color: 'secondary',
        handler: () => this.handleHome()
      });
    }

    // Combinar con acciones personalizadas
    this.actions = [...defaultActions, ...this.actions];
  }

  /**
   * Obtener configuración del tipo de error
   */
  getErrorTypeConfig(): ErrorType {
    return this.ERROR_TYPES.find(type => type.name === this.config.type) || 
           this.ERROR_TYPES.find(type => type.name === 'custom')!;
  }

  /**
   * Obtener icono del error
   */
  getErrorIcon(): string {
    return this.getErrorTypeConfig().icon;
  }

  /**
   * Obtener color del icono
   */
  getIconColor(): string {
    return this.getErrorTypeConfig().color;
  }

  /**
   * Obtener título del error
   */
  getErrorTitle(): string {
    return this.config.title || this.getErrorTypeConfig().defaultTitle;
  }

  /**
   * Obtener mensaje del error
   */
  getErrorMessage(): string {
    return this.config.message || this.getErrorTypeConfig().defaultMessage;
  }

  /**
   * Alternar expansión de detalles
   */
  toggleDetails() {
    this.showExpandedDetails = !this.showExpandedDetails;
    console.log('[ERROR-STATE] 👁️ Detalles:', this.showExpandedDetails ? 'expandidos' : 'ocultos');
  }

  /**
   * Manejar reintento
   */
  handleRetry() {
    console.log('[ERROR-STATE] 🔄 Reintentando operación...');
    this.retry.emit();
  }

  /**
   * Manejar contacto con soporte
   */
  handleSupport() {
    console.log('[ERROR-STATE] 🆘 Contactando soporte...');
    this.contactSupport.emit();
  }

  /**
   * Manejar navegación al inicio
   */
  handleHome() {
    console.log('[ERROR-STATE] 🏠 Navegando al inicio...');
    this.goHome.emit();
  }

  /**
   * Reportar error
   */
  reportErrorToSupport() {
    console.log('[ERROR-STATE] 📧 Reportando error...');
    this.reportError.emit(this.config);
  }

  /**
   * Obtener clase CSS para el tipo de error
   */
  getErrorTypeClass(): string {
    return `error-${this.config.type}`;
  }

  /**
   * Obtener clase CSS para la posición
   */
  getPositionClass(): string {
    return `error-${this.position}`;
  }

  /**
   * Obtener estilo personalizado
   */
  getCustomStyle(): any {
    const style: any = {};
    
    if (this.height !== 'auto') {
      style['height'] = this.height;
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
   * Verificar si debe mostrar código de error
   */
  shouldShowCode(): boolean {
    return !!this.config.code && this.showDetails;
  }

  /**
   * Verificar si debe mostrar datos del error
   */
  shouldShowData(): boolean {
    return !!this.config.data && this.showDetails;
  }

  /**
   * Formatear código de error
   */
  formatErrorCode(): string {
    return `ERR-${this.config.code}`;
  }

  /**
   * Obtener datos del error como JSON
   */
  getErrorDataAsJSON(): string {
    return JSON.stringify(this.config.data, null, 2);
  }

  /**
   * Track by function para ngFor
   */
  trackByAction(index: number, action: ErrorAction): string {
    return action.label;
  }

  /**
   * Registrar error para debugging
   */
  private logError() {
    console.group('[ERROR-STATE] 🚨 Error detectado');
    console.log('Tipo:', this.config.type);
    console.log('Título:', this.getErrorTitle());
    console.log('Mensaje:', this.getErrorMessage());
    console.log('Código:', this.config.code);
    console.log('Datos:', this.config.data);
    console.groupEnd();
  }

  /**
   * Verificar si es error de red
   */
  get isNetworkError(): boolean {
    return this.config.type === 'network';
  }

  /**
   * Verificar si es error del servidor
   */
  get isServerError(): boolean {
    return this.config.type === 'server';
  }

  /**
   * Verificar si es error de permisos
   */
  get isPermissionError(): boolean {
    return this.config.type === 'permission';
  }

  /**
   * Verificar si es error de validación
   */
  get isValidationError(): boolean {
    return this.config.type === 'validation';
  }

  /**
   * Verificar si es error de no encontrado
   */
  get isNotFoundError(): boolean {
    return this.config.type === 'not-found';
  }

  /**
   * Verificar si es error de timeout
   */
  get isTimeoutError(): boolean {
    return this.config.type === 'timeout';
  }

  /**
   * Obtener sugerencias basadas en el tipo de error
   */
  getSuggestions(): string[] {
    const suggestions: string[] = [];
    
    switch (this.config.type) {
      case 'network':
        suggestions.push('Verifica tu conexión a internet');
        suggestions.push('Intenta recargar la página');
        suggestions.push('Verifica si el servidor está disponible');
        break;
      case 'server':
        suggestions.push('Espera unos minutos e inténtalo de nuevo');
        suggestions.push('Contacta al administrador del sistema');
        break;
      case 'permission':
        suggestions.push('Verifica que tengas los permisos necesarios');
        suggestions.push('Contacta al administrador para obtener acceso');
        break;
      case 'validation':
        suggestions.push('Revisa todos los campos del formulario');
        suggestions.push('Verifica que los datos tengan el formato correcto');
        break;
      case 'not-found':
        suggestions.push('Verifica la URL que estás intentando acceder');
        suggestions.push('Usa la navegación del sitio para encontrar lo que buscas');
        break;
      case 'timeout':
        suggestions.push('Intenta con una conexión más estable');
        suggestions.push('Reduce la cantidad de datos si es posible');
        break;
      default:
        suggestions.push('Intenta recargar la página');
        suggestions.push('Contacta al soporte técnico si el problema persiste');
        break;
    }
    
    return suggestions;
  }
}
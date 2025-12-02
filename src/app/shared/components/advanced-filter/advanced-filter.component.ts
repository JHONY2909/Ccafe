import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

/**
 * Interfaz para definir opciones de filtro
 */
export interface FilterOption {
  /** Clave única del filtro */
  key: string;
  /** Etiqueta visible del filtro */
  label: string;
  /** Tipo de campo de filtro */
  type: 'text' | 'select' | 'number' | 'date' | 'range';
  /** Opciones para campos select */
  options?: { value: any; label: string }[];
  /** Valor mínimo para rangos numéricos */
  min?: number;
  /** Valor máximo para rangos numéricos */
  max?: number;
  /** Placeholder para campos de texto */
  placeholder?: string;
  /** Si el filtro está habilitado */
  enabled?: boolean;
}

/**
 * Interfaz para eventos de filtro
 */
export interface FilterChange {
  /** Filtros aplicados */
  filters: { [key: string]: any };
  /** Si los filtros están activos */
  hasActiveFilters: boolean;
}

/**
 * Componente de filtro avanzado reutilizable
 * 
 * @description Este componente proporciona filtros dinámicos y avanzados para tablas de datos
 * con soporte para múltiples tipos de campos y filtrado en tiempo real.
 */
@Component({
  selector: 'app-advanced-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule],
  templateUrl: './advanced-filter.component.html',
  styleUrls: ['./advanced-filter.component.scss']
})
export class AdvancedFilterComponent implements OnInit, OnChanges {
  /** Opciones de filtro configurables */
  @Input() filterOptions: FilterOption[] = [];
  
  /** Filtros iniciales */
  @Input() initialFilters: { [key: string]: any } = {};
  
  /** Placeholder para el campo de búsqueda general */
  @Input() searchPlaceholder: string = 'Buscar...';
  
  /** Si mostrar el botón de limpiar filtros */
  @Input() showClearButton: boolean = true;
  
  /** Si mostrar el botón de aplicar filtros */
  @Input() showApplyButton: boolean = false;
  
  /** Si aplicar filtros automáticamente al cambiar */
  @Input() autoApply: boolean = true;
  
  /** Tiempo de debounce para búsqueda en tiempo real (ms) */
  @Input() debounceTime: number = 300;
  
  /** Evento que se dispara cuando cambian los filtros */
  @Output() filterChange = new EventEmitter<FilterChange>();
  
  /** Evento que se dispara cuando se limpian los filtros */
  @Output() filterClear = new EventEmitter<void>();

  /** Formulario reactivo para manejar los filtros */
  filterForm: FormGroup;
  
  /** Filtros aplicados actualmente */
  currentFilters: { [key: string]: any } = {};
  
  /** Si hay filtros activos */
  hasActiveFilters: boolean = false;
  
  /** Mostrar/Ocultar panel de filtros avanzados */
  showAdvancedFilters: boolean = false;

  constructor(private formBuilder: FormBuilder) {
    this.filterForm = this.formBuilder.group({});
  }

  ngOnInit() {
    console.log('[ADVANCED-FILTER] 🚀 Inicializando componente de filtro avanzado');
    this.initializeForm();
    this.setupFormSubscriptions();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['filterOptions'] && !changes['filterOptions'].firstChange) {
      console.log('[ADVANCED-FILTER] 🔄 Opciones de filtro cambiadas');
      this.initializeForm();
    }
    
    if (changes['initialFilters'] && !changes['initialFilters'].firstChange) {
      console.log('[ADVANCED-FILTER] 🔄 Filtros iniciales cambiados');
      this.updateFormValues();
    }
  }

  /**
   * Inicializar formulario con las opciones de filtro
   */
  private initializeForm() {
    console.log('[ADVANCED-FILTER] 📋 Inicializando formulario con', this.filterOptions.length, 'opciones');
    
    // Limpiar formulario existente
    Object.keys(this.filterForm.controls).forEach(key => {
      this.filterForm.removeControl(key);
    });

    // Crear controles dinámicamente
    this.filterOptions.forEach(option => {
      if (option.enabled !== false) {
        const controlConfig: any = [];
        
        switch (option.type) {
          case 'range':
            // Crear controles para rango (min y max)
            this.filterForm.addControl(`${option.key}_min`, this.formBuilder.control(''));
            this.filterForm.addControl(`${option.key}_max`, this.formBuilder.control(''));
            break;
          default:
            // Crear control simple
            this.filterForm.addControl(option.key, this.formBuilder.control(''));
            break;
        }
      }
    });

    // Aplicar filtros iniciales
    this.updateFormValues();
  }

  /**
   * Configurar suscripciones a cambios del formulario
   */
  private setupFormSubscriptions() {
    this.filterForm.valueChanges.pipe(
      debounceTime(this.debounceTime),
      distinctUntilChanged()
    ).subscribe(values => {
      console.log('[ADVANCED-FILTER] 🔍 Cambios en filtros detectados:', values);
      this.updateFilters();
      if (this.autoApply) {
        this.emitFilterChange();
      }
    });
  }

  /**
   * Actualizar valores del formulario
   */
  private updateFormValues() {
    Object.keys(this.initialFilters).forEach(key => {
      const control = this.filterForm.get(key);
      if (control) {
        control.setValue(this.initialFilters[key], { emitEvent: false });
      }
    });
    this.updateFilters();
  }

  /**
   * Actualizar filtros actuales basados en el formulario
   */
  private updateFilters() {
    this.currentFilters = {};
    this.hasActiveFilters = false;

    Object.keys(this.filterForm.controls).forEach(key => {
      const value = this.filterForm.get(key)?.value;
      
      if (value !== null && value !== undefined && value !== '') {
        // Manejar rangos
        if (key.endsWith('_min')) {
          const baseKey = key.replace('_min', '');
          if (!this.currentFilters[baseKey]) {
            this.currentFilters[baseKey] = {};
          }
          this.currentFilters[baseKey].min = value;
        } else if (key.endsWith('_max')) {
          const baseKey = key.replace('_max', '');
          if (!this.currentFilters[baseKey]) {
            this.currentFilters[baseKey] = {};
          }
          this.currentFilters[baseKey].max = value;
        } else {
          this.currentFilters[key] = value;
        }
        
        this.hasActiveFilters = true;
      }
    });

    console.log('[ADVANCED-FILTER] 📊 Filtros actualizados:', this.currentFilters);
  }

  /**
   * Emitir evento de cambio de filtros
   */
  private emitFilterChange() {
    this.filterChange.emit({
      filters: { ...this.currentFilters },
      hasActiveFilters: this.hasActiveFilters
    });
  }

  /**
   * Limpiar todos los filtros
   */
  clearFilters() {
    console.log('[ADVANCED-FILTER] 🧹 Limpiando todos los filtros');
    
    Object.keys(this.filterForm.controls).forEach(key => {
      this.filterForm.get(key)?.setValue('', { emitEvent: false });
    });

    this.currentFilters = {};
    this.hasActiveFilters = false;
    
    this.filterClear.emit();
    this.emitFilterChange();
  }

  /**
   * Aplicar filtros manualmente
   */
  applyFilters() {
    console.log('[ADVANCED-FILTER] ✅ Aplicando filtros manualmente');
    this.emitFilterChange();
  }

  /**
   * Alternar visibilidad de filtros avanzados
   */
  toggleAdvancedFilters() {
    this.showAdvancedFilters = !this.showAdvancedFilters;
    console.log('[ADVANCED-FILTER] 👁️ Filtros avanzados:', this.showAdvancedFilters ? 'visibles' : 'ocultos');
  }

  /**
   * Obtener el número de filtros activos
   */
  getActiveFiltersCount(): number {
    return Object.keys(this.currentFilters).length;
  }

  /**
   * Verificar si un filtro específico está activo
   */
  isFilterActive(key: string): boolean {
    return key in this.currentFilters;
  }

  /**
   * Obtener el valor actual de un filtro
   */
  getFilterValue(key: string): any {
    return this.currentFilters[key];
  }

  /**
   * Track by function para ngFor
   */
  trackByKey(index: number, option: FilterOption): string {
    return option.key;
  }

  /**
   * Track by function para opciones de select
   */
  trackByValue(index: number, option: { value: any; label: string }): any {
    return option.value;
  }

  /**
   * Obtener nombre de filtro para mostrar
   */
  getFilterDisplayName(key: string): string {
    const option = this.filterOptions.find(opt => opt.key === key || opt.key === key.replace('_min', '').replace('_max', ''));
    return option?.label || key;
  }

  /**
   * Obtener valor de filtro para mostrar
   */
  getFilterDisplayValue(key: string): string {
    const value = this.currentFilters[key];
    
    if (typeof value === 'object' && value !== null) {
      if ('min' in value && 'max' in value) {
        return `${value.min} - ${value.max}`;
      }
    }
    
    return String(value);
  }

  /**
   * Limpiar un filtro específico
   */
  clearSpecificFilter(key: string) {
    const controlsToClear: string[] = [key];
    
    // Si es un rango, limpiar ambos controles
    if (this.currentFilters[key] && typeof this.currentFilters[key] === 'object') {
      controlsToClear.push(`${key}_min`, `${key}_max`);
    }
    
    controlsToClear.forEach(controlKey => {
      const control = this.filterForm.get(controlKey);
      if (control) {
        control.setValue('', { emitEvent: false });
      }
    });
    
    // Actualizar filtros y emitir cambio
    this.updateFilters();
    this.emitFilterChange();
    
    console.log('[ADVANCED-FILTER] 🗑️ Filtro específico limpiado:', key);
  }

  /**
   * Función auxiliar para obtener keys de objeto en templates
   */
  get objectKeys() {
    return Object.keys;
  }
}
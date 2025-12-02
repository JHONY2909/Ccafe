import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { RouterModule } from '@angular/router';

/**
 * Interfaz para configuración de columnas
 */
export interface ColumnConfig {
  /** Clave de la propiedad del objeto */
  key: string;
  /** Título de la columna */
  title: string;
  /** Tipo de datos para sorting y formato */
  type?: 'string' | 'number' | 'date' | 'boolean' | 'currency';
  /** Si la columna es ordenable */
  sortable?: boolean;
  /** Si la columna es visible */
  visible?: boolean;
  /** Ancho de la columna (en px o %) */
  width?: string;
  /** Template personalizado para la celda */
  template?: TemplateRef<any>;
  /** Función para formatear el valor */
  formatter?: (value: any, item: any) => string;
  /** Clase CSS personalizada */
  cssClass?: string;
}

/**
 * Interfaz para acciones de fila
 */
export interface RowAction {
  /** Identificador único de la acción */
  id: string;
  /** Etiqueta de la acción */
  label: string;
  /** Icono de la acción */
  icon: string;
  /** Color de la acción */
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  /** Si la acción está habilitada */
  enabled?: (item: any) => boolean;
  /** Handler de la acción */
  handler: (item: any) => void;
}

/**
 * Interfaz para configuración de sorting
 */
export interface SortConfig {
  /** Campo por el que ordenar */
  field: string;
  /** Dirección del sorting */
  direction: 'asc' | 'desc';
}

/**
 * Evento de selección de fila
 */
export interface RowSelectionEvent {
  /** Item seleccionado */
  item: any;
  /** Si está seleccionado o deseleccionado */
  selected: boolean;
}

/**
 * Componente de tabla de datos con sorting, selección y acciones
 * 
 * @description Componente reutilizable para mostrar datos en formato de tabla
 * con funcionalidades avanzadas de sorting, selección y acciones por fila.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, IonicModule, RouterModule],
  templateUrl: './data-table.component.html',
  styleUrls: ['./data-table.component.scss']
})
export class DataTableComponent implements OnInit, OnChanges {
  /** Datos a mostrar en la tabla */
  @Input() data: any[] = [];
  
  /** Configuración de columnas */
  @Input() columns: ColumnConfig[] = [];
  
  /** Acciones disponibles para cada fila */
  @Input() rowActions: RowAction[] = [];
  
  /** Configuración de sorting inicial */
  @Input() initialSort: SortConfig = { field: '', direction: 'asc' };
  
  /** Si la tabla tiene selección múltiple */
  @Input() selectable: boolean = false;
  
  /** Si mostrar header de la tabla */
  @Input() showHeader: boolean = true;
  
  /** Si mostrar acciones de fila */
  @Input() showRowActions: boolean = true;
  
  /** Si mostrar indicadores de carga */
  @Input() loading: boolean = false;
  
  /** Mensaje cuando no hay datos */
  @Input() emptyMessage: string = 'No hay datos para mostrar';
  
  /** Altura máxima de la tabla */
  @Input() maxHeight: string = '400px';
  
  /** Si usar diseño compacto */
  @Input() compact: boolean = false;
  
  /** Si usar rayas zebra */
  @Input() striped: boolean = true;

  /** Evento cuando cambia el sorting */
  @Output() sortChange = new EventEmitter<SortConfig>();
  
  /** Evento cuando se selecciona una fila */
  @Output() rowSelect = new EventEmitter<RowSelectionEvent>();
  
  /** Evento cuando se hace click en una fila */
  @Output() rowClick = new EventEmitter<any>();
  
  /** Evento cuando cambian las selecciones */
  @Output() selectionChange = new EventEmitter<any[]>();

  // Estado interno
  sortConfig: SortConfig = { field: '', direction: 'asc' };
  selectedItems: Set<any> = new Set();
  selectedAll: boolean = false;
  selectedItemId: string | null = null;
  selectedItem: any = null;

  // Referencias a templates
  @ViewChild('defaultTemplate', { static: true }) defaultTemplate?: TemplateRef<any>;

  ngOnInit() {
    console.log('[DATA-TABLE] 🚀 Inicializando tabla de datos');
    this.initializeSort();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['data'] && !changes['data'].firstChange) {
      console.log('[DATA-TABLE] 📊 Datos actualizados:', this.data.length, 'items');
      this.updateSelectionState();
    }
    
    if (changes['columns'] && !changes['columns'].firstChange) {
      console.log('[DATA-TABLE] 📋 Columnas actualizadas:', this.columns.length, 'columnas');
    }
  }

  /**
   * Inicializar configuración de sorting
   */
  private initializeSort() {
    this.sortConfig = { ...this.initialSort };
    
    // Si no hay sorting inicial, usar la primera columna ordenable
    if (!this.sortConfig.field) {
      const firstSortableColumn = this.columns.find(col => col.sortable !== false);
      if (firstSortableColumn) {
        this.sortConfig.field = firstSortableColumn.key;
      }
    }
    
    console.log('[DATA-TABLE] 🔄 Sorting inicial:', this.sortConfig);
  }

  /**
   * Obtener columnas visibles
   */
  get visibleColumns(): ColumnConfig[] {
    return this.columns.filter(col => col.visible !== false);
  }

  /**
   * Obtener datos ordenados
   */
  get sortedData(): any[] {
    if (!this.sortConfig.field || !this.data.length) {
      return this.data;
    }

    return [...this.data].sort((a, b) => {
      const aValue = this.getValueByPath(a, this.sortConfig.field);
      const bValue = this.getValueByPath(b, this.sortConfig.field);
      
      let comparison = 0;
      
      if (aValue < bValue) {
        comparison = -1;
      } else if (aValue > bValue) {
        comparison = 1;
      }
      
      return this.sortConfig.direction === 'desc' ? -comparison : comparison;
    });
  }

  /**
   * Aplicar sorting por columna
   */
  sortByColumn(column: ColumnConfig) {
    if (!column.sortable && column.sortable !== undefined) {
      return;
    }

    const field = column.key;
    
    if (this.sortConfig.field === field) {
      // Cambiar dirección si es la misma columna
      this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      // Nueva columna, usar ascendente por defecto
      this.sortConfig.field = field;
      this.sortConfig.direction = 'asc';
    }

    console.log('[DATA-TABLE] 🔄 Sorting aplicado:', this.sortConfig);
    this.sortChange.emit(this.sortConfig);
  }

  /**
   * Obtener icono de sorting para una columna
   */
  getSortIcon(column: ColumnConfig): string {
    if (!column.sortable && column.sortable !== undefined) {
      return 'remove-outline';
    }
    
    if (this.sortConfig.field !== column.key) {
      return 'swap-vertical-outline';
    }
    
    return this.sortConfig.direction === 'asc' ? 'arrow-up-outline' : 'arrow-down-outline';
  }

  /**
   * Verificar si una columna está siendo ordenada
   */
  isSortedBy(column: ColumnConfig): boolean {
    return this.sortConfig.field === column.key;
  }

  /**
   * Manejar selección de una fila
   */
  toggleRowSelection(item: any, event?: Event) {
    if (event) {
      event.stopPropagation();
    }

    const isSelected = this.selectedItems.has(item);
    
    if (isSelected) {
      this.selectedItems.delete(item);
    } else {
      this.selectedItems.add(item);
    }

    this.updateSelectionState();
    
    const selectionEvent: RowSelectionEvent = {
      item,
      selected: !isSelected
    };
    
    this.rowSelect.emit(selectionEvent);
    this.selectionChange.emit([...this.selectedItems]);
    
    console.log('[DATA-TABLE] 🔄 Selección actualizada:', this.selectedItems.size, 'items seleccionados');
  }

  /**
   * Seleccionar todas las filas
   */
  toggleSelectAll(event: any) {
    const checked = event.detail.checked;
    
    if (checked) {
      this.sortedData.forEach(item => this.selectedItems.add(item));
    } else {
      this.selectedItems.clear();
    }
    
    this.selectedAll = checked;
    this.updateSelectionState();
    this.selectionChange.emit([...this.selectedItems]);
    
    console.log('[DATA-TABLE] 🔄 Selección global:', checked ? 'todas' : 'ninguna');
  }

  /**
   * Actualizar estado de selección
   */
  private updateSelectionState() {
    this.selectedAll = this.sortedData.length > 0 && 
                      this.sortedData.every(item => this.selectedItems.has(item));
  }

  /**
   * Verificar si un item está seleccionado
   */
  isSelected(item: any): boolean {
    return this.selectedItems.has(item);
  }

  /**
   * Manejar click en una fila
   */
  onRowClick(item: any) {
    this.rowClick.emit(item);
  }

  /**
   * Ejecutar acción de fila
   */
  executeRowAction(action: RowAction, item: any, event: Event) {
    event.stopPropagation();
    
    if (action.enabled && !action.enabled(item)) {
      return;
    }

    console.log('[DATA-TABLE] ⚡ Ejecutando acción:', action.id, 'en item:', item);
    action.handler(item);
  }

  /**
   * Formatear valor de celda
   */
  formatCellValue(column: ColumnConfig, item: any): any {
    const value = this.getValueByPath(item, column.key);
    
    if (column.formatter) {
      return column.formatter(value, item);
    }
    
    switch (column.type) {
      case 'currency':
        return new Intl.NumberFormat('es-CO', {
          style: 'currency',
          currency: 'COP',
          minimumFractionDigits: 0
        }).format(value || 0);
      
      case 'date':
        return value ? new Date(value).toLocaleDateString('es-CO') : '';
      
      case 'boolean':
        return value ? 'Sí' : 'No';
      
      default:
        return value || '';
    }
  }

  /**
   * Obtener valor anidado de un objeto usando path
   */
  private getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Obtener template para una columna
   */
  getColumnTemplate(column: ColumnConfig): TemplateRef<any> | null {
    return column.template || this.defaultTemplate || null;
  }

  /**
   * Mostrar acciones para un item específico
   */
  showActionsForItem(item: any, event: Event) {
    event.stopPropagation();
    this.selectedItem = item;
    this.selectedItemId = item.id || item.name || item.nombre || null;
    
    console.log('[DATA-TABLE] 📱 Mostrando acciones para item:', this.selectedItemId);
  }

  /**
   * Track by function para ngFor
   */
  trackByKey(index: number, column: ColumnConfig): string {
    return column.key;
  }

  trackByItemId(index: number, item: any): string {
    return item.id || item.name || item.nombre || index.toString();
  }

  trackByActionId(index: number, action: RowAction): string {
    return action.id;
  }
}
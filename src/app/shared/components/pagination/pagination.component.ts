import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

/**
 * Interfaz para configuración de paginación
 */
export interface PaginationConfig {
  /** Página actual (1-indexed) */
  currentPage: number;
  /** Total de elementos */
  totalItems: number;
  /** Elementos por página */
  itemsPerPage: number;
  /** Total de páginas */
  totalPages: number;
}

/**
 * Interfaz para eventos de paginación
 */
export interface PaginationEvent {
  /** Nueva página */
  page: number;
  /** Nueva configuración completa */
  config: PaginationConfig;
}

/**
 * Interfaz para opciones de tamaño de página
 */
export interface PageSizeOption {
  /** Valor de la opción */
  value: number;
  /** Etiqueta a mostrar */
  label: string;
}

/**
 * Componente de paginación reutilizable
 * 
 * @description Componente avanzado de paginación con múltiples estilos,
 * opciones de tamaño de página, navegación rápida y información detallada.
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule],
  templateUrl: './pagination.component.html',
  styleUrls: ['./pagination.component.scss']
})
export class PaginationComponent implements OnInit, OnChanges {
  /** Configuración actual de paginación */
  @Input() config: PaginationConfig = {
    currentPage: 1,
    totalItems: 0,
    itemsPerPage: 10,
    totalPages: 1
  };
  
  /** Opciones de tamaño de página */
  @Input() pageSizeOptions: PageSizeOption[] = [
    { value: 10, label: '10 por página' },
    { value: 25, label: '25 por página' },
    { value: 50, label: '50 por página' },
    { value: 100, label: '100 por página' }
  ];
  
  /** Estilo de paginación */
  @Input() style: 'compact' | 'full' | 'minimal' = 'full';
  
  /** Si mostrar controles de tamaño de página */
  @Input() showPageSize: boolean = true;
  
  /** Si mostrar información de elementos */
  @Input() showItemInfo: boolean = true;
  
  /** Si mostrar navegación rápida (primera/última página) */
  @Input() showQuickNavigation: boolean = true;
  
  /** Si mostrar input directo de página */
  @Input() showPageInput: boolean = true;
  
  /** Si mostrar solo botones anterior/siguiente */
  @Input() showPrevNextOnly: boolean = false;
  
  /** Posición de la paginación */
  @Input() position: 'start' | 'center' | 'end' = 'center';
  
  /** Número máximo de páginas a mostrar en el rango */
  @Input() maxPageNumbers: number = 5;
  
  /** Evento cuando cambia la página */
  @Output() pageChange = new EventEmitter<PaginationEvent>();
  
  /** Evento cuando cambia el tamaño de página */
  @Output() pageSizeChange = new EventEmitter<number>();

  /** Formulario para el input de página */
  pageInputForm: FormGroup;
  
  /** Páginas a mostrar en la navegación */
  visiblePages: number[] = [];
  
  /** Página ingresada manualmente */
  inputPage: number = 1;

  constructor(private formBuilder: FormBuilder) {
    this.pageInputForm = this.formBuilder.group({
      pageInput: [1]
    });
  }

  ngOnInit() {
    console.log('[PAGINATION] 🚀 Inicializando componente de paginación');
    this.initializeConfig();
    this.updatePageInput();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['config'] && !changes['config'].firstChange) {
      console.log('[PAGINATION] 🔄 Configuración actualizada:', this.config);
      this.updateVisiblePages();
      this.updatePageInput();
    }
    
    if (changes['pageSizeOptions'] && !changes['pageSizeOptions'].firstChange) {
      console.log('[PAGINATION] 🔄 Opciones de tamaño actualizadas');
    }
  }

  /**
   * Inicializar configuración por defecto
   */
  private initializeConfig() {
    if (!this.config) {
      this.config = {
        currentPage: 1,
        totalItems: 0,
        itemsPerPage: 10,
        totalPages: 1
      };
    }
    
    this.updateVisiblePages();
    console.log('[PAGINATION] 📋 Configuración inicializada:', this.config);
  }

  /**
   * Actualizar páginas visibles según la configuración
   */
  private updateVisiblePages() {
    const current = this.config.currentPage;
    const total = this.config.totalPages;
    const maxVisible = this.maxPageNumbers;
    
    this.visiblePages = [];
    
    if (total <= maxVisible) {
      // Mostrar todas las páginas si son pocas
      for (let i = 1; i <= total; i++) {
        this.visiblePages.push(i);
      }
    } else {
      // Algoritmo para mostrar un rango inteligente
      let start = Math.max(1, current - Math.floor(maxVisible / 2));
      let end = Math.min(total, start + maxVisible - 1);
      
      // Ajustar start si estamos cerca del final
      if (end - start < maxVisible - 1) {
        start = Math.max(1, end - maxVisible + 1);
      }
      
      // Agregar primera página y ellipsis si es necesario
      if (start > 1) {
        this.visiblePages.push(1);
        if (start > 2) {
          this.visiblePages.push(-1); // Representa ellipsis
        }
      }
      
      // Agregar páginas del rango
      for (let i = start; i <= end; i++) {
        this.visiblePages.push(i);
      }
      
      // Agregar ellipsis y última página si es necesario
      if (end < total) {
        if (end < total - 1) {
          this.visiblePages.push(-2); // Representa ellipsis
        }
        this.visiblePages.push(total);
      }
    }
    
    console.log('[PAGINATION] 📄 Páginas visibles:', this.visiblePages);
  }

  /**
   * Obtener índice del primer elemento mostrado
   */
  get startItem(): number {
    return (this.config.currentPage - 1) * this.config.itemsPerPage + 1;
  }

  /**
   * Obtener índice del último elemento mostrado
   */
  get endItem(): number {
    const end = this.config.currentPage * this.config.itemsPerPage;
    return Math.min(end, this.config.totalItems);
  }

  /**
   * Verificar si hay página anterior
   */
  get hasPrevious(): boolean {
    return this.config.currentPage > 1;
  }

  /**
   * Verificar si hay página siguiente
   */
  get hasNext(): boolean {
    return this.config.currentPage < this.config.totalPages;
  }

  /**
   * Ir a una página específica
   */
  goToPage(page: number) {
    if (page >= 1 && page <= this.config.totalPages && page !== this.config.currentPage) {
      console.log(`[PAGINATION] 📄 Navegando a página ${page}`);
      
      this.config.currentPage = page;
      this.updateVisiblePages();
      this.updatePageInput();
      
      this.pageChange.emit({
        page,
        config: { ...this.config }
      });
    }
  }

  /**
   * Ir a la primera página
   */
  goToFirstPage() {
    if (this.hasPrevious) {
      this.goToPage(1);
    }
  }

  /**
   * Ir a la página anterior
   */
  goToPreviousPage() {
    if (this.hasPrevious) {
      this.goToPage(this.config.currentPage - 1);
    }
  }

  /**
   * Ir a la página siguiente
   */
  goToNextPage() {
    if (this.hasNext) {
      this.goToPage(this.config.currentPage + 1);
    }
  }

  /**
   * Ir a la última página
   */
  goToLastPage() {
    if (this.hasNext) {
      this.goToPage(this.config.totalPages);
    }
  }

  /**
   * Cambiar tamaño de página
   */
  onPageSizeChange(event: any) {
    const newSize = parseInt(event.detail.value);
    console.log(`[PAGINATION] 📏 Cambiando tamaño de página a ${newSize}`);
    
    this.config.itemsPerPage = newSize;
    this.config.totalPages = Math.ceil(this.config.totalItems / newSize);
    
    // Ajustar página actual si es necesario
    const maxPage = this.config.totalPages;
    if (this.config.currentPage > maxPage) {
      this.config.currentPage = maxPage;
    }
    
    this.updateVisiblePages();
    this.updatePageInput();
    
    this.pageSizeChange.emit(newSize);
    
    this.pageChange.emit({
      page: this.config.currentPage,
      config: { ...this.config }
    });
  }

  /**
   * Aplicar página ingresada manualmente
   */
  applyPageInput() {
    const inputValue = parseInt(this.pageInputForm.get('pageInput')?.value);
    
    if (!isNaN(inputValue) && inputValue >= 1 && inputValue <= this.config.totalPages) {
      this.goToPage(inputValue);
    } else {
      // Restaurar valor válido
      this.updatePageInput();
    }
  }

  /**
   * Actualizar input de página
   */
  private updatePageInput() {
    this.inputPage = this.config.currentPage;
    this.pageInputForm.patchValue({ pageInput: this.inputPage }, { emitEvent: false });
  }

  /**
   * Verificar si una página es la actual
   */
  isCurrentPage(page: number): boolean {
    return page === this.config.currentPage;
  }

  /**
   * Obtener texto de información de elementos
   */
  getItemInfoText(): string {
    if (!this.showItemInfo) return '';
    
    if (this.config.totalItems === 0) {
      return 'No hay elementos';
    }
    
    const start = this.startItem;
    const end = this.endItem;
    const total = this.config.totalItems;
    
    return `Mostrando ${start}-${end} de ${total} elementos`;
  }

  /**
   * Formatear etiqueta de página
   */
  formatPageLabel(page: number): string {
    return page === -1 || page === -2 ? '...' : page.toString();
  }

  /**
   * Track by function para ngFor
   */
  trackByPageNumber(index: number, page: number): number {
    return page;
  }

  /**
   * Track by function para opciones de tamaño
   */
  trackByPageSize(index: number, option: PageSizeOption): number {
    return option.value;
  }

  /**
   * Obtener clase CSS para el contenedor
   */
  getContainerClass(): string {
    return `pagination-container pagination-${this.position}`;
  }

  /**
   * Obtener clase CSS para el estilo
   */
  getStyleClass(): string {
    return `pagination-${this.style}`;
  }

  /**
   * Verificar si el input de página es válido
   */
  isPageInputValid(): boolean {
    const value = this.pageInputForm.get('pageInput')?.value;
    const numValue = parseInt(value);
    
    return !isNaN(numValue) && numValue >= 1 && numValue <= this.config.totalPages;
  }
}
import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormControl } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { debounceTime, distinctUntilChanged, filter, switchMap, catchError, of, map } from 'rxjs';

/**
 * Interfaz para opciones de búsqueda
 */
export interface SearchOption {
  /** Clave única de la opción */
  key: string;
  /** Etiqueta visible */
  label: string;
  /** Icono representativo */
  icon?: string;
  /** Color de la opción */
  color?: string;
  /** Tipo de búsqueda */
  type: 'all' | 'name' | 'category' | 'tags' | 'custom';
  /** Función de búsqueda personalizada */
  customSearch?: (query: string, data: any[]) => any[];
}

/**
 * Interfaz para resultado de búsqueda
 */
export interface SearchResult {
  /** Elemento encontrado */
  item: any;
  /** Relevancia del resultado */
  relevance: number;
  /** Texto que coincide */
  matchedText: string;
  /** Campo donde se encontró la coincidencia */
  matchedField: string;
}

/**
 * Interfaz para eventos de búsqueda
 */
export interface SearchEvent {
  /** Consulta de búsqueda */
  query: string;
  /** Tipo de búsqueda aplicado */
  searchType: string;
  /** Resultados encontrados */
  results: SearchResult[];
  /** Si hay resultados */
  hasResults: boolean;
  /** Tiempo de búsqueda */
  searchTime: number;
}

/**
 * Componente de búsqueda en tiempo real con múltiples criterios
 * 
 * @description Componente avanzado de búsqueda que proporciona búsqueda instantánea,
 * sugerencias, filtros múltiples y resultados destacados.
 */
@Component({
  selector: 'app-realtime-search',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule],
  templateUrl: './realtime-search.component.html',
  styleUrls: ['./realtime-search.component.scss']
})
export class RealtimeSearchComponent implements OnInit, OnChanges, AfterViewInit {
  /** Datos a buscar */
  @Input() data: any[] = [];
  
  /** Configuración de búsqueda */
  @Input() searchConfig = {
    /** Campos a incluir en la búsqueda */
    searchFields: ['name', 'title', 'description'],
    /** Mínimo de caracteres para activar búsqueda */
    minLength: 2,
    /** Tiempo de debounce (ms) */
    debounceTime: 300,
    /** Máximo de resultados a mostrar */
    maxResults: 10,
    /** Si la búsqueda es case-sensitive */
    caseSensitive: false,
    /** Si incluir coincidencias parciales */
    includePartial: true,
    /** Si destacar coincidencias */
    highlightResults: true
  };
  
  /** Opciones de búsqueda disponibles */
  @Input() searchOptions: SearchOption[] = [
    {
      key: 'all',
      label: 'Buscar en todo',
      icon: 'search-outline',
      color: 'primary',
      type: 'all'
    },
    {
      key: 'name',
      label: 'Por nombre',
      icon: 'person-outline',
      color: 'secondary',
      type: 'name'
    },
    {
      key: 'category',
      label: 'Por categoría',
      icon: 'folder-outline',
      color: 'tertiary',
      type: 'category'
    }
  ];
  
  /** Tipo de búsqueda seleccionado */
  @Input() selectedSearchType: string = 'all';
  
  /** Si mostrar sugerencias */
  @Input() showSuggestions: boolean = true;
  
  /** Si mostrar historial de búsqueda */
  @Input() showHistory: boolean = true;
  
  /** Si mostrar filtros avanzados */
  @Input() showAdvancedFilters: boolean = false;
  
  /** Placeholder del input de búsqueda */
  @Input() placeholder: string = 'Buscar...';
  
  /** Icono del botón de búsqueda */
  @Input() searchIcon: string = 'search';
  
  /** Si usar modo compacto */
  @Input() compact: boolean = false;
  
  /** Si el componente está deshabilitado */
  @Input() disabled: boolean = false;
  
  /** Evento cuando cambia la consulta de búsqueda */
  @Output() searchQuery = new EventEmitter<SearchEvent>();
  
  /** Evento cuando se selecciona un resultado */
  @Output() resultSelected = new EventEmitter<any>();
  
  /** Evento cuando se limpia la búsqueda */
  @Output() searchCleared = new EventEmitter<void>();
  
  /** Evento cuando se aplican filtros */
  @Output() filtersApplied = new EventEmitter<any>();

  /** Referencia al input de búsqueda */
  @ViewChild('searchInput', { static: false }) searchInput?: ElementRef;
  
  /** Formulario de búsqueda */
  searchForm: FormGroup;
  
  /** Resultados de búsqueda */
  searchResults: SearchResult[] = [];
  
  /** Consulta actual */
  currentQuery: string = '';
  
  /** Si está buscando */
  isSearching: boolean = false;
  
  /** Si mostrar resultados */
  showResults: boolean = false;
  
  /** Historial de búsquedas */
  searchHistory: string[] = [];
  
  /** Sugerencias disponibles */
  suggestions: string[] = [];
  
  /** Tiempo de la última búsqueda */
  private lastSearchTime: number = 0;
  
  /** Si se ha iniciado la búsqueda */
  private searchInitialized: boolean = false;

  constructor(private formBuilder: FormBuilder) {
    this.searchForm = this.formBuilder.group({
      searchQuery: [''],
      searchType: ['all']
    });
  }

  ngOnInit() {
    console.log('[REALTIME-SEARCH] 🚀 Inicializando componente de búsqueda');
    this.initializeSearch();
    this.loadSearchHistory();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['data'] && !changes['data'].firstChange) {
      console.log('[REALTIME-SEARCH] 📊 Datos actualizados:', this.data.length, 'elementos');
      this.updateSuggestions();
    }
    
    if (changes['searchOptions']) {
      console.log('[REALTIME-SEARCH] 🔄 Opciones de búsqueda actualizadas');
    }
  }

  ngAfterViewInit() {
    console.log('[REALTIME-SEARCH] 👁️ Vista inicializada');
    this.focusSearchInput();
    this.searchInitialized = true;
  }

  /**
   * Inicializar búsqueda
   */
  private initializeSearch() {
    console.log('[REALTIME-SEARCH] 🔧 Configurando búsqueda');
    
    // Suscribirse a cambios en el formulario
    this.searchForm.get('searchQuery')?.valueChanges.pipe(
      debounceTime(this.searchConfig.debounceTime),
      distinctUntilChanged(),
      filter(query => this.shouldSearch(query))
    ).subscribe(query => {
      this.performSearch(query);
    });

    this.searchForm.get('searchType')?.valueChanges.subscribe(type => {
      this.selectedSearchType = type;
      if (this.currentQuery) {
        this.performSearch(this.currentQuery);
      }
    });

    this.updateSuggestions();
  }

  /**
   * Verificar si debe realizar búsqueda
   */
  private shouldSearch(query: string): boolean {
    if (!query || query.length < this.searchConfig.minLength) {
      if (query && query.length > 0) {
        this.clearSearch();
      }
      return false;
    }
    
    if (this.disabled) return false;
    
    return true;
  }

  /**
   * Realizar búsqueda
   */
  private performSearch(query: string) {
    if (!query || query.length < this.searchConfig.minLength) {
      return;
    }

    console.log(`[REALTIME-SEARCH] 🔍 Buscando: "${query}" (tipo: ${this.selectedSearchType})`);
    
    this.isSearching = true;
    this.showResults = true;
    this.currentQuery = query;
    this.lastSearchTime = Date.now();

    // Simular tiempo de búsqueda asíncrona
    setTimeout(() => {
      this.searchResults = this.executeSearch(query, this.selectedSearchType);
      this.addToHistory(query);
      this.emitSearchEvent(query);
      this.isSearching = false;
    }, 50);
  }

  /**
   * Ejecutar búsqueda en los datos
   */
  private executeSearch(query: string, searchType: string): SearchResult[] {
    const results: SearchResult[] = [];
    const normalizedQuery = this.normalizeText(query);
    
    // Buscar en datos
    this.data.forEach((item, index) => {
      const searchFields = this.getSearchFieldsForType(searchType, item);
      
      searchFields.forEach(field => {
        const fieldValue = this.getValueByPath(item, field);
        if (!fieldValue) return;
        
        const normalizedValue = this.normalizeText(String(fieldValue));
        const relevance = this.calculateRelevance(normalizedQuery, normalizedValue);
        
        if (relevance > 0) {
          const matchedText = this.extractMatchedText(normalizedQuery, normalizedValue);
          results.push({
            item,
            relevance,
            matchedText,
            matchedField: field
          });
        }
      });
    });

    // Ordenar por relevancia
    results.sort((a, b) => b.relevance - a.relevance);
    
    // Limitar resultados
    return results.slice(0, this.searchConfig.maxResults);
  }

  /**
   * Obtener campos de búsqueda según el tipo
   */
  private getSearchFieldsForType(searchType: string, item: any): string[] {
    switch (searchType) {
      case 'name':
        return ['name', 'title', 'nombre'];
      case 'category':
        return ['category', 'categoria', 'type', 'tipo'];
      case 'tags':
        return ['tags', 'etiquetas', 'keywords'];
      default:
        return this.searchConfig.searchFields;
    }
  }

  /**
   * Calcular relevancia de la coincidencia
   */
  private calculateRelevance(query: string, text: string): number {
    if (!this.searchConfig.includePartial) {
      return text === query ? 1 : 0;
    }
    
    if (text === query) return 1;
    if (text.startsWith(query)) return 0.8;
    if (text.includes(query)) return 0.6;
    
    // Buscar coincidencias de palabras
    const queryWords = query.split(' ');
    const textWords = text.split(' ');
    let matches = 0;
    
    queryWords.forEach(word => {
      if (textWords.some(textWord => textWord.startsWith(word))) {
        matches++;
      }
    });
    
    return matches > 0 ? (matches / queryWords.length) * 0.4 : 0;
  }

  /**
   * Extraer texto coincidente destacado
   */
  private extractMatchedText(query: string, text: string): string {
    if (!this.searchConfig.highlightResults) return text;
    
    const regex = new RegExp(`(${this.escapeRegex(query)})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  /**
   * Normalizar texto para búsqueda
   */
  private normalizeText(text: string): string {
    if (this.searchConfig.caseSensitive) return text;
    
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  /**
   * Escapar caracteres especiales para regex
   */
  private escapeRegex(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Obtener valor anidado de un objeto
   */
  private getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Emitir evento de búsqueda
   */
  private emitSearchEvent(query: string) {
    const searchTime = Date.now() - this.lastSearchTime;
    
    this.searchQuery.emit({
      query,
      searchType: this.selectedSearchType,
      results: [...this.searchResults],
      hasResults: this.searchResults.length > 0,
      searchTime
    });
  }

  /**
   * Actualizar sugerencias
   */
  private updateSuggestions() {
    if (!this.showSuggestions) return;
    
    const suggestions = new Set<string>();
    
    // Generar sugerencias basadas en los datos
    this.data.forEach(item => {
      this.searchConfig.searchFields.forEach(field => {
        const value = this.getValueByPath(item, field);
        if (value && typeof value === 'string' && value.length > 2) {
          suggestions.add(value);
        }
      });
    });
    
    this.suggestions = Array.from(suggestions).slice(0, 8);
    console.log('[REALTIME-SEARCH] 💡 Sugerencias actualizadas:', this.suggestions.length);
  }

  /**
   * Cargar historial de búsqueda
   */
  private loadSearchHistory() {
    if (!this.showHistory) return;
    
    try {
      const saved = localStorage.getItem('search-history');
      if (saved) {
        this.searchHistory = JSON.parse(saved);
      }
    } catch (error) {
      console.error('[REALTIME-SEARCH] ❌ Error cargando historial:', error);
    }
  }

  /**
   * Agregar búsqueda al historial
   */
  private addToHistory(query: string) {
    if (!this.showHistory || query.length < this.searchConfig.minLength) return;
    
    // Remover si ya existe
    this.searchHistory = this.searchHistory.filter(item => item !== query);
    
    // Agregar al inicio
    this.searchHistory.unshift(query);
    
    // Mantener solo los últimos 10
    this.searchHistory = this.searchHistory.slice(0, 10);
    
    // Guardar en localStorage
    try {
      localStorage.setItem('search-history', JSON.stringify(this.searchHistory));
    } catch (error) {
      console.error('[REALTIME-SEARCH] ❌ Error guardando historial:', error);
    }
  }

  /**
   * Limpiar búsqueda
   */
  clearSearch() {
    console.log('[REALTIME-SEARCH] 🧹 Limpiando búsqueda');
    
    this.searchForm.patchValue({ searchQuery: '' });
    this.currentQuery = '';
    this.searchResults = [];
    this.showResults = false;
    this.isSearching = false;
    
    this.searchCleared.emit();
  }

  /**
   * Seleccionar resultado
   */
  selectResult(result: SearchResult) {
    console.log('[REALTIME-SEARCH] 🎯 Resultado seleccionado:', result.item);
    
    this.resultSelected.emit(result.item);
    this.showResults = false;
    
    // Mantener la búsqueda para que el usuario pueda refinar
    // this.clearSearch();
  }

  /**
   * Seleccionar sugerencia
   */
  selectSuggestion(suggestion: string) {
    console.log('[REALTIME-SEARCH] 💡 Sugerencia seleccionada:', suggestion);
    
    this.searchForm.patchValue({ searchQuery: suggestion });
    this.focusSearchInput();
  }

  /**
   * Seleccionar búsqueda del historial
   */
  selectHistoryItem(item: string) {
    console.log('[REALTIME-SEARCH] 📜 Historial seleccionado:', item);
    
    this.searchForm.patchValue({ searchQuery: item });
    this.focusSearchInput();
  }

  /**
   * Limpiar historial de búsqueda
   */
  clearHistory() {
    console.log('[REALTIME-SEARCH] 🗑️ Limpiando historial');
    
    this.searchHistory = [];
    
    try {
      localStorage.removeItem('search-history');
    } catch (error) {
      console.error('[REALTIME-SEARCH] ❌ Error limpiando historial:', error);
    }
  }

  /**
   * Enfocar input de búsqueda
   */
  focusSearchInput() {
    setTimeout(() => {
      if (this.searchInput?.nativeElement) {
        this.searchInput.nativeElement.focus();
      }
    }, 100);
  }

  /**
   * Obtener icono para tipo de búsqueda
   */
  getSearchTypeIcon(type: string): string {
    const option = this.searchOptions.find(opt => opt.key === type);
    return option?.icon || 'search-outline';
  }

  /**
   * Obtener color para tipo de búsqueda
   */
  getSearchTypeColor(type: string): string {
    const option = this.searchOptions.find(opt => opt.key === type);
    return option?.color || 'medium';
  }

  /**
   * Verificar si hay resultados
   */
  get hasResults(): boolean {
    return this.searchResults.length > 0;
  }

  /**
   * Verificar si debe mostrar sugerencias
   */
  get shouldShowSuggestions(): boolean {
    return this.showSuggestions && 
           !this.currentQuery && 
           this.suggestions.length > 0 &&
           !this.disabled;
  }

  /**
   * Verificar si debe mostrar historial
   */
  get shouldShowHistory(): boolean {
    return this.showHistory && 
           !this.currentQuery && 
           this.searchHistory.length > 0 &&
           !this.disabled;
  }

  /**
   * Track by function para ngFor
   */
  trackByResult(index: number, result: SearchResult): string {
    return result.item.id || result.item.name || index.toString();
  }

  trackBySuggestion(index: number, suggestion: string): string {
    return suggestion;
  }

  trackByHistory(index: number, item: string): string {
    return item;
  }

  trackBySearchOption(index: number, option: SearchOption): string {
    return option.key;
  }
}
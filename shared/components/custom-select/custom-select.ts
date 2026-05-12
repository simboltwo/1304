import { Component, ElementRef, HostListener, Input, forwardRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './custom-select.html',
  styleUrls: ['./custom-select.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomSelectComponent),
      multi: true
    }
  ]
})
export class CustomSelectComponent implements ControlValueAccessor, OnDestroy, OnInit {
  @Input() options: any[] = [];
  @Input() labelKey = 'label';
  @Input() valueKey = 'value';
  @Input() placeholder = 'Selecione...';
  @Input() searchable = true;
  @Input() searchThreshold = 5;
  @Input() searchKeys: string[] = [];
  @Input() includeEmptyOption = false;
  @Input() emptyOptionLabel = 'Nenhum';
  @Input() emptyOptionValue: any = null;
  @Input() compact = false;
  @Input() error = false;
  @Input() disabled = false;

  open = false;
  openUp = false;
  searchTerm = '';
  value: any = null;

  private _uid = Math.random().toString(36).substr(2, 9);
  private _onOpenEvent = (e: Event) => this.onGlobalOpen(e as CustomEvent);

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private elementRef: ElementRef) {}

  ngOnInit(): void {
    window.addEventListener('app-custom-select-open', this._onOpenEvent as EventListener);
  }

  ngOnDestroy(): void {
    window.removeEventListener('app-custom-select-open', this._onOpenEvent as EventListener);
  }

  @HostListener('window:resize')
  onWindowResize() {
    if (this.open) {
      this.updateDropdownDirection();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.open) return;
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.open = false;
      this.openUp = false;
    }
  }

  writeValue(value: any): void {
    this.value = value;
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  toggleDropdown(event: Event) {
    event.stopPropagation();
    if (this.disabled) return;
    this.open = !this.open;
    if (this.open) {
      // notify other selects to close
      try {
        window.dispatchEvent(new CustomEvent('app-custom-select-open', { detail: { id: this._uid } }));
      } catch (err) {}
      this.scheduleDropdownDirectionUpdate();
      // ensure listener is attached
      window.removeEventListener('app-custom-select-open', this._onOpenEvent as EventListener);
      window.addEventListener('app-custom-select-open', this._onOpenEvent as EventListener);
    } else {
      this.openUp = false;
    }
  }

  private onGlobalOpen(e: CustomEvent) {
    const id = e?.detail?.id;
    if (!id) return;
    if (id !== this._uid) {
      this.open = false;
      this.openUp = false;
    }
  }

  selectOption(option: any) {
    const value = this.getOptionValue(option);
    this.value = value;
    this.onChange(value);
    this.onTouched();
    this.open = false;
    this.openUp = false;
  }

  get selectedLabel(): string {
    const match = this.normalizedOptions.find(opt => this.getOptionValue(opt) === this.value);
    return match ? this.getOptionLabel(match) : '';
  }

  get normalizedOptions(): any[] {
    const list = this.options || [];
    if (!this.includeEmptyOption) return list;
    const emptyOption = { [this.labelKey]: this.emptyOptionLabel, [this.valueKey]: this.emptyOptionValue };
    return [emptyOption, ...list];
  }

  get filteredOptions(): any[] {
    let list = this.normalizedOptions;
    const term = this.normalize(this.searchTerm);

    if (this.searchable) {
      if (term.length >= 2) {
        const keys = this.searchKeys.length ? this.searchKeys : [this.labelKey];
        list = list.filter(opt => {
          if (opt && typeof opt === 'object') {
            return keys.some(key => this.normalize(String(opt[key] ?? '')).includes(term));
          }
          return this.normalize(String(opt ?? '')).includes(term);
        });
      } else {
        list = list.slice(0, 50);
      }
    }

    return list.slice(0, 200);
  }

  get showSearch(): boolean {
    return this.searchable && this.normalizedOptions.length > this.searchThreshold;
  }

  getOptionLabel(option: any): string {
    if (option && typeof option === 'object') {
      const label = option[this.labelKey];
      return label !== undefined && label !== null ? String(label) : '';
    }
    return option !== undefined && option !== null ? String(option) : '';
  }

  getOptionValue(option: any): any {
    if (option && typeof option === 'object') {
      return option[this.valueKey];
    }
    return option;
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  private scheduleDropdownDirectionUpdate(): void {
    requestAnimationFrame(() => this.updateDropdownDirection());
  }

  private updateDropdownDirection(): void {
    const trigger = this.elementRef.nativeElement.querySelector('.dropdown-trigger') as HTMLElement | null;
    const menu = this.elementRef.nativeElement.querySelector('.dropdown-menu-custom') as HTMLElement | null;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuHeight = menu.offsetHeight || Math.min(menu.scrollHeight, 360);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    this.openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  AfterViewInit,
  ElementRef,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order, ConflictInfo } from '../../../../core/models/order.model';

@Component({
  selector: 'app-conflict-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './conflict-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConflictDialogComponent implements AfterViewInit {
  @Input({ required: true }) currentData!: Order;
  @Input() conflictInfo: ConflictInfo | null = null;
  @Output() mergeAndSave = new EventEmitter<Record<string, 'yours' | 'server'>>();
  @Output() dismiss = new EventEmitter<void>();
  @ViewChild('dialogElement') dialogElement!: ElementRef<HTMLDialogElement>;

  protected selections = signal<Record<string, 'yours' | 'server'>>({});

  ngAfterViewInit(): void {
    this.openDialog();
    this.initializeDefaultSelections();
  }

  /**
   * Updates the selection for a specific field.
   * @param field The field name to update
   * @param version The selected version ('yours' or 'server')
   */
  selectVersion(field: string, version: 'yours' | 'server'): void {
    const currentSelections = this.selections();
    this.selections.set({ ...currentSelections, [field]: version });
  }

  /**
   * Returns list of fields with conflicts.
   * @returns Array of field names that have conflicts
   */
  getConflictedFields(): string[] {
    if (!this.conflictInfo?.fieldConflicts) return [];
    return Object.keys(this.conflictInfo.fieldConflicts);
  }

  onSave(): void {
    this.mergeAndSave.emit(this.selections());
  }

  /**
   * Opens the modal dialog by calling showModal() on the dialog element.
   */
  private openDialog(): void {
    if (this.dialogElement) {
      this.dialogElement.nativeElement.showModal();
    }
  }

  /**
   * Initializes selections with default values (server version for all fields).
   * Provides a clear, readable initialization process.
   */
  private initializeDefaultSelections(): void {
    if (!this.conflictInfo?.fieldConflicts) return;

    const defaultSelections: Record<string, 'yours' | 'server'> = {};
    Object.keys(this.conflictInfo.fieldConflicts).forEach((field) => {
      defaultSelections[field] = 'server';
    });
    this.selections.set(defaultSelections);
  }
}

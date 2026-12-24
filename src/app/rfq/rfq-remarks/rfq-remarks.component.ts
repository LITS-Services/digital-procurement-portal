import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-rfq-remarks',
  templateUrl: './rfq-remarks.component.html',
  styleUrls: ['./rfq-remarks.component.scss'],
  standalone: false
})
export class RfqRemarksComponent implements OnInit {

  @Input() action!: string;  // e.g. Approve, Reject, etc.
  remarks: string = '';

  constructor(public activeModal: NgbActiveModal, private router: Router, public cdr: ChangeDetectorRef) { }
  ngOnInit(): void {
  }

  get remarksRequired(): boolean {
    return this.action === 'Reject' || this.action === 'SendBack';
  }

  get missingRemarks(): boolean {
    return this.remarksRequired && !this.remarks.trim();
  }

  saveRemarks() {
    if (this.missingRemarks) return;

    this.activeModal.close({
      action: this.action,
      remarks: this.remarks
    });
  }

  cancel() {
    this.activeModal.dismiss('cancel');
  }
}

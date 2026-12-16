import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-purchase-request-approval',
  templateUrl: './purchase-request-approval.component.html',
  styleUrls: ['./purchase-request-approval.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class PurchaseRequestApprovalComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}

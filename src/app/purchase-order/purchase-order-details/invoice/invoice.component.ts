import { animate, state, style, transition, trigger } from '@angular/animations';
import { ChangeDetectorRef, Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { PurchaseOrderService } from 'app/shared/services/purchase-order.service';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-invoice',
  templateUrl: './invoice.component.html',
  styleUrls: ['./invoice.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  animations: [
    trigger('expandCollapse', [
      state('expanded', style({ height: '*', opacity: 1 })),
      state('collapsed', style({ height: '0px', opacity: 0 })),
      transition('expanded <=> collapsed', [
        animate('250ms ease-in-out')
      ])
    ])
  ]
})
export class InvoiceComponent implements OnInit {
  @Input() poId!: number;
  loading = true;
  invoiceDetails: any = {};
  itemsExpanded: boolean = true;
  constructor(private router: Router, 
    private purchaseOrderService: PurchaseOrderService, 
    private cdr: ChangeDetectorRef,
    private spinner: NgxSpinnerService) { }
    ngOnInit(): void {
    if (this.poId) this.loadInvoiceDetails();
  }

  loadInvoiceDetails() {
    this.loading = true;
    this.spinner.show();
    this.purchaseOrderService.getInvoiceByPoId(this.poId).subscribe({
      next: res => {
        this.invoiceDetails = res;
        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: () => this.loading = false
    });
  }

  downloadInvoice(invoiceId: number, invoiceNo: string) {
    this.purchaseOrderService.downloadInvoicePdf(invoiceId).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      const link = document.createElement('a');
      link.href = url;
      link.download = `Invoice_${invoiceNo}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    });
  }

  toggleItems() {
    this.itemsExpanded = !this.itemsExpanded;
  }
}
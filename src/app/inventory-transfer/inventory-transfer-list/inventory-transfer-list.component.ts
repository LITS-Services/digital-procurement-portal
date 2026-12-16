import { ChangeDetectorRef, Component, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ColumnMode, DatatableComponent, SelectionType } from '@swimlane/ngx-datatable';
import { FORM_IDS } from 'app/shared/permissions/form-ids';
import { PermissionService } from 'app/shared/permissions/permission.service';
import { LookupService } from 'app/shared/services/lookup.service';
import { PRQuery, PurchaseRequestService } from 'app/shared/services/purchase-request-services/purchase-request.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-inventory-transfer-list',
  templateUrl: './inventory-transfer-list.component.html',
  styleUrls: ['./inventory-transfer-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class InventoryTransferListComponent implements OnInit {
  FORM_IDS = FORM_IDS;
  public SelectionType = SelectionType;
  public ColumnMode = ColumnMode;
  @ViewChild('datatable', { static: false }) datatable!: DatatableComponent;
  isStatusCompleted: boolean = false;
  hasRestrictedStatus: boolean = false;
  activeFilter: string = '';
  purchaseRequestData: any[] = [];
  chkBoxSelected: any[] = [];
  idsToDelete: number[] = [];
  loading = false;
  announcementId: number;
  isEditButtonDisabled = true;
  isDeleteButtonDisabled = true;
  isOpenButtonDisabled = true;
  isAllSelected = false;
  columns = [];

  totalPages = 0;
  totalItems = 0;
  selectedCompanyId: string | number = '';
  query: PRQuery = {
    currentPage: 1,
    pageSize: 10,
    status: null,
    userId: null,
    entityId: null,
    prNo: null,
    forInventoryTransfer: true,
    requisitionNo: null
  };

  searchText = '';
  private searchChanged$ = new Subject<string>();
  datatableVisible: boolean = true;
  showFilterBar = false;

  constructor(
    private router: Router,
    private purchaseRequestService: PurchaseRequestService,
    private cdr: ChangeDetectorRef,
    private toastr: ToastrService,
    public lookupService: LookupService,
    private permissionService: PermissionService,
    private spinner: NgxSpinnerService
  ) {}

  ngOnInit(): void {
    this.searchChanged$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(text => {
        this.query.requisitionNo = text?.trim() || null;
        this.query.currentPage = 1;
        this.loadPurchaseRequests();
      });

    // this.loadPurchaseRequests();
    this.cdr.detectChanges();
  }

   get isMobile(): boolean {
  return window.innerWidth <= 768;
}

  loadPurchaseRequests() {
    this.loading = true;
    const entityId = localStorage.getItem('selectedCompanyId');
    this.query.entityId = entityId ? +entityId : null;

    this.spinner.show();
    this.purchaseRequestService.getAllInventoryTransfer(this.query).subscribe({
      next: (data: any) => {
        this.purchaseRequestData = (data?.result || []).map((pr: any) => ({
          ...pr,
          canGenerateRfq: pr.requestStatus === 'Completed',
          statusClass: `chip ${this.mapStatusKey(pr.requestStatus || pr.status)}`,
        }));

        this.totalPages = data.totalPages;
        this.totalItems = data.totalItems;

        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching inventory transfers:', err);
        this.loading = false;
      },
    });
  }

  // onView() {
  //   if (!this.permissionService.can(FORM_IDS.PURCHASE_REQUEST, 'read')) return;
  //   if (this.chkBoxSelected.length !== 1) {
  //     this.toastr.info('Please select exactly one record to view.');
  //     return;
  //   }

  //   const selectedId = this.chkBoxSelected[0].requestId;

  //   this.router.navigate(['/purchase-request/new-purchase-request'], {
  //     queryParams: { id: selectedId, mode: 'view' },
  //     skipLocationChange: true,
  //   });
  // }

  onViewInventoryTransfer() {
  if (!this.permissionService.can(FORM_IDS.PURCHASE_REQUEST, 'read')) return;

  if (this.chkBoxSelected.length !== 1) {
    this.toastr.info('Please select exactly one record.');
    return;
  }

  const selectedId = this.chkBoxSelected[0].requestId;

  this.router.navigate(['/inventory-transfer/inventory-transfer-form'], {
    queryParams: { id: selectedId },
    skipLocationChange: true
  });
}

  homePage() {
    this.router.navigate(['/dashboard/dashboard1']);
  }

  openEmpDetails() {
    if (!this.permissionService.can(FORM_IDS.PURCHASE_REQUEST, 'write')) return;
    this.router.navigate(['/purchase-request/new-purchase-request']);
  }

  onSort(event) {
    this.loading = true;
    setTimeout(() => {
      const sort = event.sorts[0];
      this.purchaseRequestData.sort((a, b) => {
        const aValue = (a[sort.prop] ?? '').toString();
        const bValue = (b[sort.prop] ?? '').toString();
        return aValue.localeCompare(bValue) * (sort.dir === 'desc' ? -1 : 1);
      });
      this.loading = false;
    }, 200);
  }

  customChkboxOnSelect({ selected }) {
    this.chkBoxSelected = [...selected];
    this.idsToDelete = this.chkBoxSelected.map((item) => item.requestId);
    this.enableDisableButtons();
  }

  toggleSelectAll(event: any) {
    if (event.target.checked) {
      this.chkBoxSelected = [...this.purchaseRequestData];
    } else {
      this.chkBoxSelected = [];
    }
    this.idsToDelete = this.chkBoxSelected.map((item) => item.requestId);
    this.isAllSelected = event.target.checked;
    this.enableDisableButtons();
  }

  enableDisableButtons() {
    const selectedCount = this.chkBoxSelected.length;

    this.isDeleteButtonDisabled = selectedCount === 0;

    this.isEditButtonDisabled = selectedCount !== 1;

    this.isOpenButtonDisabled = selectedCount === 0;

    this.isAllSelected = this.purchaseRequestData.length === this.chkBoxSelected.length;

    const hasRestrictedStatus = this.chkBoxSelected.some(
      (row) => row.requestStatus === 'InProgress' || row.requestStatus === 'Completed'
    );

    if (hasRestrictedStatus) {
      this.isDeleteButtonDisabled = false;
      this.hasRestrictedStatus = true;
    } else {
      this.hasRestrictedStatus = false;
    }
  }

  openDeleteModal(): void {
    if (!this.permissionService.can(FORM_IDS.PURCHASE_REQUEST, 'delete')) return;
    if (this.idsToDelete.length === 0) {
      this.toastr.info('Please select at least one record to delete.');
      return;
    }
    if (this.hasRestrictedStatus) {
      this.toastr.warning('Cannot delete records with status "InProgress" or "Completed".');
      return;
    }

    Swal.fire({
      title: 'Are you sure?',
      text: `You are about to delete ${this.idsToDelete.length} record(s). This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
    }).then((result) => {
      if (result.isConfirmed) {
        this.confirmDelete();
      }
    });
  }

  confirmDelete(): void {
    if (this.idsToDelete.length === 0) return;

    this.purchaseRequestService.deletePurchaseRequest(this.idsToDelete).subscribe({
      next: () => {
        Swal.fire('Deleted!', 'Selected record(s) have been deleted successfully.', 'success');
        this.loadPurchaseRequests();
        this.chkBoxSelected = [];
        this.idsToDelete = [];
      },
      error: (err) => {
        console.error('Delete failed:', err);
        Swal.fire('Error', 'An error occurred while deleting records.', 'error');
      },
    });
  }

  openPR(row: any) {
  this.router.navigate(
    ['/inventory-transfer/inventory-transfer-form'],
    {
      queryParams: {
        id: row.requestId
      },
      skipLocationChange: true
    }
  );
}

  onUpdate() {
    if (!this.permissionService.can(FORM_IDS.PURCHASE_REQUEST, 'write')) return;
    if (this.chkBoxSelected.length === 0) {
      this.toastr.info('Please select a record to update.');
      return;
    }

    if (this.chkBoxSelected.length > 1) {
      this.toastr.info('Please select only one record to update.');
      return;
    }

    const selectedId = this.chkBoxSelected[0].requestId;
    console.log('Navigating to update ID:', selectedId);

    this.router.navigate(['/purchase-request/new-purchase-request'], {
      queryParams: { id: selectedId },
      skipLocationChange: true,
    });
  }

  generateRfq(row: any) {
    console.log('Row data:', row);
    if (row.requestStatus !== 'Completed') {
      if (row.isInventoryTransfer == true) {
        this.toastr.info('RFQ cannot be generated since the Inventory Transfer is created.');
        return;
      }
      this.toastr.info('RFQ can only be generated if PR is Completed.');
      return;
    }

    this.router.navigate(['/rfq/new-rfq'], {
      queryParams: { prId: row.requestId },
    });
  }

  onPageChange(event: any) {
    this.query.currentPage = (event?.offset ?? 0) + 1;
    this.loadPurchaseRequests();
  }

  private mapStatusKey(status: string): 'chip--success' | 'chip--pending' | 'chip--rejected' | 'chip--approved' | 'chip--draft' {
    const s = status?.toLowerCase();

    if (s === 'completed' || s === 'successful' || s === 'accepted'  || s === 'paid' || s === 'delivered' || s === 'active')
      return 'chip--success';

    if (s === 'rejected')
      return 'chip--rejected';

    if (s === 'draft')
      return 'chip--draft';

    if (s === 'pending for payment' || s === 'pending' || s === 'on hold' || s === 'inactive' || s === 'inprogress' || s === 'in progress' || s === 'sendback')
      return 'chip--pending';

    if (s === 'approved for payment' || s === 'approved' || s === 'new' || s === 'awarded')
      return 'chip--approved';
  }

  onSearchChange(text: string) {
    this.searchText = text;
    this.searchChanged$.next(text);
  }

  toggleFilterBar() {
    this.showFilterBar = !this.showFilterBar;
  }
}
